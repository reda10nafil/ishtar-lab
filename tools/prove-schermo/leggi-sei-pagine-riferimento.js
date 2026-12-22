// Elenco «cosa manca» (22/12/2026): le sei pagine del riferimento mai analizzate (Discounts, Chats, Email, Apps,
// Settings, Help center), in sola lettura: nessun clic che crei, invii o salvi. A 1440 per pagina: cattura a vista e
// intera, sottopagine (link «#/pagina/...»), schede, pulsanti, campi e testo principale (accorciato).
// Per browser_run_code_unsafe (`filename`). Scrive in outputs/riferimento-elenco/riferimento/; rimette la finestra.
async (page) => {
  const BASE = 'https://demo.codeandchill.store/cirrel/#/';
  const USCITA = 'outputs/riferimento-elenco/riferimento';
  const PAGINE = ['discounts', 'chats', 'email', 'apps', 'settings', 'help'];
  const vista = page.viewportSize();
  const esito = {};
  const leggi = () => page.evaluate(() => {
    const main = document.querySelector('main') || document.body;
    const vis = el => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
    const testo = el => (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    return {
      titolo: document.title,
      link: [...main.querySelectorAll('a[href^="#/"]')].filter(vis).map(a => a.getAttribute('href') + ' | ' + testo(a)).filter((v, i, s) => s.indexOf(v) === i).slice(0, 40),
      schede: [...main.querySelectorAll('[role="tab"], [role="tablist"] button')].filter(vis).map(testo).slice(0, 30),
      pulsanti: [...main.querySelectorAll('button')].filter(vis).map(testo).filter((v, i, s) => v && s.indexOf(v) === i).slice(0, 60),
      campi: [...main.querySelectorAll('input, select, textarea')].filter(vis).map(e => `${e.tagName.toLowerCase()}:${e.type || ''}:${testo(e) || e.name || ''}`).slice(0, 40),
      testo: main.innerText.replace(/\n{2,}/g, '\n').slice(0, 2600),
    };
  });
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const p of PAGINE) {
      await page.goto('about:blank');
      await page.goto(BASE + p, { waitUntil: 'load' });
      await page.waitForTimeout(3000);
      await page.screenshot({ path: `${USCITA}/${p}-1440.png` });
      await page.screenshot({ path: `${USCITA}/${p}-intera-1440.png`, fullPage: true });
      esito[p] = await leggi();
    }
  } finally {
    if (vista) await page.setViewportSize(vista);
  }
  return esito;
}
