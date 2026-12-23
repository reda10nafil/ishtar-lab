// Ticket 11, passaggio A (22/12/2026): Orders in «Dati reali» senza toccare il database. Le richieste GET degli ordini
// (/api/m/ordini?tutte=1, /api/m/ordini/<id>, /api/m/ordini/resi, /api/m/ordini/bozze) ricevono quattro ordini finti con
// id `order_t11_…` e numeri 1001-1004, con prodotti veri letti dallo stato del pannello e clienti veri (o uno finto,
// `cus_t11_1`, servito su /api/m/clienti se il database non ne ha); ogni richiesta che non
// è GET verso /api/m/ viene fermata qui e registrata, quindi nulla arriva al server. L'esportazione si legge dal Blob,
// senza scaricare file.
// Prova: elenco, ricerca, scheda (titolo, data-il-ordine, Rimborsa), resi, conferma del rimborso, scheda cliente, home,
// ⌘K e CSV mostrano il numero e mai l'id. Per browser_run_code_unsafe (parametro `filename`). Lascia il profilo su
// «Dati reali» riletto dal server (esito.ordiniDopo = 0: nessun ordine finto rimasto) e rimette lingua e finestra.
// Per tornare alla demo dopo: imposta('demo') solo a lettura reale finita (vedi LEGGIMI).
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  const USCITA = 'outputs/riferimento-t11/nostro/reali';
  const errori = [];
  const scritture = [];
  page.on('pageerror', e => errori.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(`${m.type()}: ${m.text()}`); });
  const vista = page.viewportSize();
  await page.setViewportSize({ width: 1440, height: 900 });
  const attesa = ms => page.waitForTimeout(ms);
  const esito = {};

  // 1. Clienti e prodotti veri, senza ordini finti.
  await page.goto('about:blank');
  await page.goto(BASE + '#/', { waitUntil: 'load' });
  await page.evaluate(() => localStorage.setItem('ishtar:modalita-dati', 'reale'));
  await page.reload({ waitUntil: 'load' });
  await attesa(3000);
  const veri = await page.evaluate(async () => {
    const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js');
    return {
      clienti: k.wt.customers.slice(0, 2).map(c => ({ id: c.id, nome: c.name })),
      prodotti: k.wt.products.filter(p => p.price > 0).slice(0, 2).map(p => ({ id: p.id, nome: p.name, sku: p.sku ?? null, prezzo: p.price })),
    };
  });
  esito.veri = { clienti: veri.clienti.length, prodotti: veri.prodotti.length };
  // Il database non ha clienti: se mancano, un cliente finto servito dalla stessa rotta (per la scheda cliente).
  const clientiFinti = veri.clienti.length ? [] : [{ id: 'cus_t11_1', nome: 'Cliente', cognome: 'Prova T11', email: 'cliente.t11@example.invalid', citta: 'Milano', creato_il: new Date(Date.now() - 90 * 864e5).toISOString(), newsletter: false }];
  const [c1 = clientiFinti[0] && { id: 'cus_t11_1', nome: 'Cliente Prova T11' }, c2] = veri.clienti, [p1, p2 = p1] = veri.prodotti;
  esito.clienteFinto = clientiFinti.length > 0;

  const ora = Date.now(), ORA = 36e5, GIORNO = 864e5;
  const iso = ms => new Date(ms).toISOString();
  const riga = (id, p, q, extra = {}) => ({ id, sku: p.sku, titolo: p.nome, quantita: q, prezzo: p.prezzo, spedite: 0, in_reso: 0, rese: 0, ...extra, rendibili: Math.max(0, (extra.spedite ?? 0) - (extra.in_reso ?? 0) - (extra.rese ?? 0)) });
  const ordine = ({ id, numero, quando, canale = 'online', cliente, righe, pagamento = 'captured', evasione, extra = {} }) => {
    const sub = righe.reduce((s, r) => s + r.quantita * r.prezzo, 0), sped = canale === 'online' ? 4.5 : 0;
    return {
      id, numero, creato_il: iso(quando), canale, ...(cliente ? { cliente: { id: cliente.id, nome: cliente.nome } } : {}),
      righe, importi: { totale: sub + sped, spedizione: sped, sconti: 0 }, pagamento, evasione,
      consegna: canale === 'online' ? [{ nome: 'Spedizione standard' }] : [],
      cronologia: [{ quando: iso(quando), titolo: 'Ordine ricevuto' }],
      pagamenti: pagamento === 'captured' ? [{ importo: sub + sped, incassato_il: iso(quando + 6e4), rimborsi: [] }] : [],
      resi: [], azioni: { annulla: false }, ...extra,
    };
  };
  const ordini = [
    ordine({ id: 'order_t11_a', numero: 1001, quando: ora - 2 * ORA, cliente: c1, righe: [riga('riga_a1', p1, 1)], evasione: 'not_fulfilled', extra: { azioni: { annulla: true } } }),
    ordine({ id: 'order_t11_b', numero: 1002, quando: ora - 3 * GIORNO, cliente: c2, righe: [riga('riga_b1', p2, 2, { spedite: 2 })], evasione: 'delivered' }),
    ordine({ id: 'order_t11_c', numero: 1003, quando: ora - 10 * GIORNO, cliente: c1, righe: [riga('riga_c1', p1, 1, { spedite: 1, in_reso: 1 })], evasione: 'shipped', extra: { resi: [{ fase: 'ricevuto' }] } }),
    ordine({ id: 'order_t11_d', numero: 1004, quando: ora - 40 * GIORNO, canale: 'cassa', righe: [riga('riga_d1', p2, 1, { spedite: 1 })], evasione: 'collected' }),
  ];
  const resi = [{
    id: 'ret_t11_1', numero: 7, ordine_id: 'order_t11_c', creato_il: iso(ora - 5 * GIORNO), fase: 'ricevuto',
    voci: [{ id: 'riga_c1', titolo: p1.nome, motivo: 'Taglia sbagliata', quantita: 1 }], importo: p1.prezzo, rimborsabile: p1.prezzo,
  }];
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
    if (url.pathname === '/api/m/clienti' && clientiFinti.length) return json(route, { clienti: clientiFinti, conteggio: clientiFinti.length });
    if (url.pathname === '/api/m/ordini/resi') return json(route, { resi });
    const una = url.pathname.match(/^\/api\/m\/ordini\/([^/]+)$/);
    if (una) {
      const o = ordini.find(x => x.id === decodeURIComponent(una[1]));
      return o ? json(route, { ordine: o }) : route.fulfill({ status: 404, contentType: 'application/json', body: '{"message":"non trovato"}' });
    }
    return route.continue();
  };
  await page.route('**/api/m/**', rotta);
  const testo = sel => page.evaluate(s => document.querySelector(s)?.innerText.replace(/\s+/g, ' ').trim() ?? null, sel);
  try {
    // 2. Elenco: numeri, mai l'id; la vendita in cassa di 40 giorni fa fuori dal periodo predefinito.
    await page.reload({ waitUntil: 'load' });
    await attesa(3500);
    await page.evaluate(() => { location.hash = '#/orders/all'; });
    await attesa(1500);
    esito.elenco = await page.evaluate(() => ({
      numeri: [...document.querySelectorAll('.orders-table b.oid')].map(b => b.textContent),
      conto: document.querySelector('.il-ordini-conto')?.textContent,
      idVisibile: document.querySelector('main')?.innerText.includes('order_t11'),
    }));
    await page.screenshot({ path: `${USCITA}/ordini-elenco-1440.png` });
    await page.selectOption('.il-ordini-periodo', 'tutti'); await attesa(400);
    esito.sempre = await page.evaluate(() => [...document.querySelectorAll('.orders-table b.oid')].map(b => b.textContent));
    await page.fill('.toolbar input', '1002'); await attesa(400);
    esito.cercaNumero = await page.evaluate(() => [...document.querySelectorAll('.orders-table b.oid')].map(b => b.textContent));
    await page.fill('.toolbar input', 'order_t11'); await attesa(400);
    esito.cercaId = await page.evaluate(() => document.querySelectorAll('.orders-table b.oid').length);
    await page.fill('.toolbar input', ''); await attesa(300);

    // 3. CSV dal Blob, senza scaricare.
    await page.evaluate(() => {
      window.__csv = null;
      const crea = URL.createObjectURL.bind(URL);
      URL.createObjectURL = b => { b.text().then(x => { window.__csv = x; }); return crea(b); };
      HTMLAnchorElement.prototype.click = function () { window.__scaricato = this.download; };
    });
    await page.getByRole('button', { name: /^(Esporta|Export)$/ }).first().click();
    await attesa(500);
    esito.csv = await page.evaluate(() => ({ righe: (window.__csv || '').split('\n').slice(0, 3), file: window.__scaricato }));

    // 4. Scheda: titolo col numero, id nell'attributo, pulsanti dei dati reali.
    await page.evaluate(() => { location.hash = '#/orders/all/order_t11_b'; });
    await attesa(2500);
    esito.schedaB = {
      titolo: await testo('.drawer .drawer__head h2'),
      attributo: await page.evaluate(() => document.querySelector('.drawer [data-il-ordine]')?.dataset.ilOrdine),
      piede: await testo('.drawer .drawer__foot'),
      pagamento: await testo('.drawer .il-ordine-pagamento'),
      testa: await testo('.drawer .il-ordine-testa'),
    };
    await page.screenshot({ path: `${USCITA}/ordini-scheda-1440.png` });
    const rimborsa = page.locator('.drawer .il-azioni-ordine button').filter({ hasText: /Rimborsa|Refund/ });
    await rimborsa.first().click({ timeout: 5000 }); await attesa(500);
    esito.finestraRimborso = await testo('dialog.il-azioni-dialog[open]');
    await page.screenshot({ path: `${USCITA}/ordini-rimborsa-1440.png` });
    await page.locator('[data-indietro]').click(); await attesa(300);
    await page.keyboard.press('Escape'); await attesa(300);
    await page.evaluate(() => { location.hash = '#/orders/all/order_t11_a'; });
    await attesa(2500);
    esito.schedaA = { titolo: await testo('.drawer .drawer__head h2'), piede: await testo('.drawer .drawer__foot') };
    await page.keyboard.press('Escape'); await attesa(300);

    // 5. Resi: numero dell'ordine nella riga; conferma del rimborso dalla scheda del reso (annullata).
    await page.evaluate(() => { location.hash = '#/orders/returns'; });
    await attesa(2000);
    esito.resi = await page.evaluate(() => [...document.querySelectorAll('.il-resi-table tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')));
    await page.locator('.il-resi-table tbody tr').first().click({ timeout: 5000 }); await page.waitForSelector('.drawer [data-il-reso]'); await attesa(600);
    await page.locator('.drawer__foot .btn--primary').click(); await attesa(600);
    esito.confermaRimborso = await page.evaluate(() => [...document.querySelectorAll('[role=dialog], [role=alertdialog], dialog[open]')].filter(d => !d.classList.contains('drawer')).map(d => d.innerText.replace(/\s+/g, ' ')).join(' | '));
    await page.keyboard.press('Escape'); await attesa(300); await page.keyboard.press('Escape'); await attesa(300);

    // 6. Scheda cliente, home, ⌘K.
    if (c1) {
      await page.evaluate(id => { location.hash = `#/customers/people/${id}`; }, c1.id);
      await attesa(2000);
      esito.cliente = await page.evaluate(() => ({ numeri: [...document.querySelectorAll('.drawer .prof__order b')].map(b => b.textContent).filter(x => x.startsWith('#')), id: document.querySelector('.drawer')?.innerText.includes('order_t11') }));
      await page.screenshot({ path: `${USCITA}/cliente-scheda-1440.png` });
      await page.keyboard.press('Escape'); await attesa(300);
    }
    await page.evaluate(() => { location.hash = '#/'; });
    await attesa(2000);
    esito.home = await page.evaluate(() => ({ coda: [...document.querySelectorAll('.queue__id')].map(b => b.textContent), id: document.querySelector('main')?.innerText.includes('order_t11') }));
    await page.keyboard.press('Control+k'); await attesa(500);
    await page.keyboard.type('1003'); await attesa(600);
    esito.cmdk = await page.evaluate(() => document.querySelector('.finder')?.innerText.replace(/\s+/g, ' ').slice(0, 200));
    await page.keyboard.press('Escape');
  } finally {
    await page.unroute('**/api/m/**', rotta);
    await page.evaluate(() => { localStorage.setItem('ishtar:modalita-dati', 'reale'); localStorage.removeItem('ishtar:lingua'); });
    // Rilettura senza le risposte finte, fino alla fine: lo stato salvato nel browser non deve tenere gli ordini finti
    // (passando poi alla demo con imposta('demo') prima della fine della lettura resterebbero lì).
    await page.goto('about:blank');
    await page.goto(BASE + '#/', { waitUntil: 'load' });
    for (let i = 0; i < 30; i++) {
      await attesa(1000);
      if (await page.evaluate(() => ['orders', 'returns', 'customers'].every(k => window.IshtarModuli?.reali?.has(k)))) break;
    }
    esito.ordiniDopo = await page.evaluate(async () => (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt.orders.filter(o => String(o.id).startsWith('order_t11')).length);
    esito.clientiDopo = await page.evaluate(async () => (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt.customers.filter(c => String(c.id).startsWith('cus_t11')).length);
    if (vista) await page.setViewportSize(vista);
  }
  return { esito, scritture, errori };
}
