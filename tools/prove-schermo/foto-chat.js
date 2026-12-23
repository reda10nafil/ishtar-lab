// Ticket 20 (23/12/2026): catture della pagina Chat in italiano e inglese a 1920/1440/1280/820/390, in «Dati demo» con le
// chat finte (prima: chat-finte.js attivo; se prova-chat.js è già passata, rilanciarlo due volte per ripartire da capo).
// Misura anche testi tagliati e sbordamenti. Circa 60 secondi. Uscita: outputs/riferimento-t20/nostro/<lingua>/.
// Uso: browser_run_code_unsafe con filename; poi affianca.py --pagine elenco,conversazione.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', USCITA = 'outputs/riferimento-t20/nostro', esito = { guai: {}, errori: [] };
  if (!page.context().__chat) return 'manca chat-finte.js';
  await page.goto(BASE + '#/home'); await page.waitForTimeout(2500);
  if (await page.evaluate(() => IshtarModuli.modalita) !== 'demo') { await page.evaluate(() => IshtarModuli.imposta('demo')); await page.waitForTimeout(1500); }
  // Una cliente con ordini che la demo ha davvero (nome inventato): così gruppo, evasione e collegamenti si vedono.
  const vera = await page.evaluate(async () => {
    const { wt } = await import('/ishtar-lab/assets/kit-BLRx7j0_.js'), di = c => wt.orders.filter(o => o.customer === c.id).sort((a, b) => b.t - a.t);
    const c = wt.customers.find(x => di(x).length >= 4), suoi = di(c), totali = [189, 249, 215.5, 89, 120];
    return { cliente: { id: c.id, nome: 'Giulia', cognome: 'Prova', email: 'giulia@prova.test', telefono: '+39 000 000 0000', citta: 'Torino', note: 'Preferisce essere scritta la sera.', ordini: suoi.length, speso: 1249.5, creato_il: new Date(c.since).toISOString(), ultimo_ordine: new Date(suoi[0].t).toISOString() }, ordini: suoi.map((o, i) => ({ id: o.id, numero: o.n || o.id, stato: 'pending', totale: totali[i % 5], valuta: 'eur', bozza: false, creato_il: new Date(o.t).toISOString() })) };
  });
  page.context().__chat.usaCliente(vera.cliente, vera.ordini);
  const misura = p => p.evaluate(() => {
    const via = [], visibile = e => e.getClientRects().length > 0;
    if (document.documentElement.scrollWidth > innerWidth + 1) via.push(`pagina larga ${document.documentElement.scrollWidth}`);
    for (const e of document.querySelectorAll('.chat .btn, .chat .chip, .chat .pill, .chat-scheda__numeri dd, .chat-scheda__numeri dt, .chat__chi b, .tabs a')) if (visibile(e) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible') via.push(`tagliato: ${e.textContent.slice(0, 40)}`);
    // «Apri profilo» deve vedersi senza scorrere la scheda.
    const b = document.querySelector('.chat-scheda__profilo'), s0 = b?.closest('.chat__scheda, .drawer');
    if (b && s0 && b.getBoundingClientRect().bottom > Math.min(innerHeight, s0.getBoundingClientRect().bottom)) via.push('«Apri profilo» sotto il taglio');
    if (document.querySelector('.chat-scheda__segni') && !b) via.push('manca «Apri profilo»');
    const i = document.querySelector('.chat__strumenti input');
    if (i && visibile(i)) { const c = document.createElement('canvas').getContext('2d'), s = getComputedStyle(i); c.font = s.font; const serve = c.measureText(i.placeholder).width, c0 = i.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight); if (serve > c0) via.push(`segnaposto ${Math.round(serve)} in ${Math.round(c0)}`); }
    return via;
  });
  for (const lingua of ['it', 'en']) {
    await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
    let fila = Promise.resolve();
    const scatta = (p, o) => (fila = fila.then(async () => { await p.bringToFront(); await p.waitForTimeout(350); await p.screenshot(o); }));
    await Promise.all([[1920, 1080], [1440, 900], [1280, 800], [820, 1180], [390, 844]].map(async ([w, h]) => {
      const p = await page.context().newPage();
      p.on('console', m => { if (['error', 'warning'].includes(m.type())) esito.errori.push(`${lingua} ${w} ${m.text().slice(0, 140)}`); });
      p.on('pageerror', e => esito.errori.push(`${lingua} ${w} ${e.message}`));
      try {
        await p.setViewportSize({ width: w, height: h });
        for (const [nome, dove] of [['elenco', 'chats/open'], ['conversazione', 'chats/open/cv_1'], ['email', 'chats/open/cv_3'], ['conclusa', 'chats/closed/cv_4']]) {
          await p.goto('about:blank'); await p.goto(`${BASE}#/${dove}`, { waitUntil: 'domcontentloaded' });
          await p.waitForSelector('.chat', { timeout: 20000 }); await p.waitForTimeout(2200);
          await scatta(p, { path: `${USCITA}/${lingua}/${nome}-${w}.png` });
          const g = await misura(p); if (g.length) esito.guai[`${lingua} ${nome} ${w}`] = g;
          if (nome === 'conversazione' && w <= 820) { await p.locator('.chat__azioni .btn').first().click(); await p.waitForTimeout(900); await scatta(p, { path: `${USCITA}/${lingua}/cliente-${w}.png` }); const g1 = await misura(p); if (g1.length) esito.guai[`${lingua} cliente ${w}`] = g1; }
        }
      } finally { await p.close(); }
    }));
  }
  await page.evaluate(() => localStorage.removeItem('ishtar:lingua'));
  return esito;
}
