// Dashboard come nel riferimento (ticket 16): tre numeri in cima, coda, ultimi ordini, più venduti, spunto e attività dai
// dati (moduli/vendite.mjs e cruscotto.js), obiettivo del mese (obiettivo.mjs), contatore unico dei visitatori
// (presenze.js) e testi dei bundle `home`, `index` e `settings`. Con «Dati reali» nessun numero di visite.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MODIFICHE_T16 } from '../tools/bundle-t16.mjs';
import { dizionari } from '../frontend/ishtar-lab/lingua/lingua.mjs';
import {
  numeriInCima, conversioneGiorni, ultimiOrdini, codaPreparazione, piuVenduti, spunto, TESTI, TESTI_CRUSCOTTO as T,
} from '../frontend/ishtar-lab/moduli/vendite.mjs';
import {
  giorniDelMese, mensileDi, giornalieroDa, testoMensile, leggiMensile, mensileValido, daSalvare, notaCampo, TESTI_OBIETTIVO,
} from '../frontend/ishtar-lab/moduli/obiettivo.mjs';
import { usaPresenti, usaPresenze, prossimo } from '../frontend/ishtar-lab/moduli/presenze.js';
import { creaCruscotto } from '../frontend/ishtar-lab/moduli/cruscotto.js';
import { MODIFICHE_T21 } from '../tools/bundle-t21.mjs';
import { MODIFICHE_T24 } from '../tools/bundle-t24.mjs';
import { MODIFICHE_S01B } from '../tools/bundle-s01b.mjs';
import { superata } from './aiuto-bundle.mjs';

const quando = (a, m, g, h = 12, min = 0) => new Date(a, m, g, h, min).getTime();
const ORA = quando(2026, 9, 30, 10, 24); // venerdì 30 ottobre 2026
const R = { reale: true };
let n = 0;
const riga = (pid, qty, price) => ({ pid, qty, price });
const ordine = (t, prezzo, extra = {}) => ({ id: `o${++n}`, n, t, channel: 'online', lines: [riga('p1', 1, prezzo)], discount: 0, shipping: 0, pay: 'paid', fulfil: 'delivered', ...extra });
const vecchio = ordine(quando(2023, 0, 5), 1); // i dati coprono ogni periodo prima

test('tre numeri in cima: oggi e ordini contro una settimana fa alla stessa ora, 7 giorni contro i 7 prima', () => {
  const stato = { orders: [vecchio,
    ordine(quando(2026, 9, 30, 9), 50), ordine(quando(2026, 9, 30, 10), 10), ordine(quando(2026, 9, 28), 40),
    ordine(quando(2026, 9, 23, 9), 30), ordine(quando(2026, 9, 23, 18), 999), ordine(quando(2026, 9, 30, 20), 999)] };
  const c = numeriInCima(stato, ORA, R);
  assert.deepEqual(c.oggi, { valore: 60, variazione: 1 });
  assert.equal(c.sette.valore, 100);
  assert.deepEqual([c.ordini.valore, c.ordini.variazione], [2, 1]);
  assert.equal(c.ordini.serie.length, 14);
  assert.deepEqual([c.ordini.serie[13], c.ordini.serie[11], c.ordini.serie[6]], [2, 1, 2]);
  const senza = numeriInCima({ orders: [ordine(quando(2026, 9, 30, 9), 50)] }, ORA, R);
  assert.deepEqual([senza.oggi.variazione, senza.sette.variazione, senza.ordini.variazione], [null, null, null], 'nessun periodo prima coperto');
  assert.deepEqual(numeriInCima({}, ORA, R).ordini.serie, Array(14).fill(0));
});

test('conversione a 30 giorni: ordini online sulle visite; zero senza visite', () => {
  const stato = { orders: [ordine(quando(2026, 9, 1, 0), 5), ordine(quando(2026, 8, 30, 23), 5), ordine(quando(2026, 9, 30, 9), 5), ordine(quando(2026, 9, 30, 9), 5, { channel: 'shop' }), ordine(quando(2026, 10, 2), 5)] };
  assert.equal(conversioneGiorni(stato, ORA, Array(30).fill(10)), 2 / 300);
  assert.equal(conversioneGiorni(stato, ORA, []), 0);
});

