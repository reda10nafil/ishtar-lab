// Ticket 12 (22/12/2026): Finances (Profit & loss, Payouts, Expenses, finestra «Add expense») e Invoices (elenco, scheda
// della prima fattura, finestra «New invoice») del riferimento, sola lettura: le finestre si aprono e si chiudono con Esc,
// nulla si salva né si invia. A 1920/1440/1280/820/390 in outputs/riferimento-t12/riferimento/
// (finances-<w>.png, finances-payouts-<w>.png, finances-expenses-<w>.png, finances-spesa-<w>.png, invoices-<w>.png,
// invoices-scheda-<w>.png, invoices-nuova-<w>.png; a 1440 anche le pagine intere *-intera.png). Restituisce i testi a 1440.
// Uso: browser_run_code_unsafe con filename.
async (page) => {
  const USCITA = 'outputs/riferimento-t12/riferimento';
  const BASE = 'https://demo.codeandchill.store/cirrel/#';
  const LARG = [[1440, 900], [1920, 1080], [1280, 800], [820, 1180], [390, 844]];
  const vista = page.viewportSize();
  const testi = {};
  const testo = () => page.evaluate(() => (document.querySelector('main') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 4000));
  const dialogo = () => page.evaluate(() => {
    const d = document.querySelector('[role=dialog], dialog[open], .modal');
    if (!d) return null;
    const campi = [...d.querySelectorAll('input, select, textarea, button')].map(x => `${x.tagName.toLowerCase()}:${x.type || ''}:${x.name || ''}:${(x.getAttribute('aria-label') || x.placeholder || x.innerText || '').trim().slice(0, 40)}`);
    return { testo: d.innerText.replace(/\s+/g, ' ').slice(0, 2500), campi, hash: location.hash };
  });
  const apri = async (via) => { await page.goto('about:blank'); await page.goto(`${BASE}${via}`, { waitUntil: 'load' }); await page.waitForTimeout(3000); };
  const clicTesto = async (re) => { const b = page.getByRole('button', { name: re }).first(); if (await b.count()) { await b.click(); await page.waitForTimeout(1200); return true; } return false; };
  try {
    for (const [w, h] of LARG) {
      const dentro = w === 1440;
      await page.setViewportSize({ width: w, height: h });
      // Profit & loss
      await apri('/finances');
      await page.screenshot({ path: `${USCITA}/finances-${w}.png` });
      if (dentro) { await page.screenshot({ path: `${USCITA}/finances-intera.png`, fullPage: true }); testi.pl = await testo(); }
      // Add expense (finestra), chiusa con Esc
      if (await clicTesto(/add expense/i)) {
        await page.screenshot({ path: `${USCITA}/finances-spesa-${w}.png` });
        if (dentro) testi.spesa = await dialogo();
        await page.keyboard.press('Escape');
        await page.waitForTimeout(600);
      }
      // Payouts
      await apri('/finances/payouts');
      await page.screenshot({ path: `${USCITA}/finances-payouts-${w}.png` });
      if (dentro) { await page.screenshot({ path: `${USCITA}/finances-payouts-intera.png`, fullPage: true }); testi.payouts = await testo(); }
      // Expenses
      await apri('/finances/expenses');
      await page.screenshot({ path: `${USCITA}/finances-expenses-${w}.png` });
      if (dentro) { await page.screenshot({ path: `${USCITA}/finances-expenses-intera.png`, fullPage: true }); testi.expenses = await testo(); }
      // Invoices
      await apri('/invoices');
      await page.screenshot({ path: `${USCITA}/invoices-${w}.png` });
      if (dentro) { await page.screenshot({ path: `${USCITA}/invoices-intera.png`, fullPage: true }); testi.invoices = await testo(); }
      const riga = page.locator('table tbody tr, [data-invoice], a[href*="invoices/INV"]').first();
      if (await riga.count()) {
        await riga.click();
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `${USCITA}/invoices-scheda-${w}.png` });
        if (dentro) testi.scheda = await dialogo();
        await page.keyboard.press('Escape');
        await page.waitForTimeout(600);
      }
      if (await clicTesto(/new invoice/i)) {
        await page.screenshot({ path: `${USCITA}/invoices-nuova-${w}.png` });
        if (dentro) testi.nuova = await dialogo();
        await page.keyboard.press('Escape');
        await page.waitForTimeout(600);
      }
    }
  } finally {
    if (vista) await page.setViewportSize(vista);
  }
  return testi;
}
