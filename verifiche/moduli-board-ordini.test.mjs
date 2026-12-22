// Packing board degli ordini: colonne, spostamenti ammessi e schede (nessun DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { COLONNE_ORDINI, colonneOrdini, mossaOrdine, conPasso, schedaOrdine, inizialiDi, tintaDi, etaBreve, annullabile, avvisoSpostamento, righeScheda, inizialiProdotto } from '../frontend/ishtar-lab/moduli/board-ordini.mjs';

const ORA = Date.UTC(2026, 11, 21, 12, 0, 0);
const ORE = 3600e3, GIORNI = 24 * ORE;
const ordine = (id, extra = {}) => ({
  id, n: Number(id.replace(/\D/g, '')) || 1, t: ORA - ORE, channel: 'online', customer: 'c1',
  lines: [{ pid: 'p1', qty: 2, price: 30 }], discount: 0, shipping: 5, pay: 'paid', fulfil: 'unfulfilled',
  events: [{ t: ORA - ORE, what: 'Order created' }], ...extra,
});

test('quattro colonne nell’ordine del lavoro', () => {
  assert.deepEqual(COLONNE_ORDINI.map(c => c.id), ['unfulfilled', 'packed', 'shipped', 'delivered']);
});

test('le vendite della cassa e gli ordini ritirati non entrano nella board', () => {
  const col = colonneOrdini([ordine('o1'), ordine('o2', { channel: 'shop', fulfil: 'collected' }), ordine('o3', { fulfil: 'collected' })], { ora: ORA });
  assert.deepEqual(col.flatMap(c => c.schede.map(s => s.id)), ['o1']);
});

test('da preparare e preparati: prima il più vecchio; spediti e consegnati: prima il più recente', () => {
  const ordini = [
    ordine('o1', { t: ORA - 3 * ORE }), ordine('o2', { t: ORA - 5 * ORE }),
    ordine('o3', { fulfil: 'shipped', t: ORA - 9 * ORE, events: [{ t: ORA - 2 * ORE, what: 'Shipped' }] }),
    ordine('o4', { fulfil: 'shipped', t: ORA - 8 * ORE, events: [{ t: ORA - 6 * ORE, what: 'Shipped' }] }),
  ];
  const [prep, , sped] = colonneOrdini(ordini, { ora: ORA });
  assert.deepEqual(prep.schede.map(s => s.id), ['o2', 'o1']);
  assert.deepEqual(sped.schede.map(s => s.id), ['o3', 'o4']);
});

test('consegnati: solo gli ultimi giorni, al massimo un numero fisso, con il conto dei nascosti', () => {
  const vecchio = ordine('o9', { fulfil: 'delivered', t: ORA - 45 * GIORNI, events: [{ t: ORA - 40 * GIORNI, what: 'Delivered' }] });
  const recenti = Array.from({ length: 5 }, (_, i) => ordine(`o${i + 1}`, { fulfil: 'delivered', t: ORA - 2 * GIORNI, events: [{ t: ORA - (i + 1) * ORE, what: 'Delivered' }] }));
  const consegnati = colonneOrdini([vecchio, ...recenti], { ora: ORA, maxConsegnati: 3 })[3];
  assert.deepEqual(consegnati.schede.map(s => s.id), ['o1', 'o2', 'o3']);
  assert.equal(consegnati.nascosti, 2);
  assert.equal(consegnati.conteggio, 5);
});

test('conteggio e valore di colonna: totale = righe − sconto + spedizione', () => {
  const prep = colonneOrdini([ordine('o1'), ordine('o2', { discount: 10 })], { ora: ORA })[0];
  assert.equal(prep.conteggio, 2);
  assert.equal(prep.valore, 65 + 55);
});

test('spostamenti ammessi: un passo avanti, oppure da preparato di nuovo a da preparare', () => {
  assert.equal(mossaOrdine(ordine('o1'), 'packed').ok, true);
  assert.equal(mossaOrdine(ordine('o1', { fulfil: 'packed' }), 'shipped').ok, true);
  assert.equal(mossaOrdine(ordine('o1', { fulfil: 'shipped' }), 'delivered').ok, true);
  assert.equal(mossaOrdine(ordine('o1', { fulfil: 'packed' }), 'unfulfilled').ok, true);
});

