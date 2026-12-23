// Conti di Sconti e Campagne (moduli/offerte.mjs, ticket 19).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  codiciOrdine, usoCodici, usoDi, faseCodice, statoCodice, codiceFinito, offertaDi, faseCampagna, conteggiCampagne, resaCampagna,
  venditeCampagne, corsaCampagna, fineDopo, leggiImporto, leggiValore, extraCodice, extraCampagna, copiaOfferta, codiciScelta, giorniA,
} from '../frontend/ishtar-lab/moduli/offerte.mjs';

const ORA = new Date(2026, 9, 30, 9, 24).getTime(), G = 864e5;
const ordine = (id, giorniFa, prezzo, altro = {}) => ({ id, t: ORA - giorniFa * G, channel: 'online', lines: [{ pid: 'p1', qty: 1, price: prezzo }], discount: 0, shipping: 0, pay: 'paid', fulfil: 'delivered', ...altro });

test('uso dei codici: vendite dopo lo sconto, quota sul prezzo pieno, solo la finestra', () => {
  const stato = { returns: [], orders: [
    ordine('a', 1, 100, { code: 'DIECI', discount: 10 }), ordine('b', 2, 50, { code: 'dieci', discount: 5 }), ordine('c', 3, 80),
    ordine('v', 200, 100, { code: 'DIECI', discount: 10 }), ordine('f', -1, 100, { code: 'DIECI', discount: 10 }),
  ] };
  const u = usoCodici(stato, ORA);
  assert.deepEqual([u.ordini, u.vendite, u.sconto, u.quota, u.da], [2, 135, 15, 0.1, null]);
  assert.deepEqual(usoDi(u, 'Dieci'), { ordini: 2, vendite: 135, sconto: 15 });
  assert.deepEqual(usoDi(u, 'ALTRO'), { ordini: 0, vendite: 0, sconto: 0 });
});

test('uso dei codici: rimborsi come in Vendite, primo giorno coperto, nessun ordine', () => {
  const stato = { orders: [
    ordine('a', 5, 100, { code: 'DIECI', discount: 10, pay: 'refunded' }), ordine('b', 4, 100, { code: 'DIECI', discount: 10 }), ordine('z', 30, 40),
  ], returns: [{ order: 'b', step: 3, refund: 30 }] };
  const u = usoCodici(stato, ORA);
  assert.deepEqual([u.ordini, u.vendite, u.sconto], [1, 60, 10]);
  assert.equal(u.da, ORA - 30 * G);
  const vuoto = usoCodici({}, ORA);
  assert.deepEqual([vuoto.ordini, vuoto.vendite, vuoto.quota, vuoto.da], [0, 0, null, null]);
});

test('ordine con più codici: uno solo nei totali, diviso fra i codici per quanto hanno tolto', () => {
  const o = ordine('a', 1, 100, { code: 'A', codes: [{ code: 'A', amount: 15 }, { code: 'B', amount: 5 }], discount: 20 });
  assert.equal(codiciOrdine(o).length, 2);
  const u = usoCodici({ orders: [o] }, ORA);
  assert.deepEqual([u.ordini, u.vendite, u.sconto], [1, 80, 20]);
  assert.deepEqual(usoDi(u, 'A'), { ordini: 1, vendite: 60, sconto: 15 });
  assert.deepEqual(usoDi(u, 'B'), { ordini: 1, vendite: 20, sconto: 5 });
  // Un codice che non ha tolto nulla (spedizione già gratuita) resta contato.
  assert.equal(usoDi(usoCodici({ orders: [ordine('s', 1, 50, { code: 'POSTA' })] }, ORA), 'POSTA').vendite, 50);
});

test('stato di un codice: date, limite, interruttore e parola del server', () => {
  const c = altro => ({ code: 'X', active: true, uses: 0, starts: ORA - G, ...altro });
  assert.equal(faseCodice(c(), ORA), 'attivo');
  assert.equal(faseCodice(c({ active: false }), ORA), 'pausa');
  assert.equal(faseCodice(c({ starts: ORA + G }), ORA), 'programmato');
  assert.equal(faseCodice(c({ starts: ORA + G, state: 'attivo' }), ORA), 'attivo');
  assert.equal(faseCodice(c({ state: 'programmato' }), ORA), 'programmato');
  assert.equal(faseCodice(c({ ends: ORA - 1 }), ORA), 'finito');
  assert.equal(faseCodice(c({ limit: 5, uses: 5 }), ORA), 'esaurito');
  assert.equal(faseCodice(c({ state: 'terminato' }), ORA), 'finito');
  assert.equal(codiceFinito(c({ limit: 5, uses: 5 }), ORA), true);
  assert.equal(codiceFinito(c({ active: false }), ORA), false);
  assert.match(statoCodice(c({ ends: ORA + 9 * G }), ORA).data, /Scadenza 8 nov · ancora 9 giorni/);
  assert.equal(statoCodice(c({ ends: ORA + 60 * G }), ORA).data.includes('ancora'), false);
  assert.equal(statoCodice(c({ ends: ORA + 1000 }), ORA).data, 'Scade oggi');
  assert.equal(statoCodice(c(), ORA).data, 'Nessuna scadenza');
});

test('campagne: fasi, conteggi e offerta di partenza solo nella demo', () => {
  const m1 = { id: 'm1', status: 'sent', date: ORA - 9 * G }, chiusa = { ...m1, ends: ORA - 1 };
  assert.equal(offertaDi(m1).code, 'AUTUMN15');
  assert.deepEqual(offertaDi(m1, true), { code: null, budget: null, ends: null });
  assert.deepEqual(offertaDi({ ...m1, code: null }).code, null);
  assert.equal(faseCampagna(m1, ORA), 'attive');
  assert.equal(faseCampagna(m1, ORA, true), 'finite');
  assert.equal(faseCampagna(chiusa, ORA), 'finite');
  const elenco = [m1, { id: 'x', status: 'live', date: ORA }, { id: 'y', status: 'draft', date: ORA }, { id: 'z', status: 'scheduled', date: ORA + G }, { id: 'w', status: 'sent', date: ORA - G }];
  assert.deepEqual(conteggiCampagne(elenco, ORA), { all: 5, attive: 2, arrivo: 2, finite: 1 });
});

