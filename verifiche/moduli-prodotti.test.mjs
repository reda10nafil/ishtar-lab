// Prodotti (ticket 17): conti di moduli/prodotti.mjs e vendutiPerProdotto, coda del punto di riordino, bundle servito.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  nelFiltro, ordinaProdotti, perUrgenza, copertura, riquadriScorte, nomiInBreve, leggiRiordino, daRiordinare,
  recensioniDelProdotto, pezziInMagazzino, TESTI,
} from '../frontend/ishtar-lab/moduli/prodotti.mjs';
import { vendutiPerProdotto, pezziAlGiorno, piuRedditizi } from '../frontend/ishtar-lab/moduli/vendite.mjs';
import { registraModifica, conModificheInAttesa } from '../frontend/ishtar-lab/catalogo/collegamento.mjs';
import { dizionari, traduciDaInglese } from '../frontend/ishtar-lab/lingua/lingua.mjs';
import { MODIFICHE_T17 } from '../tools/bundle-t17.mjs';
import { MODIFICHE_P06 } from '../tools/bundle-p06.mjs';
import { superata } from './aiuto-bundle.mjs';

const ORA = new Date(2026, 9, 30, 10, 24).getTime(), G = 86400000;
const p = (id, x = {}) => ({ id, name: id, kind: 'Borse', status: 'draft', stock: 0, reorder: 5, incoming: 0, price: 10, cost: 4, ...x });
const livello = x => (x.stock <= 0 ? 'out' : x.stock <= x.reorder ? 'low' : 'ok');
const venduti = (...righe) => new Map(righe.map(([id, pezzi]) => [id, { pezzi, ricavi: pezzi }]));
const ordine = (id, t, lines, x = {}) => ({ id, t, status: 'delivered', lines, ...x });
const riga = (pid, qty, price) => ({ pid, qty, price });

test('venduti per prodotto: finestra di 30 giorni, somma fra ordini, regalati compresi, niente ordini futuri', () => {
  const orders = [
    ordine('a', ORA - G, [riga('b1', 2, 10), riga('b2', 1, 0)]), ordine('b', ORA - 10 * G, [riga('b1', 1, 10)]),
    ordine('c', ORA - 40 * G, [riga('b1', 9, 10)]), ordine('d', ORA + G, [riga('b1', 5, 10)]),
  ];
  const m = vendutiPerProdotto({ orders }, ORA, 30);
  assert.equal(m.get('b1').pezzi, 3);
  assert.equal(m.get('b2').pezzi, 1, 'un pezzo regalato è comunque uscito');
  assert.equal(vendutiPerProdotto({ orders }, ORA, 36500).get('b1').pezzi, 12, 'da sempre');
  assert.ok(!piuRedditizi({ orders }, ORA, 30).some(x => x.pid === 'b2'), 'chi non ha reso nulla non è fra i più redditizi');
  assert.equal(vendutiPerProdotto({}, ORA).size, 0);
});

test('pezzi al giorno: la somma degli ultimi 14 giorni coincide con i venduti dello stesso periodo', () => {
  const orders = [ordine('a', ORA - 1000, [riga('b1', 2, 10)]), ordine('b', ORA - 13 * G, [riga('b1', 1, 10)]), ordine('c', ORA - 14 * G, [riga('b1', 4, 10)])];
  const s = pezziAlGiorno({ orders }, ORA, 'b1', 14);
  assert.equal(s.length, 14);
  assert.deepEqual([s[0], s[13]], [1, 2]);
  assert.equal(s.reduce((x, y) => x + y, 0), vendutiPerProdotto({ orders }, ORA, 14).get('b1').pezzi);
});

test('filtro per stato: «correnti» tiene attivi e bozze, mai gli archiviati', () => {
  const e = [p('a', { status: 'active' }), p('b'), p('c', { status: 'archived' })];
  assert.deepEqual(e.filter(x => nelFiltro(x, 'correnti')).map(x => x.id), ['a', 'b']);
  assert.deepEqual(e.filter(x => nelFiltro(x, 'archived')).map(x => x.id), ['c']);
});

