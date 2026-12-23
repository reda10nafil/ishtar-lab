// Fatture ai rivenditori nel pannello: traduzione dal server, controlli, adattatore con un'API finta, stato «scaduta»,
// indicatori, conti dei rivenditori, filtri, passaggi di stato nella demo e fatture dimostrative. Nessuna rete.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fatture, fatturaDaServer, erroreFattura, totaleRighe, statoVisibile, giorniRitardo, indicatoriFatture, contiRivenditori,
  filtraFatture, conStato, transizioneFattura, fattureDemo, soloDemo, scadenzaDa, giornoDi, chiaveFattura, trovaPerChiave,
  opzioniDataCorta,
} from '../frontend/ishtar-lab/moduli/fatture.mjs';
import elenco from '../frontend/ishtar-lab/moduli/elenco.mjs';
import { NonSupportato } from '../frontend/ishtar-lab/moduli/motore.mjs';

function finta(risposta = () => ({})) {
  const chiamate = [];
  const api = async (path, method = 'GET', body) => { chiamate.push({ path, method, body }); return risposta(path, method, body); };
  return { api, chiamate };
}

const DEST = { nome: 'Caffè Aurora', referente: 'Lia', email: null, partita_iva: 'IT0123', indirizzo: 'Via Roma 1', citta: 'Bari', cap: '70100', paese: 'it' };
const SERVER = {
  id: 'fat_1', numero: '2026/0003', stato: 'inviata', rivenditore_id: 'riv_1', destinatario: DEST, giorni_pagamento: 14,
  data_emissione: '2026-12-10', scadenza: '2026-12-24', pagata_il: null, annullata_il: null,
  righe: [{ descrizione: 'Gonne in lino', quantita: 3, prezzo: 42.5, importo: 127.5 }], totale: 127.5, nota: null,
  creata_il: '2026-12-10T09:00:00.000Z',
};
const riga = (desc, qty, price) => ({ desc, qty, price });
const bozza = (extra = {}) => ({
  id: 'inv-nuova', number: null, status: 'bozza', stockist: 'riv_1', to: DEST, termsDays: 14, issued: null, due: null,
  paidOn: null, cancelledOn: null, lines: [riga('Gonne in lino', 3, 42.5)], total: 127.5, note: '', t: 1, ...extra,
});

test('fatture: traduzione dal server e registrazione fra gli adattatori', () => {
  assert.deepEqual(fatturaDaServer(SERVER), {
    id: 'fat_1', number: '2026/0003', status: 'inviata', stockist: 'riv_1', to: DEST, termsDays: 14,
    issued: '2026-12-10', due: '2026-12-24', paidOn: null, cancelledOn: null,
    lines: [{ desc: 'Gonne in lino', qty: 3, price: 42.5 }], total: 127.5, note: '', t: Date.parse('2026-12-10T09:00:00.000Z'),
  });
  assert.equal(fatturaDaServer({ ...SERVER, stato: 'strano' }).status, 'bozza', 'uno stato sconosciuto non diventa mai «pagata»');
  assert.ok(elenco.includes(fatture));
  assert.equal(fatture.chiave, 'invoices');
  assert.equal(fatture.gruppo, 'fatture');
});

test('fatture: totale in centesimi e controlli prima della chiamata, in italiano', () => {
  assert.equal(totaleRighe([riga('a', 3, 0.1), riga('b', 1, 0.2)]), 0.5, 'niente 0.30000000000000004');
  assert.equal(erroreFattura(bozza()), '');
  assert.match(erroreFattura(bozza({ stockist: '' })), /rivenditore/);
  assert.match(erroreFattura(bozza({ lines: [] })), /almeno una riga/);
  assert.match(erroreFattura(bozza({ lines: [riga(' ', 1, 1)] })), /descrizione/);
  assert.match(erroreFattura(bozza({ lines: [riga('x', 1.5, 1)] })), /quantità/);
  assert.match(erroreFattura(bozza({ lines: [riga('x', 0, 1)] })), /quantità/);
  assert.match(erroreFattura(bozza({ lines: [riga('x', 1, 1.234)] })), /prezzo/);
  assert.match(erroreFattura(bozza({ lines: [riga('x', 1, -1)] })), /prezzo/);
  assert.match(erroreFattura(bozza({ lines: [riga('x', 1, 0)] })), /più di zero/);
  assert.match(erroreFattura(bozza({ lines: Array.from({ length: 51 }, () => riga('x', 1, 1)) })), /50 righe/);
  assert.match(erroreFattura(bozza({ termsDays: 400 })), /365/);
  assert.match(erroreFattura(bozza({ termsDays: 2.5 })), /giorni/);
  assert.match(erroreFattura(bozza({ note: 'x'.repeat(501) })), /500/);
});

