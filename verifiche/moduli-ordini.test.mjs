// Adattatori ordini, bozze e resi: traduzioni e decisioni con un'API finta (nessuna rete).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ordini, bozze, resi, annullati, ordineDaServer, bozzaDaServer, resoDaServer, risolutore, righeOrdine, eventiDa, passiEvasione,
  contoOrdine, offertaPer, corpoVendita, importoDa, restoDa, indirizzoConsegna, pagamentoDa, evasioneDa,
} from '../frontend/ishtar-lab/moduli/ordini.mjs';
import { NonSupportato } from '../frontend/ishtar-lab/moduli/motore.mjs';

// API finta: registra le chiamate e risponde con la funzione data.
function finta(risposta = () => ({})) {
  const chiamate = [];
  const api = async (path, method = 'GET', body) => { chiamate.push({ path, method, body }); return risposta(path, method, body); };
  return { api, chiamate };
}
const scritture = chiamate => chiamate.filter(c => c.method !== 'GET');
const contesto = (api, extra = {}) => {
  const avvisi = [];
  return { api, avvisi, stato: { products: CATALOGO, orders: [], returns: [] }, server: new Map(), idServer: id => id, ...extra, avviso: t => avvisi.push(t) };
};

const CATALOGO = [
  { id: 'prod_A', sku: 'SKU-001', name: 'Sneaker Urban' },
  { id: 'prod_B', sku: 'SKU-002', name: 'Borsa Tela' },
  { id: 'prod_C', sku: 'SKU-003', name: 'Tosca' },
  { id: 'prod_D', sku: 'SKU-004', name: 'Tosca' },
];
const risolvi = risolutore(CATALOGO);

const SCHEDA = {
  id: 'order_1', numero: 1004, creato_il: '2026-11-20T10:00:00.000Z', cliente: { id: 'cus_1', nome: 'Prova Cliente', email: 'p@x.it' },
  canale: 'online', pagamento: 'captured', evasione: 'fulfilled', annullato: false, totale: 104.9,
  righe: [
    { id: 'ordli_1', titolo: 'Sneaker Urban', sku: 'SKU-001', quantita: 1, prezzo: 89.9 },
    { id: 'ordli_2', titolo: 'Prodotto di un’altra azienda', sku: 'ALTRO-9', quantita: 2, prezzo: 5 },
  ],
  importi: { articoli: 99.9, spedizione: 5, tasse: 0, sconti: 0, totale: 104.9 },
  consegna: [{ nome: 'Corriere espresso', importo: 5 }],
  cronologia: [
    { titolo: 'Packed by Ishtar Lab', dettaglio: null, quando: '2026-11-20T12:00:00.000Z' },
    { titolo: 'Payment received', dettaglio: null, quando: '2026-11-20T10:05:00.000Z' },
    { titolo: 'Order placed on the online shop', dettaglio: null, quando: '2026-11-20T10:00:00.000Z' },
  ],
  nota: 'Lasciare al portiere',
  ordini: [{ id: 'order_1', numero: 1004, stato: 'pending' }],
  richieste: [], resi: [],
};

test('ordine dal server nella forma del pannello', () => {
  const o = ordineDaServer(SCHEDA, risolvi);
  assert.deepEqual(o, {
    id: 'order_1', n: 1004, t: Date.parse(SCHEDA.creato_il), customer: 'cus_1', channel: 'online',
    lines: [{ pid: 'prod_A', qty: 1, price: 89.9 }, { pid: null, qty: 2, price: 5, titolo: 'Prodotto di un’altra azienda' }],
    discount: 0, shipping: 5, pay: 'paid', fulfil: 'packed', method: 'Corriere espresso',
    events: [
      { t: Date.parse('2026-11-20T10:00:00.000Z'), what: 'Order placed on the online shop' },
      { t: Date.parse('2026-11-20T10:05:00.000Z'), what: 'Payment received' },
      { t: Date.parse('2026-11-20T12:00:00.000Z'), what: 'Packed by Ishtar Lab' },
    ],
    note: 'Lasciare al portiere',
  });
});

test('ordine dal server: incassi e rimborsi del database per il conto economico', () => {
  const pagato = ordineDaServer({
    ...SCHEDA, totale: 18.3, importi: { ...SCHEDA.importi, totale: 18.3 },
    pagamenti: [
      { id: 'pay_1', importo: 30.5, incassato_il: '2026-12-21T02:08:58.335Z', rimborsato: 10, rimborsi: [{ importo: 10, quando: '2026-12-21T02:09:16.690Z' }] },
      { id: 'pay_2', importo: 5, incassato_il: null, rimborsato: 0, rimborsi: [] },
    ],
  }, risolvi);
  assert.deepEqual(pagato.money, {
    total: 18.3,
    paid: [{ amount: 30.5, t: Date.parse('2026-12-21T02:08:58.335Z') }],
    refunds: [{ amount: 10, t: Date.parse('2026-12-21T02:09:16.690Z') }],
  }, 'un pagamento non ancora incassato non conta');
  assert.deepEqual(ordineDaServer({ ...SCHEDA, pagamenti: [] }, risolvi).money, { total: 104.9, paid: [], refunds: [] });
  assert.equal('money' in ordineDaServer(SCHEDA, risolvi), false, 'senza elenco dei pagamenti il campo non c\'è');
});

test('codice sconto dell’ordine: uno solo in `code`, più d’uno anche in `codes` con quanto hanno tolto', () => {
  assert.ok(!('code' in ordineDaServer({ ...SCHEDA, codici: [] }, risolvi)));
  const uno = ordineDaServer({ ...SCHEDA, codici: [{ codice: 'PROVA10', importo: 10 }] }, risolvi);
  assert.deepEqual([uno.code, uno.codes], ['PROVA10', undefined]);
  const due = ordineDaServer({ ...SCHEDA, codici: [{ codice: 'PROVA10', importo: 10 }, { codice: 'POSTA', importo: 5 }] }, risolvi);
  assert.deepEqual([due.code, due.codes], ['PROVA10', [{ code: 'PROVA10', amount: 10 }, { code: 'POSTA', amount: 5 }]]);
});

