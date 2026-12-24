// Ticket 05 dei piani, IMP-03: profili dei fornitori nel pannello. Il secondo file dello stesso fornitore riusa
// associazione, campi, numeri e separatore; le colonne che il profilo non conosce restano da assegnare.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DA_ASSEGNARE, ultimeVersioni, colonneProfilo, applicaProfilo, profiloPerFile } from '../frontend/ishtar-lab/catalogo/profili.mjs';
import { parseCSV } from '../frontend/ishtar-lab/catalogo/csv.mjs';
import { prodottoDaRiga } from '../frontend/ishtar-lab/catalogo/importa.mjs';

const profilo = {
  id: 'pcsv_2', fornitore: 'Pelletteria Rossi', chiave: 'pelletteria-rossi', versione: 2, separatore: ';', aggiorna: true,
  colonne: [
    { intestazione: 'Codice', destinazione: 'sku', campo: null, convenzione: null },
    { intestazione: 'Descrizione articolo', destinazione: 'name', campo: null, convenzione: null },
    { intestazione: 'Reparto', destinazione: 'category', campo: null, convenzione: null },
    { intestazione: 'Prezzo €', destinazione: 'price', campo: null, convenzione: 'punto' },
    { intestazione: 'Vita (cm)', destinazione: 'custom', campo: 'vita_cm', convenzione: 'virgola' },
    { intestazione: 'Note interne', destinazione: 'skip', campo: null, convenzione: null },
  ],
};

test('ultima versione di ogni fornitore, in ordine di nome', () => {
  const elenco = ultimeVersioni([{ ...profilo, versione: 1, id: 'pcsv_1' }, profilo, { id: 'pcsv_3', fornitore: 'Atelier Bianchi', chiave: 'atelier-bianchi', versione: 1, colonne: [] }]);
  assert.deepEqual(elenco.map(p => p.id), ['pcsv_3', 'pcsv_2']);
});

test('secondo file dello stesso fornitore: stessa associazione, stesso campo, stessi numeri (anche con maiuscole e accenti diversi)', () => {
  const a = applicaProfilo(profilo, ['CODICE', 'Descrizione Articolo', 'reparto', 'prezzo €', 'Vita (cm)', 'Note interne']);
  assert.deepEqual(a.destinazioni, ['sku', 'name', 'category', 'price', 'custom', 'skip']);
  assert.deepEqual(a.campi, { 4: 'vita_cm' });
  assert.deepEqual(a.convenzioni, { 3: 'punto', 4: 'virgola' });
  assert.deepEqual(a.nuove, []);
  // I numeri seguono il profilo anche dove il file da solo sarebbe ambiguo: «1,250» col punto decimale è 1250.
  const campi = [{ id: 'vita_cm', label: 'Vita (cm)', type: 'number', category: '', options: [], required: false }];
  const mappatura = a.destinazioni, campiExtra = a.campi, convenzioni = a.convenzioni;
  const p = prodottoDaRiga(['RS-1', 'Borsa', 'Borse', '1,250', '70,5', 'x'], { mappatura, campi, categorie: [{ name: 'Borse' }], campiExtra, convenzioni, esistente: { id: 'p1', sku: 'RS-1', name: 'Borsa', category: 'Borse', price: 1, cost: 1, stock: 1, photos: [], custom: {} } });
  assert.equal(p.price, 1250);
  assert.equal(p.custom.vita_cm, 70.5);
});

test('colonna che il profilo non conosce: da assegnare, non un campo nuovo da solo', () => {
  const a = applicaProfilo(profilo, ['Codice', 'Descrizione articolo', 'Reparto', 'Prezzo €', 'Stagione']);
  assert.equal(a.destinazioni[4], DA_ASSEGNARE);
  assert.deepEqual(a.nuove, [4]);
  assert.throws(() => colonneProfilo({ intestazioni: ['Codice', 'Stagione'], destinazioni: ['sku', DA_ASSEGNARE] }), /da assegnare/, 'non si salva un profilo con colonne non assegnate');
});

test('profilo da salvare: campi solo per le colonne personalizzate, convenzione solo per quelle numeriche', () => {
  const colonne = colonneProfilo({ intestazioni: ['Codice', 'Prezzo', 'Taglia EU', 'Colore'], destinazioni: ['sku', 'price', 'custom', 'color'], campi: { 2: 'taglia_eu', 3: 'non_serve' }, convenzioni: { 1: 'virgola', 3: 'punto' } });
  assert.deepEqual(colonne, [
    { intestazione: 'Codice', destinazione: 'sku', campo: null, convenzione: null },
    { intestazione: 'Prezzo', destinazione: 'price', campo: null, convenzione: 'virgola' },
    { intestazione: 'Taglia EU', destinazione: 'custom', campo: 'taglia_eu', convenzione: null },
    { intestazione: 'Colore', destinazione: 'color', campo: null, convenzione: null },
  ]);
});

test('profilo proposto da solo: le sue colonne ci sono tutte (le altre restano da assegnare); il separatore imposto rilegge il file', () => {
  const testo = 'Codice|Descrizione articolo|Reparto\nRS-1|Borsa|Borse\n';
  // Senza profilo il file si legge con la virgola (nessun separatore noto): un'intestazione sola.
  assert.equal(parseCSV(testo).headers.length, 1);
  const conBarra = { ...profilo, separatore: '\t', colonne: profilo.colonne.slice(0, 3) };
  const perSeparatore = sep => { try { return parseCSV(testo.replaceAll('|', '\t').split('\n')[0], sep).headers; } catch { return null; } };
  assert.equal(profiloPerFile([conBarra], perSeparatore)?.id, 'pcsv_2');
  assert.deepEqual(parseCSV(testo.replaceAll('|', '\t'), '\t').headers, ['Codice', 'Descrizione articolo', 'Reparto']);
  assert.equal(profiloPerFile([conBarra, { ...conBarra, id: 'pcsv_9', chiave: 'altro' }], perSeparatore), null, 'due candidati: sceglie chi importa');
  assert.equal(profiloPerFile([profilo], () => ['Codice', 'Colonna mai vista']), null, 'colonne del profilo assenti: nessuna proposta');
  const tutte = profilo.colonne.map(c => c.intestazione);
  assert.equal(profiloPerFile([profilo], () => [...tutte, 'Stagione'])?.id, 'pcsv_2', 'una colonna in più: proposto, la colonna resta da assegnare');
  assert.equal(profiloPerFile([{ ...profilo, colonne: profilo.colonne.slice(0, 1) }], () => tutte), null, 'profilo che copre meno di metà del file: nessuna proposta');
  const piccolo = { ...profilo, id: 'pcsv_7', chiave: 'piccolo', colonne: profilo.colonne.slice(0, 4) };
  assert.equal(profiloPerFile([piccolo, profilo], () => tutte)?.id, 'pcsv_2', 'vince il profilo che conosce più colonne');
});
