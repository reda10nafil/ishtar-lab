// Ticket 24 (difetti generali): importi con la virgola, distinta da stampare, rimborsi sotto il totale, variazione che non
// cambia, collezioni dimostrative, e i bundle serviti con ogni modifica una volta e i testi vecchi spariti.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MODIFICHE_T24 } from '../tools/bundle-t24.mjs';
import { MODIFICHE_S01B } from '../tools/bundle-s01b.mjs';
import { MODIFICHE_P10A } from '../tools/bundle-p10a.mjs';
import { superata } from './aiuto-bundle.mjs';
import { traduciDaInglese as traduci } from '../frontend/ishtar-lab/lingua/lingua.mjs';
import { leggiImporto, scriviImporto } from '../frontend/ishtar-lab/moduli/importi.mjs';
import { htmlDistinta } from '../frontend/ishtar-lab/moduli/distinta.mjs';
import { rimborsiOrdine } from '../frontend/ishtar-lab/moduli/ordini-elenco.mjs';
import { ordineDaServer } from '../frontend/ishtar-lab/moduli/ordini.mjs';
import { normalizeIshtarIdentity } from '../frontend/ishtar-lab/identita.mjs';

const leggi = f => readFileSync(new URL('../frontend/ishtar-lab/' + f, import.meta.url), 'utf8');
const inLingua = (l, f) => { const prima = globalThis.__ilLingua; globalThis.__ilLingua = l; try { return f(); } finally { globalThis.__ilLingua = prima; } };

test('importi scritti a mano: virgola, punto, migliaia; il resto non vale', () => {
  const casi = { '29,90': 29.9, '29.9': 29.9, '34': 34, ' € 1.234,50 ': 1234.5, '1,234.50': 1234.5, '1.234': 1234, '1,234,567': 1234567, '0': 0, '5,': 5 };
  for (const [scritto, atteso] of Object.entries(casi)) assert.equal(leggiImporto(scritto), atteso, scritto);
  for (const sbagliato of ['', 'abc', '-3', '12.5.3', '1,2,3', '29,9x', '1.23,4,5', null, undefined]) assert.equal(leggiImporto(sbagliato), null, String(sbagliato));
});

test('importi nel campo: nella lingua del pannello, e riletti uguali', () => {
  assert.deepEqual([29.9, 34, 1234.5, 0].map(n => inLingua('it', () => scriviImporto(n))), ['29,90', '34', '1234,50', '0']);
  assert.deepEqual([29.9, 34, 1234.5, 0].map(n => inLingua('en', () => scriviImporto(n))), ['29.90', '34', '1234.50', '0']);
  for (const l of ['it', 'en']) for (const n of [0.05, 4.95, 89.9, 1234.56]) assert.equal(leggiImporto(inLingua(l, () => scriviImporto(n))), n);
});

const ORDINE = { id: 'o1', n: 12, t: Date.parse('2026-12-01T10:00:00Z'), channel: 'online', metodo: 'Consegna standard', note: 'Suonare <due> volte',
  lines: [{ pid: 'p1', qty: 2, price: 30 }, { pid: null, qty: 1, price: 5, titolo: 'Fuori catalogo' }], address: ['Via Prova 1', '20100 Milano (MI)', 'IT'], shipTo: 'Giulia Prova' };

test('distinta: pezzi e destinatario, senza prezzi, testi sicuri', () => {
  const html = htmlDistinta(ORDINE, { prodotto: id => (id === 'p1' ? { name: 'Borsa', sku: 'SKU-1', size: '—' } : null), negozio: { store: 'Negozio Prova' } });
  for (const x of ['#12', 'Negozio Prova', 'Giulia Prova', 'Via Prova 1<br>20100 Milano (MI)<br>IT', 'Borsa', '<small>SKU-1</small>', '× 2', 'Fuori catalogo', '3 pezzi', 'Suonare &lt;due&gt; volte', 'Consegna standard']) assert.ok(html.includes(x), x);
  assert.equal(/€|30/.test(html), false, 'nessun prezzo');
  const banco = htmlDistinta({ ...ORDINE, channel: 'shop', shipTo: undefined, address: undefined }, {});
  assert.ok(banco.includes('Cliente al banco') && !banco.includes('Consegna standard'));
  assert.ok(htmlDistinta({ ...ORDINE, shipTo: undefined, address: undefined }, {}).includes('Cliente non indicato'));
});

test('ordine dal server: indirizzo per la distinta, niente se manca', () => {
  const base = { id: 'o1', numero: 1, creato_il: '2026-12-01T10:00:00Z', canale: 'online', righe: [], cronologia: [], consegna: [] };
  const o = ordineDaServer({ ...base, indirizzo: { nome: 'Giulia Prova', azienda: null, indirizzo: 'Via Prova 1', indirizzo_2: '', citta: 'Milano', cap: '20100', provincia: 'MI', paese: 'it', telefono: null } }, () => null);
  assert.deepEqual([o.shipTo, o.address], ['Giulia Prova', ['Via Prova 1', '20100 Milano (MI)', 'IT']]);
  assert.equal('address' in ordineDaServer({ ...base, indirizzo: null }, () => null), false);
});

