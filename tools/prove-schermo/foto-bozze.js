// Ticket 05 (23/12/2026): Orders › Drafts in IT e EN a 1920/1440/1280/820/390, in outputs/riferimento-t05/nostro/<lingua>/:
// - bozze-vuoto-<w>.png: «Dati reali» veri (il database ha 0 bozze), stato vuoto col testo nuovo;
// - bozze-<w>.png: «Dati demo», le tre bozze di partenza;
// - bozze-converti-<w>.png: «Dati demo», foglio «Converti D-31 in ordine» aperto da «Trasforma in ordine» e chiuso con Esc
//   (nulla si salva).
// Misura scorrimento orizzontale della pagina e pulsanti del piede fuori dalla card. Alla fine torna su «Dati reali» e
// rimette la lingua di prima e la finestra. Poi affianca.py (vedi LEGGIMI). Uso: browser_run_code_unsafe con filename.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  const USCITA = 'outputs/riferimento-t05/nostro';
  const LARG = [[1920, 1080], [1440, 900], [1280, 800], [820, 1180], [390, 844]];
  const vista = page.viewportSize();
  const linguaPrima = await page.evaluate(() => localStorage.getItem('ishtar:lingua'));
  const errori = [], misure = {};
  page.on('pageerror', e => errori.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errori.push('error: ' + m.text()); });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.clearBrowserCache');
  const apri = async () => {
    await page.goto('about:blank');
    await page.goto(BASE + '#/orders/drafts', { waitUntil: 'load' });
    await page.waitForTimeout(2200);
    await page.evaluate(() => document.activeElement?.blur());
  };
  const misura = () => page.evaluate(() => ({
    orizzontale: document.scrollingElement.scrollWidth > innerWidth + 1,
    fuori: [...document.querySelectorAll('.draft')].filter(c => [...c.querySelectorAll('.draft__foot > *')].some(k => k.getBoundingClientRect().right > c.getBoundingClientRect().right - 1)).length,
    bozze: document.querySelectorAll('.draft').length,
  }));
  try {
    await apri();
    await page.evaluate(() => window.IshtarModuli.imposta('reale'));
    await page.waitForFunction(() => window.IshtarModuli?.reali?.has?.('drafts'), null, { timeout: 20000 });
    for (const lingua of ['it', 'en']) {
      await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
      for (const [w, h] of LARG) {
        await page.setViewportSize({ width: w, height: h });
        await apri();
        await page.screenshot({ path: `${USCITA}/${lingua}/bozze-vuoto-${w}.png` });
        misure[`reali-${lingua}-${w}`] = await misura();
      }
    }
    await page.evaluate(() => window.IshtarModuli.imposta('demo'));
    await page.waitForTimeout(2500);
    for (const lingua of ['it', 'en']) {
      await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
      for (const [w, h] of LARG) {
        await page.setViewportSize({ width: w, height: h });
        await apri();
        await page.screenshot({ path: `${USCITA}/${lingua}/bozze-${w}.png` });
        misure[`demo-${lingua}-${w}`] = await misura();
        await page.locator('.draft').first().locator('.btn--primary').click();
        await page.waitForTimeout(1000);
        await page.screenshot({ path: `${USCITA}/${lingua}/bozze-converti-${w}.png` });
        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
      }
    }
  } finally {
    await page.evaluate(() => window.IshtarModuli.imposta('reale'));
    await page.waitForTimeout(2000);
    await page.evaluate(l => (l ? localStorage.setItem('ishtar:lingua', l) : localStorage.removeItem('ishtar:lingua')), linguaPrima);
    if (vista) await page.setViewportSize(vista);
  }
  return { misure, errori, modalita: await page.evaluate(() => window.IshtarModuli?.modalita) };
}