test('fatture: carica, crea una bozza, crea e segna inviata', async () => {
  const { api, chiamate } = finta((path, method) => (method === 'GET' ? { fatture: [SERVER] } : { fattura: { ...SERVER, id: 'fat_9' } }));
  const avvisi = [];
  const ctx = { api, avviso: t => avvisi.push(t) };
  const [f] = await fatture.carica(api);
  assert.equal(f.id, 'fat_1');
  assert.equal(await fatture.crea(bozza({ note: '  Consegna  ', lines: [riga('  Gonne  ', 2, 10)] }), ctx), 'fat_9');
  assert.equal(await fatture.crea(bozza({ status: 'inviata', issued: '2026-12-21' }), ctx), 'fat_9');
  assert.deepEqual(chiamate.slice(1), [
    { path: '/api/m/fatture', method: 'POST', body: { rivenditore_id: 'riv_1', giorni_pagamento: 14, righe: [{ descrizione: 'Gonne', quantita: 2, prezzo: 10 }], nota: 'Consegna' } },
    { path: '/api/m/fatture', method: 'POST', body: { rivenditore_id: 'riv_1', giorni_pagamento: 14, righe: [{ descrizione: 'Gonne in lino', quantita: 3, prezzo: 42.5 }], nota: null } },
    { path: '/api/m/fatture/fat_9/stato', method: 'POST', body: { stato: 'inviata', data: '2026-12-21' } },
  ]);
  await assert.rejects(fatture.crea(bozza({ lines: [] }), ctx), NonSupportato);
  await assert.rejects(fatture.crea(bozza({ status: 'pagata' }), ctx), NonSupportato);
  assert.equal(chiamate.length, 4, 'nessuna chiamata per una fattura sbagliata');
});

test('fatture: se l\'invio non riesce la bozza resta salvata e lo si dice', async () => {
  const { api } = finta((path) => { if (path.endsWith('/stato')) throw new Error('server spento'); return { fattura: { ...SERVER, id: 'fat_9' } }; });
  const avvisi = [];
  assert.equal(await fatture.crea(bozza({ status: 'inviata', issued: '2026-12-21' }), { api, avviso: (t, e) => avvisi.push([t, e]) }), 'fat_9');
  assert.equal(avvisi.length, 1);
  assert.match(avvisi[0][0], /bozza è salvata/i);
  assert.equal(avvisi[0][1], true);
});

test('fatture: modifica di una bozza (solo i campi toccati), cambi di stato, eliminazione', async () => {
  const { api, chiamate } = finta();
  const ctx = { api, avviso: () => {} };
  const b = bozza({ id: 'fat_2' });
  await fatture.aggiorna(b, { ...b, note: 'Gennaio', total: 999 }, ctx);
  await fatture.aggiorna(b, { ...b, lines: [riga('Camicie', 2, 30)], total: 60, termsDays: 30 }, ctx);
  await fatture.aggiorna(b, { ...b, status: 'inviata', issued: '2026-12-21', due: '2027-01-04', number: '2026/0001' }, ctx);
  const inviata = fatturaDaServer(SERVER);
  await fatture.aggiorna(inviata, { ...inviata, status: 'pagata', paidOn: '2026-12-20' }, ctx);
  const pagata = { ...inviata, status: 'pagata', paidOn: '2026-12-20' };
  await fatture.aggiorna(pagata, { ...pagata, status: 'inviata', paidOn: null }, ctx);
  await fatture.aggiorna(inviata, { ...inviata, status: 'annullata', cancelledOn: '2026-12-21' }, ctx);
  await fatture.elimina(b, ctx);
  assert.deepEqual(chiamate, [
    { path: '/api/m/fatture/fat_2', method: 'POST', body: { nota: 'Gennaio' } },
    { path: '/api/m/fatture/fat_2', method: 'POST', body: { righe: [{ descrizione: 'Camicie', quantita: 2, prezzo: 30 }], giorni_pagamento: 30 } },
    { path: '/api/m/fatture/fat_2/stato', method: 'POST', body: { stato: 'inviata', data: '2026-12-21' } },
    { path: '/api/m/fatture/fat_1/stato', method: 'POST', body: { stato: 'pagata', data: '2026-12-20' } },
    { path: '/api/m/fatture/fat_1/stato', method: 'POST', body: { stato: 'inviata' } },
    { path: '/api/m/fatture/fat_1/stato', method: 'POST', body: { stato: 'annullata', data: '2026-12-21' } },
    { path: '/api/m/fatture/fat_2', method: 'DELETE', body: undefined },
  ]);
});

