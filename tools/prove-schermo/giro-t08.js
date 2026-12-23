async (page) => {
  // Ticket 08 (fase 3, layout a tutte le larghezze, 22/12/2026): giro di misura su ogni pagina e ogni scheda del menu,
  // in «Dati demo», alla lingua di globalThis.__T08_LINGUA (default 'it'; per l'inglese cambiare la riga LINGUA). Misura:
  // scorrimento orizzontale della pagina, elementi oltre il bordo destro non dentro un contenitore che scorre, contenitori
  // che scorrono di lato con contenuto nascosto (schede, tabelle), testi tagliati coi puntini, marchio e briciola della
  // barra in alto tagliati, elementi coperti dal chip «Dati demo/reali». Screenshot della vista (non della pagina intera)
  // in outputs/riferimento-t08/giro/<lingua>/<vista>-<w>.png. Alla fine torna su «Dati reali» e rimette la lingua.
  const LINGUA = globalThis.__T08_LINGUA || 'it';
  const DIR = `C:/Users/reda_/Desktop/redx/outputs/riferimento-t08/giro/${LINGUA}/`;
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  // LARGHEZZE=1920,1440 nell'ambiente ne guarda solo alcune: tutte.mjs divide il giro in tre parti che vanno insieme.
  const SOLO = globalThis.process?.env?.LARGHEZZE?.split(',').map(Number);
  const LARG = [[1920, 1080], [1440, 900], [1280, 800], [1100, 800], [820, 1180], [390, 844]].filter(([w]) => !SOLO || SOLO.includes(w));
  const SEZIONI = ['#/home', '#/orders/all', '#/products', '#/customers', '#/chats', '#/analytics', '#/marketing', '#/finances',
    '#/invoices', '#/discounts', '#/channels/storefront', '#/apps', '#/settings', '#/help'];
  const misura = () => page.evaluate(() => {
    const W = innerWidth;
    const nome = el => (el.className && typeof el.className === 'string' ? el.className.trim().split(/\s+/)[0] : el.tagName.toLowerCase());
    const scorre = el => { for (let p = el.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 1) return true; } return false; };
    const visibile = el => el.offsetParent || getComputedStyle(el).position === 'fixed';
    const fuori = [], tagliati = [], scorrevoli = [];
    for (const el of document.querySelectorAll('.view *, .top *')) {
      if (!visibile(el)) continue;
      const r = el.getBoundingClientRect(); if (r.width <= 1) continue; // anche i testi per i soli lettori di schermo (1×1 px)
      if (r.right > W + 1 && !scorre(el)) fuori.push(nome(el) + '@' + Math.round(r.right));
      const s = getComputedStyle(el);
      if (el.childElementCount === 0 && el.textContent.trim() && el.scrollWidth > el.clientWidth + 1 && (s.textOverflow === 'ellipsis' || s.overflow === 'hidden' || s.overflowX === 'hidden')) tagliati.push(nome(el) + ':' + el.textContent.trim().slice(0, 28));
      if (/(auto|scroll)/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) scorrevoli.push(nome(el) + ' nasconde ' + (el.scrollWidth - el.clientWidth) + 'px');
    }
    const b = document.querySelector('.top__brand b'), cr = document.querySelector('.crumbs');
    const taglio = el => el && el.offsetParent ? (el.scrollWidth > el.clientWidth + 1 ? el.textContent.trim() : '') : null;
    // Chip dell'origine dei dati: cosa copre in fondo alla pagina (dove si arriva scorrendo).
    const chip = document.querySelector('.il-modalita');
    let copre = [];
    if (chip && !chip.closest('.top')) { // nella barra in alto (fissa) il contenuto ci passa sotto: non è coprire
      const c = chip.getBoundingClientRect();
      for (const el of document.querySelectorAll('.view button, .view a, .view td, .view .pill, .view b, .view strong')) {
        if (!el.offsetParent) continue;
        const r = el.getBoundingClientRect();
        if (r.right > c.left && r.left < c.right && r.bottom > c.top && r.top < c.bottom) copre.push(nome(el) + ':' + el.textContent.trim().slice(0, 20));
      }
    }
    return { scrollX: document.scrollingElement.scrollWidth > W + 1 ? document.scrollingElement.scrollWidth : 0,
      fuori: [...new Set(fuori)].slice(0, 8), tagliati: [...new Set(tagliati)].slice(0, 12), scorrevoli: [...new Set(scorrevoli)].slice(0, 6),
      marchio: taglio(b), briciola: taglio(cr) || [...(cr ? cr.querySelectorAll('b') : [])].map(taglio).filter(Boolean).join(' '), chipCopre: copre.slice(0, 6), h1: document.querySelector('.view h1')?.textContent.trim() };
  });
  const out = {};
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(BASE + '#/home'); await page.waitForTimeout(800);
  const linguaPrima = await page.evaluate(() => localStorage.getItem('ishtar:lingua'));
  await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), LINGUA);
  await page.goto('about:blank'); await page.goto(BASE + '#/home');
  await page.waitForFunction(() => window.IshtarModuli && window.IshtarModuli.reali.has('orders'), null, { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => window.IshtarModuli.imposta('demo')); await page.waitForTimeout(1500);
  for (const [w, h] of LARG) {
    await page.setViewportSize({ width: w, height: h });
    for (const sez of SEZIONI) {
      await page.goto('about:blank'); await page.goto(BASE + sez); await page.waitForTimeout(1700);
      const schede = await page.evaluate(() => [...document.querySelectorAll('.view .tabs button, .view .tabs a')].length);
      for (let i = 0; i < Math.max(1, schede); i++) {
        if (schede) {
          await page.evaluate(i => { const b = [...document.querySelectorAll('.view .tabs button, .view .tabs a')][i]; b?.click(); scrollTo(0, 0); }, i);
          await page.waitForTimeout(1100);
        }
        const vista = (await page.evaluate(() => location.hash)).replace(/^#\//, '').replace(/\//g, '-') || 'home';
        await page.screenshot({ path: `${DIR}${vista}-${w}.png` });
        const m = await misura();
        await page.evaluate(() => scrollTo(0, document.scrollingElement.scrollHeight)); await page.waitForTimeout(350);
        m.chipInFondo = (await misura()).chipCopre;
        out[`${vista}-${w}`] = m;
      }
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => window.IshtarModuli.imposta('reale')); await page.waitForTimeout(2500);
  await page.evaluate(l => { if (l) localStorage.setItem('ishtar:lingua', l); else localStorage.removeItem('ishtar:lingua'); }, linguaPrima);
  out.fine = await page.evaluate(() => ({ modalita: window.IshtarModuli.modalita, lingua: localStorage.getItem('ishtar:lingua') }));
  await page.goto('about:blank');
  out.fine.viste = Object.keys(out).length - 1; // quante ne ha guardate, prima di togliere quelle a posto
  // Nel risultato restano solo le viste con qualcosa da guardare, e di ognuna solo le misure non vuote.
  for (const [k, m] of Object.entries(out)) {
    if (k === 'fine') continue;
    for (const [c, v] of Object.entries(m)) if (c !== 'h1' && (!v || (Array.isArray(v) && !v.length))) delete m[c];
    if (Object.keys(m).every(c => c === 'h1')) delete out[k];
  }
  return out;
}
