// Dashboard e Collections (ticket 13, passaggi B e C): conti di moduli/vendite.mjs (periodo prima secchio per secchio,
// canali accesi, obiettivo del mese, conversione, quota per collezione), tacche dell'asse del bundle `index`, nomi che i
// bundle `home` e `products` passano ai moduli, e resa con un runtime jsx finto: con «Dati reali» niente numeri
// dimostrativi. Date locali, come il pannello.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MODIFICHE_T13 } from '../tools/bundle-t13.mjs';
import { MODIFICHE_T16 } from '../tools/bundle-t16.mjs';
import { MODIFICHE_T17 } from '../tools/bundle-t17.mjs';
import { superata } from './aiuto-bundle.mjs';
import {
  vendite, finestra, canaliAccesi, obiettivoMese, conversioneSette, perCollezione, INTERVALLI, INTERVALLI_CRUSCOTTO, CANALI,
  TESTI, TESTI_CRUSCOTTO, TESTI_COLLEZIONI,
} from '../frontend/ishtar-lab/moduli/vendite.mjs';
import { creaCruscotto } from '../frontend/ishtar-lab/moduli/cruscotto.js';
import { creaQuota } from '../frontend/ishtar-lab/moduli/quota-collezioni.js';

const quando = (a, m, g, h = 12, min = 0) => new Date(a, m, g, h, min).getTime();
const ORA = quando(2026, 9, 30, 10, 24); // venerdì 30 ottobre 2026
let n = 0;
const ordine = (t, prezzo, extra = {}) => ({ id: `o${++n}`, n, t, channel: 'online', lines: [{ pid: 'p1', qty: 1, price: prezzo }], discount: 0, shipping: 0, pay: 'paid', ...extra });
const vecchio = ordine(quando(2023, 0, 5), 1); // i dati coprono ogni periodo prima
const R = { reale: true };
const somma = a => a.reduce((s, x) => s + x, 0);

test('periodo prima: stessi secchi spostati indietro, quello in corso tagliato alla stessa ora', () => {
  const stato = { orders: [vecchio,
    ordine(quando(2026, 9, 30, 9), 50), ordine(quando(2026, 9, 28), 20),
    ordine(quando(2026, 9, 23, 10), 30), // venerdì prima, prima delle 10:24: dentro
    ordine(quando(2026, 9, 23, 15), 999), // venerdì prima, dopo le 10:24: fuori
    ordine(quando(2026, 9, 17, 0), 7, { channel: 'shop' }), // primo giorno del periodo prima
    ordine(quando(2026, 9, 16, 23, 59), 999), // un minuto prima: fuori
  ] };
  const v = vendite(stato, '7', ORA, R);
  assert.equal(v.confrontabile, true);
  assert.equal(v.ultimo, 6);
  assert.deepEqual(v.primaPerCanale.online, [0, 0, 0, 0, 0, 0, 30]);
  assert.deepEqual(v.primaPerCanale.shop, [7, 0, 0, 0, 0, 0, 0]);
  assert.equal(v.prima.ricavi, 37);
  assert.equal(v.totali.ricavi, 70);
  assert.deepEqual(v.ordiniPerSecchio, [0, 0, 0, 0, 1, 0, 1]);
});

test('i secchi del periodo prima sommano sempre al totale del periodo prima, in ogni intervallo', () => {
  const orders = [vecchio];
  for (let g = 0; g < 800; g += 3) orders.push(ordine(quando(2026, 9, 30 - g, (g * 5) % 24, g % 60), 10 + (g % 7), { channel: CANALI[g % 3] }));
  for (const ora of [ORA, quando(2026, 2, 31, 23, 50), quando(2026, 2, 29, 9), quando(2024, 1, 29, 12)]) {
    for (const { id } of [...INTERVALLI, ...INTERVALLI_CRUSCOTTO]) {
      const v = vendite({ orders }, id, ora, R);
      assert.equal(somma(CANALI.map(c => somma(v.perCanale[c]))), v.totali.ricavi, `${id} qui`);
      assert.equal(somma(CANALI.map(c => somma(v.primaPerCanale[c]))), v.prima.ricavi, `${id} prima`);
      assert.equal(v.etichette.length, v.primaPerCanale.online.length);
    }
  }
});

