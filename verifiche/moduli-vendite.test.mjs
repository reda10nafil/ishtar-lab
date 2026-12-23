// Vendite (ticket 13, passaggio A): ricavo di un ordine uguale a «trattenuti» di Orders, ordini dopo l'orologio esclusi,
// finestre calcolate dall'orologio, dati reali che non leggono mai la tabella fissa della demo, storico della demo che
// torna ai totali mensili, periodo prima di uguale durata, tabella mese per mese, prodotti più redditizi, mappa degli
// acquisti. Date locali (new Date(anno, mese, giorno)), come il pannello.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  valoreOrdine, ricavoOrdine, finestra, storicoDemo, vendite, meseMese, piuRedditizi, perCollezione, ricaviOggi, mappaAcquisti, INTERVALLI,
  INTERVALLO_PREDEFINITO, CANALI, TESTI,
} from '../frontend/ishtar-lab/moduli/vendite.mjs';
import { trattenuto } from '../frontend/ishtar-lab/moduli/ordini-elenco.mjs';
import { contoEconomico, totaleOrdine } from '../frontend/ishtar-lab/moduli/finanza.mjs';

const quando = (a, m, g, h = 12, min = 0) => new Date(a, m, g, h, min).getTime();
const ORA = quando(2026, 9, 30, 9, 24); // l'orologio della demo: venerdì 30 ottobre 2026
const ordine = (id, t, prezzo, extra = {}) => ({
  id, n: Number(id.replace(/\D/g, '')) || 1, t, channel: 'online', lines: [{ pid: 'p1', qty: 2, price: prezzo / 2 }],
  discount: 0, shipping: 0, pay: 'paid', fulfil: 'delivered', ...extra,
});
const tot = o => totaleOrdine(o) / 100;
const TABELLA = { // 12 valori per canale: nov 2025 … ott 2026 (l'ultimo è il mese dell'orologio e vale 0 come nel kit)
  online: [3100, 6200, 3100, 2800, 3100, 3000, 3100, 3000, 3100, 3100, 3000, 0],
  shop: [930, 1860, 930, 840, 930, 900, 930, 900, 930, 930, 900, 0],
  wholesale: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1200, 0],
};

test('ricavo di un ordine: uguale a «trattenuti» di Orders senza soldi del database, dal database quando ci sono', () => {
  const resi = [{ id: 'R-1', order: 'o2', step: 3, refund: 10 }, { id: 'R-2', order: 'o3', step: 1, refund: 50 }];
  const ordini = [
    ordine('o1', quando(2026, 9, 2), 40, { discount: 5, shipping: 4.5 }),
    ordine('o2', quando(2026, 9, 3), 30),
    ordine('o3', quando(2026, 9, 4), 60),
    ordine('o4', quando(2026, 9, 5), 25, { pay: 'refunded' }),
    ordine('o5', quando(2026, 9, 6), 18, { pay: 'pending' }),
  ];
  const somma = ordini.reduce((s, o) => s + ricavoOrdine(o, resi), 0);
  assert.equal(Math.round(somma * 100) / 100, trattenuto(ordini, resi, tot), 'stesso conto della pagina Orders');
  assert.deepEqual(ordini.map(o => ricavoOrdine(o, resi)), [39.5, 20, 60, 0, 18]);
  // dal database: il totale del database (o l'incassato, se più alto), i rimborsi veri; mai le righe senza IVA
  const db = ordine('o6', quando(2026, 9, 7), 100, { money: { total: 122, paid: [{ amount: 122, t: quando(2026, 9, 7) }], refunds: [{ amount: 22, t: quando(2026, 9, 9) }] } });
  assert.equal(valoreOrdine(db), 122);
  assert.equal(ricavoOrdine(db, []), 100);
  const sceso = ordine('o7', quando(2026, 9, 7), 50, { money: { total: 30, paid: [{ amount: 50, t: quando(2026, 9, 7) }], refunds: [] } });
  assert.equal(valoreOrdine(sceso), 50, 'dopo un reso il totale scende: vale l’incassato, come in finanza.mjs');
});