test('invarianti che il pannello dà per scontati', () => {
  const casi = [
    SCHEDA,
    { ...SCHEDA, canale: 'cassa', evasione: 'collected', pagato_con: 'contanti', consegna: [], cliente: { id: null, nome: 'Walk-in' }, nota: null },
    { ...SCHEDA, canale: 'ingrosso', pagamento: 'partially_refunded', evasione: 'partially_delivered', numero: undefined, cronologia: [] },
    { ...SCHEDA, totale: 94.9, righe: [{ ...SCHEDA.righe[0], pieno: 89.9, pagato: 79.9 }, SCHEDA.righe[1]], importi: { ...SCHEDA.importi, sconti: 10, totale: 94.9 } },
  ];
  for (const s of casi) {
    const o = ordineDaServer(s, risolvi);
    assert.ok(Number.isFinite(o.n), 'n numerico: il pannello fa max(n)+1');
    assert.equal(typeof o.method, 'string', '«Mark shipped» usa method.replace');
    assert.ok(o.events.length >= 1 && o.events.every((e, i, a) => !i || a[i - 1].t <= e.t), 'eventi dal più vecchio');
    assert.ok(['online', 'shop', 'wholesale'].includes(o.channel));
    assert.ok(['paid', 'pending', 'refunded'].includes(o.pay));
    assert.ok(['unfulfilled', 'packed', 'shipped', 'delivered', 'collected'].includes(o.fulfil));
    assert.equal(o.discount, s.importi.sconti, 'lo sconto è quello dell’ordine');
    const totale = Math.round((o.lines.reduce((t, l) => t + l.qty * l.price, 0) - o.discount + o.shipping) * 100) / 100;
    assert.equal(totale, s.totale, 'prezzi con IVA inclusa: righe − sconto + spedizione = totale del database');
    assert.ok(o.lines.every(l => l.pid === null || CATALOGO.some(p => p.id === l.pid)), 'mai pid sconosciuti');
  }
  const cassa = ordineDaServer(casi[1], risolvi);
  assert.equal(cassa.channel, 'shop');
  assert.equal(cassa.method, 'Cash');
  assert.equal(cassa.customer, undefined);
  assert.equal(cassa.note, undefined);
  assert.equal(ordineDaServer(casi[2], risolvi).n, 0);
  // Dopo un reso ricevuto il totale del database cala: il pannello toglie il rimborso da sé, lo sconto non cambia.
  assert.equal(ordineDaServer({ ...SCHEDA, totale: 15 }, risolvi).discount, 0);
});

test('conto dell’ordine: righe − sconto + spedizione = totale, sommando ciò che si legge', () => {
  const cent = n => Math.round(n * 100 + 1e-7);
  const riga = (n, quantita, prezzo, iva, perCento = 0) => ({ id: n, titolo: n, sku: n, quantita, prezzo, pieno: prezzo * quantita * iva, pagato: prezzo * quantita * iva * (1 - perCento / 100) });
  const legge = o => o.lines.reduce((s, l) => s + cent(l.qty * l.price), 0) - cent(o.discount) + cent(o.shipping);
  // Online: prezzi senza IVA, trasporto con IVA. 48,7756 + 26,901 + 8,418 = 84,09 e non 84,10.
  const online = contoOrdine([riga('a', 2, 19.99, 1.22), riga('b', 3, 7.35, 1.22)], { spedizione: 8.418, spedizione_piena: 8.418, sconti: 3 });
  assert.equal(legge(online), 8409);
  assert.deepEqual([online.discount, online.shipping], [0, 8.42], 'nessuno sconto inventato per far tornare i centesimi');
  // Cassa con il 15%: prezzi interi com’erano, l’arrotondamento sta nello sconto. Dopo un reso i totali di Medusa calano, qui no.
  const cassa = contoOrdine([riga('a', 3, 19.99, 1, 15), riga('b', 1, 7.35, 1, 15)], { spedizione: 0, sconti: 6.5, totale: 40 });
  assert.deepEqual(cassa.lines.map(l => l.price), [19.99, 7.35]);
  assert.deepEqual([cassa.discount, legge(cassa)], [10.1, 5722]);
  // Codice sulla spedizione: si vede il prezzo pieno e quanto toglie.
  const posta = contoOrdine([riga('a', 1, 10, 1.22)], { spedizione: 0, spedizione_piena: 6.1 });
  assert.deepEqual([posta.shipping, posta.discount, legge(posta)], [6.1, 6.1, 1220]);
  let casi = 0;
  for (const p of [0.99, 7.35, 19.99, 33.33]) for (const q of [1, 2, 3, 7]) for (const iva of [1, 1.04, 1.1, 1.22]) for (const sconto of [0, 7, 12.5, 15]) for (const sped of [0, 4.5 * iva, 6.9 * iva]) {
    const righe = [riga('a', q, p, iva, sconto), riga('b', 1, 12.49, 1.22, sconto)];
    const o = contoOrdine(righe, { spedizione: sped }); casi++;
    assert.equal(legge(o), cent(righe.reduce((s, r) => s + r.pagato, 0) + sped), JSON.stringify([p, q, iva, sconto, sped]));
    assert.ok(o.discount >= 0 && (sconto > 0 || o.discount === 0) && o.lines.every(l => l.price > 0));
  }
  assert.equal(casi, 768);
  assert.deepEqual(contoOrdine([], {}), { lines: [], discount: 0, shipping: 0 });
});

test('stati di pagamento ed evasione', () => {
  assert.equal(pagamentoDa('captured'), 'paid');
  assert.equal(pagamentoDa('refunded'), 'refunded');
  assert.equal(pagamentoDa('partially_refunded'), 'refunded');
  for (const s of ['not_paid', 'awaiting', 'authorized', 'partially_captured', 'requires_action', undefined]) assert.equal(pagamentoDa(s), 'pending');
  assert.equal(evasioneDa('not_fulfilled'), 'unfulfilled');
  assert.equal(evasioneDa('partially_fulfilled'), 'unfulfilled');
  assert.equal(evasioneDa('partially_shipped'), 'packed');
  assert.equal(evasioneDa('shipped'), 'shipped');
  assert.equal(evasioneDa('delivered'), 'delivered');
  assert.equal(evasioneDa('collected'), 'collected');
  assert.equal(evasioneDa('strano'), 'unfulfilled');
});