test('ordine del catalogo: venduti, prezzo, nome; a parità resta quello di partenza e l’originale non cambia', () => {
  const e = [p('Zaino', { price: 5 }), p('borsa 10', { price: 90 }), p('Borsa 2', { price: 90 })];
  const v = venduti(['Borsa 2', 7]);
  assert.deepEqual(ordinaProdotti(e, 'venduti', v).map(x => x.id), ['Borsa 2', 'Zaino', 'borsa 10']);
  assert.deepEqual(ordinaProdotti(e, 'prezzo', v).map(x => x.id), ['borsa 10', 'Borsa 2', 'Zaino']);
  assert.deepEqual(ordinaProdotti(e, 'nome', v).map(x => x.id), ['Borsa 2', 'borsa 10', 'Zaino']);
  assert.deepEqual(e.map(x => x.id), ['Zaino', 'borsa 10', 'Borsa 2']);
});

test('urgenza: giacenza sul punto di riordino, poi i più venduti, poi il nome; riordino zero non divide per zero', () => {
  const e = [p('b'), p('a'), p('c'), p('meta', { stock: 5, reorder: 10 }), p('zero', { stock: 3, reorder: 0 })];
  assert.deepEqual(perUrgenza(e, venduti(['c', 4])).map(x => x.id), ['c', 'a', 'b', 'meta', 'zero']);
});

test('copertura: esaurito, senza vendite, giorni interi per difetto', () => {
  assert.deepEqual(copertura(p('a'), 9), { tipo: 'esaurito' });
  assert.deepEqual(copertura(p('a', { stock: -2 }), 9), { tipo: 'esaurito' });
  assert.deepEqual(copertura(p('a', { stock: 4 }), 0), { tipo: 'fermo' });
  assert.deepEqual(copertura(p('a', { stock: 10 }), 30), { tipo: 'giorni', giorni: 10 });
  assert.deepEqual(copertura(p('a', { stock: 1 }), 60), { tipo: 'giorni', giorni: 0 });
  assert.equal(TESTI.copertura({ tipo: 'giorni', giorni: 0 }), 'Meno di un giorno');
  assert.equal(TESTI.copertura({ tipo: 'giorni', giorni: 1 }), '1 giorno');
  assert.equal(TESTI.copertura({ tipo: 'fermo' }), '—');
});

test('riquadri: bassi ed esauriti come il kit, giacenza negativa vale zero, costo mancante non diventa NaN', () => {
  const r = riquadriScorte([p('a', { stock: 2, price: 10, cost: 4 }), p('b', { stock: -3 }), p('c', { stock: 9, cost: null, price: 1, incoming: 6 }), p('d')], livello, venduti(['d', 1]));
  assert.deepEqual(r, { prodotti: 4, pezzi: 11, costo: 8, vendita: 29, daConfermare: 0, inArrivo: 6, bassi: 1, esauriti: ['b', 'd'] });
  assert.equal(r.bassi + r.esauriti.length, 3);
});

test('riquadri con dati reali: prezzi e costi dimostrativi da confermare fuori dai valori, mai uno zero inventato', () => {
  const da = (prezzo, costo) => ({ prezzo: { vero: prezzo }, costo: { vero: costo } });
  const elenco = [
    p('vero', { stock: 2, price: 10, cost: 4 }),
    p('demo', { stock: 3, price: 100, cost: 50, verifica: da(false, false) }),
    p('prezzo-ok', { stock: 1, price: 20, cost: 7, verifica: da(true, false) }),
    p('finito', { stock: 0, price: 9, cost: 9, verifica: da(false, false) }),
  ];
  const reale = riquadriScorte(elenco, livello, venduti(), { soloVeri: true });
  assert.deepEqual([reale.costo, reale.vendita, reale.daConfermare, reale.pezzi], [8, 40, 2, 6], 'senza scorte non conta fra i da confermare');
  const demo = riquadriScorte(elenco, livello, venduti());
  assert.deepEqual([demo.costo, demo.vendita, demo.daConfermare], [165, 340, 0], 'in «Dati demo» tutto conta come prima');
  const tutti = riquadriScorte([elenco[1]], livello, venduti(), { soloVeri: true });
  assert.deepEqual([tutti.costo, tutti.vendita, tutti.daConfermare], [null, null, 1]);
  assert.equal(TESTI.daConfermare(2), '2 da confermare');
});