test('mesi: 6 e 12 mesi si confrontano con altrettanti mesi prima; il 31 in un mese corto prende tutto il mese', () => {
  const stato = { orders: [vecchio, ordine(quando(2025, 9, 30, 9), 40), ordine(quando(2025, 9, 31), 999), ordine(quando(2025, 1, 3), 5), ordine(quando(2026, 3, 30, 9), 8)] };
  const anno = vendite(stato, '12m', ORA, R);
  assert.equal(anno.primaPerCanale.online[11], 40, 'ottobre 2025 fino al 30 alle 10:24');
  assert.equal(anno.primaPerCanale.online[3], 5, 'febbraio 2025');
  const sei = vendite(stato, '6m', ORA, R);
  assert.equal(sei.etichette.length, 6);
  assert.equal(sei.primaPerCanale.online[5], 8, 'aprile 2026 contro ottobre 2026');
  const marzo = quando(2026, 2, 31, 9);
  const corto = vendite({ orders: [vecchio, ordine(quando(2025, 8, 30, 23), 11), ordine(quando(2025, 9, 1, 1), 999)] }, '6m', marzo, R);
  assert.equal(corto.primaPerCanale.online[5], 11, 'settembre 2025 intero, ottobre no');
});

test('oggi: ore del negozio, allargate se c’è un ordine fuori orario, confronto con una settimana prima', () => {
  const v = vendite({ orders: [vecchio, ordine(quando(2026, 9, 30, 9), 50), ordine(quando(2026, 9, 23, 8), 20), ordine(quando(2026, 9, 23, 18), 999)] }, 'oggi', ORA, R);
  assert.equal(v.etichette.length, 12);
  assert.equal(v.ultimo, 3, 'le 10 sono in corso');
  assert.equal(v.totali.ricavi, 50);
  assert.equal(v.prima.ricavi, 20);
  const notte = vendite({ orders: [vecchio, ordine(quando(2026, 9, 30, 3), 5)] }, 'oggi', ORA, R);
  assert.equal(notte.etichette.length, 16, 'dalle 3 alle 19');
  assert.equal(notte.totali.ricavi, 5);
  assert.equal(finestra('oggi', ORA).secchi[0].da, quando(2026, 9, 30, 7));
});

test('canali accesi: totale, linea, variazione e quote contano solo quelli', () => {
  const stato = { orders: [vecchio, ordine(quando(2026, 9, 29), 60), ordine(quando(2026, 9, 29), 40, { channel: 'shop' }), ordine(quando(2026, 9, 22), 30), ordine(quando(2026, 9, 22), 80, { channel: 'shop' })] };
  const v = vendite(stato, '7', ORA, R);
  const tutti = canaliAccesi(v);
  assert.deepEqual([tutti.totale, tutti.prima, tutti.linea[5]], [100, 110, 110]);
  assert.deepEqual(tutti.quote.map(q => q.quota), [0.6, 0.4, 0]);
  const solo = canaliAccesi(v, ['online']);
  assert.deepEqual([solo.totale, solo.prima, solo.variazione, solo.linea[5]], [60, 30, 1, 30]);
  assert.deepEqual(solo.quote.map(q => q.quota), [1, null, null]);
  assert.equal(solo.quote[1].valore, 40, 'l’importo del canale spento resta scritto');
  const corto = canaliAccesi(vendite({ orders: [ordine(quando(2026, 9, 29), 60)] }, '7', ORA, R));
  assert.deepEqual([corto.linea, corto.variazione], [null, null], 'dati che non coprono il periodo prima: niente linea');
});

