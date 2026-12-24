// Ticket 12, passaggio A (22/12/2026): Finances › Profit & loss in «Dati reali» con ordini e spese finti su due mesi,
// senza toccare il database. Le GET degli ordini (/api/m/ordini, /api/m/ordini/<id>, resi, bozze) e delle spese
// ricevono dati finti con id `order_t12_…` e prodotti veri (sku e prezzo letti dallo stato: il costo del venduto si
// risolve dal catalogo vero); ogni richiesta che non è GET verso /api/m/ viene fermata e registrata.
// Prova: la pillola .delta degli incassi (mese contro mese prima), la riga del costo del venduto con cifre e copertura,
// indicatori ed estratto uguali, 1440 e 390. Per browser_run_code_unsafe (parametro `filename`). Lascia il profilo su
// «Dati reali» riletto dal server (nessun ordine finto rimasto).
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  const USCITA = 'outputs/riferimento-t12/nostro/reali';
  const errori = [], scritture = [], esito = {};
  page.on('pageerror', e => errori.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(`${m.type()}: ${m.text()}`); });
  const vista = page.viewportSize();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('about:blank');
  await page.goto(BASE + '#/', { waitUntil: 'load' });
  await page.evaluate(() => localStorage.setItem('ishtar:modalita-dati', 'reale'));
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(3000);
  const prodotti = await page.evaluate(async () => {
    const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js');
    // Dal ticket 04 il costo di un prodotto dimostrativo conta solo se confermato (verifica.costo.vero).
    return k.wt.products.filter(p => p.price > 0 && p.sku).slice(0, 2).map(p => ({ sku: p.sku, nome: p.name, prezzo: p.price, costo: p.cost, vero: p.verifica?.costo?.vero !== false }));
  });
  const [p1, p2 = p1] = prodotti;
  const oggi = new Date();
  const il = (mesiFa, giorno) => new Date(oggi.getFullYear(), oggi.getMonth() - mesiFa, giorno, 11, 0).getTime();
  const iso = ms => new Date(ms).toISOString();
  const riga = (id, p, q) => ({ id, sku: p.sku, titolo: p.nome, quantita: q, prezzo: p.prezzo, spedite: q, in_reso: 0, rese: 0 });
  const ordine = (id, numero, quando, righe) => {
    const tot = righe.reduce((s, r) => s + r.quantita * r.prezzo, 0) + 4.5;
    return {
      id, numero, creato_il: iso(quando), canale: 'online', righe, importi: { totale: tot, spedizione: 4.5, sconti: 0 },
      pagamento: 'captured', evasione: 'delivered', consegna: [{ nome: 'Spedizione standard' }],
      cronologia: [{ quando: iso(quando), titolo: 'Ordine ricevuto' }],
      pagamenti: [{ importo: tot, incassato_il: iso(quando + 6e4), rimborsi: [] }], resi: [], azioni: { annulla: false },
    };
  };
  const giornoOra = Math.max(2, oggi.getDate() - 1);
  const ordini = [
    ordine('order_t12_a', 2001, il(0, giornoOra), [riga('riga_t12_a', p1, 2)]),
    ordine('order_t12_b', 2002, il(0, 1), [riga('riga_t12_b', p2, 1)]),
    ordine('order_t12_c', 2003, il(1, 10), [riga('riga_t12_c', p1, 1)]),
  ];
  const giorno = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const spese = [
    { id: 'spe_t12_1', data: giorno(il(0, 1)), fornitore: 'Affitto di prova', categoria: 'affitto', importo: 120, iva: null, ricevuta: true, nota: null, creata_il: iso(Date.now()) },
    { id: 'spe_t12_2', data: giorno(il(1, 12)), fornitore: 'Tessuti di prova', categoria: 'merce', importo: 60, iva: null, ricevuta: false, nota: null, creata_il: iso(Date.now()) },
  ];
  const json = (route, dati) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(dati) });
  const rotta = async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() !== 'GET') {
      scritture.push({ metodo: req.method(), percorso: url.pathname });
      return route.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"fermata dalla prova"}' });
    }
    if (url.pathname === '/api/m/ordini') return json(route, { ordini: ordini.map(o => ({ id: o.id, numero: o.numero, annullato: false })) });
    if (url.pathname === '/api/m/ordini/bozze') return json(route, { bozze: [] });
    if (url.pathname === '/api/m/ordini/resi') return json(route, { resi: [] });
    if (url.pathname === '/api/m/spese') return json(route, { spese });
    const una = url.pathname.match(/^\/api\/m\/ordini\/([^/]+)$/);
    if (una) {
      const o = ordini.find(x => x.id === decodeURIComponent(una[1]));
      return o ? json(route, { ordine: o }) : route.fulfill({ status: 404, contentType: 'application/json', body: '{"message":"non trovato"}' });
    }
    return route.continue();
  };
  await page.route('**/api/m/**', rotta);
  const leggi = () => page.evaluate(() => ({
    kpi: [...document.querySelectorAll('.il-fin__kpis .kpi')].map(k => k.innerText.replace(/\s+/g, ' ').trim()),
    delta: [...document.querySelectorAll('.il-fin__kpis .delta')].map(d => `${d.className} ${d.textContent.trim()}`),
    costo: document.querySelector('.il-fin__info')?.innerText.replace(/\s+/g, ' ').trim() ?? null,
    saldoEstratto: document.querySelector('.il-fin__saldo td:last-child')?.textContent.replace(/\s+/g, ' ').trim(), // come i kpi: fra cifra ed € c'è uno spazio unificatore
    nota: document.querySelector('.il-fin__estratto .il-fin__nota, .il-fin__nota')?.textContent.trim().slice(0, 80),
  }));
  try {
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(3500);
    await page.evaluate(() => { location.hash = '#/finances/overview'; });
    await page.waitForTimeout(3000);
    esito.prodotti = prodotti.map(p => ({ prezzo: p.prezzo, costo: p.costo, vero: p.vero }));
    // p1 è venduto due volte, p2 una: un costo da confermare resta fuori dal totale e dalla copertura.
    esito.atteso = { costo: (p1.vero ? 2 * p1.costo : 0) + (p2.vero ? p2.costo : 0), conCosto: (p1.vero ? 2 : 0) + (p2.vero ? 1 : 0), articoli: 3 };
    esito.mese = await leggi();
    await page.screenshot({ path: `${USCITA}/finances-conto-1440.png`, fullPage: true });
    await page.click('[data-periodo="3mesi"]');
    await page.waitForTimeout(1200);
    esito.treMesi = await leggi();
    await page.click('[data-periodo="mese"]');
    await page.waitForTimeout(800);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${USCITA}/finances-conto-390.png`, fullPage: true });
    esito.orizzontale390 = await page.evaluate(() => document.scrollingElement.scrollWidth > innerWidth + 1);
  } finally {
    await page.unroute('**/api/m/**');
    await page.setViewportSize(vista || { width: 1440, height: 900 });
    await page.goto('about:blank');
    await page.goto(BASE + '#/', { waitUntil: 'load' });
    await page.waitForTimeout(3500);
    esito.dopo = await page.evaluate(async () => {
      const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js');
      return { modo: window.IshtarModuli?.modalita, finti: k.wt.orders.filter(o => String(o.ref ?? o.id).includes('t12')).length };
    });
    await page.goto('about:blank');
  }
  return { esito, scritture, errori };
}
