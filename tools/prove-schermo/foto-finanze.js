// Ticket 12, passaggio A (22/12/2026): Finances in IT e EN a 1920/1440/1280/820/390, in «Dati demo», in
// outputs/riferimento-t12/nostro/<lingua>/ con gli stessi nomi del riferimento (foto-finanze-riferimento.js):
// finances-<w> (Conto economico), finances-spesa-<w> («Registra spesa» dalla testata, chiusa con Esc: nulla si salva),
// finances-payouts-<w>, finances-expenses-<w>, più finances-intera-1440 a pagina intera. Misura lo scorrimento
// orizzontale e gli elementi oltre il bordo. Rimette `ishtar:lingua` e la finestra; la modalità dei dati la lascia
// com'era (chi chiama passa prima alla demo). Poi affianca.py (vedi LEGGIMI). Uso: browser_run_code_unsafe con filename.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  const USCITA = 'outputs/riferimento-t12/nostro';
  const LARG = [[1920, 1080], [1440, 900], [1280, 800], [820, 1180], [390, 844]];
  const vista = page.viewportSize();
  const linguaPrima = await page.evaluate(() => localStorage.getItem('ishtar:lingua'));
  const errori = [], misure = {};
  page.on('pageerror', e => errori.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(m.type() + ': ' + m.text()); });
  const apri = async v => {
    await page.goto('about:blank');
    await page.goto(BASE + '#/finances/' + v, { waitUntil: 'load' });
    await page.waitForTimeout(2300);
    await page.evaluate(() => document.activeElement?.blur());
  };
  const misura = () => page.evaluate(() => ({
    orizzontale: document.scrollingElement.scrollWidth > innerWidth + 1,
    fuori: [...document.querySelectorAll('.il-fin *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).length,
  }));
  try {
    for (const lingua of ['it', 'en']) {
      await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
      for (const [w, h] of LARG) {
        await page.setViewportSize({ width: w, height: h });
        await apri('overview');
        await page.screenshot({ path: `${USCITA}/${lingua}/finances-${w}.png` });
        if (w === 1440) await page.screenshot({ path: `${USCITA}/${lingua}/finances-intera-${w}.png`, fullPage: true });
        misure[`${lingua}-${w}-overview`] = await misura();
        await page.click('[data-il-azione="nuova-spesa"]');
        await page.waitForTimeout(500);
        await page.screenshot({ path: `${USCITA}/${lingua}/finances-spesa-${w}.png` });
        await page.keyboard.press('Escape');
        await apri('payouts');
        await page.screenshot({ path: `${USCITA}/${lingua}/finances-payouts-${w}.png` });
        misure[`${lingua}-${w}-payouts`] = await misura();
        await apri('expenses');
        await page.screenshot({ path: `${USCITA}/${lingua}/finances-expenses-${w}.png` });
        misure[`${lingua}-${w}-expenses`] = await misura();
      }
    }
  } finally {
    await page.evaluate(l => (l ? localStorage.setItem('ishtar:lingua', l) : localStorage.removeItem('ishtar:lingua')), linguaPrima);
    if (vista) await page.setViewportSize(vista);
  }
  return { misure, errori };
}
