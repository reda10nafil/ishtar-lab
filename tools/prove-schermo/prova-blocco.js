// Piani, ticket 06 (25/12/2026, CAT-05): modifiche in blocco nel Catalogo con un catalogo inventato che tiene lo stato nel
// browser (al server e al database non arriva niente). Filtro «Prezzi da confermare», spunte della vista a elenco e
// segno sulle tessere, barra con i prodotti non mostrati; stato (il dimostrativo non confermato resta com'è, con il motivo),
// prezzo −10% ai centesimi con la conferma che decade, conflitto su una riga (412) con il resoconto, campo personalizzato
// valido per tutti i prodotti scelti, conferma in blocco dei prezzi dimostrativi (il costo solo dove serve), storico in
// «Importa ed esporta» con l'annullamento, «Interrompi dopo il prodotto corrente», nessuna finestra in «Dati demo», barra e finestra
// in inglese, larghezze da 1100 a 390.
// Lancio: node tools/prove-schermo/esegui.mjs reale tools/prove-schermo/prova-blocco.js
// La parte del server (lotto in blocco, 412, conferme registrate e ritirate) è provata da backend/infra/prova-resi.mjs blocco.
async (page) => {
  const { pathToFileURL } = await import('node:url'), { resolve } = await import('node:path');
  const { catalogoFinto } = await import(pathToFileURL(resolve('tools/prove-schermo/catalogo-finto.mjs')).href);
  const superati = [], falliti = [], errori = [], inattese = [], inviati = [];
  const prova = (nome, vero, letto) => { if (vero) superati.push(nome); else falliti.push([nome, letto ?? null]); };
  const voce = vero => ({ vero, da: vero ? 'blocco@prova.test' : null, quando: vero ? '2026-12-24T09:00:00.000Z' : null });
  const c = catalogoFinto(), P = c.products;
  // Da confermare: i primi sei (prezzo e costo) e l'ottavo (solo prezzo: chi non vede i margini non riceve il costo).
  for (const [i, p] of P.entries()) p.verifica = i < 6 ? { prezzo: voce(false), costo: voce(false) } : { prezzo: voce(true), costo: voce(true) };
  P[7].verifica = { prezzo: voce(false) };
  const daConfermare = () => P.filter(p => p.verifica.prezzo.vero === false || p.verifica.costo?.vero === false);

  // Server finto: catalogo, lotti in blocco con le loro righe, annullamento.
  const lotti = [], righe = new Map();
  let conflittoSu = null, frena = null;
  const json = (r, corpo, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(corpo) });
  const registra = (rif, riga) => { if (!rif) return; const l = righe.get(rif.id); if (!l.some(x => x.riga === rif.riga)) l.push({ riga: rif.riga, ...riga }); };
  const conteggi = id => { const k = {}; for (const r of righe.get(id)) { k[r.esito] = (k[r.esito] ?? 0) + 1; if (r.annullamento) k.annullate = (k.annullate ?? 0) + 1; } return k; };
  page.on('pageerror', e => errori.push(String(e).slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error' && !/status of 412/.test(m.text())) errori.push(m.text().slice(0, 200)); });
  await page.context().route('**/api/**', async r => {
    const q = r.request(), u = new URL(q.url()), via = u.pathname;
    if (via === '/api/catalogo' && q.method() === 'GET') return json(r, c);
    if (via === '/api/m/ishtar/lotti' && q.method() === 'GET') return json(r, { lotti: u.searchParams.get('tipo') === 'blocco' ? [...lotti].reverse().map(l => ({ ...l, conteggi: conteggi(l.id) })) : [] });
    if (via === '/api/m/ishtar/profili' && q.method() === 'GET') return json(r, { profili: [] });
    if (via.startsWith('/api/m/ishtar/lotti/') && q.method() === 'GET') { const id = via.split('/').pop(); return json(r, { lotto: lotti.find(l => l.id === id), righe: righe.get(id) }); }
    if (q.method() === 'GET') return r.continue();
    const corpo = q.postDataJSON(); inviati.push({ via, corpo });
    if (via === '/api/m/ishtar/lotti' && corpo.tipo === 'blocco') {
      const lotto = { id: `lcsv_prova_${lotti.length + 1}`, origine: 'blocco', nome_file: 'Modifica in blocco', peso: 0, impronta: corpo.operazione, codifica: '', separatore: '', mappatura: { azione: corpo.azione }, righe_totali: corpo.righe_totali, stato: 'aperto', created_at: new Date().toISOString() };
      lotti.push(lotto); righe.set(lotto.id, []);
      return json(r, { lotto, ripreso: false, fatte: [] }, 201);
    }
    if (via.startsWith('/api/m/ishtar/lotti/')) {
      const id = via.split('/').pop(), l = lotti.find(x => x.id === id);
      if (corpo.righe) { for (const x of corpo.righe) registra({ id, riga: x.riga }, { sku: x.sku, esito: x.esito, motivo: x.motivo ?? null }); return json(r, { ok: true }); }
      if (corpo.concludi) { l.stato = 'concluso'; return json(r, { ok: true }); }
      if (corpo.annulla) {
        // Il primo prodotto è stato pubblicato dopo la conferma: la sua conferma resta (lasciata), le altre si ritirano.
        const fatte = righe.get(id).filter(x => x.esito === 'aggiornato' && !x.annullamento).map(x => {
          x.annullamento = x.prodotto_id === P[0].id ? { esito: 'lasciata', motivo: 'pubblicato' } : { esito: 'ripristinata', ripristinati: ['conferma'], lasciati: [] };
          if (x.annullamento.esito === 'ripristinata') P.find(p => p.id === x.prodotto_id).verifica = x.valori.conferma.prima;
          return { riga: x.riga, sku: x.sku, annullamento: x.annullamento };
        });
        l.stato = 'annullato';
        return json(r, { fatte, restano: 0 });
      }
    }
    if (via === '/api/catalogo' && corpo.conferma) {
      const p = P.find(x => x.id === corpo.conferma.id), prima = structuredClone(p.verifica);
      p.verifica = { prezzo: voce(true), ...(corpo.conferma.costo !== undefined || p.verifica.costo ? { costo: voce(true) } : {}) };
      registra(corpo.lotto, { sku: p.sku, esito: 'aggiornato', prodotto_id: p.id, valori: { conferma: { prima, dopo: p.verifica, stato: p.status } } });
      return json(r, { ok: true, id: p.id, product: p });
    }
    if (via === '/api/catalogo' && corpo.modifica) {
      if (frena) await frena; // la prova di «Interrompi» tiene ferma la risposta
      const p = P.find(x => x.id === corpo.modifica.id), [[campo, { prima, dopo }]] = Object.entries(corpo.modifica.campi);
      const leggi = () => (campo.startsWith('custom.') ? p.custom[campo.slice(7)] : p[campo]);
      if (p.id === conflittoSu || !prima.some(v => JSON.stringify(v ?? '') === JSON.stringify(leggi() ?? ''))) {
        registra(corpo.lotto, { sku: p.sku, esito: 'conflitto', prodotto_id: p.id, motivo: 'Il prezzo è stato cambiato altrove' });
        return json(r, { message: 'Modifica non salvata: il prezzo è stato cambiato altrove. Ricaricare il prodotto.', conflitti: [{ campo, attuale: leggi(), tuo: dopo }] }, 412);
      }
      if (campo.startsWith('custom.')) p.custom[campo.slice(7)] = dopo; else p[campo] = dopo;
      // Come il server: con un prezzo nuovo la conferma di un dimostrativo non vale più.
      if (campo === 'price' && p.demo) p.verifica = { ...p.verifica, prezzo: voce(false) };
      registra(corpo.lotto, { sku: p.sku, esito: 'aggiornato', prodotto_id: p.id, valori: { [campo]: { prima: prima[0], dopo } } });
      return json(r, { product: p });
    }
    inattese.push(`${q.method()} ${via}`); return json(r, { message: 'fermata dalla prova' }, 503);
  });

  const attesa = ms => page.waitForTimeout(ms), d = page.locator('dialog.il-dialog'), barra = page.locator('.il-blocco');
  const chiusa = () => d.waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
  const stato = async nome => { await page.locator('.toolbar__end').getByRole('button', { name: nome, exact: true }).click(); await attesa(500); };
  const vista = async nome => { await page.locator('.toolbar__end').getByRole('button', { name: nome }).first().click(); await attesa(600); };
  const spunta = async p => { await page.getByRole('checkbox', { name: `Seleziona ${p.name}`, exact: true }).click(); await attesa(150); };
  const anteprima = () => d.locator('[data-anteprima] tbody tr').allInnerTexts();
  const inviatiDa = n => inviati.slice(n);
  await page.goto('about:blank'); await page.goto('http://127.0.0.1:4273/ishtar-lab/#/products/catalogue');
  await page.waitForFunction(() => document.querySelectorAll('.ptile').length > 5, null, { timeout: 15000 }); await attesa(800);

  /* Filtro e selezione. */
  await stato('Prezzi da confermare');
  prova('filtro «Prezzi da confermare»: solo i prodotti da confermare', await page.locator('.ptile').count() === daConfermare().length, await page.locator('.ptile').count());
  await vista(/^Elenco$/);
  await page.getByRole('checkbox', { name: 'Seleziona tutti i prodotti mostrati' }).click(); await attesa(300);
  prova('spunta in testa: tutti i mostrati', await page.locator('table.table tbody tr.is-sel').count() === 7 && /7 selezionati/.test(await barra.innerText()) && /Conferma prezzi \(7\)/.test(await barra.innerText()), await barra.innerText().catch(() => null));
  prova('niente navigazione cliccando la casella', (await page.evaluate(() => location.hash)) === '#/products/catalogue', await page.evaluate(() => location.hash));
  await stato('Bozze');
  prova('scelti fuori dai filtri: la barra lo dice', /\d+ non mostrat/.test(await barra.innerText()), await barra.innerText());
  await page.getByRole('button', { name: 'Annulla selezione' }).click(); await attesa(300);
  prova('«Annulla selezione»: barra via', await barra.count() === 0, await barra.count());

  /* Stato: un dimostrativo non confermato non si pubblica; anteprima completa prima di scrivere. */
  await stato('Attivi e bozze');
  const [p0, p2, p8] = [P[0], P[2], P[8]];
  for (const p of [p0, p2, p8]) await spunta(p);
  await vista(/^Riquadri$/);
  prova('tessere scelte segnate', await page.locator('.ptile.is-sel').count() === 3, await page.locator('.ptile.is-sel').count());
  await vista(/^Elenco$/);
  let n = inviati.length;
  await barra.getByRole('button', { name: 'Modifica in blocco' }).click(); await d.waitFor(); await attesa(300);
  await d.locator('[data-azione]').selectOption('stato'); await d.locator('[data-valore]').selectOption('active'); await attesa(200);
  const righeStato = await anteprima();
  prova('anteprima dello stato: una riga per prodotto, prima chi cambia', righeStato.length === 3 && righeStato[0].includes(p8.name) && /Bozza\s+Attivo\s+da cambiare/.test(righeStato[0]), righeStato);
  prova('… il dimostrativo da confermare resta com’è, con il motivo', righeStato[1].includes(p2.name) && /prezzo dimostrativo da confermare prima di pubblicare/.test(righeStato[1]) && righeStato[2].includes(p0.name) && /già così/.test(righeStato[2]), righeStato);
  prova('nessuna scrittura prima di «Applica»', inviati.length === n && (await d.locator('[data-applica]').innerText()) === 'Applica a 1 prodotto', inviati.length - n);
  await d.locator('[data-applica]').click(); await chiusa(); await attesa(500);
  const giro1 = inviatiDa(n);
  const modifica1 = giro1.find(x => x.corpo.modifica)?.corpo;
  prova('lotto in blocco con l’azione, poi una sola modifica con il valore di partenza', giro1[0]?.corpo.tipo === 'blocco' && giro1[0].corpo.righe_totali === 3 && giro1[0].corpo.azione.valore === 'active'
    && giro1.filter(x => x.corpo.modifica).length === 1 && modifica1.modifica.id === p8.id && JSON.stringify(modifica1.modifica.campi) === JSON.stringify({ status: { prima: ['draft'], dopo: 'active' } }) && modifica1.lotto.riga === 2, giro1.map(x => x.corpo));
  prova('saltato e invariato registrati nel lotto, poi chiuso', JSON.stringify(righe.get('lcsv_prova_1').map(x => [x.riga, x.esito])) === JSON.stringify([[2, 'aggiornato'], [3, 'saltato'], [4, 'invariato']]) && lotti[0].stato === 'concluso', righe.get('lcsv_prova_1'));
  prova('a lavoro finito: selezione svuotata e avviso', await barra.count() === 0 && await page.getByText(/Modifica in blocco: 1 modificato, 2 lasciati com’erano, 0 errori/).count() > 0, await barra.count());

  /* Prezzo −10%: centesimi, la conferma che decade; una riga in conflitto (412) e le altre vanno avanti. */
  const [p3, p6] = [P[3], P[6]], prezzi = [p3, p6, p8].map(p => p.price);
  for (const p of [p3, p6, p8]) await spunta(p);
  n = inviati.length; conflittoSu = p3.id;
  await barra.getByRole('button', { name: 'Modifica in blocco' }).click(); await d.waitFor(); await attesa(300);
  await d.locator('[data-azione]').selectOption('prezzo'); await d.locator('[data-modo]').selectOption('diminuisci'); await d.locator('[data-valore]').fill('10'); await attesa(300);
  const righePrezzo = await anteprima(), euro = v => v.toFixed(2).replace('.', ',');
  prova('anteprima del prezzo: prima → dopo ai centesimi', righePrezzo.length === 3 && [p3, p6, p8].every((p, i) => righePrezzo.some(t => t.includes(p.name) && t.includes(euro(prezzi[i])) && t.includes(euro(Math.round(prezzi[i] * 90) / 100)))), righePrezzo);
  prova('… la conferma dei prezzi già confermati decade, e lo dice', righePrezzo.filter(t => /la conferma del prezzo decade/.test(t)).length === 2, righePrezzo);
  await d.locator('[data-applica]').click(); await d.locator('[data-applica]', { hasText: 'Scarica esito' }).waitFor({ timeout: 15000 }).catch(() => {}); await attesa(300);
  const giro2 = inviatiDa(n).filter(x => x.corpo.modifica);
  prova('tre prodotti mandati, uno rifiutato perché cambiato altrove', giro2.length === 3 && giro2.every(x => x.corpo.modifica.campi.price.prima.length === 1) && P[6].price === Math.round(prezzi[1] * 90) / 100 && P[3].price === prezzi[0], giro2.map(x => x.corpo.modifica.campi));
  prova('con un errore la finestra resta: elenco e resoconto da scaricare', /1 errore/.test(await d.locator('.il-progress').innerText()) && (await d.locator('pre').innerText()).includes(p3.sku) && await d.locator('[data-applica]').innerText() === 'Scarica esito', await d.locator('.il-progress').innerText().catch(() => null));
  await d.locator('.il-close').click(); await chiusa(); conflittoSu = null;

  /* Campo personalizzato: solo quelli validi per tutti i prodotti scelti. */
  const borse = P.filter(p => p.category === 'Borse').slice(0, 2), altro = P[9];
  for (const p of [...borse, altro]) await spunta(p);
  await barra.getByRole('button', { name: 'Modifica in blocco' }).click(); await d.waitFor(); await attesa(300);
  await d.locator('[data-azione]').selectOption('attributo'); await attesa(200);
  const misti = await d.locator('[data-campo] option').allInnerTexts();
  prova('categorie diverse: niente «Larghezza (cm)» delle sole borse', misti.includes('Sistema taglie') && misti.includes('Materiale') && !misti.includes('Larghezza (cm)'), misti);
  await d.locator('.il-close').click(); await chiusa();
  await spunta(altro);
  await barra.getByRole('button', { name: 'Modifica in blocco' }).click(); await d.waitFor(); await attesa(300);
  await d.locator('[data-azione]').selectOption('attributo'); await attesa(200);
  prova('solo borse: «Larghezza (cm)» si può scegliere', (await d.locator('[data-campo] option').allInnerTexts()).includes('Larghezza (cm)'));
  await d.locator('[data-campo]').selectOption('custom.sistema_taglie'); await d.locator('[data-valore]').selectOption('EU'); await attesa(200);
  const righeCampo = await anteprima();
  n = inviati.length;
  prova('anteprima del campo: IT → EU per le due borse', righeCampo.length === 2 && righeCampo.every(t => /IT\s+EU\s+da cambiare/.test(t)), righeCampo);
  await d.locator('[data-applica]').click(); await chiusa(); await attesa(500);
  const giro3 = inviatiDa(n).filter(x => x.corpo.modifica);
  prova('campo personalizzato scritto con il suo nome', giro3.length === 2 && giro3.every(x => JSON.stringify(x.corpo.modifica.campi) === JSON.stringify({ 'custom.sistema_taglie': { prima: ['IT'], dopo: 'EU' } })) && borse.every(p => p.custom.sistema_taglie === 'EU'), giro3.map(x => x.corpo));

  /* Conferma in blocco dei prezzi dimostrativi dalla barra: solo quelli da confermare, il costo solo dove serve. */
  await stato('Prezzi da confermare');
  const attesi = daConfermare();
  await page.getByRole('checkbox', { name: 'Seleziona tutti i prodotti mostrati' }).click(); await attesa(300);
  await barra.getByRole('button', { name: `Conferma prezzi (${attesi.length})` }).click(); await d.waitFor(); await attesa(300);
  const righeConferma = await anteprima();
  prova('finestra di conferma: tutti i prodotti da confermare con prezzo (e costo)', (await d.locator('h2').innerText()) === 'Conferma dei prezzi dimostrativi' && righeConferma.length === attesi.length
    && righeConferma.every(t => /da confermare\s+prezzo /.test(t)) && await d.locator('[data-applica]').innerText() === `Conferma ${attesi.length} prezzi`, righeConferma);
  n = inviati.length;
  await d.locator('[data-applica]').click(); await chiusa(); await attesa(600);
  const conferme = inviatiDa(n).filter(x => x.corpo.conferma).map(x => x.corpo);
  prova('una conferma per prodotto, nel lotto, con il prezzo che si vede', conferme.length === attesi.length && conferme.every((x, i) => x.lotto.riga === i + 2 && x.conferma.prezzo === attesi.find(p => p.id === x.conferma.id).price), conferme);
  prova('… il costo solo dove è da confermare (mai a chi non vede i margini)', !('costo' in conferme.find(x => x.conferma.id === P[7].id).conferma) && 'costo' in conferme.find(x => x.conferma.id === P[0].id).conferma
    && !('costo' in (conferme.find(x => x.conferma.id === P[6].id)?.conferma ?? { costo: 1 })), conferme.map(x => x.conferma));
  // (la tabella della finestra chiusa resta nella pagina, nascosta: si contano solo le righe del catalogo)
  prova('dopo la conferma: niente più da confermare', daConfermare().length === 0 && await page.locator('table.table tbody tr').count() === 0, [daConfermare().length, await page.locator('table.table tbody tr').count()]);

  /* Storico in «Importa ed esporta» e annullamento della conferma in blocco. */
  await page.locator('.phead').getByRole('button', { name: 'Importa ed esporta' }).click(); await d.waitFor(); await attesa(1000);
  const storico = await d.locator('[data-blocchi] tbody tr').allInnerTexts();
  prova('storico: quattro modifiche, azione ed esito', storico.length === 4 && /Conferma dei prezzi dimostrativi/.test(storico[0]) && /Sistema taglie → EU/.test(storico[1]) && /Prezzo −10%/.test(storico[2]) && /1 errore/.test(storico[2]) && /Stato → Attivo/.test(storico[3]) && /1 modificato, 2 lasciati com’erano, 0 errori/.test(storico[3]), storico);
  await d.locator('[data-blocchi] [data-annulla]').first().click(); await attesa(200);
  const domanda = await d.locator('[data-blocchi] [data-conferma]').innerText();
  prova('annullamento: prima la domanda, nella sezione giusta', /Annullare la modifica in blocco «Conferma dei prezzi dimostrativi»\?/.test(domanda) && (await d.locator('[data-lotti] [data-conferma]').innerText()) === '', domanda);
  await d.locator('[data-blocchi] [data-si]').click(); await attesa(1200);
  const fatto = await d.locator('[data-blocchi] [data-conferma]').innerText();
  prova('conferme ritirate, tranne quella del prodotto pubblicato dopo', new RegExp(`Prodotti ripercorsi: ${attesi.length}; lasciati in tutto o in parte: 1`).test(fatto) && fatto.includes(`${P[0].sku}: lasciato: pubblicato dopo la conferma`) && daConfermare().length === attesi.length - 1, fatto);
  prova('storico aggiornato: annullata', /annullata/.test((await d.locator('[data-blocchi] tbody tr').allInnerTexts())[0]), await d.locator('[data-blocchi] tbody tr').first().innerText().catch(() => null));
  await d.locator('.il-close').click(); await chiusa();

  /* «Interrompi dopo il prodotto corrente»: il prodotto in corso finisce, gli altri restano com'erano; mentre lavora la finestra non si chiude. */
  await stato('Attivi e bozze');
  const fermi = P.slice(10).filter(p => p.status !== 'archived' && !borse.includes(p)).slice(0, 3), prezziFermi = fermi.map(p => p.price);
  for (const p of fermi) await spunta(p);
  await barra.getByRole('button', { name: 'Modifica in blocco' }).click(); await d.waitFor(); await attesa(300);
  await d.locator('[data-azione]').selectOption('prezzo'); await d.locator('[data-modo]').selectOption('imposta'); await d.locator('[data-valore]').fill('77'); await attesa(300);
  n = inviati.length; let libera; frena = new Promise(r => { libera = r; });
  await d.locator('[data-applica]').click();
  for (let i = 0; i < 100 && !inviatiDa(n).some(x => x.corpo.modifica); i++) await attesa(50);
  await d.locator('.il-close').click(); await attesa(200);
  const apertaMentreLavora = await d.isVisible(), fermaVisibile = await d.locator('[data-ferma]').isVisible();
  await d.locator('[data-ferma]').click(); frena = null; libera();
  await chiusa(); await attesa(500);
  const giro5 = inviatiDa(n).filter(x => x.corpo.modifica), lotto5 = lotti.at(-1);
  prova('«Interrompi»: finito il prodotto in corso, gli altri restano com’erano', fermi.length === 3 && giro5.length === 1 && fermi[0].price === 77 && fermi.slice(1).every((p, i) => p.price === prezziFermi[i + 1])
    && lotto5.stato === 'concluso' && righe.get(lotto5.id).length === 1, { mandati: giro5.length, prezzi: fermi.map(p => p.price), lotto: lotto5?.stato });
  prova('… mentre lavora la finestra non si chiude; poi l’avviso dice dove annullare', apertaMentreLavora && fermaVisibile && await page.getByText(/Interrotta: le modifiche già fatte restano e si annullano da «Importa ed esporta»/).count() > 0, { apertaMentreLavora, fermaVisibile });

  /* In «Dati demo» il catalogo vero non si tocca: la barra c'è, ma nessuna finestra si apre e nessuna scrittura parte. */
  await spunta(P[1]);
  const modalitaPrima = await page.evaluate(() => localStorage.getItem('ishtar:modalita-dati'));
  await page.evaluate(() => localStorage.setItem('ishtar:modalita-dati', 'demo'));
  n = inviati.length;
  await barra.getByRole('button', { name: 'Modifica in blocco' }).click(); await attesa(400);
  const demoBlocco = await d.isVisible().catch(() => false);
  const confermaDemo = barra.getByRole('button', { name: /^Conferma prezzi/ }), haConferma = await confermaDemo.count() > 0;
  if (haConferma) { await confermaDemo.click(); await attesa(400); }
  const demoConferma = await d.isVisible().catch(() => false), avvisi = (await page.locator('.toast').allInnerTexts()).join(' ');
  await page.evaluate(v => { if (v === null) localStorage.removeItem('ishtar:modalita-dati'); else localStorage.setItem('ishtar:modalita-dati', v); }, modalitaPrima);
  prova('«Dati demo»: avviso, nessuna finestra, nessuna scrittura', haConferma && !demoBlocco && !demoConferma && /Dati demo/.test(avvisi) && inviati.length === n, { haConferma, demoBlocco, demoConferma, avvisi, scritture: inviati.length - n });

  /* Larghezze: la barra va a capo, nessuna pagina scorre di lato. */
  await stato('Attivi e bozze');
  const larghezze = {};
  for (const w of [1100, 820, 520, 390]) {
    await page.setViewportSize({ width: w, height: 900 }); await attesa(400);
    larghezze[w] = await page.evaluate(() => { const b = document.querySelector('.il-blocco'), r = b?.getBoundingClientRect(); return { barra: !!b, dentro: !!r && r.right <= innerWidth + 1 && b.scrollWidth <= b.clientWidth + 1, pagina: document.documentElement.scrollWidth <= innerWidth + 1 }; });
  }
  prova('barra e pagina entro il bordo da 1100 a 390', Object.values(larghezze).every(x => x.barra && x.dentro && x.pagina), larghezze);
  await page.setViewportSize({ width: 1440, height: 900 }); await attesa(300);

  /* In inglese: barra e finestra. */
  await page.evaluate(() => localStorage.setItem('ishtar:lingua', 'en')); await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelectorAll('.ptile').length > 5, null, { timeout: 15000 }); await attesa(800);
  await page.locator('.toolbar__end').getByRole('button', { name: 'List' }).first().click(); await attesa(500);
  await page.getByRole('checkbox', { name: `Select ${P[1].name}`, exact: true }).click(); await attesa(300);
  const barraEn = await barra.innerText();
  await barra.getByRole('button', { name: 'Bulk edit' }).click(); await d.waitFor(); await attesa(300);
  await d.locator('[data-azione]').selectOption('stato'); await d.locator('[data-valore]').selectOption('archived'); await attesa(200);
  const finestraEn = await d.innerText();
  prova('in inglese: barra e finestra', /1 selected/.test(barraEn) && /Clear selection/.test(barraEn) && /Bulk edit/.test(finestraEn) && /What to change/.test(finestraEn) && /Live\s+Archived\s+to change/.test(finestraEn) && /Apply to 1 product/.test(finestraEn)
    && !/Modifica|Cosa cambiare|da cambiare|Applica/.test(finestraEn), [barraEn, finestraEn]);
  await d.locator('.il-close').click(); await chiusa();
  await page.evaluate(() => localStorage.removeItem('ishtar:lingua'));
  return { superati: superati.length, falliti, inviati: inviati.length, lotti: lotti.length, inattese, errori };
}
