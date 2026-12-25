// Ticket 06 dei piani: modifiche in blocco del catalogo (CAT-05). Piano con il prima e il dopo di ogni prodotto, saltati
// con il motivo, prezzi ai centesimi, attributi validi per tutti, conferma dei prezzi dimostrativi, corpi per il server,
// testi dello storico (anche con 1, in italiano e in inglese).
import test from 'node:test';
import assert from 'node:assert/strict';
import { piano, nuovoPrezzo, attributiPer, corpoRiga, descriviAzione, riepilogoBlocco, nuovaOperazione, mostraValore, valoreAttributo } from '../frontend/ishtar-lab/catalogo/blocco.mjs';
import { valoriRiga, testoAnnullamento } from '../frontend/ishtar-lab/catalogo/lotti.mjs';
import { nelFiltro } from '../frontend/ishtar-lab/moduli/prodotti.mjs';

const conLingua = async (l, fn) => { const prima = globalThis.__ilLingua; globalThis.__ilLingua = l; try { return await fn(); } finally { globalThis.__ilLingua = prima; } };

const confermata = { prezzo: { vero: true, da: 'a@b.c', quando: '2026-12-24T10:00:00Z' }, costo: { vero: true } };
const daConfermare = { prezzo: { vero: false, da: null, quando: null }, costo: { vero: false } };
const p = (id, extra = {}) => ({ id, sku: `SKU-${id}`, name: `Prodotto ${id}`, category: 'Borse', gender: 'Donna', material: 'Pelle', price: 100, cost: 40, status: 'draft', demo: false, custom: {}, verifica: null, ...extra });
const campi = [
  { id: 'vita', label: 'Vita', type: 'number', category: 'Pantaloni', required: false, min: 40, max: 140, unit: 'cm' },
  { id: 'stagione', label: 'Stagione', type: 'select', options: ['Estate', 'Inverno'], category: '', required: false },
  { id: 'marchio', label: 'Marchio', type: 'text', category: '', required: true },
];

test('prezzo: valore o percentuale, sempre ai centesimi', () => {
  assert.equal(nuovoPrezzo(19.99, { modo: 'aumenta', valore: 10 }), 21.99);
  assert.equal(nuovoPrezzo(33.33, { modo: 'diminuisci', valore: 15 }), 28.33);
  assert.equal(nuovoPrezzo(50, { modo: 'imposta', valore: 24.999 }), 25);
  assert.ok(Number.isNaN(nuovoPrezzo(50, { modo: 'imposta', valore: -1 })));
  assert.ok(Number.isNaN(nuovoPrezzo(50, { modo: 'boh', valore: 1 })));
});

test('stato: chi cambia, chi è già così, il dimostrativo non confermato saltato con il motivo', () => {
  const r = piano([p('1', { status: 'active' }), p('2'), p('3', { demo: true, verifica: daConfermare }), p('4', { demo: true, verifica: confermata })], { tipo: 'stato', valore: 'active' });
  assert.deepEqual([r.cambiano, r.saltati, r.invariati], [2, 1, 1]);
  assert.deepEqual(r.righe.map(x => [x.p.id, x.esito]), [['2', 'cambia'], ['4', 'cambia'], ['3', 'saltato'], ['1', 'invariato']]);
  assert.match(r.righe[2].motivo, /prezzo dimostrativo da confermare/);
  assert.deepEqual(corpoRiga(r.righe[0], { id: 'lcsv_1', riga: 2 }), { modifica: { id: '2', sku: 'SKU-2', campi: { status: { prima: ['draft'], dopo: 'active' } }, movimenti: [] }, lotto: { id: 'lcsv_1', riga: 2 } });
  // In bozza un dimostrativo non confermato ci va senza problemi.
  assert.equal(piano([p('3', { demo: true, verifica: daConfermare, status: 'active' })], { tipo: 'stato', valore: 'draft' }).cambiano, 1);
});

test('prezzo: tutti con prima → dopo; zero rifiutato; la conferma di un dimostrativo decade e lo si dice', () => {
  const r = piano([p('1', { price: 19.99 }), p('2', { demo: true, verifica: confermata, price: 50 }), p('3', { price: 0.01 })], { tipo: 'prezzo', modo: 'diminuisci', valore: 100 });
  assert.equal(r.saltati, 3);
  const s = piano([p('1', { price: 19.99 }), p('2', { demo: true, verifica: confermata, price: 50 }), p('3', { price: 20 })], { tipo: 'prezzo', modo: 'imposta', valore: 20 });
  assert.deepEqual(s.righe.map(x => [x.p.id, x.esito, x.prima, x.dopo]), [['1', 'cambia', 19.99, 20], ['2', 'cambia', 50, 20], ['3', 'invariato', 20, 20]]);
  assert.match(s.righe[1].avviso, /la conferma del prezzo decade/);
  assert.equal(s.righe[0].avviso, undefined);
  assert.equal(s.avvisi, 1);
});