test('Sales coincide con Finances per ordini pagati e rimborsati nello stesso periodo (i non pagati solo in Sales e Orders)', () => {
  const ordini = [ordine('o1', quando(2026, 9, 2), 40), ordine('o2', quando(2026, 9, 3), 30, { pay: 'refunded' }), ordine('o3', quando(2026, 9, 9), 12)];
  const stato = { orders: ordini, returns: [] };
  const v = vendite(stato, '30', ORA, { reale: true });
  const conto = contoEconomico(stato, { tipo: 'mese', da: quando(2026, 9, 1, 0), a: quando(2026, 10, 1, 0), mesi: 1 });
  assert.equal(v.totali.ricavi, conto.trattenute);
  assert.equal(v.totali.ricavi, 52);
  const conAttesa = { ...stato, orders: [...ordini, ordine('o4', quando(2026, 9, 10), 20, { pay: 'pending' })] };
  assert.equal(vendite(conAttesa, '30', ORA, { reale: true }).totali.ricavi, 72, 'un ordine da incassare è una vendita');
  assert.equal(contoEconomico(conAttesa, conto.periodo).trattenute, 52, '…ma non un incasso');
});

test('ordini dopo l’orologio esclusi ovunque (demo: ordini all’ingrosso di dicembre con l’orologio al 30 ottobre)', () => {
  const stato = { orders: [ordine('o1', quando(2026, 9, 20), 40), ordine('o2', quando(2026, 11, 18), 900, { channel: 'wholesale' })] };
  for (const id of ['30', '90', '12m']) assert.equal(vendite(stato, id, ORA, { reale: true }).totali.ricavi, 40, id);
  assert.equal(meseMese(stato, ORA, { reale: true })[0].ricavi, 40);
  assert.deepEqual(piuRedditizi(stato, ORA).map(x => x.ricavi), [40]);
  assert.equal(mappaAcquisti(stato, ORA).totale, 1);
});

test('finestre dall’orologio: 30 giorni, 13 settimane da lunedì, 12 mesi fino a quello in corso', () => {
  assert.deepEqual(INTERVALLI.map(x => x.id), ['30', '90', '12m']);
  assert.equal(INTERVALLO_PREDEFINITO, '90');
  const g = finestra('30', ORA);
  assert.equal(g.secchi.length, 30);
  assert.equal(g.secchi[29].da, quando(2026, 9, 30, 0));
  assert.equal(g.secchi[0].da, quando(2026, 9, 1, 0));
  const s = finestra('90', ORA);
  assert.equal(s.secchi.length, 13);
  assert.equal(s.secchi[12].da, quando(2026, 9, 26, 0), 'la settimana in corso comincia lunedì 26 ottobre');
  assert.ok(s.secchi.every(x => new Date(x.da).getDay() === 1));
  const m = finestra('12m', ORA);
  assert.equal(m.secchi.length, 12);
  assert.equal(m.secchi[0].da, quando(2025, 10, 1, 0));
  assert.equal(m.secchi[11].da, quando(2026, 9, 1, 0));
  assert.deepEqual([m.secchi[0].etichetta, m.secchi[11].etichetta], ['nov', 'ott']);
  // a dicembre (dati reali con l'orologio vero) i mesi vanno da gennaio a dicembre: niente «ottobre» scritto a mano
  const dic = finestra('12m', quando(2026, 11, 23, 6));
  assert.deepEqual([dic.secchi[0].etichetta, dic.secchi[11].etichetta], ['gen', 'dic']);
  assert.equal(finestra('sconosciuto', ORA).id, '90');
});

test('dati reali: la tabella fissa della demo non si legge mai', () => {
  const stato = { orders: [ordine('o1', quando(2026, 9, 20), 40)] };
  const reale = vendite(stato, '12m', ORA, { reale: true, tabella: TABELLA });
  assert.equal(reale.totali.ricavi, 40);
  assert.equal(reale.storico, false);
  assert.ok(meseMese(stato, ORA, { reale: true, tabella: TABELLA }).slice(1).every(r => r.ricavi === 0));
  const demo = vendite(stato, '12m', ORA, { reale: false, tabella: TABELLA });
  assert.ok(demo.totali.ricavi > 40);
  assert.equal(demo.storico, true);
});

