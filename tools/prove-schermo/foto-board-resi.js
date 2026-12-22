// Ticket 11, passaggi B e C (22/12/2026): Packing board, Resi e scheda di un reso in IT e EN a 1920/1440/1280/820/390, in
// «Dati demo», in outputs/riferimento-t11/nostro/<lingua>/ (packing-<w>.png, resi-<w>.png, resi-scheda-<w>.png): gli
// stessi nomi di foto-board-resi-riferimento.js, per affianca.py (vedi LEGGIMI). La scheda è il reso R-221 (ricevuto,
// col passo «Rimborsa» nel piè). Misura lo scorrimento orizzontale e prende il testo inglese delle due pagine a 1440 per
// cercare parole italiane rimaste. Rimette `ishtar:lingua` e la finestra. Uso: browser_run_code_unsafe con filename.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  const USCITA = 'outputs/riferimento-t11/nostro';
  const LARG = [[1920, 1080], [1440, 900], [1280, 800], [820, 1180], [390, 844]];
  const vista = page.viewportSize();
  const linguaPrima = await page.evaluate(() => localStorage.getItem('ishtar:lingua'));
  const errori = [], misure = {}, testiEn = {};
  page.on('pageerror', e => errori.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errori.push('error: ' + m.text()); });
  const apri = async hash => {
    await page.goto('about:blank');
    await page.goto(BASE + hash, { waitUntil: 'load' });
    await page.waitForTimeout(2500);
    await page.evaluate(() => document.activeElement?.blur());
  };
  const orizzontale = () => page.evaluate(() => document.scrollingElement.scrollWidth > innerWidth + 1);
  try {
    for (const lingua of ['it', 'en']) {
      await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
      for (const [w, h] of LARG) {
        await page.setViewportSize({ width: w, height: h });
        await apri('#/orders/packing');
        await page.screenshot({ path: `${USCITA}/${lingua}/packing-${w}.png` });
        const m = { packing: await orizzontale() };
        if (lingua === 'en' && w === 1440) testiEn.packing = await page.evaluate(() => document.querySelector('main')?.innerText);
        await apri('#/orders/returns');
        await page.screenshot({ path: `${USCITA}/${lingua}/resi-${w}.png` });
        m.resi = await orizzontale();
        if (lingua === 'en' && w === 1440) testiEn.resi = await page.evaluate(() => document.querySelector('main')?.innerText);
        await page.evaluate(() => { location.hash = '#/orders/returns/R-221'; });
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `${USCITA}/${lingua}/resi-scheda-${w}.png` });
        m.scheda = await page.evaluate(() => document.querySelector('.drawer__head h2')?.textContent);
        if (lingua === 'en' && w === 1440) testiEn.scheda = await page.evaluate(() => document.querySelector('.drawer')?.innerText);
        await page.keyboard.press('Escape');
        misure[`${lingua}-${w}`] = m;
      }
    }
  } finally {
    await page.evaluate(l => (l ? localStorage.setItem('ishtar:lingua', l) : localStorage.removeItem('ishtar:lingua')), linguaPrima);
    if (vista) await page.setViewportSize(vista);
  }
  return { misure, errori, testiEn };
}
