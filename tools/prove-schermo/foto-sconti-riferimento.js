// Ticket 19 (23/12/2026): Discounts del riferimento (codici e campagne), sola lettura: si aprono solo le due pagine, nessun
// clic. Foto a pagina intera a 1920/1440/1280/820/390 in outputs/riferimento-t19/riferimento/. Circa 15 secondi.
// Uso: browser_run_code_unsafe con filename; poi affianca.py --rif … --nostro … --pagine codici,campagne.
async (page) => {
  const USCITA = 'outputs/riferimento-t19/riferimento', BASE = 'https://demo.codeandchill.store/cirrel/#', esito = {};
  let fila = Promise.resolve();
  const scatta = (p, o) => (fila = fila.then(async () => { await p.bringToFront(); await p.waitForTimeout(350); await p.screenshot(o); }));
  await Promise.all([['codici', '/discounts'], ['campagne', '/discounts/campaigns']].map(async ([nome, via]) => {
    const p = await page.context().newPage();
    try {
      await p.setViewportSize({ width: 1440, height: 900 });
      await p.goto(BASE + via, { waitUntil: 'domcontentloaded', timeout: 30000 }); await p.waitForTimeout(3500);
      esito[nome] = await p.evaluate(() => [location.hash, (document.querySelector('main') || document.body).innerText.replace(/\n+/g, ' | ').slice(0, 500)]);
      for (const [w, h] of [[1440, 900], [1920, 1080], [1280, 800], [820, 1180], [390, 844]]) {
        await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(700);
        await scatta(p, { path: `${USCITA}/${nome}-${w}.png`, fullPage: true });
      }
    } finally { await p.close(); }
  }));
  return esito;
}