test('attributi: destinazione, materiale e i campi personalizzati validi per tutti i prodotti scelti', () => {
  const borse = [p('1'), p('2')];
  assert.deepEqual(attributiPer(borse, campi).map(a => a.id), ['gender', 'material', 'custom.stagione', 'custom.marchio']);
  const pantaloni = [p('1', { category: 'Pantaloni' }), p('2', { category: 'Pantaloni' })];
  assert.ok(attributiPer(pantaloni, campi).some(a => a.id === 'custom.vita'));
  assert.ok(!attributiPer([...pantaloni, p('3')], campi).some(a => a.id === 'custom.vita'), 'campo di un\'altra categoria: non vale per tutti');

  const m = piano([p('1', { material: 'Pelle' }), p('2', { material: 'Lana ' })], { tipo: 'attributo', campo: 'material', valore: ' Lana' });
  assert.deepEqual(m.righe.map(x => [x.p.id, x.esito, x.dopo]), [['1', 'cambia', 'Lana'], ['2', 'invariato', 'Lana']]);
  const v = piano(pantaloni.map((x, i) => ({ ...x, custom: i ? { vita: 80 } : {} })), { tipo: 'attributo', campo: 'custom.vita', valore: '80' }, { campi });
  assert.deepEqual(v.righe.map(x => [x.p.id, x.esito, x.prima, x.dopo]), [['1', 'cambia', null, 80], ['2', 'invariato', 80, 80]]);
  assert.deepEqual(corpoRiga(v.righe[0], { id: 'lcsv_1', riga: 2 }).modifica.campi, { 'custom.vita': { prima: [null], dopo: 80 } });
  const fuori = piano(pantaloni, { tipo: 'attributo', campo: 'custom.vita', valore: '200' }, { campi });
  assert.equal(fuori.saltati, 2);
  assert.match(fuori.righe[0].motivo, /Vita: al massimo 140 cm/);
  const scelta = piano(borse, { tipo: 'attributo', campo: 'custom.stagione', valore: 'Primavera' }, { campi });
  assert.match(scelta.righe[0].motivo, /valore non valido/);
  assert.match(piano(borse, { tipo: 'attributo', campo: 'custom.marchio', valore: '' }, { campi }).righe[0].motivo, /obbligatorio/);
  assert.equal(piano(borse, { tipo: 'attributo', campo: 'gender', valore: 'Altro' }).saltati, 2);
  assert.equal(valoreAttributo({ tipo: 'number' }, '12,5'), 12.5);
  assert.equal(valoreAttributo({ tipo: 'boolean' }, 'No'), false);
});

test('conferma dei prezzi dimostrativi: solo quelli da confermare, con il costo solo se da confermare', () => {
  const soloPrezzo = { prezzo: { vero: false }, costo: { vero: true } };
  const r = piano([p('1', { demo: true, verifica: daConfermare, price: 120, cost: 45 }), p('2', { demo: true, verifica: soloPrezzo }), p('3'), p('4', { demo: true, verifica: confermata }), p('5', { demo: true, verifica: daConfermare, price: 0 })], { tipo: 'conferma' });
  assert.deepEqual(r.righe.map(x => [x.p.id, x.esito]), [['1', 'cambia'], ['2', 'cambia'], ['3', 'saltato'], ['5', 'saltato'], ['4', 'invariato']]);
  assert.deepEqual(corpoRiga(r.righe[0], { id: 'lcsv_1', riga: 2 }), { conferma: { id: '1', sku: 'SKU-1', prezzo: 120, costo: 45 }, lotto: { id: 'lcsv_1', riga: 2 } });
  assert.deepEqual(r.righe[1].conferma, { id: '2', sku: 'SKU-2', prezzo: 100 });
  assert.match(r.righe[0].dopo, /prezzo 120,00\s€ e costo 45,00\s€/);
});

