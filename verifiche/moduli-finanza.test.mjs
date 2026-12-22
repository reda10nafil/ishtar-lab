// Finanza del pannello: registro spese ↔ API (adattatore con un'API finta), conto economico, periodi, serie mensile
// e spese dimostrative. Nessuna rete. Le date sono locali (new Date(anno, mese, giorno)): il conto ragiona per mesi
// del calendario del negozio.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spese, spesaDaServer, speseDemo, filtraSpese, erroreSpesa, CATEGORIE_SPESA } from '../frontend/ishtar-lab/moduli/spese.mjs';
import { contoEconomico, serieMensile, periodo, precedente, totaleOrdine, giornoSpesa } from '../frontend/ishtar-lab/moduli/finanza.mjs';
import elenco from '../frontend/ishtar-lab/moduli/elenco.mjs';
import { NonSupportato } from '../frontend/ishtar-lab/moduli/motore.mjs';

function finta(risposta = () => ({})) {
  const chiamate = [];
  const api = async (path, method = 'GET', body) => { chiamate.push({ path, method, body }); return risposta(path, method, body); };
  return { api, chiamate };
}

const SERVER = { id: 'spe_1', data: '2026-12-03', fornitore: 'Tessuti Rossi', categoria: 'merce', importo: 12.5, iva: 2.25, ricevuta: true, nota: null, creata_il: '2026-12-03T10:00:00.000Z' };
const quando = (m, g, h = 12) => new Date(2026, m, g, h).getTime();
const senzaNaN = v => (typeof v === 'number' ? !Number.isNaN(v) : v && typeof v === 'object' ? Object.values(v).every(senzaNaN) : true);

test('spese: traduzione dal server e registrazione fra gli adattatori', () => {
  assert.deepEqual(spesaDaServer(SERVER), {
    id: 'spe_1', date: '2026-12-03', supplier: 'Tessuti Rossi', category: 'merce', amount: 12.5, vat: 2.25, receipt: true, note: '',
    t: Date.parse('2026-12-03T10:00:00.000Z'),
  });
  assert.equal(spesaDaServer({ ...SERVER, iva: null, categoria: 'sconosciuta' }).category, 'altro', 'una categoria sconosciuta finisce in «altro»');
  assert.equal(spesaDaServer({ ...SERVER, iva: null }).vat, null);
  assert.ok(elenco.includes(spese));
  assert.equal(spese.chiave, 'expenses');
  assert.equal(spese.gruppo, 'spese');
  assert.ok(CATEGORIE_SPESA.some(c => c.id === 'altro'));
});

test('spese: carica, crea, cambia solo i campi toccati, elimina', async () => {
  const { api, chiamate } = finta(path => (path === '/api/m/spese' ? { spese: [SERVER] } : { spesa: SERVER }));
  const ctx = { api, avviso: () => {} };
  const [s] = await spese.carica(api);
  await spese.crea({ id: 'exp-nuova', date: '2026-12-05', supplier: '  Corriere  ', category: 'spedizioni', amount: 9.9, vat: null, receipt: false, note: '' }, ctx);
  await spese.aggiorna(s, { ...s, amount: 20, receipt: false }, ctx);
  await spese.aggiorna(s, { ...s, note: 'Rotolo di lino', vat: null }, ctx);
  await spese.aggiorna(s, { ...s }, ctx);
  await spese.elimina(s, ctx);
  assert.deepEqual(chiamate.map(c => [c.method, c.path, c.body]), [
    ['GET', '/api/m/spese', undefined],
    ['POST', '/api/m/spese', { data: '2026-12-05', fornitore: 'Corriere', categoria: 'spedizioni', importo: 9.9, iva: null, ricevuta: false, nota: null }],
    ['POST', '/api/m/spese/spe_1', { importo: 20, ricevuta: false }],
    ['POST', '/api/m/spese/spe_1', { nota: 'Rotolo di lino', iva: null }],
    ['DELETE', '/api/m/spese/spe_1', undefined],
  ]);
});

test('spese: i dati che il server rifiuterebbe si fermano prima della chiamata', async () => {
  const { api, chiamate } = finta();
  const ctx = { api, avviso: () => {} };
  const buona = { id: 'exp-x', date: '2026-12-05', supplier: 'Corriere', category: 'spedizioni', amount: 9.9, vat: null, receipt: false, note: '' };
  await assert.rejects(spese.crea({ ...buona, supplier: '  ' }, ctx), NonSupportato);
  await assert.rejects(spese.crea({ ...buona, amount: 0 }, ctx), NonSupportato);
  await assert.rejects(spese.crea({ ...buona, category: 'tè' }, ctx), NonSupportato);
  await assert.rejects(spese.crea({ ...buona, date: '05/12/2026' }, ctx), NonSupportato);
  await assert.rejects(spese.aggiorna(SERVER_PANNELLO(), { ...SERVER_PANNELLO(), t: 1 }, ctx), NonSupportato);
  assert.equal(chiamate.length, 0);
});
const SERVER_PANNELLO = () => spesaDaServer(SERVER);