test('ultimi ordini: dal più recente, mai quelli dopo l’orologio, lo stato non si riordina', () => {
  const stato = { orders: [ordine(quando(2026, 9, 3), 1), ordine(quando(2026, 9, 30, 9), 1), ordine(quando(2026, 11, 1), 1), ordine(quando(2026, 9, 20), 1)] };
  const prima = stato.orders.map(o => o.id);
  assert.deepEqual(ultimiOrdini(stato, ORA, 2).map(o => o.t), [quando(2026, 9, 30, 9), quando(2026, 9, 20)]);
  assert.deepEqual(stato.orders.map(o => o.id), prima);
  assert.deepEqual(ultimiOrdini({}, ORA), []);
});

test('coda: prima i pagati da imballare, poi i pronti, poi chi deve pagare; i conti sommano alle righe', () => {
  const o = (id, t, fulfil, pay = 'paid') => ({ id, t, fulfil, pay });
  const c = codaPreparazione([o('a', 5, 'packed', 'pending'), o('b', 1, 'unfulfilled'), o('c', 4, 'packed'), o('d', 3, 'unfulfilled'), o('e', 9, 'unfulfilled', 'pending')]);
  assert.deepEqual(c.righe.map(x => x.id), ['d', 'b', 'c', 'e', 'a']);
  assert.deepEqual([c.daPreparare, c.pronti, c.attesa], [2, 1, 2]);
  assert.equal(T.coda(2, 1, 2), '2 ordini pagati che aspettano · 1 pronto da spedire · 2 da pagare');
  assert.equal(T.coda(1, 0, 0), '1 ordine pagato che aspetta');
  assert.deepEqual([0, 1, 5].map(T.daPreparareTestata), ['nessun ordine da preparare', '1 ordine da preparare', '5 ordini da preparare']);
});

test('più venduti: a pezzi, 30 giorni, tolti i resi, con l’incasso di sempre', () => {
  const stato = {
    orders: [
      ordine(quando(2026, 9, 20), 0, { id: 'x', lines: [riga('a', 5, 10), riga('b', 2, 100)] }),
      ordine(quando(2026, 7, 1), 0, { lines: [riga('b', 9, 100)] }), ordine(quando(2026, 11, 1), 0, { lines: [riga('b', 9, 100)] }),
    ],
    returns: [{ order: 'x', pid: 'a', qty: 1, step: 3, amount: 10 }],
  };
  assert.deepEqual(piuVenduti(stato, ORA), [{ pid: 'a', ricavi: 40, pezzi: 4, sempre: 40 }, { pid: 'b', ricavi: 200, pezzi: 2, sempre: 1100 }]);
  assert.deepEqual(piuVenduti({}, ORA), []);
});