test('rimborsi della scheda ordine: ogni reso, quelli senza reso, quanto resta', () => {
  const resi = [{ id: 'R-1', order: 'o1', step: 3, refund: 12 }, { id: 'R-2', order: 'o1', step: 2, refund: 4 }, { id: 'R-3', order: 'o2', step: 3, refund: 9 }];
  assert.deepEqual(rimborsiOrdine({ id: 'o1', pay: 'refunded' }, resi, 16.5), { voci: [{ id: 'R-1', importo: 12 }], resta: 4.5 });
  assert.deepEqual(rimborsiOrdine({ id: 'o1', money: { refunds: [{ amount: 12 }, { amount: 2.5 }] } }, resi, 16.5), { voci: [{ id: 'R-1', importo: 12 }, { id: null, importo: 2.5 }], resta: 2 });
  assert.deepEqual(rimborsiOrdine({ id: 'o3', pay: 'paid' }, resi, 16.5), { voci: [], resta: 16.5 });
  assert.deepEqual(rimborsiOrdine({ id: 'o3', pay: 'refunded' }, resi, 16.5), { voci: [{ id: null, importo: 16.5 }], resta: 0 });
});

test('collezioni dimostrative: descrizioni di candele tolte, quelle del negozio intatte', () => {
  const stato = { collections: [{ name: 'Selezione Ishtar', desc: 'Salt, fennel and driftwood — the scents that started it' }, { name: 'Selezione Ishtar', desc: 'Trimmers, snuffers and matches' }, { name: 'Estate', desc: 'Lino' }] };
  assert.equal(normalizeIshtarIdentity(stato).changed, true);
  assert.deepEqual(stato.collections.map(c => c.name), ['Selezione Ishtar', 'Cura dei capi', 'Estate']);
  assert.equal(stato.collections[2].desc, 'Lino');
  assert.deepEqual(stato.collections.slice(0, 2).map(c => c.desc), ['I capi da cui partire', 'Per tenere in ordine pelle e tessuti']);
  assert.equal(normalizeIshtarIdentity(stato).changed, false);
});

test('ordini dimostrativi: corrieri inglesi tolti dal metodo e dalla cronologia, i metodi veri intatti', () => {
  const stato = { orders: [{ method: 'Royal Mail Tracked 48 · free', events: [{ what: 'Shipped · DPD next day' }, { what: 'Packed by Reda' }] }, { method: 'Parcelforce 48 · pallet' }, { method: 'Corriere del negozio', events: [] }, {}] };
  normalizeIshtarIdentity(stato);
  assert.deepEqual(stato.orders.map(o => o.method), ['Standard delivery · free', 'Pallet delivery', 'Corriere del negozio', undefined]);
  assert.deepEqual(stato.orders[0].events.map(e => e.what), ['Shipped · Express delivery', 'Packed by Reda']);
  assert.deepEqual(['Standard delivery · free', 'Shipped · Express delivery', 'Pallet delivery'].map(x => traduci(x)), ['Consegna standard · gratis', 'Spedito · Consegna rapida', 'Consegna su bancale']);
  assert.equal(normalizeIshtarIdentity(stato).changed, false);
});

test('bundle serviti: modifiche del ticket 24 presenti una volta, testi non veri spariti', () => {
  for (const [f, coppie] of Object.entries(MODIFICHE_T24)) {
    const testo = leggi('assets/' + f);
    for (const [, a] of coppie) if (!superata(f, a, MODIFICHE_S01B, MODIFICHE_P10A)) assert.equal(testo.split(a).length - 1, 1, `${f}: «${a.slice(0, 60)}»`);
    assert.equal(/Ishtar Hub|Royal Mail|DPD next|saltmarsh|tracking emailed|emailed to them|within 2 hours|Kensington|workshop printer|home turf|\*17/.test(testo), false, f);
  }
  assert.equal(leggi('index.html').includes('â€'), false);
});

test('testi nuovi dei bundle: ognuno ha il suo italiano', () => {
  const testi = ['That password isn’t right.', 'No customer given', 'This order is no longer in the list.', 'Left after refunds', 'Refunded', 'Standard delivery', 'Standard delivery · ', 'Express delivery', 'Express delivery · ',
    '#12 shipped', 'This customer is no longer in the list.', 'This product is no longer in the catalogue.', 'Negozio Prova — what visitors see.', 'Negozio Prova · sales made in person.', 'Negozio Prova · how the store runs.',
    '1 independent shop stocks Negozio Prova. Drag a deal to move it on.', '8 independent shops stock Negozio Prova. Drag a deal to move it on.', 'The online shop has no public address yet.', 'Saved as you go',
    'By town · sample numbers', 'Visits to the online shop aren’t measured yet.', 'Independent shops carrying Negozio Prova', ' order', ' orders', 'Shoppers by town', 'Value at trade (€)', 'No email goes out from here: pass the code on to the customer.',
    'T-1043 saved in your tickets', 'It stays in your tickets below, open until it’s sorted', 'The usual way an order is sent', 'For customers who need it sooner', 'Free · the customer picks it up at the counter', 'Standard delivery set to €4.50'];
  for (const x of testi) assert.notEqual(traduci(x), x, x);
});
