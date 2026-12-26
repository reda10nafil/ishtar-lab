// ANA-01 (piani, ticket 07, 26/12/2026): le definizioni di moduli/indicatori.mjs legate ai conti veri. Per ogni indicatore
// un esempio rifà a mano ciò che dice la definizione e lo confronta con vendite.mjs o finanza.mjs: se un conto cambia, uno di
// questi test fallisce e la definizione in Aiuto va riscritta. Istanti in UTC, fuso del negozio scelto con __ilFuso.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { INDICATORI, CAMPI, TESTI_INDICATORI } from '../frontend/ishtar-lab/moduli/indicatori.mjs';
import { vendite, valoreOrdine, ricavoOrdine, ricaviOggi, numeriInCima, conversioneGiorni, finestra } from '../frontend/ishtar-lab/moduli/vendite.mjs';
import { contoEconomico, periodo } from '../frontend/ishtar-lab/moduli/finanza.mjs';
import { FUSO_PREDEFINITO } from '../frontend/ishtar-lab/moduli/fuso.mjs';
import { testoLettura } from '../frontend/ishtar-lab/moduli/letture.mjs';
import { soldi } from '../frontend/ishtar-lab/lingua/lingua.mjs';

const def = id => INDICATORI.find(x => x.id === id);
const sorgente = f => readFileSync(new URL(`../frontend/ishtar-lab/moduli/${f}`, import.meta.url), 'utf8');
const conFuso = (fuso, f) => {
  const prima = globalThis.__ilFuso;
  globalThis.__ilFuso = fuso;
  try { return f(); } finally { globalThis.__ilFuso = prima; }
};
const dic = (g, h, m = 0) => Date.UTC(2026, 11, g, h, m);
const ORA = dic(15, 14); // martedì 15 dicembre 2026, 15:00 a Roma
const ordine = (id, t, prezzo, extra = {}) => ({
  id, n: 1, t, channel: 'online', lines: [{ pid: 'p1', qty: 1, price: prezzo }], discount: 0, shipping: 0, pay: 'paid', fulfil: 'delivered', ...extra,
});
const tondo = v => Math.round(v * 100) / 100;

// Un negozio piccolo: tre canali, un reso rimborsato, un ordine coi soldi del database, uno rimborsato del tutto, uno
// dopo l'orologio, uno annullato (solo fra i soldi degli annullati: lo stato degli ordini non lo ha) e due ordini di una
// settimana prima, uno prima e uno dopo l'ora dell'orologio.
const stato = () => ({
  orders: [
    ordine('o1', dic(10, 10), 50),
    ordine('o2', dic(12, 10), 30, { channel: 'shop' }),
    ordine('o3', dic(14, 10), 100, { channel: 'wholesale', money: { total: 122, paid: [{ amount: 122, t: dic(14, 10) }], refunds: [{ amount: 22, t: dic(14, 16) }] } }),
    ordine('o4', dic(13, 10), 40, { pay: 'refunded' }),
    ordine('o5', dic(15, 18), 70),
    ordine('o6', dic(15, 13), 25),
    ordine('o7', dic(8, 13, 30), 15),
    ordine('o8', dic(8, 14, 30), 9),
  ],
  returns: [{ id: 'R-1', order: 'o2', step: 3, refund: 10 }],
  cancelledMoney: [ordine('oX', dic(11, 10), 500, { money: { total: 0, paid: [{ amount: 500, t: dic(11, 10) }], refunds: [{ amount: 500, t: dic(11, 12) }] } })],
});

test('cinque indicatori, ognuno con le sei cose scritte; valuta, fuso e aggiornamento uguali per tutti', () => {
  assert.deepEqual(INDICATORI.map(x => x.id), ['ricavi', 'ordini', 'medio', 'conversione', 'margine']);
  assert.deepEqual(CAMPI.map(([k]) => k), ['formula', 'fonte', 'valuta', 'fuso', 'esclusioni', 'aggiornamento']);
  for (const x of INDICATORI) {
    for (const k of ['nome', 'pagine', 'dove', ...CAMPI.map(([c]) => c)]) assert.ok(typeof x[k] === 'string' && x[k].length > 3, `${x.id}.${k}`);
    for (const k of ['valuta', 'fuso', 'aggiornamento']) assert.equal(x[k], INDICATORI[0][k], `${x.id}.${k}`);
  }
  assert.ok(TESTI_INDICATORI.titolo && TESTI_INDICATORI.sotto);
});

