// Ticket 23 (23/12/2026): resi (elenco, scelta all'arrivo, reso di una vendita della cassa, scheda), conferma di
// eliminazione di una recensione, registro spese e finestra con la ricevuta allegata. In «Dati demo», IT e EN, a
// 1920/1440/1280/820/390 in outputs/riferimento-t23/nostro/<lingua>/<stato>-<w>.png, più il tema chiaro a 1440 in italiano.
// Prepara gli esempi una volta sola nel profilo vuoto; ogni richiesta che non è GET si ferma qui. Due-tre minuti.
// Uso: node tools/prove-schermo/esegui.mjs demo tools/prove-schermo/foto-t23.js; poi controlla-catture.py e affianca.py.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', USCITA = 'outputs/riferimento-t23/nostro';
  const errori = [], misure = {};
  const guarda = p => { p.on('pageerror', e => errori.push('pageerror: ' + e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type())) errori.push(`${m.type()}: ${m.text()}`.slice(0, 200)); }); };
  guarda(page);
  await page.context().route('**/api/**', r => (r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 200, contentType: 'application/json', body: '{}' })));
  const stato = (p, f) => p.evaluate(`(async () => { const s = (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt; return (${f})(s); })()`);
  const apri = async (p, via, sel) => { await p.goto('about:blank'); await p.goto(`${BASE}#/${via}`); await p.waitForSelector(sel, { timeout: 20000 }); await p.waitForTimeout(1500); };
  const d = p => p.locator('dialog.il-azioni-dialog');

  // Esempi: un reso approvato resta in arrivo, uno del banco nasce ricevuto, una spesa ha la sua ricevuta.
  await apri(page, 'orders/returns', '.il-resi-table tbody tr');
  const vendita = await stato(page, `s => { const c = new Set(s.returns.map(r => r.order)); return s.orders.filter(o => o.channel === 'shop' && o.fulfil === 'collected' && o.pay === 'paid' && !c.has(o.id)).sort((a, b) => b.t - a.t).slice(0, 2).map(o => o.n); }`);
  const aprireCassa = async (p, n) => { await p.locator('.il-avvia-reso').first().click(); await p.waitForTimeout(400); await d(p).locator('input[name="ordine"]').fill(`#${n}`); await d(p).locator('[type="submit"]').click(); await p.waitForSelector('dialog.il-azioni-dialog select[name="dest"]'); await p.waitForTimeout(400); };
  await aprireCassa(page, vendita[0]);
  await d(page).locator('select[name="motivo"]').selectOption('taglia'); await d(page).locator('[type="submit"]').click(); await page.waitForTimeout(1800);
  const alBanco = await stato(page, `s => s.returns.find(r => r.dest)?.id`), inArrivo = await stato(page, `s => s.returns.find(r => r.step === 1)?.id`);
  await apri(page, 'finances/expenses', '[data-allega]');
  const spesa = await page.locator('.il-fin__registro tr', { has: page.locator('[data-allega]') }).first().getAttribute('data-id');
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.locator(`tr[data-id="${spesa}"] [data-allega]`).click()]);
  await fc.setFiles({ name: 'fattura dicembre.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF') }); await page.waitForTimeout(1800);

  const STATI = {
    resi: async p => { await apri(p, 'orders/returns', '.il-resi-table tbody tr'); },
    'resi-scelta': async p => { await apri(p, `orders/returns/${inArrivo}`, '.drawer [data-il-reso]'); await p.locator('.drawer__foot .btn--primary').click(); await p.waitForSelector('dialog.il-azioni-dialog[open]'); },
    'resi-cassa': async p => { await apri(p, 'orders/returns', '.il-resi-table tbody tr'); await aprireCassa(p, vendita[1]); },
    'resi-scheda': async p => { await apri(p, `orders/returns/${alBanco}`, '.drawer [data-il-reso]'); },
    'recensioni-elimina': async p => { await apri(p, 'customers/reviews', '.il-rec__scheda'); await p.locator('.il-rec__scheda [data-azione="elimina"]').first().click(); await p.waitForSelector('dialog.il-board-dialog[open]'); },
    spese: async p => { await apri(p, 'finances/expenses', `tr[data-id="${spesa}"]`); await p.locator(`tr[data-id="${spesa}"]`).evaluate(e => e.scrollIntoView({ block: 'center' })); },
    'spese-finestra': async p => { await apri(p, 'finances/expenses', `tr[data-id="${spesa}"]`); await p.locator(`tr[data-id="${spesa}"] [data-modifica]`).click(); await p.waitForSelector('dialog.il-fin-dialog[open]'); },
  };
  const misura = () => {
    const zona = document.querySelector('dialog[open]') ?? document.querySelector('.drawer') ?? document.querySelector('.view');
    const nome = e => (typeof e.className === 'string' && e.className ? e.className : e.tagName).slice(0, 40);
    return { largo: document.scrollingElement.scrollWidth > innerWidth + 1,
      fuori: [...new Set([...zona.querySelectorAll('*')].filter(e => { if (e.closest('.table-wrap, .chips, .filters, .seg')) return false; const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map(nome))].slice(0, 5),
      tagliati: [...new Set([...zona.querySelectorAll('button, .pill, b, span, h2')].filter(e => !e.children.length && e.clientWidth && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').map(e => `${nome(e)}: ${e.innerText.slice(0, 30)}`))].slice(0, 5) };
  };
  let fila = Promise.resolve();
  const scatta = (p, path) => (fila = fila.then(async () => { await p.bringToFront(); await p.waitForTimeout(650); await p.screenshot({ path }); }));
  for (const lingua of ['it', 'en']) {
    await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
    // Due finestre per volta: cinque insieme hanno fatto cadere Chromium per la memoria.
    const larghezze = [[1920, 1080], [1440, 900], [1280, 800], [820, 1180], [390, 844]];
    const giro = async () => { for (let l; (l = larghezze.shift());) await una(l); };
    const una = async ([w, h]) => {
      const p = await page.context().newPage(); guarda(p);
      await p.setViewportSize({ width: w, height: h });
      for (const [nome, vai] of Object.entries(STATI)) {
        try { await vai(p); await scatta(p, `${USCITA}/${lingua}/${nome}-${w}.png`); const m = await p.evaluate(misura); if (m.largo || m.fuori.length || m.tagliati.length) misure[`${lingua}-${nome}-${w}`] = m; }
        catch (e) { errori.push(`${lingua}-${nome}-${w}: ${String(e).slice(0, 160)}`); }
      }
      await p.close();
    };
    await Promise.all([giro(), giro()]);
  }
  await page.evaluate(() => { localStorage.setItem('ishtar:lingua', 'it'); });
  await apri(page, 'home', '.ibtn--theme');
  if (await page.evaluate(() => document.documentElement.dataset.theme) !== 'light') { await page.click('.ibtn--theme'); await page.waitForTimeout(1300); }
  for (const nome of ['resi-scelta', 'spese-finestra', 'recensioni-elimina']) { await STATI[nome](page); await page.waitForTimeout(700); await page.screenshot({ path: `${USCITA}/it/${nome}-chiaro-1440.png` }); }
  return { tema: await page.evaluate(() => document.documentElement.dataset.theme), alBanco, inArrivo, misure, errori };
}
