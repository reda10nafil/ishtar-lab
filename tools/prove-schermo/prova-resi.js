// Ticket 23, passaggio C (23/12/2026): all'arrivo di un reso si sceglie se il pezzo torna in vendita o si scarta, e una
// vendita della cassa si può rendere. Vale in demo e in «Dati reali»: qui ordini e resi arrivano da un piccolo server finto
// in memoria (prodotti veri letti dal pannello) e ogni scrittura si ferma prima del ponte. Nulla arriva al database.
// Uso: node tools/prove-schermo/esegui.mjs demo|reale tools/prove-schermo/prova-resi.js
async (page) => {
  const errori = [], inattese = [], scritture = [], controlli = [];
  const ok = (cosa, vero, dettaglio) => controlli.push(`${vero ? 'ok' : 'NO'} ${cosa}${vero || dettaglio === undefined ? '' : ` → ${JSON.stringify(dettaglio)}`}`);
  page.on('pageerror', e => errori.push('pageerror: ' + e.message));
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) errori.push(`${m.type()}: ${m.text()}`); });
  const attesa = ms => page.waitForTimeout(ms);
  const reale = await page.evaluate(() => window.IshtarModuli.modalita === 'reale');
  const stato = f => page.evaluate(`(async () => { const s = (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt; return (${f})(s); })()`);
  const [p1, p2] = await stato(`s => s.products.filter(p => p.price > 0).slice(0, 2).map(p => ({ id: p.id, nome: p.name, sku: p.sku ?? null, prezzo: p.price }))`);

  const iso = giorni => new Date(Date.now() - giorni * 864e5).toISOString();
  const riga = (id, p, q, extra = {}) => ({ id, sku: p.sku, titolo: p.nome, quantita: q, prezzo: p.prezzo, preparate: q, spedite: q, consegnate: q, in_reso: 0, rese: 0, rendibili: q, ...extra });
  const ordine = (id, numero, giorni, canale, righe, extra = {}) => {
    const totale = righe.reduce((s, r) => s + r.quantita * r.prezzo, 0);
    return { id, numero, creato_il: iso(giorni), canale, annullato: false, righe, importi: { totale, spedizione: 0, sconti: 0 }, pagamento: 'captured',
      evasione: canale === 'cassa' ? 'collected' : 'delivered', consegna: [], cronologia: [], resi: [], azioni: { annulla: false }, richieste: [], ordini: [{ id }],
      ...(canale === 'cassa' ? { pagato_con: 'contanti' } : {}), pagamenti: [{ importo: totale, incassato_il: iso(giorni), rimborsi: [] }], ...extra };
  };
  const reso = (id, numero, ordine_id, giorni, fase, voce, importo) => ({ id, numero, ordine_id, creato_il: iso(giorni), fase, voci: [{ quantita: 1, ...voce }], importo, rimborsabile: importo });
  const finto = {
    ordini: [
      ordine('order_t23_a', 2001, 6, 'online', [riga('riga_a', p1, 1, { in_reso: 1, rendibili: 0 })], { resi: [{ id: 'ret_t23_1', numero: 7, fase: 'approvato' }] }),
      ordine('order_t23_b', 2002, 5, 'online', [riga('riga_b', p2, 1, { in_reso: 1, rendibili: 0 })], { resi: [{ id: 'ret_t23_2', numero: 8, fase: 'approvato' }] }),
      ordine('order_t23_c', 2003, 1, 'cassa', [riga('riga_c', p1, 2, { spedite: 0 })]),
      ordine('order_t23_d', 2004, 2, 'cassa', [riga('riga_d', p2, 1, { spedite: 0, rendibili: 0, rese: 1 })], { pagato_con: 'carta', resi: [{ id: 'ret_t23_4', numero: 10, fase: 'ricevuto' }] }),
    ],
    resi: [
      reso('ret_t23_1', 7, 'order_t23_a', 3, 'approvato', { id: 'riga_a', titolo: p1.nome, motivo: 'Taglia sbagliata' }, p1.prezzo),
      reso('ret_t23_2', 8, 'order_t23_b', 2, 'approvato', { id: 'riga_b', titolo: p2.nome, motivo: 'Difettoso o danneggiato' }, p2.prezzo),
      { ...reso('ret_t23_4', 10, 'order_t23_d', 1, 'ricevuto', { id: 'riga_d', titolo: p2.nome, motivo: 'Taglia sbagliata' }, p2.prezzo), destinazione: 'rimetti' },
    ],
  };
  const json = (route, dati, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(dati) });
  await page.context().route('**/api/**', async route => {
    const r = route.request(), metodo = r.method(), via = new URL(r.url()).pathname;
    let m;
    if (reale && metodo === 'GET') {
      if (via === '/api/m/ordini') return json(route, { ordini: finto.ordini.map(o => ({ id: o.id, numero: o.numero, annullato: false })) });
      if (via === '/api/m/ordini/bozze') return json(route, { bozze: [] });
      if (via === '/api/m/ordini/resi') return json(route, { resi: finto.resi });
      if ((m = /^\/api\/m\/ordini\/([^/]+)$/.exec(via))) { const o = finto.ordini.find(x => x.id === m[1]); return o ? json(route, { ordine: o }) : json(route, { message: 'non trovato' }, 404); }
    }
    if (metodo === 'GET') return route.continue();
    const corpo = (() => { try { return r.postDataJSON(); } catch { return null; } })();
    if (via === '/api/backup/stato-browser' || via === '/api/m/avvisi/letti') return json(route, {});
    if (!reale) { inattese.push(`${metodo} ${via}`); return json(route, { message: 'bloccata dalla prova' }, 503); }
    scritture.push(`${via} ${JSON.stringify(corpo)}`);
    if ((m = /^\/api\/m\/ordini\/resi\/(\w+)\/(ricevi|rimborsa)$/.exec(via))) {
      const x = finto.resi.find(y => y.id === m[1]), o = finto.ordini.find(y => y.id === x.ordine_id);
      if (m[2] === 'ricevi') Object.assign(x, { fase: 'ricevuto', destinazione: corpo?.destinazione ?? 'rimetti' });
      else Object.assign(x, { fase: 'rimborsato', rimborso: { importo: corpo.importo, quando: iso(0) } });
      o.resi.find(y => y.id === x.id).fase = x.fase;
      return json(route, { ok: true });
    }
    if (via === '/api/m/ordini/resi') {
      const o = finto.ordini.find(x => x.id === corpo.ordine_id), l = o.righe.find(x => x.id === corpo.righe[0].id), q = corpo.righe[0].quantita;
      const x = { ...reso('ret_t23_3', 9, o.id, 0, 'ricevuto', { id: l.id, titolo: l.titolo, nota: corpo.nota, quantita: q }, l.prezzo * q), destinazione: corpo.destinazione };
      finto.resi.push(x); o.resi.push({ id: x.id, numero: 9, fase: 'ricevuto' }); l.rese += q; l.rendibili -= q;
      return json(route, { id: x.id });
    }
    inattese.push(`${metodo} ${via}`);
    return json(route, { message: 'non prevista' }, 503);
  });
  const vai = async h => { await page.goto('http://127.0.0.1:4273/ishtar-lab/' + h); await page.reload(); await page.waitForFunction(() => window.IshtarModuli?.modalita === 'demo' || window.IshtarModuli?.reali?.size >= 20, null, { timeout: 30000 }); await attesa(1400); };
  const testo = async sel => (await page.locator(sel).first().innerText().catch(() => '')).replace(/\s+/g, ' ');
  const d = page.locator('dialog.il-azioni-dialog');
  const resoDi = id => stato(`s => { const r = s.returns.find(x => x.id === ${JSON.stringify(id)}); return r && { step: r.step, dest: r.dest ?? null, pid: r.pid, qty: r.qty, stock: s.products.find(p => p.id === r.pid)?.stock }; }`);

  await vai('#/orders/returns');
  // In demo si lavora sui resi di esempio già approvati; se ne manca uno si approva un richiesto, come farebbe la persona.
  let approvati = await stato(`s => s.returns.filter(r => r.step === 1).map(r => r.id)`);
  if (approvati.length < 2) {
    for (const id of await stato(`s => s.returns.filter(r => r.step === 0).map(r => r.id)`)) {
      if (approvati.length >= 2) break;
      await page.locator('.il-resi-table tbody tr', { hasText: id }).first().click(); await attesa(700);
      await page.locator('.drawer__foot .btn--primary').click(); await attesa(900);
      ok(`approvazione di ${id}: nessuna etichetta «inviata per email»`, !/etichetta/i.test(await testo('.toasts, .toast')) , await testo('.toasts, .toast'));
      await page.keyboard.press('Escape'); await attesa(500);
      approvati = await stato(`s => s.returns.filter(r => r.step === 1).map(r => r.id)`);
    }
  }
  ok('due resi in arrivo su cui provare', approvati.length >= 2, approvati);
  const [a, b] = approvati;
  const apri = async id => { await page.locator('.il-resi-table tbody tr', { hasText: id }).first().click(); await page.waitForSelector('.drawer [data-il-reso]'); await attesa(600); };

  /* Arrivo: Esc non cambia niente. */
  await apri(a);
  const prima = await resoDi(a);
  await page.locator('.drawer__foot .btn--primary').click(); await attesa(500);
  ok('«Segna ricevuto» chiede dove va il pezzo', await d.count() === 1 && /dove va il pezzo\?/.test(await d.innerText()) && /Rimetti in vendita/.test(await d.innerText()) && /Scarta/.test(await d.innerText()), await d.innerText().catch(() => null));
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  ok('Tab resta nella finestra', await page.evaluate(() => !!document.activeElement?.closest('dialog.il-azioni-dialog') || document.activeElement === document.body), await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 120)));
  await page.keyboard.press('Escape'); await attesa(500);
  ok('Esc chiude solo la domanda: la scheda resta aperta', await d.count() === 0 && await page.locator('.drawer [data-il-reso]').count() === 1);
  ok('Esc: il reso resta in arrivo', JSON.stringify(await resoDi(a)) === JSON.stringify(prima) && !scritture.length, [await resoDi(a), scritture]);

  /* Rimetti in vendita. */
  if (!await page.locator('.drawer__foot .btn--primary').count()) await apri(a);
  await page.locator('.drawer__foot .btn--primary').click(); await attesa(500);
  await d.locator('[data-dest="rimetti"]').click(); await attesa(1800);
  const dopo = await resoDi(a);
  ok('rimesso in vendita: ricevuto, con la destinazione', dopo.step === 2 && dopo.dest === 'rimetti', dopo);
  // In demo la merce resa torna in vendita solo nel browser (catalogo.js): la scorta sale e al server non parte niente.
  if (!reale) ok('demo: la scorta sale nella pagina e niente parte', dopo.stock === prima.stock + prima.qty && !scritture.length, [prima, dopo, scritture]);
  ok('la scheda dice «Rimessa in vendita»', /Merce Rimessa in vendita/.test(await testo('.drawer')), await testo('.drawer'));
  await page.keyboard.press('Escape'); await attesa(600);

  /* Scarta. */
  await apri(b);
  const primaB = await resoDi(b);
  await page.locator('.drawer__foot .btn--primary').click(); await attesa(500);
  if (reale) ok('un pezzo difettoso propone «Scarta»', await page.evaluate(() => document.activeElement?.dataset.dest) === 'scarta', await page.evaluate(() => document.activeElement?.outerHTML));
  await d.locator('[data-dest="scarta"]').click(); await attesa(1800);
  const dopoB = await resoDi(b);
  ok('scartato: ricevuto e niente scorta', dopoB.step === 2 && dopoB.dest === 'scarta' && dopoB.stock === primaB.stock, [primaB, dopoB]);
  ok('la scheda dice «Scartata»', /Merce Scartata/.test(await testo('.drawer')), await testo('.drawer'));
  await page.keyboard.press('Escape'); await attesa(600);
  if (reale) ok('al server va la scelta, una volta per reso', JSON.stringify(scritture) === JSON.stringify(['/api/m/ordini/resi/ret_t23_1/ricevi {"destinazione":"rimetti"}', '/api/m/ordini/resi/ret_t23_2/ricevi {"destinazione":"scarta"}']), scritture);

  /* Reso di una vendita della cassa, dalla pagina Resi. */
  const vendita = await stato(`s => { const aperti = new Set(s.returns.map(r => r.order)); const o = s.orders.filter(o => o.channel === 'shop' && o.fulfil === 'collected' && o.pay === 'paid' && !aperti.has(o.id)).sort((x, y) => y.t - x.t)[0]; return o && { id: o.id, n: o.n, metodo: o.method, pid: o.lines[0].pid }; }`);
  ok('c’è una vendita della cassa da rendere', !!vendita);
  const primaResi = await stato(`s => s.returns.map(r => r.id)`);
  await page.locator('.il-avvia-reso').first().click(); await attesa(500);
  await d.locator('input[name="ordine"]').fill(`#${vendita.n}`);
  await d.locator('[type="submit"]').click(); await attesa(1200);
  ok('la finestra dice che il pezzo è già tornato', /Reso della vendita/.test(await d.innerText()) && /già tornato/.test(await d.innerText()), await d.innerText().catch(() => null));
  await d.locator('select[name="motivo"]').selectOption('difetto');
  ok('difettoso: destinazione su «Scarta»', await d.locator('select[name="dest"]').inputValue() === 'scarta');
  await d.locator('select[name="dest"]').selectOption('rimetti');
  await d.locator('select[name="motivo"]').selectOption('taglia');
  await d.locator('select[name="motivo"]').selectOption('difetto');
  ok('la scelta fatta a mano resta', await d.locator('select[name="dest"]').inputValue() === 'rimetti');
  const scorta = await stato(`s => s.products.find(p => p.id === ${JSON.stringify(vendita.pid)})?.stock`);
  await d.locator('[type="submit"]').click(); await attesa(2600);
  const nuovo = (await stato(`s => s.returns.map(r => r.id)`)).find(id => !primaResi.includes(id));
  const r = nuovo && await resoDi(nuovo);
  ok('il reso nasce ricevuto', r?.step === 2 && r?.dest === 'rimetti', r);
  if (!reale) ok('demo: al banco la scorta sale nella pagina e niente parte', r?.stock === scorta + r?.qty && !scritture.length, [scorta, r, scritture]);
  if (reale) ok('al server va la destinazione', scritture.at(-1) === '/api/m/ordini/resi {"ordine_id":"order_t23_c","righe":[{"id":"riga_c","quantita":1}],"nota":"Difettoso o danneggiato","destinazione":"rimetti"}', scritture.at(-1));
  if (!await page.locator('.drawer [data-il-reso]').count()) { await page.evaluate(id => { location.hash = `#/orders/returns/${id}`; }, nuovo); await attesa(1000); }
  // I due testi devono dire la stessa cosa, e quella giusta per come ha pagato il cliente.
  const attesi = { Cash: [/Contanti dalla cassa/, /Ridai i contanti dalla cassa per la vendita/], 'Card on the till': [/Sulla carta, dal lettore della cassa/, /Rimborsa la carta dal lettore della cassa per la vendita/] };
  const [dove, chiede] = attesi[vendita.metodo] ?? (/card/i.test(vendita.metodo) ? attesi['Card on the till'] : [/come ha pagato il cliente/, /nel modo in cui ha pagato/]);
  if (reale) ok('la vendita finta è in contanti', vendita.metodo === 'Cash', vendita);
  const scheda = await testo('.drawer');
  ok(`scheda del reso al banco (${vendita.metodo}): solo Ricevuto e Rimborsato, e da dove esce il denaro`, !/In viaggio|Approvato/.test(scheda) && dove.test(scheda), scheda);

  /* Rimborso della vendita al banco. */
  await page.locator('.drawer__foot .btn--primary').click(); await attesa(700);
  const leggiConferma = () => page.evaluate(() => [...document.querySelectorAll('[role=dialog], [role=alertdialog], dialog[open], .modal')].filter(x => !x.closest('.drawer') && !x.matches('.drawer')).map(x => x.innerText.replace(/\s+/g, ' ')).join(' | '));
  const conferma = await leggiConferma();
  ok(`la conferma dice lo stesso (${vendita.metodo})`, chiede.test(conferma), conferma);
  await page.locator('.modal button, [role=alertdialog] button, [role=dialog]:not(.drawer) button').filter({ hasText: /^Rimborsa/ }).last().click(); await attesa(1800);
  ok('rimborsato', (await resoDi(nuovo))?.step === 3, await resoDi(nuovo));
  await page.keyboard.press('Escape'); await attesa(600);

  /* Vendita pagata con la carta: l'altro testo. */
  if (reale) {
    await page.evaluate(() => { location.hash = '#/orders/returns/R-10'; }); await attesa(1200);
    ok('pagata con la carta: la scheda dice il lettore', attesi['Card on the till'][0].test(await testo('.drawer')), await testo('.drawer'));
    await page.locator('.drawer__foot .btn--primary').click(); await attesa(700);
    const carta = await leggiConferma();
    ok('pagata con la carta: la conferma dice il lettore', attesi['Card on the till'][1].test(carta), carta);
    await page.keyboard.press('Escape'); await attesa(500); await page.keyboard.press('Escape'); await attesa(500);
  }

  /* Board: la freccia «Segna ricevuto» fa la stessa domanda; Esc lascia la scheda nella sua colonna. */
  // Serve un terzo reso da far arrivare: finto nei «Dati reali», creato da un ordine spedito nella demo.
  if (reale) { finto.ordini[0].resi.push({ id: 'ret_t23_5', numero: 11, fase: 'approvato' }); finto.resi.push(reso('ret_t23_5', 11, 'order_t23_a', 0, 'approvato', { id: 'riga_a', titolo: p1.nome, motivo: 'Taglia sbagliata' }, p1.prezzo)); }
  await vai('#/orders/returns');
  if (!reale) {
    const n = await stato(`s => { const resi = new Set(s.returns.map(r => r.order)); return s.orders.filter(o => o.channel === 'online' && o.fulfil === 'delivered' && !resi.has(o.id)).sort((x, y) => y.t - x.t)[0]?.n; }`);
    await page.locator('.il-avvia-reso').first().click(); await attesa(400);
    await d.locator('input[name="ordine"]').fill(`#${n}`); await d.locator('[type="submit"]').click(); await attesa(700);
    ok('ordine online: nessuna destinazione da scegliere alla richiesta', await d.locator('select[name="dest"]').count() === 0 && await d.locator('select[name="motivo"]').count() === 1);
    await d.locator('select[name="motivo"]').selectOption('taglia'); await d.locator('[type="submit"]').click(); await attesa(1500);
    await page.keyboard.press('Escape'); await attesa(500);
    await vai('#/orders/returns');
  }
  const sullaBoard = await stato(`s => (s.returns.find(r => r.step === 1) ?? s.returns.find(r => r.step === 0))?.id`);
  if (sullaBoard) {
    await page.locator('.seg button, .seg a', { hasText: 'Board' }).first().click(); await attesa(1200);
    const carta = page.locator(`.il-board .dcard[data-id="${sullaBoard}"]`);
    const colonna = () => carta.evaluate(e => e.closest('.lane')?.dataset.col);
    if ((await resoDi(sullaBoard)).step === 0) { await carta.locator('[data-avanti]').click(); await attesa(1200); }
    const da = await colonna(), quante = scritture.length;
    await carta.locator('[data-avanti]').click(); await attesa(700);
    ok('board: la freccia chiede dove va il pezzo', await d.count() === 1 && /dove va il pezzo\?/.test(await d.innerText()), await d.innerText().catch(() => null));
    const avvisiPrima = await page.locator('.toast').count();
    await page.keyboard.press('Escape'); await attesa(900);
    ok('board, Esc: stessa colonna, nessuna scrittura', await d.count() === 0 && await colonna() === da && (await resoDi(sullaBoard)).step === 1 && scritture.length === quante, [da, await colonna(), scritture.slice(quante)]);
    ok('board, Esc: nessun avviso di riuscita', await page.locator('.toast').count() <= avvisiPrima, await page.locator('.toast').allInnerTexts());
    await carta.locator('[data-avanti]').click(); await attesa(700);
    await d.locator('[data-dest="scarta"]').click(); await attesa(2000);
    ok('board: scartato e in Ricevuti', (await resoDi(sullaBoard)).dest === 'scarta' && await colonna() !== da, [da, await colonna().catch(() => null), await resoDi(sullaBoard)]);
  } else ok('board: serve un reso da portare avanti', false);

  /* La vendita con un reso non si annulla più. */
  await page.evaluate(id => { location.hash = `#/orders/all/${id}`; }, vendita.id); await attesa(1800);
  const piede = await page.locator('.drawer .btn').allInnerTexts();
  ok('vendita con un reso: niente «Annulla»', piede.length > 0 && !piede.some(x => /Annulla (ordine|vendita)/.test(x)), piede);
  await page.keyboard.press('Escape'); await attesa(500);
  await vai('#/orders/returns');
  const riletto = await resoDi(b);
  ok('dopo la ricarica la destinazione resta', riletto?.dest === 'scarta', riletto);
  ok('nessuna «etichetta inviata» nella pagina', !/Etichetta inviata|per email/.test(await page.locator('main').innerText()));
  return { modo: reale ? 'reale' : 'demo', controlli, falliti: controlli.filter(x => x.startsWith('NO')).length, scritture, inattese, errori };
}
