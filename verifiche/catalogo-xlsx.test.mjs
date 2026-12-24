// Ticket 05 dei piani, IMP-09: XLSX del catalogo senza librerie. Lo ZIP si rilegge con un lettore indipendente da
// quello che lo scrive (firme, CRC di zlib, dimensioni), contiene le cinque parti di un foglio e le celle giuste:
// testi in linea mai letti come formule, numeri come numeri, intestazione bloccata.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crc32 as crcZlib } from 'node:zlib';
import { colonna, crc32, xlsx } from '../frontend/ishtar-lab/catalogo/xlsx.mjs';
import { tabellaCatalogo } from '../frontend/ishtar-lab/catalogo/esporta.mjs';

function leggiZip(byte) {
  const v = new DataView(byte.buffer, byte.byteOffset, byte.byteLength), fine = byte.length - 22;
  assert.equal(v.getUint32(fine, true), 0x06054b50, 'fine della directory centrale');
  const quante = v.getUint16(fine + 10, true); let p = v.getUint32(fine + 16, true);
  const file = {};
  for (let i = 0; i < quante; i++) {
    assert.equal(v.getUint32(p, true), 0x02014b50);
    const metodo = v.getUint16(p + 10, true), crc = v.getUint32(p + 16, true), dim = v.getUint32(p + 20, true), lung = v.getUint16(p + 28, true), loc = v.getUint32(p + 42, true);
    const nome = new TextDecoder().decode(byte.subarray(p + 46, p + 46 + lung));
    assert.equal(v.getUint32(loc, true), 0x04034b50, `intestazione locale di ${nome}`);
    const inizio = loc + 30 + v.getUint16(loc + 26, true) + v.getUint16(loc + 28, true), dati = byte.subarray(inizio, inizio + dim);
    assert.equal(metodo, 0); assert.equal(crcZlib(dati), crc, `CRC di ${nome}`);
    file[nome] = new TextDecoder().decode(dati); p += 46 + lung;
  }
  return file;
}

test('CRC e lettere delle colonne', () => {
  const b = new TextEncoder().encode('Ishtar Lab: catalogo');
  assert.equal(crc32(b), crcZlib(b));
  assert.deepEqual([0, 25, 26, 51, 52, 701, 702].map(colonna), ['A', 'Z', 'AA', 'AZ', 'BA', 'ZZ', 'AAA']);
});

test('foglio del catalogo: parti, intestazione bloccata, testi e numeri', () => {
  globalThis.__ilLingua = 'it';
  const righe = [{ id: 'p1', sku: 'AB-1', name: '=SOMMA(A1) & <b>', description: 'riga\u0001 con controllo', category: 'Borse', gender: 'Donna', price: 1200, cost: 12.345, stock: 3, photos: [], demo: false, status: 'active', custom: { peso: 1.5 } }];
  const tabella = tabellaCatalogo({ righe, fields: [{ id: 'peso', label: 'Peso', type: 'number', category: '' }], margini: true });
  const file = leggiZip(xlsx(tabella, { nomeFoglio: 'Catalogo', quando: '2026-12-24T10:00:00Z' }));
  assert.deepEqual(Object.keys(file).sort(), ['[Content_Types].xml', '_rels/.rels', 'xl/_rels/workbook.xml.rels', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml']);
  assert.match(file['xl/workbook.xml'], /<sheet name="Catalogo" sheetId="1" r:id="rId1"\/>/);
  const foglio = file['xl/worksheets/sheet1.xml'];
  assert.match(foglio, /state="frozen"/);
  assert.match(foglio, /<c r="A1" t="inlineStr"><is><t xml:space="preserve">SKU<\/t><\/is><\/c>/);
  assert.match(foglio, /<t xml:space="preserve">=SOMMA\(A1\) &amp; &lt;b&gt;<\/t>/, 'la formula resta testo, senza apice');
  assert.doesNotMatch(foglio, /<f>|\u0001/);
  const col = n => colonna(tabella.intestazioni.indexOf(n));
  assert.match(foglio, new RegExp(`<c r="${col('Prezzo')}2"><v>1200.00</v></c>`));
  assert.match(foglio, new RegExp(`<c r="${col('Costo')}2"><v>12.3450</v></c>`));
  assert.match(foglio, new RegExp(`<c r="${col('Quantità')}2"><v>3</v></c>`));
  assert.match(foglio, new RegExp(`<c r="${col('Peso')}2"><v>1.5</v></c>`));
  assert.match(foglio, new RegExp(`<c r="${col('SKU')}2" t="inlineStr">`), 'lo SKU resta testo');
});
