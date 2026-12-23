// Pulsanti «Annulla ordine» e «Crea reso» della scheda ordine: quando compaiono e quale stato producono (nessun DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { azioniOrdine, righeRendibili, senzaOrdine, nuovoReso, idOrdineDaTitolo, firmaOrdine, totaleOrdine, destinazioneProposta } from '../frontend/ishtar-lab/moduli/azioni-ordine.mjs';
import { resi, risolutore } from '../frontend/ishtar-lab/moduli/ordini.mjs';
import { NonSupportato } from '../frontend/ishtar-lab/moduli/motore.mjs';

const CATALOGO = [
  { id: 'prod_A', sku: 'SKU-001', name: 'Sneaker Urban' },
  { id: 'prod_B', sku: 'SKU-002', name: 'Borsa Tela' },
];
const risolvi = risolutore(CATALOGO);
const riga = (id, extra = {}) => ({ id, titolo: 'Sneaker Urban', sku: 'SKU-001', quantita: 2, prezzo: 50, preparate: 0, spedite: 0, consegnate: 0, in_reso: 0, rese: 0, rendibili: 0, ...extra });
const scheda = (extra = {}) => ({
  id: 'order_1', numero: 7, canale: 'online', annullato: false,
  righe: [riga('ordli_1')], resi: [], azioni: { annulla: true, incassa: false, passo: 'prepara' }, ...extra,
});
const ordine = (extra = {}) => ({ id: 'order_1', n: 7, channel: 'online', fulfil: 'unfulfilled', pay: 'paid', lines: [{ pid: 'prod_A', qty: 2, price: 50 }], ...extra });

test('ordine online non preparato: si annulla, nessun reso', () => {
  assert.deepEqual(azioniOrdine({ scheda: scheda(), ordine: ordine(), risolvi }), { annulla: true, reso: [], resoAperto: false });
});

test('ordine già preparato in parte: il server non lo annulla, il pulsante non compare', () => {
  const s = scheda({ azioni: { annulla: false }, righe: [riga('ordli_1', { preparate: 1 })] });
  assert.equal(azioniOrdine({ scheda: s, ordine: ordine(), risolvi }).annulla, false);
});

test('vendita della cassa: si annulla finché non ha un reso, e i pezzi si possono rendere', () => {
  const s = scheda({ canale: 'cassa', azioni: { annulla: false }, righe: [riga('ordli_1', { preparate: 2, consegnate: 2, rendibili: 2 })] });
  const a = azioniOrdine({ scheda: s, ordine: ordine({ channel: 'shop', fulfil: 'collected' }), risolvi });
  assert.equal(a.annulla, true);
  assert.equal(a.reso[0].max, 2);
  // Con un reso, anche già rimborsato, l'annullo rimetterebbe due volte in magazzino gli stessi pezzi.
  const con = fase => azioniOrdine({ scheda: { ...s, resi: [{ id: 'return_1', numero: 1, fase }] }, ordine: ordine({ channel: 'shop' }), risolvi });
  assert.deepEqual(['ricevuto', 'rimborsato', 'annullato'].map(f => con(f).annulla), [false, false, true]);
});

test('ordine annullato o scheda assente: nessun pulsante', () => {
  assert.deepEqual(azioniOrdine({ scheda: scheda({ annullato: true }), ordine: ordine(), risolvi }), { annulla: false, reso: [], resoAperto: false });
  assert.deepEqual(azioniOrdine({ scheda: null, ordine: ordine(), risolvi }), { annulla: false, reso: [], resoAperto: false });
});

test('righe rendibili: i pezzi li conta il server, solo con un prodotto del catalogo', () => {
  const s = scheda({
    righe: [
      riga('ordli_1', { quantita: 3, spedite: 3, in_reso: 1, rendibili: 2 }),
      riga('ordli_2', { titolo: 'Borsa Tela', sku: 'SKU-002', quantita: 1, spedite: 1, rese: 1 }),
      riga('ordli_3', { titolo: 'Prodotto sconosciuto', sku: 'ALTRO', quantita: 1, spedite: 1, rendibili: 1 }),
      riga('ordli_4', { titolo: 'Borsa Tela', sku: 'SKU-002', quantita: 2, spedite: 0, preparate: 2, prezzo: 20 }),
    ],
  });
  assert.equal(righeRendibili({ righe: [riga('x', { rendibili: 1, quantita: 3, prezzo: 19.99, pagato: 50.9745 })] }, risolvi)[0].prezzo.toFixed(4), '16.9915', 'si rende quanto è stato pagato, con sconto e IVA');
  assert.deepEqual(righeRendibili(s, risolvi), [{ rid: 'ordli_1', pid: 'prod_A', titolo: 'Sneaker Urban', max: 2, prezzo: 50 }]);
});

