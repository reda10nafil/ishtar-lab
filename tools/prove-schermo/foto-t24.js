// Ticket 24 (23/12/2026): i difetti generali non hanno una pagina del riferimento, quindi si confronta com'era e com'è.
// FASE=prima|dopo sceglie la cartella: outputs/riferimento-t24/<fase>/<lingua>/<stato>-<w>.png, in «Dati demo», IT e EN, a
// 1920/1440/1280/820/390. Ogni richiesta che non è GET si ferma qui. Due-tre minuti.
// Uso: FASE=dopo node tools/prove-schermo/esegui.mjs demo tools/prove-schermo/foto-t24.js; poi controlla-catture.py e
// affianca.py --rif outputs/riferimento-t24/prima/it --nostro outputs/riferimento-t24/dopo/it --fuori …/affiancate/it.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', USCITA = `outputs/riferimento-t24/${process.env.FASE === 'prima' ? 'prima' : 'dopo'}`;
  const errori = [], misure = {};
  const guarda = p => { p.on('pageerror', e => errori.push('pageerror: ' + e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type())) errori.push(`${m.type()}: ${m.text()}`.slice(0, 200)); }); };
  guarda(page);
  await page.context().route('**/api/**', r => (r.request().method() === 'GET' ? r.continue() : r.fulfill({ status: 200, contentType: 'application/json', body: '{}' })));
  const apri = async (p, via, sel = '.view') => { await p.goto('about:blank'); await p.goto(`${BASE}#/${via}`); await p.waitForSelector(sel, { timeout: 20000 }); await p.waitForTimeout(1300); };
  const prodotto = await page.evaluate(async () => (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt.products.find(x => x.price > 10)?.id);
  const STATI = {
    home: p => apri(p, 'home'),
    'ordine-rimborsato': p => apri(p, 'orders/all/4138', '.drawer'),
    prodotto: p => apri(p, `products/catalogue/${prodotto}`, 'form.pd__priceform'),
    collezioni: p => apri(p, 'products/collections'),
    ingrosso: p => apri(p, 'channels/wholesale'),
    vetrina: p => apri(p, 'channels/storefront'),
    chat: p => apri(p, 'chats/open'),
    spedizioni: p => apri(p, 'settings/shipping'),
    aiuto: p => apri(p, 'help'),
    app: p => apri(p, 'apps/browse'),
  };
  const misura = () => {
    const zona = document.querySelector('dialog[open]') ?? document.querySelector('.drawer') ?? document.querySelector('.view');
    const nome = e => (typeof e.className === 'string' && e.className ? e.className : e.tagName).slice(0, 40);
    return { largo: document.scrollingElement.scrollWidth > innerWidth + 1,
      fuori: [...new Set([...zona.querySelectorAll('*')].filter(e => { if (e.closest('.table-wrap, .chips, .filters, .seg, .il-board, .board, .kanban')) return false; const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map(nome))].slice(0, 5) };
  };
  let fila = Promise.resolve();
  const scatta = (p, path) => (fila = fila.then(async () => { await p.bringToFront(); await p.waitForTimeout(450); await p.screenshot({ path }); }));
  for (const lingua of ['it', 'en']) {
    await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
    const larghezze = [[1920, 1080], [1440, 900], [1280, 800], [820, 1180], [390, 844]];
    const una = async ([w, h]) => {
      const p = await page.context().newPage(); guarda(p);
      await p.setViewportSize({ width: w, height: h });
      for (const [nome, vai] of Object.entries(STATI)) {
        try { await vai(p); await scatta(p, `${USCITA}/${lingua}/${nome}-${w}.png`); const m = await p.evaluate(misura); if (m.largo || m.fuori.length) misure[`${lingua}-${nome}-${w}`] = m; }
        catch (e) { errori.push(`${lingua}-${nome}-${w}: ${String(e).slice(0, 160)}`); }
      }
      await p.close();
    };
    const giro = async () => { for (let l; (l = larghezze.shift());) await una(l); };
    await Promise.all([giro(), giro()]);
  }
  // Menu a icone a 761×900: tutte le voci devono stare sopra il taglio.
  await page.setViewportSize({ width: 761, height: 900 });
  await apri(page, 'home');
  await page.screenshot({ path: `${USCITA}/it/menu-761.png` });
  return { misure, errori };
}
