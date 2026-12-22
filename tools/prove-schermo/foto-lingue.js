// Ticket 04 (fase 2, lingue): screenshot in italiano e in inglese delle pagine principali a 1280, 1440, 1920, 820 e 390.
// «Dati demo» (nei dati reali il database è quasi vuoto e board e clienti risultano vuoti). Scrive
// outputs/riferimento-fase2/foto/<lingua>/<pagina>-<larghezza>.png; poi affianca-lingue.py mette IT e EN accanto.
// Alla fine rimette la lingua com'era. Uso: browser_run_code_unsafe con filename.
async (page) => {
  const errori = [];
  page.on('pageerror', e => errori.push('pageerror: ' + e.message.slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(m.type() + ': ' + m.text().slice(0, 200)); });
  const base = 'http://127.0.0.1:4273/ishtar-lab/';
  const fuori = 'C:/Users/reda_/Desktop/redx/outputs/riferimento-fase2/foto';
  const PAGINE = [
    ['packing', '#/orders/packing'], ['ordini', '#/orders/all'], ['panoramica', '#/home'], ['persone', '#/customers/people'],
    ['finanze', '#/finances/overview'], ['aspetto', '#/settings/appearance'],
  ];
  const MISURE = [[1280, 800], [1440, 900], [1920, 1080], [820, 1180], [390, 844]];
  const linguaPrima = await page.evaluate(() => localStorage.getItem('ishtar:lingua'));
  const controlli = [];
  for (const lingua of ['it', 'en']) {
    await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
    for (const [w, h] of MISURE) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('about:blank');
      await page.goto(base + '#/home');
      await page.waitForTimeout(2200);
      for (const [nome, hash] of PAGINE) {
        await page.evaluate(x => { location.hash = x; }, hash);
        await page.waitForTimeout(1500);
        if (nome === 'aspetto') await page.evaluate(() => document.querySelector('[data-il-lingua]')?.scrollIntoView({ block: 'center' }));
        await page.waitForTimeout(250);
        const c = await page.evaluate(() => ({
          lang: document.documentElement.lang, h1: document.querySelector('.view h1')?.textContent,
          largo: document.documentElement.scrollWidth > innerWidth + 1,
        }));
        controlli.push({ lingua, w, nome, ...c });
        await page.screenshot({ path: `${fuori}/${lingua}/${nome}-${w}.png` });
      }
    }
  }
  await page.evaluate(l => (l ? localStorage.setItem('ishtar:lingua', l) : localStorage.removeItem('ishtar:lingua')), linguaPrima);
  await page.setViewportSize({ width: 1440, height: 900 });
  return { scatti: controlli.length, larghi: controlli.filter(c => c.largo), titoli: controlli.filter(c => c.w === 1440).map(c => `${c.lingua} ${c.nome}: ${c.h1}`), errori: errori.slice(0, 20) };
}
