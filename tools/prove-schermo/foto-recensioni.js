// Ticket 10 (Recensioni come nel riferimento, 21/12/2026): catture di Customers › Reviews in IT e in EN alle larghezze
// del riferimento più 1100, a vista; a 1440 anche a pagina intera, con il riquadro della risposta aperto (si scrive,
// poi Esc: nulla si salva) e con il filtro «Nascoste». Per browser_run_code_unsafe (parametro `filename`).
// Va lanciato in «Dati demo» (le recensioni dimostrative restano nel browser). Rimette `ishtar:lingua` e la finestra.
// Scrive in outputs/riferimento-t10/nostro/<lingua>/; poi, per affiancarle al riferimento:
//   python tools/prove-schermo/affianca.py --rif outputs/riferimento-t10/riferimento --nostro outputs/riferimento-t10/nostro/it
//     --fuori outputs/riferimento-t10/confronto/it --pagine clienti-reviews --larghezze 1920,1440,1280,1100,820,390   (idem en)
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  const USCITA = 'outputs/riferimento-t10/nostro';
  const MISURE = { 1920: 1080, 1440: 900, 1280: 800, 1100: 800, 820: 1180, 390: 844 };
  const errori = [];
  page.on('pageerror', e => errori.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(`${m.type()}: ${m.text()}`); });
  const vista = page.viewportSize();
  const linguaPrima = await page.evaluate(() => localStorage.getItem('ishtar:lingua'));
  const apri = async () => {
    await page.goto('about:blank');
    await page.goto(BASE + '#/customers/reviews', { waitUntil: 'load' });
    await page.waitForTimeout(2600);
  };
  const misure = {};
  try {
    for (const lingua of ['it', 'en']) {
      await page.goto(BASE, { waitUntil: 'load' });
      await page.evaluate(l => { localStorage.setItem('ishtar:lingua', l); sessionStorage.removeItem('ishtar:recensioni-filtro'); }, lingua);
      for (const [w, alto] of Object.entries(MISURE)) {
        await page.setViewportSize({ width: Number(w), height: alto });
        await apri();
        await page.screenshot({ path: `${USCITA}/${lingua}/clienti-reviews-${w}.png` });
        misure[`${lingua}-${w}`] = await page.evaluate(() => {
          const el = document.querySelector('.il-rec__elenco');
          const schede = [...document.querySelectorAll('.il-rec__scheda')];
          const fuori = schede.filter(s => s.scrollWidth > s.clientWidth + 1 || s.getBoundingClientRect().right > innerWidth + 1).length;
          return {
            colonne: el ? getComputedStyle(el).gridTemplateColumns.split(' ').length : 0,
            schede: schede.length,
            fuori,
            orizzontale: document.scrollingElement.scrollWidth > innerWidth + 1,
            modo: window.IshtarModuli?.modalita,
          };
        });
      }
      await page.setViewportSize({ width: 1440, height: 900 });
      await apri();
      await page.screenshot({ path: `${USCITA}/${lingua}/clienti-reviews-intera-1440.png`, fullPage: true });
      // Riquadro della risposta sulla prima in attesa: si scrive e si chiude con Esc, niente salvataggio.
      const rispondi = page.locator('.il-rec__scheda[data-rec-stato="pending"] [data-azione="rispondi"]').first();
      if (await rispondi.count()) {
        await rispondi.click();
        await page.keyboard.type(lingua === 'it' ? 'Grazie mille!' : 'Thank you!');
        await page.waitForTimeout(400);
        await page.screenshot({ path: `${USCITA}/${lingua}/clienti-reviews-risposta-1440.png` });
        await page.keyboard.press('Escape');
        misure[`${lingua}-editor-chiuso`] = await page.locator('[data-editore]').count() === 0;
      }
      await page.locator('.il-rec__chips [data-stato="hidden"]').click();
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${USCITA}/${lingua}/clienti-reviews-filtro-hidden-1440.png`, fullPage: true });
      await page.evaluate(() => sessionStorage.removeItem('ishtar:recensioni-filtro'));
      await page.setViewportSize({ width: 390, height: 844 });
      await apri();
      await page.screenshot({ path: `${USCITA}/${lingua}/clienti-reviews-intera-390.png`, fullPage: true });
    }
  } finally {
    await page.evaluate(l => (l == null ? localStorage.removeItem('ishtar:lingua') : localStorage.setItem('ishtar:lingua', l)), linguaPrima);
    if (vista) await page.setViewportSize(vista);
  }
  return { misure, errori };
}
