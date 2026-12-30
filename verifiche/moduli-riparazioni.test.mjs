// Prodotti sostituiti dal kit nelle liste del pannello (moduli/riparazioni.mjs, S02 dei salvataggi).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Riparazioni, veri } from '../frontend/ishtar-lab/moduli/riparazioni.mjs';

// Il kit visto da fuori (sonda del 27/12/2026): cambia gli id che `products` non ha, sul posto; null resta null; senza prodotti
// non fa niente.
const kit = s => {
  const ids = (s.products || []).map(p => p.id);
  if (!ids.length) return;
  const di = id => (id == null || ids.includes(id) ? id : ids[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % ids.length]);
  for (const x of [...(s.collections || []), ...(s.campaigns || [])]) if (x.products) x.products = x.products.map(di);
  for (const x of [...(s.orders || []), ...(s.drafts || [])]) for (const l of x.lines || []) l.pid = di(l.pid);
  for (const x of s.returns || []) x.pid = di(x.pid);
};
const copia = v => JSON.parse(JSON.stringify(v));
const stato = () => ({
  products: [{ id: 'p1' }, { id: 'p2' }],
  collections: [{ id: 'k1', products: ['p1', 'm1'] }, { id: 'k2', products: ['p2'] }], campaigns: [{ id: 'c1', name: 'senza prodotti' }],
  orders: [{ id: 'o1', lines: [{ pid: 'm2', qty: 1 }, { pid: null, qty: 2 }, { pid: 'p1', qty: 3 }] }], drafts: [], returns: [{ id: 'r1', pid: 'm3' }],
});
const ELENCHI = ['collections', 'campaigns', 'orders', 'drafts', 'returns'];

test('La pagina coi prodotti veri è uguale a prima del kit; senza sostituzioni è lo stesso oggetto', () => {
  const r = new Riparazioni(), s = stato(), prima = copia(s);
  r.ripara(s, kit);
  assert.notDeepEqual(s, prima);
  for (const k of ELENCHI) assert.deepEqual(r.vera(k, s[k]), prima[k], k);
  assert.equal(r.vera('campaigns', s.campaigns), s.campaigns);
  assert.equal(r.vera('drafts', s.drafts), s.drafts);
  assert.equal(r.vera('customers', undefined), undefined);
});

test('Il prodotto che arriva nel catalogo torna al suo posto, sulla stessa riga', () => {
  const r = new Riparazioni(), s = stato(), prima = copia(s), riga = s.collections[0];
  r.ripara(s, kit);
  s.products = ['p1', 'p2', 'm1', 'm2', 'm3'].map(id => ({ id }));
  r.ripara(s, kit);
  for (const k of ELENCHI) assert.deepEqual(s[k], prima[k], k);
  assert.equal(s.collections[0], riga);
  assert.equal(r.note.size, 0);
});

test('Due giri del kit di seguito, col titolare che cambia in mezzo, non inventano e non perdono niente', () => {
  const r = new Riparazioni(), s = stato();
  r.ripara(s, kit);
  s.collections[0].products = [...s.collections[0].products, 'p2'];
  s.orders[0].lines[0].qty = 9;
  s.returns.push({ id: 'r2', pid: 'p2' });
  for (let i = 0; i < 3; i++) r.ripara(s, kit);
  assert.deepEqual(r.vera('collections', s.collections)[0].products, ['p1', 'm1', 'p2']);
  assert.deepEqual(r.vera('orders', s.orders)[0].lines, [{ pid: 'm2', qty: 9 }, { pid: null, qty: 2 }, { pid: 'p1', qty: 3 }]);
  assert.deepEqual(r.vera('returns', s.returns).map(x => x.pid), ['m3', 'p2']);
});

test('Un elenco che riceve i valori del database dimentica le sostituzioni di prima', () => {
  const r = new Riparazioni(), s = stato();
  r.ripara(s, kit);
  s.collections = [{ id: 'k1', products: ['p1', 'm1'] }];
  r.dimentica('collections');
  r.ripara(s, kit);
  assert.deepEqual(r.vera('collections', s.collections)[0].products, ['p1', 'm1']);
});

test('Regole dei posti: un prodotto sconosciuto non si toglie mai, uno conosciuto sì', () => {
  // La pagina mostra due volte p1: il secondo sta al posto di «ignoto».
  assert.deepEqual(veri(['p1', 'p1'], ['p1', 'ignoto'], ['p1', 'p1'], true), ['p1', 'ignoto']);
  assert.deepEqual(veri([], ['p1', 'ignoto'], ['p1', 'p1'], true), ['ignoto']);
  assert.deepEqual(veri(['p2', 'p1', 'p1'], ['p1', 'ignoto'], ['p1', 'p1'], true), ['p2', 'p1', 'ignoto']);
  assert.deepEqual(veri(['p2'], ['p1', 'ignoto'], ['p1', 'p2'], true), ['ignoto'], 'p2 era il posto di «ignoto»: aggiungere proprio p2 non si distingue');
  // Righe di un ordine: una riga tolta resta tolta.
  assert.deepEqual(veri(['p1'], ['ignoto', 'p1'], ['p2', 'p1']), ['p1']);
});
