// Ticket 16 (23/12/2026): la Dashboard in «Dati reali», in due passaggi (circa un minuto).
// 1. Dati veri, nessuna risposta finta: niente visite né numeri inventati, poi Impostazioni › Negozio salvata con
//    l'obiettivo vuoto. È l'UNICA scrittura che passa, e solo se il corpo è uguale a ciò che il server aveva già
//    (esito.salvataggio): serve a provare che le schede si salvano anche senza obiettivo.
// 2. Ordini finti (id `order_t16_…`) e obiettivo del mese 24.000 serviti qui: coda, ultimi ordini, più venduti, spunto,
//    obiettivo; foto IT/EN a 1920/1440/1280/820/390 in outputs/riferimento-t16/nostro/reale-<lingua>/.
// Ogni altra richiesta che non è GET verso /api/ viene fermata e registrata (esito.scritture). Il pannello deve già
// essere su «Dati reali» (IshtarModuli.imposta('reale')). Rimette lingua e finestra. Uso: browser_run_code_unsafe.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', USCITA = 'outputs/riferimento-t16/nostro';
  const vista = page.viewportSize(), contesto = page.context(), errori = [], scritture = [], mosse = [], esito = { misure: {} };
  const suErrore = e => errori.push('pageerror: ' + e.message);
  const suConsole = m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(`${m.type()}: ${m.text()}`.slice(0, 200)); };
  if (await page.evaluate(() => IshtarModuli.modalita) !== 'reale') return { errore: 'il pannello non è su Dati reali' };
  const linguaPrima = await page.evaluate(() => localStorage.getItem('ishtar:lingua'));
  const leggi = async via => (await page.request.get('http://127.0.0.1:4273' + via, { headers: { 'X-Ishtar-Local': '1' } })).json();
  const uguali = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
  const negozioPrima = (await leggi('/api/m/impostazioni')).negozio;
  const scena = { finti: false, ordini: [] };
  const json = (route, dati) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(dati) });
  const rotta = async route => {
    const r = route.request(), via = new URL(r.url()).pathname;
    if (r.method() !== 'GET') {
      if (!scena.finti && via === '/api/m/impostazioni/negozio') {
        const corpo = r.postDataJSON(), stesso = Object.keys(corpo).every(k => JSON.stringify(corpo[k]) === JSON.stringify(negozioPrima[k]));
        esito.salvataggio = { stesso, mensile: corpo.obiettivo_mensile, giornaliero: corpo.obiettivo_giornaliero };
        if (stesso) return route.continue();
      }
      scritture.push(`fermata: ${r.method()} ${via}`);
      return route.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"fermata dalla prova"}' });
    }
    if (!scena.finti) return route.continue();
    if (via === '/api/m/ordini') return json(route, { ordini: scena.ordini.map(o => ({ id: o.id, numero: o.numero, annullato: false, pagamento: o.pagamento })) });
    if (via === '/api/m/ordini/bozze') return json(route, { bozze: [] });
    if (via === '/api/m/ordini/resi') return json(route, { resi: [] });
    if (via === '/api/m/impostazioni') { const d = await (await route.fetch()).json(); d.negozio.obiettivo_mensile = 24000; return json(route, d); }
    const uno = via.match(/^\/api\/m\/ordini\/(order_t16_\d+)$/);
    if (uno) return json(route, { ordine: scena.ordini.find(x => x.id === uno[1]) });
    return route.continue();
  };
  const apri = async (via, p = page) => {
    await p.goto('about:blank');
    await p.goto(BASE + '#' + via, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.IshtarModuli?.reali?.size >= 20, null, { timeout: 60000 });
    await p.waitForSelector(via === '/home' ? '.il-cr__ultimi' : '.field', { timeout: 15000 });
    await p.waitForTimeout(1700);
  };
  const impronta = () => { const v = document.querySelector('.view'); return v.innerText + [...v.querySelectorAll('.card, .chip, .kpi, .hero path')].map(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return [r.left.toFixed(1), r.top.toFixed(1), r.width.toFixed(1), s.opacity, s.strokeDashoffset].join(); }).join('|'); };
  let fila = Promise.resolve();
  const scatta = (p, opzioni) => (fila = fila.then(async () => {
    await p.bringToFront();
    let a = null, ferma = false;
    for (let i = 0; i < 20 && !ferma; i++) { const b = await p.evaluate(impronta); ferma = b === a; a = b; if (!ferma) await p.waitForTimeout(300); }
    if (!ferma) mosse.push(opzioni.path);
    await p.screenshot(opzioni);
  }));
  const schede = () => page.evaluate(() => { const t = s => document.querySelector(s)?.innerText.replace(/\s+/g, ' ').trim() ?? null; return {
    pillola: t('.top a.live'), testata: t('.phead p'), cima: t('.il-cr__cima'), adesso: t('.il-cr__adesso')?.slice(0, 200), obiettivo: t('.il-cr__obiettivo'), menu: t('.side .goal'),
    coda: t('.queue .chead p'), righeCoda: document.querySelectorAll('.queue button').length, venduti: t('.best')?.slice(0, 200), ultimi: t('.il-cr__ultimi tbody tr') ?? t('.il-cr__ultimi')?.slice(0, 120),
    bassi: t('.low')?.slice(0, 120), attivita: t('.feed')?.slice(0, 160), spunto: t('.insight')?.slice(0, 200), nota: t('.il-cr__nota') }; });
  page.on('pageerror', suErrore); page.on('console', suConsole);
  await contesto.route('**/api/**', rotta);
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => localStorage.setItem('ishtar:lingua', 'it'));
    await apri('/home'); esito.veri = await schede();
    await scatta(page, { path: `${USCITA}/reale-it/home-dati-veri-1440.png`, fullPage: true });
    await apri('/settings/store');
    await page.locator('button', { hasText: /^Salva/ }).first().click(); await page.waitForTimeout(1800);
    esito.avvisi = await page.evaluate(() => [...document.querySelectorAll('.toast, [role="status"]')].map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));
    esito.negozioUguale = uguali(negozioPrima, (await leggi('/api/m/impostazioni')).negozio);

    const prodotti = (await leggi('/api/catalogo')).products.filter(p => p.price > 0).slice(0, 6);
    const adesso = Date.now(), iso = ms => new Date(ms).toISOString();
    const STATI = [['captured', 'not_fulfilled'], ['captured', 'not_fulfilled'], ['authorized', 'not_fulfilled'], ['captured', 'fulfilled']];
    scena.ordini = Array.from({ length: 70 }, (_, i) => {
      const p = prodotti[i % prodotti.length], q = 1 + (i % 2), quando = adesso - i * 864e5 - (i % 9) * 36e5 - 6e5, totale = p.price * q;
      const [pagamento, evasione] = STATI[i] ?? ['captured', 'delivered'];
      return { id: `order_t16_${i}`, numero: 3070 - i, creato_il: iso(quando), canale: i < 4 ? 'online' : ['online', 'online', 'cassa', 'online', 'ingrosso'][i % 5],
        righe: [{ id: `riga_${i}`, prodotto_id: p.id, sku: p.sku, titolo: p.name, quantita: q, prezzo: p.price, spedite: 0, in_reso: 0, rese: 0 }],
        importi: { totale, spedizione: 0, sconti: 0 }, pagamento, evasione, consegna: [], cronologia: [{ quando: iso(quando), titolo: 'Ordine ricevuto' }],
        pagamenti: pagamento === 'captured' ? [{ importo: totale, incassato_il: iso(quando + 6e4), rimborsi: [] }] : [], resi: [], azioni: { annulla: false } };
    });
    scena.finti = true;
    await apri('/home'); esito.finti = await schede();
    for (const lingua of ['it', 'en']) {
      await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
      await Promise.all([[1920, 1080], [1440, 900], [1280, 800], [820, 1180], [390, 844]].map(async ([w, h]) => {
        const p = await contesto.newPage();
        p.on('pageerror', suErrore); p.on('console', suConsole);
        await p.setViewportSize({ width: w, height: h });
        await apri('/home', p);
        await scatta(p, { path: `${USCITA}/reale-${lingua}/home-${w}.png`, fullPage: true });
        const m = await p.evaluate(() => ({ largo: document.scrollingElement.scrollWidth - innerWidth, tabella: (t => t.scrollWidth - t.clientWidth)(document.querySelector('.il-cr__ultimi .table-wrap')) }));
        if (m.largo > 1 || m.tabella > 1) esito.misure[`${lingua}-${w}`] = m;
        await p.close();
      }));
    }
  } catch (e) { esito.eccezione = String(e).slice(0, 400); } finally {
    await contesto.unroute('**/api/**', rotta);
    await page.evaluate(l => (l ? localStorage.setItem('ishtar:lingua', l) : localStorage.removeItem('ishtar:lingua')), linguaPrima).catch(() => {});
    if (vista) await page.setViewportSize(vista);
    await apri('/home').catch(() => {});
    esito.ordiniFintiDopo = await page.evaluate(async () => (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt.orders.filter(o => String(o.id).startsWith('order_t16_')).length);
    page.off('pageerror', suErrore); page.off('console', suConsole);
  }
  return { ...esito, mosse, scritture: [...new Set(scritture)], errori: [...new Set(errori)] };
}
