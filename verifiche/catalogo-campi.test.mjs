// Ticket 04 dei piani: controlli dei campi personalizzati nel pannello (stesse regole e frasi del server) e modelli per
// categoria aggiunti senza doppioni e senza toccare i campi già salvati.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { leggiComposizione, dataValida, controllaValore, conUnitaNellEtichetta, campiDaModello } from '../frontend/ishtar-lab/catalogo/campi.mjs';

test('composizione: percentuali, decimali con la virgola, doppioni e somma', () => {
  assert.deepEqual(leggiComposizione('80% Lana, 20% Cashmere').parti, [{ percentuale: 80, materiale: 'Lana' }, { percentuale: 20, materiale: 'Cashmere' }]);
  assert.equal(leggiComposizione('50,5% Lana, 49,5% Seta').parti.length, 2);
  assert.equal(leggiComposizione('80% Lana,20% Cashmere').parti.length, 2);
  assert.equal(leggiComposizione('33,33% Lana; 33,33% Seta; 33,34% Cotone').parti.length, 3);
  assert.equal(leggiComposizione('80% Lana, 10% Seta').errore, 'le percentuali fanno 90%, non 100%');
  assert.equal(leggiComposizione('50% Lana, 50% lana').errore, 'lana è ripetuto');
  assert.equal(leggiComposizione('Lana').errore, '«Lana» non è nella forma «80% Lana»');
  assert.equal(leggiComposizione(' , ').errore, 'indicare almeno un materiale');
  assert.equal(leggiComposizione('0% Lana, 100% Seta').errore, 'percentuale non valida per Lana');
});

test('valori per tipo: numeri con limiti e unità, date vere, colori, scelte', () => {
  const misura = { label: 'Spalle (cm)', type: 'number', unit: 'cm', min: 20, max: 80 };
  assert.equal(controllaValore(misura, 40), null);
  assert.equal(controllaValore(misura, 10), 'Spalle (cm): almeno 20 cm');
  assert.equal(controllaValore(misura, 80.5), 'Spalle (cm): al massimo 80 cm');
  assert.equal(controllaValore(misura, '40'), 'Spalle (cm): indicare un numero');
  assert.equal(controllaValore({ label: 'Arrivo', type: 'date' }, '2026-04-31'), 'Arrivo: data non valida (AAAA-MM-GG)');
  assert.equal(controllaValore({ label: 'Arrivo', type: 'date' }, '2026-02-28'), null);
  assert.equal(dataValida('2024-02-29'), true);
  assert.equal(dataValida('2026-02-29'), false);
  assert.equal(controllaValore({ label: 'Tinta', type: 'color' }, 'rosso'), 'Tinta: colore non valido (#rrggbb)');
  assert.equal(controllaValore({ label: 'Tinta', type: 'color' }, '#A1b2C3'), null);
  assert.equal(controllaValore({ label: 'Cura', type: 'select', options: ['Non lavare'] }, 'Lavatrice'), 'Cura: valore non valido');
  assert.equal(controllaValore({ label: 'Composizione (%)', type: 'composition' }, '70% Lana, 20% Seta'), 'Composizione (%): le percentuali fanno 90%, non 100%');
  assert.equal(controllaValore({ label: 'Note', type: 'text' }, 3), 'Note: indicare un testo');
  assert.equal(conUnitaNellEtichetta({ label: 'Lunghezza (cm)', unit: 'cm' }), 'Lunghezza (cm)');
  assert.equal(conUnitaNellEtichetta({ label: 'Peso', unit: 'g' }), 'Peso (g)');
  assert.equal(conUnitaNellEtichetta({ label: 'Peso' }), 'Peso');
});