test('obiettivo del mese: quota, ritmo, mese prima solo se coperto, obiettivo assente o raggiunto', () => {
  const stato = { orders: [ordine(quando(2026, 7, 20), 1), ordine(quando(2026, 8, 10), 300), ordine(quando(2026, 9, 2), 700), ordine(quando(2026, 9, 30, 9), 230)] };
  const m = obiettivoMese(stato, ORA, { goal: 100 }, R);
  assert.equal(m.obiettivo, 3100);
  assert.equal(m.incassato, 930);
  assert.equal(m.quota, 0.3);
  assert.equal(m.mancano, 1);
  assert.equal(m.ritmo, 1085, '2.170 € in due giorni, oggi compreso');
  assert.equal(m.mesePrima.ricavi, 300);
  assert.deepEqual(m.oggi, { ricavi: 230, ordini: 1 });
  assert.equal(obiettivoMese({ orders: stato.orders.slice(1) }, ORA, { goal: 100 }, R).mesePrima.ricavi, null, 'dati dal 10 settembre: mese non coperto');
  for (const nessuno of [undefined, null, {}, { goal: 0 }, { goal: NaN, goalMonth: 0 }]) {
    const z = obiettivoMese(stato, ORA, nessuno, R);
    assert.deepEqual([z.obiettivo, z.quota, z.raggiunto, z.ritmo], [0, 0, false, 0]);
  }
  assert.equal(obiettivoMese(stato, ORA, { goal: 100, goalMonth: 1860 }, R).quota, 0.5, 'il mese vince sul giorno');
  const fatto = obiettivoMese(stato, ORA, { goal: 10 }, R);
  assert.deepEqual([fatto.raggiunto, fatto.ritmo], [true, 0]);
  assert.equal(obiettivoMese(stato, quando(2026, 9, 31, 23), { goal: 100 }, R).mancano, 0);
});

test('conversione: ordini online sulle visite, zero senza visite', () => {
  const stato = { orders: [ordine(quando(2026, 9, 30, 9), 5), ordine(quando(2026, 9, 20), 5), ordine(quando(2026, 9, 30, 9), 5, { channel: 'shop' }), ordine(quando(2026, 9, 30, 20), 5)] };
  const c = conversioneSette(stato, ORA, Array(14).fill(10));
  assert.deepEqual([c.valore, c.variazione, c.serie.length], [1 / 70, 0, 7]);
  assert.equal(conversioneSette(stato, ORA, []).valore, 0);
});

test('collezioni: doppioni contati una volta, quote sul totale venduto, 30 giorni fino all’orologio', () => {
  const riga = (pid, qty, price) => ({ pid, qty, price });
  const stato = {
    orders: [
      ordine(quando(2026, 9, 20), 0, { lines: [riga('a', 2, 30), riga('b', 1, 40)] }),
      ordine(quando(2026, 8, 1), 0, { lines: [riga('a', 9, 30)] }), ordine(quando(2026, 11, 1), 0, { lines: [riga('a', 9, 30)] }),
    ],
    collections: [{ id: 'c1', name: 'Uno', products: ['a', 'a'] }, { id: 'c2', name: 'Due', products: ['a', 'b'] }, { id: 'c3', name: 'Tre', products: ['z'] }, { id: 'c4', name: 'Quattro' }],
  };
  const c = perCollezione(stato, ORA);
  assert.equal(c.totale, 100);
  assert.deepEqual(c.righe.map(r => [r.id, r.ricavi, r.pezzi, r.quota]), [['c1', 60, 2, 0.6], ['c2', 100, 3, 1], ['c3', 0, 0, 0], ['c4', 0, 0, 0]]);
  assert.deepEqual(perCollezione({}, ORA), { totale: 0, righe: [] });
});

// ── Bundle serviti ──
const leggi = f => readFileSync(new URL(`../frontend/ishtar-lab/assets/${f}`, import.meta.url), 'utf8');
const BUNDLE = { home: 'home-Cg7QG5Xk.js', products: 'products-DkARKCT7.js', index: 'index-Bjs79DLG.js' };
const testo = Object.fromEntries(Object.entries(BUNDLE).map(([k, f]) => [k, leggi(f)]));
const alias = (s, da) => {
  const m = s.match(new RegExp(`import\\{([^}]*)\\}from"${da.replaceAll('.', '\\.')}"`));
  assert.ok(m, `import da ${da}`);
  return Object.fromEntries(m[1].split(',').map(x => x.split(' as ')).map(([esp, loc]) => [loc ?? esp, esp]));
};

