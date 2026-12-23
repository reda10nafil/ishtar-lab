async (page) => {
  // Gesti sulla packing board dopo la correzione delle larghezze (21/12/2026, sera), in «Dati demo» (nulla va al server):
  // trascinamento col mouse a 1100 (avanti e ritorno), a 820 dopo aver fatto scorrere la board (rilascio su «Spediti» →
  // conferma, annullata), scorrimento col dito a 390 partendo da una scheda, barra di scorrimento in tema scuro e chiaro.
  // Rimette tema e «Dati reali» com'erano.
  const DIR = 'C:/Users/reda_/Desktop/redx/outputs/riferimento-fase1/board/';
  const out = {};
  const pronto = async () => { await page.waitForLoadState('networkidle'); await page.waitForFunction(() => !!window.IshtarModuli, null, { timeout: 15000 }); await page.waitForTimeout(2500); };
  const apri = async () => { await page.goto('about:blank'); await page.goto('http://127.0.0.1:4273/ishtar-lab/#/orders/packing'); await pronto(); };
  const conteggi = () => page.evaluate(() => [...document.querySelectorAll('.view .board > .lane')].map(l => Number(l.querySelector('.lane__head .badge, .lane__head span, .lane__head em')?.textContent) || l.querySelectorAll('.dcard').length));
  const centro = async sel => { const b = await page.locator(sel).first().boundingBox(); return { x: b.x + b.width / 2, y: b.y + Math.min(b.height / 2, 60) }; };
  const trascina = async (da, a) => {
    await page.mouse.move(da.x, da.y); await page.mouse.down();
    for (let i = 1; i <= 12; i++) { await page.mouse.move(da.x + (a.x - da.x) * i / 12, da.y + (a.y - da.y) * i / 12); await page.waitForTimeout(16); }
    await page.mouse.up(); await page.waitForTimeout(900);
  };
  const temaPrima = await page.evaluate(() => localStorage.getItem('lumelle:theme'));
  await page.goto('about:blank'); await page.goto('http://127.0.0.1:4273/ishtar-lab/#/home'); await pronto();
  // Prima che i dati reali siano letti, imposta('demo') non trova cosa sostituire e la demo resta vuota.
  if (await page.evaluate(() => window.IshtarModuli.modalita !== 'reale')) { await page.evaluate(() => localStorage.setItem('ishtar:modalita-dati', 'reale')); await page.reload(); await pronto(); }
  await page.waitForFunction(() => window.IshtarModuli.reali.size > 0, null, { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => window.IshtarModuli.imposta('demo')); await page.waitForTimeout(1500);

  // 1100: avanti e ritorno.
  await page.setViewportSize({ width: 1100, height: 800 }); await apri();
  out.c1100prima = await conteggi();
  const id = await page.evaluate(() => document.querySelector('.view .board > .lane[data-col="unfulfilled"] .dcard')?.dataset.id);
  await trascina(await centro(`.view .board > .lane[data-col="unfulfilled"] .dcard[data-id="${id}"]`), await centro('.view .board > .lane[data-col="packed"] .lane__head'));
  out.c1100dopo = await conteggi();
  out.colonnaDopo = await page.evaluate(id => document.querySelector(`.view .board .dcard[data-id="${id}"]`)?.closest('.lane')?.dataset.col, id);
  // La scheda finisce in fondo alla colonna, anche fuori dalla vista: prima si porta a vista, poi si trascina di lato.
  await page.locator(`.view .board .dcard[data-id="${id}"]`).evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(500);
  const ripresa = await centro(`.view .board .dcard[data-id="${id}"]`);
  await trascina(ripresa, { x: (await centro('.view .board > .lane[data-col="unfulfilled"]')).x, y: ripresa.y });
  out.colonnaRitorno = await page.evaluate(id => document.querySelector(`.view .board .dcard[data-id="${id}"]`)?.closest('.lane')?.dataset.col, id);
  out.c1100ritorno = await conteggi();

  // 820: board fatta scorrere di una colonna, rilascio da «Preparati» su «Spediti» → conferma (annullata con Esc).
  await page.setViewportSize({ width: 820, height: 1180 }); await apri();
  await page.evaluate(() => { const b = document.querySelector('.view .board'); const l = b.querySelectorAll(':scope > .lane'); b.scrollLeft = l[1].offsetLeft - l[0].offsetLeft; });
  await page.waitForTimeout(600);
  out.s820 = await page.evaluate(() => document.querySelector('.view .board').scrollLeft);
  await trascina(await centro('.view .board > .lane[data-col="packed"] .dcard'), await centro('.view .board > .lane[data-col="shipped"] .lane__head'));
  out.conferma820 = await page.evaluate(() => !!document.querySelector('dialog[open], .il-board-dialog'));
  await page.keyboard.press('Escape'); await page.waitForTimeout(600);
  out.c820dopoAnnullo = await conteggi();

  // 390: scorrimento col dito partendo da una scheda.
  await page.setViewportSize({ width: 390, height: 844 }); await apri();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const p = await centro('.view .board > .lane[data-col="unfulfilled"] .dcard');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] });
  for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p.x - 22 * i, y: p.y + i }] }); await page.waitForTimeout(12); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(900);
  out.dito390 = await page.evaluate(() => { const b = document.querySelector('.view .board'); const l = b.querySelectorAll(':scope > .lane'); return { scrollLeft: Math.round(b.scrollLeft), secondaColonna: Math.round(l[1].offsetLeft - l[0].offsetLeft), schedaAperta: !!document.querySelector('.drawer.is-open, .drawer[open], dialog[open]') }; });
  await page.screenshot({ path: `${DIR}ordini-packing-390-dito.png` });
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false });

  // Barra di scorrimento a 820, in fondo alla board: tema scuro, poi chiaro.
  await page.setViewportSize({ width: 820, height: 1180 });
  for (const tema of ['"dark"', '"light"']) {
    await page.evaluate(t => localStorage.setItem('lumelle:theme', t), tema); await apri();
    await page.evaluate(() => { const b = document.querySelector('.view .board'); b.scrollLeft = 120; b.scrollIntoView({ block: 'end' }); scrollBy(0, 40); });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${DIR}barra-820-${tema.replaceAll('"', '')}.png` });
  }
  await page.evaluate(t => t === null ? localStorage.removeItem('lumelle:theme') : localStorage.setItem('lumelle:theme', t), temaPrima);
  await page.evaluate(() => window.IshtarModuli.imposta('reale'));
  await page.setViewportSize({ width: 1280, height: 800 });
  await apri();
  out.fine = await page.evaluate(() => [window.IshtarModuli.modalita, localStorage.getItem('lumelle:theme')]);
  return out;
}