test('modello per categoria: niente id usati né etichette doppie, alias non salvati, campi esistenti intatti', () => {
  const esistenti = [
    { id: 'lunghezza_cm', label: 'Lunghezza (cm)', type: 'number', category: 'Pellicce', options: [], required: false },
    { id: 'csv_brand_16', label: 'Brand', type: 'text', category: '', options: [], required: false },
    { id: 'csv_codice_a_barre_9', label: 'Codice a Barre', type: 'text', category: '', options: [], required: false },
    { id: 'altezza', label: 'Altezza (cm)', type: 'number', category: 'Borse', options: [], required: false },
  ];
  const copia = structuredClone(esistenti);
  const modello = { categoria: 'Pellicce', campi: [
    { id: 'marchio', label: 'Marchio', type: 'text', category: '', required: false, options: [], alias: ['Brand', 'Marca'] },
    { id: 'codice_a_barre', label: 'Codice a barre (EAN)', type: 'text', category: '', required: false, options: [], alias: ['Codice a barre', 'EAN'] },
    { id: 'stagione', label: 'Stagione', type: 'select', category: '', required: false, options: ['Autunno/Inverno'], alias: [] },
    { id: 'lunghezza_cm', label: 'Lunghezza (cm)', type: 'number', category: 'Pellicce', required: false, options: [], unit: 'cm', min: 20, max: 200 },
    { id: 'spalle_pellicce_cm', label: 'Spalle (cm)', type: 'number', category: 'Pellicce', required: false, options: [], unit: 'cm', min: 20, max: 80 },
    { id: 'altezza_doppia', label: 'Altezza (cm)', type: 'number', category: 'Pellicce', required: false, options: [] },
  ] };
  const nuovi = campiDaModello(modello, esistenti);
  assert.deepEqual(nuovi.map(f => f.id), ['stagione', 'spalle_pellicce_cm', 'altezza_doppia'], 'l’«Altezza» delle borse non vale per le pellicce');
  assert.equal(nuovi.some(f => 'alias' in f), false);
  assert.deepEqual(nuovi[1], { id: 'spalle_pellicce_cm', label: 'Spalle (cm)', type: 'number', category: 'Pellicce', required: false, options: [], unit: 'cm', min: 20, max: 80 });
  assert.deepEqual(esistenti, copia);
  assert.deepEqual(campiDaModello(modello, [...esistenti, ...nuovi]), [], 'il secondo clic non aggiunge niente');
  nuovi[0].options.push('x');
  assert.deepEqual(modello.campi[2].options, ['Autunno/Inverno'], 'le scelte sono una copia');
});

const MODELLI = new URL('../backend/piattaforma/packages/api/src/api/admin/ishtar/catalogo/modelli.ts', import.meta.url);
test('i modelli del server rispettano le regole dei campi', { skip: existsSync(MODELLI) ? false : 'sorgenti del backend assenti' }, () => {
  // Gli id e i tipi del server (modelli.ts) devono passare lo schema dei campi (schema.ts): id brevi, minimo ≤ massimo.
  const testo = readFileSync(MODELLI, 'utf8');
  const ids = [...testo.matchAll(/(?:testo|scelta|misura)\("([^"]+)"/g), ...testo.matchAll(/id: "([^"]+)"/g)].map(m => m[1]);
  assert.ok(ids.length > 30);
  for (const id of ids) assert.match(id, /^[a-z][a-z0-9_]{0,60}$/, id);
  for (const m of testo.matchAll(/misura\("[^"]+", "[^"]+", "[^"]+", (\d+), (\d+)\)/g)) assert.ok(Number(m[1]) <= Number(m[2]), m[0]);
});

test('importazione CSV: stessi controlli per i valori nuovi o cambiati, quelli già salvati restano', async () => {
  const { prodottoDaRiga } = await import('../frontend/ishtar-lab/catalogo/importa.mjs');
  const campi = [
    { id: 'composizione_percentuale', label: 'Composizione (%)', type: 'composition', category: '', options: [], required: false },
    { id: 'spalle_pellicce_cm', label: 'Spalle (cm)', type: 'number', category: 'Pellicce', options: [], required: false, unit: 'cm', min: 20, max: 80 },
  ];
  const mappatura = ['sku', 'name', 'category', 'custom', 'custom'], campiExtra = { 3: 'composizione_percentuale', 4: 'spalle_pellicce_cm' };
  const leggi = (riga, esistente = null) => prodottoDaRiga(riga, { mappatura, campi, categorie: [{ name: 'Pellicce' }], campiExtra, esistente });
  const p = leggi(['PEL-1', 'Pelliccia', 'Pellicce', '80% Lana, 20% Seta', '45']);
  assert.equal(p.custom.composizione_percentuale, '80% Lana, 20% Seta');
  assert.equal(p.custom.spalle_pellicce_cm, 45);
  assert.throws(() => leggi(['PEL-1', 'Pelliccia', 'Pellicce', '80% Lana', '45']), /Composizione \(%\): le percentuali fanno 80%, non 100%/);
  assert.throws(() => leggi(['PEL-1', 'Pelliccia', 'Pellicce', '', '90']), /Spalle \(cm\): al massimo 80 cm/);
  const vecchio = { id: 'p1', sku: 'PEL-1', name: 'Pelliccia', category: 'Pellicce', price: 0, cost: 0, stock: 0, photos: [], custom: { composizione_percentuale: 'lana' }, demo: true };
  assert.equal(leggi(['PEL-1', 'Pelliccia', 'Pellicce', 'lana', ''], vecchio).custom.composizione_percentuale, 'lana', 'un valore già salvato non si ricontrolla');
});
