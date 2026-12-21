// Collaudo completo dei connettori sul backend in esecuzione. Richiede infra/servizio-prova.mjs attivo.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const API = 'http://127.0.0.1:9273';
const leggiEnv = (f) => Object.fromEntries(fs.readFileSync(f, 'utf8').trim().split(/\r?\n/).map((l) => l.split(/=(.*)/s).slice(0, 2)));
const cred = leggiEnv(path.join(here, '..', '.credenziali-locali.env'));
const infra = leggiEnv(path.join(here, '.env'));
const SEGRETO = 'segreto-di-prova';

const results = [];
const check = (name, ok, detail = '') => {
  results.push(ok);
  console.log(`${ok ? 'OK' : 'KO'}  ${name}${detail ? `  (${detail})` : ''}`);
};
const call = async (p, token, init = {}) => {
  const r = await fetch(API + p, { redirect: 'manual', ...init, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) } });
  const t = await r.text();
  let body;
  try { body = JSON.parse(t); } catch { body = t; }
  return { status: r.status, body, location: r.headers.get('location') };
};
const sql = (q) => execFileSync('docker', ['exec', 'ishtar-lab-redx-postgres-1', 'psql', '-U', infra.POSTGRES_USER, '-d', infra.POSTGRES_DB, '-At', '-c', q], { encoding: 'utf8' }).trim();
const scheda = async (t, id) => (await call('/admin/connectors', t)).body.connettori.find((c) => c.id === id);

const admin = (await call('/auth/user/emailpass', null, { method: 'POST', body: JSON.stringify({ email: cred.ADMIN_EMAIL, password: cred.ADMIN_PASSWORD }) })).body.token;
const member = (await call('/auth/member/emailpass', null, { method: 'POST', body: JSON.stringify({ email: 'seller@mercur.dev', password: 'supersecret' }) })).body.token;

const anon = await call('/admin/connectors');
check('Senza accesso la pagina è negata', anon.status === 401, `HTTP ${anon.status}`);
const azienda = await call('/admin/connectors', member);
check('Un\'azienda non vede i connettori', azienda.status === 401 || azienda.status === 403, `HTTP ${azienda.status}`);
const scritturaAzienda = await call('/admin/connectors/demo', member, { method: 'POST', body: JSON.stringify({ valori: {} }) });
check('Un\'azienda non modifica i connettori', scritturaAzienda.status === 401 || scritturaAzienda.status === 403, `HTTP ${scritturaAzienda.status}`);

await call('/admin/connectors/demo/app', admin, { method: 'DELETE' });
const elenco = await call('/admin/connectors', admin);
check('Catalogo disponibile', elenco.status === 200 && elenco.body.connettori.length >= 18, `${elenco.body.connettori?.length} servizi`);

const incompleto = await call('/admin/connectors/demo/app', admin, { method: 'POST', body: JSON.stringify({ valori: { client_id: 'app-di-prova' } }) });
check('Campi mancanti rifiutati', incompleto.status === 400, String(incompleto.body.message));
const dominio = await call('/admin/connectors/shopify', admin, { method: 'POST', body: JSON.stringify({ valori: { shop: 'http://169.254.169.254/' } }) });
check('Dominio Shopify malevolo rifiutato', dominio.status === 400, String(dominio.body.message));
const interno = await call('/admin/connectors/woocommerce', admin, { method: 'POST', body: JSON.stringify({ valori: { site: 'https://127.0.0.1', consumer_key: 'a', consumer_secret: 'b' } }) });
check('Sito interno rifiutato', interno.status === 400, String(interno.body.message));
const sconosciuto = await call('/admin/connectors/inesistente', admin, { method: 'POST', body: JSON.stringify({ valori: {} }) });
check('Servizio inesistente rifiutato', sconosciuto.status === 404, `HTTP ${sconosciuto.status}`);