test('spese: il controllo del modulo dice in italiano cosa manca', () => {
  const buona = { date: '2026-12-05', supplier: 'Corriere', category: 'spedizioni', amount: 9.9, vat: '', receipt: false, note: '' };
  assert.equal(erroreSpesa(buona), '');
  assert.match(erroreSpesa({ ...buona, date: '2026-02-30' }), /data/);
  assert.match(erroreSpesa({ ...buona, supplier: ' ' }), /fornitore/);
  assert.match(erroreSpesa({ ...buona, amount: '1,5' }), /importo/i);
  assert.match(erroreSpesa({ ...buona, amount: 9.999 }), /due decimali/);
  assert.match(erroreSpesa({ ...buona, vat: 10 }), /IVA/);
  assert.match(erroreSpesa({ ...buona, note: 'x'.repeat(501) }), /500/);
});

test('filtri delle spese: categoria, senza ricevuta, ricerca per fornitore; dalla più recente', () => {
  const elencoSpese = [
    { id: 'a', date: '2026-12-01', supplier: 'Affitto negozio', category: 'affitto', amount: 800, receipt: true, t: 1 },
    { id: 'b', date: '2026-12-09', supplier: 'Tessuti Rossi', category: 'merce', amount: 200, receipt: false, t: 2 },
    { id: 'c', date: '2026-12-09', supplier: 'Corriere Veloce', category: 'spedizioni', amount: 12, receipt: false, t: 3 },
  ];
  assert.deepEqual(filtraSpese(elencoSpese, {}).map(s => s.id), ['c', 'b', 'a']);
  assert.deepEqual(filtraSpese(elencoSpese, { categoria: 'merce' }).map(s => s.id), ['b']);
  assert.deepEqual(filtraSpese(elencoSpese, { senzaRicevuta: true }).map(s => s.id), ['c', 'b']);
  assert.deepEqual(filtraSpese(elencoSpese, { testo: 'ROSSI' }).map(s => s.id), ['b']);
});

// Dicembre 2026, con trappole: centesimi, rimborso di un ordine di novembre, ordine rimborsato senza reso, reso ricevuto
// ma non rimborsato, spesa dell'ultimo giorno del mese e del primo del mese dopo.
const STATO = {
  orders: [
    { id: 'A', t: quando(11, 3), channel: 'shop', pay: 'paid', lines: [{ pid: 'p', qty: 2, price: 19.99 }], discount: 0, shipping: 0 },
    { id: 'B', t: quando(11, 10), channel: 'online', pay: 'pending', lines: [{ pid: 'p', qty: 1, price: 100 }], discount: 10, shipping: 5.9 },
    { id: 'C', t: quando(11, 15), channel: 'online', pay: 'paid', lines: [{ pid: 'p', qty: 1, price: 0.1 }, { pid: 'q', qty: 1, price: 0.2 }], discount: 0, shipping: 0 },
    { id: 'D', t: quando(10, 28), channel: 'online', pay: 'refunded', lines: [{ pid: 'p', qty: 1, price: 50 }], discount: 0, shipping: 0 },
    { id: 'E', t: quando(11, 18), channel: 'online', pay: 'refunded', lines: [{ pid: 'p', qty: 1, price: 30 }], discount: 0, shipping: 0 },
    { id: 'F', t: quando(10, 5), channel: 'shop', pay: 'paid', lines: [{ pid: 'p', qty: 1, price: 10 }], discount: 0, shipping: 0 },
    { id: 'G', t: new Date(2026, 11, 1, 0, 0, 0).getTime(), channel: 'shop', pay: 'paid', lines: [{ pid: 'p', qty: 1, price: 1 }], discount: 0, shipping: 0 },
    { id: 'H', t: new Date(2026, 10, 30, 23, 59, 59).getTime(), channel: 'shop', pay: 'paid', lines: [{ pid: 'p', qty: 1, price: 2 }], discount: 0, shipping: 0 },
  ],
  returns: [
    { id: 'R-1', order: 'D', t: quando(11, 2), step: 3, refund: 20, refundT: quando(11, 20) },
    { id: 'R-2', order: 'A', t: quando(11, 5), step: 2, refund: 15 },
    { id: 'R-3', order: 'C', t: quando(11, 1), step: 3, refund: 5 },
  ],
  expenses: [
    { id: 'e1', date: '2026-12-01', supplier: 'Affitto negozio', category: 'affitto', amount: 800, vat: null, receipt: true, note: '' },
    { id: 'e2', date: '2026-12-31', supplier: 'Tessuti Rossi', category: 'merce', amount: 199.99, vat: 36.06, receipt: false, note: '' },
    { id: 'e3', date: '2026-11-30', supplier: 'Programma cassa', category: 'software', amount: 10, vat: null, receipt: true, note: '' },
    { id: 'e4', date: '2027-01-01', supplier: 'Affitto negozio', category: 'affitto', amount: 800, vat: null, receipt: true, note: '' },
  ],
};

