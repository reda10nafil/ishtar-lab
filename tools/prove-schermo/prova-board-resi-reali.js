// Ticket 11, passaggi B e C (22/12/2026): Packing board e Resi in «Dati reali» senza toccare il database. Come
// prova-ordini-reali.js, le GET degli ordini e dei resi ricevono dati finti (ordini `order_t11_…` numeri 1001-1006, resi
// `ret_t11_…` numeri 7-10, uno rimborsato e uno annullato), con prodotti veri letti dallo stato del pannello. Qui però il
// finto server tiene uno stato: le scritture che la prova si aspetta (avanza, riapri, crea reso, approva, rimborsa)
// cambiano i dati finti e si registrano; ogni altra richiesta che non è GET verso /api/m/ si ferma con 503 e finisce in
// `inattese`. Nulla arriva al server.
// Prova: spostamento con la freccia (POST /avanza) e «Annulla» dell'avviso (POST /evasioni/…/riapri); pagina Resi con
// riquadri, filtro Tutti / Aperti (il rimborsato esce dagli aperti, l'annullato non c'è), motivo libero letto come
// «Altro»; scheda del reso con «Approva» (POST /approva) e «Rimborsa» con la conferma (POST /rimborsa); «Avvia un reso»
// con il motivo scelto (POST /api/m/ordini/resi con nota = etichetta). Per browser_run_code_unsafe (parametro
// `filename`). Lascia il profilo su «Dati reali» riletto dal server, senza `ishtar:lingua`.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  const USCITA = 'outputs/riferimento-t11/nostro/reali';
  const errori = [];
  const scritture = [];
  const inattese = [];
  page.on('pageerror', e => errori.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(`${m.type()}: ${m.text()}`); });
  const vista = page.viewportSize();
  await page.setViewportSize({ width: 1440, height: 900 });
  const attesa = ms => page.waitForTimeout(ms);
  const esito = {};

  // 1. Clienti e prodotti veri.
  await page.goto('about:blank');
  await page.goto(BASE + '#/', { waitUntil: 'load' });
  await page.evaluate(() => { localStorage.setItem('ishtar:modalita-dati', 'reale'); localStorage.removeItem('ishtar:lingua'); });
  await page.reload({ waitUntil: 'load' });
  await attesa(3000);
  const veri = await page.evaluate(async () => {
    const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js');
    return {
      clienti: k.wt.customers.slice(0, 2).map(c => ({ id: c.id, nome: c.name })),
      prodotti: k.wt.products.filter(p => p.price > 0).slice(0, 2).map(p => ({ id: p.id, nome: p.name, sku: p.sku ?? null, prezzo: p.price })),
    };
  });
  const clientiFinti = veri.clienti.length ? [] : [{ id: 'cus_t11_1', nome: 'Cliente', cognome: 'Prova T11', email: 'cliente.t11@example.invalid', citta: 'Milano', creato_il: new Date(Date.now() - 90 * 864e5).toISOString(), newsletter: false }];
  const [c1 = clientiFinti[0] && { id: 'cus_t11_1', nome: 'Cliente Prova T11' }, c2 = c1] = veri.clienti, [p1, p2 = p1] = veri.prodotti;
  esito.veri = { clienti: veri.clienti.length, prodotti: veri.prodotti.length, clienteFinto: clientiFinti.length > 0 };

  const ora = Date.now(), ORA = 36e5, GIORNO = 864e5;
  const iso = ms => new Date(ms).toISOString();
  const riga = (id, p, q, extra = {}) => ({ id, sku: p.sku, titolo: p.nome, quantita: q, prezzo: p.prezzo, spedite: 0, in_reso: 0, rese: 0, ...extra, rendibili: Math.max(0, (extra.spedite ?? 0) - (extra.in_reso ?? 0) - (extra.rese ?? 0)) });
  const ordine = ({ id, numero, quando, canale = 'online', cliente, righe, evasione, extra = {} }) => {
    const sub = righe.reduce((s, r) => s + r.quantita * r.prezzo, 0), sped = canale === 'online' ? 4.5 : 0;
    return {
      id, numero, creato_il: iso(quando), canale, ...(cliente ? { cliente: { id: cliente.id, nome: cliente.nome } } : {}),
      righe, importi: { totale: sub + sped, spedizione: sped, sconti: 0 }, pagamento: 'captured', evasione,
      consegna: canale === 'online' ? [{ nome: 'Spedizione standard' }] : [],
      cronologia: [{ quando: iso(quando), titolo: 'Ordine ricevuto' }],
      pagamenti: [{ importo: sub + sped, incassato_il: iso(quando + 6e4), rimborsi: [] }],
      resi: [], azioni: { annulla: false }, richieste: [], ...extra,
    };
  };
  const ordini = [
    ordine({ id: 'order_t11_a', numero: 1001, quando: ora - 2 * ORA, cliente: c1, righe: [riga('riga_a1', p1, 1)], evasione: 'not_fulfilled', extra: { richieste: [{ ordine_id: 'order_t11_a', azienda_id: 'az_t11', stato: 'aperta', righe: [{ id: 'riga_a1' }] }] } }),
    ordine({ id: 'order_t11_b', numero: 1002, quando: ora - 3 * GIORNO, cliente: c2, righe: [riga('riga_b1', p2, 2, { spedite: 2, rese: 1 })], evasione: 'delivered', extra: { resi: [{ fase: 'rimborsato' }] } }),
    ordine({ id: 'order_t11_c', numero: 1003, quando: ora - 10 * GIORNO, cliente: c1, righe: [riga('riga_c1', p1, 1, { spedite: 1, in_reso: 1 })], evasione: 'shipped', extra: { resi: [{ fase: 'ricevuto' }] } }),
    ordine({ id: 'order_t11_d', numero: 1004, quando: ora - 40 * GIORNO, canale: 'cassa', righe: [riga('riga_d1', p2, 1, { spedite: 1 })], evasione: 'collected' }),
    ordine({ id: 'order_t11_e', numero: 1005, quando: ora - 6 * GIORNO, cliente: c2, righe: [riga('riga_e1', p2, 1, { spedite: 1, in_reso: 1 })], evasione: 'delivered', extra: { resi: [{ fase: 'richiesto' }] } }),
    ordine({ id: 'order_t11_f', numero: 1006, quando: ora - 8 * GIORNO, cliente: c1, righe: [riga('riga_f1', p1, 2, { spedite: 2 })], evasione: 'delivered', extra: { resi: [{ fase: 'annullato' }] } }),
  ];
  const reso = ({ id, numero, ordine_id, giorni, fase, voce, importo, rimborso }) => ({
    id, numero, ordine_id, creato_il: iso(ora - giorni * GIORNO), fase, voci: [{ quantita: 1, ...voce }], importo, rimborsabile: importo, ...(rimborso ? { rimborso } : {}),
  });
  const resi = [
    reso({ id: 'ret_t11_1', numero: 7, ordine_id: 'order_t11_c', giorni: 5, fase: 'ricevuto', voce: { id: 'riga_c1', titolo: p1.nome, motivo: 'Taglia sbagliata' }, importo: p1.prezzo }),
    reso({ id: 'ret_t11_2', numero: 8, ordine_id: 'order_t11_b', giorni: 2, fase: 'rimborsato', voce: { id: 'riga_b1', titolo: p2.nome, nota: 'Il colore non è quello del sito' }, importo: p2.prezzo, rimborso: { importo: p2.prezzo, quando: iso(ora - GIORNO) } }),
    reso({ id: 'ret_t11_3', numero: 9, ordine_id: 'order_t11_f', giorni: 7, fase: 'annullato', voce: { id: 'riga_f1', titolo: p1.nome, motivo: 'Arrivato in ritardo' }, importo: p1.prezzo }),
    reso({ id: 'ret_t11_4', numero: 10, ordine_id: 'order_t11_e', giorni: 1, fase: 'richiesto', voce: { id: 'riga_e1', titolo: p2.nome, motivo: 'Difettoso o danneggiato' }, importo: p2.prezzo }),
  ];
  const json = (route, dati, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(dati) });
  const PROSSIMA_FASE = { richiesto: 'approvato', approvato: 'ricevuto', ricevuto: 'rimborsato' };
  const rotta = async route => {
    const req = route.request();
    const url = new URL(req.url());
    const p = url.pathname;
    if (req.method() !== 'GET') {
      const corpo = (() => { try { return req.postDataJSON(); } catch { return null; } })();
      let m;
      if ((m = p.match(/^\/api\/m\/ordini\/([^/]+)\/avanza$/))) {
        const o = ordini.find(x => x.id === decodeURIComponent(m[1]));
        scritture.push({ metodo: 'POST', percorso: p });
        if (o) { o.evasione = { not_fulfilled: 'fulfilled', fulfilled: 'shipped', shipped: 'delivered' }[o.evasione] ?? o.evasione; o.richieste.forEach(r => { r.stato = o.evasione === 'fulfilled' ? 'preparata' : r.stato; }); }
        return json(route, { ok: true });
      }
      if ((m = p.match(/^\/api\/m\/evasioni\/([^/]+)\/([^/]+)\/riapri$/))) {
        const o = ordini.find(x => x.id === decodeURIComponent(m[1]));
        scritture.push({ metodo: 'POST', percorso: p });
        if (o) { o.evasione = 'not_fulfilled'; o.richieste.forEach(r => { r.stato = 'aperta'; }); }
        return json(route, { ok: true });
      }
      if ((m = p.match(/^\/api\/m\/ordini\/resi\/([^/]+)\/(approva|ricevi|rimborsa)$/))) {
        const r = resi.find(x => x.id === decodeURIComponent(m[1]));
        scritture.push({ metodo: 'POST', percorso: p, corpo });
        if (r) { r.fase = PROSSIMA_FASE[r.fase] ?? r.fase; if (m[2] === 'rimborsa') r.rimborso = { importo: corpo?.importo ?? r.importo, quando: iso(Date.now()) }; }
        return json(route, { ok: true });
      }
      if (p === '/api/m/ordini/resi') {
        scritture.push({ metodo: 'POST', percorso: p, corpo });
        const o = ordini.find(x => x.id === corpo?.ordine_id);
        const r0 = o?.righe.find(x => x.id === corpo?.righe?.[0]?.id);
        const nuovo = reso({ id: 'ret_t11_5', numero: 11, ordine_id: corpo?.ordine_id, giorni: 0, fase: 'richiesto', voce: { id: r0?.id, titolo: r0?.titolo, nota: corpo?.nota, quantita: corpo?.righe?.[0]?.quantita }, importo: (r0?.prezzo || 0) * (corpo?.righe?.[0]?.quantita || 1) });
        resi.push(nuovo);
        if (o) { o.resi.push({ fase: 'richiesto' }); r0.in_reso += corpo.righe[0].quantita; r0.rendibili -= corpo.righe[0].quantita; }
        return json(route, { id: nuovo.id });
      }
      inattese.push({ metodo: req.method(), percorso: p, corpo });
      return route.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"fermata dalla prova"}' });
    }
    if (p === '/api/m/ordini') return json(route, { ordini: ordini.map(o => ({ id: o.id, numero: o.numero, annullato: false })) });
    if (p === '/api/m/ordini/bozze') return json(route, { bozze: [] });
    if (p === '/api/m/clienti' && clientiFinti.length) return json(route, { clienti: clientiFinti, conteggio: clientiFinti.length });
    if (p === '/api/m/ordini/resi') return json(route, { resi });
    const una = p.match(/^\/api\/m\/ordini\/([^/]+)$/);
    if (una) {
      const o = ordini.find(x => x.id === decodeURIComponent(una[1]));
      return o ? json(route, { ordine: o }) : json(route, { message: 'non trovato' }, 404);
    }
    return route.continue();
  };
  await page.route('**/api/m/**', rotta);
  const vai = async (hash, ms = 1800) => { await page.evaluate(h => { location.hash = h; }, hash); await attesa(ms); };
  const righeResi = () => page.$$eval('.il-resi-table tbody tr', r => r.map(x => [x.querySelector('small')?.textContent, x.querySelectorAll('.pill')[0]?.textContent, x.querySelectorAll('.pill')[1]?.textContent, x.querySelector('.il-resi__motivo small')?.textContent ?? ''].join(' · ')));
  try {
    await page.reload({ waitUntil: 'load' });
    await attesa(4000);
    esito.modo = await page.evaluate(() => [window.IshtarModuli?.modalita, ['orders', 'returns'].every(k => window.IshtarModuli?.reali?.has(k))]);

    // 2. Packing board: freccia su #1001 (avanza), poi «Annulla» dell'avviso (riapri).
    await vai('#/orders/packing', 2200);
    esito.packingPrima = await page.$$eval('.il-board .lane', l => l.map(x => `${x.dataset.col}:${x.querySelectorAll('.dcard').length}`));
    await page.screenshot({ path: `${USCITA}/packing-1440.png` });
    await page.click('.il-board .dcard[data-id="order_t11_a"] [data-avanti]');
    await attesa(3000);
    esito.dopoFreccia = await page.evaluate(() => ({ colonna: document.querySelector('.il-board .dcard[data-id="order_t11_a"]')?.closest('.lane')?.dataset.col, avviso: [...document.querySelectorAll('.toast')].map(t => t.innerText.replace(/\s+/g, ' ')).join(' / ') }));
    const annulla = page.getByRole('button', { name: /^(Annulla|Undo)$/ });
    if (await annulla.count()) { await annulla.first().click(); await attesa(3000); }
    esito.dopoAnnulla = await page.evaluate(() => document.querySelector('.il-board .dcard[data-id="order_t11_a"]')?.closest('.lane')?.dataset.col);

    // 3. Resi: riquadri, filtro, motivo libero.
    await vai('#/orders/returns', 2200);
    esito.riquadri = await page.$$eval('.ostats--3 .ostat', t => t.map(x => x.innerText.replace(/\n/g, ' | ')));
    esito.tutti = await righeResi();
    await page.click('.view .toolbar .chip:nth-child(2)'); await attesa(500);
    esito.aperti = await righeResi();
    await page.click('.view .toolbar .chip:nth-child(1)'); await attesa(500);
    esito.motivi = await page.$eval('.il-resi__motivi', e => e.innerText.replace(/\n+/g, ' | '));
    esito.idVisibile = await page.evaluate(() => document.querySelector('main')?.innerText.includes('ret_t11'));
    await page.screenshot({ path: `${USCITA}/resi-1440.png` });

    // 4. Scheda del reso R-10 (richiesto) → Approva.
    await page.click('.il-resi-table tbody tr:has-text("R-10")');
    await page.waitForSelector('.drawer [data-il-reso]'); await attesa(800);
    esito.scheda10 = await page.evaluate(() => ({ titolo: document.querySelector('.drawer__head h2')?.textContent, piede: [...document.querySelectorAll('.drawer__foot .btn')].map(b => b.innerText) }));
    await page.screenshot({ path: `${USCITA}/resi-scheda-1440.png` });
    await page.click('.drawer__foot .btn--primary');
    await attesa(3000);
    esito.dopoApprova = await page.evaluate(() => ({ pill: document.querySelector('.drawer .il-ordine-testa .pill')?.textContent, piede: [...document.querySelectorAll('.drawer__foot .btn')].map(b => b.innerText) }));
    await page.keyboard.press('Escape'); await attesa(600);

    // 5. Scheda del reso R-7 (ricevuto) → Rimborsa, con la conferma dell'importo.
    await page.click('.il-resi-table tbody tr:has-text("R-7")');
    await page.waitForSelector('.drawer [data-il-reso="R-7"]'); await attesa(800);
    await page.click('.drawer__foot .btn--primary');
    await attesa(700);
    esito.conferma = await page.evaluate(() => [...document.querySelectorAll('[role=dialog], [role=alertdialog], dialog[open], .modal')].filter(d => !d.closest('.drawer')).map(d => ({ testo: d.innerText.replace(/\s+/g, ' ').slice(0, 200), pulsanti: [...d.querySelectorAll('button')].map(b => b.innerText.trim()) })));
    const si = page.locator('.modal button, [role=alertdialog] button, [role=dialog]:not(.drawer) button').filter({ hasText: /^(Rimborsa|Refund)/ });
    if (await si.count()) { await si.last().click(); await attesa(3000); }
    esito.dopoRimborsa = await page.evaluate(() => ({ pill: document.querySelector('.drawer .il-ordine-testa .pill')?.textContent, rimborsatoIl: document.querySelector('.drawer .il-ordine-pagamento')?.innerText.replace(/\s+/g, ' ') }));
    await page.keyboard.press('Escape'); await attesa(600);

    // 6. Avvia un reso: prima un ordine con un reso aperto (rifiutato), poi #1006 col motivo «Difettoso».
    await page.click('.phead__actions .il-avvia-reso');
    await page.waitForSelector('dialog.il-azioni-dialog[open] input[name="ordine"]');
    esito.elencoOrdini = await page.$$eval('#il-ordini-rendibili option', o => o.map(x => x.value));
    await page.fill('dialog.il-azioni-dialog input[name="ordine"]', '#1003');
    await page.click('dialog.il-azioni-dialog [type="submit"]'); await attesa(300);
    esito.rifiuto = await page.$eval('dialog.il-azioni-dialog .il-form-error', e => e.textContent);
    await page.fill('dialog.il-azioni-dialog input[name="ordine"]', '#1006');
    await page.click('dialog.il-azioni-dialog [type="submit"]');
    await page.waitForSelector('dialog.il-azioni-dialog[open] select[name="motivo"]', { timeout: 8000 });
    esito.finestra = await page.$eval('dialog.il-azioni-dialog', d => d.innerText.replace(/\s+/g, ' ').slice(0, 240));
    await page.selectOption('dialog.il-azioni-dialog select[name="motivo"]', 'difetto');
    await page.click('dialog.il-azioni-dialog [type="submit"]');
    await attesa(4500);
    esito.dopoCrea = await righeResi();
  } finally {
    await page.unroute('**/api/m/**', rotta);
    await page.evaluate(() => { localStorage.setItem('ishtar:modalita-dati', 'reale'); localStorage.removeItem('ishtar:lingua'); });
    await page.goto('about:blank');
    await page.goto(BASE + '#/', { waitUntil: 'load' });
    for (let i = 0; i < 30; i++) {
      await attesa(1000);
      if (await page.evaluate(() => ['orders', 'returns', 'customers'].every(k => window.IshtarModuli?.reali?.has(k)))) break;
    }
    esito.finti = await page.evaluate(async () => { const s = (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt; return [s.orders, s.returns, s.customers].map(l => l.filter(x => /t11/.test(String(x.id) + String(x.ref ?? ''))).length); });
    if (vista) await page.setViewportSize(vista);
  }
  return { esito, scritture, inattese, errori };
}
