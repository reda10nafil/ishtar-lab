// Prove dal vivo dentro Medusa: i resi (cassa e online, rimessi in vendita o scartati) oppure, con l'argomento
// `bozze-chat`, le bozze eliminate e l'ultimo messaggio delle chat (ticket 24). Girano su una COPIA temporanea del
// database e con un Redis temporaneo: un reso ricevuto non si annulla e gli ordini non si cancellano, quindi nel database
// vero resterebbero per sempre. Alla fine copia e Redis spariscono; il database vero si legge soltanto (pg_dump).
// Uso, dalla radice: node backend/infra/prova-resi.mjs [bozze-chat]. Servono i servizi accesi. Da rifare dopo un aggiornamento di Medusa.
import { spawnSync } from 'node:child_process';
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

const quale = process.argv[2] ?? 'resi';
if (!['resi', 'bozze-chat'].includes(quale)) throw new Error('Uso: node backend/infra/prova-resi.mjs [bozze-chat]');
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
  const lancia = (...args) => spawnSync(process.execPath, [medusa, ...args], {
    cwd: api, encoding: 'utf8', windowsHide: true, timeout: 110_000,
    // SMTP su una porta chiusa: da qui non parte nessuna email, nemmeno verso la casella di prova.
    env: { ...process.env, ...env, DATABASE_URL: String(copia), REDIS_URL: `redis://127.0.0.1:${porta}`, SMTP_PORT: '9' },
  });
  // Le migrazioni non ancora applicate al database vero si provano qui per prime.
  const m = lancia('db:migrate');
  if (m.status) throw new Error(`migrazioni sulla copia: ${`${m.stdout}\n${m.stderr}`.slice(-600)}`);
  console.log(`-- migrazioni sulla copia: ${[...m.stdout.matchAll(/Migrated (Migration\w+)/g)].map(x => x[1]).join(', ') || 'nessuna nuova'}`);
  const r = lancia('exec', `./src/scripts/prova-${quale}.ts`);
  const righe = `${r.stdout}\n${r.stderr}`.split(/\r?\n/);
  const utili = righe.filter(x => /^(OK |NO |-- |ESITO|\s+at )/.test(x));
  console.log((utili.some(x => x.startsWith('ESITO')) ? utili : righe.slice(-25)).join('\n'));
  esito = utili.some(x => x.startsWith('ESITO: tutti')) ? 0 : 1;
} finally { pulisci(); }
process.exitCode = esito;