test('fatture: ciò che il server rifiuterebbe si ferma prima, con il motivo', async () => {
  const { api, chiamate } = finta();
  const ctx = { api, avviso: () => {} };
  const inviata = fatturaDaServer(SERVER);
  await assert.rejects(fatture.aggiorna(inviata, { ...inviata, note: 'x' }, ctx), /Solo una bozza/);
  await assert.rejects(fatture.elimina(inviata, ctx), /annullala/);
  await assert.rejects(fatture.aggiorna(inviata, { ...inviata, paidOn: '2026-12-20' }, ctx), /stato/);
  await assert.rejects(fatture.aggiorna(inviata, { ...inviata, status: 'bozza' }, ctx), /non torna bozza/);
  await assert.rejects(fatture.aggiorna(inviata, { ...inviata, colore: 'rosso' }, ctx), NonSupportato);
  const b = bozza({ id: 'fat_2' });
  await assert.rejects(fatture.aggiorna(b, { ...b, status: 'pagata', paidOn: '2026-12-21' }, ctx), /inviata/);
  await assert.rejects(fatture.aggiorna(b, { ...b, lines: [] }, ctx), /almeno una riga/);
  assert.equal(chiamate.length, 0);
  // Solo campi calcolati (numero, scadenza, totale): nessuna chiamata, nessun errore.
  await fatture.aggiorna(inviata, { ...inviata, number: '2026/0009', total: 1 }, ctx);
  assert.equal(chiamate.length, 0);
});

test('fatture: «scaduta» si calcola sul giorno, non si salva', () => {
  const f = fatturaDaServer(SERVER); // scade il 24 dicembre
  assert.equal(statoVisibile(f, '2026-12-24'), 'inviata', 'il giorno di scadenza non è ancora ritardo');
  assert.equal(statoVisibile(f, '2026-12-25'), 'scaduta');
  assert.equal(giorniRitardo(f, '2027-01-02'), 9, 'il ritardo attraversa il cambio di mese e di anno');
  assert.equal(giorniRitardo(f, '2026-12-20'), 0);
  assert.equal(statoVisibile({ ...f, status: 'pagata' }, '2027-02-01'), 'pagata');
  assert.equal(scadenzaDa('2026-12-21', 14), '2027-01-04');
  assert.equal(scadenzaDa('2028-02-15', 14), '2028-02-29');
  assert.equal(giornoDi(new Date(2026, 0, 31, 23, 59).getTime()), '2026-01-31', 'giorno del calendario locale');
});

const ELENCO = [
  { ...bozza({ id: 'a', total: 50 }) },
  { ...fatturaDaServer(SERVER), id: 'b', stockist: 'riv_1', total: 100, issued: '2026-12-01', due: '2026-12-15' }, // scaduta
  { ...fatturaDaServer(SERVER), id: 'c', stockist: 'riv_2', to: { ...DEST, nome: 'Bottega Neri' }, total: 40, issued: '2026-12-18', due: '2027-01-01', number: '2026/0004' },
  { ...fatturaDaServer(SERVER), id: 'd', status: 'pagata', stockist: 'riv_2', to: { ...DEST, nome: 'Bottega Neri' }, total: 70, issued: '2026-11-01', paidOn: '2026-11-21' }, // 20 giorni
  { ...fatturaDaServer(SERVER), id: 'e', status: 'pagata', stockist: 'riv_1', total: 30, issued: '2026-12-01', paidOn: '2026-12-11' }, // 10 giorni
  { ...fatturaDaServer(SERVER), id: 'f', status: 'annullata', stockist: 'riv_1', total: 999, issued: '2026-12-02', cancelledOn: '2026-12-03' },
];

