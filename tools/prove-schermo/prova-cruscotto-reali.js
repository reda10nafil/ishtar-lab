// Ticket 13, passaggi B e C (23/12/2026): Dashboard e Collections in «Dati reali» senza toccare il database. Le GET di
// ordini, impostazioni e collezioni ricevono dati finti (id `order_t13_…`, prodotti veri letti dal pannello); ogni
// richiesta che non è GET verso /api/ viene fermata qui e registrata (esito.scritture deve restare vuoto o solo fermate).
// Il totale di ogni intervallo si legge a numero fermo e deve essere la somma degli ordini serviti (esito.somme: attesi).
// Scene: 26 mesi di ordini (confronto acceso in ogni intervallo), 3 mesi (spento sui 6 e 12 mesi), nessun ordine,
// obiettivo 0 e obiettivo 300; un ordine rimborsato e uno annullato oggi, che non devono contare da nessuna parte. Foto
// IT/EN di Dashboard, Collections, Sales e Traffic a 1920/1440/1280/820/390 (una scheda per larghezza, insieme) in outputs/riferimento-t13/nostro/reale-<lingua>/.
// Uso: browser_run_code_unsafe con filename. Lascia «Dati reali» veri e rimette lingua e finestra.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', USCITA = 'outputs/riferimento-t13/nostro';
  const SOLO_CONTI = await page.evaluate(() => !!window.__t13SoloConti); // true: niente foto (circa 20 s)
  const vista = page.viewportSize(), errori = [], scritture = [], esito = {};
  const suErrore = e => errori.push('pageerror: ' + e.message);
  const suConsole = m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(`${m.type()}: ${m.text()}`.slice(0, 200)); };
  page.on('pageerror', suErrore); page.on('console', suConsole);
  const linguaPrima = await page.evaluate(() => localStorage.getItem('ishtar:lingua'));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(BASE + '#/home', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => { localStorage.setItem('ishtar:modalita-dati', 'reale'); localStorage.setItem('ishtar:lingua', 'it'); }); // i numeri si leggono in italiano
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.IshtarModuli?.reali?.size >= 20, null, { timeout: 30000 });
  const prodotti = await page.evaluate(async () => {
    const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js');
    return k.wt.products.filter(p => p.price > 0).slice(0, 6).map(p => ({ id: p.id, nome: p.name, sku: p.sku ?? null, prezzo: p.price }));
  });
  esito.prodottiVeri = prodotti.length;
  const GIORNO = 864e5, adesso = Date.now(), iso = ms => new Date(ms).toISOString();
  const fai = (i, quando) => {
    const p = prodotti[i % prodotti.length], q = 1 + (i % 2), canale = ['online', 'online', 'cassa', 'online', 'ingrosso'][i % 5];
    const totale = p.prezzo * q;
    return { id: `order_t13_${i}`, numero: 2000 + i, creato_il: iso(quando), canale,
      righe: [{ id: `riga_${i}`, prodotto_id: p.id, sku: p.sku, titolo: p.nome, quantita: q, prezzo: p.prezzo, spedite: q, in_reso: 0, rese: 0 }],
      importi: { totale, spedizione: 0, sconti: 0 }, pagamento: 'captured', evasione: 'delivered', consegna: [],
      cronologia: [{ quando: iso(quando), titolo: 'Ordine ricevuto' }], pagamenti: [{ importo: totale, incassato_il: iso(quando + 6e4), rimborsi: [] }], resi: [], azioni: { annulla: false } };
  };
  // Due ordini di oggi che non valgono niente: rimborsato per intero e annullato.
  const nulli = () => { const r = fai(9000, adesso - 12e5), a = fai(9001, adesso - 18e5); const t = r.importi.totale;
    return [{ ...r, pagamento: 'refunded', pagamenti: [{ importo: t, incassato_il: r.creato_il, rimborsi: [{ importo: t, quando: iso(adesso - 6e5) }] }] }, { ...a, annullato: true }]; };
  const attesi = () => { const o = new Date(adesso), g = n => new Date(o.getFullYear(), o.getMonth(), o.getDate() - n).getTime(), m = n => new Date(o.getFullYear(), o.getMonth() - n, 1).getTime();
    return [g(0), g(6), g(29), m(5), m(11)].map(da => Math.round(scena.ordini.filter(x => x.id < 'order_t13_9000' || x.id > 'order_t13_9001').filter(x => Date.parse(x.creato_il) >= da).reduce((s, x) => s + x.importi.totale, 0) * 100) / 100); };
  const scena = { ordini: [], obiettivo: null };
  const serie = (mesi, passo) => { const o = []; for (let g = 0, i = 0; g < mesi * 30.5; g += passo, i++) o.push(fai(i, adesso - g * GIORNO - (i % 9) * 36e5 - 6e5)); return o; };
  const collezioni = [['Selezione Ishtar', [0, 1]], ['Accessori e dettagli da viaggio', [2]], ['Collezione Uomo', [3, 4]], ['Mai venduta', []]]
    .map(([titolo, idx], i) => ({ id: `pcol_t13_${i}`, titolo, descrizione: null, visibile: true, prodotti: idx.map(x => ({ id: prodotti[x]?.id })).filter(x => x.id) }));
  const json = (route, dati) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(dati) });
  const rotta = async route => {
    const req = route.request(), via = new URL(req.url()).pathname;
    if (req.method() !== 'GET') { scritture.push(`${req.method()} ${via}`); return route.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"fermata dalla prova"}' }); }
    if (via === '/api/m/ordini') return json(route, { ordini: scena.ordini.map(o => ({ id: o.id, numero: o.numero, annullato: !!o.annullato, pagamento: o.pagamento })) });
    if (via === '/api/m/ordini/bozze') return json(route, { bozze: [] });
    if (via === '/api/m/ordini/resi') return json(route, { resi: [] });
    if (via === '/api/m/catalogo/collezioni') return json(route, { collezioni });
    if (via === '/api/m/impostazioni') { const r = await route.fetch(); const d = await r.json(); d.negozio.obiettivo_giornaliero = scena.obiettivo; return json(route, d); }
    const uno = via.match(/^\/api\/m\/ordini\/([^/]+)$/);
    if (uno) { const o = scena.ordini.find(x => x.id === decodeURIComponent(uno[1])); return o ? json(route, { ordine: o }) : route.fulfill({ status: 404, contentType: 'application/json', body: '{"message":"non trovato"}' }); }
    return route.continue();
  };
  const contesto = page.context();
  await contesto.route('**/api/**', rotta);
  const PRONTA = { '/home': '.il-cr', '/products/collections': '.colls', '/analytics/sales': '.il-an', '/analytics/traffic': '.il-an' };
  const apri = async (via, p = page) => {
    await p.goto('about:blank');
    await p.goto(BASE + '#' + via, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => window.IshtarModuli?.reali?.size >= 20, null, { timeout: 60000 });
    await p.waitForSelector(PRONTA[via], { timeout: 15000 });
    await p.waitForTimeout(1500);
  };
  // Il totale sale contando: si legge quando due letture a 250 ms sono uguali.
  const fermo = async () => { let a = null; for (let i = 0; i < 20; i++) { const b = await page.evaluate(() => document.querySelector('.hero__value')?.innerText); if (b === a) return; a = b; await page.waitForTimeout(250); } };
  // Una foto alla volta fra tutte le schede, a pagina ferma (testo, ingombri e tratti uguali in due letture a 300 ms): scattate
  // insieme il browser può ripetere i riquadri dell'immagine, scattate presto si vedono numeri e animazioni a metà.
  let fila = Promise.resolve();
  const mosse = [];
  const impronta = () => { const v = document.querySelector('.view'); return v.innerText + [...v.querySelectorAll('.card, .chip, .kpi, .coll, i, path')].map(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return [r.left.toFixed(1), r.top.toFixed(1), r.width.toFixed(1), s.opacity, s.strokeDashoffset].join(); }).join('|'); };
  const scatta = (p, opzioni) => (fila = fila.then(async () => {
    await p.bringToFront();
    let a = null, ferma = false;
    for (let i = 0; i < 20 && !ferma; i++) { const b = await p.evaluate(impronta); ferma = b === a; a = b; if (!ferma) await p.waitForTimeout(300); }
    if (!ferma) mosse.push(opzioni.path);
    await p.screenshot(opzioni);
  }));
  const testo = s => page.evaluate(q => document.querySelector(q)?.innerText.replace(/\s+/g, ' ').trim() ?? null, s);
  const leggi = async () => {
    const r = {};
    const bottoni = page.locator('.hero .seg button');
    for (let i = 0; i < await bottoni.count(); i++) {
      await bottoni.nth(i).click(); await page.waitForTimeout(500); await fermo();
      r[(await bottoni.nth(i).innerText()).trim()] = await page.evaluate(() => ({
        valore: document.querySelector('.hero__value')?.innerText, sotto: document.querySelector('.hero__fig small')?.innerText,
        delta: document.querySelector('.hero .delta')?.innerText ?? null, confronto: !document.querySelector('.il-cr__confronto').disabled,
        linea: (document.querySelector('.il-cmp-linea')?.getAttribute('d') ?? '').length > 0,
        assi: [...document.querySelectorAll('.hero .stack-chart text, .hero .stack-chart__y span, .hero .stack-chart [class*="tick"]')].map(e => e.textContent).slice(0, 5), vuoto: !!document.querySelector('.hero .empty'),
      }));
    }
    const numero = s => Number(s.replace(/[^\d,]/g, '').replace(',', '.'));
    const letti = Object.values(r).map(x => numero(x.valore)), somme = attesi();
    return { ...r, somme, uguali: letti.every((x, i) => Math.abs(x - somme[i]) < 0.005) };
  };
  const resto = async () => ({ obiettivo: await testo('.il-cr__obiettivo'), menu: await testo('.side .goal'), riquadri: await page.evaluate(() => [...document.querySelectorAll('.kpi')].map(k => k.innerText.replace(/\s+/g, ' '))), dalVivo: (await testo('.live-pane'))?.slice(0, 160) });
  try {
    scena.ordini = serie(3, 4); scena.obiettivo = null;
    await apri('/home'); esito.treMesi = { intervalli: await leggi(), ...await resto() };
    scena.ordini = [];
    await apri('/home'); esito.nessuno = { ...await resto(), hero: (await testo('.hero'))?.slice(0, 260) };
    await scatta(page, { path: `${USCITA}/reale-it/home-senza-ordini-1440.png`, fullPage: true });
    await apri('/products/collections'); esito.collezioniVuote = { schede: await page.evaluate(() => [...document.querySelectorAll('.il-coll__quota')].map(e => e.innerText)), grafico: await testo('.il-coll__grafico') };
    scena.ordini = [...serie(26, 6), ...nulli()]; scena.obiettivo = 300;
    await apri('/home'); esito.lungo = { intervalli: await leggi(), ...await resto() };
    // Interruttore: la linea sparisce e torna senza cambiare scala; un canale spento la ricalcola.
    const d = () => page.evaluate(() => document.querySelector('.il-cmp-linea')?.getAttribute('d') ?? null);
    const prima = await d(); await page.click('.il-cr__confronto'); await page.waitForTimeout(600); const spenta = await d();
    await page.click('.il-cr__confronto'); await page.waitForTimeout(600); const riaccesa = await d();
    await page.click('.chip--online'); await page.waitForTimeout(900); const senzaOnline = await d();
    esito.interruttore = { prima: !!prima, spenta: spenta === null, riaccesa: riaccesa === prima, cambiaColCanale: !!senzaOnline && senzaOnline !== prima };
    // Il menu e la Dashboard dicono lo stesso «oggi», col rimborsato e l'annullato in mezzo.
    esito.oggiMenu = { menu: (await testo('.side .goal'))?.match(/[\d.,]+ €/)?.[0], eroe: esito.lungo.intervalli.Oggi.valore };
    if (SOLO_CONTI) return esito;
    esito.misure = {};
    for (const lingua of ['it', 'en']) {
      await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
      await Promise.all([[1920, 1080], [1440, 900], [1280, 800], [820, 1180], [390, 844]].map(async ([w, h]) => {
        const p = await contesto.newPage();
        p.on('pageerror', suErrore); p.on('console', suConsole);
        await p.setViewportSize({ width: w, height: h });
        for (const [nome, via] of [['home', '/home'], ['collections', '/products/collections'], ['sales', '/analytics/sales'], ['traffic', '/analytics/traffic']]) {
          await apri(via, p);
          await scatta(p, { path: `${USCITA}/reale-${lingua}/${nome}-${w}.png`, fullPage: true });
          if (await p.evaluate(() => document.scrollingElement.scrollWidth > innerWidth + 1)) esito.misure[`${lingua}-${w}-${nome}`] = 'scorre in orizzontale';
        }
        await p.close();
      }));
    }
    await apri('/products/collections');
    esito.collezioni = await page.evaluate(() => [...document.querySelectorAll('.coll')].map(e => e.innerText.replace(/\s+/g, ' ')));
  } catch (e) { esito.eccezione = String(e).slice(0, 400); } finally {
    await contesto.unroute('**/api/**', rotta);
    await page.evaluate(l => (l ? localStorage.setItem('ishtar:lingua', l) : localStorage.removeItem('ishtar:lingua')), linguaPrima).catch(() => {});
    if (vista) await page.setViewportSize(vista);
    await page.goto('about:blank'); await page.goto(BASE + '#/home', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.IshtarModuli?.reali?.size >= 20, null, { timeout: 30000 }).catch(() => {});
    Object.assign(esito, { scritture: [...new Set(scritture)], errori: [...new Set(errori)] });
    esito.ordiniFintiDopo = await page.evaluate(async () => (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt.orders.filter(o => String(o.id).startsWith('order_t13_')).length);
    page.off('pageerror', suErrore); page.off('console', suConsole);
  }
  return { ...esito, mosse, scritture: [...new Set(scritture)], errori: [...new Set(errori)] };
}
