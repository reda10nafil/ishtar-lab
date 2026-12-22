// Ticket 10 (Recensioni, 21/12/2026): catture della pagina Reviews del riferimento, in sola lettura, alle cinque
// larghezze più 1100, a vista e a pagina intera. Nessun clic su Publish, Hide o Post reply: si apre solo il riquadro
// della risposta (Reply) e lo si chiude con Cancel, per vederne la forma. Per browser_run_code_unsafe (`filename`).
// Scrive in outputs/riferimento-t10/riferimento/; rimette la misura della finestra com'era.
async (page) => {
  const URL = 'https://demo.codeandchill.store/cirrel/#/customers/reviews';
  const USCITA = 'outputs/riferimento-t10/riferimento';
  const MISURE = { 1920: 1080, 1440: 900, 1280: 800, 1100: 800, 820: 1180, 390: 844 };
  const vista = page.viewportSize();
  const fatte = [];
  const misure = {};
  try {
    for (const [w, alto] of Object.entries(MISURE)) {
      await page.setViewportSize({ width: Number(w), height: alto });
      await page.goto('about:blank');
      await page.goto(URL, { waitUntil: 'load' });
      await page.waitForTimeout(3500);
      await page.screenshot({ path: `${USCITA}/clienti-reviews-${w}.png` });
      await page.screenshot({ path: `${USCITA}/clienti-reviews-intera-${w}.png`, fullPage: true });
      fatte.push(w);
      misure[w] = await page.evaluate(() => {
        const r = el => { const b = el?.getBoundingClientRect(); return b ? [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)] : null; };
        const testi = [...document.querySelectorAll('main *')].filter(e => e.children.length === 0 && e.textContent.trim()).slice(0, 0);
        return { alto: document.scrollingElement.scrollHeight, orizzontale: document.scrollingElement.scrollWidth > innerWidth + 1, testi: testi.length };
      });
    }
    // Riquadro della risposta: si apre e si richiude, niente invio.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('about:blank');
    await page.goto(URL, { waitUntil: 'load' });
    await page.waitForTimeout(3500);
    const rispondi = page.getByRole('button', { name: /^reply$/i }).first();
    if (await rispondi.count()) {
      await rispondi.click();
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${USCITA}/clienti-reviews-risposta-1440.png` });
      const annulla = page.getByRole('button', { name: /^cancel$/i }).first();
      if (await annulla.count()) await annulla.click();
      fatte.push('risposta');
    }
    // Filtri: Hidden e Published, solo lettura.
    for (const nome of ['Hidden', 'Published']) {
      const chip = page.getByRole('button', { name: new RegExp(`^${nome}`, 'i') }).first();
      if (await chip.count()) {
        await chip.click();
        await page.waitForTimeout(800);
        await page.screenshot({ path: `${USCITA}/clienti-reviews-filtro-${nome.toLowerCase()}-1440.png`, fullPage: true });
        fatte.push(nome);
      }
    }
  } finally {
    if (vista) await page.setViewportSize(vista);
  }
  return { fatte, misure };
}
