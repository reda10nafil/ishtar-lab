// Elenco «cosa manca» (22/12/2026): le nostre pagine che corrispondono alle sei del riferimento mai analizzate
// (Sconti, Chat, Marketing come Email, App, Impostazioni, Aiuto) in «Dati demo», sola lettura. Per ogni pagina e
// sottopagina («#/pagina/...» nel corpo): cattura intera a 1440, pulsanti, campi, testo accorciato.
// Per browser_run_code_unsafe (`filename`). Scrive in outputs/riferimento-elenco/nostro/; torna su «Dati reali».
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/#/';
  const USCITA = 'outputs/riferimento-elenco/nostro';
  const PAGINE = ['discounts', 'chats', 'marketing', 'apps', 'settings', 'help'];
  const vista = page.viewportSize();
  const esito = {};
  const leggi = () => page.evaluate(() => {
    const main = document.querySelector('main') || document.body;
    const vis = el => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
    const testo = el => (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ').slice(0, 50);
    return {
      link: [...main.querySelectorAll('a[href^="#/"]')].filter(vis).map(a => a.getAttribute('href')).filter((v, i, s) => s.indexOf(v) === i).slice(0, 30),
      pulsanti: [...main.querySelectorAll('button')].filter(vis).map(testo).filter((v, i, s) => v && s.indexOf(v) === i).slice(0, 50),
      campi: [...main.querySelectorAll('input, select, textarea')].filter(vis).map(e => `${e.tagName.toLowerCase()}:${e.type || ''}:${e.getAttribute('aria-label') || e.getAttribute('placeholder') || e.name || ''}`).slice(0, 30),
      testo: main.innerText.replace(/\n{2,}/g, '\n').slice(0, 1700),
    };
  });
  const apri = async (via) => { await page.goto('about:blank'); await page.goto(BASE + via, { waitUntil: 'load' }); await page.waitForTimeout(2500); };
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    // Prima i dati reali letti, poi la demo (altrimenti la demo resta vuota).
    await apri('home');
    await page.evaluate(() => window.IshtarModuli.imposta('reale')); await page.waitForTimeout(2500);
    await page.evaluate(() => window.IshtarModuli.imposta('demo')); await page.waitForTimeout(1500);
    const fatte = new Set();
    for (const p of PAGINE) {
      await apri(p);
      const nome = p;
      await page.screenshot({ path: `${USCITA}/${nome}-intera-1440.png`, fullPage: true });
      const r = await leggi();
      esito[nome] = r;
      fatte.add('#/' + p);
      const sotto = r.link.filter(h => h.startsWith('#/' + p + '/') && h.split('/').length === 3 && !fatte.has(h)).slice(0, 6);
      for (const h of sotto) {
        fatte.add(h);
        await apri(h.slice(2));
        const n = h.slice(2).replace(/\//g, '-');
        await page.screenshot({ path: `${USCITA}/${n}-intera-1440.png`, fullPage: true });
        const s = await leggi();
        esito[n] = { pulsanti: s.pulsanti, campi: s.campi, testo: s.testo.slice(0, 1200) };
      }
    }
  } finally {
    await page.evaluate(() => window.IshtarModuli?.imposta('reale')).catch(() => {});
    await page.waitForTimeout(1500);
    if (vista) await page.setViewportSize(vista);
  }
  return esito;
}
