import { test } from 'node:test';
import assert from 'node:assert/strict';
import { differenzeElenco, piano, chiaviPronte, divisoNome, unitoNome, ms, campiCambiati, NonSupportato, cambiateIntanto, unoAllaVolta, valoriDemo } from '../frontend/ishtar-lab/moduli/motore.mjs';
import clienti, { daServer, versoServer, caricoClienti } from '../frontend/ishtar-lab/moduli/clienti.mjs';

test('differenze per id: nuovi, cambiati e rimossi', () => {
  const prima = [{ id: 'a', v: 1 }, { id: 'b', v: 2 }, { id: 'c', v: 3 }];
  const dopo = [{ id: 'a', v: 1 }, { id: 'b', v: 20 }, { id: 'd', v: 4 }];
  const d = differenzeElenco(prima, dopo);
  assert.deepEqual(d.nuovi.map(x => x.id), ['d']);
  assert.deepEqual(d.cambiati.map(x => x.dopo.id), ['b']);
  assert.deepEqual(d.rimossi.map(x => x.id), ['c']);
});

test('il piano elimina prima, poi aggiorna, poi crea', () => {
  const p = piano({ nuovi: [{ id: 'n' }], cambiati: [{ prima: { id: 'x' }, dopo: { id: 'x', v: 1 } }], rimossi: [{ id: 'r' }] });
  assert.deepEqual(p.map(x => x.tipo), ['elimina', 'aggiorna', 'crea']);
});

test('un gruppo diventa reale solo se tutti i suoi elenchi sono stati letti', () => {
  const adattatori = [{ chiave: 'customers', gruppo: 'commercio' }, { chiave: 'orders', gruppo: 'commercio' }, { chiave: 'discounts', gruppo: 'sconti' }];
  assert.deepEqual([...chiaviPronte(adattatori, new Set(['customers', 'discounts']))].sort(), ['discounts']);
  assert.deepEqual([...chiaviPronte(adattatori, new Set(['customers', 'orders']))].sort(), ['customers', 'orders']);
});

test('tornando alla demo si rimette tutta la copia, anche se il server non ha risposto', () => {
  const foto = { orders: [1, 2], stockists: [3], annullati: [9] };
  assert.deepEqual(valoriDemo(foto, new Set(), ['annullati'], true), { orders: [1, 2], stockists: [3] });
  // Già in demo: niente da rimettere, le modifiche fatte in demo restano.
  assert.deepEqual(valoriDemo(foto, new Set(), ['annullati'], false), {});
  assert.deepEqual(valoriDemo(foto, new Set(['orders', 'pages']), ['annullati'], false), { orders: [1, 2] });
});

test('nomi, date e campi cambiati', () => {
  assert.deepEqual(divisoNome('  Maria  Rossi Bianchi '), { nome: 'Maria', cognome: 'Rossi Bianchi' });
  assert.equal(unitoNome('Maria', null), 'Maria');
  assert.equal(ms('2026-11-21T00:00:00.000Z'), Date.parse('2026-11-21T00:00:00.000Z'));
  assert.equal(ms(null), null);
  assert.deepEqual(campiCambiati({ a: 1, b: [1] }, { a: 1, b: [2], c: 0 }), ['b', 'c']);
});

test('cliente del database → forma del pannello e ritorno', () => {
  const c = daServer({ id: 'cus_1', nome: 'Anna', cognome: 'Verdi', email: 'anna@example.invalid', telefono: '+39 333 0000000', note: 'Allergica al lattice', citta: 'Roma', creato_il: '2026-01-01T00:00:00Z', newsletter: true, consenso: { stato: 'attivo', dal: '2026-12-01T09:00:00.000Z', fonte: 'negozio', finalita: ['campagne'], revocato_il: null, dopo_revoca: null }, rivenditore: true, gruppi: [{ nome: 'VIP' }] });
  assert.equal(c.name, 'Anna Verdi');
  assert.equal(c.phone, '+39 333 0000000');
  assert.equal(c.note, 'Allergica al lattice');
  assert.equal(daServer({ id: 'cus_2', email: 'b@example.invalid' }).phone, '', 'senza telefono: stringa vuota');
  assert.equal(c.priorOrders, 0);
  assert.deepEqual(c.tags, ['Stockist', 'VIP']);
  const s = versoServer({ ...c, email: ' ANNA@example.invalid ' });
  assert.deepEqual(s, { email: 'anna@example.invalid', nome: 'Anna', cognome: 'Verdi', newsletter: true, consenso: { fonte: 'negozio', finalita: ['campagne'] }, rivenditore: true });
});

