// Ticket 20 (23/12/2026): Chats del riferimento, sola lettura: si apre la pagina e, sotto i 760 px, la prima conversazione.
// Niente messaggi, nessuna chat chiusa. Foto a 1920/1440/1280/820/390 in outputs/riferimento-t20/riferimento/. 20 secondi.
// Uso: browser_run_code_unsafe con filename; poi affianca.py --rif … --nostro … --pagine elenco,conversazione.
async (page) => {
  const USCITA = 'outputs/riferimento-t20/riferimento', BASE = 'https://demo.codeandchill.store/cirrel/#', esito = {};
  let fila = Promise.resolve();
  const scatta = (p, o) => (fila = fila.then(async () => { await p.bringToFront(); await p.waitForTimeout(350); await p.screenshot(o); }));
  await Promise.all([[1920, 1080], [1440, 900], [1280, 800], [820, 1180], [390, 844]].map(async ([w, h]) => {
    const p = await page.context().newPage();
    try {
      await p.setViewportSize({ width: w, height: h });
      await p.goto(BASE + '/chats', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(4500);
      await scatta(p, { path: `${USCITA}/elenco-${w}.png` });
      const via = await p.evaluate(() => [...document.querySelectorAll('a[href*="#/chats/"]')].map(a => a.getAttribute('href')));
      if (via[1]) { await p.goto(BASE + via[1].slice(1), { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500); }
      await scatta(p, { path: `${USCITA}/conversazione-${w}.png` });
      esito[w] = await p.evaluate(() => [location.hash, document.querySelector('main')?.innerText.slice(0, innerWidth === 390 ? 700 : 0)]);
      esito.vie = via;
    } finally { await p.close(); }
  }));
  return esito;
}
