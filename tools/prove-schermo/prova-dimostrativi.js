// Piani, ticket 04 (24/12/2026): dati dimostrativi e campi del catalogo nelle finestre vere del pannello, con un catalogo
// inventato che tiene lo stato nel browser (al server e al database non arriva niente). Prezzo da confermare e conferma
// nella scheda, controlli dei campi (composizione, limiti dei numeri), modelli per categoria in «Personalizza campi» e
// riquadro «Valore al costo» dell'Inventario senza gli importi da confermare.
// Lancio: node tools/prove-schermo/esegui.mjs reale tools/prove-schermo/prova-dimostrativi.js
// La parte del server (blocco della pubblicazione, conferma con 412, controlli) è provata da backend/infra/prova-resi.mjs dimostrativi.
async (page) => {
  const { pathToFileURL } = await import('node:url'), { resolve } = await import('node:path');
  const { catalogoFinto } = await import(pathToFileURL(resolve('tools/prove-schermo/catalogo-finto.mjs')).href);
  const superati = [], falliti = [], errori = [], inattese = [], inviati = [];
  const prova = (nome, vero, letto) => { if (vero) superati.push(nome); else falliti.push([nome, letto ?? null]); };
  const voce = vero => ({ vero, da: vero ? 'prova@esempio.it' : null, quando: vero ? '2026-12-24T09:00:00.000Z' : null });
  const c = catalogoFinto();
  // Tutti dimostrativi da confermare, tranne il secondo (già confermato).
  for (const [i, p] of c.products.entries()) p.verifica = { prezzo: voce(i === 1), costo: voce(i === 1) };
  // Il terzo non ha costo: la lettura vera lo manda come 0 con il costo «vero» (niente da confermare).
  Object.assign(c.products[2], { cost: 0, verifica: { prezzo: voce(false), costo: { vero: true, da: null, quando: null } } });
  // Il quarto ha il prezzo confermato e il costo no (costo cambiato dopo la conferma): resta da confermare il costo.
  c.products[3].verifica = { prezzo: voce(true), costo: voce(false) };
  c.fields = c.fields.map(f => (f.id === 'larghezza_cm' ? { ...f, unit: 'cm', min: 1, max: 150 } : f));
  c.fields.push({ id: 'composizione_percentuale', type: 'composition', label: 'Composizione (%)', options: [], category: '', required: false });
  c.modelli = [{ categoria: 'Borse', campi: [
    { id: 'marchio', label: 'Marchio', type: 'text', category: '', required: false, options: [], alias: ['Brand'] },
    { id: 'composizione_percentuale', label: 'Composizione (%)', type: 'composition', category: '', required: false, options: [], alias: [] },
    { id: 'stagione', label: 'Stagione', type: 'select', category: '', required: false, options: ['Primavera/Estate', 'Autunno/Inverno'], alias: [] },
    { id: 'larghezza_cm', label: 'Larghezza (cm)', type: 'number', category: 'Borse', required: false, options: [], unit: 'cm', min: 1, max: 150 },
    { id: 'altezza_borse_cm', label: 'Altezza (cm)', type: 'number', category: 'Borse', required: false, options: [], unit: 'cm', min: 1, max: 150 },
  ] }];
  page.on('pageerror', e => errori.push(String(e).slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error') errori.push(m.text().slice(0, 200)); });
  const json = (r, corpo, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(corpo) });
  await page.context().route('**/api/**', async r => {
    const q = r.request(), via = new URL(q.url()).pathname;
    if (via === '/api/catalogo' && q.method() === 'GET') return json(r, c);
    if (via === '/api/catalogo' && q.method() === 'POST') {
      const corpo = q.postDataJSON(); inviati.push(corpo);
      if (corpo.fields) { c.fields = corpo.fields; return json(r, { fields: c.fields }); }
      if (corpo.conferma) {
        const p = c.products.find(x => x.id === corpo.conferma.id);
        if (p.price !== corpo.conferma.prezzo || (corpo.conferma.costo !== undefined && p.cost !== corpo.conferma.costo)) return json(r, { message: 'Conferma non registrata: il prezzo è stato cambiato altrove (ora 1,00 €). Ricontrollarlo prima di confermare.', conflitti: [] }, 412);
        p.verifica = { prezzo: voce(true), costo: voce(true) };
        return json(r, { ok: true, id: p.id, product: p });
      }
      if (corpo.modifica) {
        const p = c.products.find(x => x.id === corpo.modifica.id);
        for (const [k, v] of Object.entries(corpo.modifica.campi)) p[k] = v.dopo;
        return json(r, { product: p });
      }
    }
    if (q.method() !== 'GET') { inattese.push(`${q.method()} ${via}`); return json(r, { message: 'fermata dalla prova' }, 503); }
    return r.continue();
  });
  const attesa = ms => page.waitForTimeout(ms), d = page.locator('dialog.il-dialog');
  const chiusa = () => d.waitFor({ state: 'hidden', timeout: 6000 }).catch(() => {});
  const errore = () => d.locator('.il-form-error').innerText();
  const scheda = i => d.locator(`[data-tab="${i}"]`).click();
  const apriScheda = async id => {
    await page.evaluate(x => { location.hash = `#/products/catalogue/${x}`; }, id); await attesa(900);
    await page.getByRole('button', { name: /Modifica dettagli, foto e campi|Edit details, photos and fields/ }).first().click(); await d.waitFor();
  };
  await page.goto('about:blank'); await page.goto('http://127.0.0.1:4273/ishtar-lab/#/products/catalogue');
  await page.waitForFunction(() => document.querySelectorAll('.ptile').length > 5, null, { timeout: 15000 }); await attesa(800);

  /* Prezzo da confermare: la scheda lo dice; un prezzo scritto e non salvato non si conferma; poi la conferma. */
  const demo = c.products[0];
  await apriScheda(demo.id);
  const riga = d.locator('[data-verifica]'), conferma = d.locator('[data-conferma]');
  prova('la scheda dice che prezzo e costo sono da confermare', /Prezzo e costo da confermare/.test(await riga.innerText()) && await conferma.isVisible(), await riga.innerText().catch(() => null));
  await scheda(1); await d.locator('[name="price"]').fill('999'); await conferma.click(); await attesa(300);
  prova('prezzo cambiato nella scheda: prima si salva', /Prima salva il prezzo/.test(await errore()) && !inviati.length, await errore());
  await d.locator('[name="price"]').fill(String(demo.price)); await conferma.click(); await attesa(900);
  const inviata = inviati.at(-1)?.conferma;
  prova('conferma inviata con i valori della scheda', inviata?.id === demo.id && inviata.sku === demo.sku && inviata.prezzo === demo.price && inviata.costo === demo.cost, inviata);
  prova('dopo la conferma: chi e quando, niente più pulsante', /Prezzo confermato da prova@esempio\.it/.test(await riga.innerText()) && await conferma.count() === 0, await riga.innerText());
  await d.locator('.il-close').click(); await chiusa();
  await apriScheda(c.products[1].id);
  prova('prodotto già confermato: niente pulsante', await d.locator('[data-conferma]').count() === 0 && /Prezzo confermato/.test(await d.locator('[data-verifica]').innerText()), await d.locator('[data-verifica]').innerText().catch(() => null));
  await d.locator('.il-close').click(); await chiusa();
  await apriScheda(c.products[2].id);
  const soloPrezzo = d.locator('[data-conferma]');
  prova('senza costo: si conferma il solo prezzo', /^Conferma prezzo$/.test((await soloPrezzo.innerText()).trim()) && /^Prezzo da confermare/.test(await d.locator('[data-verifica]').innerText()), await soloPrezzo.innerText().catch(() => null));
  await soloPrezzo.click(); await attesa(800);
  const senzaCosto = inviati.at(-1)?.conferma;
  prova('… inviata senza costo, e accettata', senzaCosto?.id === c.products[2].id && !('costo' in senzaCosto) && await d.locator('[data-conferma]').count() === 0, senzaCosto);
  await d.locator('.il-close').click(); await chiusa();
  await apriScheda(c.products[3].id);
  const soloCosto = d.locator('[data-conferma]');
  prova('prezzo confermato, costo no: la scheda chiede il costo', /^Conferma costo$/.test((await soloCosto.innerText()).trim()) && /^Costo da confermare/.test(await d.locator('[data-verifica]').innerText()), await d.locator('[data-verifica]').innerText().catch(() => null));
  await soloCosto.click(); await attesa(800);
  const costo = inviati.at(-1)?.conferma;
  prova('… inviata con il costo, e accettata', costo?.id === c.products[3].id && costo.costo === c.products[3].cost && await d.locator('[data-conferma]').count() === 0, costo);
  await d.locator('.il-close').click(); await chiusa();

  /* Controlli dei campi: composizione che non fa 100, numero oltre il massimo, poi il salvataggio. */
  const borsa = c.products.find(p => p.category === 'Borse'); await apriScheda(borsa.id); await scheda(3);
  const composizione = d.locator('[name="custom_composizione_percentuale"]'), larghezza = d.locator('[name="custom_larghezza_cm"]');
  prova('limiti e unità nel campo numero', await larghezza.getAttribute('max') === '150' && await larghezza.getAttribute('min') === '1', [await larghezza.getAttribute('min'), await larghezza.getAttribute('max')]);
  prova('esempio nella composizione', /80% Lana/.test(await composizione.getAttribute('placeholder') ?? ''), await composizione.getAttribute('placeholder'));
  const prima = inviati.length;
  await composizione.fill('80% Lana'); await d.locator('[type=submit]').click(); await attesa(300);
  prova('composizione al 80%: non salva e lo dice', /le percentuali fanno 80%, non 100%/.test(await errore()) && inviati.length === prima && await d.locator('[data-panel="3"]').isVisible(), await errore());
  await composizione.fill('80% Lana, 20% Seta'); await larghezza.fill('200'); await d.locator('[type=submit]').click(); await attesa(300);
  prova('larghezza oltre il massimo: il modulo non parte', inviati.length === prima && await larghezza.evaluate(i => i.validity.rangeOverflow), inviati.length);
  await larghezza.fill('30'); await d.locator('[type=submit]').click(); await chiusa(); await attesa(700);
  const modifica = inviati.at(-1)?.modifica;
  prova('campi validi salvati', modifica?.id === borsa.id && JSON.stringify(modifica.campi).includes('80% Lana, 20% Seta'), modifica);

  /* Personalizza campi: modello per categoria senza doppioni, limiti dei numeri. */
  const bottone = nome => page.locator('.phead').getByRole('button', { name: nome }).first();
  await page.evaluate(() => { location.hash = '#/products/catalogue'; }); await attesa(700);
  await bottone(/Personalizza campi/).click(); await d.waitFor();
  const esito = d.locator('[data-esito-modello]');
  await d.locator('[data-modello]').selectOption('Borse'); await d.locator('[data-aggiungi-modello]').click(); await attesa(200);
  // Marchio, stagione e altezza: composizione e larghezza ci sono già.
  prova('modello Borse: solo i campi che mancano', /3 campi aggiunti per Borse/.test(await esito.innerText()), await esito.innerText());
  await d.locator('[data-aggiungi-modello]').click(); await attesa(200);
  prova('secondo clic: niente doppioni', /ci sono già/.test(await esito.innerText()), await esito.innerText());
  await d.locator('[name="label"]').fill('Peso'); await d.locator('[name="type"]').selectOption('number');
  await d.locator('[name="unit"]').fill('g'); await d.locator('[name="min"]').fill('10'); await d.locator('[name="max"]').fill('5');
  await d.locator('#il-new-field [type=submit]').click(); await attesa(200);
  prova('minimo sopra il massimo: rifiutato', /minimo supera il massimo/i.test(await errore()), await errore());
  await d.locator('[name="max"]').fill('5000'); await d.locator('#il-new-field [type=submit]').click(); await attesa(200);
  const finora = inviati.length; await d.locator('[data-save]').click(); await chiusa(); await attesa(700);
  const campi = inviati.at(-1)?.fields ?? [];
  const peso = campi.find(f => f.label === 'Peso'), nuovi = campi.filter(f => ['marchio', 'stagione', 'altezza_borse_cm'].includes(f.id));
  prova('configurazione salvata: modello senza alias, campi di prima intatti', inviati.length === finora + 1 && nuovi.length === 3 && !campi.some(f => 'alias' in f)
    && campi.filter(f => f.id === 'larghezza_cm').length === 1 && campi.find(f => f.id === 'larghezza_cm').max === 150, campi.map(f => f.id));
  prova('campo numero con unità e limiti', peso?.unit === 'g' && peso.min === 10 && peso.max === 5000 && peso.options.length === 0, peso);

  /* Inventario in «Dati reali»: il valore al costo lascia fuori gli importi da confermare e lo dice. */
  await page.evaluate(() => { location.hash = '#/products/inventory'; }); await attesa(1500);
  const riquadro = page.locator('.ostat', { hasText: /Valore al costo/ }).first();
  const testo = await riquadro.innerText().catch(() => '');
  const daConfermare = c.products.filter(p => p.stock > 0 && p.status !== 'archived' && (p.verifica.prezzo.vero === false || p.verifica.costo.vero === false)).length;
  prova('riquadro «Valore al costo»: quanti sono da confermare', new RegExp(`${daConfermare} da confermare`).test(testo), [testo, daConfermare]);
  return { superati: superati.length, falliti, inviati: inviati.length, conferme: inviati.filter(x => x.conferma).length, inattese, errori };
}