test('modifica cliente: solo i campi cambiati, la città non si salva senza indirizzo', async () => {
  const chiamate = [], avvisi = [];
  const api = async (...a) => { chiamate.push(a); return {}; };
  const prima = { id: 'cus_1', name: 'Anna Verdi', email: 'a@example.invalid', city: '', consent: false, tags: [] };
  await clienti.aggiorna(prima, { ...prima, consent: true, consentFrom: 'telefono', consentFor: ['automatici'], city: 'Roma' }, { api, avviso: t => avvisi.push(t) });
  assert.deepEqual(chiamate, [['/api/m/clienti/cus_1', 'POST', { newsletter: true, consenso: { fonte: 'telefono', finalita: ['automatici'] } }]]);
  assert.equal(avvisi.length, 1);
  await assert.rejects(clienti.aggiorna(prima, { ...prima, altro: 1 }, { api, avviso: () => {} }), NonSupportato);
});

test('modifica cliente: la nota privata si salva (vuota la cancella)', async () => {
  const chiamate = [];
  const api = async (...a) => { chiamate.push(a); return {}; };
  const prima = { id: 'cus_1', name: 'Anna Verdi', email: 'a@example.invalid', city: '', consent: false, note: '', tags: [] };
  await clienti.aggiorna(prima, { ...prima, note: 'Preferisce il ritiro' }, { api, avviso: () => {} });
  await clienti.aggiorna({ ...prima, note: 'x' }, prima, { api, avviso: () => {} });
  assert.deepEqual(chiamate, [['/api/m/clienti/cus_1', 'POST', { note: 'Preferisce il ritiro' }], ['/api/m/clienti/cus_1', 'POST', { note: '' }]]);
});

test('lettura dei clienti: tutti (tutte=1) e conteggio del database per l\'avviso', async () => {
  const percorsi = [];
  const elenco = await clienti.carica(async p => { percorsi.push(p); return { clienti: [{ id: 'cus_1', email: 'a@example.invalid' }], conteggio: 3 }; });
  assert.equal(elenco.length, 1);
  assert.match(percorsi[0], /tutte=1/);
  assert.deepEqual(caricoClienti(), { caricati: 1, totale: 3 });
  await clienti.carica(async () => ({ clienti: [{ id: 'cus_1' }, { id: 'cus_2' }] }));
  assert.deepEqual(caricoClienti(), { caricati: 2, totale: 2 }, 'senza conteggio: quelli letti');
});

test('creazione cliente: restituisce l\'id del database', async () => {
  const id = await clienti.crea({ id: 'tmp1', name: 'Luca', email: 'l@example.invalid', tags: [], consent: false }, { api: async () => ({ id: 'cus_9' }) });
  assert.equal(id, 'cus_9');
});

test('rilettura dopo un salvataggio: non copre ciò che l\'utente ha scritto nel frattempo', () => {
  const inviati = new Map([['collections', [{ id: 'c1', name: 'Est' }]], ['orders', [{ id: 'o1' }]]]);
  const stato = { collections: [{ id: 'c1', name: 'Estate' }], orders: [{ id: 'o1' }] };
  assert.deepEqual([...cambiateIntanto(['collections', 'orders', 'customers'], inviati, stato)], ['collections']);
  assert.deepEqual([...cambiateIntanto(['collections'], undefined, stato)], []);
});

test('un solo record alla volta: più record spariti insieme sono un errore, non eliminazioni', () => {
  const server = new Map([['returns', [{ id: 'a' }, { id: 'b' }]]]);
  unoAllaVolta({ stato: { returns: [{ id: 'b' }] }, server }, 'returns', 'resi');
  assert.throws(() => unoAllaVolta({ stato: { returns: [] }, server }, 'returns', 'resi'), NonSupportato);
});
