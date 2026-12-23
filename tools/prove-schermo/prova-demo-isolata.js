// Ticket 24 (23/12/2026): in «Dati demo» niente arriva al database e la Chat non lo legge. Ripete i gesti che prima
// scrivevano (quantità, prezzo, stato, riordino, vendita alla cassa, scheda, CSV, campi, app) e pretende zero richieste che
// non siano GET. Poi: i valori restano dopo un ricaricamento, «Ripristina i dati demo» li toglie, nei «Dati reali» si
// rivedono quelli del database e una modifica parte davvero (risposta finta). Ogni scrittura si ferma qui. Un minuto.
// Uso: node tools/prove-schermo/esegui.mjs demo tools/prove-schermo/prova-demo-isolata.js
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', controlli = [], errori = [], scritture = [], chat = [];
  const ok = (nome, vero, visto) => controlli.push(vero ? `ok ${nome}` : `NO ${nome} → ${JSON.stringify(visto)}`.slice(0, 400));
  const attesa = ms => page.waitForTimeout(ms);
  page.on('pageerror', e => errori.push('pageerror: ' + e.message));
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) errori.push(`${m.type()}: ${m.text()}`.slice(0, 200)); });
  await page.context().route('**/api/**', r => {
    const q = r.request(), via = new URL(q.url()).pathname;
    if (/^\/api\/(conversazioni|risposte-rapide|chat)/.test(via)) chat.push(`${q.method()} ${via}`);
    if (q.method() === 'GET') return r.continue();
    if (via === '/api/backup/stato-browser') return r.fulfill({ status: 200, contentType: 'application/json', body: '{"salvato":"prova"}' });
    scritture.push(`${q.method()} ${via} ${(q.postData() ?? '').slice(0, 160)}`);
    return r.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"fermata dalla prova"}' });
  });
  const vai = async (via, sel = '.view') => { await page.goto('about:blank'); await page.goto(`${BASE}#/${via}`); await page.waitForSelector(sel, { timeout: 20000 }); await attesa(1500); };
  const prodotto = id => page.evaluate(async x => { const p = (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt.products.find(p => p.id === x); return p && { stock: p.stock, price: p.price, status: p.status, incoming: p.incoming, reorder: p.reorder }; }, id);
  const avvisi = () => page.evaluate(() => [...document.querySelectorAll('.toast')].map(e => e.innerText.replace(/\s+/g, ' ')).join(' | '));
  const righe = '.il-prod__tabella tbody tr';

  // 1. Inventario: riordina, ricevi, punto di riordino.
  await vai('products/inventory', righe);
  const riga = page.locator(righe).first();
  const id = (await riga.locator('a.il-prod__nome').getAttribute('href')).split('/').pop();
  const sua = page.locator(righe).filter({ has: page.locator(`a[href$="${id}"]`) });
  const db = await prodotto(id);
  await riga.locator('.il-prod__riordino input').fill('9'); await riga.locator('.il-prod__riordino input').press('Enter'); await attesa(1200);
  ok('punto di riordino cambiato nella pagina', (await prodotto(id)).reorder === 9, await prodotto(id));
  await sua.locator('button', { hasText: 'Riordina' }).click(); await attesa(1200);
  ok('riordino: merce in arrivo nella demo', (await prodotto(id)).incoming > db.incoming, await prodotto(id));

  // 2. Scheda del prodotto: prezzo e stato.
  await vai(`products/catalogue/${id}`, 'form.pd__priceform');
  const prezzo = page.locator('form.pd__priceform input').first();
  await prezzo.fill('123'); await prezzo.press('Enter'); await attesa(1200);
  ok('prezzo cambiato nella pagina', (await prodotto(id)).price === 123, await prodotto(id));

  // 3. Il resto si ferma con un avviso, prima di aprire moduli da riempire.
  for (const [nome, gesto] of [['nuovo prodotto', c => c.edit()], ['campi', c => c.fields()], ['importazione', c => c.importChoose()]]) {
    await page.evaluate(`(${gesto})(window.IshtarCatalog)`); await attesa(500);
    ok(`${nome}: dice di passare ai dati reali`, /passa a «Dati reali»/.test(await avvisi()) && await page.locator('dialog[open]').count() === 0, await avvisi());
  }
  const rifiuti = await page.evaluate(async () => { const m = await import('/ishtar-lab/moduli/moduli.js'); const out = []; for (const f of [() => m.api('/api/m/ordini/x/avanza', 'POST', {}), () => IshtarModuli.apiServer('/api/m/spese/x', 'DELETE')]) await f().then(() => out.push('passata'), e => out.push(e.message)); return out; });
  ok('una scrittura non prevista viene rifiutata prima della rete', rifiuti.every(x => /niente si salva nel database/.test(x)), rifiuti);

  // 4. Una vendita alla cassa scala le scorte della demo, senza l'avviso «azione dimostrativa».
  const venduto = await page.evaluate(async () => (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt.products.find(p => p.stock > 0 && p.status === 'active')?.id ?? (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt.products.find(p => p.stock > 0)?.id);
  if (venduto) {
    const prima = await prodotto(venduto);
    await page.evaluate(async x => { const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js'); k.it(s => { s.products.find(p => p.id === x).stock -= 1; s.orders.push({ ...structuredClone(s.orders.find(o => o.channel === 'shop')), id: 'prova-24', n: 99924, t: Date.now() }); }); }, venduto); await attesa(900);
    ok('ordine in demo: la scorta scende e resta scesa', (await prodotto(venduto)).stock === prima.stock - 1 && !/Azione dimostrativa/.test(await avvisi()), [prima, await prodotto(venduto), await avvisi()]);
  } else ok('serve un prodotto con scorte', false);

  // 5. Dopo un ricaricamento le modifiche della demo ci sono ancora.
  await vai('products/inventory', righe);
  const dopo = await prodotto(id);
  ok('dopo il ricaricamento la demo tiene i suoi valori', dopo.price === 123 && dopo.reorder === 9 && dopo.incoming > db.incoming, dopo);

  // 6. Chat: pagina spiegata, nessuna lettura, nessun numero nel menu.
  await vai('chats/open'); await attesa(1500);
  const testoChat = await page.locator('.view').innerText();
  ok('Chat: spiega che le conversazioni sono nei dati reali', /Nessuna chat in «Dati demo»/.test(testoChat) && !/Risposte rapide/.test(testoChat), testoChat);
  await page.locator('.view .empty button').click(); await attesa(500);
  ok('Chat: il pulsante apre la scelta dei dati', await page.locator('dialog.il-modalita-dialog[open]').count() === 1);
  await page.keyboard.press('Escape');

  // 7. App: «Collega» si ferma con il motivo.
  await vai('apps/browse', '.il-con-card'); 
  const rifiutoApp = await page.evaluate(() => document.querySelector('ishtar-connectors').request('/api/connectors/telegram/collega', 'POST', { valori: {} }).then(() => 'passata', e => e.message));
  ok('App: nessun collegamento dalla demo', /le app non si collegano/.test(rifiutoApp), rifiutoApp);

  // 8. «Ripristina i dati demo» rimette i prodotti del database e gli ordini di partenza, senza i dati del pannello originale.
  const ordineProva = await page.evaluate(async () => (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt.orders.some(o => o.id === 'prova-24'));
  ok('l’ordine di prova c’è prima del ripristino', ordineProva);
  await vai('settings/data');
  await page.locator('.btn--danger', { hasText: 'Ripristina' }).first().click(); await attesa(600);
  await page.locator('button', { hasText: 'Ripristina tutto' }).click(); await attesa(1000); await page.waitForLoadState('domcontentloaded'); await attesa(4000);
  const ripristinato = await prodotto(id);
  ok('ripristino della demo: prodotti come nel database', JSON.stringify(ripristinato) === JSON.stringify(db) && await page.evaluate(() => localStorage.getItem('ishtar:catalogo-demo')) === null, [ripristinato, db]);
  const negozio = await page.evaluate(async () => { const s = (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt; return { prodotti: s.products.length, ordini: s.orders.length, clienti: s.customers.length, cliente: s.customers[0]?.name, prova: s.orders.some(o => o.id === 'prova-24') }; });
  ok('ripristino della demo: dati di partenza di Ishtar', /Demo/.test(negozio.cliente) && !negozio.prova, negozio);
  ok('demo: nessuna scrittura e nessuna lettura della Chat', scritture.length === 0 && chat.length === 0, [scritture, chat]);

  // 9. Una modifica in demo, poi «Dati reali»: valori del database, e una modifica torna a partire.
  await page.evaluate(async x => { const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js'); location.hash = '#/products/inventory'; await new Promise(r => setTimeout(r, 800)); k.it(s => { s.products.find(p => p.id === x).price = 77; }); }, id); await attesa(900);
  await page.evaluate(() => IshtarModuli.imposta('reale')); await attesa(1500);
  ok('passando ai dati reali torna il prezzo del database', (await prodotto(id)).price === db.price, await prodotto(id));
  await vai('products/inventory', righe);
  ok('dati reali: prezzo del database anche dopo il ricaricamento', (await prodotto(id)).price === db.price, await prodotto(id));
  ok('dati reali: finora nessuna scrittura', scritture.length === 0, scritture);
  await page.locator(righe).first().locator('.il-prod__riordino input').fill('7'); await page.locator(righe).first().locator('.il-prod__riordino input').press('Enter'); await attesa(1500);
  ok('dati reali: la modifica parte verso il catalogo (fermata qui)', scritture.length === 1 && scritture[0].startsWith('POST /api/catalogo'), scritture);
  ok('dati reali: la Chat legge di nuovo', chat.length > 0, chat);
  const attesi = errori.filter(x => !/403/.test(x));
  return { controlli, falliti: controlli.filter(x => x.startsWith('NO')).length, negozio, scritture, errori: attesi };
}