test('spunto: campagna già partita con i suoi conti, altrimenti il giorno più pieno, altrimenti niente', () => {
  const invio = quando(2026, 9, 18, 9);
  const campagna = (extra = {}) => ({ name: 'Estate', status: 'sent', date: invio, revenue: 5210, orders: 141, ...extra });
  const orders = [ordine(invio + 36e5, 1), ordine(invio + 47 * 36e5, 1), ordine(invio + 49 * 36e5, 1), ordine(invio - 36e5, 1), ordine(invio + 36e5, 1, { channel: 'shop' })];
  assert.deepEqual(spunto({ orders, campaigns: [campagna()] }, ORA), { tipo: 'campagna', nome: 'Estate', ricavi: 5210, ordini: 141, dopo: 2, prima: 1 });
  // Dopo l'orologio, appena partita, vecchia, senza incasso o non inviata: non è uno spunto.
  for (const no of [{ date: quando(2026, 11, 12) }, { date: ORA - 36e5 }, { date: quando(2026, 7, 1) }, { revenue: 0 }, { status: 'scheduled' }]) {
    assert.equal(spunto({ orders, campaigns: [campagna(no)] }, ORA).tipo, 'nessuno', JSON.stringify(no));
  }
  const venti = [...Array(12)].map(() => ordine(quando(2026, 9, 24), 1)).concat([...Array(8)].map(() => ordine(quando(2026, 9, 26), 1)));
  assert.deepEqual(spunto({ orders: venti }, ORA), { tipo: 'giorno', giorno: 'sabato', ordini: 12, totale: 20 });
  assert.equal(spunto({ orders: venti.slice(1) }, ORA).tipo, 'nessuno', 'pochi ordini');
  assert.equal(spunto({ orders: [...venti.slice(0, 10), ...[...Array(10)].map(() => ordine(quando(2026, 9, 26), 1))] }, ORA).tipo, 'nessuno', 'pari merito');
});

test('obiettivo: mese e giorno, campo facoltativo, importi scritti all’italiana e all’inglese', () => {
  assert.deepEqual([quando(2026, 9, 30), quando(2027, 1, 3), quando(2028, 1, 3)].map(giorniDelMese), [31, 28, 29]);
  assert.equal(mensileDi({ goal: 1600 }, ORA), 49600);
  assert.equal(mensileDi({ goal: 1600, goalMonth: 24000 }, ORA), 24000);
  assert.equal(mensileDi({}, ORA), 0);
  assert.equal(giornalieroDa(24000, ORA), 774.19);
  assert.deepEqual([testoMensile({ goalMonth: 24000.5 }, ORA), testoMensile({ goal: 0 }, ORA)], ['24000,5', '']);
  for (const [s, v] of [['24000', 24000], ['24.000', 24000], ['24,000', 24000], ['1.234.567', 1234567], ['24.000,50', 24000.5], ['24,000.50', 24000.5], ['24,5', 24.5], [' € 24 000 ', 24000], ['', 0]]) assert.equal(leggiMensile(s), v, s);
  assert.deepEqual(['', '  ', '24.000', '0', '-5', 'tanto', '12x', '2000000000'].map(mensileValido), [true, true, true, false, false, false, false, false]);
  assert.deepEqual(daSalvare('24.000', ORA), { goalMonth: 24000, goal: 774.19 });
  assert.deepEqual(daSalvare('', ORA), { goalMonth: 0, goal: 0 });
  // Andata e ritorno: quello che il campo mostra si rilegge uguale.
  for (const goalMonth of [24000, 24000.5, 999.99, 1234567]) assert.equal(leggiMensile(testoMensile({ goalMonth }, ORA)), goalMonth);
  const soldi = v => `€${Math.round(v)}`;
  assert.ok(notaCampo('24.000', ORA, soldi).includes('€774'));
  assert.equal(notaCampo('', ORA, soldi), TESTI_OBIETTIVO.vuoto);
  assert.equal(notaCampo('0', ORA, soldi, true), TESTI_OBIETTIVO.sbagliato);
});

