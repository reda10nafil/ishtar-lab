// Piani, ticket 02 (23/12/2026), UX-04: creazione di un prodotto, foto, campi personalizzati e importazione CSV, con le finestre
// vere del pannello e un catalogo inventato che tiene lo stato nel browser: al server e al database non arriva niente.
// Ticket 05 (24/12/2026): lotto del file (origine, impronta, riga per riga), ripresa dello stesso file senza rifare le righe,
// finestra «Importa ed esporta» con resoconto scaricato e annullamento, profili dei fornitori, foto dal computer abbinate
// per SKU e foto senza prodotto tolte solo su conferma, esportazione del catalogo in CSV (reimportata senza cambiare
// nulla, poi con una cella cambiata) e XLSX, ferma in «Dati demo». Lotti, profili, foto ed esportazione sono finti come il catalogo.
// Lancio: node tools/prove-schermo/esegui.mjs reale tools/prove-schermo/prova-catalogo-gesti.js
// La parte del server (salvataggio, varianti, file dell'immagine) è provata a parte da backend/infra/prova-catalogo.mjs.
async (page) => {
  const { pathToFileURL } = await import('node:url'), { resolve } = await import('node:path');
  const { catalogoFinto } = await import(pathToFileURL(resolve('tools/prove-schermo/catalogo-finto.mjs')).href);
  const superati = [], falliti = [], errori = [], inattese = [], inviati = [], foto = [], lotti = [], azioni = [], profili = [], tolteFoto = [], esportazioni = [];
  const orfaneFinte = [{ id: 'fcar_O1', url: 'http://127.0.0.1:4273/brand/segnaposto-prodotto.svg?o=1', larghezza: 800, altezza: 800, peso: 120000, created_at: '2026-12-01T10:00:00Z' },
    { id: 'fcar_O2', url: 'http://127.0.0.1:4273/brand/segnaposto-prodotto.svg?o=2', larghezza: 640, altezza: 480, peso: 80000, created_at: '2026-12-02T10:00:00Z' }];
  const prova = (nome, vero, letto) => { if (vero) superati.push(nome); else falliti.push([nome, letto ?? null]); };
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  const c = catalogoFinto(); let fotoGuaste = false, n = 0;
  page.on('pageerror', e => errori.push(String(e).slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error' && !/503/.test(m.text())) errori.push(m.text().slice(0, 200)); });
  const json = (r, corpo, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(corpo) });
  await page.context().route('**/api/**', async r => {
    const q = r.request(), via = new URL(q.url()).pathname;
    if (via === '/api/catalogo' && q.method() === 'GET') return json(r, c);
    if (via === '/api/foto' && q.method() === 'POST') {
      if (fotoGuaste) return json(r, { message: 'Archivio delle foto non raggiungibile' }, 503);
      // Una foto per richiesta, in JSON con il contenuto in base64 (ticket 05, IMP-06).
      const corpo = q.postDataJSON(); foto.push(corpo?.contenuto && Buffer.from(corpo.contenuto, 'base64').equals(PNG) ? 1 : 0);
      return json(r, { foto: { id: `fcar_${++n}`, url: `http://127.0.0.1:4273/brand/segnaposto-prodotto.svg?foto=${n}` }, gia: false }, 201);
    }
    if (via === '/api/catalogo' && q.method() === 'POST') {
      const corpo = q.postDataJSON(); inviati.push(corpo);
      // Riga del lotto registrata dal server insieme al salvataggio, come fa la rotta vera.
      const delLotto = corpo.lotto && lotti.find(l => l.id === corpo.lotto.id);
      if (delLotto) delLotto.righe.push({ riga: corpo.lotto.riga, sku: corpo.product?.sku ?? corpo.modifica?.sku, esito: corpo.product ? 'creato' : 'aggiornato', valori: corpo.modifica ? { campi: corpo.modifica.campi } : null });
      if (corpo.fields) { c.fields = corpo.fields; return json(r, { fields: c.fields }); }
      if (corpo.product) { const p = { status: 'draft', reorder: 5, incoming: 0, stock_locked: false, ...corpo.product, id: `prod_nuovo_${++n}` }; c.products.push(p); return json(r, { product: p }); }
      const p = c.products.find(x => x.id === corpo.modifica.id);
      for (const [k, v] of Object.entries(corpo.modifica.campi)) p[k] = v.dopo;
      if (corpo.modifica.conteggio) p.stock = corpo.modifica.conteggio.dopo ?? corpo.modifica.conteggio.quantita;
      return json(r, { product: p });
    }
    if (via === '/api/m/ishtar/profili' && q.method() === 'GET') return json(r, { profili });
    // Esportazione (IMP-09): le schede come le dà il catalogo, una riga ciascuna (nessuna variante in più qui).
    if (via === '/api/m/ishtar/catalogo/esporta' && q.method() === 'POST') { esportazioni.push(q.postDataJSON()); return json(r, { righe: c.products.map(p => ({ ...p, variante_di: null, variante: null })), fields: c.fields, categories: c.categories, margini: true, esportato_il: new Date().toISOString() }); }
    if (via === '/api/m/ishtar/foto/orfane' && q.method() === 'GET') return json(r, { foto: orfaneFinte });
    if (via === '/api/m/ishtar/foto/orfane' && q.method() === 'POST') {
      const { togli } = q.postDataJSON(); tolteFoto.push(togli);
      for (const id of togli) { const i = orfaneFinte.findIndex(f => f.id === id); if (i >= 0) orfaneFinte.splice(i, 1); }
      return json(r, { tolte: togli, lasciate: [] });
    }
    if (via === '/api/m/ishtar/profili' && q.method() === 'POST') {
      const corpo = q.postDataJSON(), chiave = corpo.fornitore.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const profilo = { ...corpo, id: `pcsv_${profili.length + 1}`, chiave, versione: profili.filter(p => p.chiave === chiave).length + 1, created_at: new Date().toISOString() };
      profili.push(profilo); return json(r, { profilo }, 201);
    }
    // Lotti CSV finti, con le stesse regole del server: stesso file e lotto aperto → ripresa con le righe già scritte.
    if (via === '/api/m/ishtar/lotti' && q.method() === 'POST') {
      const corpo = q.postDataJSON(), aperto = lotti.find(l => l.impronta === corpo.impronta && l.stato === 'aperto');
      if (aperto) return json(r, { lotto: aperto, ripreso: true, fatte: aperto.righe.filter(x => ['creato', 'aggiornato'].includes(x.esito)).map(x => x.riga) });
      const lotto = { ...corpo, id: `lcsv_PROVA${lotti.length + 1}`, stato: 'aperto', created_at: new Date().toISOString(), righe: [] }; lotti.push(lotto);
      return json(r, { lotto, ripreso: false, fatte: [] }, 201);
    }
    if (via === '/api/m/ishtar/lotti' && q.method() === 'GET') return json(r, { lotti: lotti.map(l => ({ ...l, righe: undefined, conteggi: Object.fromEntries(['creato', 'aggiornato', 'invariato', 'saltato', 'errore'].map(k => [k, l.righe.filter(x => x.esito === k).length])) })) });
    const lottoVia = via.match(/^\/api\/m\/ishtar\/lotti\/(lcsv_\w+)$/), lotto = lottoVia && lotti.find(l => l.id === lottoVia[1]);
    if (lotto && q.method() === 'GET') return json(r, { lotto: { ...lotto, righe: undefined }, righe: lotto.righe });
    if (lotto && q.method() === 'POST') {
      const corpo = q.postDataJSON(); azioni.push(Object.keys(corpo)[0]);
      if (corpo.righe) lotto.righe.push(...corpo.righe);
      if (corpo.concludi) lotto.stato = 'concluso';
      if (corpo.annulla) { lotto.stato = 'annullato'; return json(r, { fatte: lotto.righe.filter(x => x.esito === 'creato').map(x => ({ riga: x.riga, sku: x.sku, annullamento: { esito: 'lasciata', motivo: 'venduto' } })), restano: 0 }); }
      return json(r, { ok: true });
    }
    if (q.method() !== 'GET') { inattese.push(`${q.method()} ${via}`); return json(r, { message: 'fermata dalla prova' }, 503); }
    return r.continue();
  });
  const attesa = ms => page.waitForTimeout(ms), d = page.locator('dialog.il-dialog');
  const chiusa = () => d.waitFor({ state: 'hidden', timeout: 6000 }).catch(() => {});
  const errore = () => d.locator('.il-form-error').innerText();
  const scheda = i => d.locator(`[data-tab="${i}"]`).click();
  const bottone = nome => page.locator('.phead').getByRole('button', { name: nome }).first();
  await page.goto('about:blank'); await page.goto('http://127.0.0.1:4273/ishtar-lab/#/products/catalogue');
  await page.waitForFunction(() => document.querySelectorAll('.ptile').length > 5, null, { timeout: 15000 }); await attesa(800);
  const mostrati = () => page.locator('.ptile').count(), prima = await mostrati();
  prova('catalogo inventato mostrato', prima === c.products.length, prima);

  /* Campi personalizzati: una scelta senza voci è rifiutata, poi il campo entra nella scheda. */
  await bottone(/Personalizza campi/).click(); await d.waitFor();
  await d.locator('[name="label"]').fill('Stagione'); await d.locator('[name="type"]').selectOption('select');
  await d.locator('#il-new-field [type=submit]').click();
  prova('campo a scelta senza voci: rifiutato', /almeno una scelta/i.test(await errore()) && !inviati.length, await errore());
  await d.locator('[name="options"]').fill('Estate, Inverno'); await d.locator('#il-new-field [type=submit]').click();
  await d.locator('[data-save]').click(); await chiusa(); await attesa(600);
  const campo = inviati.at(-1)?.fields?.at(-1);
  prova('campo salvato con le sue scelte e la configurazione di partenza', campo?.label === 'Stagione' && campo.options.join() === 'Estate,Inverno' && inviati.at(-1).prima.length === 3, inviati.at(-1));

  /* Nuovo prodotto con foto. */
  await bottone(/Nuovo prodotto/).click(); await d.waitFor();
  await d.locator('[name="name"]').fill('Mantella di prova'); await d.locator('[name="sku"]').fill('PROVA-01'); await d.locator('[name="category"]').selectOption('Borse');
  await scheda(1); await d.locator('[name="price"]').fill('129.9'); await d.locator('[name="cost"]').fill('40'); await d.locator('[name="stock"]').fill('4');
  await scheda(2); const file = d.locator('input[type=file]');
  await file.setInputFiles({ name: 'appunti.txt', mimeType: 'text/plain', buffer: Buffer.from('no') }); await attesa(400);
  prova('file che non è una foto: rifiutato prima della rete', /PNG, JPG o WEBP/.test(await errore()) && !foto.length, [await errore(), foto]);
  fotoGuaste = true; await file.setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG }); await attesa(600);
  prova('archivio fermo: lo dice e la scheda resta compilata', /non raggiungibile/.test(await errore()) && await d.locator('[name="name"]').inputValue() === 'Mantella di prova' && await d.locator('[type=submit]').isEnabled(), await errore());
  fotoGuaste = false; await file.setInputFiles([{ name: 'a.png', mimeType: 'image/png', buffer: PNG }, { name: 'b.png', mimeType: 'image/png', buffer: PNG }]); await attesa(700);
  prova('due foto scelte insieme: una richiesta per foto, byte intatti', await d.locator('.il-gallery img').count() === 2 && foto.join() === '1,1', foto);
  const seconda = await d.locator('.il-gallery img').nth(1).getAttribute('src');
  await d.locator('[data-cover="1"]').click();
  await d.locator('[data-url-foto]').fill('non-un-indirizzo'); await d.locator('[data-add-url]').click();
  prova('indirizzo sbagliato: rifiutato', /URL http/.test(await errore()) && await d.locator('.il-gallery img').count() === 2, await errore());
  await scheda(3); const stagione = d.locator('#il-custom .il-field', { hasText: 'Stagione' }).locator('select');
  prova('campo nuovo nella scheda, con quello della categoria', await stagione.count() === 1 && await d.locator('#il-custom .il-field', { hasText: 'Larghezza' }).count() === 1);
  await stagione.selectOption('Inverno'); const finora = inviati.length;
  await d.locator('[type=submit]').click(); await attesa(300);
  prova('indirizzo sbagliato rimasto nel campo: non salva e mostra la scheda Foto', inviati.length === finora && await d.locator('[data-panel="2"]').isVisible(), inviati.length);
  await d.locator('[data-url-foto]').fill(''); await d.locator('[type=submit]').click(); await chiusa(); await attesa(900);
  const p = inviati.at(-1)?.product;
  prova('prodotto inviato: importi, scorta, campo e copertina scelta', p?.sku === 'PROVA-01' && p.price === 129.9 && p.stock === 4 && p.category === 'Borse' && p.custom[campo.id] === 'Inverno' && p.photos.length === 2 && p.photos[0] === seconda, p);
  prova('prodotto subito in catalogo', await mostrati() === prima + 1 && await page.locator('.ptile', { hasText: 'Mantella di prova' }).count() === 1, await mostrati());

  /* CSV: una riga nuova, una già presente, una sbagliata. */
  const csv = async testo => { await page.locator('input.il-file').setInputFiles({ name: 'inventario.csv', mimeType: 'text/csv', buffer: Buffer.from(testo) }); await d.waitFor(); await attesa(300); };
  const partenza = inviati.length, vecchio = structuredClone(c.products[0]);
  prova('«Importa CSV» è fra i comandi della pagina', await bottone(/Importa CSV/).count() === 1);
  await csv(`SKU;Nome;Categoria;Prezzo;Scorte\nPROVA-02;Cintura di prova;Accessori;abc;3\n`);
  prova('riga sbagliata: importazione ferma e motivo scritto', await d.locator('[data-run]').isDisabled() && /Riga 2/.test(await d.locator('.il-preview').innerText()), await d.locator('.il-preview').innerText());
  await d.locator('.il-close').click(); await attesa(300);
  await csv(`SKU;Nome;Categoria;Prezzo;Scorte\nPROVA-02;Cintura di prova;Accessori;24,90;3\n${vecchio.sku};${vecchio.name};${vecchio.category};99,50;${vecchio.stock}\n`);
  const anteprima = await d.locator('.il-preview').innerText();
  prova('anteprima: due righe, una nuova, una già presente', /2\s+righe valide/.test(anteprima) && /1 nuovi/.test(anteprima) && /1 SKU già presenti/.test(anteprima) && inviati.length === partenza, anteprima);
  await d.locator('[data-update]').check(); await attesa(200); await d.locator('[data-run]').click(); await chiusa(); await attesa(900);
  const partite = inviati.slice(partenza);
  prova('importazione: crea la riga nuova e cambia solo il prezzo di quella presente', partite.length === 2 && partite[0].product?.sku === 'PROVA-02' && partite[0].product.price === 24.9 && partite[1].modifica?.id === vecchio.id && Object.keys(partite[1].modifica.campi).join() === 'price' && !partite[1].modifica.conteggio, partite);
  prova('esito detto in un avviso', /1 creati, 1 aggiornati/.test((await page.locator('.toast').allInnerTexts()).join(' ')), await page.locator('.toast').allInnerTexts());
  const [l1] = lotti;
  prova('lotto del file: nome, peso, impronta, separatore, righe e associazione delle colonne', lotti.length === 1 && l1.nome_file === 'inventario.csv' && l1.peso > 0 && /^[0-9a-f]{64}$/.test(l1.impronta) && l1.separatore === ';' && l1.righe_totali === 2 && l1.mappatura?.destinazioni?.join() === 'sku,name,category,price,stock' && l1.mappatura.aggiorna === true, l1 && { ...l1, righe: undefined });
  prova('ogni salvataggio porta la sua riga del file, poi il lotto si chiude', partite.map(x => x.lotto && `${x.lotto.id}:${x.lotto.riga}`).join() === `${l1?.id}:2,${l1?.id}:3` && l1?.stato === 'concluso' && azioni.at(-1) === 'concludi', { righe: partite.map(x => x.lotto), azioni });

  /* Stesso file dopo un'interruzione: riprende lo stesso lotto e non rifà le righe già scritte (IMP-10). */
  l1.stato = 'aperto'; const primaRipresa = inviati.length;
  await csv(`SKU;Nome;Categoria;Prezzo;Scorte\nPROVA-02;Cintura di prova;Accessori;24,90;3\n${vecchio.sku};${vecchio.name};${vecchio.category};99,50;${vecchio.stock}\n`);
  await d.locator('[data-update]').check(); await attesa(200); await d.locator('[data-run]').click(); await chiusa(); await attesa(900);
  prova('ripresa: stesso lotto, nessuna riga rifatta, detto nell\'avviso', lotti.length === 1 && inviati.length === primaRipresa && l1.stato === 'concluso' && /2 righe già importate prima/.test((await page.locator('.toast').allInnerTexts()).join(' ')), { lotti: lotti.length, inviati: inviati.length - primaRipresa, avvisi: await page.locator('.toast').allInnerTexts() });

  /* «Importa ed esporta»: elenco delle importazioni, resoconto scaricato, annullamento con conferma. */
  prova('«Importa ed esporta» è fra i comandi della pagina', await bottone(/Importa ed esporta/).count() === 1);
  await bottone(/Importa ed esporta/).click(); await d.waitFor(); await attesa(500);
  prova('finestra: l\'importazione con file, righe ed esito', /inventario\.csv/.test(await d.innerText()) && /1 creati, 1 aggiornati/.test(await d.innerText()) && /conclusa/.test(await d.innerText()), await d.innerText());
  const [scaricato] = await Promise.all([page.waitForEvent('download', { timeout: 6000 }).catch(() => null), d.getByRole('button', { name: 'Scarica esito' }).first().click()]);
  const pezzi = []; if (scaricato) for await (const x of await scaricato.createReadStream()) pezzi.push(x);
  const resoconto = Buffer.concat(pezzi).toString('utf8'), linee = resoconto.trim().split('\r\n');
  prova('resoconto in CSV: una riga per riga del file con esito e valori', scaricato?.suggestedFilename() === 'esito-inventario-prova1.csv' && resoconto.startsWith('\uFEFF') && linee.length === 3 && linee[1].startsWith('2;PROVA-02;creato') && linee[2].startsWith(`3;${vecchio.sku};aggiornato`) && /99\.5|99,5/.test(linee[2]), { nome: scaricato?.suggestedFilename(), linee });
  const primaAnnulla = azioni.length;
  await d.getByRole('button', { name: 'Annulla importazione' }).first().click(); await attesa(300);
  prova('annullamento: chiede conferma prima di scrivere', azioni.length === primaAnnulla && /Annullare l’importazione di «inventario\.csv»/.test(await d.innerText()), await d.innerText());
  await d.locator('[data-si]').click(); await attesa(900);
  prova('annullamento: esito con le righe lasciate e il motivo', azioni.at(-1) === 'annulla' && /Importazione annullata/.test(await d.innerText()) && /PROVA-02: lasciato: venduto o riservato/.test(await d.innerText()), await d.innerText());
  await d.locator('.il-close').click(); await attesa(300);

  /* Profili dei fornitori (IMP-03): salvato dal primo file, proposto da solo per il secondo; una colonna nuova ferma l'importazione. */
  const primaProfili = inviati.length;
  await csv(`SKU;Nome;Categoria;Prezzo;Scorte\nPROVA-03;Borsa di prova;Accessori;12,50;2\n`);
  await d.locator('summary').first().click(); await d.locator('[data-nome-profilo]').fill('Fornitore Prova'); await d.locator('[data-salva-profilo]').click(); await attesa(500);
  const [salvato] = profili;
  prova('profilo salvato: colonne, numeri e separatore del file', profili.length === 1 && salvato.fornitore === 'Fornitore Prova' && salvato.separatore === ';' && salvato.colonne.map(c => c.destinazione).join() === 'sku,name,category,price,stock' && salvato.colonne[3].convenzione === 'virgola' && /versione 1/.test(await d.locator('[data-esito-profilo]').innerText()), { salvato, esito: await d.locator('[data-esito-profilo]').innerText() });
  await d.locator('.il-close').click(); await attesa(300);
  await csv(`sku;NOME;Categoria;Prezzo;Scorte;Stagione\nPROVA-03;Borsa di prova;Accessori;12,50;2;Estate\n`);
  prova('secondo file dello stesso fornitore: profilo proposto da solo', await d.locator('[data-profilo]').inputValue() === salvato.id && /profilo «Fornitore Prova» \(versione 1\)/.test(await d.innerText()), await d.locator('[data-profilo]').inputValue().catch(() => null));
  prova('colonna che il profilo non conosce: da assegnare, importazione ferma', await d.locator('[data-map="5"]').inputValue() === 'assegnare' && await d.locator('[data-run]').isDisabled() && /Colonne nuove rispetto al profilo: Stagione/.test(await d.locator('.il-preview').innerText()), await d.locator('.il-preview').innerText());
  await d.locator('[data-map="5"]').selectOption('skip'); await attesa(300);
  prova('colonna assegnata: importazione possibile, nessuna scrittura finora', !(await d.locator('[data-run]').isDisabled()) && inviati.length === primaProfili, inviati.length - primaProfili);
  await d.locator('.il-close').click(); await attesa(300);
  await bottone(/Importa ed esporta/).click(); await d.waitFor(); await attesa(500);
  prova('«Importa ed esporta»: il profilo con la sua versione', /Fornitore Prova/.test(await d.locator('[data-profili]').innerText()) && /v1/.test(await d.locator('[data-profili]').innerText()), await d.locator('[data-profili]').innerText());

  /* Foto dal computer (IMP-05): spuntata da sola solo quella con lo SKU esatto; una richiesta per foto, poi la scheda. */
  const primaFoto = foto.length, primaScritture = inviati.length;
  await d.locator('[data-foto-file]').setInputFiles([{ name: `${vecchio.sku}_fronte.png`, mimeType: 'image/png', buffer: PNG }, { name: 'IMG_0042.png', mimeType: 'image/png', buffer: PNG }]); await attesa(700);
  const spunte = await d.locator('[data-foto-elenco] [data-spunta]').evaluateAll(l => l.map(c => c.checked)), testoFoto = await d.locator('[data-foto-elenco]').innerText();
  prova('foto dal computer: spuntata solo quella con lo SKU esatto, l\'altra da scegliere', spunte.join() === 'true,false' && /SKU esatto/.test(testoFoto) && /nessun prodotto: scegliere/.test(testoFoto), { spunte, testoFoto });
  await d.locator('[data-abbina]').click(); await attesa(1200);
  const conFoto = inviati.at(-1)?.modifica;
  prova('abbinata: una richiesta per la foto spuntata, poi la scheda con la foto', foto.length === primaFoto + 1 && inviati.length === primaScritture + 1 && conFoto?.id === vecchio.id && /foto=/.test(conFoto?.campi?.photos?.dopo?.at(-1) ?? '') && /1 foto caricate e abbinate a 1 prodotti/.test(await d.locator('[data-foto-stato]').innerText()), { foto: foto.slice(primaFoto), conFoto, stato: await d.locator('[data-foto-stato]').innerText() });

  /* Foto senza prodotto (IMP-06): elenco su richiesta, nessuna spuntata, conferma prima di togliere. */
  await d.locator('[data-cerca-orfane]').click(); await attesa(600);
  const caselle = d.locator('[data-orfana]');
  prova('foto senza prodotto: elencate, nessuna spuntata da sola', await caselle.count() === 2 && (await caselle.evaluateAll(l => l.filter(c => c.checked).length)) === 0, await d.locator('[data-orfane]').innerText());
  await d.locator('[data-togli]').click(); await attesa(200);
  prova('niente spuntato: niente tolto', !tolteFoto.length && /Nessuna foto spuntata/.test(await d.locator('[data-orfane-stato]').innerText()), await d.locator('[data-orfane-stato]').innerText());
  await caselle.first().check(); await d.locator('[data-togli]').click(); await attesa(200);
  prova('togliere chiede conferma prima di scrivere', !tolteFoto.length && /Non si possono recuperare/.test(await d.locator('[data-orfane-stato]').innerText()), await d.locator('[data-orfane-stato]').innerText());
  await d.locator('[data-si-togli]').click(); await attesa(800);
  prova('tolta su conferma la sola foto spuntata, con l\'esito', tolteFoto.length === 1 && tolteFoto[0].join() === 'fcar_O1' && /1 foto tolte/.test(await d.locator('[data-orfane-stato]').innerText()) && await d.locator('[data-orfana]').count() === 1, { tolteFoto, stato: await d.locator('[data-orfane-stato]').innerText() });

  /* Esportazione del catalogo (IMP-09): letta dal server al clic, CSV che reimportato non cambia nulla, XLSX. */
  const leggiDownload = async dl => { const pezzi = []; if (dl) for await (const x of await dl.createReadStream()) pezzi.push(x); return Buffer.concat(pezzi); };
  const [dlCsv] = await Promise.all([page.waitForEvent('download', { timeout: 6000 }).catch(() => null), d.locator('[data-esporta-csv]').click()]);
  const esportato = (await leggiDownload(dlCsv)).toString('utf8'); await attesa(300);
  prova('esportazione CSV: letta dal server, una riga per prodotto, intestazioni del catalogo', esportazioni.length === 1 && /^catalogo-ishtar-lab-\d{4}-\d{2}-\d{2}\.csv$/.test(dlCsv?.suggestedFilename() ?? '') && esportato.startsWith('\uFEFFSKU;Nome;Descrizione;Categoria;')
    && esportato.trim().split('\r\n').length === c.products.length + 1 && new RegExp(`Catalogo esportato: ${c.products.length} righe`).test(await d.locator('[data-esporta-stato]').innerText()), { nome: dlCsv?.suggestedFilename(), righe: esportato.trim().split('\r\n').length, stato: await d.locator('[data-esporta-stato]').innerText() });
  const [dlXlsx] = await Promise.all([page.waitForEvent('download', { timeout: 6000 }).catch(() => null), d.locator('[data-esporta-xlsx]').click()]);
  const foglio = await leggiDownload(dlXlsx);
  prova('esportazione XLSX: file ZIP con il foglio del catalogo', esportazioni.length === 2 && /\.xlsx$/.test(dlXlsx?.suggestedFilename() ?? '') && foglio.subarray(0, 2).toString() === 'PK' && foglio.includes('xl/worksheets/sheet1.xml') && foglio.includes('SKU'), dlXlsx?.suggestedFilename());
  await d.locator('.il-close').click(); await attesa(300);
  // Andata e ritorno: lo stesso file nell'importazione, con «Aggiorna»: nessun prodotto nuovo, nessun campo nuovo, nessuna scrittura.
  const primaRitorno = inviati.length, campiPrima = c.fields.length;
  await csv(esportato);
  const anteprimaRitorno = await d.locator('.il-preview').innerText();
  prova('CSV esportato reimportato: anteprima senza nuovi prodotti né nuovi campi', new RegExp(`${c.products.length}\\s+righe valide`).test(anteprimaRitorno) && /\b0 nuovi\b/.test(anteprimaRitorno) && /\b0 nuovi campi\b/.test(anteprimaRitorno) && !(await d.locator('[data-run]').isDisabled()), anteprimaRitorno);
  await d.locator('[data-update]').check(); await attesa(200); await d.locator('[data-run]').click(); await chiusa(); await attesa(900);
  prova('CSV esportato reimportato: nessuna scrittura, nessun campo aggiunto', inviati.length === primaRitorno && c.fields.length === campiPrima && new RegExp(`0 creati, 0 aggiornati, ${c.products.length} invariati`).test((await page.locator('.toast').allInnerTexts()).join(' ')), { scritture: inviati.slice(primaRitorno), avvisi: await page.locator('.toast').allInnerTexts() });
  // Una cella cambiata (il prezzo di un altro prodotto: quello di «vecchio» si controlla dopo la ricarica): una sola scrittura, con il solo prezzo.
  const altro = c.products.find(p => p.id !== vecchio.id);
  const righeE = esportato.replace(/^\uFEFF/, '').trim().split('\r\n'), intest = righeE[0].split(';'), colPrezzo = intest.indexOf('Prezzo');
  const iRiga = righeE.findIndex(x => x.startsWith(`${altro.sku};`)), celle = righeE[iRiga].split(';'); celle[colPrezzo] = '123.40'; righeE[iRiga] = celle.join(';');
  const primaCella = inviati.length;
  await csv(`\uFEFF${righeE.join('\r\n')}\r\n`); await d.locator('[data-update]').check(); await attesa(300);
  const differenze = await d.locator('.il-preview p').first().innerText();
  await d.locator('[data-run]').click(); await chiusa(); await attesa(900);
  const cambio = inviati.slice(primaCella);
  prova('una cella cambiata nel CSV esportato: anteprima con una sola scheda da cambiare, solo quel campo scritto', /· 1 con modifiche$/.test(differenze.trim()) && cambio.length === 1 && cambio[0].modifica?.sku === altro.sku && JSON.stringify(Object.keys(cambio[0].modifica.campi)) === '["price"]' && cambio[0].modifica.campi.price.dopo === 123.4, cambio);

  /* In «Dati demo» la finestra non si apre: niente da esportare né da importare. */
  const modalitaPrima = await page.evaluate(() => localStorage.getItem('ishtar:modalita-dati'));
  await page.evaluate(() => localStorage.setItem('ishtar:modalita-dati', 'demo'));
  const [dlDemo] = await Promise.all([page.waitForEvent('download', { timeout: 1500 }).catch(() => null), bottone(/Importa ed esporta/).click()]); await attesa(400);
  prova('«Dati demo»: avviso, nessuna finestra, niente scaricato', !dlDemo && !(await d.isVisible().catch(() => false)) && /Dati demo/.test((await page.locator('.toast').allInnerTexts()).join(' ')) && esportazioni.length === 2, await page.locator('.toast').allInnerTexts());
  await page.evaluate(v => { if (v === null) localStorage.removeItem('ishtar:modalita-dati'); else localStorage.setItem('ishtar:modalita-dati', v); }, modalitaPrima);

  /* Dopo una ricarica i valori restano quelli salvati, e la scheda si riapre. */
  await page.reload(); await page.waitForFunction(k => document.querySelectorAll('.ptile').length === k, prima + 2, { timeout: 15000 }).catch(() => {}); await attesa(600);
  prova('dopo la ricarica ci sono tutti e due', await mostrati() === prima + 2, await mostrati());
  await page.evaluate(id => { location.hash = `#/products/catalogue/${id}`; }, vecchio.id); await attesa(1200);
  prova('prezzo importato nella scheda del prodotto', await page.locator('form.pd__priceform input').first().inputValue().then(v => Number(v.replace(',', '.')) === 99.5).catch(() => false), await page.locator('form.pd__priceform input').first().inputValue().catch(() => null));
  return { superati: superati.length, falliti, foto, inviati: inviati.length, lotti: lotti.length, profili: profili.length, esportazioni: esportazioni.length, inattese, errori };
}