test('filtro «prezzi da confermare» nel catalogo', () => {
  assert.equal(nelFiltro(p('1', { demo: true, verifica: daConfermare }), 'da-confermare'), true);
  assert.equal(nelFiltro(p('1', { demo: true, verifica: confermata }), 'da-confermare'), false);
  assert.equal(nelFiltro(p('1'), 'da-confermare'), false);
  assert.equal(nelFiltro(p('1', { status: 'archived', demo: true, verifica: daConfermare }), 'da-confermare'), true);
});

test('storico: descrizione dell\'azione e riepilogo, con 1 e in inglese', async () => {
  assert.equal(descriviAzione({ tipo: 'stato', valore: 'archived' }), 'Stato → Archiviato');
  assert.equal(descriviAzione({ tipo: 'prezzo', modo: 'aumenta', valore: 7.5 }), 'Prezzo +7,5%');
  assert.equal(descriviAzione({ tipo: 'attributo', campo: 'custom.stagione', valore: 'Estate' }, campi), 'Stagione → Estate');
  assert.equal(descriviAzione({ tipo: 'conferma' }), 'Conferma dei prezzi dimostrativi');
  assert.equal(riepilogoBlocco({ conteggi: { aggiornato: 1, saltato: 1, errore: 1 }, mappatura: { azione: { tipo: 'prezzo' } } }), '1 modificato, 1 lasciato com’era, 1 errore');
  assert.equal(riepilogoBlocco({ conteggi: { aggiornato: 3, invariato: 2 }, mappatura: { azione: { tipo: 'conferma' } } }), '3 confermati, 2 lasciati com’erano, 0 errori');
  await conLingua('en', () => {
    assert.equal(descriviAzione({ tipo: 'stato', valore: 'active' }), 'Status → Live');
    assert.equal(descriviAzione({ tipo: 'prezzo', modo: 'diminuisci', valore: 10 }), 'Price −10%');
    assert.equal(descriviAzione({ tipo: 'attributo', campo: 'gender', valore: 'Uomo' }), 'Gender → Men');
    assert.equal(riepilogoBlocco({ conteggi: { aggiornato: 1, saltato: 1, conflitto: 1 }, mappatura: { azione: { tipo: 'conferma' } } }), '1 confirmed, 1 left as it was, 1 error');
    assert.equal(riepilogoBlocco({ conteggi: { aggiornato: 2 }, mappatura: { azione: { tipo: 'stato' } } }), '2 changed, 0 left as they were, 0 errors');
    assert.equal(mostraValore('status', 'draft'), 'Draft');
  });
});

test('resoconto: le conferme in blocco e il loro ritiro si leggono', () => {
  const r = { esito: 'aggiornato', valori: { conferma: { prima: {}, dopo: { prezzo: { valore: 120, da: 'user_1', quando: 'x' }, costo: { valore: 45, da: 'user_1', quando: 'x' } }, stato: 'draft' } } };
  assert.match(valoriRiga(r, k => k), /prezzo confermato: 120/);
  assert.match(valoriRiga(r, k => k), /costo confermato: 45/);
  assert.match(testoAnnullamento({ esito: 'lasciata', motivo: 'pubblicato' }), /pubblicato dopo la conferma/);
  assert.match(testoAnnullamento({ esito: 'lasciata', motivo: 'confermato' }), /confermato di nuovo/);
  assert.match(testoAnnullamento({ esito: 'in parte', ripristinati: [], lasciati: [{ campo: 'status', motivo: 'da-verificare' }] }), /prezzo dimostrativo da confermare/);
});

test('operazione: 64 cifre esadecimali, ogni volta diversa', () => {
  const a = nuovaOperazione(), b = nuovaOperazione();
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.notEqual(a, b);
});

// Selezione condivisa fra barra, spunte e finestra (moduli/selezione.mjs).
test('selezione: insieme nuovo a ogni cambio, solo prodotti presenti, svuotata a lavoro finito', async () => {
  const { selezionati, cambiaSelezione, svuotaSelezione, ascoltaSelezione, presenti } = await import('../frontend/ishtar-lab/moduli/selezione.mjs');
  let avvisi = 0;
  const smetti = ascoltaSelezione(() => avvisi++);
  const prima = selezionati();
  cambiaSelezione(s => { s.add('b'); s.add('a'); s.add('x'); });
  assert.notEqual(selezionati(), prima);
  assert.deepEqual([...presenti([{ id: 'a' }, { id: 'b' }, { id: 'c' }])], ['a', 'b']);
  svuotaSelezione();
  assert.equal(selezionati().size, 0);
  smetti();
  cambiaSelezione(s => s.add('a'));
  assert.equal(avvisi, 2);
  svuotaSelezione();
});
