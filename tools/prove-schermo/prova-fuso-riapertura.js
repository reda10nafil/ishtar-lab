// Piani, ticket 07 (26/12/2026, UX-06): la pagina si riapre quando il fuso del negozio cambia, e solo quando serve.
// Due browser nuovi, ognuno con il suo profilo vuoto e l'orologio di Roma.
// Demo: Impostazioni › Negozio, fuso da Roma a New York e «Salva». La pagina si riapre una volta sola, scrive
// `ishtar:fuso-demo` (non quello dei dati reali) e dopo la riapertura conta nel fuso nuovo; 4 secondi dopo non si è
// riaperta di nuovo.
// Dati reali: lo stesso cambio, ma il server rifiuta il salvataggio (503, che la prova trattiene 2,5 s). Mentre il
// salvataggio è in corso uscire chiederebbe conferma: è il controllo che dice che la prova sa vederla. Finito il tentativo
// la pagina non si riapre, `ishtar:fuso-reale` resta vuoto, l'avviso dice che non è salvato, il pannello e il campo del
// modulo tornano al fuso del database (il campo prima restava su New York: bundle-p07.mjs) e uscire non chiede niente.
// Nessuna scrittura arriva al server: ogni richiesta non GET è fermata e registrata; il fuso nel database si legge prima e dopo.
// Lancio: node tools/prove-schermo/esegui.mjs reale tools/prove-schermo/prova-fuso-riapertura.js
async (page) => {
  const BASE = 'http://127.0.0.1:4273', NY = 'America/New_York', DUBAI = 'Asia/Dubai', ROMA = 'Europe/Rome';
  const fermate = [], errori = [], contesti = [];
  const fusoDb = async () => (await (await page.request.get(`${BASE}/api/m/impostazioni`, { headers: { 'X-Ishtar-Local': '1' } })).json()).negozio?.fuso ?? null;
  const attendi = async (cond, ms) => {
    const fine = Date.now() + ms;
    while (Date.now() < fine) { if (await cond()) return true; await new Promise(r => setTimeout(r, 200)); }
    return false;
  };
  // Uscita provata senza uscire: un beforeunload annullabile. Chi vuole la conferma lo annulla (moduli.js, catalogo.js, chat.js).
  const chiedeConferma = p => p.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; });
  const leggi = p => p.evaluate(() => ({
    fuso: globalThis.__ilFuso, modalita: window.IshtarModuli?.modalita,
    salvatoDemo: localStorage.getItem('ishtar:fuso-demo'), salvatoReale: localStorage.getItem('ishtar:fuso-reale'),
    riaperto: sessionStorage.getItem('ishtar:fuso-riaperto'), diverso: window.IshtarModuli?.fusoDiverso?.() ?? null,
    campo: [...document.querySelectorAll('label.field')].find(l => /Fuso orario/.test(l.innerText))?.querySelector('select')?.value ?? null,
    inCorso: Boolean(window.IshtarModuli?.inCorso), timer: Boolean(window.IshtarModuli?.timer),
    avvisi: window.__avvisi ?? [],
  }));
  const pronta = (p, modo) => p.waitForFunction(m => window.IshtarModuli?.modalita === m && (m === 'demo' || window.IshtarModuli.reali?.has('settings'))
    && [...document.querySelectorAll('label.field')].some(l => /Fuso orario/.test(l.innerText)), modo, { timeout: 45000 });

  async function apri(nome, modo, atteso, trattieni = false) {
    const ctx = await page.context().browser().newContext({ viewport: { width: 1440, height: 900 }, timezoneId: ROMA, locale: 'it-IT' });
    contesti.push(ctx);
    let arrivato = () => {};
    const arrivo = new Promise(r => { arrivato = r; });
    await ctx.route('**/api/**', async r => {
      const q = r.request(), u = new URL(q.url());
      if (q.method() === 'GET') return r.continue();
      fermate.push(`${nome}: ${q.method()} ${u.pathname}`);
      if (trattieni && u.pathname === '/api/m/impostazioni/negozio') { arrivato(); await new Promise(x => setTimeout(x, 2500)); }
      return r.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'fermata dalla prova' }) });
    });
    // Gli avvisi spariscono dopo qualche secondo: si annotano tutti quando compaiono.
    await ctx.addInitScript(() => {
      window.__avvisi = [];
      const guarda = n => { if (n.nodeType !== 1) return; for (const e of [n, ...n.querySelectorAll('.toast')]) if (e.matches('.toast')) window.__avvisi.push(e.textContent.replace(/\s+/g, ' ').trim()); };
      new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(guarda))).observe(document, { childList: true, subtree: true });
    });
    const p = await ctx.newPage();
    p.on('pageerror', e => errori.push(`${nome}: ${String(e).slice(0, 200)}`));
    p.on('console', m => { if (m.type() === 'error') errori.push(`${nome}: ${m.text().slice(0, 200)}`); });
    const dialoghi = [];
    p.on('dialog', d => { dialoghi.push(d.type()); d.accept().catch(() => {}); });
    // Pagina dello stesso indirizzo senza il pannello: la modalità si sceglie prima che il pannello parta.
    await p.goto(`${BASE}/ishtar-lab/moduli/moduli.css`);
    await p.evaluate(m => localStorage.setItem('ishtar:modalita-dati', m), modo);
    const conta = { aperture: 0 };
    p.on('load', () => { conta.aperture++; });
    await p.goto(`${BASE}/ishtar-lab/#/settings/store`);
    await pronta(p, modo);
    // Con il negozio su un fuso diverso da Roma il primo giro si riapre da sé una volta: si aspetta che sia finito.
    await attendi(async () => { try { return await p.evaluate(f => globalThis.__ilFuso === f, atteso); } catch { return false; } }, 45000);
    await pronta(p, modo);
    await p.waitForTimeout(1500);
    return { p, conta, dialoghi, arrivo };
  }
  const salva = async (p, fuso) => {
    await p.locator('label.field', { hasText: 'Fuso orario' }).locator('select').selectOption(fuso);
    await p.waitForTimeout(250);
    await p.locator('button', { hasText: /^Salva/ }).first().click();
  };

  const esito = { dbPrima: await fusoDb() };
  try {
    {
      const { p, conta } = await apri('demo', 'demo', ROMA);
      esito.demoPrima = { ...(await leggi(p)), aperture: conta.aperture };
      await salva(p, NY);
      esito.demoRiaperta = await attendi(() => conta.aperture >= 2, 15000);
      await pronta(p, 'demo');
      await p.waitForTimeout(4000); // una seconda riapertura arriverebbe qui
      esito.demo = { ...(await leggi(p)), aperture: conta.aperture };
      await p.screenshot({ path: 'outputs/prove-07/fuso-riapertura-demo.png' });
    }
    {
      // Il fuso scelto è sempre diverso da quello del database (New York, o Dubai se il negozio è già a New York).
      esito.nuovo = esito.dbPrima === NY ? DUBAI : NY;
      const { p, conta, dialoghi, arrivo } = await apri('reale', 'reale', esito.dbPrima ?? ROMA, true);
      esito.realePrima = { ...(await leggi(p)), aperture: conta.aperture };
      await salva(p, esito.nuovo);
      esito.arrivato = await Promise.race([arrivo.then(() => true), new Promise(r => setTimeout(() => r(false), 10000))]);
      esito.durante = { conferma: await chiedeConferma(p), ...(await leggi(p)) };
      await attendi(async () => { const x = await leggi(p); return !x.inCorso && !x.timer; }, 15000);
      await p.waitForTimeout(4000); // il controllo del fuso parte 1,5 s dopo «Salva»: una riapertura arriverebbe qui
      esito.reale = { ...(await leggi(p)), aperture: conta.aperture, conferma: await chiedeConferma(p) };
      await p.screenshot({ path: 'outputs/prove-07/fuso-riapertura-reale.png' });
      // Uscita vera: con una richiesta di conferma il browser aprirebbe una finestra, che la prova conta e accetta.
      await p.evaluate(() => { location.href = '/ishtar-lab/moduli/moduli.css'; });
      esito.uscita = await attendi(() => p.url().endsWith('/ishtar-lab/moduli/moduli.css'), 8000);
      esito.dialoghi = dialoghi;
    }
  } finally {
    for (const ctx of contesti) { await ctx.unrouteAll({ behavior: 'ignoreErrors' }); await ctx.close(); }
  }
  esito.dbDopo = await fusoDb();
  return { esito, fermate, errori };
}