test('spostamenti rifiutati, con il motivo', () => {
  const salto = mossaOrdine(ordine('o1'), 'shipped');
  assert.equal(salto.ok, false);
  assert.match(salto.motivo, /un passo/i);
  const indietro = mossaOrdine(ordine('o1', { fulfil: 'shipped' }), 'packed');
  assert.equal(indietro.ok, false);
  assert.match(indietro.motivo, /spedito/i);
  assert.equal(mossaOrdine(ordine('o1'), 'unfulfilled').ok, false); // stessa colonna
  assert.equal(mossaOrdine(ordine('o1', { channel: 'shop', fulfil: 'collected' }), 'delivered').ok, false);
  assert.equal(mossaOrdine(ordine('o1'), 'boh').ok, false);
});

test('spostarsi verso «spediti» chiede conferma: dal pannello non si torna indietro', () => {
  assert.equal(mossaOrdine(ordine('o1', { fulfil: 'packed' }), 'shipped').conferma, true);
  assert.equal(mossaOrdine(ordine('o1'), 'packed').conferma, false);
});

test('conPasso: elenco nuovo, solo l’ordine spostato cambia, con la voce di cronologia', () => {
  const ordini = [ordine('o1'), ordine('o2')];
  const dopo = conPasso(ordini, 'o1', 'packed', ORA);
  assert.notEqual(dopo, ordini);
  assert.equal(ordini[0].fulfil, 'unfulfilled');
  assert.equal(dopo[0].fulfil, 'packed');
  assert.deepEqual(dopo[0].events.at(-1), { t: ORA, what: 'Packed' });
  assert.equal(dopo[1], ordini[1]);
  assert.equal(conPasso(ordini, 'o1', 'shipped', ORA), ordini); // mossa non ammessa: nulla cambia
  assert.equal(conPasso(ordini, 'o1', 'packed', ORA)[0].events.length, 2);
  assert.equal(conPasso([ordine('o1', { fulfil: 'packed' })], 'o1', 'unfulfilled', ORA)[0].events.at(-1).what, 'Back to packing');
});

test('scheda: cliente, numero, articoli, totale, canale e pagamento', () => {
  const clienti = [{ id: 'c1', name: 'Sofia Moreno', city: 'Milano' }];
  const s = schedaOrdine(ordine('o7', { n: 1042, pay: 'pending', channel: 'wholesale', lines: [{ pid: 'p1', qty: 2, price: 30 }, { pid: 'p2', qty: 1, price: 10 }] }), { clienti, ora: ORA });
  assert.equal(s.id, 'o7');
  assert.equal(s.numero, '#1042');
  assert.equal(s.cliente, 'Sofia Moreno');
  assert.equal(s.luogo, 'Milano');
  assert.equal(s.iniziali, 'SM');
  assert.equal(s.articoli, 3);
  assert.equal(s.totale, 75);
  assert.equal(s.canale, 'Ingrosso');
  assert.equal(s.nonPagato, true);
  assert.equal(s.eta, '1 h fa');
  assert.ok(s.tinta >= 1 && s.tinta <= 6);
});

test('scheda senza cliente: «Cliente al banco» e numero dall’id se manca n', () => {
  const s = schedaOrdine(ordine('ord_ABC', { customer: undefined, n: 0 }), { clienti: [], ora: ORA });
  assert.equal(s.cliente, 'Cliente senza nome');
  assert.equal(s.numero, '#ord_ABC');
});

test('aiuti: iniziali, tinta stabile, età breve', () => {
  assert.equal(inizialiDi('anna maria rossi'), 'AM');
  assert.equal(inizialiDi(''), '?');
  assert.equal(tintaDi('c1'), tintaDi('c1'));
  assert.equal(etaBreve(ORA - 30e3, ORA), 'ora');
  assert.equal(etaBreve(ORA - 5 * 60e3, ORA), '5 min fa');
  assert.equal(etaBreve(ORA - 3 * GIORNI, ORA), '3 g fa');
});

