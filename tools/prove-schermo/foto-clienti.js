// Fase 4 (Clienti come nel riferimento, 21/12/2026): catture di People, Segments e della scheda di un cliente in IT e
// in EN alle larghezze del riferimento, più 1100 (menu ridotto) per le cinque schede. Per browser_run_code_unsafe
// (parametro `filename`). Va lanciato in «Dati demo»; rimette `ishtar:lingua` e la misura della finestra com'erano.
// Scrive in outputs/riferimento-fase4/nostro/<lingua>/<pagina>-<w>.png; poi, per affiancarle al riferimento:
//   python tools/prove-schermo/affianca.py --nostro outputs/riferimento-fase4/nostro/it --fuori outputs/riferimento-fase4/confronto/it --pagine clienti-people,clienti-segments
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  const USCITA = 'outputs/riferimento-fase4/nostro';
  const MISURE = { 1920: 1080, 1440: 900, 1280: 800, 1100: 800, 820: 1180, 390: 844 };
  const errori = [];
  page.on('pageerror', e => errori.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errori.push(m.text()); });
  const vista = page.viewportSize();
  const linguaPrima = await page.evaluate(() => localStorage.getItem('ishtar:lingua'));
  const apri = async hash => {
    await page.goto('about:blank');
    await page.goto(BASE + hash, { waitUntil: 'load' });
    await page.waitForTimeout(2200);
  };
  const fatte = [];
  try {
    for (const lingua of ['it', 'en']) {
      await page.goto(BASE, { waitUntil: 'load' });
      await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
      for (const [w, alto] of Object.entries(MISURE)) {
        await page.setViewportSize({ width: Number(w), height: alto });
        for (const [nome, hash] of [['clienti-people', '#/customers/people'], ['clienti-segments', '#/customers/segments']]) {
          if (nome === 'clienti-people' && w === '1100') continue;
          await apri(hash);
          const file = `${USCITA}/${lingua}/${nome}-${w}.png`;
          await page.screenshot({ path: file });
          fatte.push(file);
        }
      }
      // Pagina intera dei segmenti (fasce e «Where they live» in fondo) e scheda di un cliente con i suoi ordini.
      await page.setViewportSize({ width: 1440, height: 900 });
      await apri('#/customers/segments');
      await page.screenshot({ path: `${USCITA}/${lingua}/clienti-segments-intera-1440.png`, fullPage: true });
      await apri('#/customers/people/c100');
      await page.screenshot({ path: `${USCITA}/${lingua}/clienti-scheda-1440.png` });
      await page.setViewportSize({ width: 390, height: 844 });
      await apri('#/customers/people/c100');
      await page.screenshot({ path: `${USCITA}/${lingua}/clienti-scheda-390.png` });
      fatte.push(`${lingua}: intera, scheda 1440 e 390`);
    }
  } finally {
    await page.evaluate(l => (l == null ? localStorage.removeItem('ishtar:lingua') : localStorage.setItem('ishtar:lingua', l)), linguaPrima);
    if (vista) await page.setViewportSize(vista);
  }
  return { fatte: fatte.length, errori };
}