// ── Resa finta ──
const jsx = { jsx: (tipo, props) => ({ tipo, props }), jsxs: (tipo, props) => ({ tipo, props }), Fragment: 'Frammento' };
const nodi = (x, fuori = []) => {
  if (Array.isArray(x)) x.forEach(y => nodi(y, fuori));
  else if (x && typeof x === 'object' && 'tipo' in x) { fuori.push(x); nodi(x.props?.children, fuori); }
  return fuori;
};
const testi = x => nodi(x).flatMap(y => [y.props?.children].flat().filter(c => typeof c === 'string' || typeof c === 'number')).join(' ');
const con = (m, f) => { globalThis.IshtarModuli = { modalita: m }; try { return f(); } finally { delete globalThis.IshtarModuli; } };
const L = { useState: v => [v, () => {}], useEffect: () => {}, useRef: () => ({ current: null }) };
const aperti = [];
const crea = (stato, extra = {}) => creaCruscotto({
  R: jsx, L, stato: () => stato, ora: () => ORA, visite: q => Array(q).fill(100), cliente: id => (stato.customers || []).find(c => c.id === id),
  quando: () => '3 h fa', apri: id => aperti.push(id), canali: [], colori: {}, Linea: 'Linea', Vuoto: 'Vuoto', Anello: 'Anello', Icona: 'Icona', Miniatura: 'Miniatura',
  Avatar: 'Avatar', Canale: 'Canale', Pagamento: 'Pagamento', Evasione: 'Evasione', Numero: 'Numero', Delta: 'Delta',
  fmt: { soldi: v => `€${Math.round(v)}`, decimali: v => `€${v.toFixed(2)}`, perc: (v, d = 0) => `${(v * 100).toFixed(d)}%`, num: String }, ...extra,
});

test('presenze: un contatore solo, dentro i limiti; con «Dati reali» non c’è', () => {
  assert.equal(con('reale', () => usaPresenti(L)), null);
  assert.deepEqual(con('reale', () => usaPresenze(L)), { presenti: null, storia: [] });
  const demo = con('demo', () => usaPresenze(L));
  assert.equal(demo.presenti, demo.storia.at(-1));
  assert.equal(con('demo', () => usaPresenti(L)), demo.presenti);
  assert.deepEqual([prossimo(14, 0, 0.9), prossimo(38, 0.9, 0.9), prossimo(20, 0.9, 0), prossimo(20, 0, 0.9)], [14, 38, 21, 18]);
});

test('Adesso: in demo numero, passi e conversione; con «Dati reali» stato vuoto e nessuna cifra di visite', () => {
  const stato = { orders: [ordine(quando(2026, 9, 29), 5)] };
  const demo = con('demo', () => crea(stato).Adesso());
  assert.equal(nodi(demo).filter(x => x.props?.className === 'funnel__row').length, 3);
  assert.ok(testi(demo).includes(T.conversione30) && testi(demo).includes('0.03%'));
  const reale = con('reale', () => crea(stato).Adesso());
  assert.equal(nodi(reale).find(x => x.tipo === 'Vuoto').props.title, TESTI.visiteVuote);
  assert.ok(!nodi(reale).some(x => /funnel|live-pane__num/.test(x.props?.className ?? '') || x.tipo === 'Linea'));
  for (const x of [demo, reale]) assert.equal(nodi(x).find(y => y.props?.className === 'linkbtn').props.href, '#/analytics/traffic');
});

test('ultimi ordini: riga che si apre, totale del database quando c’è, stato che dice cosa manca, tabella vuota', () => {
  const stato = {
    customers: [{ id: 'c1', name: 'Anna Prova', city: 'Torino' }],
    orders: [
      ordine(quando(2026, 9, 29), 10, { id: 'uno', customer: 'c1', money: { total: 12.2, paid: [] }, fulfil: 'unfulfilled' }),
      ordine(quando(2026, 9, 28), 10, { id: 'due', pay: 'pending', fulfil: 'packed', lines: [riga('a', 1, 1), riga('b', 1, 1), riga('c', 1, 1), riga('d', 1, 1), riga('e', 1, 1)] }),
    ],
  };
  const tabella = con('reale', () => crea(stato).Ultimi());
  const righe = nodi(tabella).filter(x => x.tipo === 'tr' && x.props.className === 'is-click');
  assert.equal(righe.length, 2);
  righe[0].props.onClick(); assert.deepEqual(aperti, ['uno']);
  assert.ok(testi(righe[0]).includes('€12.20') && testi(righe[0]).includes('Torino'));
  assert.ok(nodi(righe[0]).some(x => x.tipo === 'Evasione') && !nodi(righe[0]).some(x => x.tipo === 'Pagamento'));
  assert.equal(nodi(righe[1]).find(x => x.tipo === 'Pagamento').props.p, 'pending');
  assert.equal(nodi(righe[1]).filter(x => x.tipo === 'Miniatura').length, 3);
  assert.ok(testi(righe[1]).includes('+2') && testi(righe[1]).includes(T.senzaCliente));
  const vuota = con('reale', () => crea({}).Ultimi());
  assert.ok(nodi(vuota).some(x => x.tipo === 'Vuoto') && !nodi(vuota).some(x => x.tipo === 'table'));
});