test('ordine spedito: reso possibile, annullo no', () => {
  const s = scheda({ azioni: { annulla: false }, righe: [riga('ordli_1', { preparate: 2, spedite: 2, rendibili: 2 })] });
  const a = azioniOrdine({ scheda: s, ordine: ordine({ fulfil: 'shipped' }), risolvi });
  assert.equal(a.annulla, false);
  assert.deepEqual(a.reso, [{ rid: 'ordli_1', pid: 'prod_A', titolo: 'Sneaker Urban', max: 2, prezzo: 50 }]);
});

test('reso ancora aperto sull’ordine: niente secondo reso (il pannello ne mostra uno per ordine)', () => {
  for (const fase of ['richiesto', 'approvato', 'ricevuto']) {
    const s = scheda({ azioni: { annulla: false }, righe: [riga('ordli_1', { quantita: 3, spedite: 3, in_reso: 1 })], resi: [{ id: 'return_1', numero: 2, fase }] });
    assert.deepEqual(azioniOrdine({ scheda: s, ordine: ordine({ fulfil: 'shipped' }), risolvi }), { annulla: false, reso: [], resoAperto: true }, fase);
  }
  const chiuso = scheda({ azioni: { annulla: false }, righe: [riga('ordli_1', { quantita: 3, spedite: 3, rese: 1, rendibili: 2 })], resi: [{ id: 'return_1', numero: 2, fase: 'rimborsato' }, { id: 'return_2', numero: 3, fase: 'annullato' }] });
  assert.equal(azioniOrdine({ scheda: chiuso, ordine: ordine({ fulfil: 'shipped' }), risolvi }).reso.length, 1);
});

test('annullo: un elenco nuovo senza l’ordine, l’originale resta com’era', () => {
  const elenco = [ordine({ id: 'a' }), ordine({ id: 'b' })];
  const dopo = senzaOrdine(elenco, 'a');
  assert.deepEqual(dopo.map(o => o.id), ['b']);
  assert.equal(elenco.length, 2);
  assert.notEqual(dopo, elenco);
  assert.deepEqual(senzaOrdine(elenco, 'x').map(o => o.id), ['a', 'b']);
});

test('nuovo reso nella forma del pannello', () => {
  const r = nuovoReso({ ordine: ordine({ id: 'order_1' }), riga: { rid: 'ordli_1', pid: 'prod_A', titolo: 'Sneaker Urban', max: 2, prezzo: 49.9 }, quantita: 2, motivo: '  Taglia sbagliata ', ora: 1000, id: 'R-nuovo-1' });
  assert.deepEqual(r, { id: 'R-nuovo-1', order: 'order_1', t: 1000, reason: 'Taglia sbagliata', pid: 'prod_A', qty: 2, step: 0, refund: 99.8, rid: 'ordli_1' });
});

test('reso al banco: nasce ricevuto con la destinazione, e l’adattatore la manda con la richiesta', async () => {
  const cassa = ordine({ channel: 'shop', fulfil: 'collected' }), rigaCassa = { rid: 'ordli_1', pid: 'prod_A', titolo: 'Sneaker Urban', max: 2, prezzo: 50 };
  const r = nuovoReso({ ordine: cassa, riga: rigaCassa, quantita: 1, motivo: 'Difettoso o danneggiato', ora: 1, id: 'R-nuovo-3', dest: 'scarta' });
  assert.deepEqual([r.step, r.dest], [2, 'scarta']);
  assert.equal(nuovoReso({ ordine: cassa, riga: rigaCassa, quantita: 1, motivo: '', ora: 1, id: 'R-x' }).dest, 'rimetti');
  assert.equal('dest' in nuovoReso({ ordine: ordine(), riga: rigaCassa, quantita: 1, motivo: '', ora: 1, id: 'R-x', dest: 'scarta' }), false);
  assert.deepEqual(['difetto', 'taglia', 'altro', ''].map(destinazioneProposta), ['scarta', 'rimetti', 'rimetti', 'rimetti']);
  let corpo = null;
  const api = async (path, method, body) => {
    if (method === 'POST') { corpo = body; return { id: 'return_7' }; }
    return path === '/api/catalogo' ? { products: CATALOGO } : { ordine: scheda({ canale: 'cassa', richieste: [], ordini: [{ id: 'order_1' }] }) };
  };
  await resi.crea(r, { api, stato: {}, server: new Map(), avviso() {} });
  assert.deepEqual(corpo, { ordine_id: 'order_1', righe: [{ id: 'ordli_1', quantita: 1 }], nota: 'Difettoso o danneggiato', destinazione: 'scarta' });
});

