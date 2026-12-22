// Ticket 11, passaggi B e C (22/12/2026): Orders › Packing board e Orders › Returns del riferimento, sola lettura, a
// 1920/1440/1280/820/390, in outputs/riferimento-t11/riferimento/ (packing-<w>.png, resi-<w>.png, resi-scheda-<w>.png).
// Nessuna scheda viene spostata, nessun pulsante di scrittura premuto: il dettaglio di un reso si apre col clic sulla riga
// e si chiude con Esc. Restituisce i testi delle colonne, di una scheda e della pagina dei resi (a 1440).
// Uso: browser_run_code_unsafe con filename.
async (page) => {
  const USCITA = 'outputs/riferimento-t11/riferimento';
  const LARG = [[1920, 1080], [1440, 900], [1280, 800], [820, 1180], [390, 844]];
  const vista = page.viewportSize();
  const testi = {};
  try {
    for (const [w, h] of LARG) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('about:blank');
      await page.goto('https://demo.codeandchill.store/cirrel/#/orders/packing', { waitUntil: 'load' });
      await page.waitForTimeout(3500);
      await page.screenshot({ path: `${USCITA}/packing-${w}.png` });
      if (w === 1440) {
        testi.packing = await page.evaluate(() => {
          const corsie = [...document.querySelectorAll('.lane, [class*="lane"]')].filter(l => l.querySelector('header, [class*="head"]')).slice(0, 4);
          return {
            colonne: corsie.map(l => (l.querySelector('header, [class*="head"]')?.innerText || '').replace(/\s+/g, ' ')),
            scheda: (document.querySelector('.ocard, [class*="card"] [class*="card"]')?.innerText || '').replace(/\s+/g, ' ').slice(0, 300),
            schedaHtml: (document.querySelector('.ocard')?.outerHTML || '').slice(0, 2500),
            altezze: corsie.map(l => Math.round(l.getBoundingClientRect().height)),
          };
        });
      }
      await page.goto('about:blank');
      await page.goto('https://demo.codeandchill.store/cirrel/#/orders/returns', { waitUntil: 'load' });
      await page.waitForTimeout(3500);
      await page.screenshot({ path: `${USCITA}/resi-${w}.png` });
      if (w === 1440) testi.resi = await page.evaluate(() => (document.querySelector('.view, main')?.innerText || '').replace(/\s+/g, ' ').slice(0, 1500));
      const riga = page.locator('table tbody tr').first();
      if (await riga.count()) {
        await riga.click();
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `${USCITA}/resi-scheda-${w}.png` });
        if (w === 1440) testi.resiScheda = await page.evaluate(() => (document.querySelector('[role=dialog], .drawer, aside')?.innerText || '').replace(/\s+/g, ' ').slice(0, 800));
        await page.keyboard.press('Escape');
      }
    }
  } finally {
    if (vista) await page.setViewportSize(vista);
  }
  return testi;
}
