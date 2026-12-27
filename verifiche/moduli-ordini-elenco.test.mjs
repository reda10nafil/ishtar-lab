// Orders › All orders come nel riferimento (ticket 11): periodo, chip, ricerca per numero, trattenuto, paginazione.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PERIODI, nelPeriodo, numeroOrdine, CHIP, corrisponde, elencoOrdini, rimborsatoDi, trattenuto, pagine, contaOrdini, TESTI,
} from '../frontend/ishtar-lab/moduli/ordini-elenco.mjs';

const ORA = Date.UTC(2026, 9, 30, 9, 0);
const G = 864e5;
const totale = o => o.lines.reduce((s, l) => s + l.qty * l.price, 0) + (o.shipping || 0);
const ordine = (x) => ({ id: x.id, n: x.n, t: ORA - (x.giorni ?? 1) * G, channel: x.channel ?? 'online', customer: x.customer, lines: x.lines ?? [{ pid: 'p1', qty: 1, price: 10 }], shipping: x.shipping ?? 0, pay: x.pay ?? 'paid', fulfil: x.fulfil ?? 'unfulfilled', ...(x.money ? { money: x.money } : {}) });

test('periodo: 7 / 30 / 90 giorni e sempre; le date dopo l’ora del pannello restano dentro', () => {
  assert.deepEqual(PERIODI.map(p => p.id), ['7', '30', '90', 'tutti']);
  const vecchio = { t: ORA - 40 * G }, recente = { t: ORA - 3 * G }, futuro = { t: ORA + 20 * G };
  assert.equal(nelPeriodo(vecchio, '30', ORA), false);
  assert.equal(nelPeriodo(vecchio, '90', ORA), true);
  assert.equal(nelPeriodo(vecchio, 'tutti', ORA), true);
  assert.equal(nelPeriodo(recente, '7', ORA), true);
  assert.equal(nelPeriodo(futuro, '7', ORA), true);
});

test('numero dell’ordine: n quando c’è (dati reali), altrimenti l’id', () => {
  assert.equal(numeroOrdine({ id: 'order_01ABC', n: 1042 }), '1042');
  assert.equal(numeroOrdine({ id: '4138', n: 4138 }), '4138');
  assert.equal(numeroOrdine({ id: 'x' }), 'x');
});

test('ricerca per numero (anche con #), cliente e prodotto; mai per l’id del database', () => {
  const o = ordine({ id: 'order_01ZZ', n: 1042, customer: 'c1' });
  const cliente = () => ({ name: 'Anna Rossi' }), prodotto = () => ({ name: 'Borsa Madison' });
  assert.equal(corrisponde(o, '#1042', { cliente, prodotto }), true);
  assert.equal(corrisponde(o, '104', { cliente, prodotto }), true);
  assert.equal(corrisponde(o, 'rossi', { cliente, prodotto }), true);
  assert.equal(corrisponde(o, 'madison', { cliente, prodotto }), true);
  assert.equal(corrisponde(o, 'order_01', { cliente, prodotto }), false);
  assert.equal(corrisponde(o, '', { cliente, prodotto }), true);
});

test('chip: Aperti e Con reso, conteggi sul periodo e sul canale ma non sulla ricerca', () => {
  const ordini = [
    ordine({ id: '1', n: 1, fulfil: 'unfulfilled' }),
    ordine({ id: '2', n: 2, fulfil: 'packed' }),
    ordine({ id: '3', n: 3, fulfil: 'shipped', pay: 'pending', channel: 'wholesale' }),
    ordine({ id: '4', n: 4, fulfil: 'delivered' }),
    ordine({ id: '5', n: 5, fulfil: 'delivered', pay: 'refunded' }),
    ordine({ id: '6', n: 6, fulfil: 'unfulfilled', giorni: 60 }),
  ];
  const resi = [{ order: '4', step: 1 }];
  const { conteggi, righe } = elencoOrdini(ordini, { ora: ORA, resi, cerca: '1', totale });
  assert.equal(conteggi.all, 5); // il 6 è fuori dai 30 giorni
  assert.equal(conteggi.open, 3);
  assert.equal(conteggi.returns, 1);
  assert.equal(conteggi.pending, 1);
  assert.deepEqual(righe.map(o => o.id), ['1']);
  const solo = elencoOrdini(ordini, { ora: ORA, resi, chip: 'returns', totale });
  assert.deepEqual(solo.righe.map(o => o.id), ['4']);
  const ingrosso = elencoOrdini(ordini, { ora: ORA, canale: 'wholesale', periodo: 'tutti', totale });
  assert.equal(ingrosso.conteggi.all, 1);
  assert.ok(CHIP.every(c => typeof c.etichetta === 'string' && c.etichetta));
});

