// Prove dal vivo dentro Medusa: i resi (cassa e online, rimessi in vendita o scartati) oppure, con l'argomento
// `bozze-chat`, le bozze eliminate e l'ultimo messaggio delle chat (ticket 24); `quadratura`, i conti del pannello contro i
// soldi del database; `concorrenza`, due vendite insieme e un salvataggio che si interrompe (piani, ticket 01); `magazzino`,
// storico, riserve con scadenza e conteggio (piani, ticket 03); `dimostrativi`, pubblicazione bloccata senza verifica, conferma
// degli importi e controlli per tipo dei campi (piani, ticket 04); `importa-console`, l'import CSV della console Medusa
// (nuovo a pezzi e vecchio) fermato alla conferma se pubblicherebbe un dimostrativo non verificato (piani, ticket 05; i file
// caricati nell'archivio condiviso hanno il prefisso «prova-importa-console-» e si tolgono alla fine); `lotti`, lotti CSV del
// pannello con ripresa, esito per riga e annullamento, e profili dei fornitori; `foto`, foto dei prodotti con registro e
// pulizia di quelle senza prodotto (piani, ticket 05: i file creati nell'archivio condiviso si tolgono alla fine, anche
// dal lancio con i prefissi che la prova scrive nel file d'uscita); `esporta`, esportazione del catalogo con una riga per
// variante (piani, ticket 05); `blocco`, modifiche in blocco del catalogo con storico e annullamento, compresa la conferma
// in blocco dei prezzi dimostrativi (piani, ticket 06); `salute`, stato dei servizi, soglie e campanella, con il Redis della prova
// messo in pausa per qualche secondo (piani, ticket 07); `fuso`, incasso di oggi della cassa, «rimborsato questo mese» dei resi e
// date delle tabelle esportate con il negozio su un fuso lontano (piani, ticket 07: UX-06); `consensi`, fonte, finalità, revoca ed
// esclusioni delle email, con il controllo prima di ogni invio (piani, ticket 10a: CRM-02). Girano su una COPIA temporanea del
// database e con un Redis temporaneo: un reso ricevuto non si annulla e gli ordini non si cancellano, quindi nel database
// vero resterebbero per sempre. Alla fine copia e Redis spariscono; il database vero si legge soltanto (pg_dump).
// Uso, dalla radice: node backend/infra/prova-resi.mjs [bozze-chat|quadratura|concorrenza|magazzino|dimostrativi|importa-console|lotti|foto|esporta|blocco|salute|fuso|consensi]. Servono i servizi accesi. Da rifare dopo un aggiornamento di Medusa.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { RADICE, verificaIsolamento } from './istanza.mjs';

const PG = 'ishtar-lab-redx-postgres-1', DB = 'ishtar_resi_prova', REDIS = 'ishtar-resi-prova-redis';
const docker = (...args) => {
  const r = spawnSync('docker', args, { encoding: 'utf8', windowsHide: true });
  if (r.status) throw new Error(`docker ${args[0]}: ${r.stderr.trim().slice(0, 300)}`);
  return r.stdout.trim();
};
const pg = comando => docker('exec', PG, 'sh', '-c', comando);
const pulisci = () => {
  try { docker('rm', '-f', REDIS); } catch { /* non c'è */ }
  pg(`dropdb -U "$POSTGRES_USER" --if-exists --force ${DB}`);
};

/** Oggetti dell'archivio con un prefisso usato solo dalle prove (mai altri). */
async function togliFileDiProva(env, prefisso) {
  const { createRequire } = await import('node:module');
  // Lo stesso client S3 del modulo dei file di Medusa: api → @medusajs/medusa → @medusajs/file-s3 → @aws-sdk/client-s3.
  let richiedi = createRequire(path.join(RADICE, 'piattaforma', 'packages', 'api', 'package.json'));
  for (const passo of ['@medusajs/medusa/package.json', '@medusajs/file-s3/package.json']) richiedi = createRequire(richiedi.resolve(passo));
  const { S3Client, ListObjectsV2Command, DeleteObjectCommand } = richiedi('@aws-sdk/client-s3');
  const s3 = new S3Client({ region: env.S3_REGION, endpoint: env.S3_ENDPOINT, forcePathStyle: true, credentials: { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY } });
  const { Contents = [] } = await s3.send(new ListObjectsV2Command({ Bucket: env.S3_BUCKET, Prefix: prefisso }));
  for (const o of Contents) await s3.send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: o.Key }));
  console.log(`-- oggetti di prova rimasti nell'archivio, tolti: ${Contents.length}`);
}

