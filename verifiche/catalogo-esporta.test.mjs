// Ticket 05 dei piani, IMP-09: esportazione del catalogo. Il CSV esportato, riletto come fa l'importazione (stesse
// intestazioni riconosciute, stessa convenzione dei numeri per colonna, stessa conversione delle righe), non cambia
// nulla; cambiando una sola cella cambia solo quel campo. In italiano e in inglese.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV } from '../frontend/ishtar-lab/catalogo/csv.mjs';
import { campoDaIntestazione, campiCambiati, convenzioneColonna, destinazione, prodottoDaRiga } from '../frontend/ishtar-lab/catalogo/importa.mjs';
import { catalogoCsv, colonneCatalogo, nomeFileCatalogo, numeroCsv } from '../frontend/ishtar-lab/catalogo/esporta.mjs';

const categorie = [{ name: 'Borse' }, { name: 'Gonne' }];
const fields = [
  { id: 'colore_extra', label: 'Colore', type: 'text', category: '' }, // l'etichetta è un nome riservato: esce con l'id
  { id: 'peso_kg', label: 'Peso (kg)', type: 'number', category: '' },
  { id: 'lunghezza', label: 'Lunghezza', type: 'number', category: 'Gonne' },
  { id: 'chiusura', label: 'Chiusura', type: 'select', options: ['Zip', 'Bottone'], category: '' },
  { id: 'fodera', label: 'Fodera', type: 'boolean', category: '' },
  { id: 'arrivo', label: 'Arrivo', type: 'date', category: '' },
  { id: 'tinta', label: 'Tinta', type: 'color', category: '' },
  { id: 'comp_pct', label: 'Composizione', type: 'composition', category: '' }, // «Composizione» è il materiale: esce con l'id
  { id: 'note_a', label: 'Note', type: 'text', category: '' },
  { id: 'note_b', label: 'Note', type: 'text', category: '' }, // stessa etichetta: esce con l'id
  { id: 'prezzo', label: 'Prezzo', type: 'text', category: '' }, // né etichetta né id riconoscibili: resta fuori
];
const righe = [
  { id: 'p1', sku: 'AB-1', name: '=SOMMA(A1)', description: 'Pelle; cuciture "a mano", fodera\nseconda riga', category: 'Borse', gender: 'Donna', size: 'Unica',
    color: 'Nero', material: 'Pelle', price: 1200, cost: 12.345, stock: 0, photos: ['https://archivio/a.jpg', 'https://archivio/b.jpg'], demo: false, status: 'active',
    custom: { colore_extra: 'Blu notte', peso_kg: 1.234, chiusura: 'Zip', fodera: true, arrivo: '2026-03-01', tinta: '#112233', comp_pct: '80% Lana, 20% Cashmere', note_a: '-fragile', note_b: '+nuovo', lunghezza: 99 } },
  { id: 'p2', sku: 'GN-10', name: 'Gonna a ruota', description: '', category: 'Gonne', gender: 'Unisex', size: 'M', color: '', material: '', price: 89.9, cost: 30,
    stock: 15, photos: [], demo: true, status: 'draft', custom: { peso_kg: 1200, lunghezza: 70.5, fodera: false, note_a: '@casa' } },
];
const byId = new Map(righe.map(p => [p.id, p]));

function rileggi(testo, prodotti) {
  const csv = parseCSV(testo);
  const mappatura = csv.headers.map(destinazione);
  const campiExtra = {};
  csv.headers.forEach((h, j) => { if (mappatura[j] === 'custom') campiExtra[j] = campoDaIntestazione(h, fields)?.id; });
  const convenzioni = {};
  mappatura.forEach((k, j) => {
    const numerica = ['price', 'cost', 'stock'].includes(k) || (k === 'custom' && fields.find(f => f.id === campiExtra[j])?.type === 'number');
    if (numerica) convenzioni[j] = convenzioneColonna(csv.rows.map(r => r[j]));
  });
  const esistenti = new Map(prodotti.map(p => [p.sku, p]));
  return { csv, mappatura, campiExtra, prodotti: csv.rows.map(r => { const note = []; const esistente = esistenti.get(String(r[mappatura.indexOf('sku')]).trim()); return { esistente, p: prodottoDaRiga(r, { mappatura, campi: fields, categorie, campiExtra, esistente, convenzioni, note }), note }; }) };
}

