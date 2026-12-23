// Ticket 17 (23/12/2026): i gesti nuovi di Prodotti nella demo, a 1440 in italiano. Circa 45 secondi. Ordine e filtri del
// catalogo, punto di riordino (cambio, annulla, valore sbagliato, Esc), «Riordina» e «Ricevi» dalla tabella e dalla scheda,
// copertura, totali di sempre e recensioni. Il pannello deve già essere su «Dati demo». ATTENZIONE: il catalogo della demo
// è quello vero, quindi ogni richiesta che non è GET si ferma qui: al catalogo si risponde come farebbe il server, senza
// arrivarci, e il corpo inviato si riporta in esito.inviati; il resto riceve 403. Alla fine la memoria torna com'era.
// Dal ticket 24 la demo non scrive più nel catalogo: `inviato` resta sempre vuoto e i valori cambiano solo nella pagina. Che
// una modifica parta davvero lo prova prova-demo-isolata.js (parte 9, «Dati reali»).
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', esito = {}, errori = [], scritture = [], inviati = [], cambiati = new Map();
  const vista = page.viewportSize();
  const suErrore = e => errori.push('pageerror: ' + e.message);
  const suConsole = m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(`${m.type()}: ${m.text()}`.slice(0, 200)); };
  const json = (route, dati) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(dati) });
  const rotta = async route => {
    const r = route.request(), via = new URL(r.url()).pathname;
    if (via !== '/api/catalogo') { if (r.method() === 'GET') return route.continue(); scritture.push(`${r.method()} ${via}`); return route.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"fermata dalla prova"}' }); }
    if (r.method() === 'GET') { const d = await (await route.fetch()).json(); d.products = d.products.map(p => cambiati.get(p.id) ?? p); return json(route, d); }
    const m = r.postDataJSON()?.modifica;
    if (!m) { scritture.push('catalogo senza modifica'); return route.fulfill({ status: 403, contentType: 'application/json', body: '{}' }); }
    inviati.push({ sku: m.sku, campi: m.campi, movimenti: m.movimenti.map(({ id, ...x }) => x) });
    const p = structuredClone(cambiati.get(m.id) ?? (await (await page.request.get(r.url(), { headers: { 'X-Ishtar-Local': '1' } })).json()).products.find(x => x.id === m.id));
    for (const [k, c] of Object.entries(m.campi)) p[k] = c.dopo;
    for (const x of m.movimenti) { p.incoming += x.in_arrivo; p.stock += x.differenza; }
    cambiati.set(m.id, p);
    return json(route, { product: p });
  };
  const apri = async (via, sel) => { await page.goto('about:blank'); await page.goto(BASE + '#' + via, { waitUntil: 'domcontentloaded' }); await page.waitForSelector(sel, { timeout: 20000 }); await page.waitForTimeout(1500); };
  const pausa = ms => page.waitForTimeout(ms);
  const avviso = () => page.evaluate(() => [...document.querySelectorAll('.toast')].map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).at(-1) ?? null);
  const nuovi = () => inviati.splice(0);
  const memoria = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  const primi = (n = 4) => page.evaluate(q => [...document.querySelectorAll('.ptile')].slice(0, q).map(e => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 70)), n);
  const riga = n => page.locator('.il-prod__tabella tbody tr').nth(n);
  const leggiRiga = async n => (await riga(n).innerText()).replace(/\s+/g, ' ').trim();
  await apri('/products/catalogue', '.ptile');
  if (await page.evaluate(() => IshtarModuli.modalita) !== 'demo') return { errore: 'il pannello non è su Dati demo' };
  const prima = await memoria();
  page.on('pageerror', suErrore); page.on('console', suConsole); await page.context().route('**/api/**', rotta);
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => localStorage.setItem('ishtar:lingua', 'it'));
    // ── Catalogo: ordine, stato, ricerca senza risultati ──
    await apri('/products/catalogue', '.ptile');
    const sel = page.locator('.il-prod__ordina select');
    esito.venduti = await primi();
    await sel.selectOption('prezzo'); await pausa(900); esito.prezzo = await primi();
    await sel.selectOption('nome'); await pausa(900); esito.nome = await primi();
    esito.conteggi = {};
    for (const s of ['Attivi', 'Bozze', 'Archiviati', 'Attivi e bozze']) { await page.locator('.il-prod__strumenti .seg button', { hasText: new RegExp(`^${s}$`) }).click(); await pausa(600); esito.conteggi[s] = await page.evaluate(() => [document.querySelectorAll('.ptile').length, document.querySelector('.chip .badge, .filters .badge, [class*="chip"] .badge')?.innerText]); }
    await page.locator('.il-prod__strumenti .seg').last().locator('button').last().click(); await pausa(700);
    esito.elenco = await page.evaluate(() => document.querySelector('.view tbody tr')?.innerText.replace(/\s+/g, ' '));
    await page.locator('.toolbar input').first().fill('zzz'); await pausa(700);
    esito.nessuno = await page.evaluate(() => document.querySelector('.empty')?.innerText.replace(/\s+/g, ' '));
    // ── Inventario: filtri e conteggi uguali alle righe ──
    await apri('/products/inventory', '.il-prod__tabella tbody tr');
    esito.filtri = {};
    for (const n of [1, 2, 0]) { const b = page.locator('.view .chead .seg button').nth(n), nome = (await b.innerText()).trim(); await b.click(); await pausa(500); esito.filtri[nome] = await page.locator('.il-prod__tabella tbody tr').count(); }
    // Punto di riordino: 5 → 8 con Invio, poi Annulla; valore sbagliato; Esc.
    const campo = n => riga(n).locator('.il-prod__riordino input');
    await campo(0).fill('8'); await pausa(300); esito.primaDiInvio = nuovi().length;
    await campo(0).press('Enter'); await pausa(1300);
    esito.riordino = { inviato: nuovi(), avviso: await avviso(), campo: await campo(0).inputValue() };
    await page.locator('.toast button', { hasText: 'Annulla' }).last().click(); await pausa(1300);
    esito.riordinoAnnullato = { inviato: nuovi(), campo: await campo(0).inputValue() };
    await campo(1).fill('2,5'); await campo(1).press('Tab'); await pausa(900);
    esito.riordinoSbagliato = { inviato: nuovi(), avviso: await avviso(), campo: await campo(1).inputValue() };
    await campo(1).fill('77'); await campo(1).press('Escape'); esito.esc = await campo(1).inputValue();
    await campo(1).press('Tab'); await pausa(600); esito.escInviato = nuovi().length;
    // Riordina → filtro «In arrivo» → Ricevi.
    esito.rigaPrima = await leggiRiga(0);
    await riga(0).locator('button', { hasText: 'Riordina' }).click(); await pausa(1300);
    esito.riordina = { inviato: nuovi(), avviso: await avviso(), riga: await leggiRiga(0), riquadro: await page.evaluate(() => document.querySelector('.ostat')?.innerText.replace(/\s+/g, ' ')) };
    const arrivo = page.locator('.view .chead .seg button', { hasText: 'In arrivo' });
    esito.filtroArrivo = (await arrivo.innerText()).trim(); await arrivo.click(); await pausa(600); esito.righeArrivo = await page.locator('.il-prod__tabella tbody tr').count();
    await riga(0).locator('button', { hasText: 'Ricevi' }).click(); await pausa(1300);
    esito.ricevi = { inviato: nuovi(), avviso: await avviso(), righe: await page.locator('.il-prod__tabella tbody tr').count(), scelto: await page.evaluate(() => document.querySelector('.view .chead .seg [aria-checked="true"], .view .chead .seg [aria-pressed="true"], .view .chead .seg .is-on')?.innerText) };
    // ── Scheda: il prodotto appena ricevuto, poi uno con recensioni ──
    const recensito = await page.evaluate(async () => { const { wt } = await import('/ishtar-lab/assets/kit-BLRx7j0_.js'); const r = wt.reviews.filter(x => x.status === 'published'); return r.map(x => x.product).sort((a, b) => r.filter(y => y.product === b).length - r.filter(y => y.product === a).length)[0]; });
    const id = (await riga(0).locator('a.il-prod__nome').getAttribute('href')).split('/').pop();
    const scheda = () => page.evaluate(() => { const d = document.querySelector('[role="dialog"]'); return { righe: [...d.querySelectorAll('.row-set')].map(e => e.innerText.replace(/\s+/g, ' ').trim()), testo: d.innerText.replace(/\s+/g, ' ').slice(-520), stelle: [...d.querySelectorAll('.stars')].map(e => e.getAttribute('aria-label')) }; });
    await apri(`/products/catalogue/${id}`, '[role="dialog"]'); esito.scheda = await scheda();
    const d = page.locator('[role="dialog"]');
    await d.locator('.il-prod__riordino input').fill('12'); await d.locator('.il-prod__riordino input').press('Escape'); await pausa(500);
    esito.escScheda = { aperta: await d.count(), campo: await d.locator('.il-prod__riordino input').inputValue() };
    await d.locator('.il-prod__riordino input').fill('12'); await d.locator('.il-prod__riordino input').press('Enter'); await pausa(1200);
    await d.locator('button', { hasText: 'Riordina' }).click(); await pausa(1300);
    esito.schedaGesti = { inviato: nuovi(), righe: (await scheda()).righe.slice(-3) };
    await apri(`/products/catalogue/${recensito}`, '[role="dialog"]'); esito.recensioni = await scheda();
    await d.locator('.il-prod__recensioni, .section-label').last().scrollIntoViewIfNeeded(); await pausa(500);
    await page.screenshot({ path: 'outputs/riferimento-t17/nostro/it/scheda-recensioni-1440.png' });
  } catch (e) { esito.eccezione = String(e).slice(0, 400); } finally {
    page.off('pageerror', suErrore); page.off('console', suConsole);
    await page.goto(BASE + 'moduli/moduli.css'); // pagina senza il pannello: niente riscrive la memoria mentre la rimetto
    await page.context().unroute('**/api/**', rotta);
    await page.evaluate(v => { localStorage.clear(); for (const [k, x] of JSON.parse(v)) localStorage.setItem(k, x); }, prima);
    esito.ripristino = (await memoria()) === prima;
    if (vista) await page.setViewportSize(vista);
    await apri('/products/catalogue', '.ptile');
  }
  return { ...esito, scritture, errori: [...new Set(errori)] };
}
