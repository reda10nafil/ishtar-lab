// Ticket 16 (23/12/2026): la nostra Dashboard nella demo, IT e EN, a pagina intera a 1920/1440/1280/820/390 in
// outputs/riferimento-t16/nostro/<lingua>/home-<w>.png, più il tema chiaro a 1440 in italiano. Circa 40 secondi: una
// scheda per larghezza, una foto alla volta a pagina ferma. Il pannello deve già essere su «Dati demo». Rimette lingua,
// tema e finestra. Uso: browser_run_code_unsafe con filename; poi controlla-catture.py e affianca.py (vedi LEGGIMI).
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', USCITA = 'outputs/riferimento-t16/nostro';
  const vista = page.viewportSize(), errori = [], mosse = [], esito = { misure: {} };
  const suErrore = e => errori.push('pageerror: ' + e.message);
  const suConsole = m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(`${m.type()}: ${m.text()}`.slice(0, 200)); };
  const apri = async p => {
    await p.goto('about:blank');
    await p.goto(BASE + '#/home', { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.il-cr__ultimi', { timeout: 20000 });
    await p.waitForTimeout(1900);
  };
  // Il numero dei visitatori della demo cambia ogni pochi secondi: resta fuori dall'impronta.
  const impronta = () => { const v = document.querySelector('.view'); return v.innerText.replace(document.querySelector('.il-cr__adesso')?.innerText ?? '', '') + [...v.querySelectorAll('.card, .chip, .kpi, .hero path')].map(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return [r.left.toFixed(1), r.top.toFixed(1), r.width.toFixed(1), s.opacity, s.strokeDashoffset].join(); }).join('|'); };
  let fila = Promise.resolve();
  const scatta = (p, opzioni) => (fila = fila.then(async () => {
    await p.bringToFront();
    let a = null, ferma = false;
    for (let i = 0; i < 20 && !ferma; i++) { const b = await p.evaluate(impronta); ferma = b === a; a = b; if (!ferma) await p.waitForTimeout(300); }
    if (!ferma) mosse.push(opzioni.path);
    await p.screenshot(opzioni);
  }));
  const chiavi = await page.evaluate(() => ({ l: localStorage.getItem('ishtar:lingua'), t: localStorage.getItem('lumelle:theme') }));
  page.on('pageerror', suErrore); page.on('console', suConsole);
  try {
    esito.modalita = await page.evaluate(() => IshtarModuli.modalita);
    if (esito.modalita !== 'demo') return esito;
    for (const lingua of ['it', 'en']) {
      await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
      await Promise.all([[1920, 1080], [1440, 900], [1280, 800], [820, 1180], [390, 844]].map(async ([w, h]) => {
        const p = await page.context().newPage();
        p.on('pageerror', suErrore); p.on('console', suConsole);
        await p.setViewportSize({ width: w, height: h });
        await apri(p);
        await scatta(p, { path: `${USCITA}/${lingua}/home-${w}.png`, fullPage: true });
        const m = await p.evaluate(() => ({
          largo: document.scrollingElement.scrollWidth > innerWidth + 1,
          // Fuori dalla finestra, o testo tagliato dentro una scheda (le tabelle che scorrono da sole non contano).
          fuori: [...document.querySelectorAll('.home__grid *')].filter(e => { if (e.closest('.table-wrap')) return false; const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map(e => e.className).slice(0, 4),
          tagliati: [...document.querySelectorAll('.il-cr__cima *, .il-cr__adesso *, .il-cr__obiettivo *, .queue *, .best *, .low *')].filter(e => e.children.length === 0 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible' && e.clientWidth).map(e => e.innerText.slice(0, 40)).slice(0, 6),
          tabella: (t => t && t.scrollWidth - t.clientWidth)(document.querySelector('.il-cr__ultimi .table-wrap')),
          kpi: Math.round(document.querySelector('.home__kpis').getBoundingClientRect().bottom + scrollY), alto: innerHeight,
        }));
        esito.misure[`${lingua}-${w}`] = m;
        await p.close();
      }));
    }
    await page.evaluate(() => localStorage.setItem('ishtar:lingua', 'it'));
    await page.setViewportSize({ width: 1440, height: 900 });
    await apri(page);
    if (await page.evaluate(() => document.documentElement.dataset.theme) !== 'light') { await page.click('.ibtn--theme'); await page.waitForTimeout(1500); }
    await scatta(page, { path: `${USCITA}/it/home-chiaro-1440.png`, fullPage: true });
    await page.click('.ibtn--theme'); await page.waitForTimeout(900);
  } catch (e) { esito.eccezione = String(e).slice(0, 400); } finally {
    page.off('pageerror', suErrore); page.off('console', suConsole);
    await page.evaluate(({ l, t }) => { for (const [k, v] of [['ishtar:lingua', l], ['lumelle:theme', t]]) v ? localStorage.setItem(k, v) : localStorage.removeItem(k); }, chiavi).catch(() => {});
    if (vista) await page.setViewportSize(vista);
  }
  return { ...esito, mosse, errori: [...new Set(errori)] };
}