test('fatture: indicatori (da incassare, scadute, incassato a 30 giorni, giorni medi)', () => {
  assert.deepEqual(indicatoriFatture(ELENCO, '2026-12-20'), {
    daIncassare: { totale: 140, numero: 2 },
    scadute: { totale: 100, numero: 1, rivenditori: 1, nome: 'Caffè Aurora' },
    incassato30: { totale: 100, numero: 2 },
    giorniMedi: 15,
    termini: { da: 14, a: 14 },
    bozze: 1,
  });
  // Al 21 dicembre il pagamento del 21 novembre esce dagli ultimi 30 giorni.
  assert.deepEqual(indicatoriFatture(ELENCO, '2026-12-21').incassato30, { totale: 30, numero: 1 });
  assert.equal(indicatoriFatture([], '2026-12-20').giorniMedi, null);
});

test('fatture: conti dei rivenditori, dal più esposto', () => {
  // Contano le emesse (inviate, scadute, pagate): non la bozza «a» né l'annullata «f».
  assert.deepEqual(contiRivenditori(ELENCO, '2026-12-20'), [
    { stockist: 'riv_1', nome: 'Caffè Aurora', numero: 2, fatturato: 130, aperto: 100, scaduto: 100 },
    { stockist: 'riv_2', nome: 'Bottega Neri', numero: 2, fatturato: 110, aperto: 40, scaduto: 0 },
  ]);
  // Tutto pagato: il conto resta, con saldo 0 («Saldato»), dopo chi deve ancora.
  const saldato = ELENCO.map(f => (f.stockist === 'riv_2' && f.status === 'inviata' ? { ...f, status: 'pagata', paidOn: '2026-12-19' } : f));
  assert.deepEqual(contiRivenditori(saldato, '2026-12-20').map(c => [c.stockist, c.aperto, c.fatturato]), [['riv_1', 100, 130], ['riv_2', 0, 110]]);
  assert.deepEqual(contiRivenditori([bozza()], '2026-12-20'), [], 'una sola bozza non apre un conto');
});

test('fatture: scadute di più rivenditori senza nome, termini diversi, nessuna fattura emessa', () => {
  const due = [...ELENCO, { ...ELENCO[1], id: 'g', stockist: 'riv_2', to: { ...DEST, nome: 'Bottega Neri' }, termsDays: 30 }];
  const k = indicatoriFatture(due, '2026-12-20');
  assert.deepEqual(k.scadute, { totale: 200, numero: 2, rivenditori: 2, nome: null });
  assert.deepEqual(k.termini, { da: 14, a: 30 });
  assert.equal(indicatoriFatture([bozza()], '2026-12-20').termini, null, 'senza fatture emesse non ci sono termini da dire');
});

test('fatture: indirizzo della scheda (numero con il trattino, id solo per le bozze) e data corta', () => {
  const numerata = { ...fatturaDaServer(SERVER), number: '2026/0006' };
  assert.equal(chiaveFattura(numerata), '2026-0006');
  assert.equal(chiaveFattura(bozza()), 'inv-nuova');
  const tutte = [numerata, bozza()];
  assert.equal(trovaPerChiave(tutte, '2026-0006'), numerata);
  assert.equal(trovaPerChiave(tutte, 'inv-nuova').status, 'bozza');
  assert.equal(trovaPerChiave(tutte, 'fat_1'), null, 'una fattura numerata non si apre più col suo id');
  assert.equal(trovaPerChiave(tutte, '2026-9999'), null);
  assert.equal(trovaPerChiave(tutte, ''), null);
  assert.equal(trovaPerChiave(tutte, undefined), null);
  assert.deepEqual(opzioniDataCorta('2026-10-28', '2026-12-20'), { day: 'numeric', month: 'short' });
  assert.deepEqual(opzioniDataCorta('2025-12-30', '2026-01-02'), { day: 'numeric', month: 'short', year: 'numeric' }, 'l\'anno resta se non è quello del pannello');
});

