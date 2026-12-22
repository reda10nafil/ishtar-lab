// Elenco «cosa manca» (22/12/2026): controllo a schermo delle righe «da verificare» (sezioni 0-3, 5, 10).
// Riferimento in sola lettura (apre la scheda di un ordine e di una fattura, nient'altro); Ishtar Lab in «Dati demo»
// (nessun trascinamento: animazione ed evidenziazione della board restano da guardare in T11). Per browser_run_code_unsafe (`filename`).
// Catture in outputs/riferimento-elenco/verifiche/; torna su «Dati reali» e rimette la finestra.
async (page) => {
  const RIF = 'https://demo.codeandchill.store/cirrel/#/';
  const NOI = 'http://127.0.0.1:4273/ishtar-lab/#/';
  const USCITA = 'outputs/riferimento-elenco/verifiche';
  const vista = page.viewportSize();
  const r = { rif: {}, noi: {} };
  const apri = async (url, attesa = 2500) => { await page.goto('about:blank'); await page.goto(url, { waitUntil: 'load' }); await page.waitForTimeout(attesa); };
  const testo = s => (s || '').trim().replace(/\s+/g, ' ');
  const tabella = () => page.evaluate(() => {
    const t = document.querySelector('main table');
    if (!t) return null;
    const th = [...t.querySelectorAll('thead th')].map(h => ({ t: h.textContent.trim().replace(/\s+/g, ' '), sort: h.getAttribute('aria-sort') || (h.querySelector('button') ? 'pulsante' : '') }));
    const riga = [...(t.querySelector('tbody tr')?.querySelectorAll('td') || [])].map(td => td.textContent.trim().replace(/\s+/g, ' ').slice(0, 40));
    return { th, riga };
  });
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    // ---------- Riferimento ----------
    await apri(RIF + 'orders');
    r.rif.ordini = await tabella();
    r.rif.schedeOrdini = await page.evaluate(() => [...document.querySelectorAll('main a[href^="#/orders/"]')].slice(0, 4).map(a => a.getAttribute('href') + ' | ' + a.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)));
    const primo = page.locator('main tbody tr').first();
    if (await primo.count()) {
      await primo.click(); await page.waitForTimeout(1000);
      r.rif.urlOrdine = page.url();
      r.rif.ordineCliente = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"] a, aside a')].map(a => a.getAttribute('href') + ' | ' + a.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)).slice(0, 6));
      await page.screenshot({ path: `${USCITA}/rif-scheda-ordine-1440.png` });
      await page.keyboard.press('Escape');
    }
    await apri(RIF + 'invoices');
    const fattura = page.locator('main tbody tr').first();
    if (await fattura.count()) { await fattura.click(); await page.waitForTimeout(1000); r.rif.urlFattura = page.url(); await page.keyboard.press('Escape'); }
    r.rif.menu = await page.evaluate(() => [...document.querySelectorAll('nav a[href^="#/"], aside a[href^="#/"]')].map(a => a.textContent.trim().replace(/\s+/g, ' ')).filter(t => /\d$/.test(t)).slice(0, 12));
    // ---------- Ishtar Lab, demo ----------
    await apri(NOI + 'home', 3500);
    await page.evaluate(() => window.IshtarModuli.imposta('reale')); await page.waitForTimeout(2500);
    await page.evaluate(() => window.IshtarModuli.imposta('demo')); await page.waitForTimeout(1500);
    await apri(NOI + 'home', 3000);
    r.noi.home = await page.evaluate(() => [...document.querySelectorAll('main a[href^="#/"]')].map(a => a.getAttribute('href') + ' | ' + a.textContent.trim().replace(/\s+/g, ' ').slice(0, 34)).filter((v, i, s) => s.indexOf(v) === i).slice(0, 30));
    r.noi.homePulsanti = await page.evaluate(() => [...document.querySelectorAll('main button')].map(b => b.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)).filter(Boolean).slice(0, 40));
    r.noi.menu = await page.evaluate(() => [...document.querySelectorAll('nav a[href^="#/"], aside a[href^="#/"]')].map(a => a.textContent.trim().replace(/\s+/g, ' ')).filter(t => /\d$/.test(t)).slice(0, 12));
    await page.screenshot({ path: `${USCITA}/noi-home-1440.png`, fullPage: true });
    await apri(NOI + 'orders/all');
    r.noi.ordini = await tabella();
    r.noi.schedeOrdini = await page.evaluate(() => [...document.querySelectorAll('main [role="tab"], main a[href^="#/orders/"]')].slice(0, 6).map(a => a.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)));
    const intest = page.locator('main thead th button').first();
    r.noi.intestazioniPulsante = await page.locator('main thead th button').count();
    const riga = page.locator('main tbody tr').first();
    if (await riga.count()) {
      await riga.click(); await page.waitForTimeout(1200);
      r.noi.urlOrdine = page.url();
      r.noi.ordineCliente = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"] a, [role="dialog"] button, .sheet a, .sheet button')].map(a => a.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)).filter(Boolean).slice(0, 14));
      await page.screenshot({ path: `${USCITA}/noi-scheda-ordine-1440.png` });
      await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    }
    await apri(NOI + 'orders/packing', 3000);
    r.noi.board = await page.evaluate(() => [...document.querySelectorAll('main [data-corsia], main .kb-col, main section')].slice(0, 6).map(c => ({ testa: c.querySelector('h2,h3,header,.kb-head')?.textContent.trim().replace(/\s+/g, ' ').slice(0, 50), schede: c.querySelectorAll('[draggable="true"]').length })));
    r.noi.boardCss = await page.evaluate(() => {
      const regole = [];
      for (const f of document.styleSheets) { try { for (const x of f.cssRules) { const s = x.cssText; if (/(drag|drop|sopra|over)/i.test(x.selectorText || '') && /transition|animation|background|outline|box-shadow/.test(s)) regole.push(s.slice(0, 160)); } } catch { /* altra origine */ } }
      return regole.slice(0, 10);
    });
    await page.screenshot({ path: `${USCITA}/noi-board-1440.png` });
    await apri(NOI + 'products/catalogue', 3000);
    const prodotto = page.locator('main a[href*="/products/catalogue/"]').first();
    if (await prodotto.count()) {
      await prodotto.click(); await page.waitForTimeout(1500);
      r.noi.dettaglioProdotto = await page.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"], .sheet, aside')].pop(); return d ? { testo: d.innerText.replace(/\n+/g, ' | ').slice(0, 700), svg: d.querySelectorAll('svg path, svg rect, canvas').length } : null; });
      await page.screenshot({ path: `${USCITA}/noi-dettaglio-prodotto-1440.png` });
      await page.keyboard.press('Escape');
    }
    await apri(NOI + 'invoices', 3000);
    const f = page.locator('main tbody tr').first();
    if (await f.count()) { await f.click(); await page.waitForTimeout(1200); r.noi.urlFattura = page.url(); await page.screenshot({ path: `${USCITA}/noi-fattura-1440.png` }); await page.keyboard.press('Escape'); }
  } finally {
    await page.evaluate(() => window.IshtarModuli?.imposta('reale')).catch(() => {});
    await page.waitForTimeout(1500);
    if (vista) await page.setViewportSize(vista);
  }
  return r;
}
