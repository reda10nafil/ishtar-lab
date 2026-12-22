// Ticket 11, passaggio A (22/12/2026): Orders › All orders del riferimento e la scheda del primo ordine, sola lettura
// (si apre la scheda con un clic sulla riga e si chiude con Esc), a 1920/1440/1280/820/390, in
// outputs/riferimento-t11/riferimento/ (ordini-<w>.png, ordini-scheda-<w>.png). Uso: browser_run_code_unsafe con filename.
async (page) => {
  const USCITA = 'outputs/riferimento-t11/riferimento';
  const LARG = [[1920, 1080], [1440, 900], [1280, 800], [820, 1180], [390, 844]];
  const vista = page.viewportSize();
  const misure = {};
  try {
    for (const [w, h] of LARG) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('about:blank');
      await page.goto('https://demo.codeandchill.store/cirrel/#/orders/all', { waitUntil: 'load' });
      await page.waitForTimeout(3500);
      await page.screenshot({ path: `${USCITA}/ordini-${w}.png` });
      const riga = page.locator('table tbody tr').first();
      if (await riga.count()) {
        await riga.click();
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `${USCITA}/ordini-scheda-${w}.png` });
        misure[w] = await page.evaluate(() => document.querySelector('[role=dialog], .drawer, aside')?.innerText.replace(/\s+/g, ' ').slice(0, 600));
        await page.keyboard.press('Escape');
      }
    }
  } finally {
    if (vista) await page.setViewportSize(vista);
  }
  return misure;
}
