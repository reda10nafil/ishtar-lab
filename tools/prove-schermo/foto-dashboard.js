// Ticket 13, passaggi B e C (23/12/2026): le nostre Dashboard e Products › Collections nella demo, in IT e EN, a pagina
// intera a 1920/1440/1280/820/390 in outputs/riferimento-t13/nostro/<lingua>/ (home-<w>, collections-<w>), con gli stessi
// nomi di foto-dashboard-riferimento.js. In più, a 1440 in italiano: i cinque intervalli letti uno per uno (assi compresi),
// il suggerimento del grafico, il tema chiaro col pulsante del tema, «Quasi finiti» e il dettaglio di un prodotto venduto
// (ultimi 14 giorni). Le scorte di prova sono una risposta instradata di /api/catalogo: niente arriva al server.
// Il pannello deve già essere su «Dati demo». Rimette lingua, tema e finestra. Uso: browser_run_code_unsafe con filename;
// poi affianca.py (vedi LEGGIMI).
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', USCITA = 'outputs/riferimento-t13/nostro';
  const vista = page.viewportSize(), errori = [], esito = { misure: {} };
  const suErrore = e => errori.push('pageerror: ' + e.message);
  const suConsole = m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(`${m.type()}: ${m.text()}`.slice(0, 200)); };
  page.on('pageerror', suErrore); page.on('console', suConsole);
  const chiavi = await page.evaluate(() => ({ l: localStorage.getItem('ishtar:lingua'), t: localStorage.getItem('lumelle:theme') }));
  const apri = async (via, sel, p = page) => {
    await p.goto('about:blank');
    await p.goto(BASE + '#' + via, { waitUntil: 'domcontentloaded' });
    await p.waitForSelector(sel, { timeout: 20000 });
    await p.waitForTimeout(1900);
  };
  // Una foto alla volta fra tutte le schede, a pagina ferma (testo, ingombri e tratti uguali in due letture a 300 ms): scattate
  // insieme il browser può ripetere i riquadri dell'immagine, scattate presto si vedono numeri e animazioni a metà.
  let fila = Promise.resolve();
  const mosse = [];
  const impronta = () => { const v = document.querySelector('.view'); return v.innerText + [...v.querySelectorAll('.card, .chip, .kpi, .coll, i, path')].map(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return [r.left.toFixed(1), r.top.toFixed(1), r.width.toFixed(1), s.opacity, s.strokeDashoffset].join(); }).join('|'); };
  const scatta = (p, opzioni) => (fila = fila.then(async () => {
    await p.bringToFront();
    let a = null, ferma = false;
    for (let i = 0; i < 20 && !ferma; i++) { const b = await p.evaluate(impronta); ferma = b === a; a = b; if (!ferma) await p.waitForTimeout(300); }
    if (!ferma) mosse.push(opzioni.path);
    await p.screenshot(opzioni);
  }));
  const HOME = ['/home', '.il-cr'], COLL = ['/products/collections', '.colls'];
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await apri(...HOME);
    esito.modalita = await page.evaluate(() => IshtarModuli.modalita);
    if (esito.modalita !== 'demo') return esito;
    const bottoni = page.locator('.hero .seg button');
    esito.intervalli = {};
    for (let i = 0; i < await bottoni.count(); i++) {
      await bottoni.nth(i).click(); await page.waitForTimeout(1300);
      esito.intervalli[(await bottoni.nth(i).innerText()).trim()] = await page.evaluate(() => {
        const g = document.querySelector('.hero .stack-chart');
        return { fig: document.querySelector('.hero__fig').innerText.replace(/\s+/g, ' '), confronto: !document.querySelector('.il-cr__confronto').disabled, grafico: g.innerText.replace(/\s+/g, ' ').slice(0, 200) || g.textContent.slice(0, 200) };
      });
      await page.locator('.hero').screenshot({ path: `${USCITA}/it/hero-${['oggi', '7', '30', '6m', '12m'][i]}-1440.png` });
    }
    await bottoni.nth(2).click(); await page.waitForTimeout(1300);
    const b = await page.locator('.hero .stack-chart').boundingBox();
    await page.mouse.move(b.x + b.width * 0.55, b.y + b.height * 0.5); await page.waitForTimeout(500);
    esito.suggerimento = await page.evaluate(() => document.querySelector('.hero .charttip')?.innerText.replace(/\s+/g, ' '));
    await page.locator('.hero').screenshot({ path: `${USCITA}/it/hero-suggerimento-1440.png` });
    // «Quasi finiti» con scorte sotto il riordino: la lettura del catalogo risponde 3 pezzi, riordino a 5 (barra arancio).
    const rotta = async r => {
      if (r.request().method() !== 'GET') return r.fulfill({ status: 403, contentType: 'application/json', body: '{}' });
      const risposta = await r.fetch(), d = await risposta.json(); const p = d.products.find(x => x.status === 'active'); p.stock = 3; p.reorder = 5;
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
    };
    await page.route('**/api/catalogo', rotta);
    const barra = () => page.evaluate(() => { const l = document.querySelector('.low__row .level'), i = l?.querySelector('i'); return { classe: l?.className, quota: i && i.getBoundingClientRect().width / l.getBoundingClientRect().width, colore: i && getComputedStyle(i).backgroundColor, testo: document.querySelector('.low__row')?.innerText.replace(/\s+/g, ' ') }; });
    await apri(...HOME); await page.waitForTimeout(1500);
    esito.scorte = await barra();
    await page.locator('.card.low').screenshot({ path: `${USCITA}/it/quasi-finiti-1440.png` });
    await page.unroute('**/api/catalogo', rotta);
    await apri(...HOME); await page.waitForTimeout(1000);
    esito.scorteDopo = (await barra()).testo;
    const pid = await page.evaluate(async () => {
      const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js');
      const n = {}; for (const o of k.wt.orders) if (o.t > k.gt() - 14 * 864e5 && o.t <= k.gt()) for (const l of o.lines) if (k.wt.products.some(p => p.id === l.pid)) n[l.pid] = (n[l.pid] || 0) + l.qty;
      return Object.entries(n).sort((a, b) => b[1] - a[1])[0];
    });
    await apri('/products/catalogue/' + pid[0], '.pd__spark, .spark');
    esito.quattordici = { venduti: pid[1], testo: await page.evaluate(() => (document.querySelector('.pd__spark')?.closest('section, .card, div')?.innerText ?? '').replace(/\s+/g, ' ').slice(0, 200)), linea: await page.evaluate(() => document.querySelector('.pd__spark path, .pd__spark svg path')?.getAttribute('d')?.length ?? 0) };
    await scatta(page, { path: `${USCITA}/it/prodotto-14-giorni-1440.png` });
    // Tema chiaro col suo pulsante.
    for (const [nome, v] of [['home', HOME], ['collections', COLL]]) {
      await apri(...v);
      if (await page.evaluate(() => document.documentElement.dataset.theme) !== 'light') { await page.click('.ibtn--theme'); await page.waitForTimeout(1500); }
      await scatta(page, { path: `${USCITA}/it/${nome}-chiaro-1440.png`, fullPage: true });
    }
    await page.click('.ibtn--theme'); await page.waitForTimeout(1200);
    esito.temaDopo = await page.evaluate(() => document.documentElement.dataset.theme);
    for (const lingua of ['it', 'en']) {
      await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
      // Una scheda per larghezza, insieme: stesse attese, un quinto del tempo.
      await Promise.all([[1920, 1080], [1440, 900], [1280, 800], [820, 1180], [390, 844]].map(async ([w, h]) => {
        const p = await page.context().newPage();
        p.on('pageerror', suErrore); p.on('console', suConsole);
        await p.setViewportSize({ width: w, height: h });
        for (const [nome, v] of [['home', HOME], ['collections', COLL]]) {
          await apri(...v, p);
          await scatta(p, { path: `${USCITA}/${lingua}/${nome}-${w}.png`, fullPage: true });
          const m = await p.evaluate(() => ({ largo: document.scrollingElement.scrollWidth > innerWidth + 1, fuori: [...document.querySelectorAll('.il-cr *, .il-cr__obiettivo *, .il-coll__quota *, .il-coll__grafico *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).length }));
          if (m.largo || m.fuori) esito.misure[`${lingua}-${w}-${nome}`] = m;
        }
        await p.close();
      }));
    }
  } catch (e) { esito.eccezione = String(e).slice(0, 400); } finally {
    page.off('pageerror', suErrore); page.off('console', suConsole);
    await page.evaluate(({ l, t }) => { for (const [k, v] of [['ishtar:lingua', l], ['lumelle:theme', t]]) v ? localStorage.setItem(k, v) : localStorage.removeItem(k); }, chiavi).catch(() => {});
    if (vista) await page.setViewportSize(vista);
  }
  return { ...esito, mosse, errori: [...new Set(errori)] };
}
