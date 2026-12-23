// Ticket 13 (grafici, passaggio A): il bundle `analytics` servito instrada Sales e Traffic alle schede di
// moduli/analisi.js, i nomi che passa a creaAnalisi() sono proprio i componenti e i formati attesi del kit e di index
// (se un bundle cambia nome a un'esportazione il test lo dice), le funzioni vecchie non ci sono più e il sottotitolo
// vecchio non resta nei dizionari. Poi le due schede, rese con un runtime jsx finto: con «Dati reali» Traffic non
// mostra visite inventate e Sales non legge la tabella fissa della demo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MODIFICHE_T13 } from '../tools/bundle-t13.mjs';
import { dizionari } from '../frontend/ishtar-lab/lingua/lingua.mjs';
import { creaAnalisi } from '../frontend/ishtar-lab/moduli/analisi.js';
import { TESTI } from '../frontend/ishtar-lab/moduli/vendite.mjs';

const NOME = 'analytics-D8Gaon-6.js';
const servito = readFileSync(new URL(`../frontend/ishtar-lab/assets/${NOME}`, import.meta.url), 'utf8');

// nome locale nel bundle → esportazione attesa (kit e index), per ogni argomento di creaAnalisi()
const DAL_KIT = {
  A: 'wt', x: 'gt', g: 'X', O: 'vt', j: 'xt', S: 'h', _: 'a', w: 'i', D: 'q', r: 'C', a: 'H', u: 'U', f: 'V', m: 'W', n: 'B',
  l: 'T', h: 'Wt', p: 'Vt', d: 'Ut', k: 'w', IlTab: 'et', IlVuoto: 'o',
};
const DA_INDEX = { I: 'v', F: 'p', N: 'h', M: '_' };

function alias(da) {
  const m = servito.match(new RegExp(`import\\{([^}]*)\\}from"${da.replace('.', '\\.')}"`));
  assert.ok(m, `import da ${da}`);
  return Object.fromEntries(m[1].split(',').map(x => x.split(' as ')).map(([esp, loc]) => [loc, esp]));
}

test('bundle servito: modifiche presenti una volta, funzioni vecchie tolte', () => {
  for (const [, a] of MODIFICHE_T13[NOME]) if (a) assert.equal(servito.split(a).length - 1, 1, `«${a.slice(0, 60)}»`);
  assert.ok(!servito.includes('function V(){') && !servito.includes('function H(){'), 'V e H tolte');
  assert.ok(!servito.includes('(V,{})') && !servito.includes('(H,{})'), 'nessun rimando a V o H');
  assert.ok(!servito.includes('Twelve months of sales'), 'sottotitolo vecchio');
  assert.ok(servito.includes('e===`builder`&&(0,R.jsx)(W,{})'), 'Builder resta');
  assert.ok(!dizionari.IT.has('Twelve months of sales, split by where they happened.'), 'voce italiana vecchia');
});

test('argomenti di creaAnalisi(): ogni nome locale è il componente atteso del kit o di index', () => {
  const kit = alias('./kit-BLRx7j0_.js'), indice = alias('./index-Bjs79DLG.js');
  for (const [loc, esp] of Object.entries(DAL_KIT)) assert.equal(kit[loc], esp, `kit: ${loc}`);
  for (const [loc, esp] of Object.entries(DA_INDEX)) assert.equal(indice[loc], esp, `index: ${loc}`);
  assert.ok(servito.includes('var L=E(),R=o(),z={'), 'React e runtime jsx del bundle');
  assert.equal(kit.E, 'nn'); assert.equal(kit.o, 'J');
});

// ── Resa finta: jsx → {tipo, props}; i componenti del pannello sono stringhe col loro nome ──
const R = { jsx: (tipo, props) => ({ tipo, props }), jsxs: (tipo, props) => ({ tipo, props }) };
const L = { useRef: () => ({ current: null }), useState: v => [v, () => {}] };
const COMPONENTI = Object.fromEntries(['Impilato', 'Area', 'Calore', 'Divisa', 'Seg', 'Delta', 'Numero', 'Icona', 'Miniatura', 'Vuoto']
  .map(n => [n, n]));
