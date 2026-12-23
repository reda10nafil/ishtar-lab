async (page) => {
  // Board a 1024 e dintorni (21/12/2026, notte). Il titolare vuole le quattro colonne nella pagina anche a 1024 (menu
  // ridotto): soglia dei «due per vista» abbassata da 900 a 860 px di spazio. Misura colonne intere e testi tagliati
  // (nome, numero e luogo, totale) nelle schede di packing, resi e ingrosso, in «Dati demo» e in «Dati reali».
  // Screenshot in outputs/riferimento-fase1/board/. Alla fine torna su «Dati reali».
  const DIR = 'C:/Users/reda_/Desktop/redx/outputs/riferimento-fase1/board/';
  const MISURE = [[1280, 800], [1100, 800], [1024, 768], [1000, 800], [990, 800], [980, 800], [820, 1180]];
  const PAGINE = [['ordini-packing', '#/orders/packing'], ['resi-board', '#/orders/returns', 'Board'], ['ingrosso', '#/channels/wholesale']];
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const pronto = async () => { await page.waitForLoadState('networkidle'); await page.waitForFunction(() => !!window.IshtarModuli, null, { timeout: 15000 }); await page.waitForTimeout(2200); };
  const apri = async (hash, vista) => {
    await page.goto('about:blank');
    await page.goto('http://127.0.0.1:4273/ishtar-lab/' + hash);
    await pronto();
    if (vista) { const b = page.locator('.il-vista [data-vista=board]').first(); if (await b.count()) { await b.click(); await page.waitForTimeout(900); } }
  };
  const misura = () => page.evaluate(() => {
    const b = document.querySelector('.view .board');
    if (!b) return { board: null };
    const rb = b.getBoundingClientRect();
    const lanes = [...b.querySelectorAll(':scope > .lane')];
    const intere = lanes.filter(l => { const r = l.getBoundingClientRect(); return r.left >= rb.left - 1 && r.right <= rb.right + 1; }).length;
    const tagliati = [], sforano = [];
    let schede = 0;
    for (const l of lanes) {
      const rl = l.getBoundingClientRect();
      for (const c of [...l.querySelectorAll('.dcard')].slice(0, 12)) {
        schede++;
        for (const el of c.querySelectorAll('.cell__text b, .cell__text small, .dcard__foot b, .dcard__foot > span, .dcard__title')) {
          if (el.scrollWidth > el.clientWidth + 1) tagliati.push(el.className || el.tagName.toLowerCase() + ': ' + el.textContent.trim().slice(0, 30));
        }
        for (const el of c.querySelectorAll('*')) { const r = el.getBoundingClientRect(); if (r.width && r.right > rl.right + 1) { sforano.push(el.className || el.tagName); break; } }
      }
    }
    const nomi = [...b.querySelectorAll('.dcard .cell__text b')].slice(0, 40);
    return {
      contenitore: Math.round(b.parentElement.getBoundingClientRect().width), board: [b.clientWidth, b.scrollWidth],
      colonne: lanes.map(l => Math.round(l.getBoundingClientRect().width)), intere, schede,
      tagliati: tagliati.length, esempi: [...new Set(tagliati)].slice(0, 6),
      nomiTagliati: nomi.filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.textContent.trim()).slice(0, 6), nomiTotali: nomi.length,
      sforano: [...new Set(sforano)], pagina: document.scrollingElement.scrollWidth > innerWidth + 1,
    };
  });
  const out = { demo: {}, reali: {} };
  // Solo i file del pannello: le foto dei prodotti stanno su altri siti, e ERR_ABORTED è una richiesta lasciata a metà cambiando pagina.
  const falliti = []; page.on('requestfailed', r => r.url().startsWith('http://127.0.0.1:4273/') && r.failure()?.errorText !== 'net::ERR_ABORTED' && falliti.push(r.url().split('/').pop() + ' ' + r.failure()?.errorText));
  await page.goto('about:blank'); await page.goto('http://127.0.0.1:4273/ishtar-lab/#/home'); await pronto();
  if (await page.evaluate(() => window.IshtarModuli.modalita !== 'reale')) { await page.evaluate(() => localStorage.setItem('ishtar:modalita-dati', 'reale')); await page.reload(); await pronto(); }
  // Prima che i dati reali siano letti, imposta('demo') non trova cosa sostituire e la demo resta vuota.
  await page.waitForFunction(() => window.IshtarModuli.reali.size > 0, null, { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => window.IshtarModuli.imposta('demo')); await page.waitForTimeout(2000);
  for (const [nome, hash, vista] of PAGINE) {
    out.demo[nome] = {};
    for (const [w, h] of MISURE) {
      await page.setViewportSize({ width: w, height: h });
      await apri(hash, vista);
      out.demo[nome][w] = await misura();
      if (w === 1024 || w === 980) await page.screenshot({ path: `${DIR}${nome}-${w}.png` });
    }
  }
  await page.evaluate(() => window.IshtarModuli.imposta('reale')); await page.waitForTimeout(1000);
  for (const [w, h] of [[1024, 768], [1100, 800]]) {
    await page.setViewportSize({ width: w, height: h });
    await apri('#/orders/packing');
    out.reali[w] = await misura();
    await page.screenshot({ path: `${DIR}ordini-packing-reali-${w}.png` });
  }
  out.modalita = await page.evaluate(() => window.IshtarModuli.modalita);
  out.falliti = falliti;
  return out;
}
