// Piani, ticket 02 (23/12/2026), UX-04: creazione di un prodotto, foto, campi personalizzati e importazione CSV, con le finestre
// vere del pannello e un catalogo inventato che tiene lo stato nel browser: al server e al database non arriva niente.
// Lancio: node tools/prove-schermo/esegui.mjs reale tools/prove-schermo/prova-catalogo-gesti.js
// La parte del server (salvataggio, varianti, file dell'immagine) è provata a parte da backend/infra/prova-catalogo.mjs.
async (page) => {
  const { pathToFileURL } = await import('node:url'), { resolve } = await import('node:path');
  const { catalogoFinto } = await import(pathToFileURL(resolve('tools/prove-schermo/catalogo-finto.mjs')).href);
  const superati = [], falliti = [], errori = [], inattese = [], inviati = [], foto = [];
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
      const quante = (q.postDataBuffer()?.toString('latin1').match(/filename="/g) ?? []).length; foto.push(quante);
      return json(r, { files: Array.from({ length: quante }, () => ({ id: `f${++n}`, url: `http://127.0.0.1:4273/brand/segnaposto-prodotto.svg?foto=${n}` })) });
    }
    if (via === '/api/catalogo' && q.method() === 'POST') {
      const corpo = q.postDataJSON(); inviati.push(corpo);
      if (corpo.fields) { c.fields = corpo.fields; return json(r, { fields: c.fields }); }
      if (corpo.product) { const p = { status: 'draft', reorder: 5, incoming: 0, stock_locked: false, ...corpo.product, id: `prod_nuovo_${++n}` }; c.products.push(p); return json(r, { product: p }); }
      const p = c.products.find(x => x.id === corpo.modifica.id);
      for (const [k, v] of Object.entries(corpo.modifica.campi)) p[k] = v.dopo;
      if (corpo.modifica.conteggio) p.stock = corpo.modifica.conteggio.dopo ?? corpo.modifica.conteggio.quantita;
      return json(r, { product: p });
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
  prova('due foto caricate insieme', await d.locator('.il-gallery img').count() === 2 && foto.join() === '2', foto);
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

  /* Dopo una ricarica i valori restano quelli salvati, e la scheda si riapre. */
  await page.reload(); await page.waitForFunction(k => document.querySelectorAll('.ptile').length === k, prima + 2, { timeout: 15000 }).catch(() => {}); await attesa(600);
  prova('dopo la ricarica ci sono tutti e due', await mostrati() === prima + 2, await mostrati());
  await page.evaluate(id => { location.hash = `#/products/catalogue/${id}`; }, vecchio.id); await attesa(1200);
  prova('prezzo importato nella scheda del prodotto', await page.locator('form.pd__priceform input').first().inputValue().then(v => Number(v.replace(',', '.')) === 99.5).catch(() => false), await page.locator('form.pd__priceform input').first().inputValue().catch(() => null));
  return { superati: superati.length, falliti, foto, inviati: inviati.length, inattese, errori };
}
