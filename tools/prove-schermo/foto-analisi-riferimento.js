// Ticket 13, passaggio A (23/12/2026): Analytics › Sales e Traffic del riferimento, sola lettura (nessun clic che salvi),
// a 1920/1440/1280/820/390 in outputs/riferimento-t13/riferimento/ (sales-<w>.png, traffic-<w>.png; a 1440 anche
// sales-intera.png e traffic-intera.png). Restituisce i testi a 1440 e l'indirizzo aperto. Uso: browser_run_code_unsafe
// con filename.
async (page) => {
  const USCITA = 'outputs/riferimento-t13/riferimento';
  const BASE = 'https://demo.codeandchill.store/cirrel/#';
  const LARG = [[1440, 900], [1920, 1080], [1280, 800], [820, 1180], [390, 844]];
  const vista = page.viewportSize();
  const testi = {};
  const testo = () => page.evaluate(() => ({ hash: location.hash, testo: (document.querySelector('main') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 3000) }));
  const apri = async via => { await page.goto('about:blank'); await page.goto(`${BASE}${via}`, { waitUntil: 'load' }); await page.waitForTimeout(3000); };
  try {
    for (const [w, h] of LARG) {
      await page.setViewportSize({ width: w, height: h });
      for (const [nome, via] of [['sales', '/analytics/sales'], ['traffic', '/analytics/traffic']]) {
        await apri(via);
        await page.screenshot({ path: `${USCITA}/${nome}-${w}.png` });
        if (w === 1440) { await page.screenshot({ path: `${USCITA}/${nome}-intera.png`, fullPage: true }); testi[nome] = await testo(); }
      }
    }
  } finally {
    if (vista) await page.setViewportSize(vista);
  }
  return testi;
}