test('totale di un ordine: righe − sconto + spedizione, in centesimi interi', () => {
  assert.equal(totaleOrdine(STATO.orders[0]), 3998);
  assert.equal(totaleOrdine(STATO.orders[1]), 9590);
  assert.equal(totaleOrdine(STATO.orders[2]), 30, '0,10 + 0,20 fa 30 centesimi, non 30,000000000000004');
  assert.equal(totaleOrdine({ lines: [] }), 0);
  assert.equal(giornoSpesa('2026-12-31'), new Date(2026, 11, 31).getTime(), 'il giorno della spesa è locale, non UTC');
});

test('periodi: mese, tre e dodici mesi del calendario, e il periodo precedente della stessa durata', () => {
  const ora = quando(11, 21);
  assert.deepEqual(periodo('mese', ora), { tipo: 'mese', da: new Date(2026, 11, 1).getTime(), a: new Date(2027, 0, 1).getTime(), mesi: 1 });
  assert.equal(periodo('3mesi', ora).da, new Date(2026, 9, 1).getTime());
  assert.equal(periodo('12mesi', ora).da, new Date(2026, 0, 1).getTime());
  assert.equal(periodo('sconosciuto', ora).tipo, 'mese');
  const p = precedente(periodo('3mesi', ora));
  assert.equal(p.da, new Date(2026, 6, 1).getTime());
  assert.equal(p.a, new Date(2026, 9, 1).getTime());
});

test('conto economico di dicembre: incassato, da incassare, rimborsi del mese, spese per categoria, saldo', () => {
  const c = contoEconomico(STATO, periodo('mese', quando(11, 21)));
  assert.deepEqual(c.vendite, { lordo: 167.18, ordini: 5, incassato: 71.28, ordiniIncassati: 4, daIncassare: 95.9, ordiniDaIncassare: 1 });
  // R-1 (ordine di novembre, rimborsato a dicembre) + R-3 (senza data: vale il giorno del reso) + E (rimborsato senza reso).
  assert.deepEqual(c.rimborsi, { totale: 55, numero: 3 });
  assert.equal(c.trattenute, 16.28);
  assert.equal(c.spese.totale, 999.99);
  assert.equal(c.spese.numero, 2);
  assert.equal(c.spese.iva, 36.06);
  assert.equal(c.spese.senzaRicevuta, 1);
  assert.deepEqual(c.spese.perCategoria.map(x => [x.id, x.totale, x.numero]), [['affitto', 800, 1], ['merce', 199.99, 1]]);
  assert.ok(Math.abs(c.spese.perCategoria[0].quota - 800 / 999.99) < 1e-9);
  assert.equal(c.saldo, -983.71);
  assert.equal(c.margine, null, 'con un saldo negativo non si mostra un margine: la perdita la dice il saldo');
});

test('conto economico: un mese vuoto dà zeri e nessun NaN; il margine c\'è solo con vendite trattenute e saldo positivo', () => {
  const vuoto = contoEconomico({}, periodo('mese', quando(5, 15)));
  assert.equal(vuoto.vendite.lordo, 0);
  assert.equal(vuoto.trattenute, 0);
  assert.equal(vuoto.saldo, 0);
  assert.deepEqual(vuoto.spese.perCategoria, []);
  assert.equal(vuoto.margine, null);
  assert.ok(senzaNaN(vuoto), 'nessun valore NaN in tutto il conto');
  const buono = contoEconomico({ orders: [{ id: 'X', t: quando(5, 2), pay: 'paid', lines: [{ qty: 1, price: 200 }], discount: 0, shipping: 0 }], expenses: [{ id: 'y', date: '2026-06-03', category: 'affitto', amount: 50, receipt: true }] }, periodo('mese', quando(5, 15)));
  assert.equal(buono.saldo, 150);
  assert.equal(buono.margine, 0.75);
});