test('fatture: filtri e ordine (bozze in cima, poi dalla più recente)', () => {
  const ids = (filtro) => filtraFatture(ELENCO, filtro, '2026-12-20').map(f => f.id);
  assert.deepEqual(ids({}), ['a', 'c', 'f', 'b', 'e', 'd']);
  assert.deepEqual(ids({ stato: 'scaduta' }), ['b']);
  assert.deepEqual(ids({ stato: 'inviata' }), ['c'], '«inviata» mostra quelle ancora nei termini');
  assert.deepEqual(ids({ stato: 'pagata' }), ['e', 'd']);
  assert.deepEqual(ids({ testo: 'neri' }), ['c', 'd']);
  assert.deepEqual(ids({ testo: '0004' }), ['c']);
});

test('fatture: passaggi di stato nel browser (demo) con numero per anno, mai riusato', () => {
  const elencoDemo = [
    { ...bozza({ id: 'x1' }), status: 'annullata', number: '2026/0002', issued: '2026-03-01' },
    { ...bozza({ id: 'x2' }), status: 'pagata', number: '2025/0007', issued: '2025-12-30' },
  ];
  const inviata = conStato(bozza(), 'inviata', '2026-12-21', elencoDemo, { numera: true });
  assert.equal(inviata.number, '2026/0003', 'anche il numero di una fattura annullata resta occupato');
  assert.equal(inviata.issued, '2026-12-21');
  assert.equal(inviata.due, '2027-01-04');
  assert.equal(conStato(bozza(), 'inviata', '2026-12-21', elencoDemo, { numera: false }).number, null, 'con i dati reali il numero lo dà il server');
  const pagata = conStato(inviata, 'pagata', '2026-12-28', []);
  assert.equal(pagata.paidOn, '2026-12-28');
  assert.equal(conStato(pagata, 'inviata', '2026-12-29', []).paidOn, null);
  assert.equal(conStato(inviata, 'annullata', '2026-12-22', []).cancelledOn, '2026-12-22');
  assert.throws(() => conStato(inviata, 'pagata', '2026-12-01', []), /prima dell'emissione/);
  assert.throws(() => conStato(bozza(), 'pagata', '2026-12-21', []), /inviata/);
  assert.equal(transizioneFattura('pagata', 'annullata'), 'Prima segna la fattura come non pagata.');
  assert.equal(transizioneFattura('bozza', 'annullata'), 'Una bozza non si annulla: eliminala.');
  assert.equal(transizioneFattura('inviata', 'pagata'), '');
});

test('fatture: demo dai rivenditori dimostrativi, sempre uguale, e isolata dal database', () => {
  const ora = new Date(2026, 11, 21, 10).getTime();
  const riv = [{ id: 'stk-1', name: 'Atelier Lumi', town: 'Milano', contact: 'Sara' }, { id: 'stk-2', name: 'Bottega Neri', town: 'Torino', contact: '' }];
  const demo = fattureDemo(riv, ora);
  assert.deepEqual(demo, fattureDemo(riv, ora), 'deterministica');
  assert.ok(demo.length >= 5);
  assert.ok(demo.every(f => f.id.startsWith('inv-demo-') && riv.some(r => r.id === f.stockist) && erroreFattura(f) === ''));
  const stati = new Set(demo.map(f => statoVisibile(f, '2026-12-21')));
  for (const s of ['bozza', 'inviata', 'scaduta', 'pagata']) assert.ok(stati.has(s), `c'è almeno una fattura ${s}`);
  assert.ok(demo.every(f => Math.abs(f.total - totaleRighe(f.lines)) < 1e-9));
  const numeri = demo.filter(f => f.number).map(f => f.number);
  assert.equal(new Set(numeri).size, numeri.length, 'numeri tutti diversi');
  assert.deepEqual(fattureDemo([], ora), []);
  assert.deepEqual(soloDemo([...demo.slice(0, 2), { ...demo[0], id: 'fat_01XYZ' }]).map(f => f.id), demo.slice(0, 2).map(f => f.id));
});
