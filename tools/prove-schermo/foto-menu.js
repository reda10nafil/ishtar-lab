// Ticket 18 (23/12/2026): menu, barra in alto e telefono in demo, IT e EN. Foto in outputs/riferimento-t18/nostro/<lingua>/:
// menu-<w>.png a 1920/1440/1280/820/390, crea-1440.png, altro-390.png, più menu-chiaro-1440.png. Misure a ogni finestra:
// quanto scorre il menu, voci con contatore sotto il bordo, testi tagliati, contatori letti. Circa 50 secondi. Prima:
// in «Dati reali» chat-finte.js attivo (il contatore di Chat altrimenti è zero); va anche in demo. Rimette lingua, tema e finestra.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', USCITA = 'outputs/riferimento-t18/nostro';
  const FOTO = [[1920, 1080], [1440, 900], [1280, 800], [820, 1180], [390, 844]], SOLO_MISURE = [[1366, 650], [1280, 720], [1100, 800], [1024, 768], [761, 900], [360, 740]];
  const vista = page.viewportSize(), errori = [], esito = { misure: {} };
  const ascolta = p => { p.on('pageerror', e => errori.push('pageerror: ' + e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type())) errori.push(`${m.type()}: ${m.text()}`.slice(0, 200)); }); };
  const apri = async (p, dove = 'home') => { await p.goto('about:blank'); await p.goto(`${BASE}#/${dove}`, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.il-cr__ultimi', { timeout: 20000 }); await p.waitForTimeout(1900); };
  let fila = Promise.resolve();
  const scatta = (p, nome) => (fila = fila.then(async () => { await p.bringToFront(); await p.waitForTimeout(250); await p.screenshot({ path: `${USCITA}/${nome}.png` }); }));
  const misura = p => p.evaluate(() => {
    const visto = e => e && e.getClientRects().length > 0, nav = document.querySelector('.side .snav'), barra = document.querySelector('.tabbar');
    const fondo = visto(nav) ? nav.getBoundingClientRect().bottom : 0;
    const taglia = s => [...document.querySelectorAll(s)].filter(e => visto(e) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).fontSize !== '0px').map(e => e.textContent.slice(0, 30));
    return {
      scorre: visto(nav) ? nav.scrollHeight - nav.clientHeight : null,
      sotto: visto(nav) ? [...nav.querySelectorAll('.snav__item')].filter(e => e.getBoundingClientRect().bottom > fondo + 1).map(e => e.dataset.key) : null,
      numeri: [...document.querySelectorAll('.side .snav__count')].filter(visto).map(e => `${e.closest('a').dataset.key}=${e.textContent}`).join(' ') || null,
      nomi: [...document.querySelectorAll('.side .snav__item[aria-label]')].filter(e => visto(e) && e.querySelector('.snav__count')).map(e => e.getAttribute('aria-label')),
      telefono: visto(barra) ? [...barra.querySelectorAll('a,button')].map(e => e.getAttribute('aria-label') ?? e.textContent) : null,
      badge: (b => (visto(b) ? (r => ({ x: Math.round(r.x), y: Math.round(r.y), dentro: r.right < innerWidth, icona: Math.round(b.parentElement.querySelector('svg').getBoundingClientRect().right) }))(b.getBoundingClientRect()) : null))(barra?.querySelector('.ibtn__badge')),
      tagliati: taglia('.side .snav__group, .side .snav__label, .tabbar a, .tabbar button, .crumbs, .crumbs b'), largo: document.scrollingElement.scrollWidth > innerWidth + 1,
      tema: visto(document.querySelector('.ibtn--theme')), account: visto(document.querySelector('.me')),
    };
  });
  const chiavi = await page.evaluate(() => ({ l: localStorage.getItem('ishtar:lingua'), t: localStorage.getItem('lumelle:theme') }));
  try {
    esito.modalita = await page.evaluate(() => IshtarModuli.modalita);
    // Dal ticket 24 la demo non ha chat: per vedere il contatore di Chat si gira in «Dati reali» con chat-finte.js.
    if (esito.modalita === 'reale' && !page.context().__chat) return { ...esito, manca: 'chat-finte.js' };
    for (const lingua of ['it', 'en']) {
      await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
      await Promise.all([...FOTO, ...SOLO_MISURE].map(async ([w, h], i) => {
        const p = await page.context().newPage(); ascolta(p);
        await p.setViewportSize({ width: w, height: h });
        await apri(p);
        esito.misure[`${lingua}-${w}x${h}`] = await misura(p);
        if (i < FOTO.length) await scatta(p, `${lingua}/menu-${w}`);
        if (w === 1440) { await (fila = fila.then(async () => { await p.bringToFront(); await p.click('.top__new'); await p.waitForTimeout(500); })); await scatta(p, `${lingua}/crea-1440`); }
        if (w === 390) { await (fila = fila.then(async () => { await p.bringToFront(); await p.click('.tabbar__more'); await p.waitForTimeout(900); })); await scatta(p, `${lingua}/altro-390`); }
        await p.close();
      }));
    }
    await page.evaluate(() => { localStorage.setItem('ishtar:lingua', 'it'); localStorage.setItem('lumelle:theme', '"light"'); });
    await page.setViewportSize({ width: 1440, height: 900 }); await apri(page); await scatta(page, 'it/menu-chiaro-1440');
  } catch (e) { esito.eccezione = String(e).slice(0, 400); } finally {
    await page.evaluate(({ l, t }) => { for (const [k, v] of [['ishtar:lingua', l], ['lumelle:theme', t]]) v ? localStorage.setItem(k, v) : localStorage.removeItem(k); }, chiavi).catch(() => {});
    if (vista) await page.setViewportSize(vista);
  }
  return { ...esito, errori: [...new Set(errori)], scritture: page.context().__chat?.scritture };
}