test('risolutore: SKU, poi nome solo se unico, altrimenti null', () => {
  assert.equal(risolvi({ sku: 'sku-002 ' }), 'prod_B');
  assert.equal(risolvi({ titolo: 'Borsa tela' }), 'prod_B');
  assert.equal(risolvi({ titolo: 'Tosca' }), null, 'due prodotti con lo stesso nome');
  assert.equal(risolvi({ sku: 'SKU-004', titolo: 'Tosca' }), 'prod_D');
  assert.equal(risolvi({ sku: 'NO', titolo: 'Nessuno' }), null);
  // Stesso prodotto e prezzo in due righe (due aziende): una riga sola.
  assert.equal(righeOrdine([{ sku: 'SKU-001', quantita: 1, prezzo: 10, pagato: 12.2 }, { sku: 'SKU-001', quantita: 2, prezzo: 10, pagato: 24.4 }], risolvi)[0].paid.toFixed(2), '36.60', 'pagato delle righe unite');
  assert.deepEqual(righeOrdine([{ sku: 'SKU-001', quantita: 1, prezzo: 10 }, { sku: 'SKU-001', quantita: 2, prezzo: 10 }, { sku: 'X', quantita: 1, prezzo: 1 }, { sku: 'Y', quantita: 1, prezzo: 1 }], risolvi),
    [{ pid: 'prod_A', qty: 3, price: 10 }, { pid: null, qty: 1, price: 1 }, { pid: null, qty: 1, price: 1 }]);
  // Senza un prodotto del catalogo resta il titolo del database.
  assert.deepEqual(righeOrdine([{ sku: 'X', titolo: ' Fuori catalogo ', quantita: 1, prezzo: 1 }], risolvi), [{ pid: null, qty: 1, price: 1, titolo: 'Fuori catalogo' }]);
  assert.deepEqual(eventiDa({ creato_il: '2026-11-01T00:00:00.000Z' }), [{ t: Date.parse('2026-11-01T00:00:00.000Z'), what: 'Order created' }]);
});

test('carica ordini: tutto l’elenco, una scheda per ordine vivo, annullati esclusi', async () => {
  const { api, chiamate } = finta(path => {
    if (path === '/api/catalogo') return { products: CATALOGO };
    if (path === '/api/m/ordini?tutte=1') return { ordini: [{ id: 'order_1', annullato: false }, { id: 'og_2', annullato: false }, { id: 'order_3', annullato: true }] };
    if (path === '/api/m/ordini/order_1') return { ordine: SCHEDA };
    if (path === '/api/m/ordini/og_2') return { ordine: { ...SCHEDA, id: 'og_2', numero: 1005, ordini: [{ id: 'order_2a' }, { id: 'order_2b' }] } };
    if (path === '/api/m/ordini/resi?vista=tutti') return { resi: [] };
    throw new Error(`inatteso ${path}`);
  });
  const [elenco] = await Promise.all([ordini.carica(api), resi.carica(api)]);
  assert.deepEqual(elenco.map(o => o.id), ['order_1', 'og_2']);
  assert.ok(!chiamate.some(c => c.path.includes('order_3')), 'nessuna scheda per gli annullati');
  // Ordini e resi letti insieme usano la stessa lettura: una scheda per ordine, un solo catalogo.
  assert.equal(chiamate.filter(c => c.path === '/api/m/ordini/order_1').length, 1);
  assert.equal(chiamate.filter(c => c.path === '/api/catalogo').length, 1);
});

// T12, D14: gli annullati con denaro mosso si leggono a parte, per il conto economico; nessuna scheda per gli altri.
test('carica annullati: solo incassi e rimborsi degli annullati con denaro mosso, in una chiave di sola lettura', async () => {
  const { api, chiamate } = finta(path => {
    if (path === '/api/catalogo') return { products: CATALOGO };
    if (path === '/api/m/ordini?tutte=1') return { ordini: [
      { id: 'order_1', annullato: false, pagamento: 'captured' },
      { id: 'order_r', annullato: true, pagamento: 'refunded' },
      { id: 'order_p', annullato: true, pagamento: 'partially_refunded' },
      { id: 'order_n', annullato: true, pagamento: 'canceled' },
      { id: 'order_a', annullato: true, pagamento: 'not_paid' },
    ] };
    if (path === '/api/m/ordini/order_1') return { ordine: SCHEDA };
    if (path === '/api/m/ordini/order_r') return { ordine: { ...SCHEDA, id: 'order_r', annullato: true, importi: { totale: 0 },
      pagamenti: [{ importo: 30.5, incassato_il: '2026-11-20T10:00:00.000Z', rimborsi: [{ importo: 30.5, quando: '2026-12-02T09:00:00.000Z' }] }] } };
    if (path === '/api/m/ordini/order_p') return { ordine: { ...SCHEDA, id: 'order_p', annullato: true } }; // senza pagamenti: escluso
    throw new Error(`inatteso ${path}`);
  });
  const [vivi, morti] = await Promise.all([ordini.carica(api), annullati.carica(api)]);
  assert.deepEqual(vivi.map(o => o.id), ['order_1']);
  assert.deepEqual(morti, [{ id: 'order_r', money: { total: 0, paid: [{ amount: 30.5, t: Date.parse('2026-11-20T10:00:00.000Z') }], refunds: [{ amount: 30.5, t: Date.parse('2026-12-02T09:00:00.000Z') }] } }]);
  assert.ok(!chiamate.some(c => /order_[na]$/.test(c.path)), 'nessuna scheda per gli annullati senza denaro');
  assert.equal(chiamate.filter(c => c.path === '/api/m/ordini?tutte=1').length, 1, 'un solo elenco per vivi e annullati');
  assert.equal(annullati.chiave, 'cancelledMoney');
  assert.equal(annullati.soloReale, true);
  assert.ok(!annullati.crea && !annullati.aggiorna && !annullati.elimina, 'sola lettura');
  assert.ok(ordini.rileggi.includes('cancelledMoney'), 'annullando un ordine dal pannello si rilegge anche il conto');
});

