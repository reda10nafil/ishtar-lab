// Piani, ticket 06 (25/12/2026, CAT-05): modifiche in blocco con il catalogo vero, in sola lettura. Ogni richiesta che
// non è GET viene fermata qui e registrata, quindi al server non arriva nessuna scrittura: i prezzi dimostrativi veri si
// confermano solo se lo decide il titolare. Prova: filtro «Prezzi da confermare» con i prodotti veri che lo sono, tutti
// scelti con la spunta in testa, finestra di conferma con una riga per prodotto e il prezzo che ha adesso; anteprima di
// «Stato → Attivo» (i dimostrativi da confermare restano com'erano, con il motivo) e di un prezzo −10% ai centesimi;
// storico delle modifiche in blocco letto dal server. Le finestre si chiudono senza applicare.
// Lancio: node tools/prove-schermo/esegui.mjs reale tools/prove-schermo/prova-blocco-reale.js
async (page) => {
  const errori = [], fermate = [];
  page.on('pageerror', e => errori.push(String(e).slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error') errori.push(m.text().slice(0, 200)); });
  await page.context().route('**/api/**', async r => {
    const q = r.request();
    if (q.method() === 'GET') return r.continue();
    fermate.push(`${q.method()} ${new URL(q.url()).pathname}`);
    return r.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'fermata dalla prova' }) });
  });
  const attesa = ms => page.waitForTimeout(ms), d = page.locator('dialog.il-dialog'), barra = page.locator('.il-blocco');
  const vero = await (await page.request.get('http://127.0.0.1:4273/api/catalogo', { headers: { 'X-Ishtar-Local': '1' } })).json();
  const daConfermare = vero.products.filter(p => p.verifica?.prezzo?.vero === false || p.verifica?.costo?.vero === false);
  await page.goto('about:blank'); await page.goto('http://127.0.0.1:4273/ishtar-lab/#/products/catalogue');
  await page.evaluate(() => localStorage.setItem('ishtar:modalita-dati', 'reale')); await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelectorAll('.ptile').length > 5, null, { timeout: 20000 }).catch(() => {}); await attesa(800);
  const esito = { prodotti: vero.products.length, daConfermare: daConfermare.length };
  const filtro = page.locator('.toolbar__end').getByRole('button', { name: 'Prezzi da confermare', exact: true });
  esito.filtro = await filtro.count();
  if (esito.filtro) {
    await filtro.click(); await attesa(500);
    esito.tessere = await page.locator('.ptile').count();
    await page.locator('.toolbar__end').getByRole('button', { name: 'Elenco' }).first().click(); await attesa(600);
    await page.getByRole('checkbox', { name: 'Seleziona tutti i prodotti mostrati' }).click(); await attesa(300);
    esito.barra = await barra.innerText();
    // Conferma dei prezzi: solo l'anteprima.
    await barra.getByRole('button', { name: /^Conferma prezzi/ }).click(); await d.waitFor(); await attesa(1000);
    const righe = await d.locator('[data-anteprima] tbody tr').allInnerTexts();
    esito.conferma = { titolo: await d.locator('h2').innerText(), righe: righe.length, bottone: await d.locator('[data-applica]').innerText(),
      // Ogni prodotto vero compare con il suo nome e il prezzo che ha adesso.
      tutti: daConfermare.every(p => righe.some(t => t.includes(p.name) && t.includes(p.sku))) };
    await d.locator('.il-close').click(); await attesa(400);
    // Stato → Attivo e prezzo −10% sugli stessi prodotti: anteprime, niente di applicato.
    await barra.getByRole('button', { name: 'Modifica in blocco' }).click(); await d.waitFor(); await attesa(1000);
    await d.locator('[data-azione]').selectOption('stato'); await d.locator('[data-valore]').selectOption('active'); await attesa(300);
    const stato = await d.locator('[data-anteprima] tbody tr').allInnerTexts();
    esito.stato = { righe: stato.length, saltatiConMotivo: stato.filter(t => /prezzo dimostrativo da confermare prima di pubblicare/.test(t)).length,
      attesi: daConfermare.filter(p => p.demo && p.verifica?.prezzo?.vero === false && p.status !== 'active').length, conteggio: await d.locator('[data-anteprima] p').first().innerText() };
    await d.locator('[data-azione]').selectOption('prezzo'); await d.locator('[data-modo]').selectOption('diminuisci'); await d.locator('[data-valore]').fill('10'); await attesa(300);
    const prezzo = await d.locator('[data-anteprima] tbody tr').allInnerTexts(), euro = v => new Intl.NumberFormat('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' }).format(v);
    esito.prezzo = { righe: prezzo.length, esempio: prezzo[0], centesimi: daConfermare.filter(p => p.price > 0).every(p => prezzo.some(t => t.includes(p.sku) && t.includes(euro(Math.round(p.price * (1 - 10 / 100) * 100) / 100)))) };
    await d.locator('.il-close').click(); await attesa(400);
    await page.getByRole('button', { name: 'Annulla selezione' }).click(); await attesa(300);
  }
  // Storico letto dal server.
  await page.locator('.phead').getByRole('button', { name: 'Importa ed esporta' }).click(); await d.waitFor(); await attesa(1500);
  esito.storico = await d.locator('[data-blocchi]').innerText();
  await d.locator('.il-close').click(); await attesa(400);
  return { esito, fermate, errori };
}
