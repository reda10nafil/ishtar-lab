// Ticket 11, passaggio A (22/12/2026): Orders › All orders e scheda di un ordine in IT e EN a 1920/1440/1280/820/390,
// in «Dati demo», in outputs/riferimento-t11/nostro/<lingua>/ (ordini-<w>.png, ordini-scheda-<w>.png). La scheda è il
// primo ordine online spedito o preparato (tappe a metà). Misura lo scorrimento orizzontale della pagina. Rimette
// `ishtar:lingua` e la finestra. Poi affianca.py (vedi LEGGIMI). Uso: browser_run_code_unsafe con filename.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  const USCITA = 'outputs/riferimento-t11/nostro';
  const LARG = [[1920, 1080], [1440, 900], [1280, 800], [820, 1180], [390, 844]];
  const vista = page.viewportSize();
  const linguaPrima = await page.evaluate(() => localStorage.getItem('ishtar:lingua'));
  const errori = [], misure = {};
  page.on('pageerror', e => errori.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errori.push('error: ' + m.text()); });
  try {
    for (const lingua of ['it', 'en']) {
      await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
      for (const [w, h] of LARG) {
        await page.setViewportSize({ width: w, height: h });
        await page.goto('about:blank');
        await page.goto(BASE + '#/orders/all', { waitUntil: 'load' });
        await page.waitForTimeout(2500);
        await page.evaluate(() => document.activeElement?.blur());
        await page.screenshot({ path: `${USCITA}/${lingua}/ordini-${w}.png` });
        const id = await page.evaluate(async () => {
          const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js');
          return k.wt.orders.slice().sort((a, b) => b.t - a.t).find(o => o.channel === 'online' && ['shipped', 'packed'].includes(o.fulfil) && o.t <= k.gt())?.id;
        });
        misure[`${lingua}-${w}`] = await page.evaluate(() => ({ orizzontale: document.scrollingElement.scrollWidth > innerWidth + 1, righe: document.querySelectorAll('.orders-table tbody tr').length }));
        await page.evaluate(x => { location.hash = `#/orders/all/${x}`; }, id);
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `${USCITA}/${lingua}/ordini-scheda-${w}.png` });
        misure[`${lingua}-${w}`].scheda = id;
        await page.keyboard.press('Escape');
      }
    }
  } finally {
    await page.evaluate(l => (l ? localStorage.setItem('ishtar:lingua', l) : localStorage.removeItem('ishtar:lingua')), linguaPrima);
    if (vista) await page.setViewportSize(vista);
  }
  return { misure, errori };
}