// Il server dà gli ordini dal più recente; il pannello originale li tiene dal più vecchio (aggiunge in fondo e prende
// l'ultimo come «ultimo ordine» del cliente): la lettura li rimette in ordine di data.
test('carica ordini: dal più vecchio al più recente, come nel pannello originale', async () => {
  const { api } = finta(path => {
    if (path === '/api/catalogo') return { products: CATALOGO };
    if (path === '/api/m/ordini?tutte=1') return { ordini: [{ id: 'order_new', annullato: false }, { id: 'order_old', annullato: false }] };
    if (path === '/api/m/ordini/order_new') return { ordine: { ...SCHEDA, id: 'order_new', numero: 1010, creato_il: '2026-12-20T10:00:00.000Z', cronologia: [] } };
    if (path === '/api/m/ordini/order_old') return { ordine: { ...SCHEDA, id: 'order_old', numero: 1001, creato_il: '2026-10-01T10:00:00.000Z', cronologia: [] } };
    throw new Error(`inatteso ${path}`);
  });
  const elenco = await ordini.carica(api);
  assert.deepEqual(elenco.map(o => o.id), ['order_old', 'order_new']);
});

const RESO = {
  id: 'return_1', numero: 7, ordine_id: 'order_2b', creato_il: '2026-11-21T09:00:00.000Z', fase: 'ricevuto', importo: 89.9, rimborso: null,
  voci: [{ id: 'ordli_9', titolo: 'Sneaker Urban', quantita: 1, motivo: 'Taglia sbagliata', nota: null }],
};

test('reso dal server: ordine diviso, prodotto dalla riga, fasi', () => {
  const mappe = { ordineDi: new Map([['order_2b', 'og_2']]), pidRiga: new Map([['ordli_9', 'prod_A']]), risolvi };
  assert.deepEqual(resoDaServer(RESO, mappe), {
    id: 'R-7', ref: 'return_1', order: 'og_2', t: Date.parse(RESO.creato_il), reason: 'Taglia sbagliata', pid: 'prod_A', qty: 1, step: 2, refund: 89.9,
  });
  const r = resoDaServer({ ...RESO, fase: 'rimborsato', rimborso: { importo: 50 }, voci: [{ id: 'z', titolo: 'Borsa Tela', quantita: 2, nota: 'Rotta' }] }, {});
  assert.equal(r.order, 'order_2b');
  assert.equal(r.pid, null, 'senza mappe né risolutore il prodotto resta sconosciuto');
  assert.equal(r.step, 3);
  assert.equal(r.refund, 50);
  assert.equal(r.reason, 'Rotta');
  assert.equal('refundT' in r, false, 'senza data del rimborso il campo non c\'è');
  const datato = resoDaServer({ ...RESO, fase: 'rimborsato', rimborso: { importo: 50, quando: '2026-12-02T09:30:00.000Z' } }, {});
  assert.equal(datato.refundT, Date.parse('2026-12-02T09:30:00.000Z'), 'la data del rimborso serve al conto economico');
  assert.equal(resoDaServer({ ...RESO, fase: 'richiesto' }).step, 0);
  assert.equal(resoDaServer({ ...RESO, fase: 'approvato', voci: [] }).pid, null);
  // Ricevuto: non più di quanto Medusa dice dovuto al cliente.
  assert.equal(resoDaServer({ ...RESO, rimborsabile: 80.91 }).refund, 80.91);
  assert.equal(resoDaServer({ ...RESO, rimborsabile: 0 }).refund, 89.9);
  assert.equal(resoDaServer({ ...RESO, fase: 'approvato', rimborsabile: 50 }).refund, 89.9);
});

test('carica resi: annullati esclusi, ordine e prodotto dalle schede degli ordini', async () => {
  const { api } = finta(path => {
    if (path === '/api/catalogo') return { products: CATALOGO };
    if (path === '/api/m/ordini?tutte=1') return { ordini: [{ id: 'og_2' }] };
    if (path === '/api/m/ordini/og_2') return { ordine: { ...SCHEDA, id: 'og_2', ordini: [{ id: 'order_2a' }, { id: 'order_2b' }], righe: [{ id: 'ordli_9', sku: 'SKU-002', titolo: 'x', quantita: 1, prezzo: 1 }] } };
    if (path === '/api/m/ordini/resi?vista=tutti') return { resi: [RESO, { ...RESO, id: 'return_2', numero: 8, fase: 'annullato' }] };
    throw new Error(`inatteso ${path}`);
  });
  const elenco = await resi.carica(api);
  assert.equal(elenco.length, 1);
  assert.equal(elenco[0].order, 'og_2');
  assert.equal(elenco[0].pid, 'prod_B', 'dallo SKU della riga, non dal titolo del reso');
});

test('bozza dal server', () => {
  const b = bozzaDaServer({ id: 'order_d1', numero: 31, creata_il: '2026-11-19T08:00:00.000Z', cliente_id: 'cus_1', nota: null,
    righe: [{ id: 'ordli_d1', titolo: 'Borsa Tela', prezzo: 25, quantita: 2 }, { id: 'ordli_d2', titolo: 'Tosca', prezzo: 9, quantita: 1 }] }, risolvi);
  assert.deepEqual(b, {
    id: 'D-31', ref: 'order_d1', t: Date.parse('2026-11-19T08:00:00.000Z'), customer: 'cus_1',
    lines: [{ pid: 'prod_B', qty: 2, price: 25, rid: 'ordli_d1' }, { pid: null, qty: 1, price: 9, rid: 'ordli_d2', titolo: 'Tosca' }], note: '', by: null,
  });
});

