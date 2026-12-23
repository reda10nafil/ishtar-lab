// Avviatore delle prove a schermo da riga di comando (23/12/2026, ticket 21): lo stesso file che si passa a
// browser_run_code_unsafe, ma in un Chromium nascosto suo, con profilo vuoto, chiuso alla fine. Stampa solo l'esito, così
// più prove possono girare insieme senza toccare il browser del titolare né quello di Playwright MCP.
// Uso, dalla radice del progetto: node tools/prove-schermo/esegui.mjs demo|reale tools/prove-schermo/<file>.js [altri file]
// Più file girano uno dopo l'altro sulla stessa pagina (per esempio chat-finte.js e poi prova-chat.js).
// Per lanciarle tutte e avere un verdetto: tutte.mjs, che usa due variabili d'ambiente. ISHTAR_ESITO=<file> scrive gli
// esiti in JSON; ISHTAR_FOTO=<cartella> vi devia le foto delle prove, così quelle già consegnate in outputs/ non cambiano.
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

const [modo, ...file] = process.argv.slice(2);
if (!['demo', 'reale'].includes(modo) || !file.length) { console.error('Uso: node tools/prove-schermo/esegui.mjs demo|reale <file.js>'); process.exit(2); }
// playwright-core arriva con il server MCP già installato: niente da scaricare.
const npm = join(process.env.APPDATA ?? '', 'npm', 'node_modules');
const base = [join(npm, '@playwright', 'mcp'), npm].find(p => existsSync(join(p, 'package.json')) || existsSync(join(p, 'playwright-core')));
const { chromium } = createRequire(join(base, 'x.js'))('playwright-core');
// Il file comincia con i commenti e poi `async (page) => {…}`: la stessa forma che usa Playwright MCP.
const prove = await Promise.all(file.map(async f => new Function(`return (${(await readFile(f, 'utf8')).replace(/;\s*$/, '')}\n)`)()));
const browser = await chromium.launch({ headless: true });
let uscita = 0;
// Se la prova si ferma, dice quali richieste erano rimaste senza risposta: è la prima cosa da sapere di una pagina che non si carica.
const aperte = new Map();
try {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  page.context().on('request', r => aperte.set(r, Date.now()));
  for (const e of ['requestfinished', 'requestfailed']) page.context().on(e, r => aperte.delete(r));
  if (process.env.ISHTAR_FOTO) {
    const devia = o => (o?.path ? { ...o, path: join(process.env.ISHTAR_FOTO, resolve(o.path).split(sep).slice(-3).join('_')) } : o);
    for (const cosa of [page, page.locator('body')]) {
      const tipo = Object.getPrototypeOf(cosa), scatta = tipo.screenshot;
      tipo.screenshot = function (o) { return scatta.call(this, devia(o)); };
    }
  }
  await page.goto('http://127.0.0.1:4273/ishtar-lab/#/home');
  await page.waitForFunction(() => window.IshtarModuli?.reali?.size >= 20, null, { timeout: 30000 });
  if (modo === 'demo') { await page.evaluate(() => window.IshtarModuli.imposta('demo')); await page.waitForTimeout(1300); await page.reload(); await page.waitForFunction(() => window.IshtarModuli?.modalita === 'demo'); await page.waitForTimeout(800); }
  const esiti = [];
  for (const prova of prove) { esiti.push(await prova(page) ?? null); console.log(JSON.stringify(esiti.at(-1), null, 1)); }
  if (process.env.ISHTAR_ESITO) await writeFile(process.env.ISHTAR_ESITO, JSON.stringify(esiti));
} catch (e) { console.error(String(e.stack ?? e).slice(0, 800)); const ferme = [...aperte].filter(([, t]) => Date.now() - t > 5000).map(([r, t]) => `${r.method()} ${r.url().slice(0, 120)} (${Math.round((Date.now() - t) / 1000)} s)`); if (ferme.length) console.error(`Senza risposta da più di 5 s: ${ferme.slice(-6).join('; ')}`); uscita = 1; } finally { await browser.close(); }
process.exit(uscita);
