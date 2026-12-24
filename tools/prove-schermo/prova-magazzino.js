// Piani, ticket 03 (23/12/2026): Movimenti, Riserve e Conteggio in Prodotti › Inventario. In «Dati reali» movimenti, riserve e
// foglio arrivano da un piccolo server finto in memoria (prodotti veri letti dal pannello) e ogni scrittura si ferma prima del
// ponte: nulla arriva al database. In demo il conteggio cambia solo le scorte del browser e nessuna richiesta deve partire.
// La memoria del browser torna com'era. Uso: node tools/prove-schermo/esegui.mjs demo|reale tools/prove-schermo/prova-magazzino.js
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', FOTO = 'outputs/piani-t03/nostro';
  const errori = [], inattese = [], scritture = [], letture = [], controlli = [];
  const ok = (cosa, vero, dettaglio) => controlli.push(`${vero ? 'ok' : 'NO'} ${cosa}${vero || dettaglio === undefined ? '' : ` → ${JSON.stringify(dettaglio)}`}`);
  page.on('pageerror', e => errori.push('pageerror: ' + e.message));
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) errori.push(`${m.type()}: ${m.text()}`); });
  const attesa = ms => page.waitForTimeout(ms);
  const reale = await page.evaluate(() => window.IshtarModuli.modalita === 'reale');
  const stato = f => page.evaluate(`(async () => { const s = (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt; return (${f})(s); })()`);
  const prodotti = await stato(`s => s.products.filter(p => p.status !== 'archived' && p.sku).slice(0, 6).map(p => ({ id: p.id, nome: p.name, sku: p.sku, stock: p.stock }))`);
  const [a, b, c, d] = prodotti;

  /* ── Server finto ── */
  const iso = ore => new Date(Date.now() - ore * 36e5).toISOString();
  const di = p => ({ articolo_id: `iitem_${p.sku}`, deposito_id: 'sloc_prova', deposito: 'Magazzino di prova', sku: p.sku, prodotto: p.nome, variante: 'Unica', azienda: 'Prova' });
  const riga = (p, giacenza, riservate = 0) => ({ ...di(p), id: `iitem_${p.sku}@sloc_prova`, prodotto_id: p.id, giacenza, riservate, disponibili: giacenza - riservate });
  const movimento = (p, id, ore, x) => ({ ...di(p), id, quando: iso(ore), chi: 'magazzino@prova.test', tipo: 'correzione', motivo: 'rettifica', nota: null, prima: 0, dopo: 0, differenza: 0, ...x });
  const riserva = (p, id, x) => ({ ...di(p), id, quantita: 1, origine: 'manuale', ordine: null, descrizione: 'Manual reservation', creata_il: iso(30), creata_da: 'magazzino@prova.test', scade_il: null, scaduta: false, rilascio: null, ...x });
  const finto = {
    righe: [riga(a, 10, 2), riga(b, 3), riga(c, 0), riga(d, 5)],
    movimenti: [
      movimento(a, 'm1', 1, { motivo: 'altro', nota: 'Order #4138 packed', prima: 12, dopo: 10, differenza: -2 }),
      movimento(a, 'cnt-20261220-a1b2c3-11-12-x', 70, { tipo: 'conteggio', nota: 'Scaffale in alto', prima: 11, dopo: 12, differenza: 1 }),
      movimento(b, 'm3', 80, { motivo: 'rifornimento', nota: 'In arrivo +24 (ora 24)', in_arrivo_prima: 0, in_arrivo_dopo: 24, prima: 3, dopo: 3 }),
      movimento(b, 'm4', 90, { chi: 'Automatic', nota: 'Opening stock', motivo: 'rifornimento', dopo: 3, differenza: 3 }),
      ...Array.from({ length: 60 }, (_, i) => movimento(c, `v${i}`, 100 + i, { prima: i + 1, dopo: i, differenza: -1, motivo: 'danneggiato' })),
    ],
    riserve: [
      riserva(a, 'res_ordine', { origine: 'ordine', ordine: 4138, descrizione: null, creata_da: null }),
      riserva(b, 'res_scaduta', { descrizione: 'Per la signora Prova', scade_il: iso(5), scaduta: true, quantita: 2 }),
      riserva(d, 'res_mano', { scade_il: iso(-72) }),
    ],
    liberate: [], rifiuta: true,
  };
  const json = (route, dati, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(dati) });
  const pagina = (voci, u, extra = {}) => { const n = Number(u.get('limit') ?? 25), da = Number(u.get('offset') ?? 0); return { voci: voci.slice(da, da + n), resto: { conteggio: voci.length, limite: n, posizione: da, ...extra } }; };
  const cerca = (voci, u) => { const q = (u.get('q') ?? '').toLowerCase(); return voci.filter(v => !q || [v.sku, v.prodotto].some(x => x.toLowerCase().includes(q))); };
  await page.context().route('**/api/**', async route => {
    const r = route.request(), metodo = r.method(), url = new URL(r.url()), via = url.pathname, u = url.searchParams;
    if (reale && metodo === 'GET' && via.startsWith('/api/m/magazzino')) {
      letture.push(via.slice(16) + url.search);
      if (via === '/api/m/magazzino') return json(route, { righe: finto.righe, conteggio: finto.righe.length });
      if (via === '/api/m/magazzino/movimenti') { const p = pagina(cerca(finto.movimenti, u).filter(m => !u.get('tipo') || m.tipo === u.get('tipo')), u); return json(route, { movimenti: p.voci, ...p.resto }); }
      if (via === '/api/m/magazzino/riserve') { const v = cerca(u.get('stato') === 'rilasciate' ? finto.liberate : finto.riserve, u), p = pagina(v, u, { unita: v.reduce((s, x) => s + x.quantita, 0), scadute: v.filter(x => x.scaduta).length }); return json(route, { riserve: p.voci, ...p.resto }); }
    }
    if (metodo === 'GET') { if (via.startsWith('/api/m/magazzino')) inattese.push(`GET ${via} in demo`); return route.continue(); }
    if (via === '/api/backup/stato-browser' || via === '/api/m/avvisi/letti') return json(route, {});
    const corpo = (() => { try { return r.postDataJSON(); } catch { return null; } })();
    if (!reale || !via.startsWith('/api/m/magazzino')) { inattese.push(`${metodo} ${via}`); return json(route, { message: 'bloccata dalla prova' }, 503); }
    scritture.push({ via: `${metodo} ${via.slice(16)}`, corpo });
    const libera = (r, motivo) => { finto.riserve = finto.riserve.filter(x => x !== r); finto.liberate.unshift({ ...r, scaduta: false, rilascio: { quando: iso(0), chi: motivo === 'scaduta' ? 'Automatic' : 'magazzino@prova.test', motivo } }); };
    if (via.endsWith('/riserve/scadute')) { const s = finto.riserve.filter(x => x.scaduta); s.forEach(x => libera(x, 'scaduta')); return json(route, { rilasciate: s.length, unita: 2, rimaste: 0 }); }
    if (metodo === 'DELETE') { libera(finto.riserve.find(x => via.endsWith(x.id)), 'a_mano'); return json(route, { eliminata: true }); }
    if (via.endsWith('/riserve')) { const x = finto.righe.find(y => y.articolo_id === corpo.articolo_id); finto.riserve.unshift({ ...riserva({ sku: x.sku, nome: x.prodotto }, 'res_nuova', { quantita: corpo.quantita, descrizione: corpo.descrizione, scade_il: corpo.scade_il ?? null, creata_il: iso(0) }) }); return json(route, { id: 'res_nuova' }, 201); }
    if (via.endsWith('/conteggio')) {
      if (finto.rifiuta) { // fra il confronto e l'approvazione si vende un pezzo del primo articolo
        finto.rifiuta = false; finto.righe[0] = riga(a, 7, 2);
        return json(route, { message: `Count not recorded: stock changed for 1 item since you started counting (${a.sku} now 7). Check it and record the count again.`, code: 'conflitto', conflitti: [{ articolo_id: `iitem_${a.sku}`, deposito_id: 'sloc_prova', sku: a.sku, attuale: 7, prima: 10 }] }, 412);
      }
      const righe = corpo.righe.map(x => ({ articolo_id: x.articolo_id, deposito_id: x.deposito_id, prima: x.prima, contata: x.contata })), diverse = righe.filter(x => x.prima !== x.contata);
      return json(route, { id: corpo.id, chi: 'magazzino@prova.test', quando: iso(0), contati: righe.length, cambiati: diverse.length, differenza: diverse.reduce((s, x) => s + x.contata - x.prima, 0), righe });
    }
    return json(route, { message: 'non prevista' }, 404);
  });

  /* ── Gesti ── */
  const memoria = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  const apri = async () => { await page.goto('about:blank'); await page.goto(BASE + '#/products/inventory', { waitUntil: 'domcontentloaded' }); await page.waitForFunction(r => window.IshtarModuli && (!r || window.IshtarModuli.reali.size >= 20), reale, { timeout: 60000 }); await page.waitForSelector('.il-prod__tabella tbody tr', { timeout: 20000 }); await attesa(900); };
  const vista = async n => { await page.locator('.il-mag__viste .seg button').nth(n).click(); await attesa(900); };
  const viste = async () => (await page.locator('.il-mag__viste .seg button').allInnerTexts()).map(x => x.trim());
  const righe = async () => (await page.locator('.il-mag__tabella tbody tr').allInnerTexts()).map(x => x.replace(/\s+/g, ' ').trim());
  const testo = async sel => (await page.locator(sel).first().innerText()).replace(/\s+/g, ' ').trim();
  const avviso = async () => (await page.locator('.toast').allInnerTexts()).map(x => x.replace(/\s+/g, ' ').trim()).at(-1) ?? null;
  const bottone = nome => page.locator('.il-mag .btn', { hasText: nome });
  const campo = p => page.locator(`[data-riga="${reale ? `iitem_${p.sku}@sloc_prova` : `${p.id}@demo`}"]`);
  const largo = () => page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth);
  const foto = nome => page.screenshot({ path: `${FOTO}/${reale ? 'reale' : 'demo'}/${nome}.png` });
  const chiaviConteggio = () => page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('ishtar:conteggio')).sort());

  const prima = await memoria();
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => { localStorage.setItem('ishtar:lingua', 'it'); });
    await apri();
    ok('quattro viste, si parte dalle scorte', JSON.stringify(await viste()) === '["Scorte","Movimenti","Riserve","Conteggio"]' && await page.locator('.ostat').count() === 4, await viste());

    if (!reale) {
      ok('demo: nelle righe niente scorciatoia allo storico', await page.locator('.il-mag__azioni').count() === 0);
      await vista(1); ok('demo: lo storico spiega perché è vuoto', /dati reali/i.test(await testo('.empty')), await testo('.empty')); await foto('movimenti-1440');
      await vista(2); ok('demo: anche le riserve', /dati reali/i.test(await testo('.empty')) && await bottone('Metti da parte').count() === 0, await testo('.empty'));
      await vista(3); ok('demo: il foglio non mostra la quantità del sistema', await page.locator('.il-mag__foglio thead th').count() === 2);
      await campo(a).fill(String(a.stock + 3)); await campo(b).fill(String(b.stock)); await attesa(300);
      ok('demo: il selettore dice quanti ne ho contati', (await viste())[3] === 'Conteggio · 2', await viste());
      await bottone('Confronta').click(); await attesa(900);
      ok('demo: confronto', /2 articoli contati · 1 da correggere · \+3 pezzi/.test(await testo('.il-mag .chead p')), await testo('.il-mag .chead p')); await foto('confronto-1440');
      await bottone('Approva').click(); await attesa(1200);
      const dopo = await stato(`s => s.products.filter(p => ['${a.id}', '${b.id}', '${c.id}'].includes(p.id)).map(p => [p.id, p.stock])`);
      ok('demo: cambia solo ciò che ho contato', JSON.stringify(Object.fromEntries(dopo)) === JSON.stringify({ [a.id]: a.stock + 3, [b.id]: b.stock, [c.id]: c.stock }), dopo);
      ok('demo: resta il verbale con due righe', (await righe()).length === 2 && await bottone('Scarica il verbale').count() === 1, await righe());
      await vista(0); ok('demo: le scorte tornano visibili', await page.locator('.il-prod__tabella tbody tr').count() > 3);
    } else {
      /* Movimenti */
      const rigaA = page.locator('.il-prod__tabella tbody tr', { has: page.locator(`a[href$="${a.id}"]`) });
      await rigaA.locator('.il-mag__azioni .ibtn').click(); await attesa(1200);
      let r = await righe();
      ok('scorciatoia: solo i movimenti di quell’articolo', r.length === 2 && r.every(x => x.includes(a.sku)) && letture.some(x => x.startsWith('/movimenti') && x.includes(`q=${a.sku}`)), [r, letture]);
      ok('vendita: prima, dopo, motivo e autore', /12 → 10/.test(r[0]) && !/Altro/.test(r[0]) && /−2/.test(r[0]) && /Ordine n\. 4138 preparato/.test(r[0]) && /magazzino@prova\.test/.test(r[0]), r[0]);
      ok('conteggio: codice e nota com’è stata scritta', /cnt-20261220-a1b2c3/.test(r[1]) && /Scaffale in alto/.test(r[1]) && /\+1/.test(r[1]), r[1]);
      await page.locator('.il-mag__barra input').fill(''); await attesa(1100); r = await righe();
      ok('senza ricerca: cinquanta e il resto a richiesta', r.length === 50 && /50 di 64/.test(await testo('.il-mag__altri')), [r.length]);
      ok('merce in arrivo: 0 → 24, senza ripeterlo nella nota', /0 → 24 in arrivo/.test(r[2]) && !/ora 24/.test(r[2]), r[2]);
      ok('scorta iniziale, firmata «Automatico»', /Scorta iniziale/.test(r[3]) && /Automatico/.test(r[3]), r[3]);
      await foto('movimenti-1440');
      await bottone('Mostra altri').click(); await attesa(900);
      ok('mostra altri: tutti e 64, uno per volta', (await righe()).length === 64 && await page.locator('.il-mag__altri').count() === 0, (await righe()).length);
      await page.locator('.il-mag__barra .seg button', { hasText: 'Conteggi' }).click(); await attesa(900);
      ok('filtro conteggi', (await righe()).length === 1, await righe());
      await page.locator('.il-mag__barra input').fill('zzz'); await attesa(1000);
      ok('ricerca senza risultati spiegata', /Nessun movimento/.test(await testo('.empty')), await testo('.empty'));

      /* Riserve */
      await vista(2); r = await righe();
      ok('riserve: scaduta segnata, ordine senza pulsante', r.length === 3 && /Scaduta/.test(r[1]) && /Per la signora Prova/.test(r[1]) && /Ordine n\. 4138/.test(r[0]) && !/Libera/.test(r[0]) && /Messa da parte a mano/.test(r[2]), r);
      ok('aprire la pagina non libera niente', scritture.length === 0, scritture);
      await foto('riserve-1440');
      await bottone('Libera la scaduta').click(); await attesa(1200);
      ok('libera la scaduta', scritture.at(-1)?.via === 'POST /riserve/scadute' && (await righe()).length === 2 && await bottone('Libera la scaduta').count() === 0 && /1 riserva scaduta liberata/.test(await avviso()), [scritture, await avviso()]);
      const finestra = page.locator('dialog[open]');
      await page.locator('.il-mag__riserve .btn', { hasText: 'Libera' }).click(); await attesa(500);
      ok('liberare a mano chiede conferma', /torna in vendita/.test(await finestra.innerText()), await finestra.innerText());
      await page.keyboard.press('Escape'); await attesa(500); ok('Esc non libera', scritture.length === 1 && (await righe()).length === 2);
      await page.locator('.il-mag__riserve .btn', { hasText: 'Libera' }).click(); await attesa(400); await finestra.locator('[type=submit]').click(); await attesa(1200);
      ok('liberata a mano', scritture.at(-1).via === 'DELETE /riserve/res_mano' && (await righe()).length === 1, [scritture.at(-1), await righe()]);
      await bottone('Metti da parte').click(); await attesa(900);
      const scelte = await finestra.locator('option').allInnerTexts();
      ok('metti da parte: solo ciò che è disponibile', scelte.length === 4 && !scelte.some(x => x.includes(c.sku)), scelte);
      const manda = () => finestra.locator('[type=submit]').click(), motivo = () => finestra.locator('.il-form-error').innerText();
      await manda(); const m1 = await motivo();
      await finestra.locator('select').selectOption({ index: scelte.findIndex(x => x.includes(b.sku)) }); await finestra.locator('[name=quantita]').fill('9'); await manda(); const m2 = await motivo();
      await finestra.locator('[name=quantita]').fill('2'); await finestra.locator('[name=giorno]').fill('2020-01-01'); await manda(); const m3 = await motivo();
      ok('senza articolo, troppi pezzi, data passata: rifiutati qui', /Scegli/.test(m1) && /3 disponibili/.test(m2) && /passata/.test(m3) && scritture.length === 2, [m1, m2, m3]);
      await foto('metti-da-parte-1440');
      const giorno = await page.evaluate(() => { const x = new Date(Date.now() + 3 * 864e5); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; });
      await finestra.locator('[name=giorno]').fill(giorno); await finestra.locator('[name=nota]').fill('Ritira sabato'); await manda(); await attesa(1300);
      const nuova = scritture.at(-1).corpo, fine = await page.evaluate(g => new Date(`${g}T23:59:59`).toISOString(), giorno);
      ok('riserva mandata con la fine del giorno scelto', nuova.quantita === 2 && nuova.scade_il === fine && nuova.descrizione === 'Ritira sabato' && nuova.articolo_id === `iitem_${b.sku}`, nuova);
      ok('e compare in elenco', (await righe()).some(x => /Ritira sabato/.test(x)) && /messi da parte/.test(await avviso()), [await righe(), await avviso()]);
      await page.locator('.il-mag__barra .seg button', { hasText: 'Liberate' }).click(); await attesa(900); r = await righe();
      ok('liberate: chi e perché', r.length === 2 && /Tolta a mano/.test(r[0]) && /Automatico/.test(r[1]) && /Scaduta/.test(r[1]), r);

      /* Conteggio */
      await vista(3);
      ok('foglio: quattro righe e nessuna quantità del sistema', await page.locator('.il-mag__foglio tbody tr').count() === 4 && await page.locator('.il-mag__foglio thead th').count() === 2);
      ok('senza numeri non si confronta', await bottone('Confronta').isDisabled());
      await campo(d).fill('4,5'); await attesa(300);
      ok('un numero sbagliato ferma il confronto', await bottone('Confronta').isDisabled() && await campo(d).getAttribute('aria-invalid') === 'true' && /non è valido/.test(await testo('.il-mag__aiuto.bad')));
      await campo(d).fill(''); await attesa(200);
      const ricerca = page.locator('.il-mag__barra input');
      await ricerca.fill(a.sku); await ricerca.press('Enter'); await attesa(300);
      ok('lettore di codici: lo SKU porta al numero', await campo(a).evaluate(e => e === document.activeElement));
      await page.keyboard.type('8'); await page.keyboard.press('Enter'); await attesa(200);
      ok('e Invio riporta alla ricerca', await ricerca.evaluate(e => e === document.activeElement && e.selectionEnd > 0));
      await ricerca.fill(c.sku); await ricerca.press('Enter'); await attesa(300); await page.keyboard.type('0'); await attesa(200); await ricerca.fill(''); await attesa(300);
      await foto('foglio-1440');
      await apri(); ok('la bozza resta dopo un ricaricamento', (await viste())[3] === 'Conteggio · 2', await viste());
      await vista(3); ok('con i numeri scritti', await campo(a).inputValue() === '8' && await campo(c).inputValue() === '0');
      await bottone('Confronta').click(); await attesa(900); r = await righe();
      ok('confronto: 10 nel sistema, 8 contati, prima le differenze', r.length === 2 && /10/.test(r[0]) && /−2/.test(r[0]) && /0 0 0$/.test(r[1].replace(/[^\d−+ ]/g, '').trim()), r);
      await page.locator('.il-mag__nota input').fill('Conteggio di prova'); await foto('confronto-1440');
      await bottone('Approva').click(); await attesa(1200);
      const primo = scritture.at(-1).corpo;
      ok('si mandano solo gli articoli contati', primo.righe.length === 2 && primo.righe.every(x => Number.isInteger(x.prima)) && primo.righe.some(x => x.contata === 0) && /^cnt-\d{8}-[0-9a-f]{6}$/.test(primo.id) && primo.nota === 'Conteggio di prova', primo);
      ok('rifiuto letto in italiano, riga da ricontare', /non registrato: le scorte di un articolo/.test(await avviso()) && /non entra in questo conteggio/.test(await testo('.il-mag__aiuto.warn')) && (await righe()).length === 1, [await avviso(), await righe()]);
      await bottone('Torna a contare').click(); await attesa(500);
      await page.locator('.il-mag__barra .seg button', { hasText: 'Da ricontare 1' }).click(); await attesa(500);
      ok('filtro da ricontare, numero tolto', (await righe()).length === 1 && await campo(a).inputValue() === '' && /riconta/.test((await righe())[0]), await righe());
      await campo(a).fill('6'); await attesa(300); await bottone('Confronta').click(); await attesa(900); await bottone('Approva').click(); await attesa(1500);
      const secondo = scritture.at(-1).corpo, rigaAmandata = secondo.righe.find(x => x.articolo_id === `iitem_${a.sku}`);
      ok('secondo invio: stesso conteggio, quantità nuova', secondo.id === primo.id && rigaAmandata.prima === 7 && rigaAmandata.contata === 6, secondo);
      ok('verbale a schermo', /Verbale/.test(await testo('.il-mag .chead h2')) && (await testo('.il-mag .chead p')).includes(primo.id) && (await righe()).length === 2, await testo('.il-mag .chead'));
      await foto('verbale-1440');
      const [scaricato] = await Promise.all([page.waitForEvent('download'), bottone('Scarica il verbale').click()]);
      const pezzi = []; for await (const x of await scaricato.createReadStream()) pezzi.push(x);
      const csv = Buffer.concat(pezzi).toString('utf8'), linee = csv.trim().split('\r\n');
      ok('verbale in CSV: ogni riga con chi, quantità, nota e codice', scaricato.suggestedFilename() === `conteggio-${primo.id.slice(4)}.csv` && csv.startsWith('﻿') && linee.length === 3 && linee.slice(1).every(x => x.startsWith(primo.id) && x.includes('magazzino@prova.test') && x.endsWith('Conteggio di prova')) && linee.some(x => x.includes(';7;6;-1;')) && linee.some(x => x.includes(';0;0;0;')), linee);
      ok('finita la bozza, resta l’ultimo verbale', JSON.stringify(await chiaviConteggio()) === '["ishtar:conteggio-verbale:reale"]' && (await viste())[3] === 'Conteggio', await chiaviConteggio());
      await bottone('Nuovo conteggio').click(); await attesa(900);
      ok('si può riaprire l’ultimo verbale', await bottone('Ultimo verbale').count() === 1);
      await campo(d).fill('1'); await attesa(300); await bottone('Scarta il conteggio').click(); await attesa(500);
      const vuoto = await campo(d).inputValue(); await page.locator('.toast button', { hasText: 'Annulla' }).last().click(); await attesa(500);
      ok('scartare si può annullare', vuoto === '' && await campo(d).inputValue() === '1');
      ok('cinque scritture in tutto', scritture.length === 5, scritture.map(x => x.via));
    }

    /* Tutte le viste in due lingue, dal telefono al monitor: niente esce dal bordo, niente resta nell'altra lingua. */
    const italiano = /\b(della|degli|scorte|pezzi|riserva|conteggio|magazzino|articol[oi]|nessun[oa]?|ancora|cerca)\b/i;
    let lingua = 'it';
    for (const [l, w, h] of [['it', 390, 844], ['it', 820, 1180], ['it', 1280, 800], ['en', 1100, 800], ['en', 390, 844]]) {
      await page.setViewportSize({ width: w, height: h });
      if (l === lingua) await attesa(400); else { lingua = l; await page.evaluate(x => localStorage.setItem('ishtar:lingua', x), l); await apri(); }
      for (const n of [0, 1, 2, 3]) {
        await vista(n);
        const fuori = await largo(), tagliati = await page.evaluate(() => { const s = document.querySelector('.il-mag__viste .seg'), t = document.querySelector('.view .table-wrap, .il-mag .table-wrap'); return [s.scrollWidth - s.clientWidth, t ? t.scrollWidth - t.clientWidth : 0]; });
        ok(`${l} ${w}, vista ${n + 1}: niente fuori dal bordo`, fuori <= 0 && tagliati.every(x => x <= 1), [fuori, tagliati]);
        if (l === 'en') { const s = await page.evaluate(() => [...document.querySelectorAll('.il-mag__viste, .il-mag')].map(e => { const x = e.cloneNode(true); x.querySelectorAll('[translate="no"]').forEach(y => y.remove()); return x.textContent; }).join(' ')); ok(`en ${w}, vista ${n + 1}: niente italiano`, !italiano.test(s), s.match(italiano)); }
        await foto(`${l}-${['scorte', 'movimenti', 'riserve', 'conteggio'][n]}-${w}`);
      }
    }
  } catch (e) { ok('la prova arriva in fondo', false, String(e).slice(0, 400)); await foto('errore').catch(() => {}); } finally {
    await page.goto(BASE + 'moduli/moduli.css'); // pagina senza il pannello: niente riscrive la memoria mentre la rimetto
    await page.evaluate(v => { localStorage.clear(); for (const [k, x] of JSON.parse(v)) localStorage.setItem(k, x); }, prima);
    ok('la memoria del browser torna com’era', (await memoria()) === prima);
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  return { modo: reale ? 'reale' : 'demo', controlli, falliti: controlli.filter(x => x.startsWith('NO')).length, scritture: scritture.map(x => x.via), inattese, errori: [...new Set(errori)] };
}