const quando = (a, m, g, h = 12) => new Date(a, m, g, h).getTime();
const ORA = quando(2026, 9, 30, 9);
const STATO = {
  orders: [
    { id: 'o1', t: quando(2026, 9, 3, 19), channel: 'online', lines: [{ pid: 'p1', qty: 1, price: 40 }], discount: 0, shipping: 0, pay: 'paid' },
    { id: 'o2', t: quando(2026, 9, 10, 11), channel: 'shop', lines: [{ pid: 'p2', qty: 2, price: 15 }], discount: 0, shipping: 0, pay: 'paid' },
    { id: 'o3', t: quando(2025, 9, 20, 11), channel: 'online', lines: [{ pid: 'p1', qty: 1, price: 30 }], discount: 0, shipping: 0, pay: 'paid' },
  ],
  returns: [], pages: [{ id: 'g1', status: 'live', views: 0, title: 'Home', path: '/' }],
};
let tabellaLetta = 0;
const TABELLA = new Proxy({ online: Array(12).fill(1000), shop: Array(12).fill(500), wholesale: Array(12).fill(0) }, {
  get: (t, c) => { tabellaLetta++; return t[c]; },
});
const k = {
  R, L, stato: () => STATO, ora: () => ORA, tabella: TABELLA, prodotto: pid => ({ name: `Prodotto ${pid}` }),
  canali: [{ id: 'online', name: 'Online shop', short: 'Online' }, { id: 'shop', name: 'Shop till', short: 'Shop' }, { id: 'wholesale', name: 'Wholesale', short: 'Wholesale' }],
  colori: { online: 'var(--ch-online)', shop: 'var(--ch-shop)', wholesale: 'var(--ch-wholesale)' },
  visite: n => Array(n).fill(100), ...COMPONENTI,
  fmt: { soldi: v => `€${Math.round(v)}`, compatto: v => `€${v}`, decimali: v => `€${v.toFixed(2)}`, perc: (v, d = 0) => `${(v * 100).toFixed(d)}%`, num: v => String(Math.round(v)) },
  anima: { usa: () => {}, carte: () => {}, righe: () => {}, barre: () => {}, trova: () => [] },
};
const nodi = (n, fuori = []) => {
  if (Array.isArray(n)) n.forEach(x => nodi(x, fuori));
  else if (n && typeof n === 'object' && 'tipo' in n) { fuori.push(n); nodi(n.props?.children, fuori); }
  return fuori;
};
const testi = n => nodi(n).flatMap(x => [x.props?.children].flat().filter(c => typeof c === 'string' || typeof c === 'number')).join(' ');
const conModalita = (m, f) => { globalThis.IshtarModuli = { modalita: m }; try { return f(); } finally { delete globalThis.IshtarModuli; } };

test('Sales con «Dati reali»: niente tabella della demo, ricavi dagli ordini, quattro indicatori, periodo predefinito 90', () => {
  tabellaLetta = 0;
  const albero = conModalita('reale', () => creaAnalisi(k).Vendite());
  assert.equal(tabellaLetta, 0, 'la tabella fissa non si legge');
  const tutti = nodi(albero);
  assert.equal(tutti.filter(x => x.props?.className === 'kpi').length, 4);
  const seg = tutti.find(x => x.tipo === 'Seg');
  assert.equal(seg.props.value, '90');
  assert.deepEqual(seg.props.options.map(o => o.id), ['30', '90', '12m']);
  const grafico = tutti.find(x => x.tipo === 'Impilato');
  const somma = grafico.props.series.flatMap(s => s.values).reduce((s, v) => s + v, 0);
  assert.equal(somma, 70, 'ordini del 3 e del 10 ottobre, non quello di un anno prima');
  assert.ok(!tutti.some(x => x.props?.className === 'il-an__nota muted'), 'nessuna nota dello storico demo');
  assert.ok(tutti.some(x => x.props?.className === 'il-an__nascosto'), 'descrizione per i lettori di schermo');
});

test('Sales nella demo: lo storico arriva dalla tabella e lo dice', () => {
  tabellaLetta = 0;
  // solo ordini di ottobre: agosto e settembre della finestra di 90 giorni vengono dalla tabella
  const soloOttobre = { ...STATO, orders: STATO.orders.filter(o => o.t >= quando(2026, 9, 1)) };
  const albero = conModalita('demo', () => creaAnalisi({ ...k, stato: () => soloOttobre }).Vendite());
  assert.ok(tabellaLetta > 0);
  assert.ok(testi(albero).includes(TESTI.storico));
});

test('Traffic con «Dati reali»: avviso, trattini al posto dei numeri delle visite, niente grafico né fonti inventate', () => {
  const albero = conModalita('reale', () => creaAnalisi(k).Visite());
  const tutti = nodi(albero);
  assert.ok(tutti.some(x => x.props?.className === 'il-an__avviso'));
  assert.equal(tutti.filter(x => x.props?.className === 'kpi__value' && x.props.children === '—').length, 3);
  assert.ok(!tutti.some(x => x.tipo === 'Area'), 'nessun grafico delle visite');
  assert.ok(!tutti.some(x => x.tipo === 'Divisa'), 'nessuna quota delle fonti');
  assert.ok(!testi(albero).includes('Instagram'));
  assert.ok(tutti.some(x => x.tipo === 'Calore'), 'la mappa degli acquisti viene dagli ordini');
  assert.ok(testi(albero).includes(TESTI.pagineVuote), 'pagine senza visite misurate');
});

test('Traffic nella demo: visite simulate come prima, conversione sugli ordini online', () => {
  const albero = conModalita('demo', () => creaAnalisi(k).Visite());
  const tutti = nodi(albero);
  assert.ok(!tutti.some(x => x.props?.className === 'il-an__avviso'));
  assert.ok(tutti.some(x => x.tipo === 'Area' && x.props.compare.length === 30));
  const numeri = tutti.filter(x => x.tipo === 'Numero').map(x => x.props.value);
  assert.deepEqual(numeri.slice(0, 2), [3000, 1], '30 giorni da 100 visite; un ordine online nella finestra');
  assert.ok(Math.abs(numeri[2] - 1 / 3000) < 1e-12, 'conversione = ordini online / visite');
});