test('bundle serviti: modifiche presenti una volta, conti vecchi della home tolti', () => {
  // Il ticket 16 riscrive apposta alcuni testi del 13 (spunto, «Adesso», componenti passati a creaCruscotto) e il 17 quelli di Prodotti: si saltano.
  for (const [k, f] of Object.entries(BUNDLE)) for (const [, a] of MODIFICHE_T13[f]) if (a && !superata(f, a, MODIFICHE_T16, MODIFICHE_T17)) assert.equal(testo[k].split(a).length - 1, 1, `${k}: «${a.slice(0, 70)}»`);
  assert.ok(!testo.home.includes('function ye(') && !testo.home.includes('function be('), 'serie e confronti dalla tabella demo');
});

test('argomenti di creaCruscotto() e creaQuota(): ogni nome locale è il componente atteso', () => {
  const casa = alias(testo.home, './kit-BLRx7j0_.js'), indice = alias(testo.home, './index-Bjs79DLG.js');
  const attesi = { V: 'wt', E: 'gt', x: 'X', w: 'et', fe: 'xt', D: 'h', S: 'a', k: 'i', I: 'q', F: 'o', l: 'H', _: 'U', y: 'V', b: 'W' };
  for (const [loc, esp] of Object.entries(attesi)) assert.equal(casa[loc], esp, `home, kit: ${loc}`);
  for (const [loc, esp] of Object.entries({ _e: 'v', IlDivisa: '_', U: 'g' })) assert.equal(indice[loc], esp, `home, index: ${loc}`);
  const prodotti = alias(testo.products, './kit-BLRx7j0_.js');
  for (const [loc, esp] of Object.entries({ H: 'wt', T: 'gt', P: 'o', v: 'W', e: 'B' })) assert.equal(prodotti[loc], esp, `products, kit: ${loc}`);
});

test('asse Y: tacche intere e mai ripetute col formato arrotondato', () => {
  const m = testo.index.match(/function Be\(e,t=4\)\{.*?return Array\.from\(\{length:t\+1\},\(e,t\)=>t\*i\)\}/);
  assert.ok(m, 'scala dei grafici');
  const scala = new Function(`${m[0]};return Be`)();
  for (const max of [0, 0.4, 1, 1.12, 2, 3, 5, 8.9, 10, 17, 24, 99, 640, 1500, 2100, 49600, 1e6]) {
    const t = scala(max);
    assert.equal(t.length, 5);
    assert.ok(t.at(-1) >= max, `${max} sta sotto l’ultima tacca`);
    assert.ok(t.every(Number.isInteger), `${max}: ${t}`);
    assert.equal(new Set(t).size, 5);
  }
});

test('curva dei grafici: mai oltre i valori che unisce (vendite rade non scendono sotto lo zero)', () => {
  const m = testo.index.match(/function He\(e\)\{if\(!e\.length\)return``;.*?return t\}/);
  assert.ok(m, 'curva dei grafici');
  const curva = new Function(`${m[0]};return He`)();
  const y = [240, 0, 0, 0, 300, 300, 0, 90, 10];
  const pezzi = curva(y.map((v, i) => [i * 50, v])).split(' C').slice(1).map(x => x.split(' ').map(p => p.split(',').map(Number)));
  assert.equal(pezzi.length, y.length - 1);
  pezzi.forEach((p, i) => p.forEach(([, v]) => assert.ok(v >= Math.min(y[i], y[i + 1]) && v <= Math.max(y[i], y[i + 1]), `tratto ${i}: ${v}`)));
  // Stessa pendenza prima e dopo ogni punto: niente spigoli, nemmeno su un picco con due lati diversi.
  const picco = curva([[0, 10], [60, 100], [120, 70], [180, 65], [240, 200]]).split(' C').slice(1).map(x => x.split(' ').map(p => p.split(',').map(Number)));
  for (let i = 1; i < picco.length; i++) {
    const [, arrivo, punto] = picco[i - 1], [partenza] = picco[i];
    assert.ok(Math.abs((punto[1] - arrivo[1]) - (partenza[1] - punto[1])) <= 0.21, `spigolo al punto ${i}`);
  }
});