const quale = process.argv[2] ?? 'resi';
if (!['resi', 'bozze-chat', 'quadratura', 'concorrenza', 'magazzino', 'dimostrativi', 'importa-console', 'lotti', 'foto', 'esporta', 'blocco', 'salute', 'fuso', 'consensi'].includes(quale)) throw new Error('Uso: node backend/infra/prova-resi.mjs [bozze-chat|quadratura|concorrenza|magazzino|dimostrativi|importa-console|lotti|foto|esporta|blocco|salute|fuso|consensi]');
const cartella = mkdtempSync(path.join(tmpdir(), 'ishtar-prova-')), uscita = path.join(cartella, 'dati.json');
const env = verificaIsolamento();
let esito = 1;
pulisci();
try {
  pg(`createdb -U "$POSTGRES_USER" ${DB} && pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --no-owner | pg_restore -U "$POSTGRES_USER" -d ${DB} --no-owner --exit-on-error`);
  docker('run', '--rm', '-d', '--name', REDIS, '-p', '127.0.0.1:0:6379', 'redis:7-alpine');
  const porta = docker('port', REDIS, '6379/tcp').split(':').pop();
  const copia = new URL(env.DATABASE_URL);
  copia.pathname = `/${DB}`;
  const api = path.join(RADICE, 'piattaforma', 'packages', 'api');
  const medusa = path.join(api, 'node_modules', '@medusajs', 'cli', 'cli.js');
  // Il fuso crea vendite, resi e un cliente: con il computer carico supera i 110 secondi delle prove brevi.
  const limite = ['importa-console', 'lotti', 'foto', 'esporta', 'blocco', 'fuso', 'consensi'].includes(quale) ? 300_000 : 110_000;
  const lancia = (...args) => spawnSync(process.execPath, [medusa, ...args], {
    cwd: api, encoding: 'utf8', windowsHide: true, timeout: limite,
    // SMTP su una porta chiusa: da qui non parte nessuna email, nemmeno verso la casella di prova.
    env: { ...process.env, ...env, DATABASE_URL: String(copia), REDIS_URL: `redis://127.0.0.1:${porta}`, SMTP_PORT: '9', ISHTAR_PROVA_USCITA: uscita, ISHTAR_PROVA_REDIS: REDIS },
  });
  // Le migrazioni non ancora applicate al database vero si provano qui per prime.
  const m = lancia('db:migrate');
  if (m.status) throw new Error(`migrazioni sulla copia: ${`${m.stdout}\n${m.stderr}`.slice(-600)}`);
  console.log(`-- migrazioni sulla copia: ${[...m.stdout.matchAll(/Migrated (Migration\w+)/g)].map(x => x[1]).join(', ') || 'nessuna nuova'}`);
  const esegui = nome => {
    const r = lancia('exec', `./src/scripts/prova-${nome}.ts`);
    // Fermata per il limite di tempo: lo si dice, invece di righe vuote.
    if (r.error || r.signal) console.log(`-- prova-${nome}: fermata (${r.error?.code ?? r.signal}) dopo al massimo ${limite / 1000} s`);
    const righe = `${r.stdout}\n${r.stderr}`.split(/\r?\n/);
    const utili = righe.filter(x => /^(OK |NO |-- |ESITO|\s+at )/.test(x));
    console.log((utili.some(x => x.startsWith('ESITO')) ? utili : righe.slice(-25)).join('\n'));
    return utili.some(x => x.startsWith('ESITO: tutti')) ? 0 : 1;
  };
  esito = esegui(quale);
  if (quale === 'quadratura' && existsSync(uscita)) {
    // Riavvio: un processo nuovo, senza niente in memoria, deve ritrovare gli stessi ordini.
    docker('exec', REDIS, 'redis-cli', 'flushall');
    if (esegui('rilettura')) esito = 1;
    // ISHTAR_TIENI_DATI=<file>: una copia delle risposte per le prove a schermo (contengono indirizzi: mai nel progetto).
    if (process.env.ISHTAR_TIENI_DATI) copyFileSync(uscita, process.env.ISHTAR_TIENI_DATI);
    const { confronta } = await import('./quadratura.mjs');
    if (await confronta(JSON.parse(readFileSync(uscita, 'utf8')))) esito = 1;
  }
} finally {
  pulisci();
  // Foto: i prefissi dei file creati dalla prova (solo i suoi: nomi con l'impronta di foto generate a caso).
  const prefissiFoto = quale === 'foto' && existsSync(uscita) ? JSON.parse(readFileSync(uscita, 'utf8')).prefissi ?? [] : [];
  rmSync(cartella, { recursive: true, force: true });
  for (const p of prefissiFoto) if (/^(foto-[0-9a-f]{16}|prova-foto-fuori-)$/.test(p)) await togliFileDiProva(env, p);
  // L'import della console scrive nell'archivio, che è lo stesso del database vero: se la prova si interrompe prima della
  // sua pulizia, si tolgono qui i SOLI oggetti con il suo prefisso.
  if (quale === 'importa-console') await togliFileDiProva(env, 'prova-importa-console-');
}
process.exitCode = esito;