test('nuovo reso: quantità fuori dai limiti rifiutata prima di toccare lo stato', () => {
  const base = { ordine: ordine(), riga: { rid: 'ordli_1', pid: 'prod_A', titolo: 'Sneaker Urban', max: 2, prezzo: 50 }, motivo: '', ora: 1, id: 'R-x' };
  for (const quantita of [0, 3, 1.5, NaN, -1]) assert.throws(() => nuovoReso({ ...base, quantita }), /quantità/i, String(quantita));
  assert.throws(() => nuovoReso({ ...base, riga: null, quantita: 1 }), /prodotto/i);
  assert.equal(nuovoReso({ ...base, motivo: 'x'.repeat(900), quantita: 1 }).reason.length, 500);
});

test('il nuovo reso passa dall’adattatore dei resi: POST con la riga scelta, anche se lo stesso prodotto è su due righe', async () => {
  const chiamate = [];
  const SCHEDA = scheda({
    righe: [riga('ordli_1', { quantita: 1, spedite: 0 }), riga('ordli_2', { quantita: 2, spedite: 2, rendibili: 2 })],
    richieste: [{ ordine_id: 'order_1', righe: [{ id: 'ordli_1' }, { id: 'ordli_2' }] }],
  });
  const api = async (path, method = 'GET', body) => {
    chiamate.push({ path, method, body });
    if (path === '/api/m/ordini/order_1') return { ordine: SCHEDA };
    if (path === '/api/catalogo') return { products: CATALOGO };
    if (path === '/api/m/ordini/resi' && method === 'POST') return { id: 'return_9' };
    throw new Error('inatteso ' + path);
  };
  const nuovo = nuovoReso({ ordine: ordine(), riga: righeRendibili(SCHEDA, risolvi)[0], quantita: 2, motivo: 'Difetto', ora: 1, id: 'R-nuovo-2' });
  const id = await resi.crea(nuovo, { api, stato: { products: CATALOGO }, server: new Map(), avviso() {} });
  assert.equal(id, 'return_9');
  const post = chiamate.find(c => c.method === 'POST');
  assert.deepEqual(post.body, { ordine_id: 'order_1', righe: [{ id: 'ordli_2', quantita: 2 }], nota: 'Difetto' });
});

test('l’adattatore dei resi rifiuta una riga indicata che non appartiene all’ordine', async () => {
  const api = async path => (path === '/api/catalogo' ? { products: CATALOGO } : { ordine: scheda() });
  await assert.rejects(resi.crea({ order: 'order_1', pid: 'prod_A', qty: 1, rid: 'ordli_altro' }, { api, stato: {}, server: new Map() }), NonSupportato);
});

test('totale del dialog uguale a quello della scheda: righe − sconto + spedizione', () => {
  assert.equal(totaleOrdine({ lines: [{ qty: 1, price: 10 }], discount: 0, shipping: 6.1 }), 16.1);
  assert.equal(totaleOrdine({ lines: [{ qty: 2, price: 9.99 }, { qty: 1, price: 0.015 }], discount: 5, shipping: 0 }), 15);
  assert.equal(totaleOrdine({}), 0);
});

test('titolo della scheda → id dell’ordine', () => {
  assert.equal(idOrdineDaTitolo('Order #order_01ABC'), 'order_01ABC');
  assert.equal(idOrdineDaTitolo('  Order #12 '), '12');
  // in italiano lo strato delle lingue mostra il titolo come «Ordine #…»: valgono tutte e due le forme
  assert.equal(idOrdineDaTitolo('Ordine #order_01ABC'), 'order_01ABC');
  assert.equal(idOrdineDaTitolo(' Ordine #12 '), '12');
  assert.equal(idOrdineDaTitolo('Ordini #12'), null);
  assert.equal(idOrdineDaTitolo('Customer Mario'), null);
  assert.equal(idOrdineDaTitolo(''), null);
  assert.equal(idOrdineDaTitolo(undefined), null);
});

test('firma dell’ordine: cambia con la copia del server dell’ordine o dei suoi resi, non con altri ordini', () => {
  const server = new Map([
    ['orders', [ordine({ id: 'a' }), ordine({ id: 'b' })]],
    ['returns', [{ id: 'R-1', order: 'b', step: 0 }]],
  ]);
  const prima = firmaOrdine(server, 'a');
  server.set('orders', [ordine({ id: 'a' }), ordine({ id: 'b', fulfil: 'shipped' })]);
  assert.equal(firmaOrdine(server, 'a'), prima);
  server.set('orders', [ordine({ id: 'a', fulfil: 'shipped' }), ordine({ id: 'b' })]);
  assert.notEqual(firmaOrdine(server, 'a'), prima);
  const dopo = firmaOrdine(server, 'a');
  server.set('returns', [{ id: 'R-2', order: 'a', step: 0 }]);
  assert.notEqual(firmaOrdine(server, 'a'), dopo);
  assert.equal(typeof firmaOrdine(new Map(), 'a'), 'string');
});
