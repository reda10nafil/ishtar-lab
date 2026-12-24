// Piani, ticket 05 (24/12/2026): «Importa ed esporta» con il server vero, in sola lettura. Ogni richiesta che non è GET
// viene fermata qui e registrata, quindi al server non arriva nessuna scrittura (nemmeno nel Registro). L'esportazione,
// che è un POST per restare nel Registro, riceve qui le schede lette con il GET del catalogo vero: è la stessa vista, e il
// database non ha prodotti con più varianti (la riga per variante è provata da `prova-resi.mjs esporta`).
// Prova: elenchi delle importazioni, dei profili e delle foto senza prodotto letti dal server; CSV esportato con una riga
// per prodotto vero; lo stesso file nell'importazione si ferma all'anteprima con 0 prodotti nuovi, 0 campi nuovi e tutti
// gli SKU già presenti e, con «Aggiorna» spuntato, 0 schede con modifiche. L'importazione non parte: la finestra si chiude prima.
// Lancio: node tools/prove-schermo/esegui.mjs reale tools/prove-schermo/prova-importa-esporta-reale.js
async (page) => {
  const errori = [], fermate = [], letture = [];
  page.on('pageerror', e => errori.push(String(e).slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error') errori.push(m.text().slice(0, 200)); });
  let catalogoVero = null;
  await page.context().route('**/api/**', async r => {
    const q = r.request(), via = new URL(q.url()).pathname;
    if (q.method() === 'GET') { letture.push(via); return r.continue(); }
    if (via === '/api/m/ishtar/catalogo/esporta') {
      const risposta = await page.request.get('http://127.0.0.1:4273/api/catalogo', { headers: { 'X-Ishtar-Local': '1' } });
      catalogoVero = await risposta.json();
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ righe: catalogoVero.products.map(p => ({ ...p, variante_di: null, variante: null })), fields: catalogoVero.fields, categories: catalogoVero.categories, margini: catalogoVero.products.some(p => 'cost' in p), esportato_il: new Date().toISOString() }) });
    }
    fermate.push(`${q.method()} ${via}`);
    return r.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'fermata dalla prova' }) });
  });
  const attesa = ms => page.waitForTimeout(ms), d = page.locator('dialog.il-dialog');
  const bottone = nome => page.locator('.phead').getByRole('button', { name: nome }).first();
  await page.goto('about:blank'); await page.goto('http://127.0.0.1:4273/ishtar-lab/#/products/catalogue');
  await page.evaluate(() => localStorage.setItem('ishtar:modalita-dati', 'reale')); await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelectorAll('.ptile').length > 5, null, { timeout: 20000 }).catch(() => {}); await attesa(800);
  const esito = {};

  await bottone(/Importa ed esporta/).click(); await d.waitFor(); await attesa(1200);
  esito.lotti = await d.locator('[data-lotti]').innerText();
  esito.profili = await d.locator('[data-profili]').innerText();
  await d.locator('[data-cerca-orfane]').click(); await attesa(1200);
  esito.orfane = await d.locator('[data-orfane]').innerText();
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }).catch(() => null), d.locator('[data-esporta-csv]').click()]);
  const pezzi = []; if (dl) for await (const x of await dl.createReadStream()) pezzi.push(x);
  const testo = Buffer.concat(pezzi).toString('utf8'); await attesa(400);
  esito.esportazione = { nome: dl?.suggestedFilename() ?? null, righe: testo ? testo.trim().split('\r\n').length - 1 : 0, intestazione: testo.split('\r\n')[0].replace(/^\uFEFF/, '').split(';').slice(0, 4).join(';'), prodotti: catalogoVero?.products.length ?? null, stato: await d.locator('[data-esporta-stato]').innerText() };
  await d.locator('.il-close').click(); await attesa(400);

  // Andata e ritorno con i dati veri: solo l'anteprima, poi la finestra si chiude senza importare.
  await page.locator('input.il-file').setInputFiles({ name: dl?.suggestedFilename() ?? 'catalogo.csv', mimeType: 'text/csv', buffer: Buffer.from(testo) });
  await d.waitFor(); await attesa(1500);
  esito.anteprima = await d.locator('.il-preview').innerText().catch(() => '');
  esito.importabile = !(await d.locator('[data-run]').isDisabled().catch(() => true));
  // «Aggiorna» spuntato solo per l'anteprima delle differenze: quante schede cambierebbero (nessuna, se il file torna uguale).
  await d.locator('[data-update]').check(); await attesa(600);
  esito.differenze = (await d.locator('.il-preview p').first().innerText().catch(() => '')).trim();
  await d.locator('.il-close').click(); await attesa(400);
  return { esito, fermate, letture: [...new Set(letture)].filter(x => /ishtar|catalogo/.test(x)), errori };
}