test('ricavi: valore venduto meno rimborsato, mai sotto zero, ordini nel periodo fino a adesso, tutti i canali', () => {
  const s = stato(), f = finestra('30', ORA);
  const nelPeriodo = s.orders.filter(o => o.t >= f.da && o.t <= ORA);
  // la definizione, a mano: valore venduto (dal database il più alto fra totale e incassato) meno il rimborsato, mai sotto zero
  const aMano = nelPeriodo.reduce((c, o) => {
    const venduto = o.money ? Math.max(o.money.total, o.money.paid.reduce((x, p) => x + p.amount, 0)) : o.lines.reduce((x, r) => x + r.qty * r.price, 0) - o.discount + o.shipping;
    const rimborsato = o.money ? o.money.refunds.reduce((x, r) => x + r.amount, 0)
      : s.returns.filter(r => r.order === o.id && r.step === 3).reduce((x, r) => x + r.refund, 0) || (o.pay === 'refunded' ? venduto : 0);
    return c + Math.max(0, venduto - rimborsato);
  }, 0);
  const v = conFuso('Europe/Rome', () => vendite(s, '30', ORA, { reale: true }));
  assert.equal(v.totali.ricavi, tondo(aMano));
  assert.equal(v.totali.ricavi, 50 + 20 + 100 + 0 + 25 + 15 + 9, 'o5 (dopo adesso) e l’annullato fuori, banco e ingrosso dentro');
  assert.equal(valoreOrdine(s.orders[2]), 122, 'dal database il più alto fra totale e incassato');
  assert.equal(ricavoOrdine(s.orders[3], s.returns), 0, 'rimborsato del tutto: 0, mai sotto zero');
  // anello di oggi del menu = «Oggi» della Dashboard; confronto con una settimana prima tagliata alla stessa ora
  conFuso('Europe/Rome', () => {
    assert.equal(ricaviOggi(s, ORA), 25);
    assert.equal(numeriInCima(s, ORA, { reale: true }).oggi.valore, 25);
    assert.equal(vendite(s, 'oggi', ORA, { reale: true }).prima.ricavi, 15, 'o7 (13:30 UTC) sì, o8 (14:30 UTC, dopo l’ora di adesso) no');
  });
  // in Finanze i soldi contano nel giorno del pagamento e del rimborso: per dicembre conta anche il rimborso di o3 e l'annullato
  const finanze = conFuso('Europe/Rome', () => contoEconomico(s, periodo('mese', ORA)));
  assert.notEqual(finanze.trattenute, v.totali.ricavi, 'Finanze può dare un altro totale: lo dice la definizione');
});

test('ordini: uno per ordine nel periodo fino a adesso, anche se rimborsato; oggi contro una settimana prima alla stessa ora', () => {
  const s = stato(), f = finestra('30', ORA);
  const v = conFuso('Europe/Rome', () => vendite(s, '30', ORA, { reale: true }));
  assert.equal(v.totali.ordini, s.orders.filter(o => o.t >= f.da && o.t <= ORA).length);
  assert.equal(v.totali.ordini, 7, 'o4 rimborsato resta contato, o5 dopo adesso no');
  conFuso('Europe/Rome', () => {
    const n = numeriInCima(s, ORA, { reale: true }).ordini;
    assert.equal(n.valore, 1, 'oggi solo o6');
    assert.equal(vendite(s, 'oggi', ORA, { reale: true }).prima.ordini, 1, 'una settimana prima, alla stessa ora: solo o7');
  });
});

test('valore medio: ricavi diviso ordini dello stesso periodo; senza ordini 0 e nessun confronto', () => {
  const v = conFuso('Europe/Rome', () => vendite(stato(), '30', ORA, { reale: true }));
  assert.equal(v.totali.medio, tondo(v.totali.ricavi / v.totali.ordini));
  const vuoto = conFuso('Europe/Rome', () => vendite({ orders: [] }, '30', ORA, { reale: true }));
  assert.equal(vuoto.totali.medio, 0);
  assert.equal(vuoto.variazioni.medio, null);
});

test('conversione: ordini online sulle visite dello stesso periodo; banco e ingrosso fuori; senza visite misurate niente', () => {
  const s = stato(), visite = [100, 120, 80, 90, 110, 100, 100]; // ultimi 7 giorni, l'ultimo è oggi
  const da = Date.UTC(2026, 11, 8, 23); // mezzanotte di Roma del 9 dicembre
  const online = s.orders.filter(o => o.channel === 'online' && o.t >= da && o.t <= ORA).length;
  const c = conFuso('Europe/Rome', () => conversioneGiorni(s, ORA, visite));
  assert.equal(c, online / visite.reduce((x, y) => x + y, 0));
  assert.equal(online, 3, 'o1, o4, o6: o2 (banco) e o3 (ingrosso) fuori, o5 dopo adesso');
  assert.equal(conFuso('Europe/Rome', () => conversioneGiorni(s, ORA, [0, 0])), 0, 'senza visite non si divide per zero');
  assert.ok(def('conversione').fonte.includes(`«${testoLettura({ stato: 'non-misurato' })}»`), 'cita la riga dei riquadri senza visite');
});

