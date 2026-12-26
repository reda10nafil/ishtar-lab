// Confronto automatico delle catture (piani, ticket 02, 23/12/2026): dice da solo se una pagina è cambiata d'aspetto.
// Cinque viste (Dashboard, catalogo, tabella degli ordini, scheda di un ordine, finestra) × tema scuro e chiaro × 1440 e 390,
// in «Dati demo», italiano. Ogni volta uguali: ora ferma, contatori fermi, catalogo inventato, immagini esterne sostituite.
// Le catture di riferimento stanno solo su questo PC, in outputs/catture-riferimento/ (il repository è pubblico).
// Uso, dalla radice:
//   node tools/prove-schermo/catture.mjs             confronta; esce con 1 se qualcosa è cambiato o manca il riferimento
//   node tools/prove-schermo/catture.mjs --accetta [vista …]   dopo un cambiamento voluto e guardato, aggiorna il riferimento
//   node tools/prove-schermo/catture.mjs --prova     cambia lo stile di una sola vista nel browser e pretende di trovarla
// Quando una vista è cambiata, in outputs/catture-differenze/ c'è prima | dopo | punti cambiati.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { catalogoFinto } from './catalogo-finto.mjs';
import { diversita, giudizio } from './confronto.mjs';
import { cromo, PANNELLO } from './browser.mjs';

const RIF = 'outputs/catture-riferimento', DIFF = 'outputs/catture-differenze';
const argomenti = process.argv.slice(2), accetta = argomenti.includes('--accetta'), prova = argomenti.includes('--prova');
const solo = argomenti.filter(a => !a.startsWith('--'));
const apri = via => async p => { await p.goto(`${PANNELLO}#/${via}`); await p.waitForSelector('.view', { timeout: 20000 }); };
const VISTE = {
  dashboard: apri('home'),
  catalogo: apri('products/catalogue'),
  ordini: apri('orders/all'),
  'scheda-ordine': async p => { await apri('orders/all/4138')(p); await p.waitForSelector('.drawer', { timeout: 20000 }); },
  finestra: async p => { await apri('discounts/codes')(p); await p.locator('.top button, .view button', { hasText: 'Nuovo codice' }).first().click(); await p.waitForSelector('dialog[open], .modal', { timeout: 10000 }); },
};
const SCENE = ['dark', 'light'].flatMap(tema => [[1440, 900], [390, 844]].flatMap(([w, h]) => Object.keys(VISTE).map(vista => ({ nome: `${vista}-${w}-${tema}`, vista, w, h, tema }))));
const SEGNAPOSTO = '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#777"/></svg>';

const browser = await cromo();
const contesto = async (opzioni, tema) => {
  const c = await browser.newContext({ reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'it-IT', timezoneId: 'Europe/Rome', ...opzioni });
  // Una sola regola per tutto: niente scritture, niente dati del negozio, niente rete esterna.
  await c.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.protocol === 'data:' || u.protocol === 'blob:') return r.continue();
    if (u.origin !== new URL(PANNELLO).origin) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: SEGNAPOSTO });
    if (!u.pathname.startsWith('/api/')) return r.continue();
    if (r.request().method() !== 'GET') return r.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"fermata dal confronto"}' });
    if (u.pathname === '/api/catalogo') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(catalogoFinto()) });
    return r.continue();
  });
  // Contatori che battono ogni pochi secondi (visitatori simulati): fermi. L'ora: sempre la stessa.
  // L'orologio di Playwright (page.clock, sotto) si installa dopo questo script e rimette il suo setInterval con
  // un'assegnazione: con un'assegnazione anche qui il blocco spariva e il contatore batteva, di più col PC carico
  // (ticket 07). Il filtro sta in un accessore e resta davanti a qualunque setInterval arrivi dopo.
  await c.addInitScript(t => {
    let sotto = window.setInterval;
    const filtro = function (f, ms, ...a) { return ms >= 2000 ? 0 : sotto.call(this ?? window, f, ms, ...a); };
    Object.defineProperty(window, 'setInterval', { configurable: true, get: () => filtro, set: v => { if (v !== filtro) sotto = v; } });
    if (t) localStorage.setItem('lumelle:theme', JSON.stringify(t));
  }, tema);
  return c;
};
const pagina = async c => { const p = await c.newPage(); await p.clock.setFixedTime(new Date('2026-12-23T11:00:00Z')); return p; };