test('nomi in breve, riordino scritto a mano, quantità da riordinare', () => {
  assert.equal(nomiInBreve([]), '');
  assert.equal(nomiInBreve(['A', 'B']), 'A, B');
  assert.equal(nomiInBreve(['A', 'B', 'C']), 'A, B e un altro');
  assert.equal(nomiInBreve(['A', 'B', 'C', 'D']), 'A, B e altri 2');
  assert.deepEqual(['7', ' 0 ', '1000000', '1000001', '-1', '2,5', '2.5', '', 'x', null].map(leggiRiordino), [7, 0, 1000000, null, null, null, null, null, null, null]);
  assert.deepEqual([daRiordinare(p('a')), daRiordinare(p('a', { reorder: 60, stock: 10 })), daRiordinare(p('a', { reorder: 0, stock: 0 }))], [10, 110, 1]);
  assert.equal(pezziInMagazzino([p('a', { stock: 3 }), p('b', { stock: -1 })]), 3);
});

test('recensioni della scheda: solo pubblicate e di quel prodotto, dalla più recente, con la media', () => {
  const r = (id, x) => ({ id, product: 'b1', status: 'published', rating: 5, t: 1, ...x });
  const e = recensioniDelProdotto([r(1), r(2, { t: 9, rating: 4 }), r(3, { status: 'pending' }), r(4, { product: 'b2' })], 'b1');
  assert.deepEqual([e.elenco.map(x => x.id), e.media], [[2, 1], 4.5]);
  assert.deepEqual(recensioniDelProdotto(undefined, 'b1'), { elenco: [], media: null });
  assert.equal(TESTI.mediaRecensioni(3.7, 3), '3,7 su 5 · 3 recensioni');
  assert.equal(TESTI.mediaRecensioni(5, 1), '5 su 5 · 1 recensione');
});

test('singolare e plurale: ogni conto della pagina, in italiano e in inglese', () => {
  const en = italiano => dizionari.EN.get(italiano);
  const casi = [
    [TESTI.disponibili, ['1 disponibile', '1 in stock'], '2 disponibili'],
    [TESTI.venduti30, ['1 venduto · 30 g', '1 sold · 30 d'], '2 venduti · 30 g'],
    [TESTI.pezzi, ['1 pezzo', '1 unit'], '2 pezzi'],
    [n => TESTI.suProdotti(n, 0), ['1 prodotto', '1 product'], '2 prodotti'],
    [n => TESTI.prodottiEPezzi(1, n)[1], ['1 pezzo in magazzino', '1 unit in stock'], '2 pezzi in magazzino'],
    [n => TESTI.prodottiEPezzi(n, 1)[0], ['prodotto', 'product'], 'prodotti'],
  ];
  for (const [f, [uno, inglese], due] of casi) {
    assert.equal(f(1), uno); assert.equal(f(2), due); assert.equal(en(uno), inglese, uno);
  }
  const g = n => ({ tipo: 'giorni', giorni: n });
  assert.deepEqual([0, 1, 2].map(n => TESTI.copertura(g(n))), ['Meno di un giorno', '1 giorno', '2 giorni']);
  assert.match(TESTI.dura(g(1), '1 disponibile'), /^1 disponibile · circa 1 giorno /);
  assert.deepEqual([en('{n} giorno'), en('{n} giorni')], ['{n} day', '{n} days']);
  assert.match(en('{scorte} · circa 1 giorno al ritmo attuale'), /1 day(?!s)/);
  assert.match(TESTI.sottotitolo(1, 1), /^1 articolo · /); assert.match(TESTI.sottotitolo(2, 1), /^2 articoli · /);
  // Le frasi inglesi del pannello (ricerca rapida, cassa, Dashboard) hanno lo stesso singolare.
  assert.deepEqual(['1 in stock', '2 in stock', '1 left', '11 left', '1 left · reorder at 5'].map(x => traduciDaInglese(x)),
    ['1 disponibile', '2 disponibili', '1 rimasto', '11 rimasti', '1 rimasto · riordino a 5']);
  // «Scorte basse» si legge, non si deduce dal colore.
  assert.equal(TESTI.scorteBasse(3), 'Scorte basse · 3'); assert.equal(en('Scorte basse · {n}'), 'Low stock · {n}');
});