test('attività: per le voci del database prima il fatto, poi chi; le altre restano «Nome ha fatto»', () => {
  const c = crea({});
  const vera = c.attivita({ what: 'collection deleted', fatto: true, t: 1 }, { name: 'Reda Zahloul' });
  assert.deepEqual(vera.map(x => x.props.children), ['Collezione eliminata', 'Reda · 3 h fa']);
  assert.deepEqual(c.attivita({ what: 'collection deleted', fatto: true, t: 1 }).map(x => x.props.children), ['Collezione eliminata', '3 h fa']);
  const demo = c.attivita({ what: 'opened the shop till for the day', href: 'store', t: 1 }, { name: 'Lucia Prova' });
  assert.equal(demo[0].props.children, 'Lucia');
  assert.equal(demo[2].props.href, '#/store');
  assert.equal(c.attivita({ what: 'started a pour of 180 Winter Spice', t: 1 })[2], 'restocked 180 Winter Spice');
});

test('più venduti e spunto per la pagina: anche i prodotti in bozza, mai quelli tolti dal catalogo', () => {
  const stato = { products: [{ id: 'a', status: 'draft' }], orders: [ordine(quando(2026, 9, 20), 0, { lines: [riga('tolto', 9, 10), riga('a', 1, 10)] })] };
  assert.deepEqual(crea(stato).venduti().map(x => [x.p.id, x.n, x.sempre]), [['a', 1, '€10 da sempre']]);
  assert.equal(crea(stato).spunto().titolo, T.spuntoTitolo);
});

// ── Bundle serviti ──
test('bundle serviti: modifiche del ticket 16 presenti una volta, testi fissi e contatori vecchi tolti', () => {
  const testo = Object.fromEntries(Object.keys(MODIFICHE_T16).map(f => [f, readFileSync(new URL(`../frontend/ishtar-lab/assets/${f}`, import.meta.url), 'utf8')]));
  for (const [f, coppie] of Object.entries(MODIFICHE_T16)) for (const [, a] of coppie) if (a && !superata(f, a, MODIFICHE_T21, MODIFICHE_T24, MODIFICHE_S01B)) assert.equal(testo[f].split(a).length - 1, 1, `${f}: «${a.slice(0, 70)}»`);
  const casa = testo['home-Cg7QG5Xk.js'];
  for (const via of ['function J(', 'The Autumn Edit', 'Orders jumped', '2pm collection', 'last 7 days in', 'Pour', 'workshop list', 'people on today']) assert.ok(!casa.includes(via), via);
  assert.ok(!testo['index-Bjs79DLG.js'].includes('useState)(23)'), 'contatore della barra in alto');
  assert.ok(!testo['settings-FLOWvINR.js'].includes('Daily sales goal'));
  assert.ok(testo['settings-FLOWvINR.js'].includes('n.email.trim()&&!/^'), 'email facoltativa, come sul server');
  assert.ok(!dizionari.IT.has('The Autumn Edit email brought in ') && !dizionari.IT.has('Daily sales goal (€)'), 'voci italiane vecchie');
  const kit = casa.match(/import\{([^}]*)\}from"\.\/kit-BLRx7j0_\.js"/)[1].split(',');
  for (const x of ['f as IlPaga', 'c as IlEvaso', 'n as IlCanale', 'g as T', 'C as i', 't as de', 'st as L', 'G as s', 'B as n']) assert.ok(kit.includes(x), `kit: ${x}`);
});