test('ordinamento per data (predefinito: più recenti in alto) e per totale', () => {
  const ordini = [ordine({ id: 'a', n: 1, giorni: 3, lines: [{ qty: 1, price: 50 }] }), ordine({ id: 'b', n: 2, giorni: 1, lines: [{ qty: 1, price: 5 }] })];
  assert.deepEqual(elencoOrdini(ordini, { ora: ORA, totale }).righe.map(o => o.id), ['b', 'a']);
  assert.deepEqual(elencoOrdini(ordini, { ora: ORA, totale, ordina: { k: 'total', dir: 1 } }).righe.map(o => o.id), ['b', 'a']);
  assert.deepEqual(elencoOrdini(ordini, { ora: ORA, totale, ordina: { k: 'total', dir: -1 } }).righe.map(o => o.id), ['a', 'b']);
});

test('trattenuto: tolti i rimborsi del database, dei resi o l’intero ordine rimborsato', () => {
  const pieno = ordine({ id: '1', lines: [{ qty: 1, price: 12 }], shipping: 4.5 });
  const reso = ordine({ id: '2', lines: [{ qty: 1, price: 12 }], shipping: 4.5, pay: 'refunded' });
  const tutto = ordine({ id: '3', lines: [{ qty: 2, price: 10 }], pay: 'refunded' });
  const db = ordine({ id: '4', lines: [{ qty: 1, price: 30 }], money: { refunds: [{ amount: 10, t: 1 }] } });
  const resi = [{ order: '2', step: 3, refund: 12 }, { order: '1', step: 2, refund: 12 }];
  assert.equal(rimborsatoDi(reso, resi, totale), 12);
  assert.equal(rimborsatoDi(tutto, resi, totale), 20);
  assert.equal(rimborsatoDi(db, resi, totale), 10);
  assert.equal(rimborsatoDi(pieno, resi, totale), 0);
  assert.equal(trattenuto([pieno, reso, tutto, db], resi, totale), 16.5 + 4.5 + 0 + 20);
});

test('pagine: limiti, intervallo e numeri con «…»', () => {
  assert.deepEqual(pagine(437, 10, 1), { pagina: 1, quante: 44, da: 0, a: 10, numeri: [1, 2, '…', 44] });
  assert.deepEqual(pagine(437, 10, 5).numeri, [1, '…', 4, 5, 6, '…', 44]);
  assert.deepEqual(pagine(437, 10, 99), { pagina: 44, quante: 44, da: 430, a: 437, numeri: [1, '…', 43, 44] });
  assert.deepEqual(pagine(0, 25, 3), { pagina: 1, quante: 1, da: 0, a: 0, numeri: [1] });
  assert.deepEqual(pagine(30, 25, 2).numeri, [1, 2]);
});

test('testi: singolare e plurale, intervallo, trattenuti', () => {
  assert.equal(contaOrdini(1), '1 ordine');
  assert.equal(contaOrdini(437, '437'), '437 ordini');
  assert.equal(TESTI.intervallo(1, 10, 437), '1–10 di 437');
  assert.equal(TESTI.trattenuti('23.514 €'), '23.514 € trattenuti');
  assert.equal(TESTI.selezionati(1), '1 selezionato');
  assert.equal(TESTI.selezionati(3), '3 selezionati');
});

// Bundle serviti (tools/bundle-t11.mjs, applicati da tools/modifica-bundle.mjs): ogni testo nuovo una volta, nessun
// testo vecchio rimasto. Letti come testo, senza stamparli.
test('bundle serviti: le modifiche del ticket 11 sono presenti una sola volta', async () => {
  const { readFileSync } = await import('node:fs');
  const { MODIFICHE_T11 } = await import('../tools/bundle-t11.mjs');
  const { MODIFICHE_T16 } = await import('../tools/bundle-t16.mjs');
  const { MODIFICHE_T23 } = await import('../tools/bundle-t23.mjs');
  const { MODIFICHE_T24 } = await import('../tools/bundle-t24.mjs');
  const { MODIFICHE_S01B } = await import('../tools/bundle-s01b.mjs');
  const { superata } = await import('./aiuto-bundle.mjs');
  const ASSETS = new URL('../frontend/ishtar-lab/assets/', import.meta.url);
  for (const [nome, coppie] of Object.entries(MODIFICHE_T11)) {
    const testo = readFileSync(new URL(nome, ASSETS), 'utf8');
    for (const [da, a] of coppie) {
      if (!superata(nome, a, MODIFICHE_T16, MODIFICHE_T23, MODIFICHE_T24, MODIFICHE_S01B)) assert.equal(testo.split(a).length - 1, 1, `${nome}: testo nuovo «${a.slice(0, 50)}»`);
      if (!a.includes(da)) assert.equal(testo.split(da).length - 1, 0, `${nome}: testo vecchio rimasto «${da.slice(0, 50)}»`);
    }
  }
});