test('resa di una campagna: l’incasso registrato, altrimenti gli ordini col suo codice nel suo periodo', () => {
  const stato = { orders: [
    ordine('0', 20, 10), ordine('a', 12, 100, { code: 'C', discount: 10 }), ordine('b', 8, 100, { code: 'C', discount: 10 }),
    ordine('c', 7, 100, { code: 'D', discount: 10 }), ordine('d', 1, 100, { code: 'C', discount: 10 }),
  ] };
  const c = { id: 'k', status: 'sent', date: ORA - 10 * G, code: 'C', budget: 45, ends: ORA - 5 * G };
  assert.deepEqual(resaCampagna(c, stato, ORA), { ordini: 1, vendite: 90, ritorno: 2 });
  assert.equal(resaCampagna({ ...c, budget: null }, stato, ORA).ritorno, null);
  assert.equal(resaCampagna({ ...c, ends: null }, stato, ORA).ordini, 2);
  assert.equal(resaCampagna({ ...c, code: null }, stato, ORA), null);
  assert.equal(resaCampagna({ ...c, status: 'scheduled' }, stato, ORA), null);
  assert.deepEqual(resaCampagna({ ...c, date: ORA - 60 * G, ends: ORA - 55 * G }, stato, ORA, true), { ordini: 0, vendite: 0, ritorno: 0 });
  // Demo: l'incasso è scritto nella campagna e vince sul codice.
  assert.deepEqual(resaCampagna({ ...c, code: null, orders: 12, revenue: 450 }, stato, ORA), { ordini: 12, vendite: 450, ritorno: 10 });
  // Due campagne con lo stesso codice: ogni ordine una volta sola.
  assert.equal(venditeCampagne([{ ...c, ends: null }, { ...c, id: 'k2', ends: null }], stato, ORA), 180);
});

test('avanzamento dell’offerta e fine a sera', () => {
  const inizio = ORA - 10 * G, c = { id: 'k', status: 'sent', date: inizio, ends: ORA + 10 * G };
  const x = corsaCampagna(c, ORA);
  assert.equal(x.quota, 0.5);
  assert.equal(x.testo, 'Ancora 10 giorni');
  assert.equal(corsaCampagna({ ...c, ends: ORA - 1 }, ORA).testo, 'Offerta finita');
  assert.equal(corsaCampagna({ ...c, status: 'draft', date: ORA + G, ends: ORA + 8 * G }, ORA).testo, 'Durerà 7 giorni');
  assert.equal(corsaCampagna({ ...c, ends: null }, ORA), null);
  // Una bozza vera non ha un giorno d'invio: si dice solo fino a quando vale l'offerta.
  assert.deepEqual(corsaCampagna({ ...c, status: 'draft' }, ORA, true), { quota: 0, date: '', testo: 'Fino al 9 nov' });
  assert.equal(corsaCampagna(c, ORA).date, '20 ott – 9 nov');
  const fine = new Date(fineDopo(ORA, '7'));
  assert.deepEqual([fine.getDate(), fine.getMonth(), fine.getHours()], [6, 10, 23]);
  assert.equal(giorniA(fine.getTime(), ORA), 7);
});

test('campi delle finestre: importi con la virgola, percentuali fino a 100, valori vuoti', () => {
  assert.deepEqual(['', ' ', '30', '29,90', '29.9', '€ 5', '0', '-3', 'x', '1.234,5', '3,456'].map(leggiImporto), [undefined, undefined, 30, 29.9, 29.9, 5, null, null, null, null, null]);
  assert.deepEqual([['percent', '10'], ['percent', '100'], ['percent', '150'], ['percent', ''], ['amount', '7,50'], ['shipping', '—']].map(([a, b]) => leggiValore(a, b)), [10, 100, null, null, 7.5, 0]);
  assert.deepEqual(extraCodice({ minimo: '', durata: '', nota: ' ' }, ORA), {});
  assert.deepEqual(extraCodice({ minimo: '35', durata: '7', nota: 'Estate' }, ORA), { min: 35, ends: fineDopo(ORA, 7), note: 'Estate' });
  assert.deepEqual(extraCampagna({ codice: '', budget: '', durata: '' }, ORA), { code: null, budget: null, ends: null });
  assert.deepEqual(extraCampagna({ codice: 'C', budget: '80', durata: '14' }, ORA), { code: 'C', budget: 80, ends: fineDopo(ORA, 14) });
});

test('copia di una campagna: stessa durata dal nuovo inizio; codici proposti solo se usabili', () => {
  const c = { id: 'k', status: 'sent', date: ORA - 20 * G, code: 'C', budget: 10, ends: fineDopo(ORA - 20 * G, 14) };
  assert.deepEqual(copiaOfferta(c, ORA, true), { code: 'C', budget: 10, ends: fineDopo(ORA, 14) });
  assert.equal(copiaOfferta({ ...c, ends: null }, ORA, true).ends, null);
  const s = [{ code: 'A', active: true, starts: 0 }, { code: 'B', active: false, starts: 0 }, { code: 'F', active: true, starts: ORA + G }, { code: 'E', active: true, starts: 0, ends: ORA - 1 }];
  assert.deepEqual(codiciScelta(s, ORA), ['A', 'F']);
});