// Ordini letti dal database (con money): valgono incassi e rimborsi veri, con la loro data; righe e resi no.
// I numeri sono quelli della prova del 21/12: online a prezzi senza IVA (€10 + 22%), spedizione €6,10 con IVA.
const REALE = {
  orders: [
    { id: 'A', t: quando(11, 21, 3), channel: 'online', pay: 'pending', lines: [{ qty: 1, price: 10 }], discount: 0, shipping: 6.1, money: { total: 18.3, paid: [], refunds: [] } },
    { id: 'B', t: quando(11, 21, 3), channel: 'online', pay: 'refunded', lines: [{ qty: 2, price: 10 }], discount: 0, shipping: 6.1,
      money: { total: 18.3, paid: [{ amount: 30.5, t: quando(11, 21, 3) }], refunds: [{ amount: 10, t: quando(11, 21, 4) }] } },
    { id: 'C', t: quando(11, 21, 3), channel: 'shop', pay: 'paid', lines: [{ qty: 1, price: 10 }], discount: 0, shipping: 0, money: { total: 10, paid: [{ amount: 10, t: quando(11, 21, 3) }], refunds: [] } },
    // Ordinato a novembre, incassato a dicembre.
    { id: 'N', t: quando(10, 28), channel: 'online', pay: 'paid', lines: [{ qty: 1, price: 50 }], discount: 0, shipping: 0, money: { total: 61, paid: [{ amount: 61, t: quando(11, 2) }], refunds: [] } },
  ],
  returns: [{ id: 'R-1', order: 'B', t: quando(11, 21, 3), step: 3, refund: 10, refundT: quando(11, 21, 4) }],
  expenses: [{ id: 'e', date: '2026-12-10', category: 'imballaggi', amount: 74.9, receipt: true }],
};

test('conto economico con i soldi del database: incassi e rimborsi veri, il reso non si conta due volte', () => {
  const c = contoEconomico(REALE, periodo('mese', quando(11, 21)));
  assert.deepEqual(c.vendite, { lordo: 58.8, ordini: 3, incassato: 101.5, ordiniIncassati: 3, daIncassare: 18.3, ordiniDaIncassare: 1 });
  assert.deepEqual(c.rimborsi, { totale: 10, numero: 1 });
  assert.equal(c.trattenute, 91.5);
  assert.equal(c.saldo, 16.6);
  const novembre = contoEconomico(REALE, periodo('mese', quando(10, 15)));
  assert.deepEqual(novembre.vendite, { lordo: 61, ordini: 1, incassato: 0, ordiniIncassati: 0, daIncassare: 0, ordiniDaIncassare: 0 },
    'l\'ordine di novembre si vende a novembre ma si incassa a dicembre');
  // Senza l'ordine N il dicembre della prova: incassato 40,50, trattenuti 30,50.
  const prova = contoEconomico({ ...REALE, orders: REALE.orders.filter(o => o.id !== 'N') }, periodo('mese', quando(11, 21)));
  assert.equal(prova.vendite.incassato, 40.5);
  assert.equal(prova.trattenute, 30.5);
  assert.equal(prova.saldo, -44.4);
});

test('serie mensile: entrate trattenute, uscite e saldo per ogni mese, dal più vecchio', () => {
  const serie = serieMensile(STATO, quando(11, 21), 2);
  assert.deepEqual(serie.map(m => [m.chiave, m.entrate, m.uscite, m.saldo]), [
    ['2026-11', 62, 10, 52],
    ['2026-12', 16.28, 999.99, -983.71],
  ]);
  assert.equal(serie[1].etichetta, 'dic');
  assert.equal(serieMensile({}, quando(11, 21), 12).length, 12);
});

test('spese dimostrative: sempre uguali, nel passato recente, con categorie e importi validi', () => {
  const ora = quando(9, 30);
  const uno = speseDemo(ora), due = speseDemo(ora);
  assert.deepEqual(uno, due);
  assert.ok(uno.length >= 20);
  const minimo = new Date(2026, 5, 1).getTime();
  const categorie = new Set(CATEGORIE_SPESA.map(c => c.id));
  for (const s of uno) {
    assert.match(s.id, /^exp-demo-\d+$/);
    assert.ok(giornoSpesa(s.date) <= ora && giornoSpesa(s.date) >= minimo, s.date);
    assert.ok(categorie.has(s.category), s.category);
    assert.ok(s.amount > 0 && Math.abs(Math.round(s.amount * 100) - s.amount * 100) < 1e-6, String(s.amount));
  }
  assert.ok(uno.some(s => !s.receipt), 'qualche spesa senza ricevuta, per il filtro');
});
