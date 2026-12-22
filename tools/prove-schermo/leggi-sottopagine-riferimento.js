// Elenco «cosa manca» (22/12/2026): sottopagine e finestre delle sei pagine del riferimento, in sola lettura.
// Le finestre (New code, Compose, Install) si aprono e si chiudono con Esc: nessun salvataggio né invio.
// Per browser_run_code_unsafe (`filename`). Scrive in outputs/riferimento-elenco/riferimento/; rimette la finestra.
async (page) => {
  const BASE = 'https://demo.codeandchill.store/cirrel/#/';
  const USCITA = 'outputs/riferimento-elenco/riferimento';
  const SOTTO = ['discounts/campaigns', 'chats', 'email/sent', 'email/drafts', 'apps/installed',
    'settings/team', 'settings/appearance', 'settings/alerts', 'settings/data'];
  const FINESTRE = [['discounts/codes', /^new code$/i], ['email/inbox', /^compose$/i], ['discounts/campaigns', /^new campaign$/i]];
  const vista = page.viewportSize();
  const esito = {};
  const leggi = (dove) => page.evaluate((dove) => {
    const radice = dove === 'dialog' ? ([...document.querySelectorAll('[role="dialog"], dialog[open], .modal')].pop() || document.body) : (document.querySelector('main') || document.body);
    const vis = el => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
    const testo = el => (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ').slice(0, 50);
    return {
      pulsanti: [...radice.querySelectorAll('button')].filter(vis).map(testo).filter((v, i, s) => v && s.indexOf(v) === i).slice(0, 40),
      campi: [...radice.querySelectorAll('input, select, textarea')].filter(vis).map(e => `${e.tagName.toLowerCase()}:${e.type || ''}:${e.getAttribute('aria-label') || e.getAttribute('placeholder') || e.name || ''}`).slice(0, 30),
      testo: radice.innerText.replace(/\n{2,}/g, '\n').slice(0, 1800),
    };
  }, dove);
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const p of SOTTO) {
      await page.goto('about:blank');
      await page.goto(BASE + p, { waitUntil: 'load' });
      await page.waitForTimeout(2500);
      if (p === 'chats') {
        const chiuse = page.getByRole('button', { name: /^closed/i }).first();
        if (await chiuse.count()) { await chiuse.click(); await page.waitForTimeout(800); }
      }
      const nome = p.replace('/', '-') + (p === 'chats' ? '-chiuse' : '');
      await page.screenshot({ path: `${USCITA}/${nome}-intera-1440.png`, fullPage: true });
      esito[nome] = await leggi('main');
    }
    for (const [p, nomeBtn] of FINESTRE) {
      await page.goto('about:blank');
      await page.goto(BASE + p, { waitUntil: 'load' });
      await page.waitForTimeout(2500);
      const b = page.getByRole('button', { name: nomeBtn }).first();
      if (!(await b.count())) { esito['finestra-' + p] = 'pulsante non trovato'; continue; }
      await b.click();
      await page.waitForTimeout(900);
      const nome = 'finestra-' + p.replace('/', '-');
      await page.screenshot({ path: `${USCITA}/${nome}-1440.png` });
      esito[nome] = await leggi('dialog');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
    }
  } finally {
    if (vista) await page.setViewportSize(vista);
  }
  return esito;
}
