// Ticket 17 (23/12/2026): Prodotti in «Dati reali», circa un minuto. 1. Dati veri, IT e EN a 1440 e 390: nessun venduto, nessuna copertura
// inventata, «Da sempre» a zero, nessuna recensione, collezioni vuote. 2. Due ordini (5 e 40 giorni fa) e due recensioni,
// una da approvare, serviti dalla prova (id con «t17»): venduti, copertura e totali si riempiono. Niente si scrive: ogni richiesta che non è GET si ferma
// (esito.scritture). Il pannello deve già essere su «Dati reali». Rimette lingua e finestra. Uso: browser_run_code_unsafe.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', USCITA = 'outputs/riferimento-t17/nostro/reale-it';
  const vista = page.viewportSize(), contesto = page.context(), errori = [], scritture = [], esito = {};
  const suErrore = e => errori.push('pageerror: ' + e.message);
  const suConsole = m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(`${m.type()}: ${m.text()}`.slice(0, 200)); };
  if (await page.evaluate(() => IshtarModuli.modalita) !== 'reale') return { errore: 'il pannello non è su Dati reali' };
  const linguaPrima = await page.evaluate(() => localStorage.getItem('ishtar:lingua'));
  const scena = { ordini: null, recensioni: [] };
  const json = (route, dati) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(dati) });
  const rotta = async route => {
    const r = route.request(), via = new URL(r.url()).pathname;
    if (r.method() === 'GET') {
      if (!scena.ordini) return route.continue();
      if (via === '/api/m/ordini') return json(route, { ordini: scena.ordini.map(o => ({ id: o.id, numero: o.numero, annullato: false, pagamento: o.pagamento })) });
      if (via === '/api/m/ordini/bozze') return json(route, { bozze: [] });
      if (via === '/api/m/ordini/resi') return json(route, { resi: [] });
      if (via === '/api/m/recensioni') return json(route, { recensioni: scena.recensioni });
      const uno = via.match(/^\/api\/m\/ordini\/(order_t17_\d+)$/);
      return uno ? json(route, { ordine: scena.ordini.find(x => x.id === uno[1]) }) : route.continue();
    }
    scritture.push(`fermata: ${r.method()} ${new URL(r.url()).pathname}`);
    return route.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"fermata dalla prova"}' });
  };
  const apri = async (via, sel) => {
    await page.goto('about:blank'); await page.goto(BASE + '#' + via, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.IshtarModuli?.reali?.size >= 20, null, { timeout: 60000 });
    await page.waitForSelector(sel, { timeout: 15000 }); await page.waitForTimeout(1700);
  };
  const testo = (q, n = 400) => page.evaluate(([s, l]) => document.querySelector(s)?.innerText.replace(/\s+/g, ' ').trim().slice(0, l) ?? null, [q, n]);
  const coda = () => page.evaluate(() => { const t = document.querySelector('[role="dialog"]').innerText.replace(/\s+/g, ' '); return t.slice(t.search(/DA SEMPRE/i)); });
  page.on('pageerror', suErrore); page.on('console', suConsole); await contesto.route('**/api/**', rotta);
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => localStorage.setItem('ishtar:lingua', 'it'));
    await apri('/products/catalogue', '.ptile');
    esito.testata = await testo('.phead p'); esito.tessere = await page.evaluate(() => ({ quante: document.querySelectorAll('.ptile').length, venduti: [...new Set([...document.querySelectorAll('.il-prod__venduti span:first-child')].map(e => e.innerText))] }));
    await page.screenshot({ path: `${USCITA}/catalogo-1440.png` });
    await page.locator('.ptile').first().click(); await page.waitForSelector('[role="dialog"]'); await page.waitForTimeout(900);
    esito.scheda = await coda(); esito.scorteScheda = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"] .row-set')].map(e => e.innerText.replace(/\s+/g, ' ')).slice(2));
    await page.screenshot({ path: `${USCITA}/scheda-1440.png` });
    await apri('/products/inventory', '.il-prod__tabella tbody tr');
    esito.riquadri = await page.evaluate(() => [...document.querySelectorAll('.ostat')].map(e => e.innerText.replace(/\s+/g, ' ')));
    esito.coperture = await page.evaluate(() => { const c = {}; for (const e of document.querySelectorAll('.il-prod__tabella tbody td:nth-child(5)')) c[e.innerText.trim()] = (c[e.innerText.trim()] ?? 0) + 1; return c; });
    esito.vuotoSpiegato = await page.evaluate(() => [...document.querySelectorAll('.il-prod__tabella tbody td:nth-child(5)')].find(e => e.innerText.trim() === '—')?.title);
    await page.screenshot({ path: `${USCITA}/scorte-1440.png` });
    await apri('/products/collections', '.coll'); esito.collezioni = await testo('.colls', 200);
    await page.screenshot({ path: `${USCITA}/collezioni-1440.png` });
    // Le stesse pagine a 390 in italiano, poi in inglese a tutte e due le larghezze: scorrimento, colonne e testi.
    esito.altre = {};
    for (const [l, w, h] of [['it', 390, 844], ['en', 1440, 900], ['en', 390, 844]]) {
      await page.evaluate(x => localStorage.setItem('ishtar:lingua', x), l); await page.setViewportSize({ width: w, height: h });
      for (const [nome, via, sel] of [['catalogo', '/products/catalogue', '.ptile'], ['scorte', '/products/inventory', '.il-prod__tabella tbody tr'], ['collezioni', '/products/collections', '.coll']]) {
        await apri(via, sel);
        esito.altre[`${l}-${w}-${nome}`] = [await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth), await testo('.phead p', 80), await testo('.ptile__body, .il-prod__tabella tbody tr, .colls', 90)];
        await page.screenshot({ path: `${USCITA.replace('-it', '-' + l)}/${nome}-${w}.png` });
      }
    }
    await page.evaluate(() => localStorage.setItem('ishtar:lingua', 'it')); await page.setViewportSize({ width: 1440, height: 900 });
    // Due ordini e due recensioni serviti al posto del database vuoto: 3 pezzi in 30 giorni, 5 da sempre.
    const catalogo = await (await page.request.get('http://127.0.0.1:4273/api/catalogo', { headers: { 'X-Ishtar-Local': '1' } })).json();
    const p = catalogo.products.find(x => x.stock > 5), iso = giorni => new Date(Date.now() - giorni * 864e5).toISOString();
    esito.finti = { id: p.id, scorte: p.stock };
    scena.ordini = [[5, 3], [40, 2]].map(([giorni, q], i) => ({ id: `order_t17_${i}`, numero: 9001 + i, creato_il: iso(giorni), canale: 'online',
      righe: [{ id: `riga_t17_${i}`, prodotto_id: p.id, sku: p.sku, titolo: p.name, quantita: q, prezzo: 20, spedite: q, in_reso: 0, rese: 0 }],
      importi: { totale: 20 * q, spedizione: 0, sconti: 0 }, pagamento: 'captured', evasione: 'delivered', consegna: [], cronologia: [{ quando: iso(giorni), titolo: 'Ordine ricevuto' }],
      pagamenti: [{ importo: 20 * q, incassato_il: iso(giorni), rimborsi: [] }], resi: [], azioni: { annulla: false } }));
    scena.recensioni = [['pubblicata', 4, 'Testo pubblicato'], ['in_attesa', 1, 'Testo da approvare']].map(([stato, voto, testo], i) => ({ id: `rcn_t17_${i}`, prodotto_id: p.id, cliente_id: null, ordine_id: null, nome: 'Prova T17', fonte: 'sito', titolo: '', voto, testo, stato, acquisto_verificato: false, risposta: null, risposta_il: null, pubblicata_il: stato === 'pubblicata' ? iso(1) : null, creata_il: iso(2) }));
    await apri('/products/inventory', '.il-prod__tabella tbody tr');
    esito.recensioniLette = await page.evaluate(async () => (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt.reviews.map(r => [r.product, r.status, r.rating]));
    await page.waitForTimeout(700);
    esito.rigaFinta = await page.evaluate(id => document.querySelector(`.il-prod__tabella a[href$="${id}"]`)?.closest('tr').innerText.replace(/\s+/g, ' ').trim(), esito.finti.id);
    await page.locator(`.il-prod__tabella a[href$="${esito.finti.id}"]`).click(); await page.waitForSelector('[role="dialog"]'); await page.waitForTimeout(800);
    esito.schedaFinta = await coda();
  } catch (e) { esito.eccezione = String(e).slice(0, 400); } finally {
    page.off('pageerror', suErrore); page.off('console', suConsole);
    await page.goto('about:blank'); await contesto.unroute('**/api/**', rotta);
    await page.goto(BASE + '#/products/catalogue', { waitUntil: 'domcontentloaded' });
    await page.evaluate(l => (l ? localStorage.setItem('ishtar:lingua', l) : localStorage.removeItem('ishtar:lingua')), linguaPrima);
    if (vista) await page.setViewportSize(vista);
  }
  return { ...esito, scritture, errori: [...new Set(errori)] };
}