// L'app sviluppatore si salva una volta su /app (21/11/2026): resta anche scollegando l'account.
const salva = await call('/admin/connectors/demo/app', admin, { method: 'POST', body: JSON.stringify({ valori: { client_id: 'app-di-prova', client_secret: SEGRETO, estraneo: 'x' } }) });
check('Dati applicazione salvati', salva.status === 200, `HTTP ${salva.status}`);
const dopoSalva = await scheda(admin, 'demo');
check("L'app è pronta per il login", dopoSalva.app?.configurata === true && dopoSalva.modo === 'login', `${dopoSalva.app?.configurata}, ${dopoSalva.modo}`);
const risposta = JSON.stringify(await call('/admin/connectors', admin));
check('Il segreto non esce mai dall\'API', !risposta.includes(SEGRETO));
check('Il campo segreto risulta impostato', dopoSalva.app.campi.find((c) => c.chiave === 'client_secret').impostato === true);
const riga = sql("select secret from connector_app where provider='demo'");
check('Il database non contiene il segreto in chiaro', riga.startsWith('v1.') && !riga.includes(SEGRETO) && !riga.includes('app-di-prova'));

const avvio = await call('/admin/connectors/demo/login', admin, { method: 'POST' });
check('Indirizzo di login creato', avvio.status === 200 && avvio.body.indirizzo.includes('/authorize'), `HTTP ${avvio.status}`);
const consenso = await fetch(avvio.body.indirizzo);
const ritorno = /href="([^"]+)"/.exec(await consenso.text())?.[1];
check('Il servizio di prova chiede il consenso', Boolean(ritorno));
const fine = await fetch(ritorno, { redirect: 'manual' });
const dest = fine.headers.get('location') ?? '';
check('Ritorno alla pagina Connettori', fine.status === 302 && dest.includes('/connettori?collegato=demo'), dest);
const collegato = await scheda(admin, 'demo');
check('Servizio collegato con l\'account giusto', collegato.stato === 'collegato' && collegato.account === 'account-di-prova', `${collegato.stato}, ${collegato.account}`);
const riuso = await fetch(ritorno, { redirect: 'manual' });
check('Il ritorno non si può riusare', (riuso.headers.get('location') ?? '').includes('errore=login'));
const falso = await fetch(`${API}/connectors/oauth/callback?code=x&state=falso`, { redirect: 'manual' });
check('Stato falsificato rifiutato', (falso.headers.get('location') ?? '').includes('errore=login'));
const verifica = await call('/admin/connectors/demo/test', admin, { method: 'POST' });
check('Prova del collegamento riuscita', verifica.body.esito?.ok === true && verifica.body.esito.account === 'account-di-prova');
const https = await call('/admin/connectors/instagram/app', admin, { method: 'POST', body: JSON.stringify({ valori: { client_id: 'a', client_secret: 'b' } }) });
const loginIg = await call('/admin/connectors/instagram/login', admin, { method: 'POST' });
check('Instagram chiede HTTPS con un messaggio chiaro', https.status === 200 && loginIg.status >= 400 && /HTTPS/.test(loginIg.body.message), String(loginIg.body.message));
await call('/admin/connectors/instagram/app', admin, { method: 'DELETE' });

const chiaveFalsa = 'sk_test_chiave_finta_per_collaudo';
const stripe = await call('/admin/connectors/stripe', admin, { method: 'POST', body: JSON.stringify({ valori: { secret_key: chiaveFalsa } }) });
check('Stripe reale rifiuta una chiave finta', stripe.body.esito?.ok === false, stripe.body.esito?.errore);
const schedaStripe = await scheda(admin, 'stripe');
check('L\'errore compare sulla scheda senza la chiave', schedaStripe.stato === 'errore' && !JSON.stringify(schedaStripe).includes(chiaveFalsa), schedaStripe.errore);
await call('/admin/connectors/stripe', admin, { method: 'DELETE' });

const scollega = await call('/admin/connectors/demo', admin, { method: 'DELETE' });
check('Scollegamento riuscito', scollega.status === 200 && (await scheda(admin, 'demo')).stato === 'non_collegato');
check('Credenziali rimosse dal database', sql("select count(*) from connector_account where provider='demo'") === '0');
check("L'app sviluppatore resta dopo lo scollegamento", (await scheda(admin, 'demo')).app?.configurata === true);
await call('/admin/connectors/demo/app', admin, { method: 'DELETE' });
check('App rimossa su richiesta', sql("select count(*) from connector_app where provider='demo' and deleted_at is null") === '0');

const ok = results.every(Boolean);
console.log(ok ? `ESITO: connettori operativi (${results.length} controlli)` : 'ESITO: PROBLEMI');
process.exit(ok ? 0 : 1);
