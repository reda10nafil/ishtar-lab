// Ticket 12, passaggio B (22/12/2026): scheda di una fattura del riferimento, sola lettura. Apre #/invoices, clicca la
// riga della fattura scaduta (o la prima) e fotografa la scheda a 1920/1440/1280/820/390 in
// outputs/riferimento-t12/riferimento/invoices-scheda-<w>.png; chiude con Esc. Nulla si salva, si invia o si sollecita.
// Restituisce indirizzo, testo e pulsanti della scheda a 1440 e la misura del pannello a ogni larghezza.
// Uso: browser_run_code_unsafe con filename.
async (page) => {
  const USCITA = 'outputs/riferimento-t12/riferimento';
  const BASE = 'https://demo.codeandchill.store/cirrel/#';
  const LARG = [[1440, 900], [1920, 1080], [1280, 800], [820, 1180], [390, 844]];
  const vista = page.viewportSize();
  const esito = { misure: {} };
  try {
    for (const [w, h] of LARG) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('about:blank');
      await page.goto(`${BASE}/invoices`, { waitUntil: 'load' });
      await page.waitForTimeout(3000);
      const voce = page.locator(':text-matches("days? late", "i"):visible').first();
      const bersaglio = (await voce.count()) ? voce : page.locator(':text-matches("INV-\\\\d+"):visible').first();
      if (!(await bersaglio.count())) { esito.misure[w] = 'nessuna riga'; continue; }
      await bersaglio.click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${USCITA}/invoices-scheda-${w}.png` });
      esito.misure[w] = await page.evaluate(() => {
        const d = document.querySelector('[role=dialog], dialog[open], .drawer, .modal, aside[aria-modal]');
        const r = d?.getBoundingClientRect();
        return { hash: location.hash, pannello: r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null, classe: d?.className || null };
      });
      if (w === 1440) {
        esito.scheda = await page.evaluate(() => {
          const d = document.querySelector('[role=dialog], dialog[open], .drawer, .modal, aside[aria-modal]');
          if (!d) return null;
          return {
            testo: d.innerText.replace(/\s+/g, ' ').slice(0, 2500),
            pulsanti: [...d.querySelectorAll('button, a')].map(b => (b.getAttribute('aria-label') || b.innerText || '').trim().slice(0, 40)),
          };
        });
      }
      await page.keyboard.press('Escape');
      await page.waitForTimeout(600);
      if (w === 1440) esito.dopoEsc = await page.evaluate(() => location.hash);
    }
  } finally {
    if (vista) await page.setViewportSize(vista);
  }
  return esito;
}
