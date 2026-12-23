// Ticket 21 (23/12/2026): le nostre pagine App (Esplora e Collegate, con un collegamento finto), Impostazioni e Aiuto nella
// demo, IT e EN, a pagina intera a 1920/1440/1280/820/390 in outputs/riferimento-t21/nostro/<lingua>/<pagina>-<w>.png, più
// il tema chiaro a 1440 in italiano. Circa un minuto. Il pannello deve già essere su «Dati demo»; ogni richiesta che non è
// GET si ferma qui. Rimette lingua, tema e finestra. Negozio, Team e Avvisi mostrano indirizzi: non si inviano a nessuno.
// Uso: browser_run_code_unsafe con filename; poi controlla-catture.py e affianca.py.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', USCITA = 'outputs/riferimento-t21/nostro';
  const vista = page.viewportSize(), errori = [], mosse = [], esito = { misure: {} };
  const suErrore = e => errori.push('pageerror: ' + e.message);
  const suConsole = m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(`${m.type()}: ${m.text()}`.slice(0, 200)); };
  const ferma = route => (route.request().method() === 'GET' ? route.fallback() : route.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"fermata dalla prova"}' }));
  const PAGINE = [['app', 'apps', '.il-con-consigliata'], ['app-collegate', 'apps/installed', '.il-con-controllo'], ['negozio', 'settings/store', '.formgrid'], ['team', 'settings/team', '[data-il-togli]'], ['avvisi', 'settings/alerts', '.row-set'], ['aspetto', 'settings/appearance', '.row-set'], ['dati', 'settings/data', '.il-imp__attivita li'], ['aiuto', 'help', '.il-aiuto__stato .pill']];
  const apri = async (p, via, sel) => { await p.goto('about:blank'); await p.goto(`${BASE}#/${via}`, { waitUntil: 'domcontentloaded' }); await p.waitForSelector(sel, { timeout: 20000 }); await p.waitForTimeout(1700); };
  const impronta = () => [...document.querySelectorAll('.view .ostat__v, .view .card, .view .row-set, .view .member, .view .tile, .view .il-con-card, .view .faq__item, [role="dialog"]')].slice(0, 60).map(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return [r.left.toFixed(1), r.top.toFixed(1), r.width.toFixed(1), s.opacity, e.className.includes('__v') ? e.innerText : ''].join(); }).join('|');
  let fila = Promise.resolve();
  const scatta = (p, opzioni) => (fila = fila.then(async () => {
    await p.bringToFront();
    // Le foto si caricano quando entrano nella finestra: si aspettano quelle già in vista.
    await p.waitForFunction(() => [...document.images].every(i => { const r = i.getBoundingClientRect(); return i.complete || !r.width || r.bottom < 0 || r.top > innerHeight; }), null, { timeout: 6000 }).catch(() => mosse.push(`foto lente: ${opzioni.path}`));
    let a = null, ok = false;
    for (let i = 0; i < 20 && !ok; i++) { const b = await p.evaluate(impronta); ok = b === a; a = b; if (!ok) await p.waitForTimeout(250); }
    if (!ok) mosse.push(opzioni.path);
    await p.screenshot(opzioni);
  }));
  const misura = () => {
    const nome = e => (typeof e.className === 'string' ? e.className : e.tagName).slice(0, 40);
    const zona = document.querySelector('[role="dialog"]') ?? document.querySelector('.view');
    return {
      largo: document.scrollingElement.scrollWidth > innerWidth + 1,
      fuori: [...new Set([...zona.querySelectorAll('*')].filter(e => { if (e.closest('.table-wrap, .chips, .filters, .seg')) return false; const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map(nome))].slice(0, 5),
      tagliati: [...new Set([...zona.querySelectorAll('.row-set *, .member *, .tile *, .il-con-card *, .il-con-consigliata *, .help-hero *, .il-imp__attivita *, [role="dialog"] *')].filter(e => !e.children.length && e.clientWidth && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible' && e.tagName !== 'INPUT').map(e => `${nome(e)}: ${e.innerText.slice(0, 30)}`))].slice(0, 5),
      tabella: (t => t && t.scrollWidth - t.clientWidth)(document.querySelector('.view .table-wrap')),
    };
  };
  const chiavi = await page.evaluate(() => ({ l: localStorage.getItem('ishtar:lingua'), t: localStorage.getItem('lumelle:theme') }));
  await page.context().route('**/api/**', ferma);
  await page.context().route('**/api/connectors', async route => {
    const d = await (await route.fetch()).json(), uno = { telegram: { stato: 'collegato', ultimo_controllo: '2026-12-23T10:00:00Z' }, shopify: { stato: 'errore', errore: 'Credentials rejected by the service', ultimo_controllo: '2026-12-22T16:20:00Z' } };
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ ...d, connettori: d.connettori.map(c => ({ ...c, ...uno[c.id] })) }) });
  });
  try {
    esito.modalita = await page.evaluate(() => IshtarModuli.modalita);
    if (esito.modalita !== 'demo') return esito;
    for (const lingua of ['it', 'en']) {
      await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
      await Promise.all([[1920, 1080], [1440, 900], [1280, 800], [820, 1180], [390, 844]].map(async ([w, h]) => {
        const p = await page.context().newPage();
        p.on('pageerror', suErrore); p.on('console', suConsole);
        try {
          await p.setViewportSize({ width: w, height: h });
          for (const [nome, via, sel] of PAGINE) {
            await apri(p, via, sel);
            const alto = await p.evaluate(() => document.scrollingElement.scrollHeight);
            await scatta(p, { path: `${USCITA}/${lingua}/${nome}-${w}.png`, fullPage: true, clip: { x: 0, y: 0, width: w, height: Math.min(alto, Math.round(h * 3.5)) } });
            esito.misure[`${lingua}-${nome}-${w}`] = await p.evaluate(misura);
          }
        } finally { await p.close(); }
      }));
    }
    await page.evaluate(() => localStorage.setItem('ishtar:lingua', 'it'));
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const [nome, via, sel] of PAGINE.filter(x => ['app', 'dati', 'aiuto'].includes(x[0]))) { await apri(page, via, sel); if (await page.evaluate(() => document.documentElement.dataset.theme) !== 'light') { await page.click('.ibtn--theme'); await page.waitForTimeout(1300); } esito.tema = await page.evaluate(() => document.documentElement.dataset.theme); await scatta(page, { path: `${USCITA}/it/${nome}-chiaro-1440.png` }); }
    await page.click('.ibtn--theme'); await page.waitForTimeout(900);
  } catch (e) { esito.eccezione = String(e).slice(0, 400); } finally {
    await page.context().unrouteAll({ behavior: 'ignoreErrors' });
    await page.evaluate(({ l, t }) => { for (const [k, v] of [['ishtar:lingua', l], ['lumelle:theme', t]]) v ? localStorage.setItem(k, v) : localStorage.removeItem(k); }, chiavi).catch(() => {});
    if (vista) await page.setViewportSize(vista);
  }
  // Si riportano solo le misure con qualcosa da guardare.
  esito.misure = { fatte: Object.keys(esito.misure).length, daGuardare: Object.fromEntries(Object.entries(esito.misure).filter(([, m]) => m.largo || m.fuori.length || m.tagliati.length || m.tabella > 0)) };
  return { ...esito, mosse, errori: [...new Set(errori)] };
}