for (const l of ['it', 'en']) {
  test(`andata e ritorno senza modifiche (${l}): nessun campo cambiato, nessuna nota`, () => {
    globalThis.__ilLingua = l;
    const { testo, esclusi, righe: n } = catalogoCsv({ righe, fields, margini: true });
    assert.ok(testo.startsWith('\uFEFF'));
    assert.equal(n, 2);
    assert.deepEqual(esclusi, ['Prezzo']);
    const letto = rileggi(testo, righe);
    assert.equal(letto.csv.delimiter, l === 'en' ? ',' : ';');
    assert.ok(!letto.mappatura.includes('custom') || Object.values(letto.campiExtra).every(Boolean), 'ogni colonna personalizzata è un campo esistente');
    assert.equal(Object.keys(letto.campiExtra).length, 10, 'tutti i campi tranne quello escluso');
    for (const { esistente, p, note } of letto.prodotti) {
      assert.deepEqual(campiCambiati(esistente, p), [], `${esistente.sku}: ${JSON.stringify(campiCambiati(esistente, p))}`);
      assert.deepEqual(note, []);
    }
    // Completezza: riletto senza la scheda di partenza (come un prodotto nuovo), ogni valore pieno torna uguale.
    // Senza questo controllo un valore perso nell'esportazione passerebbe, perché la rilettura tiene quello salvato.
    const ord = o => Object.fromEntries(Object.entries(o || {}).sort(([a], [b]) => a.localeCompare(b)));
    const daSolo = rileggi(testo, []);
    for (const [i, { p, note }] of daSolo.prodotti.entries()) {
      const src = righe[i], esportati = new Set(Object.values(daSolo.campiExtra));
      const custom = ord(Object.fromEntries(Object.entries(src.custom).filter(([k]) => esportati.has(k) && [ '', src.category ].includes(fields.find(f => f.id === k).category))));
      assert.deepEqual(campiCambiati({ ...src, custom }, { ...p, custom: ord(p.custom) }).filter(k => k !== 'status'), [], `${src.sku} riletto da solo`);
      assert.deepEqual(note, []);
    }
  });

  test(`una cella cambiata (${l}): cambia solo quel campo`, () => {
    globalThis.__ilLingua = l;
    const { testo } = catalogoCsv({ righe, fields, margini: true });
    const csv = parseCSV(testo);
    const prezzo = csv.headers.indexOf(l === 'en' ? 'Price' : 'Prezzo');
    const riga = csv.rows.findIndex(r => r[0] === 'GN-10');
    csv.rows[riga][prezzo] = '95.00';
    const sep = csv.delimiter, q = v => (/["\n\r]/.test(v) || v.includes(sep) ? `"${v.replace(/"/g, '""')}"` : v);
    const modificato = [csv.headers, ...csv.rows].map(r => r.map(q).join(sep)).join('\r\n');
    const { prodotti } = rileggi(modificato, righe);
    assert.deepEqual(prodotti.map(({ esistente, p }) => campiCambiati(esistente, p)), [[], ['price']]);
    assert.equal(prodotti[1].p.price, 95);
  });
}

test('formati: numeri senza forme ambigue, formule protette, intestazioni riconosciute', () => {
  assert.equal(numeroCsv(1200, 2), '1200.00');
  assert.equal(numeroCsv(12.345, 2), '12.3450', 'tre decimali diventano quattro: non si leggono come migliaia');
  assert.equal(numeroCsv(1.234), '1.2340');
  assert.equal(numeroCsv(1200), '1200');
  assert.equal(numeroCsv(0.5), '0.5');
  assert.equal(numeroCsv(undefined), '');
  globalThis.__ilLingua = 'it';
  const { testo } = catalogoCsv({ righe, fields, margini: true });
  assert.match(testo, /;'=SOMMA\(A1\);/, 'nel file la formula ha l’apice davanti');
  assert.equal(parseCSV(testo).rows[0][1], '=SOMMA(A1)', 'rileggendo l’apice si toglie');
  for (const l of ['it', 'en']) {
    const { colonne } = colonneCatalogo(fields, { margini: true, varianti: true, l });
    // Stato e «Variante di» si leggono ma non si importano (lo stato si cambia dalla scheda o dalla console).
    for (const c of colonne) assert.equal(destinazione(c.intestazione), ['variante_di', 'status'].includes(c.chiave) ? 'skip' : c.chiave, `${l}: ${c.intestazione}`);
    assert.equal(colonne.find(c => c.campo?.id === 'comp_pct').intestazione, 'comp_pct');
    assert.equal(colonne.find(c => c.campo?.id === 'colore_extra').intestazione, 'colore_extra');
    assert.equal(colonne.find(c => c.campo?.id === 'note_b').intestazione, 'note_b');
  }
});

test('senza margini niente costo; una riga per variante; nome del file con la data', () => {
  globalThis.__ilLingua = 'it';
  const senza = parseCSV(catalogoCsv({ righe: righe.map(({ cost, ...p }) => p), fields, margini: false }).testo);
  assert.ok(!senza.headers.includes('Costo'));
  const conVariante = [...righe, { ...righe[1], sku: 'GN-10-L', variante_di: 'GN-10', variante: 'L' }];
  const v = parseCSV(catalogoCsv({ righe: conVariante, fields, margini: true }).testo);
  const colonna = v.headers.indexOf('Variante di');
  assert.deepEqual(v.rows.map(r => [r[0], r[colonna]]), [['AB-1', ''], ['GN-10', ''], ['GN-10-L', 'GN-10']]);
  assert.equal(destinazione('Variante di'), 'skip');
  assert.equal(nomeFileCatalogo('2026-12-24T23:30:00Z'), 'catalogo-ishtar-lab-2026-12-25.csv');
  assert.equal(byId.get('p2').demo, true);
});