// ─── Ordini: modifiche ─────────────────────────────────────────────────────────────────────────────────────────────
const BASE = ordineDaServer(SCHEDA, risolvi);
const conEvento = (o, what) => ({ ...o, events: [...o.events, { t: 1, what }] });

// API finta con la scheda attuale dell'ordine nel database.
const conScheda = ordine => finta((path, method) => method === 'GET' && path === '/api/m/ordini/order_1' ? { ordine } : {});

test('Mark paid → incassa; Move on → avanza, un passo alla volta dallo stato del database', async () => {
  const { api, chiamate } = conScheda({ evasione: 'not_fulfilled', pagamento: 'not_paid' });
  await ordini.aggiorna({ ...BASE, pay: 'pending', fulfil: 'unfulfilled' }, conEvento({ ...BASE, pay: 'paid', fulfil: 'shipped' }, 'Shipped'), contesto(api));
  assert.deepEqual(chiamate.map(c => `${c.method} ${c.path}`), [
    'GET /api/m/ordini/order_1', 'POST /api/m/ordini/order_1/incassa', 'POST /api/m/ordini/order_1/avanza', 'POST /api/m/ordini/order_1/avanza',
  ]);
});

test('stato del pannello vecchio: già preparato o già pagato nel database, nessun passo in più', async () => {
  const { api, chiamate } = conScheda({ evasione: 'fulfilled', pagamento: 'captured' });
  await ordini.aggiorna({ ...BASE, pay: 'pending', fulfil: 'unfulfilled' }, { ...BASE, pay: 'paid', fulfil: 'packed' }, contesto(api));
  assert.equal(scritture(chiamate).length, 0, '«Mark packed» non spedisce un ordine già preparato');
  const b = conScheda({ evasione: 'fulfilled', pagamento: 'captured' });
  await ordini.aggiorna({ ...BASE, fulfil: 'unfulfilled' }, { ...BASE, fulfil: 'shipped' }, contesto(b.api));
  assert.deepEqual(scritture(b.chiamate).map(c => c.path), ['/api/m/ordini/order_1/avanza']);
});

test('undo di «Mark packed» → colli disfatti azienda per azienda', async () => {
  const { api, chiamate } = conScheda({ evasione: 'fulfilled', richieste: [{ ordine_id: 'order_1', azienda_id: 'sel_1', stato: 'preparata' }, { ordine_id: 'order_1', azienda_id: 'sel_2', stato: 'spedita' }] });
  await ordini.aggiorna({ ...BASE, fulfil: 'packed' }, { ...BASE, fulfil: 'unfulfilled' }, contesto(api));
  assert.deepEqual(scritture(chiamate).map(c => c.path), ['/api/m/evasioni/order_1/sel_1/riapri']);
  const gia = conScheda({ evasione: 'shipped', richieste: [] });
  await assert.rejects(ordini.aggiorna({ ...BASE, fulfil: 'packed' }, { ...BASE, fulfil: 'unfulfilled' }, contesto(gia.api)), NonSupportato);
  assert.equal(scritture(gia.chiamate).length, 0);
});

test('modifiche non salvabili: nessuna chiamata e NonSupportato', async () => {
  const { api, chiamate } = finta();
  const ctx = contesto(api);
  await assert.rejects(ordini.aggiorna({ ...BASE, fulfil: 'shipped' }, { ...BASE, fulfil: 'packed' }, ctx), NonSupportato);
  await assert.rejects(ordini.aggiorna({ ...BASE, channel: 'shop', fulfil: 'collected' }, { ...BASE, channel: 'shop', fulfil: 'delivered' }, ctx), NonSupportato);
  await assert.rejects(ordini.aggiorna(BASE, { ...BASE, pay: 'pending' }, ctx), NonSupportato);
  await assert.rejects(ordini.aggiorna({ ...BASE, pay: 'pending' }, { ...BASE, pay: 'paid', customer: 'cus_2' }, ctx), NonSupportato, 'niente incasso a metà');
  await assert.rejects(ordini.aggiorna(BASE, { ...BASE, pay: 'refunded' }, ctx), NonSupportato, 'rimborso senza reso');
  assert.equal(chiamate.length, 0);
});

test('campi derivati: eventi, pid riparati e rimborso fatto dal reso non generano chiamate', async () => {
  const { api, chiamate } = finta();
  const ctx = contesto(api, { stato: { products: CATALOGO, returns: [{ order: 'order_1', step: 3 }] } });
  await ordini.aggiorna(BASE, conEvento(BASE, 'Refunded €10'), ctx);
  await ordini.aggiorna(BASE, { ...BASE, lines: [{ pid: 'prod_B', qty: 1, price: 89.9 }, BASE.lines[1]] }, ctx);
  await ordini.aggiorna(BASE, conEvento({ ...BASE, pay: 'refunded' }, 'Refunded €10 for R-7'), ctx);
  assert.equal(chiamate.length, 0);
});

test('passi di evasione', () => {
  assert.deepEqual(passiEvasione('unfulfilled', 'packed'), { avanti: 1 });
  assert.deepEqual(passiEvasione('unfulfilled', 'delivered'), { avanti: 3 });
  assert.deepEqual(passiEvasione('packed', 'unfulfilled'), { avanti: 0, riapri: true });
  assert.throws(() => passiEvasione('delivered', 'shipped'), NonSupportato);
  assert.throws(() => passiEvasione('collected', 'delivered'), NonSupportato);
});

test('ordine sparito: annullo (cassa con il suo), mai più di uno insieme', async () => {
  const { api, chiamate } = finta();
  await ordini.elimina({ ...BASE, channel: 'shop' }, contesto(api));
  await ordini.elimina(BASE, contesto(api));
  assert.deepEqual(chiamate.map(c => `${c.method} ${c.path}`), ['POST /api/m/cassa/vendite/order_1/annulla', 'POST /api/m/ordini/order_1/annulla']);
  const due = contesto(api, { server: new Map([['orders', [BASE, { ...BASE, id: 'order_9' }]]]), stato: { orders: [] } });
  await assert.rejects(ordini.elimina(BASE, due), NonSupportato);
  assert.equal(chiamate.length, 2);
});

