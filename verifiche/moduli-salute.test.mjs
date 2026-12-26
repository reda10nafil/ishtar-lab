// Stato dei servizi nel pannello (OPS-10, ticket 07): righe del riquadro e dell'elenco di Aiuto dalla risposta del server,
// motivi degli errori, controllo delle soglie prima dell'invio (virgola e punto delle migliaia all'italiana).
import test from 'node:test';
import assert from 'node:assert/strict';
import { righeSalute, motivoErrore, soglieDaCampi, scriviSoglia, testoControllo, TESTI_SALUTE as T, TONI, PERCORSO_SALUTE } from '../frontend/ishtar-lab/moduli/salute.mjs';

const SANA = {
  controllato_alle: '2026-12-25T11:03:00.000Z',
  soglie: { spazio_gb: 5, coda: 100 },
  servizi: [
    { id: 'database', stato: 'ok', ms: 4, dimensione_mb: 125.4 },
    { id: 'archivio', stato: 'ok', ms: 9 },
    { id: 'code', stato: 'ok', ms: 3, code: [{ nome: 'events-queue', in_attesa: 0, attivi: 0, ritardati: 0, falliti: 3 }, { nome: 'medusa-workflows', in_attesa: 0, attivi: 1, ritardati: 2, falliti: 0 }] },
    { id: 'spazio', stato: 'ok', disco: 'C:', libero_gb: 182.4, totale_gb: 755.8 },
  ],
};

test('servizi sani: una riga per servizio, nell’ordine del server, con frasi e toni', () => {
  const righe = righeSalute(SANA);
  assert.deepEqual(righe.map(r => [r.id, r.nome, r.tono, r.etichetta]), [
    ['database', 'Database', 'good', 'In ordine'], ['archivio', 'Archivio dei file', 'good', 'In ordine'],
    ['code', 'Lavori in sottofondo', 'good', 'In ordine'], ['spazio', 'Spazio su disco', 'good', 'In ordine'],
  ]);
  assert.match(righe[0].testo, /^Risponde · 125 MB di dati$/);
  assert.match(righe[1].testo, /credenziali e contenitore dei file in ordine/);
  assert.equal(righe[2].testo, 'Nessuno in attesa · 3 non riusciti in passato');
  assert.equal(righe[3].testo, '182,4 GB liberi su 755,8 GB (disco C:)');
  assert.equal(PERCORSO_SALUTE, '/api/m/impostazioni/salute');
  assert.match(testoControllo(SANA), /^Controllato alle \d{2}:\d{2}$/);
});

test('servizi da guardare o fermi: soglie dette, motivi fissi, nessun numero inventato', () => {
  const salute = {
    ...SANA,
    soglie: { spazio_gb: 10, coda: 5 },
    servizi: [
      { id: 'database', stato: 'errore', motivo: 'non_risponde' },
      { id: 'archivio', stato: 'errore', ms: 7, motivo: 'contenitore_mancante' },
      { id: 'code', stato: 'attenzione', code: [{ nome: 'medusa-workflows', in_attesa: 9, attivi: 0, ritardati: 0, falliti: 1 }] },
      { id: 'spazio', stato: 'attenzione', disco: 'C:', libero_gb: 3.2, totale_gb: 476.9 },
    ],
  };
  const righe = righeSalute(salute);
  assert.deepEqual(righe.map(r => r.tono), ['bad', 'bad', 'warn', 'warn']);
  assert.deepEqual(righe.map(r => r.etichetta), ['Non funziona', 'Non funziona', 'Da guardare', 'Da guardare']);
  assert.equal(righe[0].testo, 'Non risponde.');
  assert.match(righe[1].testo, /contenitore dei file non c’è/);
  assert.equal(righe[2].testo, '9 in attesa · oltre la soglia di 5 · 1 non riuscito in passato');
  assert.equal(righe[3].testo, '3,2 GB liberi su 476,9 GB (disco C:) · sotto la soglia di 10 GB');
  const nonMisurati = righeSalute({ ...SANA, servizi: [{ id: 'code', stato: 'non_misurato', motivo: 'senza_redis' }, { id: 'spazio', stato: 'non_misurato', motivo: 'non_misurato' }, { id: 'archivio', stato: 'non_misurato', motivo: 'non_configurato' }] });
  assert.deepEqual(nonMisurati.map(r => [r.tono, r.etichetta]), [['plain', 'Non misurato'], ['plain', 'Non misurato'], ['plain', 'Non misurato']]);
  assert.match(nonMisurati[0].testo, /non usa Redis/);
  assert.deepEqual(righeSalute(null), []);
  assert.deepEqual(Object.keys(TONI), ['ok', 'attenzione', 'errore', 'non_misurato']);
});

test('motivo degli errori: nessuna risposta, ponte senza server, permesso, messaggio del server tradotto', () => {
  for (const s of [0, 502, 503, 504, undefined]) assert.equal(motivoErrore(s), T.nonRaggiungibile, String(s));
  assert.equal(motivoErrore(403), T.senzaPermesso);
  assert.equal(motivoErrore(401), T.senzaPermesso);
  assert.equal(motivoErrore(400, 'Use a whole number of jobs'), 'Usa un numero intero di lavori');
  assert.equal(motivoErrore(500), 'errore 500');
  assert.equal(T.nonSalvate('il server dei dati non risponde'), 'Soglie non salvate: il server dei dati non risponde');
});

test('soglie dai campi: virgola dei decimali, punto delle migliaia, limiti del server', () => {
  assert.deepEqual(soglieDaCampi('2,5', '100'), { soglie: { spazio_gb: 2.5, coda: 100 } });
  assert.deepEqual(soglieDaCampi('2.5', '1.000'), { soglie: { spazio_gb: 2.5, coda: 1000 } });
  assert.deepEqual(soglieDaCampi(' 10 ', '7'), { soglie: { spazio_gb: 10, coda: 7 } });
  for (const spazio of ['', '0,4', 'tanti', '100001']) assert.equal(soglieDaCampi(spazio, '5').campo, 'spazio', spazio);
  for (const coda of ['', '0', '2,5', 'molti', '1000001']) assert.equal(soglieDaCampi('5', coda).campo, 'coda', coda);
  assert.match(soglieDaCampi('0,1', '5').errore, /fra 0,5 e 100\.000 GB/);
  assert.equal(scriviSoglia(2.5), '2,5');
  assert.equal(scriviSoglia(1000), '1000');
});
