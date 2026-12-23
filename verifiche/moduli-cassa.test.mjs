// Cassa (piani, ticket 01): il totale del pannello deve essere quello del server, e l'IVA quella vera.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { totaleCassa, ivaCassa } from '../frontend/ishtar-lab/moduli/cassa.mjs';
import { corpoVendita } from '../frontend/ishtar-lab/moduli/ordini.mjs';

const cent = n => Math.round(n * 100 + 1e-7) / 100;
// Lo stesso conto di cassa/lib/conto.ts (`chiudiConto`): sconto di ogni riga non arrotondato, totale arrotondato una volta.
const server = (righe, codice) => {
  const pieno = cent(righe.reduce((s, r) => s + cent(r.qty * r.price), 0));
  const tolto = codice.kind === 'percent' ? righe.reduce((s, r) => s + cent(r.qty * r.price) * codice.value / 100, 0) : Math.min(pieno, codice.value);
  return cent(Math.max(0, pieno - tolto));
};

test('il totale della cassa è quello che il server accetta, anche a metà centesimo', () => {
  assert.equal(totaleCassa(14.7, { kind: 'percent', value: 15 }), 12.5); // sconto 2,205: arrotondato a parte dava 12,49
  assert.equal(totaleCassa(34.69, { kind: 'percent', value: 15 }), 29.49);
  assert.equal(totaleCassa(10, { kind: 'amount', value: 25 }), 0);
  assert.equal(totaleCassa(12.5, undefined), 12.5);
  const prezzi = [0.99, 4.95, 7.35, 12.5, 19.99, 33.33, 149.9], diversi = [];
  for (const a of prezzi) for (const b of prezzi) for (const qty of [1, 2, 3, 7]) for (const codice of [5, 7, 10, 12.5, 15, 20, 33].map(value => ({ kind: 'percent', value })).concat({ kind: 'amount', value: 3.33 })) {
    const lines = [{ pid: 'a', qty, price: a }, { pid: 'b', qty: 1, price: b }];
    const k = Math.round(lines.reduce((s, l) => s + l.qty * l.price, 0) * 100) / 100, totale = totaleCassa(k, codice);
    // La vendita parte con lo sconto mostrato: l'adattatore deve ritrovare lo stesso totale.
    const inviato = corpoVendita({ lines, discount: Math.round((k - totale) * 100) / 100, events: [] }, []).totale_atteso;
    if (totale !== server(lines, codice) || inviato !== totale) diversi.push([a, b, qty, codice.value, totale, server(lines, codice), inviato]);
  }
  assert.deepEqual(diversi, []);
});

test('IVA compresa: l’aliquota di ogni prodotto, o niente se non si conosce', () => {
  const righe = [{ pid: 'a', qty: 1, price: 122 }, { pid: 'b', qty: 2, price: 55 }];
  assert.equal(ivaCassa(righe, 232, new Map([['a', 22], ['b', 10]])), 32);
  assert.equal(ivaCassa(righe, 116, new Map([['a', 22], ['b', 10]])), 16, 'con metà prezzo, metà IVA');
  assert.equal(ivaCassa(righe, 232, new Map([['a', 22]])), null);
  assert.equal(ivaCassa(righe, 232, new Map([['a', 22], ['b', null]])), null);
  assert.equal(ivaCassa([], 0, new Map()), null);
  assert.equal(ivaCassa(righe, 0, new Map([['a', 22], ['b', 0]])), 0);
});

test('il bundle della cassa usa questi conti', () => {
  const js = readFileSync(new URL('../frontend/ishtar-lab/assets/channels-DYxXzfFW.js', import.meta.url), 'utf8');
  assert.ok(js.includes('P=IlTotale(k,A),M=U(k-P),IlIva=IlUsaIva(K,c,P),'));
  assert.ok(!js.includes('P/6'), 'niente più un sesto fisso');
});