test('barre di «Adesso», «Più venduti» e «I più redditizi»: larghezza, non transform (l’animazione d’ingresso lo cancella)', () => {
  assert.ok(!/(?:funnel|best)__bar`,children:\(0,G\.jsx\)\(`i`,\{style:\{[^}]*transform/.test(testo.home));
  assert.ok(!/scaleX/.test(readFileSync(new URL('../frontend/ishtar-lab/moduli/analisi.js', import.meta.url), 'utf8')));
});

// ── Resa finta ──
const jsx = { jsx: (tipo, props) => ({ tipo, props }), jsxs: (tipo, props) => ({ tipo, props }), Fragment: 'Frammento' };
const nodi = (x, fuori = []) => {
  if (Array.isArray(x)) x.forEach(y => nodi(y, fuori));
  else if (x && typeof x === 'object' && 'tipo' in x) { fuori.push(x); nodi(x.props?.children, fuori); }
  return fuori;
};
const testi = x => nodi(x).flatMap(y => [y.props?.children].flat().filter(c => typeof c === 'string' || typeof c === 'number')).join(' ');
const con = (m, f) => { globalThis.IshtarModuli = { modalita: m }; globalThis.innerWidth = 1440; try { return f(); } finally { delete globalThis.IshtarModuli; delete globalThis.innerWidth; } };
let letture = 0;
const tabella = new Proxy({ online: Array(12).fill(1000), shop: Array(12).fill(500), wholesale: Array(12).fill(0) }, { get: (t, c) => { letture++; return t[c]; } });
const crea = (stato, scelte = []) => {
  let i = 0;
  return creaCruscotto({
    R: jsx, L: { useState: v => [scelte[i++] ?? v, () => {}] }, stato: () => stato, ora: () => ORA, tabella, visite: q => Array(q).fill(100),
    canali: CANALI.map(id => ({ id, short: id })), colori: {}, Linea: 'Linea', Impilato: 'Impilato', Divisa: 'Divisa', Anello: 'Anello', Seg: 'Seg', Delta: 'Delta', Numero: 'Numero', Icona: 'Icona', Vuoto: 'Vuoto',
    fmt: { soldi: v => `€${Math.round(v)}`, compatto: v => `€${v}`, decimali: v => `€${v}`, perc: v => `${Math.round(v * 100)}%`, num: String },
  });
};
const STATO = { orders: [vecchio, ordine(quando(2026, 9, 29), 60), ordine(quando(2026, 9, 22), 30)], returns: [], settings: { goal: 100 } };

test('riquadro grande con «Dati reali»: mai la tabella della demo, linea e quota dagli ordini', () => {
  for (const { id } of INTERVALLI_CRUSCOTTO) {
    letture = 0;
    const albero = con('reale', () => crea(STATO, [id]).Eroe());
    assert.equal(letture, 0, `${id}: tabella fissa letta`);
    assert.equal(nodi(albero).find(x => x.tipo === 'Seg').props.options.length, 5);
  }
  const tutti = nodi(con('reale', () => crea(STATO, ['7']).Eroe()));
  assert.equal(nodi(con('reale', () => crea(STATO).Eroe())).find(x => x.tipo === 'Seg').props.value, '30', 'parte da 30 giorni');
  const grafico = tutti.find(x => x.tipo === 'Impilato');
  assert.equal(grafico.props.compare[5], 30);
  assert.equal(grafico.props.compareLabel, TESTI_CRUSCOTTO.prima[7]);
  assert.equal(tutti.find(x => x.tipo === 'Delta').props.v, 1);
  const spento = nodi(con('reale', () => crea(STATO, ['7', [], false]).Eroe())).find(x => x.tipo === 'Impilato');
  assert.equal(spento.props.compare, null, 'interruttore spento');
});

test('riquadro grande senza confronto o senza vendite', () => {
  const breve = nodi(con('reale', () => crea({ orders: [ordine(quando(2026, 9, 29), 60)] }).Eroe()));
  const pulsante = breve.find(x => x.props?.className?.includes('il-cr__confronto'));
  assert.equal(pulsante.props.disabled, true);
  assert.ok(!breve.some(x => x.tipo === 'Delta'));
  assert.ok(testi(con('reale', () => crea({ orders: [ordine(quando(2026, 9, 29), 60)] }).Eroe())).includes(TESTI.nienteDaConfrontare));
  const primaZero = testi(con('reale', () => crea({ orders: [vecchio, ordine(quando(2026, 9, 29), 60)] }).Eroe()));
  assert.ok(primaZero.includes(TESTI_CRUSCOTTO.primaVuoto), 'periodo prima coperto dai dati ma senza vendite');
  const vuoto = nodi(con('reale', () => crea({ orders: [] }).Eroe()));
  assert.ok(vuoto.some(x => x.tipo === 'Vuoto') && !vuoto.some(x => x.tipo === 'Impilato'));
});

test('obiettivo e quattro numeri con «Dati reali»: niente visite né linee inventate; senza obiettivo l’anello è vuoto', () => {
  const reale = con('reale', () => crea(STATO).riquadri());
  assert.equal(reale.conversione.formato(reale.conversione.valore), '—');
  assert.equal(reale.conversione.serie, null);
  assert.equal(reale.ritorno.serie, null);
  assert.equal(reale.ordini.valore, 1);
  assert.equal(con('demo', () => crea(STATO).riquadri()).ritorno.serie.length, 7);
  const senza = con('reale', () => crea({ ...STATO, settings: { goal: 0 } }).Obiettivo({}));
  assert.equal(nodi(senza).find(x => x.tipo === 'Anello').props.value, 0);
  assert.ok(testi(senza).includes(TESTI_CRUSCOTTO.senzaObiettivo) && testi(senza).includes('—'));
});

test('Collections: barra per scheda, grafico dal più venduto, stati vuoti', () => {
  const quota = stato => creaQuota({ R: jsx, stato: () => stato, ora: () => ORA, Vuoto: 'Vuoto', fmt: { perc: v => `${Math.round(v * 100)}%`, num: String } });
  const collections = [{ id: 'x', name: 'Ferma', products: ['z'] }, { id: 'y', name: 'Venduta', products: ['p1'] }];
  const q = quota({ orders: [ordine(quando(2026, 9, 20), 10)], collections });
  const { righe, di } = q.calcola();
  assert.equal(di('y').quota, 1);
  assert.equal(di('assente').ricavi, 0);
  assert.ok(testi(q.Quota({ riga: di('y') })).includes(TESTI_COLLEZIONI.quota('100%', 1)));
  const nomi = nodi(q.Grafico({ righe })).filter(x => x.props?.translate === 'no').map(x => x.props.children);
  assert.deepEqual(nomi, ['Venduta', 'Ferma']);
  assert.equal(q.Grafico({ righe: [] }), null);
  const ferme = quota({ orders: [], collections });
  assert.ok(nodi(ferme.Grafico({ righe: ferme.calcola().righe })).some(x => x.tipo === 'Vuoto'));
});

test('variazione che non cambia: pillola neutra senza freccia; quelle vere e quelle mancanti le disegna il kit', () => {
  const { Variazione } = crea(STATO);
  for (const v of [0, 0.0004, -0.0004]) { const x = Variazione({ v }); assert.equal(x.tipo, 'span', String(v)); assert.equal(x.props.className, 'delta il-delta-pari'); assert.equal(x.props.children, '0,0%'); }
  for (const v of [0.01, -0.2, null, undefined, NaN, Infinity]) assert.equal(Variazione({ v }).tipo, 'Delta', String(v));
});
