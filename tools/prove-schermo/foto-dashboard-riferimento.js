// Ticket 13, passaggi B e C (23/12/2026): Dashboard e Products › Collections del riferimento, sola lettura (nessun clic che
// salvi: solo il passaggio del mouse sul grafico), a 1920/1440/1280/820/390 in outputs/riferimento-t13/riferimento/
// (home-<w>.png, collections-<w>.png, a pagina intera). Restituisce i testi del suggerimento del grafico a 1440 per ogni
// intervallo, con e senza la linea del periodo prima. Uso: browser_run_code_unsafe con filename.
async (page) => {
  const USCITA = 'outputs/riferimento-t13/riferimento';
  const BASE = 'https://demo.codeandchill.store/cirrel/#';
  const LARG = [[1440, 900], [1920, 1080], [1280, 800], [820, 1180], [390, 844]];
  const vista = page.viewportSize();
  const esito = { suggerimenti: {}, altezze: {} };
  try {
    for (const [nome, via] of [['home', '/'], ['collections', '/products/collections']]) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('about:blank');
      await page.goto(BASE + via, { waitUntil: 'domcontentloaded', timeout: 20000 });
      await page.waitForTimeout(2800);
      for (const [w, h] of LARG) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(900);
        await page.screenshot({ path: `${USCITA}/${nome}-${w}.png`, fullPage: true });
        esito.altezze[`${nome}-${w}`] = await page.evaluate(() => document.documentElement.scrollHeight);
      }
      if (nome !== 'home') continue;
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.waitForTimeout(700);
      for (const intervallo of ['12M', '6M', '30D', '7D']) {
        await page.getByRole('button', { name: intervallo, exact: true }).or(page.getByRole('radio', { name: intervallo, exact: true })).or(page.getByRole('tab', { name: intervallo, exact: true })).first().click({ timeout: 4000 });
        await page.waitForTimeout(900);
        const prima = await page.evaluate(() => document.querySelector('main')?.innerText || document.body.innerText);
        await page.mouse.move(820, 430);
        await page.waitForTimeout(350);
        const dopo = await page.evaluate(() => document.querySelector('main')?.innerText || document.body.innerText);
        const righe = new Set(prima.split('\n'));
        esito.suggerimenti[intervallo] = { testata: prima.split('\n').slice(9, 26), nuovo: dopo.split('\n').filter(r => !righe.has(r)) };
        if (intervallo === '30D') await page.screenshot({ path: `${USCITA}/home-suggerimento-1440.png` });
        await page.mouse.move(5, 5);
      }
    }
  } finally {
    if (vista) await page.setViewportSize(vista);
  }
  return esito;
}