// ─── Ordini: creazione ─────────────────────────────────────────────────────────────────────────────────────────────
const CASSA = {
  mancanti: [],
  prodotti: [
    { id: 'prod_A', taglie: [{ id: 'var_A', offerte: [{ id: 'offer_A2', prezzo: 95, disponibili: 9 }, { id: 'offer_A1', prezzo: 89.9, disponibili: 3 }] }] },
    { id: 'prod_B', taglie: [{ id: 'var_B', offerte: [{ id: 'offer_B1', prezzo: 25, disponibili: 0 }] }] },
  ],
};

test('offerta per un prodotto: stesso prezzo, poi scorte, poi prezzo', () => {
  assert.equal(offertaPer(CASSA.prodotti, 'prod_A', 89.9).id, 'offer_A1');
  assert.equal(offertaPer(CASSA.prodotti, 'prod_A', 50).id, 'offer_A1', 'nessun prezzo uguale: la più economica');
  const conScorte = [{ id: 'prod_X', taglie: [{ offerte: [{ id: 'o1', prezzo: 10, disponibili: 0 }] }, { offerte: [{ id: 'o2', prezzo: 12, disponibili: 4 }] }] }];
  assert.equal(offertaPer(conScorte, 'prod_X', 99).id, 'o2', 'prima quelle con scorte');
  assert.equal(offertaPer(CASSA.prodotti, 'prod_Z', 1), null);
});

test('importi e resto della cassa', () => {
  assert.equal(importoDa('€2.50'), 2.5);
  assert.equal(importoDa('2,50 €'), 2.5);
  assert.equal(importoDa('€1,234.50'), 1234.5);
  assert.equal(importoDa('1.234,50 €'), 1234.5);
  assert.equal(importoDa('niente'), 0);
  assert.equal(restoDa([{ what: 'Sold on the shop till · cash, €0.10 change' }]), 0.1);
  assert.equal(restoDa([{ what: 'Sold on the shop till · card' }]), 0);
});

const VENDITA = {
  id: '-Infinity', n: -Infinity, t: 1, channel: 'shop', lines: [{ pid: 'prod_A', qty: 2, price: 89.9 }], discount: 17.98, code: 'PROVA10',
  shipping: 0, pay: 'paid', fulfil: 'collected', method: 'Cash', events: [{ t: 1, what: 'Sold on the shop till · cash, €38.20 change' }], by: 'noor',
};

test('vendita della cassa → POST cassa/vendite con il conto atteso', async () => {
  assert.deepEqual(corpoVendita({ ...VENDITA, method: 'Card on the till', events: [] }, []), {
    righe: [], codice: 'PROVA10', cliente_id: null, metodo: 'carta', ricevuto: null, totale_atteso: 161.82,
  });
  const { api, chiamate } = finta((path, method) => path === '/api/m/cassa' ? CASSA : method === 'POST' ? { vendita: { id: 'order_77', numero: 1010 } } : {});
  const id = await ordini.crea(VENDITA, contesto(api));
  assert.equal(id, 'order_77');
  assert.deepEqual(scritture(chiamate), [{ path: '/api/m/cassa/vendite', method: 'POST', body: {
    righe: [{ offerta_id: 'offer_A1', quantita: 2 }], codice: 'PROVA10', cliente_id: null, metodo: 'contanti', ricevuto: 200.02, totale_atteso: 161.82,
  } }]);
});

test('vendita della cassa rifiutata prima di scrivere: cassa non pronta, prodotto non in vendita o senza scorte', async () => {
  const pronta = (cassa) => finta((path) => path === '/api/m/cassa' ? cassa : {});
  for (const [cassa, riga] of [
    [{ ...CASSA, mancanti: ["There's no sales region"] }, VENDITA.lines[0]],
    [CASSA, { pid: 'prod_Z', qty: 1, price: 1 }],
    [CASSA, { pid: 'prod_A', qty: 4, price: 89.9 }],
    [CASSA, { pid: null, qty: 1, price: 5 }],
  ]) {
    const { api, chiamate } = pronta(cassa);
    await assert.rejects(ordini.crea({ ...VENDITA, lines: [riga] }, contesto(api)), NonSupportato);
    assert.equal(scritture(chiamate).length, 0);
  }
});

const CLIENTE = {
  cliente: { id: 'cus_1', email: 'prova@example.invalid', nome: 'Prova', cognome: 'Cliente' },
  indirizzi: [
    { indirizzo: 'Via Secondaria 2', citta: 'Roma', cap: '00100', paese: 'IT', predefinito_spedizione: false },
    { nome: 'Prova', cognome: 'Cliente', indirizzo: 'Via Roma 1', indirizzo_2: 'int. 3', citta: 'Milano', cap: '20100', paese: 'IT', telefono: ' ', predefinito_spedizione: true },
  ],
};
const NUOVO = {
  id: '1005', n: 1005, t: 1, customer: 'cus_1', channel: 'online', lines: [{ pid: 'prod_A', qty: 1, price: 89.9 }], discount: 0, shipping: 4.95,
  pay: 'paid', fulfil: 'unfulfilled', method: 'Royal Mail Tracked 48', events: [{ t: 1, what: 'Created by Reda in Ishtar Lab' }],
};

test('indirizzo di consegna del cliente', () => {
  assert.deepEqual(indirizzoConsegna(CLIENTE), { nome: 'Prova Cliente', via: 'Via Roma 1, int. 3', citta: 'Milano', cap: '20100', paese: 'it' });
  assert.equal(indirizzoConsegna({ cliente: {}, indirizzi: [{ indirizzo: 'Via X 1', citta: 'Y', cap: '1', paese: 'Italia' }] }), null);
  assert.equal(indirizzoConsegna({}), null);
});