let codice = 1;
try {
  // Un profilo in «Dati demo», preparato come farebbe una persona, poi copiato in ogni contesto.
  const c0 = await contesto({ viewport: { width: 1440, height: 900 } });
  const p0 = await pagina(c0);
  await p0.goto(`${PANNELLO}#/home`);
  await p0.waitForFunction(() => window.IshtarModuli?.reali?.size >= 20, null, { timeout: 30000 });
  await p0.evaluate(() => window.IshtarModuli.imposta('demo')); await p0.waitForTimeout(1300);
  await p0.evaluate(() => localStorage.setItem('ishtar:lingua', 'it'));
  const profilo = await c0.storageState(); await c0.close();

  const foto = {}, esiti = {};
  const scene = solo.length ? SCENE.filter(s => solo.some(x => s.nome.startsWith(x))) : SCENE;
  if (!scene.length) throw new Error(`Nessuna vista con questo nome. Ci sono: ${Object.keys(VISTE).join(', ')}`);
  const gruppi = Object.values(Object.groupBy(scene, s => `${s.w}-${s.tema}`));
  await Promise.all(gruppi.map(async g => {
    const c = await contesto({ viewport: { width: g[0].w, height: g[0].h }, storageState: profilo }, g[0].tema);
    for (const s of g) {
      const p = await pagina(c);
      try {
        await VISTE[s.vista](p);
        await p.waitForFunction(() => window.IshtarModuli?.modalita === 'demo', null, { timeout: 15000 });
        if (prova && s.nome === 'catalogo-1440-dark') await p.addStyleTag({ content: '.view h1, .view .card, .view table { letter-spacing: .04em !important }' });
        await p.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important }' });
        await p.evaluate(() => document.fonts.ready);
        await p.mouse.move(0, 0); await p.waitForTimeout(1500);
        foto[s.nome] = await p.screenshot();
      } catch (e) { esiti[s.nome] = { errore: String(e.message ?? e).split('\n')[0].slice(0, 200) }; }
      await p.close();
    }
    await c.close();
  }));

  if (accetta) {
    if (Object.keys(esiti).length) throw new Error(`Riferimento non aggiornato: ${JSON.stringify(esiti)}`);
    await mkdir(RIF, { recursive: true });
    for (const [nome, png] of Object.entries(foto)) await writeFile(`${RIF}/${nome}.png`, png);
    await writeFile(`${RIF}/browser.txt`, browser.version());
    console.log(`Riferimento aggiornato: ${Object.keys(foto).length} catture. Browser ${browser.version()}`);
    codice = 0;
  } else {
    // Le due immagini si leggono nel browser: nessuna libreria in più.
    const banco = await (await browser.newContext()).newPage();
    await rm(DIFF, { recursive: true, force: true });
    for (const [nome, png] of Object.entries(foto)) {
      const rif = `${RIF}/${nome}.png`;
      if (!existsSync(rif)) { esiti[nome] = { senza: true }; continue; }
      const r = await banco.evaluate(async ([prima, dopo, codiceDiversita]) => {
        const leggi = async b64 => { const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob()); const t = new OffscreenCanvas(i.width, i.height), x = t.getContext('2d'); x.drawImage(i, 0, 0); return { t, w: i.width, h: i.height, d: x.getImageData(0, 0, i.width, i.height).data }; };
        const a = await leggi(prima), b = await leggi(dopo);
        if (a.w !== b.w || a.h !== b.h) return { misure: 'cambiate' };
        const esito = (0, eval)(`(${codiceDiversita})`)(a.d, b.d, a.w);
        if (!esito.punti) return esito;
        const t = document.createElement('canvas'); t.width = a.w * 3 + 40; t.height = a.h; const x = t.getContext('2d');
        x.fillStyle = '#d33'; x.fillRect(0, 0, t.width, t.height); x.drawImage(a.t, 0, 0); x.drawImage(b.t, a.w + 20, 0); x.drawImage(b.t, a.w * 2 + 40, 0);
        x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(a.w * 2 + 40, 0, a.w, a.h);
        x.fillStyle = '#ff3b3b'; for (let i = 0; i < a.d.length; i += 4) if ([0, 1, 2].some(k => Math.abs(a.d[i + k] - b.d[i + k]) > 16)) x.fillRect(a.w * 2 + 40 + (i / 4) % a.w, Math.floor(i / 4 / a.w), 1, 1);
        return { ...esito, immagine: t.toDataURL('image/png').split(',')[1] };
      }, [(await readFile(rif)).toString('base64'), png.toString('base64'), String(diversita)]);
      if (r.immagine) { await mkdir(DIFF, { recursive: true }); await writeFile(`${DIFF}/${nome}.png`, Buffer.from(r.immagine, 'base64')); delete r.immagine; }
      esiti[nome] = r;
    }
    const v = giudizio(scene.map(s => s.nome), esiti);
    const fatto = existsSync(`${RIF}/browser.txt`) ? await readFile(`${RIF}/browser.txt`, 'utf8') : null;
    if (prova) {
      const giusto = v.cambiate.length === 1 && v.cambiate[0] === 'catalogo-1440-dark' && !v.nonAperte.length && !v.senzaRiferimento.length;
      console.log(JSON.stringify({ prova: giusto ? 'trovata solo la vista cambiata' : 'NON VALIDA', ...v, uguali: v.uguali.length }, null, 1));
      codice = giusto ? 0 : 1;
    } else {
      console.log(JSON.stringify({ stato: v.stato, uguali: v.uguali.length, su: scene.length, ...(v.stato === 'uguali' ? {} : { cambiate: v.cambiate.map(n => [n, esiti[n]]), senzaRiferimento: v.senzaRiferimento, nonAperte: v.nonAperte.map(n => [n, esiti[n]?.errore]) }), ...(fatto && fatto !== browser.version() ? { attenzione: `riferimento fatto con il browser ${fatto}, ora ${browser.version()}: guardare le differenze e poi --accetta` } : {}) }, null, 1));
      codice = v.stato === 'uguali' ? 0 : 1;
    }
  }
  if (process.env.ISHTAR_ESITO) await writeFile(process.env.ISHTAR_ESITO, JSON.stringify([giudizio(scene.map(s => s.nome), esiti)]));
} catch (e) { console.error(String(e.stack ?? e).slice(0, 800)); } finally { await browser.close(); }
process.exit(codice);
