// Prova delle immagini dei servizi su un progetto Docker separato (piani, ticket 07: OPS-07), prima di cambiarle davvero.
// Prende le immagini dal compose indicato (di solito backend/infra/compose.yaml con l'impronta nuova già scritta) e le avvia
// in un progetto a parte: nome, volumi e rete propri, nessuna porta sul PC, valori di prova generati qui e mai salvati.
// Non scarica nulla (--pull never): un'immagine nuova va scaricata prima, a mano, con `docker pull <immagine>@sha256:…`.
// Alla fine il progetto di prova viene tolto con i suoi volumi. I servizi veri (progetto ishtar-lab-redx) non vengono toccati:
// il compose vero ha nomi fissi di volumi e rete, per questo la prova non lo usa mai direttamente.
// Con `--dati <cartella di un backup>` ripristina anche il database del backup (python tools/backup_ishtar.py crea) nel Postgres
// di prova: tabelle e righe devono essere quelle del backup, nel registro del motore nessun «version mismatch» dell'ordinamento
// del testo; stampa un'impronta dell'ordinamento (testi ordinati dal motore, senza mostrarli) da confrontare col motore vero.
// Uso, dalla radice: node backend/infra/prova-immagini.mjs [file compose] [--dati <cartella del backup>]
import { createHash, randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { immaginiDaCompose } from '../../tools/inventario-componenti.mjs';

const PROGETTO = 'ishtar-prova-immagini';
const VIETATI = ['ishtar-lab-redx', 'ishtar-lab-v2-redx'];
if (VIETATI.includes(PROGETTO)) throw new Error('Il progetto di prova non può avere il nome di quello vero.');

const argomenti = process.argv.slice(2), posizionali = [];
let cartellaDati = null;
for (let i = 0; i < argomenti.length; i++) {
  if (argomenti[i] === '--dati') cartellaDati = resolve(argomenti[++i] ?? '');
  else posizionali.push(argomenti[i]);
}
if (cartellaDati && !['manifest.json', 'database.dump'].every(f => existsSync(join(cartellaDati, f))))
  throw new Error('--dati vuole la cartella di un backup con manifest.json e database.dump.');
const origine = resolve(posizionali[0] ?? 'backend/infra/compose.yaml');
const immagini = Object.fromEntries(immaginiDaCompose(readFileSync(origine, 'utf8')).map(i => [i.servizio, i]));
const esiti = [];
const esito = (ok, testo) => { esiti.push(ok); console.log(`${ok ? 'OK ' : 'NO '} ${testo}`); return ok; };
const docker = (argomenti, extra = {}) => spawnSync('docker', argomenti, { encoding: 'utf8', windowsHide: true, timeout: 240000, ...extra });
const idImmagine = rif => { const r = docker(['image', 'inspect', rif, '--format', '{{.Id}}']); return r.status ? null : r.stdout.trim(); };

// Compose di prova: solo ciò che serve per avviare i servizi e vederli sani.
const SERVIZI = {
  postgres: rif => `  postgres:\n    image: ${rif}\n    environment:\n      POSTGRES_USER: prova\n      POSTGRES_PASSWORD: \${PROVA_PG}\n      POSTGRES_DB: prova\n    volumes:\n      - pg:/var/lib/postgresql/data\n    healthcheck:\n      test: ["CMD-SHELL", "pg_isready -U prova -d prova"]\n      interval: 2s\n      timeout: 3s\n      retries: 40\n`,
  redis: rif => `  redis:\n    image: ${rif}\n    command: ["redis-server", "--appendonly", "yes", "--requirepass", "\${PROVA_REDIS}"]\n    environment:\n      REDISCLI_AUTH: \${PROVA_REDIS}\n    volumes:\n      - redis:/data\n    healthcheck:\n      test: ["CMD-SHELL", "redis-cli ping | grep -q PONG"]\n      interval: 2s\n      timeout: 3s\n      retries: 40\n`,
  storage: rif => `  storage:\n    image: ${rif}\n    command: ["server", "/data"]\n    environment:\n      RUSTFS_ACCESS_KEY: prova\n      RUSTFS_SECRET_KEY: \${PROVA_S3}\n    volumes:\n      - storage:/data\n`,
  mailpit: rif => `  mailpit:\n    image: ${rif}\n`,
};
const scelti = Object.keys(SERVIZI).filter(s => immagini[s]);
const cartella = mkdtempSync(join(tmpdir(), 'ishtar-prova-immagini-'));
const file = join(cartella, 'compose.yaml');
writeFileSync(file, `name: ${PROGETTO}\nservices:\n${scelti.map(s => SERVIZI[s](immagini[s].riferimento)).join('')}volumes:\n  pg: {}\n  redis: {}\n  storage: {}\n`);
const env = { ...process.env, PROVA_PG: randomBytes(18).toString('hex'), PROVA_REDIS: randomBytes(18).toString('hex'), PROVA_S3: randomBytes(18).toString('hex') };
const compose = (...a) => docker(['compose', '-p', PROGETTO, '-f', file, ...a], { env });
// Stessa chiamata con un ingresso (il dump o il testo SQL), senza passarlo dalla riga di comando.
const composeCon = (input, ...a) => docker(['compose', '-p', PROGETTO, '-f', file, ...a], { env, input, maxBuffer: 64 * 1024 * 1024 });
const sql = testo => { const r = composeCon(testo, 'exec', '-T', 'postgres', 'psql', '-U', 'prova', '-d', 'prova', '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-tA', '-F', '|'); return r.status === 0 ? r.stdout.trim() : null; };

/** Testi del catalogo ordinati dal motore: se l'ordinamento cambia, cambia l'impronta. Stessa domanda sul motore vero. */
const ORDINAMENTO = "select string_agg(t, E'\\n' order by t) from (select title as t from product union all select handle from product union all select coalesce(sku, '') from product_variant union all select name from product_category) x;";

function provaDati() {
  const manifest = JSON.parse(readFileSync(join(cartellaDati, 'manifest.json'), 'utf8'));
  const attese = manifest.database?.righe_per_tabella ?? {};
  const r = composeCon(readFileSync(join(cartellaDati, 'database.dump')), 'exec', '-T', 'postgres', 'pg_restore', '-U', 'prova', '-d', 'prova', '--no-owner', '--exit-on-error');
  if (!esito(r.status === 0, `dati veri del backup ${cartellaDati.split(/[\\/]/).pop()} ripristinati senza errori`)) { console.log(String(r.stderr).split('\n').slice(0, 4).join('\n')); return; }
  const tabelle = (sql("select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by 1;") ?? '').split('\n').filter(t => /^[a-z0-9_]+$/i.test(t));
  const righe = tabelle.length ? sql(tabelle.map(t => `select '${t}', count(*) from "${t}"`).join(' union all ') + ';') ?? '' : '';
  const trovate = Object.fromEntries(righe.split('\n').filter(Boolean).map(x => { const [t, n] = x.split('|'); return [t, Number(n)]; }));
  const diverse = [...new Set([...Object.keys(attese), ...Object.keys(trovate)])].filter(t => attese[t] !== trovate[t]);
  const totale = Object.values(trovate).reduce((a, b) => a + b, 0);
  esito(tabelle.length > 0 && !diverse.length, `tabelle e righe uguali al backup: ${tabelle.length} tabelle, ${totale} righe${diverse.length ? ` (diverse: ${diverse.slice(0, 5).join(', ')})` : ''}`);
  const prodotti = sql('select count(*) from product where deleted_at is null;');
  esito(/^\d+$/.test(prodotti ?? ''), `prodotti leggibili: ${prodotti ?? '?'}`);
  const versioni = sql("select (select count(*) from pg_database where datcollversion is distinct from pg_database_collation_actual_version(oid)) || '|' || (select count(*) from pg_collation where collversion is not null and collversion is distinct from pg_collation_actual_version(oid));");
  esito(versioni === '0|0', `versioni dell'ordinamento del testo uguali a quelle della libreria (database|collazioni diversi: ${versioni ?? '?'})`);
  const ordinati = sql(ORDINAMENTO);
  esito(ordinati !== null, `impronta dell'ordinamento: ${ordinati === null ? '?' : createHash('sha256').update(ordinati).digest('hex').slice(0, 16)}`);
  const registro = compose('logs', '--no-color', 'postgres');
  esito(registro.status === 0 && !/version mismatch/i.test(`${registro.stdout}${registro.stderr}`), 'registro del motore di prova senza «version mismatch»');
}

try {
  for (const s of scelti) {
    const i = immagini[s], id = idImmagine(i.riferimento);
    esito(Boolean(id), `${s}: ${i.riferimento} c'è su questo PC${id ? '' : ' (va scaricata prima, a mano)'}`);
    if (id && i.impronta) esito(id === i.impronta, `${s}: l'immagine locale è proprio l'impronta scritta nel compose`);
  }
  if (esiti.every(Boolean)) {
    const su = compose('up', '-d', '--wait', '--wait-timeout', '150', '--pull', 'never');
    if (esito(su.status === 0, `progetto di prova avviato senza scaricare nulla e sano (${scelti.join(', ')})`)) {
      for (const s of scelti) {
        const c = compose('ps', '-q', s).stdout.trim();
        const usata = docker(['inspect', c, '--format', '{{.Image}}']).stdout.trim();
        esito(usata === idImmagine(immagini[s].riferimento), `${s}: il contenitore usa l'immagine indicata`);
      }
      const pg = compose('exec', '-T', 'postgres', 'psql', '-U', 'prova', '-d', 'prova', '-tAc', "select current_setting('server_version')");
      if (scelti.includes('postgres')) esito(pg.status === 0 && /^\d+\.\d+/.test(pg.stdout.trim()), `postgres risponde: versione ${pg.stdout.trim() || '?'}`);
      const rd = compose('exec', '-T', 'redis', 'sh', '-c', 'redis-cli ping && redis-cli info server | grep "^redis_version"');
      if (scelti.includes('redis')) esito(rd.status === 0 && /PONG/.test(rd.stdout), `redis risponde: ${(rd.stdout.match(/redis_version:(\S+)/) ?? [])[1] ?? '?'}`);
      const mp = compose('exec', '-T', 'mailpit', 'wget', '-qO-', 'http://127.0.0.1:8025/api/v1/info');
      if (scelti.includes('mailpit')) esito(mp.status === 0 && /"Version"/.test(mp.stdout), `mailpit risponde: ${(mp.stdout.match(/"Version":"([^"]+)"/) ?? [])[1] ?? '?'}`);
      if (cartellaDati && scelti.includes('postgres')) provaDati();
    } else console.log(String(su.stderr).split('\n').slice(-6).join('\n'));
  }
} finally {
  compose('down', '-v', '--remove-orphans', '--timeout', '20');
  const resti = docker(['ps', '-a', '-q', '--filter', `label=com.docker.compose.project=${PROGETTO}`]).stdout.trim();
  const volumi = docker(['volume', 'ls', '-q', '--filter', `label=com.docker.compose.project=${PROGETTO}`]).stdout.trim();
  esito(!resti && !volumi, 'progetto di prova tolto: nessun contenitore né volume rimasto');
  rmSync(cartella, { recursive: true, force: true });
  const falliti = esiti.filter(x => !x).length;
  console.log(falliti ? `ESITO falliti ${falliti} su ${esiti.length}` : `ESITO tutti (${esiti.length})`);
  process.exitCode = falliti ? 1 : 0;
}
