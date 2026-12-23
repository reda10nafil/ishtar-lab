// Piani, ticket 02 (23/12/2026): il pannello usato con le dita, senza mouse né tastiera, in «Dati demo». Un contesto da
// telefono (390) e uno da tavoletta (820) con eventi di tocco veri del browser: barra in basso, «Altro», scheda aperta e
// chiusa, schede che scorrono fino all'ultima, tabella larga, board (scorrere, avanti, menu, pressione lunga), «Nuovo».
// Misura anche i comandi troppo piccoli per un dito (sotto 24 px, WCAG 2.2) e quelli che si vedono solo passando col mouse.
// È il tocco emulato da Chromium, non un dito su un telefono. Ogni scrittura si ferma qui. Un minuto e mezzo.
// Uso: node tools/prove-schermo/esegui.mjs demo tools/prove-schermo/prova-tocco.js   Attesi: falliti: [], errori: [].
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', controlli = [], errori = [], scritture = [], misure = {};
  const prova = (nome, ok, letto) => controlli.push([ok ? 'ok' : 'NO', nome, ...(ok ? [] : [letto])]);
  const profilo = await page.context().storageState(), browser = page.context().browser();
  const apriContesto = async (w, h) => {
    const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, storageState: profilo });
    await c.route('**/api/**', r => {
      if (r.request().method() === 'GET') return r.continue();
      scritture.push(`${r.request().method()} ${new URL(r.request().url()).pathname}`);
      return r.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"fermata dalla prova"}' });
    });
    const p = await c.newPage(), cdp = await c.newCDPSession(p);
    p.on('pageerror', e => errori.push(`${w}: ${e.message}`));
    p.on('console', m => { if (['error', 'warning'].includes(m.type())) errori.push(`${w}: ${m.text()}`.slice(0, 200)); });
    const tocco = (type, punti) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punti });
    // Un dito che si appoggia, resta fermo quanto serve, si sposta e si stacca.
    const striscia = async (da, a, { fermo = 0, passi = 14 } = {}) => {
      await tocco('touchStart', [da]); await p.waitForTimeout(fermo);
      for (let i = 1; i <= passi; i++) { await tocco('touchMove', [{ x: da.x + (a.x - da.x) * i / passi, y: da.y + (a.y - da.y) * i / passi }]); await p.waitForTimeout(16); }
      await tocco('touchEnd', []); await p.waitForTimeout(700);
    };
    const apri = async via => { await p.goto('about:blank'); await p.goto(`${BASE}#/${via}`); await p.waitForSelector('.view > *', { timeout: 20000 }); await p.waitForTimeout(1500); };
    const centro = async l => { const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
    return { c, p, striscia, apri, centro };
  };
  const via = p => p.evaluate(() => location.hash);
  const colonna = (p, id) => p.evaluate(x => document.querySelector(`.view .board .dcard[data-id="${x}"]`)?.closest('.lane')?.dataset.col ?? null, id);

  // ---------- telefono ----------
  {
    const { c, p, striscia, apri, centro } = await apriContesto(390, 844);
    await apri('home');
    prova('telefono: contesto col tocco e in demo', await p.evaluate(() => matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0 && window.IshtarModuli.modalita === 'demo'));
    await p.locator('.tabbar [data-id="orders"]').tap(); await p.waitForTimeout(1500);
    prova('barra in basso: Ordini', (await via(p)).startsWith('#/orders'), await via(p));
    await p.locator('.tabbar__more').tap(); await p.waitForTimeout(900);
    const altro = p.locator('.allpages');
    prova('«Altro» si apre', await altro.isVisible());
    const fogli = await p.evaluate(() => { const e = document.querySelector('.allpages'); let s = e; while (s && s.scrollHeight <= s.clientHeight + 1) s = s.parentElement; return s ? { alto: s.scrollHeight - s.clientHeight } : null; });
    if (fogli?.alto > 0) {
      const b = await altro.boundingBox(), y = Math.min(780, b.y + b.height - 40);
      const primaY = b.y; await striscia({ x: 195, y }, { x: 195, y: y - 300 });
      prova('«Altro» scorre col dito', (await altro.boundingBox()).y < primaY, [primaY, (await altro.boundingBox()).y]);
    }
    await p.locator('.allpages a, .allpages button').filter({ hasText: /^Analisi/ }).first().tap(); await p.waitForTimeout(1500);
    prova('da «Altro» si arriva ad Analisi e il foglio si chiude', (await via(p)).startsWith('#/analytics') && !(await altro.isVisible()), await via(p));

    // Schede (sottopagine) più larghe dello schermo: si scorre fino all'ultima e si apre.
    await apri('settings/store');
    const strisciaSchede = await p.evaluate(() => { const e = [...document.querySelectorAll('.view *')].find(x => x.scrollWidth > x.clientWidth + 8 && /(auto|scroll)/.test(getComputedStyle(x).overflowX) && x.querySelectorAll('a,button').length > 3); if (!e) return null; e.dataset.provaSchede = '1'; const r = e.getBoundingClientRect(); return { y: r.y + r.height / 2, n: e.querySelectorAll('a,button').length }; });
    prova('Impostazioni: le schede scorrono di lato', !!strisciaSchede);
    if (strisciaSchede) {
      for (let i = 0; i < 4; i++) await striscia({ x: 340, y: strisciaSchede.y }, { x: 60, y: strisciaSchede.y });
      const ultima = p.locator('[data-prova-schede] a, [data-prova-schede] button').last(), b = await ultima.boundingBox();
      prova('Impostazioni: col dito si arriva all’ultima scheda', b.x >= 0 && b.x + b.width <= 391, b);
      const prima = await via(p); await p.waitForTimeout(600); await ultima.tap();
      for (let i = 0; i < 15 && (await via(p)) === prima; i++) await p.waitForTimeout(200);
      prova('Impostazioni: l’ultima scheda si apre', (await via(p)) !== prima, [await via(p), await ultima.textContent()]);
    }

    // Tabella degli ordini: scorre di lato dentro il suo riquadro, la pagina no; la riga apre la scheda, il dito la chiude.
    await apri('orders/all');
    const tabella = await p.evaluate(() => { const e = [...document.querySelectorAll('.view *')].find(x => x.querySelector('table') && x.scrollWidth > x.clientWidth + 8 && /(auto|scroll)/.test(getComputedStyle(x).overflowX)); if (!e) return null; e.dataset.provaTabella = '1'; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { y: Math.min(700, Math.max(r.y + 60, 200)), nascosto: e.scrollWidth - e.clientWidth }; });
    if (tabella) {
      await striscia({ x: 330, y: tabella.y }, { x: 60, y: tabella.y });
      const dopo = await p.evaluate(() => ({ s: document.querySelector('[data-prova-tabella]').scrollLeft, pagina: document.scrollingElement.scrollLeft }));
      prova('Ordini: la tabella scorre col dito, la pagina resta ferma', dopo.s > 20 && dopo.pagina === 0, dopo);
    }
    misure.tabellaOrdini390 = tabella ? `scorre di ${tabella.nascosto} px` : 'sta tutta nello schermo';
    await apri('orders/all');
    await p.locator('.view tbody tr').first().tap(); await p.waitForSelector('.drawer', { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(900);
    const scheda = p.locator('.drawer').first();
    prova('Ordini: la riga apre la scheda', await scheda.isVisible());
    const corpo = await p.evaluate(() => { const e = [...document.querySelectorAll('.drawer, .drawer *')].find(x => x.scrollHeight > x.clientHeight + 40 && /(auto|scroll)/.test(getComputedStyle(x).overflowY)); if (!e) return null; e.dataset.provaCorpo = '1'; return e.scrollHeight - e.clientHeight; });
    if (corpo) {
      for (let i = 0; i < 1 + Math.ceil(corpo / 350); i++) await striscia({ x: 195, y: 640 }, { x: 195, y: 200 });
      const r = await p.evaluate(() => { const e = document.querySelector('[data-prova-corpo]'); return e.scrollHeight - e.clientHeight - e.scrollTop; });
      prova('Scheda ordine: col dito si arriva in fondo', r < 4, r);
    }
    await p.locator('.drawer__head button[aria-label], .drawer button[aria-label="Chiudi"]').filter({ visible: true }).last().tap(); await p.waitForTimeout(900);
    prova('Scheda ordine: si chiude col dito', !(await scheda.isVisible().catch(() => false)) && (await via(p)) === '#/orders/all', await via(p));

    // Board: scorrere, pulsante «avanti», menu «…», pressione lunga con trascinamento.
    await apri('orders/packing');
    const carta = p.locator('.view .board > .lane[data-col="unfulfilled"] .dcard').first(), id = await carta.getAttribute('data-id');
    await carta.scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
    const q = await centro(carta); await striscia({ x: 300, y: q.y }, { x: 60, y: q.y });
    prova('Board: scorre di lato partendo da una scheda', await p.evaluate(() => document.querySelector('.view .board').scrollLeft > 100), await p.evaluate(() => document.querySelector('.view .board').scrollLeft));
    prova('Board: scorrendo la scheda non si apre e non si sposta', (await via(p)) === '#/orders/packing' && (await colonna(p, id)) === 'unfulfilled', [await via(p), await colonna(p, id)]);
    await p.evaluate(() => { document.querySelector('.view .board').scrollLeft = 0; }); await p.waitForTimeout(700);
    await p.locator(`.view .dcard[data-id="${id}"] [data-menu]`).tap(); await p.waitForTimeout(500);
    const voci = await p.evaluate(() => [...document.querySelectorAll('[role="menu"] [role="menuitem"], .pop button')].filter(e => e.getClientRects().length).map(e => e.textContent.trim()));
    prova('Board: il menu «…» si apre col dito', voci.length > 0, voci);
    await p.touchscreen.tap(195, 90); await p.waitForTimeout(500);
    prova('Board: toccando fuori il menu si chiude', await p.evaluate(() => ![...document.querySelectorAll('[role="menu"], .pop')].some(e => e.getClientRects().length)));
    await p.locator(`.view .dcard[data-id="${id}"] [data-avanti]`).tap(); await p.waitForTimeout(1200);
    prova('Board: «avanti» sposta la scheda senza trascinare', (await colonna(p, id)) === 'packed', await colonna(p, id));

    // Board dell'ingrosso (codice originale, con moduli/scorri-board.mjs): strisciare scorre e non apre, toccare apre.
    await apri('channels/wholesale');
    const trattativa = p.locator('.view .board .dcard').first();
    await trattativa.evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(500);
    const t = await centro(trattativa); await striscia({ x: 250, y: t.y }, { x: 20, y: t.y });
    prova('Ingrosso: la board scorre partendo da una scheda', await p.evaluate(() => document.querySelector('.view .board').scrollLeft > 100), await p.evaluate(() => document.querySelector('.view .board').scrollLeft));
    prova('Ingrosso: strisciando non si apre niente', !(await p.locator('dialog[open], .modal, .il-modal').first().isVisible().catch(() => false)));
    await p.evaluate(() => { document.querySelector('.view .board').scrollLeft = 0; }); await p.waitForTimeout(700);
    await trattativa.tap(); await p.waitForTimeout(900);
    prova('Ingrosso: il tocco apre la trattativa, con i passaggi da scegliere', await p.locator('.chips button', { hasText: /^Ordinato$/ }).last().isVisible().catch(() => false), await p.evaluate(() => [...document.querySelectorAll('.chips button')].map(e => e.textContent).slice(-6)));
    prova('telefono: nessuna pagina più larga dello schermo', await p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1));

    // Comandi troppo piccoli o visibili solo col mouse, su ogni pagina del menu.
    for (const v of ['home', 'orders/all', 'orders/packing', 'orders/returns', 'products/catalogue', 'products/inventory', 'products/collections', 'customers/people', 'customers/reviews', 'channels/till', 'channels/wholesale', 'discounts/codes', 'finances/overview', 'finances/expenses', 'invoices', 'marketing/campaigns', 'analytics/sales', 'settings/store', 'settings/appearance', 'apps/browse', 'help']) {
      await apri(v);
      const m = await p.evaluate(async () => {
        const visto = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden'; };
        const nome = e => (e.getAttribute('aria-label') || e.textContent.trim() || e.className?.toString() || e.tagName).slice(0, 40);
        const comandi = [...document.querySelectorAll('.view button, .view a[href], .view input, .view select, .view [role="button"], .view [role="switch"], .top button, .tabbar a, .tabbar button')].filter(visto);
        // Un campo nascosto dentro la sua etichetta si tocca dall'etichetta.
        const area = e => { const l = /INPUT/.test(e.tagName) ? e.closest('label') : null; return (l ?? e).getBoundingClientRect(); };
        const scatole = comandi.map(e => ({ e, r: area(e) }));
        // WCAG 2.5.8: sotto 24 px va bene se nel cerchio di 24 px attorno al centro non c'è un altro comando; esclusi i link nel testo.
        const piccoli = scatole.filter(({ e, r }) => {
          if (r.width >= 24 && r.height >= 24) return false;
          if (e.tagName === 'A' && getComputedStyle(e).display === 'inline' && e.parentElement.textContent.trim().length > e.textContent.trim().length + 12) return false;
          const x = r.x + r.width / 2, y = r.y + r.height / 2;
          return scatole.some(o => o.e !== e && !o.e.contains(e) && !e.contains(o.e) && Math.hypot(Math.max(o.r.x - x, 0, x - o.r.right), Math.max(o.r.y - y, 0, y - o.r.bottom)) < 12);
        }).map(({ e, r }) => `${nome(e)} ${Math.round(r.width)}×${Math.round(r.height)}`);
        // Trasparenti ma toccabili: le righe più in basso compaiono scorrendo, quindi prima si portano a vista. Ciò che non
        // riceve tocchi (pointer-events: none, come il carrello vuoto della cassa) è spento apposta.
        const spento = e => { for (let x = e; x && x !== document.body; x = x.parentElement) if (Number(getComputedStyle(x).opacity) < 0.05) return true; return false; };
        const nascosti = [];
        for (const e of comandi.filter(e => e.tagName !== 'INPUT' && getComputedStyle(e).pointerEvents !== 'none' && spento(e)).slice(0, 12)) {
          e.scrollIntoView({ block: 'center' });
          for (let i = 0; i < 12 && spento(e); i++) await new Promise(r => setTimeout(r, 100));
          if (spento(e)) nascosti.push(nome(e));
        }
        scrollTo(0, 0);
        return { piccoli: [...new Set(piccoli)].slice(0, 6), nascosti: [...new Set(nascosti)].slice(0, 6) };
      });
      // Ciò che è più largo dello schermo dentro un riquadro che scorre: col dito si arriva in fondo e la pagina resta ferma.
      const larghi = await p.evaluate(() => [...document.querySelectorAll('.view *')].filter(e => e.scrollWidth > e.clientWidth + 8 && e.clientWidth > 80 && /(auto|scroll)/.test(getComputedStyle(e).overflowX) && e.getClientRects().length).slice(0, 4).map((e, i) => { e.dataset.provaLargo = i; return i; }));
      for (const i of larghi) {
        const l = p.locator(`[data-prova-largo="${i}"]`); await l.evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(400);
        const b = await l.boundingBox(); if (!b) continue;
        const y = Math.min(Math.max(b.y + Math.min(b.height / 2, 200), 110), 730), resto = () => l.evaluate(e => e.scrollWidth - e.clientWidth - Math.abs(e.scrollLeft));
        let prima = Infinity, ora = await resto();
        for (let n = 0; n < 12 && ora > 3 && ora < prima; n++) { prima = ora; await striscia({ x: Math.min(b.x + b.width - 25, 350), y }, { x: Math.max(b.x + 20, 40), y }); ora = await resto(); }
        const nome = await l.evaluate(e => e.className.toString().slice(0, 30) || e.tagName);
        prova(`${v}: «${nome}» scorre col dito fino in fondo`, ora <= 3 && (await p.evaluate(() => document.scrollingElement.scrollLeft)) === 0, { resto: ora });
      }
      if (m.piccoli.length || m.nascosti.length) misure[v] = m;
      prova(`${v}: comandi abbastanza grandi per un dito`, !m.piccoli.length, m.piccoli);
      prova(`${v}: nessun comando visibile solo col mouse`, !m.nascosti.length, m.nascosti);
    }
    await c.close();
  }

  // ---------- tavoletta ----------
  {
    const { c, p, striscia, apri, centro } = await apriContesto(820, 1180);
    await apri('home');
    await p.locator('.side [data-key="products"]').first().tap(); await p.waitForTimeout(1500);
    prova('tavoletta: il menu a icone apre Prodotti', (await via(p)).startsWith('#/products'), await via(p));
    await p.locator('.top__new').tap(); await p.waitForTimeout(500);
    const voce = p.locator('.pop [role="menuitem"], .pop button').first();
    prova('tavoletta: «Nuovo» si apre', await voce.isVisible());
    await p.touchscreen.tap(400, 900); await p.waitForTimeout(500);
    prova('tavoletta: toccando fuori «Nuovo» si chiude', !(await voce.isVisible().catch(() => false)));
    await apri('orders/packing');
    const da = p.locator('.view .board > .lane[data-col="unfulfilled"] .dcard').first(), id = await da.getAttribute('data-id');
    const meta = await centro(p.locator('.view .board > .lane[data-col="packed"] .lane__head'));
    const inizio = await da.boundingBox();
    await striscia({ x: inizio.x + 60, y: inizio.y + 30 }, meta, { fermo: 420 });
    await p.waitForTimeout(700);
    prova('tavoletta: pressione lunga e trascinamento spostano la scheda', (await colonna(p, id)) === 'packed', await colonna(p, id));
    await apri('channels/wholesale');
    const primo = await p.evaluate(() => { const e = [...document.querySelectorAll('.view .board .lane:not(:last-child) .dcard')][0], r = e.getBoundingClientRect(); return { id: e.dataset.flipId, da: Number(e.closest('.lane').dataset.stage), x: r.x + 60, y: r.y + 30 }; });
    const meta2 = await centro(p.locator(`.view .board .lane[data-stage="${primo.da + 1}"] .lane__head`));
    await striscia({ x: primo.x, y: primo.y }, meta2, { fermo: 420 }); await p.waitForTimeout(900);
    const dove = await p.evaluate(id => document.querySelector(`.view .board .dcard[data-flip-id="${id}"]`)?.closest('.lane')?.dataset.stage, primo.id);
    prova('tavoletta: nell’ingrosso la pressione lunga trascina ancora', dove === String(primo.da + 1), [primo.da, dove]);
    await c.close();
  }
  return { superati: controlli.filter(x => x[0] === 'ok').length, falliti: controlli.filter(x => x[0] === 'NO').map(x => x.slice(1)), misure, scritture: [...new Set(scritture)], errori: [...new Set(errori)] };
}