test('punto di riordino in coda verso il server: una voce sola, annullata se torna al valore di partenza', () => {
  const coda = new Map(), id = () => 'mov-00000001';
  const v = reorder => ({ price: 1, cost: 1, status: 'draft', stock: 3, incoming: 0, reorder });
  registraModifica(coda, 'x', v(5), v(8), id);
  registraModifica(coda, 'x', v(8), v(9), id);
  assert.deepEqual(coda.get('x'), { campi: { reorder: { prima: [5], dopo: 9 } }, movimenti: [] });
  assert.equal(conModificheInAttesa([{ id: 'x', ...v(5) }], coda)[0].reorder, 9, 'un catalogo riletto non perde la modifica in attesa');
  registraModifica(coda, 'x', v(9), v(5), id);
  assert.equal(coda.size, 0);
});

// ── Bundle servito ──
const BUNDLE = 'products-DkARKCT7.js';
const testo = readFileSync(new URL(`../frontend/ishtar-lab/assets/${BUNDLE}`, import.meta.url), 'utf8');

test('bundle servito: modifiche del ticket presenti una volta, tabella vecchia e parole della cereria tolte', () => {
  for (const [, a] of MODIFICHE_T17[BUNDLE]) if (a && !superata(BUNDLE, a, MODIFICHE_P06)) assert.equal(testo.split(a).length - 1, 1, a.slice(0, 80));
  for (const via of ['function ee(', 'Pour', 'workshop list', 'in pounds', '` products`', 'items · Ishtar']) assert.ok(!testo.includes(via), via);
});

test('argomenti di creaProdotti(): ogni nome locale è il componente atteso del kit', () => {
  const m = testo.match(/import\{([^}]*)\}from"\.\/kit-BLRx7j0_\.js"/);
  const kit = Object.fromEntries(m[1].split(',').map(x => x.split(' as ')).map(([esp, loc]) => [loc ?? esp, esp]));
  const attesi = { H: 'wt', T: 'gt', h: 'Tt', O: 'it', S: 'dt', i: 'F', I: 'q', D: 'i', E: 'h', z: 'v', A: 'l', n: 'C', P: 'o', a: 'H', g: 'V', v: 'W', e: 'B', L: 'r' };
  for (const [loc, esp] of Object.entries(attesi)) assert.equal(kit[loc], esp, loc);
});

// Ticket 06 dei piani (CAT-05): spunte, barra e filtro «Prezzi da confermare» nel bundle; la casella è la Check del kit (`r`).
test('bundle servito: selezione per le modifiche in blocco presente una volta', () => {
  for (const [, a] of MODIFICHE_P06[BUNDLE]) assert.equal(testo.split(a).length - 1, 1, a.slice(0, 80));
  assert.ok(testo.includes('Spunta:L,'), 'casella del kit passata a creaProdotti');
});