test('nuovo ordine → bozza e conferma; resta da incassare', async () => {
  const { api, chiamate } = finta((path, method) => {
    if (path === '/api/m/cassa') return CASSA;
    if (path === '/api/m/clienti/cus_1') return CLIENTE;
    if (path === '/api/m/ordini/bozze' && method === 'POST') return { id: 'order_50', numero: 1011 };
    return { id: 'order_50' };
  });
  assert.equal(await ordini.crea(NUOVO, contesto(api)), 'order_50');
  assert.deepEqual(scritture(chiamate), [
    { path: '/api/m/ordini/bozze', method: 'POST', body: {
      cliente_id: 'cus_1', email: 'prova@example.invalid', indirizzo: { nome: 'Prova Cliente', via: 'Via Roma 1, int. 3', citta: 'Milano', cap: '20100', paese: 'it' },
      righe: [{ offerta_id: 'offer_A1', quantita: 1 }], consegna: { nome: 'Royal Mail Tracked 48', importo: 4.95 },
    } },
    { path: '/api/m/ordini/bozze/order_50/conferma', method: 'POST', body: {} },
  ]);
  assert.ok(!chiamate.some(c => c.path.endsWith('/incassa')), 'la finestra non chiede il pagamento');
});

test('creazione ripetuta dopo una rilettura fallita: si riusa l’ordine già creato', async () => {
  const ctx = api => contesto(api, { idServer: id => (id === '1005' ? 'order_50' : id) });
  const vivo = finta(path => path === '/api/m/ordini/1005' ? { ordine: { id: 'order_50', canale: 'online', annullato: false } } : {});
  assert.equal(await ordini.crea(NUOVO, ctx(vivo.api)), 'order_50');
  assert.equal(scritture(vivo.chiamate).length, 0);
  // Id provvisorio legato a un ordine annullato o sparito: è davvero un ordine nuovo.
  for (const risposta of [{ ordine: { id: 'order_50', canale: 'online', annullato: true } }, null]) {
    const { api, chiamate } = finta((path, method) => {
      if (path === '/api/m/ordini/1005') { if (!risposta) throw Object.assign(new Error('Order not found'), { stato: 404 }); return risposta; }
      if (path === '/api/m/cassa') return CASSA;
      if (path === '/api/m/clienti/cus_1') return CLIENTE;
      return method === 'POST' ? { id: 'order_60', numero: 1013 } : {};
    });
    assert.equal(await ordini.crea(NUOVO, ctx(api)), 'order_60');
    assert.equal(scritture(chiamate).length, 2);
  }
});

test('nuovo ordine: senza cliente, email o indirizzo non si scrive; conferma fallita avvisa della bozza', async () => {
  const conCliente = scheda => finta(path => path === '/api/m/cassa' ? CASSA : path.startsWith('/api/m/clienti/') ? scheda : {});
  for (const [ordine, scheda] of [[{ ...NUOVO, customer: undefined }, CLIENTE], [NUOVO, { ...CLIENTE, cliente: { email: '' } }], [NUOVO, { ...CLIENTE, indirizzi: [] }]]) {
    const { api, chiamate } = conCliente(scheda);
    await assert.rejects(ordini.crea(ordine, contesto(api)), NonSupportato);
    assert.equal(scritture(chiamate).length, 0);
  }
  const { api } = finta((path, method) => {
    if (path === '/api/m/cassa') return CASSA;
    if (path === '/api/m/clienti/cus_1') return CLIENTE;
    if (path === '/api/m/ordini/bozze' && method === 'POST') return { id: 'order_51', numero: 1012 };
    throw Object.assign(new Error('Not enough stock for Sneaker Urban: 0 left'), { stato: 400 });
  });
  const ctx = contesto(api);
  await assert.rejects(ordini.crea(NUOVO, ctx), /Not enough stock/);
  assert.match(ctx.avvisi[0], /D-1012/);
  await assert.rejects(ordini.crea({ ...NUOVO, channel: 'wholesale' }, contesto(api)), NonSupportato);
});

// ─── Bozze ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const BOZZA_DB = { id: 'order_d1', numero: 31, cliente_id: 'cus_1', email: 'prova@example.invalid', ha_indirizzo: true,
  righe: [{ id: 'ordli_d1', titolo: 'Borsa Tela', prezzo: 25, quantita: 2 }, { id: 'ordli_d2', titolo: 'Tosca', prezzo: 9, quantita: 1 }] };
const BOZZA = bozzaDaServer(BOZZA_DB, risolvi);

test('bozza trasformata in ordine → conferma con quantità e aggiunte', async () => {
  const convertito = { ...NUOVO, customer: 'cus_1', lines: [{ ...BOZZA.lines[0], qty: 3 }, { pid: 'prod_A', qty: 1, price: 89.9 }], events: [{ t: 1, what: 'Converted from draft D-31' }] };
  const { api, chiamate } = finta(path => path === '/api/m/ordini/bozze' ? { bozze: [BOZZA_DB] } : path === '/api/m/cassa' ? CASSA : { id: 'order_d1' });
  const ctx = contesto(api, { server: new Map([['drafts', [BOZZA]]]), stato: { products: CATALOGO, orders: [convertito], drafts: [] } });
  assert.equal(await ordini.crea(convertito, ctx), 'order_d1');
  assert.deepEqual(scritture(chiamate), [{ path: '/api/m/ordini/bozze/order_d1/conferma', method: 'POST', body: {
    righe: [{ id: 'ordli_d1', quantita: 3 }, { id: 'ordli_d2', quantita: 0 }], aggiunte: [{ offerta_id: 'offer_A1', quantita: 1 }],
  } }]);
  // L'eliminazione della bozza che il pannello fa insieme non è un'eliminazione.
  await bozze.elimina(BOZZA, ctx);
  assert.equal(scritture(chiamate).length, 1);
});

