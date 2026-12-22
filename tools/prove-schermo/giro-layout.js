async (page) => {
  // Fase 0 (accertamenti): outputs/riferimento-accertamenti/nostro/. Dal 21/12 sera (fase 1) i giri nuovi vanno qui, per non
  // sovrascrivere quelli della fase 0. Il giro passa da solo in «Dati demo» e torna su «Dati reali» alla fine.
  const DIR = 'C:/Users/reda_/Desktop/redx/outputs/riferimento-fase1/giro/';
  const LARG = [[1280, 800], [1440, 900], [1920, 1080], [820, 1180], [390, 844]];
  const PAGINE = [
    ['home', '#/home'], ['ordini', '#/orders/all'],
    ['resi', '#/orders/returns'], ['resi-board', '#/orders/returns', 'Board'],
    ['clienti-people', '#/customers/people'], ['clienti-segments', '#/customers/segments'], ['clienti-reviews', '#/customers/reviews'],
    ['prodotti', '#/products/catalogue'], ['analytics-sales', '#/analytics/sales'], ['finances', '#/finances/overview'], ['finances-expenses', '#/finances/expenses'], ['invoices', '#/invoices'], ['orders-packing', '#/orders/packing'],
    ['ingrosso', '#/channels/wholesale'],
  ];
  const misura = () => page.evaluate(() => {
    const W = innerWidth;
    const scorre = el => { for (let p = el.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 1) return true; } return false; };
    const fuori = []; const tagliati = [];
    for (const el of document.querySelectorAll('.view *, .top *')) {
      if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
      const r = el.getBoundingClientRect(); if (!r.width) continue;
      if (r.right > W + 1 && !scorre(el)) fuori.push((el.className && typeof el.className === 'string' ? el.className.split(' ')[0] : el.tagName) + '@' + Math.round(r.right));
      const s = getComputedStyle(el);
      if (el.childElementCount === 0 && el.textContent.trim() && el.scrollWidth > el.clientWidth + 1 && (s.textOverflow === 'ellipsis' || s.overflow === 'hidden')) tagliati.push(el.textContent.trim().slice(0, 30));
    }
    return { scrollX: document.scrollingElement.scrollWidth > W + 1 ? document.scrollingElement.scrollWidth : 0, fuori: [...new Set(fuori)].slice(0, 6), tagliati: tagliati.length, esempi: tagliati.slice(0, 5) };
  });
  const out = {};
  await page.goto('http://127.0.0.1:4273/ishtar-lab/#/home'); await page.waitForTimeout(2500);
  await page.evaluate(() => window.IshtarModuli.imposta('demo')); await page.waitForTimeout(1500);
  for (const [w, h] of LARG) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('about:blank');
    await page.goto('http://127.0.0.1:4273/ishtar-lab/#/home');
    await page.waitForTimeout(2500);
    for (const [nome, hash, clic] of PAGINE) {
      await page.evaluate(x => { location.hash = x; scrollTo(0, 0); }, hash);
      await page.waitForTimeout(1600);
      if (clic) { try { await page.locator('.view button', { hasText: new RegExp('^' + clic + '$') }).first().click({ timeout: 2000 }); await page.waitForTimeout(1200); } catch (e) { out[nome + '-' + w] = 'clic fallito'; } }
      await page.screenshot({ path: `${DIR}${nome}-${w}.png`, fullPage: true });
      out[nome + '-' + w] = await misura();
      if (clic) { try { await page.locator('.view button', { hasText: /^(Elenco|List)$/ }).first().click({ timeout: 1500 }); await page.waitForTimeout(600); } catch (e) {} }
    }
  }
  await page.evaluate(() => window.IshtarModuli.imposta('reale')); await page.waitForTimeout(2500);
  out.modalitaFinale = await page.evaluate(() => window.IshtarModuli.modalita);
  await page.goto('about:blank');
  return out;
}
