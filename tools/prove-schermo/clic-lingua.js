// Prova dei clic nelle due lingue (fase 2, lingue). Apre menu, finestre e fogli che il giro delle pagine non vede,
// senza mai salvare nulla (Esc per chiudere), e raccoglie errori della console e testi visibili dell'altra lingua.
// Percorso: menu «Nuovo» e le sue tre finestre, menu dell'account, notifiche, foglio «Altro» a 390, Registra spesa,
// nuova fattura, origine dei dati, scheda e modifica di un prodotto, Personalizza campi, la finestra di un connettore, menu «Sposta» di una
// carta della board, un riquadro dell'Aiuto. Rimette la lingua com'era; ogni richiesta che non è GET viene fermata. In
// `falliti` ciò che non si è trovato e i testi dell'altra lingua.
async (page) => {
  const errori = [], scritture = [];
  const rotta = r => (r.request().method() === 'GET' ? r.continue() : (scritture.push(`${r.request().method()} ${new URL(r.request().url()).pathname}`), r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"fermata dalla prova"}' })));
  await page.context().route('**/api/**', rotta);
  page.on('pageerror', e => errori.push('pageerror: ' + e.message.slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(m.type() + ': ' + m.text().slice(0, 200)); });
  page.on('dialog', d => d.dismiss().catch(() => {}));
  const base = 'http://127.0.0.1:4273/ishtar-lab/';
  const linguaPrima = await page.evaluate(() => localStorage.getItem('ishtar:lingua'));

  const raccogli = (lingua) => page.evaluate(async (lingua) => {
    // Come in giro-lingua.js: i nomi scritti da chi usa il negozio non si traducono.
    const s0 = (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt;
    const nomi = [...['products', 'collections', 'campaigns', 'deals', 'customers', 'suppliers', 'expenses', 'stockists', 'discounts', 'reviews'].flatMap(k => (Array.isArray(s0[k]) ? s0[k] : []).flatMap(x => [x.name, x.title, x.supplier, x.vendor, x.subject, x.label, x.text, x.body, x.quote])),
      ...(s0.returns ?? []).map(r => r.reason).filter(m => window.IshtarLingua?.protetto(m)), // il motivo scritto dal cliente, ripreso negli avvisi
      'Shop all', 'Fatture in Cloud', 'API setup with Instagram login'].filter(x => typeof x === 'string' && x.length > 3).sort((a, b) => b.length - a.length);
    const senzaNomi = s => nomi.reduce((x, n) => x.split(n).join(' '), s.replace(/“[^”]+” — .+$/, ' ')) // una citazione firmata resta com'è
     .replace(/\b[a-z]+[’']/gi, ' ');
    const EN = /\b(the|and|of|to|for|with|your|you|is|are|was|be|this|that|from|by|on|at|not|yet|all|add|save|cancel|delete|edit|close|open|show|hide|orders?|customers?|products?|items?|paid|unpaid|drafts?|returns?|refund(?:ed|s)?|shipped|delivered|packed|today|yesterday|week|month|year|days?|hours?|sales|total|search|export|import|settings|help|view|more|less|ready|back|next|done|none|any|each|every|than|over|here|there|what|when|where|who|how|why|can|will|have|has|its|an|new|store|shop|stock|left|last|first|name|price|phone|address|notes?|choose|select|upload|photos?|fields?|type|required|optional|create|send|copy|remove)\b/i;
    const IT = /\b(il|lo|gli|di|del|della|dei|delle|che|non|con|una|uno|nessun[oa]?|ancora|questo|questa|sono|ordini|clienti|prodotti|spese|fatture|bozze|resi|pagat[oi]|spedit[oi]|consegnat[oi]|preparat[oi]|oggi|ieri|mese|anno|giorni|salva|annulla|elimina|modifica|chiudi|cerca|tutti|tutte|nuov[oaie]|dati|reali|negozio|cassa|ingrosso|nome|prezzo|scegli|campi|foto|aggiungi|crea|invia|registra)\b/i;
    const re = lingua === 'it' ? EN : IT;
    const protetto = window.IshtarLingua?.protetto || (() => false);
    const ok = ['Ishtar Lab', 'Ishtar Hub', 'VIP', 'Email', 'Online', 'Marketing', 'Team', 'Chat', 'App', 'SKU', 'IVA', 'CSV', 'PDF'];
    const fuori = new Set();
    const zone = [...document.querySelectorAll('dialog[open], .drawer, .sheet, .menu, [role="menu"], [role="dialog"], .popover, .il-modal, .toast')];
    for (const z of zone.length ? zone : [document.body]) {
      const w = document.createTreeWalker(z, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())) {
        const s = n.nodeValue.replace(/\s+/g, ' ').trim();
        if (!s || !/[A-Za-z]{2}/.test(s)) continue;
        const el = n.parentElement;
        if (!el || el.closest('[translate="no"]:not(html), script, style, input, textarea, select, [aria-hidden="true"]')) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (protetto(s) || ok.includes(s) || s.includes('@')) continue;
        if (re.test(senzaNomi(s))) fuori.add(s.slice(0, 110));
      }
      for (const el of z.querySelectorAll('[placeholder], [aria-label], [title]')) {
        for (const a of ['placeholder', 'aria-label', 'title']) {
          const v = el.getAttribute(a);
          if (v && !protetto(v) && !ok.includes(v) && re.test(senzaNomi(v))) fuori.add(`@${a}: ${v.slice(0, 90)}`);
        }
      }
    }
    return [...fuori];
  }, lingua);

  const vai = async (h, ms = 1300) => { await page.evaluate(x => { location.hash = x; }, h); await page.waitForTimeout(ms); };
  const rimaste = []; // finestre chiuse ma ancora disegnate: coprirebbero la pagina
  const chiudi = async () => {
    await page.keyboard.press('Escape'); await page.waitForTimeout(450);
    for (const d of await page.evaluate(() => [...document.querySelectorAll('dialog:not([open])')].filter(d => d.getBoundingClientRect().width).map(d => d.getAttribute('aria-label') || d.className))) rimaste.push(d);
  };
  const clic = async (sel, ms = 900) => { const el = await page.$(sel); if (!el) return false; await el.click(); await page.waitForTimeout(ms); return true; };

  const risultato = {};
  for (const lingua of ['it', 'en']) {
    const passi = {};
    const segna = async (nome, fatto) => { const f = fatto ? await raccogli(lingua) : null; passi[nome] = fatto ? (f.length ? f : 'ok') : 'non trovato'; };
    await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('about:blank');
    await page.goto(base + '#/home');
    await page.waitForTimeout(2500);

    // Menu «Nuovo» e le sue tre finestre
    for (let i = 0; i < 3; i++) {
      if (!(await clic('.top__new'))) { await segna('menu nuovo', false); break; }
      if (i === 0) await segna('menu nuovo', true);
      const voci = await page.$$('[role="menu"] [role="menuitem"], .menu button, .menu [role="menuitem"]');
      if (!voci[i]) { await chiudi(); break; }
      await voci[i].click(); await page.waitForTimeout(1000);
      await segna(`nuovo ${i + 1}`, true);
      await chiudi();
    }
    await segna('origine dei dati', await clic('.top .il-modalita')); await chiudi();
    await segna('menu account', await clic('button.me')); await chiudi();
    await segna('notifiche', await clic('.top button[aria-haspopup]:not(.top__new):not(.me), button[aria-label*="otific"]')); await chiudi();

    // Finanze › Spese: Registra spesa; Fatture: nuova fattura
    await vai('#/finances/expenses');
    await segna('registra spesa', await clic('.view .btn--primary')); await chiudi();
    await vai('#/invoices');
    await segna('nuova fattura', await clic('.view .btn--primary')); await chiudi();

    // Prodotti: scheda, modifica, Personalizza campi
    await vai('#/products/catalogue', 1600);
    if (await clic('.view .ptile, .view table tbody tr', 1100)) {
      await segna('scheda prodotto', true);
      const mod = await page.$$('.drawer button');
      const b = [];
      for (const x of mod) if (/Edit details|Modifica dettagli/.test(await x.innerText())) b.push(x);
      if (b[0]) { await b[0].click(); await page.waitForTimeout(1100); await segna('modifica prodotto', true); await chiudi(); }
      await chiudi();
    } else await segna('scheda prodotto', false);
    const pc = [];
    for (const x of await page.$$('.view .page-head button, .view button.btn')) if (/Customise fields|Personalizza campi/.test(await x.innerText())) pc.push(x);
    if (pc[0]) { await pc[0].click(); await page.waitForTimeout(1000); await segna('personalizza campi', true); await chiudi(); } else await segna('personalizza campi', false);

    // Connettori: finestra del primo
    await vai('#/apps/connectors', 1600);
    await segna('finestra connettore', await clic('.view .btn--sm.btn--primary', 1100)); await chiudi();

    // Board di preparazione: menu «Sposta» della prima carta
    await vai('#/orders/packing', 1600);
    await segna('menu carta board', await clic('.view button[aria-label^="Sposta l’ordine"], .view button[aria-label^="Move order"]', 800)); await chiudi();

    // Aiuto: un riquadro
    await vai('#/help', 1300);
    await segna('riquadro aiuto', await clic('.view .il-aiuto__riquadro', 700));

    // Foglio «Altro» a 390
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('about:blank');
    await page.goto(base + '#/home');
    await page.waitForTimeout(2300);
    await segna('foglio altro 390', await clic('.tabbar__more', 1100));
    await chiudi();
    risultato[lingua] = passi;
  }
  await page.evaluate(l => (l ? localStorage.setItem('ishtar:lingua', l) : localStorage.removeItem('ishtar:lingua')), linguaPrima);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.context().unroute('**/api/**', rotta);
  const passi = Object.entries(risultato).flatMap(([l, p]) => Object.entries(p).map(([k, v]) => [`${l} ${k}`, v]));
  return { superati: passi.filter(([, v]) => v === 'ok').length, falliti: [...passi.filter(([, v]) => v !== 'ok'), ...rimaste.map(d => ['resta sullo schermo da chiusa', d])], scritture, errori: errori.slice(0, 20) };
}