test('margine: saldo diviso trattenuto, solo se tutti e due sopra zero; da incassare e costo dei prodotti fuori', () => {
  const p = conFuso('Europe/Rome', () => periodo('mese', ORA));
  const conSoldi = (id, t, totale, pagato, rimborsi = []) => ordine(id, t, totale, { money: { total: totale, paid: pagato.map(([a, q]) => ({ amount: a, t: q })), refunds: rimborsi.map(([a, q]) => ({ amount: a, t: q })) } });
  const s = {
    orders: [
      conSoldi('m1', dic(3, 10), 200, [[200, dic(3, 10)]], [[50, dic(9, 10)]]),
      conSoldi('m2', dic(5, 10), 100, [[100, dic(5, 10)]]),
      conSoldi('m3', dic(7, 10), 80, []), // da incassare
    ],
    expenses: [{ id: 's1', date: '2026-12-04', amount: 60, category: 'altro', vat: 0, receipt: true }],
    products: [{ id: 'p1', cost: 1000 }], // il costo d'acquisto non entra nel margine
    returns: [],
  };
  const c = conFuso('Europe/Rome', () => contoEconomico(s, p));
  const incassato = 300, rimborsi = 50, spese = 60, trattenuto = incassato - rimborsi, saldo = trattenuto - spese;
  assert.equal(c.trattenute, trattenuto);
  assert.equal(c.saldo, saldo);
  assert.equal(c.margine, saldo / trattenuto);
  const inPerdita = conFuso('Europe/Rome', () => contoEconomico({ ...s, expenses: [{ ...s.expenses[0], amount: 900 }] }, p));
  assert.equal(inPerdita.margine, null, 'saldo sotto zero: nessun margine');
  // in Prodotti la colonna Margine è 1 − costo / prezzo del singolo prodotto
  assert.match(sorgente('prodotti.js'), /margine: p => \(p\.price > 0 && Number\.isFinite\(p\.cost\) \? fmt\.perc\(1 - p\.cost \/ p\.price\)/);
});

test('fuso: «oggi» comincia alla mezzanotte del negozio, non a quella del computer; predefinito quello scritto', () => {
  const ora = dic(14, 12);
  const s = { orders: [ordine('a', dic(14, 9, 30), 10)], returns: [] }; // 10:30 a Roma, 23:30 del giorno prima a Kiritimati
  assert.equal(conFuso('Europe/Rome', () => ricaviOggi(s, ora)), 10);
  assert.equal(conFuso('Pacific/Kiritimati', () => ricaviOggi(s, ora)), 0);
  assert.equal(conFuso(undefined, () => ricaviOggi(s, ora)), 10, 'senza fuso scelto vale il predefinito');
  assert.equal(FUSO_PREDEFINITO, 'Europe/Rome');
  assert.ok(def('ricavi').fuso.includes(`(predefinito ${FUSO_PREDEFINITO})`));
});

test('valuta: euro, importi sommati in centesimi interi', () => {
  assert.match(soldi(12.5), /€/);
  const s = { orders: [ordine('a', dic(14, 10), 0.1), ordine('b', dic(14, 11), 0.2)], returns: [] };
  assert.equal(conFuso('Europe/Rome', () => vendite(s, '30', ORA, { reale: true })).totali.ricavi, 0.3, 'non 0,30000000000000004');
});

test('aggiornamento: nessuna lettura a tempo nel motore, la riga dei riquadri dice di quando sono i numeri', () => {
  assert.doesNotMatch(sorgente('moduli.js'), /setInterval\(/, 'se il motore legge a tempo, la definizione va riscritta');
  assert.equal(testoLettura({ stato: 'aggiornato', alle: dic(15, 9) }, () => '10:00'), 'Aggiornato alle 10:00');
  assert.equal(testoLettura({ stato: 'demo' }), 'Dati demo del browser');
});

test('la riga «Aggiornato alle…» sta dove la definizione dice: Dashboard e Analisi, non Finanze', () => {
  const cartella = new URL('../frontend/ishtar-lab/moduli/', import.meta.url);
  const conRiga = readdirSync(cartella).filter(f => f.endsWith('.js') && f !== 'aggiornato.js' && /creaAggiornato\(/.test(sorgente(f))).sort();
  assert.deepEqual(conRiga, ['analisi.js', 'cruscotto.js'], 'se un’altra pagina riceve la riga, la definizione va riscritta');
  assert.match(def('margine').aggiornamento, /In Dashboard e Analisi una riga/);
  assert.match(def('margine').aggiornamento, /in Finanze questa riga non c’è ancora/);
});