test('bozza senza indirizzo o con un altro cliente: dati dalla scheda del cliente', async () => {
  const convertito = { ...NUOVO, customer: 'cus_2', lines: BOZZA.lines, events: [{ t: 1, what: 'Converted from draft D-31' }] };
  const { api, chiamate } = finta(path => path === '/api/m/ordini/bozze' ? { bozze: [{ ...BOZZA_DB, ha_indirizzo: false }] }
    : path === '/api/m/cassa' ? CASSA : path === '/api/m/clienti/cus_2' ? CLIENTE : { id: 'order_d1' });
  await ordini.crea(convertito, contesto(api, { server: new Map([['drafts', [BOZZA]]]) }));
  const corpo = scritture(chiamate)[0].body;
  assert.equal(corpo.cliente_id, 'cus_2');
  assert.equal(corpo.email, 'prova@example.invalid');
  assert.equal(corpo.indirizzo.citta, 'Milano');
  assert.equal(corpo.aggiunte, undefined);
});

test('bozze: eliminazione dal database', async () => {
  const { api, chiamate } = finta();
  await bozze.elimina(BOZZA, contesto(api));
  assert.deepEqual(scritture(chiamate).map(c => [c.method, c.path]), [['DELETE', '/api/m/ordini/bozze/order_d1']]);
});

test('bozze: modifiche non disponibili', async () => {
  const { api, chiamate } = finta();
  await assert.rejects(bozze.aggiorna(BOZZA, { ...BOZZA, note: 'x' }), NonSupportato);
  await bozze.aggiorna(BOZZA, { ...BOZZA, lines: [{ ...BOZZA.lines[0], pid: 'prod_C' }, BOZZA.lines[1]] });
  assert.equal(chiamate.length, 0);
});

// ─── Resi: modifiche ───────────────────────────────────────────────────────────────────────────────────────────────
const R = resoDaServer({ ...RESO, fase: 'richiesto' }, { pidRiga: new Map([['ordli_9', 'prod_A']]) });

test('Approve, Mark received, Refund → azioni del reso; rimborso con l’importo confermato', async () => {
  const { api, chiamate } = finta();
  await resi.aggiorna(R, { ...R, step: 1 }, contesto(api));
  await resi.aggiorna({ ...R, step: 1 }, { ...R, step: 3 }, contesto(api));
  assert.deepEqual(chiamate, [
    { path: '/api/m/ordini/resi/return_1/approva', method: 'POST', body: {} },
    { path: '/api/m/ordini/resi/return_1/ricevi', method: 'POST', body: { destinazione: 'rimetti' } },
    { path: '/api/m/ordini/resi/return_1/rimborsa', method: 'POST', body: { importo: 89.9 } },
  ]);
});

test('arrivo di un reso: la destinazione parte col passo e torna uguale dal server, da sola non si cambia', async () => {
  const { api, chiamate } = finta();
  const prima = { ...R, step: 1 };
  await resi.aggiorna(prima, { ...prima, step: 2, dest: 'scarta' }, contesto(api));
  assert.deepEqual(chiamate, [{ path: '/api/m/ordini/resi/return_1/ricevi', method: 'POST', body: { destinazione: 'scarta' } }]);
  const riletto = resoDaServer({ ...RESO, fase: 'ricevuto', destinazione: 'scarta' }, { pidRiga: new Map([['ordli_9', 'prod_A']]) });
  assert.deepEqual([riletto.step, riletto.dest], [2, 'scarta']);
  assert.equal('dest' in R, false);
  await assert.rejects(resi.aggiorna(riletto, { ...riletto, dest: 'rimetti' }, contesto(api)), NonSupportato);
  await assert.rejects(resi.aggiorna(R, { ...R, step: 1, dest: 'scarta' }, contesto(api)), NonSupportato);
});

test('resi: indietro o altre modifiche non salvabili, pid riparato ignorato', async () => {
  const { api, chiamate } = finta();
  await assert.rejects(resi.aggiorna({ ...R, step: 2 }, { ...R, step: 1 }, contesto(api)), NonSupportato);
  await assert.rejects(resi.aggiorna(R, { ...R, refund: 1 }, contesto(api)), NonSupportato);
  await resi.aggiorna(R, { ...R, pid: 'prod_B' }, contesto(api));
  assert.equal(chiamate.length, 0);
});

test('nuovo reso → riga dell’ordine e ordine dell’azienda; reso sparito → annullo', async () => {
  const { api, chiamate } = finta((path, method) => {
    if (path === '/api/catalogo') return { products: CATALOGO };
    if (path === '/api/m/ordini/og_2') return { ordine: { id: 'og_2', ordini: [{ id: 'order_2a' }, { id: 'order_2b' }],
      righe: [{ id: 'ordli_8', sku: 'SKU-002' }, { id: 'ordli_9', sku: 'SKU-001' }],
      richieste: [{ ordine_id: 'order_2a', righe: [{ id: 'ordli_8' }] }, { ordine_id: 'order_2b', righe: [{ id: 'ordli_9' }] }] } };
    return method === 'POST' ? { id: 'return_5' } : {};
  });
  assert.equal(await resi.crea({ id: 'R-99', order: 'og_2', pid: 'prod_A', qty: 1, reason: 'Prova reso', step: 0, refund: 0, t: 1 }, contesto(api)), 'return_5');
  await resi.elimina(R, contesto(api));
  assert.deepEqual(scritture(chiamate), [
    { path: '/api/m/ordini/resi', method: 'POST', body: { ordine_id: 'order_2b', righe: [{ id: 'ordli_9', quantita: 1 }], nota: 'Prova reso' } },
    { path: '/api/m/ordini/resi/return_1/annulla', method: 'POST', body: {} },
  ]);
});

test('contratto degli adattatori', () => {
  for (const a of [ordini, bozze, resi]) assert.equal(a.gruppo, 'commercio');
  assert.deepEqual([ordini.chiave, bozze.chiave, resi.chiave], ['orders', 'drafts', 'returns']);
  assert.ok(ordini.scorte && resi.scorte);
  assert.ok(ordini.rileggi.includes('customers') && ordini.rileggi.includes('drafts') && ordini.rileggi.includes('returns'));
  assert.deepEqual(resi.rileggi, ['orders']);
  assert.deepEqual(bozze.rileggi, ['orders']);
});
