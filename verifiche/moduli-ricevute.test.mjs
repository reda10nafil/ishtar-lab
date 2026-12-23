// File della ricevuta di una spesa (T23): controlli prima dell'invio, uguali a quelli del server. Nessuna rete.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tipoRicevuta, erroreRicevuta, grandezza, eImmagine, MASSIMO_RICEVUTA, ACCETTA_RICEVUTA } from '../frontend/ishtar-lab/moduli/ricevute.mjs';
import { spese, spesaDaServer, speseDemo } from '../frontend/ishtar-lab/moduli/spese.mjs';
import { NonSupportato } from '../frontend/ishtar-lab/moduli/motore.mjs';

const byte = testo => Uint8Array.from([...testo].map(c => c.charCodeAt(0)));
const PDF = byte('%PDF-1.7\nprova');

test('ricevuta: il tipo si legge dal contenuto, non dal nome', () => {
  assert.equal(tipoRicevuta(PDF), 'application/pdf');
  assert.equal(tipoRicevuta(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg');
  assert.equal(tipoRicevuta(byte('\x89PNG\r\n\x1a\nxx')), 'image/png');
  assert.equal(tipoRicevuta(byte('RIFF\0\0\0\0WEBPVP8 ')), 'image/webp');
  for (const altro of ['<svg onload=alert(1)>', '<html>%PDF-', 'RIFF____WAVE', 'GIF89a', '']) assert.equal(tipoRicevuta(byte(altro)), null, altro);
  assert.equal(tipoRicevuta(undefined), null);
  assert.deepEqual([eImmagine('image/png'), eImmagine('application/pdf'), eImmagine(null)], [true, false, false]);
});

test('ricevuta: vuota, troppo grande o di un altro tipo non parte', () => {
  assert.equal(erroreRicevuta({ size: 100, inizio: PDF }), '');
  assert.equal(erroreRicevuta({ size: MASSIMO_RICEVUTA, inizio: PDF }), '');
  assert.match(erroreRicevuta({ size: MASSIMO_RICEVUTA + 1, inizio: PDF }), /10 MB/);
  assert.match(erroreRicevuta({ size: 0, inizio: PDF }), /vuoto/);
  assert.match(erroreRicevuta({ size: 10, inizio: byte('ciao') }), /PDF, JPG, PNG e WebP/);
  assert.match(erroreRicevuta(), /vuoto/);
  assert.equal(grandezza(0), '1 KB');
  assert.equal(grandezza(300 * 1024), '300 KB');
  assert.match(grandezza(1.5 * 1024 * 1024), /^1[.,]5 MB$/);
});

test('ricevuta: gli stessi limiti del server e del ponte', () => {
  const server = readFileSync('backend/piattaforma/packages/api/src/api/admin/spese/lib/ricevute.ts', 'utf8');
  assert.match(server, /MASSIMO_RICEVUTA = 10 \* 1024 \* 1024/);
  for (const tipo of ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']) {
    assert.ok(server.includes(`tipo: "${tipo}"`), tipo);
    assert.ok(ACCETTA_RICEVUTA.includes(tipo), tipo);
  }
  // Un file da 10 MB in base64 sta nel limite della richiesta.
  assert.ok(Math.ceil(MASSIMO_RICEVUTA / 3) * 4 + 1024 < 15 * 1024 * 1024);
  // Le ricevute non sono leggibili da chiunque: la regola dell'archivio le lascia fuori.
  assert.match(readFileSync('backend/infra/prepara-archivio.mjs', 'utf8'), /NotResource:\[`arn:aws:s3:::\$\{env\.S3_BUCKET\}\/ricevute\/\*`\]/);
});

test('ricevuta: il file arriva dal server e non passa mai dalle differenze dello stato', async () => {
  const riga = { id: 'spe_1', data: '2026-12-03', fornitore: 'Tessuti Rossi', categoria: 'merce', importo: 12.5, iva: null, ricevuta: true, nota: null, creata_il: '2026-12-03T10:00:00.000Z' };
  assert.deepEqual(spesaDaServer({ ...riga, file: { nome: 'fattura.pdf', tipo: 'application/pdf', byte: 2048 } }).file, { name: 'fattura.pdf', type: 'application/pdf', size: 2048 });
  const s = spesaDaServer({ ...riga, file: null });
  assert.equal(s.file, null);
  assert.equal(spesaDaServer(riga).file, null, 'server senza il campo');
  let chiamate = 0;
  const ctx = { api: async () => { chiamate++; return {}; } };
  await assert.rejects(spese.aggiorna(s, { ...s, file: { name: 'x', type: 'image/png', size: 1 } }, ctx), NonSupportato);
  assert.equal(chiamate, 0);
  await spese.crea({ ...s, file: { name: 'x', type: 'image/png', size: 1 } }, { api: async (p, m, corpo) => { assert.ok(!('file' in corpo)); return {}; } });
  assert.ok(speseDemo(Date.parse('2026-10-30T09:00:00Z')).every(x => x.file === null), 'la demo non finge file che non ci sono');
});
