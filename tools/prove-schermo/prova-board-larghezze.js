async (page) => {
  // Board nella larghezza disponibile (21/12/2026, sera). Packing board, board dei resi e board dell'ingrosso in «Dati demo»
  // alle sei misure richieste dal titolare e ai bordi delle regole (760/761, 999/1000, 1279/1280); poi la packing board in
  // «Dati reali» a 1100. Screenshot in outputs/riferimento-fase1/board/. Alla fine torna su «Dati reali».
  const DIR = 'C:/Users/reda_/Desktop/redx/outputs/riferimento-fase1/board/';
  const SEI = [[1920, 1000], [1440, 900], [1280, 800], [1100, 800], [820, 1180], [390, 844]];
  const BORDI = [[1279, 800], [1000, 800], [999, 800], [761, 1000], [760, 1000]];
  const PAGINE = [['ordini-packing', '#/orders/packing'], ['resi-board', '#/orders/returns', 'Board'], ['ingrosso', '#/channels/wholesale']];
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const pronto = async () => { await page.waitForLoadState('networkidle'); await page.waitForFunction(() => !!window.IshtarModuli, null, { timeout: 15000 }); await page.waitForTimeout(2500); };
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
    const sforano = [];
    for (const l of lanes) {
      const rl = l.getBoundingClientRect();
      for (const el of l.querySelectorAll('*')) { const r = el.getBoundingClientRect(); if (r.width && r.right > rl.right + 1) { sforano.push((l.dataset.col || '') + ':' + (el.className || el.tagName).toString().split(' ')[0]); break; } }
    }
    return {
      contenitore: Math.round(b.parentElement.getBoundingClientRect().width), board: [b.clientWidth, b.scrollWidth], barra: b.offsetHeight - b.clientHeight,
      colonne: lanes.map(l => Math.round(l.getBoundingClientRect().width)), intere, sforano, pagina: document.scrollingElement.scrollWidth > innerWidth + 1,
      tema: document.documentElement.dataset.theme || document.documentElement.className,
    };
  });
  const out = { demo: {}, bordi: {}, reali: null };
  // Solo i file del pannello: le foto dei prodotti stanno su altri siti, e ERR_ABORTED è una richiesta lasciata a metà cambiando pagina.
  const falliti = []; page.on('requestfailed', r => r.url().startsWith('http://127.0.0.1:4273/') && r.failure()?.errorText !== 'net::ERR_ABORTED' && falliti.push(r.url().split('/').pop() + ' ' + r.failure()?.errorText));
  await page.goto('about:blank'); await page.goto('http://127.0.0.1:4273/ishtar-lab/#/home'); await pronto();
  // Prima che i dati reali siano letti, imposta('demo') non trova cosa sostituire e la demo resta vuota.
  if (await page.evaluate(() => window.IshtarModuli.modalita !== 'reale')) { await page.evaluate(() => localStorage.setItem('ishtar:modalita-dati', 'reale')); await page.reload(); await pronto(); }
  await page.waitForFunction(() => window.IshtarModuli.reali.size > 0, null, { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => window.IshtarModuli.imposta('demo')); await page.waitForTimeout(1500); await page.waitForTimeout(800);
  for (const [nome, hash, vista] of PAGINE) {
    out.demo[nome] = {};
    for (const [w, h] of SEI) {
      await page.setViewportSize({ width: w, height: h });
      await apri(hash, vista);
      out.demo[nome][w] = await misura();
      await page.screenshot({ path: `${DIR}${nome}-${w}.png` });
    }
  }
  for (const [w, h] of BORDI) { await page.setViewportSize({ width: w, height: h }); await apri('#/orders/packing'); out.bordi[w] = await misura(); }
  await page.evaluate(() => window.IshtarModuli.imposta('reale')); await page.waitForTimeout(800);
  await page.setViewportSize({ width: 1100, height: 800 });
  await apri('#/orders/packing');
  out.reali = await misura();
  await page.screenshot({ path: `${DIR}ordini-packing-reali-1100.png` });
  out.falliti = falliti;
  return out;
}
