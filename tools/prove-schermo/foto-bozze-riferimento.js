// Ticket 05 (23/12/2026): il riferimento non ha la scheda Drafts (le sue schede sono All orders, Packing board e Returns;
// #/orders/drafts torna a All orders) e il suo «New order» ha solo Cancel e Create order. Per le catture affiancate:
// questo script, in sola lettura, apre «New order» (foglio da affiancare al nostro «Converti D-31 in ordine») a
// 1920/1440/1280/820/390 e lo chiude con Esc, senza scrivere nulla, in outputs/riferimento-t05/riferimento/
// bozze-converti-<w>.png. La pagina Orders del riferimento (da affiancare a bozze-<w> e bozze-vuoto-<w>) è quella del
// ticket 11 (outputs/riferimento-t11/riferimento/ordini-<w>.png), copiata con quei nomi. Uso: browser_run_code_unsafe
// con filename.
async (page) => {
  const URL = 'https://demo.codeandchill.store/cirrel/#/orders/all';
  const USCITA = 'outputs/riferimento-t05/riferimento';
  const LARG = [[1920, 1080], [1440, 900], [1280, 800], [820, 1180], [390, 844]];
  const vista = page.viewportSize();
  const fatte = [];
  try {
    for (const [w, h] of LARG) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('about:blank');
      await page.goto(URL, { waitUntil: 'load' });
      await page.waitForTimeout(3000);
      const pulsante = page.getByRole('button', { name: /new order/i }).first();
      if (!(await pulsante.isVisible().catch(() => false))) { fatte.push(`${w}: pulsante non visibile`); continue; }
      await pulsante.click();
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${USCITA}/bozze-converti-${w}.png` });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      fatte.push(`${w}: ok`);
    }
  } finally {
    if (vista) await page.setViewportSize(vista);
  }
  return fatte;
}