test('storico della demo: torna ai totali mensili al centesimo, solo per i mesi finiti prima dei primi ordini', () => {
  const stato = { orders: [ordine('o1', quando(2026, 9, 1, 9), 40), ordine('o2', quando(2026, 9, 2), 60, { channel: 'shop' })] };
  const giorni = storicoDemo(TABELLA, stato, ORA);
  for (const canale of CANALI) {
    TABELLA[canale].slice(0, 11).forEach((v, i) => {
      const da = quando(2025, 10 + i, 1, 0), a = quando(2025, 11 + i, 1, 0);
      const c = giorni.filter(x => x.canale === canale && x.t >= da && x.t < a).reduce((s, x) => s + x.c, 0);
      assert.equal(c, Math.round(v * 100), `${canale} mese ${i}`);
    });
  }
  assert.ok(giorni.every(x => x.t < quando(2026, 9, 1, 0)), 'ottobre ha ordini veri: niente giorni finti');
  // il grafico a 12 mesi rimette insieme i totali della tabella; ottobre sono gli ordini veri
  const v = vendite(stato, '12m', ORA, { tabella: TABELLA });
  assert.deepEqual(v.perCanale.online.slice(0, 11), TABELLA.online.slice(0, 11));
  assert.equal(v.perCanale.online[11], 40);
  assert.equal(v.perCanale.shop[11], 60);
  // le settimane sommate per mese ridanno la tabella (settembre: 1-30 sono tutti in settimane intere o tagliate)
  const settimane = vendite(stato, '90', ORA, { tabella: TABELLA });
  const fin = finestra('90', ORA);
  const settembre = fin.secchi.reduce((s, x, i) => s + (x.da >= quando(2026, 7, 31, 0) && x.a <= quando(2026, 9, 5, 0) ? settimane.perCanale.online[i] : 0), 0);
  assert.ok(settembre >= 3000 - 1e-9, 'le settimane che coprono settembre contengono tutto settembre');
  // ordini stimati con lo scontrino medio degli ordini veri del canale
  const stimati = giorni.filter(x => x.canale === 'online' && x.t < quando(2025, 11, 1, 0)).reduce((s, x) => s + x.ordini, 0);
  assert.ok(Math.abs(stimati - 3100 / 40) < 1e-6, `ordini stimati di novembre: ${stimati}`);
  assert.deepEqual(storicoDemo(null, stato, ORA), []);
});

test('periodo prima di uguale durata; variazione nulla se prima non c’era nulla', () => {
  const stato = { orders: [
    ordine('o1', quando(2026, 9, 20), 40), ordine('o2', quando(2026, 8, 25), 20), ordine('o3', quando(2026, 8, 26), 20),
    ordine('o0', quando(2026, 7, 20), 10), // agosto: fuori da tutti e due i periodi, dice che i dati coprono il periodo prima
  ] };
  const v = vendite(stato, '30', ORA, { reale: true });
  assert.equal(v.confrontabile, true);
  assert.equal(v.totali.ricavi, 40);
  assert.equal(v.prima.ricavi, 40);
  assert.equal(v.variazioni.ricavi, 0);
  assert.equal(v.variazioni.ordini, -0.5);
  assert.equal(v.totali.medio, 40);
  assert.equal(v.variazioni.medio, 1);
  assert.equal(v.totali.pezzi, 2);
  const solo = vendite({ orders: [ordine('o0', quando(2026, 7, 20), 10), ordine('o1', quando(2026, 9, 20), 40)] }, '30', ORA, { reale: true });
  assert.equal(solo.variazioni.ricavi, null);
  assert.equal(solo.variazioni.medio, null);
  assert.deepEqual(solo.quote.map(q => q.canale), CANALI);
  assert.equal(solo.quote[0].quota, 1);
  assert.equal(solo.picco.etichetta, finestra('30', ORA).secchi.find(s => s.da === quando(2026, 9, 20, 0)).etichetta);
  const vuota = vendite({ orders: [] }, '90', ORA, { reale: true });
  assert.equal(vuota.vuota, true);
  assert.equal(vuota.picco, null);
});

test('mese per mese: mese in corso parziale, confronto con l’anno prima solo se c’erano dati, sugli stessi giorni', () => {
  const stato = { orders: [
    ordine('o1', quando(2026, 9, 10), 50), ordine('o2', quando(2025, 9, 10), 25), ordine('o3', quando(2025, 9, 31), 999),
    ordine('o4', quando(2026, 8, 3), 80),
    ordine('o0', quando(2025, 7, 20), 5), // agosto 2025: i dati coprono ottobre 2025 dall'inizio
  ] };
  const righe = meseMese(stato, ORA, { reale: true });
  assert.equal(righe.length, 12);
  assert.equal(righe[0].parziale, true);
  assert.equal(righe[0].etichetta, 'ott 2026');
  assert.equal(righe[0].ricavi, 50);
  assert.equal(righe[0].annoPrima, 1, 'ottobre 2025 fino al 30: 25 € (il 31 resta fuori)');
  assert.equal(righe[1].parziale, false);
  assert.equal(righe[1].ricavi, 80);
  assert.equal(righe[1].annoPrima, null, 'settembre 2025 vuoto: niente confronto');
  assert.equal(righe[1].ordini, 1);
  assert.equal(righe[1].medio, 80);
});