// Ticket 11, passaggio B (22/12/2026): riga di significato, limite degli spediti, righe articolo, Annulla dopo lo spostamento.
test('ogni colonna ha la riga di significato; le prime due dicono che partono dal più vecchio', () => {
  const col = colonneOrdini([], { ora: ORA, giorniConsegnati: 10 });
  assert.ok(col.every(c => c.significato));
  assert.match(col[0].significato, /più vecchio/);
  assert.match(col[1].significato, /più vecchio/);
  assert.match(col[3].significato, /10 giorni/);
});

test('spediti: al massimo un numero fisso di schede, senza finestra di giorni; le prime due colonne senza limite', () => {
  const spediti = Array.from({ length: 5 }, (_, i) => ordine(`s${i + 1}`, { fulfil: 'shipped', t: ORA - 60 * GIORNI, events: [{ t: ORA - (i + 1) * GIORNI, what: 'Shipped' }] }));
  const daFare = Array.from({ length: 30 }, (_, i) => ordine(`u${i + 1}`));
  const [prep, , sped] = colonneOrdini([...spediti, ...daFare], { ora: ORA, maxSpediti: 3 });
  assert.deepEqual(sped.schede.map(s => s.id), ['s1', 's2', 's3']);
  assert.equal(sped.nascosti, 2);
  assert.equal(sped.conteggio, 5);
  assert.equal(sped.valore, 5 * 65);
  assert.equal(prep.schede.length, 30);
  assert.equal(prep.nascosti, 0);
});

test('righe articolo: al massimo tre, con nome, quantità, foto e tinta del prodotto; poi il conto delle altre', () => {
  const prodotti = [{ id: 'p1', name: 'Giacca Lino · Blu', photo: 'f1.jpg', tint: 4 }, { id: 'p2', name: 'Sciarpa' }];
  const o = ordine('o1', { lines: [{ pid: 'p1', qty: 2, price: 30 }, { pid: 'p2', qty: 1, price: 10 }, { pid: 'p3', qty: 1, price: 5 }, { pid: 'p1', qty: 0, price: 1 }, { pid: 'p4', qty: 1, price: 5 }] });
  const { righe, altreRighe } = righeScheda(o, prodotti);
  assert.equal(righe.length, 3);
  assert.deepEqual(righe[0], { pid: 'p1', quantita: 2, nome: 'Giacca Lino · Blu', foto: 'f1.jpg', tinta: 4, iniziali: 'GL' });
  assert.equal(righe[1].iniziali, 'Sc');
  assert.equal(righe[2].nome, 'Prodotto'); // prodotto non più nel catalogo
  assert.equal(altreRighe, 1); // la riga a quantità zero non conta
  assert.equal(inizialiProdotto(''), '?');
  const s = schedaOrdine(o, { prodotti, ora: ORA });
  assert.equal(s.righe.length, 3);
  assert.equal(s.altreRighe, 1);
  assert.equal(s.canaleId, 'online');
  assert.equal(s.quando, ORA - ORE);
});

test('Annulla dopo lo spostamento solo fra da preparare e preparati', () => {
  assert.equal(annullabile(ordine('o1', { fulfil: 'packed' }), 'unfulfilled'), true);
  assert.equal(annullabile(ordine('o1', { fulfil: 'unfulfilled' }), 'packed'), true);
  assert.equal(annullabile(ordine('o1', { fulfil: 'shipped' }), 'packed'), false);
  assert.equal(annullabile(ordine('o1', { fulfil: 'delivered' }), 'shipped'), false);
  assert.equal(annullabile(ordine('o1', { fulfil: 'packed' }), 'packed'), false);
  assert.equal(annullabile(null, 'packed'), false);
});

test('avviso dopo lo spostamento: numero dell’ordine e nuovo stato', () => {
  assert.equal(avvisoSpostamento({ id: 'order_x', n: 1042 }, 'packed'), 'Ordine #1042 preparato');
  assert.equal(avvisoSpostamento({ id: 'order_x', n: 1042 }, 'unfulfilled'), 'Ordine #1042 di nuovo da preparare');
  assert.equal(avvisoSpostamento({ id: '4100' }, 'shipped'), 'Ordine #4100 spedito');
});
