// Giro della console (23/12/2026, dal ticket 16; prima si rifaceva a mano a ogni ticket): apre le pagine del pannello nella
// modalità già accesa, a 1440 e a 390, IT, quattro schede alla volta, circa un minuto. Riporta errori e avvisi per pagina,
// pagine vuote e scorrimento orizzontale. Ogni richiesta non GET verso /api/ viene fermata e registrata.
// In demo fotografa anche Impostazioni › Negozio a 820 e 390, IT/EN, con l'obiettivo del mese scritto e poi a zero.
// Attesi: pagine: {} e scritture: []. Uso: browser_run_code_unsafe con filename.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', contesto = page.context(), USCITA = 'outputs/riferimento-t16/nostro';
  const VIE = `/analytics/builder /analytics/sales /analytics/traffic /apps/browse /apps/installed /channels/storefront /channels/till /channels/wholesale /chats/open /chats/closed /customers/people /customers/reviews
    /customers/segments /discounts/codes /discounts/gift /finances/overview /finances/payouts /finances/expenses /help /home /invoices /marketing/automations /marketing/campaigns /orders/all
    /orders/drafts /orders/packing /orders/returns /products/catalogue /products/collections /products/inventory /settings/alerts /settings/appearance /settings/data /settings/shipping /settings/store /settings/team`.split(/\s+/);
  const esito = { modalita: await page.evaluate(() => IshtarModuli.modalita), pagine: {}, vie: {}, foto: [] }, scritture = [];
  const lingua = await page.evaluate(() => localStorage.getItem('ishtar:lingua'));
  const rotta = async r => {
    if (r.request().method() === 'GET') return r.continue();
    scritture.push(r.request().method() + ' ' + new URL(r.request().url()).pathname);
    return r.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"fermata dalla prova"}' });
  };
  const pronta = async p => {
    await p.waitForFunction(() => window.IshtarModuli && document.querySelector('.view')?.innerText.trim().length > 20, null, { timeout: 30000 });
    if (esito.modalita === 'reale') await p.waitForFunction(() => IshtarModuli.reali?.size >= 20, null, { timeout: 30000 });
    await p.waitForTimeout(1300);
  };
  await contesto.route('**/api/**', rotta);
  try {
    await page.evaluate(() => localStorage.setItem('ishtar:lingua', 'it'));
    const giri = [1440, 390].flatMap(w => VIE.map(via => [w, via]));
    const lavora = async () => {
      const p = await contesto.newPage();
      let note = [];
      p.on('pageerror', e => note.push('pageerror: ' + e.message.slice(0, 160)));
      p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') note.push(`${m.type()}: ${m.text()}`.slice(0, 160)); });
      for (let g; (g = giri.shift());) {
        const [w, via] = g; note = [];
        try {
          await p.setViewportSize({ width: w, height: w === 390 ? 844 : 900 });
          await p.goto('about:blank'); await p.goto(BASE + '#' + via, { waitUntil: 'domcontentloaded' }); await pronta(p);
          const m = await p.evaluate(() => ({ hash: location.hash.slice(1), largo: document.scrollingElement.scrollWidth - innerWidth }));
          if (m.hash !== via) esito.vie[via] = m.hash;
          if (m.largo > 1) note.push('largo +' + m.largo);
        } catch (e) { note.push('eccezione: ' + String(e).slice(0, 160)); }
        if (note.length) esito.pagine[`${w} ${via}`] = [...new Set(note)];
      }
      await p.close();
    };
    await Promise.all([1, 2, 3, 4].map(lavora));
    if (esito.modalita === 'demo') for (const l of ['it', 'en']) {
      await page.evaluate(x => localStorage.setItem('ishtar:lingua', x), l);
      for (const [w, h] of [[820, 1180], [390, 844]]) {
        const p = await contesto.newPage(); await p.setViewportSize({ width: w, height: h });
        await p.goto(BASE + '#/settings/store', { waitUntil: 'domcontentloaded' }); await pronta(p);
        const campo = p.locator('.field', { hasText: l === 'it' ? 'Obiettivo' : 'goal' }).first();
        for (const [nome, v] of [['mese', '24000'], ['zero', '0']]) {
          await campo.locator('input').fill(v); await p.waitForTimeout(300);
          if (nome === 'zero') { await p.locator('button', { hasText: l === 'it' ? /^Salva/ : /^Save/ }).first().click(); await p.waitForTimeout(500); }
          await campo.scrollIntoViewIfNeeded();
          const m = await campo.evaluate(e => ({ nota: e.querySelector('small')?.innerText, tagliato: e.scrollWidth - e.clientWidth, destra: Math.round(e.getBoundingClientRect().right) }));
          await p.screenshot({ path: `${USCITA}/${l}/impostazioni-${nome}-${w}.png` });
          esito.foto.push([l, w, nome, m.nota, m.tagliato, m.destra]);
        }
        await p.close();
      }
    }
  } catch (e) { esito.eccezione = String(e).slice(0, 300); } finally {
    await contesto.unroute('**/api/**', rotta);
    await page.evaluate(l => (l ? localStorage.setItem('ishtar:lingua', l) : localStorage.removeItem('ishtar:lingua')), lingua);
  }
  return { ...esito, scritture: [...new Set(scritture)] };
}
