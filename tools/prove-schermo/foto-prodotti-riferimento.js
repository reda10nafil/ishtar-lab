// Ticket 17 (23/12/2026): Products del riferimento (Catalog, Stock, Collections e la scheda di un prodotto), sola lettura:
// si aprono solo le schede, gli elenchi a scelta e un prodotto; nessun pulsante che salvi. Foto a pagina intera a
// 1920/1440/1280/820/390 in outputs/riferimento-t17/riferimento/, una scheda del browser per pagina. Circa 40 secondi.
// Restituisce i testi a 1440 (scheda del prodotto, ordinamento, filtri). Uso: browser_run_code_unsafe con filename.
async (page) => {
  const USCITA = 'outputs/riferimento-t17/riferimento', BASE = 'https://demo.codeandchill.store/cirrel/#';
  const LARG = [[1440, 900], [1920, 1080], [1280, 800], [820, 1180], [390, 844]], esito = {};
  let fila = Promise.resolve();
  const scatta = (p, o) => (fila = fila.then(async () => { await p.bringToFront(); await p.waitForTimeout(350); await p.screenshot(o); }));
  const testo = p => p.evaluate(() => (document.querySelector('main') || document.body).innerText.replace(/\n+/g, ' | '));
  await Promise.all([['catalogo', '/products/catalog'], ['scorte', '/products/catalog'], ['collezioni', '/products/collections']].map(async ([nome, via]) => {
    const p = await page.context().newPage();
    try {
      await p.setViewportSize({ width: 1440, height: 900 });
      await p.goto(BASE + via, { waitUntil: 'domcontentloaded', timeout: 30000 }); await p.waitForTimeout(3500);
      if (nome === 'scorte') { await p.locator('main a, main button').filter({ hasText: /^Stock/ }).first().click({ timeout: 4000 }); await p.waitForTimeout(1500); }
      esito[nome] = { indirizzo: await p.evaluate(() => location.hash), testo: (await testo(p)).slice(0, nome === 'catalogo' ? 600 : 2600), scelte: await p.evaluate(() => [...document.querySelectorAll('select')].map(s => [...s.options].map(o => o.text))) };
      for (const [w, h] of LARG) {
        await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(700);
        await scatta(p, { path: `${USCITA}/${nome}-${w}.png`, fullPage: true });
      }
      if (nome === 'catalogo') {
        await p.setViewportSize({ width: 1440, height: 900 });
        const vie = await p.evaluate(() => [...document.querySelectorAll('main a[href*="products/"]')].map(a => a.getAttribute('href')).filter(h => h.split('/').length > 3));
        esito.vie = vie.slice(0, 5);
        const primo = p.locator('main a[href*="products/"]').filter({ hasText: /\$/ }).first();
        if (await primo.count()) await primo.click({ timeout: 4000 }); else await p.locator('main [class*="tile"], main article, main button:has(img)').first().click({ timeout: 4000 });
        await p.waitForTimeout(1300);
        esito.scheda = { indirizzo: await p.evaluate(() => location.hash), testo: await p.evaluate(() => document.querySelector('[role="dialog"], .drawer')?.innerText.replace(/\n+/g, ' | ').slice(0, 1800) ?? null) };
        for (const [w, h] of [[1440, 1300], [390, 844]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500); await scatta(p, { path: `${USCITA}/scheda-${w}.png` }); }
      }
    } catch (e) { esito[nome + '-errore'] = String(e).slice(0, 250); }
    await p.close();
  }));
  return esito;
}
