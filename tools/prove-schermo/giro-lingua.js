// Giro di copertura delle lingue (fase 2, ticket 03-04). Per ogni lingua (it, en) apre ogni pagina del menu e ogni sua
// scheda, più la ricerca ⌘K e alcune schede laterali, e raccoglie i testi VISIBILI che sembrano dell'altra lingua.
// Salta i dati (guardia di lingua/strato.js: nomi, città, codici, note…), gli elementi con translate="no" e i campi.
// Risultato completo in window.__giroLingua (da salvare con browser_evaluate in outputs/riferimento-fase2/giro-lingua.json). Va lanciato in «Dati demo» (si vedono più testi); alla fine
// rimette la lingua com'era. Uso: browser_run_code_unsafe con filename.
async (page) => {
  const errori = [], dove = () => page.url().split('#')[1] ?? '';
  page.on('pageerror', e => errori.push(`${dove()} pageerror: ${e.message.slice(0, 200)}`));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(`${dove()} ${m.type()}: ${m.text().slice(0, 200)}`); });
  await page.setViewportSize({ width: 1440, height: 900 });
  const base = 'http://127.0.0.1:4273/ishtar-lab/';
  const linguaPrima = await page.evaluate(() => localStorage.getItem('ishtar:lingua'));

  const raccogli = (lingua) => page.evaluate(async (lingua) => {
    // Nomi scritti da chi usa il negozio (prodotti, collezioni, campagne, trattative, fornitori…): non si traducono.
    const s0 = (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt;
    const nomi = [...['products', 'collections', 'campaigns', 'deals', 'customers', 'suppliers', 'expenses', 'stockists', 'discounts', 'reviews'].flatMap(k => (Array.isArray(s0[k]) ? s0[k] : []).flatMap(x => [x.name, x.title, x.supplier, x.vendor, x.subject, x.label, x.text, x.body, x.quote])),
      'Shop all', 'Behind the', 'The Autumn', 'Fatture in Cloud', 'Il tuo stile, in ogni dettaglio.'].filter(x => typeof x === 'string' && x.length > 3).sort((a, b) => b.length - a.length);
    const senzaNomi = s => nomi.reduce((x, n) => x.split(n).join(' '), s).replace(/\b[a-z]+[’']/gi, ' '); // «all’ingrosso» non è «all»
    const EN = /\b(the|and|of|to|for|with|your|you|is|are|was|be|this|that|from|by|on|at|not|yet|all|add|save|cancel|delete|edit|close|open|show|hide|orders?|customers?|products?|items?|paid|unpaid|drafts?|returns?|refund(?:ed|s)?|shipped|delivered|packed|today|yesterday|week|month|year|days?|hours?|sales|total|search|export|import|settings|help|view|more|less|ready|back|next|done|none|any|each|every|than|over|here|there|what|when|where|who|how|why|can|will|have|has|its|an|new|store|shop|stock|left|last|first)\b/i;
    const IT = /\b(il|lo|gli|di|del|della|dei|delle|che|non|con|una|uno|nessun[oa]?|ancora|questo|questa|sono|ordini|clienti|prodotti|spese|fatture|bozze|resi|pagat[oi]|spedit[oi]|consegnat[oi]|preparat[oi]|oggi|ieri|mese|anno|giorni|salva|annulla|elimina|modifica|chiudi|cerca|tutti|tutte|nuov[oaie]|dati|reali|negozio|cassa|ingrosso)\b/i;
    const re = lingua === 'it' ? EN : IT;
    const protetto = window.IshtarLingua?.protetto || (() => false);
    const ok = ['Ishtar Lab', 'Ishtar Hub', 'VIP', 'Email', 'Online', 'Marketing', 'Team', 'Chat', 'App', 'SKU', 'IVA', 'CSV', 'PDF', 'Packing board'];
    const fuori = new Set();
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const s = n.nodeValue.replace(/\s+/g, ' ').trim();
      if (!s || !/[A-Za-z]{2}/.test(s)) continue;
      const el = n.parentElement;
      if (!el || el.closest('[translate="no"]:not(html), script, style, noscript, input, textarea, select, [aria-hidden="true"], .il-modalita')) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
      if (protetto(s) || ok.includes(s) || s.includes('@')) continue;
      if (re.test(senzaNomi(s))) fuori.add(s.slice(0, 120));
    }
    for (const el of document.querySelectorAll('[placeholder], [aria-label], [title]')) {
      if (el.closest('[translate="no"]:not(html)')) continue;
      for (const a of ['placeholder', 'aria-label', 'title']) {
        const v = el.getAttribute(a);
        if (v && !protetto(v) && !ok.includes(v) && re.test(senzaNomi(v))) fuori.add(`@${a}: ${v.slice(0, 100)}`);
      }
    }
    return [...fuori];
  }, lingua);

  const risultato = {};
  for (const lingua of ['it', 'en']) {
    await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
    await page.goto('about:blank');
    await page.goto(base + '#/home');
    await page.waitForTimeout(2500);
    const pagine = await page.evaluate(() => [...new Set([...document.querySelectorAll('.snav a[href^="#/"], .snav-fondo a[href^="#/"]')].map(a => a.getAttribute('href')))]);
    const visti = {};
    for (const p of pagine) {
      await page.evaluate(h => { location.hash = h; }, p);
      await page.waitForTimeout(1300);
      const schede = await page.evaluate(() => [...document.querySelectorAll('.view nav.tabs a[href^="#/"]')].map(a => a.getAttribute('href')));
      for (const s of schede.length ? schede : [p]) {
        if (s !== p) { await page.evaluate(h => { location.hash = h; }, s); await page.waitForTimeout(1200); }
        const f = await raccogli(lingua);
        if (f.length) visti[s] = f;
      }
    }
    // Schede laterali e finestre: primo ordine, primo cliente, primo prodotto; ricerca ⌘K
    for (const [h, sel] of [['#/orders/all', '.view table tbody tr'], ['#/customers/people', '.view table tbody tr'], ['#/products/catalogue', '.view .ptile, .view table tbody tr']]) {
      await page.evaluate(x => { location.hash = x; }, h); await page.waitForTimeout(1200);
      const c = await page.$(sel);
      if (c) { await c.click(); await page.waitForTimeout(1200); const f = await raccogli(lingua); if (f.length) visti[h + ' (scheda)'] = f; await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
    }
    await page.keyboard.press('Control+k'); await page.waitForTimeout(500);
    await page.keyboard.type(lingua === 'it' ? 'ordini' : 'orders'); await page.waitForTimeout(500);
    const k = await raccogli(lingua);
    const trovati = await page.evaluate(() => document.querySelectorAll('.finder__item').length);
    if (k.length) visti['⌘K'] = k;
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    const mancanti = await page.evaluate(() => [...(window.IshtarLingua?.mancanti?.entries() || [])].map(([k, v]) => `${v}: ${k}`.slice(0, 120)));
    risultato[lingua] = { pagine: Object.keys(visti).length, testi: Object.values(visti).reduce((a, b) => a + b.length, 0), visti, ricercaTrovati: trovati, mancanti: mancanti.slice(0, 400), nMancanti: mancanti.length };
  }
  await page.evaluate(l => (l ? localStorage.setItem('ishtar:lingua', l) : localStorage.removeItem('ishtar:lingua')), linguaPrima);
  // Il codice gira senza fs: il risultato completo resta nella pagina e si salva con browser_evaluate
  // (function: () => window.__giroLingua, filename: outputs/riferimento-fase2/giro-lingua.json).
  await page.evaluate(d => { window.__giroLingua = d; }, { quando: new Date().toISOString(), risultato, errori });
  return { it: { pagine: risultato.it.pagine, testi: risultato.it.testi, k: risultato.it.ricercaTrovati, mancanti: risultato.it.nMancanti }, en: { pagine: risultato.en.pagine, testi: risultato.en.testi, k: risultato.en.ricercaTrovati, mancanti: risultato.en.nMancanti }, visti: { it: risultato.it.visti, en: risultato.en.visti }, errori: errori.slice(0, 20) };
}
