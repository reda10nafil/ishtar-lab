async (page) => {
  // Menu laterale: gruppo Money visibile senza scorrere (ticket 15, 21/12/2026 notte). Per ogni pagina con o senza
  // sottovoci misura, a varie misure: scorrimento del menu, fondo di Discounts rispetto al fondo visibile del menu
  // (meno i 22 px della sfumatura), pillola sulla voce aperta, altezza del piede. PROVA = CSS da provare (vuoto: si
  // misura il file vero). Screenshot del menu in outputs/riferimento-fase1/menu/. Alla fine chiude su «Dati reali».
  const PROVA = '';
  const DIR = 'C:/Users/reda_/Desktop/redx/outputs/riferimento-fase1/menu/';
  const MISURE = [[1280, 800], [1440, 900], [1920, 1080], [1280, 720], [1366, 650], [1100, 800]];
  const SEZIONI = ['#/home', '#/orders', '#/products', '#/customers', '#/chats', '#/analytics', '#/marketing', '#/finances', '#/invoices', '#/discounts', '#/channels/storefront', '#/apps', '#/settings'];
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const apri = async (hash) => {
    await page.goto('about:blank');
    await page.goto('http://127.0.0.1:4273/ishtar-lab/' + hash);
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => !!window.IshtarModuli, null, { timeout: 15000 });
    if (PROVA) await page.addStyleTag({ content: PROVA });
    await page.waitForTimeout(1600);
  };
  const misura = () => page.evaluate(() => {
    const n = document.querySelector('.snav'); const nb = n.getBoundingClientRect();
    const voce = t => [...n.querySelectorAll('a.snav__item')].find(a => a.textContent.trim().startsWith(t));
    const disc = voce('Discounts')?.getBoundingClientRect();
    const fin = voce('Finances')?.getBoundingClientRect();
    const attiva = n.querySelector('a.snav__item[aria-current=page]') || [...n.querySelectorAll('a.snav__item')].find(a => a.parentElement.querySelector('.snav__subs a[aria-current=page]'));
    const pill = n.querySelector('.snav__pill');
    const pr = pill?.getBoundingClientRect(), ar = attiva?.getBoundingClientRect();
    const altezze = [...new Set([...n.querySelectorAll('a.snav__item')].map(a => Math.round(a.getBoundingClientRect().height)))];
    return {
      rail: document.documentElement.classList.contains('is-rail'), scrollTop: Math.round(n.scrollTop), sh: n.scrollHeight, ch: n.clientHeight,
      moneyVisibile: !!disc && !!fin && n.scrollTop === 0 && fin.top >= nb.top && disc.bottom <= nb.bottom - 22 + 0.5,
      margine: disc ? Math.round(nb.bottom - 22 - disc.bottom) : null,
      pillola: pill ? { stile: pill.getAttribute('style'), voceTop: ar ? Math.round(ar.top - nb.top + n.scrollTop) : null, voceAlta: ar ? Math.round(ar.height) : null } : null,
      righe: altezze, piede: Math.round(document.querySelector('.side__foot').getBoundingClientRect().height),
    };
  });
  const out = {};
  await apri('#/home');
  if (await page.evaluate(() => window.IshtarModuli.modalita !== 'reale')) { await page.evaluate(() => window.IshtarModuli.imposta('reale')); await page.waitForTimeout(800); }
  for (const [w, h] of MISURE) {
    await page.setViewportSize({ width: w, height: h });
    out[`${w}x${h}`] = {};
    for (const s of SEZIONI) {
      await apri(s);
      out[`${w}x${h}`][s] = await misura();
      if (s === '#/orders' || s === '#/finances') await page.screenshot({ path: `${DIR}menu-${s.slice(2).replace('/', '-')}-${w}x${h}.png`, clip: { x: 0, y: 0, width: Math.min(w, 420), height: h } });
    }
  }
  // Ridimensionamento dal vivo attraverso la soglia: la pillola deve restare sulla voce aperta.
  await page.setViewportSize({ width: 1440, height: 1000 }); await apri('#/orders');
  await page.setViewportSize({ width: 1280, height: 800 }); await page.waitForTimeout(1200);
  out.dalVivo = await misura();
  out.modalita = await page.evaluate(() => window.IshtarModuli.modalita);
  return out;
}