test('confronti solo se i dati coprono tutto il periodo prima (database che comincia a metà: niente crescite finte)', () => {
  // dati da metà marzo 2026: i 30 e i 90 giorni si confrontano, i 12 mesi no (il periodo prima parte a novembre 2024)
  const stato = { orders: [ordine('o1', quando(2026, 2, 15), 30), ordine('o2', quando(2026, 6, 10), 30), ordine('o3', quando(2026, 9, 20), 60)] };
  assert.equal(vendite(stato, '90', ORA, { reale: true }).confrontabile, true);
  const anno = vendite(stato, '12m', ORA, { reale: true });
  assert.equal(anno.confrontabile, false);
  assert.deepEqual(anno.variazioni, { ricavi: null, ordini: null, medio: null, pezzi: null });
  assert.equal(anno.totali.ricavi, 120, 'i totali restano');
  // mese per mese: il mese di un anno prima conta solo se i dati c'erano dal suo primo giorno
  const righe = meseMese({ orders: [ordine('a', quando(2025, 9, 10), 25), ordine('b', quando(2026, 9, 10), 50)] }, ORA, { reale: true });
  assert.equal(righe[0].annoPrima, null, 'ottobre 2025 comincia il 10: confronto a metà mese no');
  // demo: lo storico parte da novembre 2025, quindi i 12 mesi prima non si confrontano e i 90 giorni sì
  const demo = { orders: [ordine('d', quando(2026, 9, 5), 40)] };
  assert.equal(vendite(demo, '12m', ORA, { tabella: TABELLA }).confrontabile, false);
  assert.equal(vendite(demo, '90', ORA, { tabella: TABELLA }).confrontabile, true);
});

test('i più redditizi: solo gli ultimi 30 giorni fino all’orologio, dal più alto', () => {
  const stato = { orders: [
    { ...ordine('o1', quando(2026, 9, 20), 40), lines: [{ pid: 'a', qty: 1, price: 40 }, { pid: 'b', qty: 3, price: 5 }] },
    { ...ordine('o2', quando(2026, 8, 1), 500), lines: [{ pid: 'c', qty: 1, price: 500 }] },
    { ...ordine('o3', quando(2026, 9, 21), 10), lines: [{ pid: 'b', qty: 2, price: 5 }, { pid: null, qty: 1, price: 9 }] },
  ] };
  assert.deepEqual(piuRedditizi(stato, ORA), [{ pid: 'a', ricavi: 40, pezzi: 1 }, { pid: 'b', ricavi: 25, pezzi: 5 }]);
  assert.deepEqual(piuRedditizi({ orders: [] }, ORA), []);
});

test('ricavi per prodotto: ciò che il cliente ha pagato, con sconto e IVA, non il prezzo scritto sulla riga', () => {
  const riga = (pid, qty, price, altro = {}) => ({ pid, qty, price, ...altro });
  const orders = [
    // database: cassa con sconto 15% e un pezzo su tre reso, online senza IVA nel prezzo
    { ...ordine('cassa', quando(2026, 9, 20), 0), lines: [riga('a', 3, 19.99, { paid: 50.9745 })], discount: 9, money: { total: 33.98, paid: [{ amount: 50.97 }], refunds: [{ amount: 16.99 }] } },
    { ...ordine('web', quando(2026, 9, 21), 0), lines: [riga('b', 2, 10, { paid: 24.4 })], shipping: 5, money: { total: 29.4, paid: [{ amount: 29.4 }], refunds: [] } },
    // demo: lo sconto dell'ordine si divide fra le righe
    { ...ordine('demo', quando(2026, 9, 22), 0), lines: [riga('c', 1, 30), riga('d', 1, 10)], discount: 4, shipping: 0, pay: 'paid' },
  ];
  const returns = [{ order: 'cassa', step: 3, pid: 'a', qty: 1, refund: 16.99 }];
  const m = Object.fromEntries(piuRedditizi({ orders, returns }, ORA).map(x => [x.pid, x.ricavi]));
  assert.deepEqual(m, { a: 33.98, b: 24.4, c: 27, d: 9 });
  assert.deepEqual(piuRedditizi({ orders: [{ ...orders[2], discount: 99 }] }, ORA), [], 'uno sconto più alto del totale non dà ricavi negativi');
});

test('ricavi di oggi (anello del menu): come «Oggi» della Dashboard, rimborsi e ordini dopo l’orologio esclusi', () => {
  const stato = { orders: [ordine('o1', quando(2026, 9, 30, 9), 50), { ...ordine('o2', quando(2026, 9, 30, 8), 80), pay: 'refunded' },
    ordine('o3', quando(2026, 9, 30, 23), 999), ordine('o4', quando(2026, 9, 29), 70)] };
  assert.equal(ricaviOggi(stato, ORA), vendite(stato, 'oggi', ORA, { reale: true }).totali.ricavi);
  assert.equal(ricaviOggi(stato, ORA), 50);
  assert.equal(ricaviOggi({}, ORA), 0);
});

test('più redditizi e collezioni: rimborsi e resi tolti, come nel ricavo dell’ordine', () => {
  const riga = (pid, qty, price) => ({ pid, qty, price });
  const stato = {
    orders: [
      { ...ordine('intero', quando(2026, 9, 20), 40), pay: 'refunded', lines: [riga('a', 1, 40)] },
      { ...ordine('reso', quando(2026, 9, 21), 90), lines: [riga('a', 2, 20), riga('b', 1, 50)] },
      { ...ordine('parziale', quando(2026, 9, 22), 100), lines: [riga('c', 1, 100)], money: { total: 100, paid: [{ amount: 100 }], refunds: [{ amount: 25 }] } },
      { ...ordine('aperto', quando(2026, 9, 23), 10), lines: [riga('b', 1, 10)] },
    ],
    returns: [
      { order: 'reso', step: 3, pid: 'a', qty: 1, refund: 20 },
      { order: 'aperto', step: 1, pid: 'b', qty: 1, refund: 10 }, // non ancora rimborsato: conta ancora
    ],
    collections: [{ id: 'k', name: 'K', products: ['a', 'c'] }],
  };
  assert.deepEqual(piuRedditizi(stato, ORA), [{ pid: 'c', ricavi: 75, pezzi: 1 }, { pid: 'b', ricavi: 60, pezzi: 2 }, { pid: 'a', ricavi: 20, pezzi: 1 }]);
  const c = perCollezione(stato, ORA);
  assert.equal(c.totale, 155);
  assert.equal(c.totale, stato.orders.reduce((s, o) => s + ricavoOrdine(o, stato.returns), 0));
  assert.deepEqual(c.righe.map(r => [r.ricavi, r.pezzi]), [[95, 2]]);
});

test('mappa degli acquisti: righe da lunedì, fasce di tre ore, picco calcolato e detto a parole', () => {
  const stato = { orders: [
    ordine('o1', quando(2026, 9, 24, 20)), ordine('o2', quando(2026, 9, 24, 19)), ordine('o3', quando(2026, 9, 17, 22)),
    ordine('o4', quando(2026, 9, 26, 9)), ordine('o5', quando(2026, 5, 1, 9)),
  ] };
  const m = mappaAcquisti(stato, ORA);
  assert.equal(m.righe.length, 7);
  assert.equal(m.righe[0], 'lun');
  assert.equal(m.righe[1], 'mar', 'minuscolo: «Mar» lo strato lo tradurrebbe come il mese inglese');
  assert.equal(m.colonne.length, 8);
  assert.equal(m.totale, 4, 'giugno è fuori dai 90 giorni');
  assert.deepEqual(m.picco, [5, 6], 'sabato fra le 18 e le 21');
  assert.equal(m.valori[5][6], 2);
  assert.equal(m.valori[5][7], 1);
  assert.equal(m.valori[0][3], 1);
  assert.match(m.testoPicco, /sabato fra le 18:00 e le 21:00/);
  const vuota = mappaAcquisti({ orders: [] }, ORA);
  assert.equal(vuota.picco, null);
  assert.equal(vuota.testoPicco, 'nessun ordine in questo periodo');
});

test('testi: le funzioni restituiscono frasi complete', () => {
  assert.equal(TESTI.contaOrdini(1), '1 ordine');
  assert.equal(TESTI.contaOrdini(3), '3 ordini');
  assert.match(TESTI.descrizione('1 ago', '30 ott', '10 €', 'set', '5 €'), /^Ricavi dal 1 ago al 30 ott/);
  assert.match(TESTI.acquistiSotto('più ordini sabato'), /più ordini sabato$/);
});
