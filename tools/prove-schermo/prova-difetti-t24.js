// Ticket 24 (23/12/2026): i difetti generali provati con i gesti, in «Dati demo». Ogni controllo è [nome, passato, letto]:
// rimborsi sotto il totale, distinta stampata (con foto del foglio), prezzo e tariffe con la virgola, ordine della ricerca
// rapida, nuovo cliente senza città né consenso già dati, Esc su una finestra sopra una scheda, scheda aperta mentre si passa
// ai «Dati reali» (prima la pagina restava bianca). Ogni scrittura verso /api è fermata. Circa 50 secondi.
// Uso: node tools/prove-schermo/esegui.mjs demo tools/prove-schermo/prova-difetti-t24.js
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/#/', prove = [], errori = [], KIT = '/ishtar-lab/assets/kit-BLRx7j0_.js';
  const prova = (nome, passato, letto) => prove.push([nome, Boolean(passato), letto]);
  await page.context().route('**/api/**', r => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  page.on('pageerror', e => errori.push('pageerror: ' + e.message.slice(0, 200)));
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) errori.push(m.text().slice(0, 160)); });
  await page.addInitScript(() => { window.print = () => { window.__stampe = (window.__stampe || 0) + 1; }; });
  const vai = async v => { await page.goto('about:blank'); await page.goto(BASE + v); await page.waitForTimeout(1800); };
  const testo = s => page.evaluate(q => document.querySelector(q)?.innerText.replace(/\s+/g, ' ').trim() ?? null, s);
  const stato = f => page.evaluate(`import('${KIT}').then(({ wt }) => (${f})(wt))`);

  await vai('orders/all/4138');
  const totali = await testo('.drawer .totals');
  prova('ordine rimborsato: totale, rimborso, resto', /Totale 16,50 € Rimborsato \(R-219\) −12,00 € Resta dopo i rimborsi 4,50 €/.test(totali), totali);
  await page.getByRole('button', { name: 'Distinta' }).click();
  await page.emulateMedia({ media: 'print' }); await page.waitForTimeout(300);
  const foglio = await testo('.il-fat-stampa');
  prova('distinta: una stampa, senza prezzi', await page.evaluate(() => window.__stampe) === 1 && /#4138/.test(foglio) && /× 1/.test(foglio) && !/€/.test(foglio), foglio);
  await page.screenshot({ path: 'outputs/riferimento-t24/dopo/it/distinta-stampata.png' });
  await page.emulateMedia({ media: null }); await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  prova('distinta: dopo la stampa non resta niente', !(await testo('.il-fat-stampa')) && !(await page.evaluate(() => document.documentElement.classList.contains('il-stampa'))));

  await vai('settings/shipping');
  const tariffa = page.locator('.money-in input').first();
  await tariffa.fill('5,75'); await tariffa.blur(); await page.waitForTimeout(300);
  const sped = [await stato('s => s.settings.flat'), await tariffa.inputValue()];
  prova('tariffa «5,75»', sped[0] === 5.75 && sped[1] === '5,75', sped);
  await tariffa.fill('abc'); await tariffa.blur(); prova('tariffa non valida: torna com’era', await tariffa.inputValue() === '5,75', await tariffa.inputValue());

  await vai('products/catalogue');
  const pid = await stato('s => s.products.find(p => p.price % 1).id');
  await vai(`products/catalogue/${pid}`);
  const prezzo = page.getByLabel('Prezzo in euro');
  await prezzo.fill('31,45'); await prezzo.press('Enter'); await page.waitForTimeout(500);
  const letto = [await stato(`s => s.products.find(p => p.id === '${pid}').price`), await prezzo.inputValue()];
  prova('prezzo «31,45»', letto[0] === 31.45 && letto[1] === '31,45', letto);

  await vai('home');
  await page.keyboard.press('Control+k'); await page.waitForTimeout(500);
  const cerca = await testo('[class*="finder"]');
  const ordine = ['Panoramica', 'Ordini', 'Prodotti', 'Clienti', 'Analisi', 'Finanze', 'Fatture', 'Sconti', 'Chat', 'Marketing', 'App', 'Canali di vendita'].map(x => cerca.toUpperCase().indexOf(x.toUpperCase(), cerca.toUpperCase().indexOf('VAI A')));
  prova('ricerca rapida: ordine del menu', ordine.every((x, i) => x > 0 && (!i || x > ordine[i - 1])), ordine);
  await page.keyboard.press('Escape');

  await vai('customers/people');
  await page.getByRole('button', { name: 'Aggiungi cliente' }).first().click(); await page.waitForTimeout(700);
  const nuovo = await page.evaluate(() => { const f = [...document.querySelectorAll('form')].find(x => x.querySelector('input[type=email]')); return [...f.querySelectorAll('input, select')].map(e => e.value); });
  prova('nuovo cliente: niente città né consenso già scritti', nuovo.join('|') === '|||n', nuovo);

  const reso = await stato('s => s.returns.find(r => r.step === 1)?.id');
  await vai(`orders/returns/${reso}`);
  await page.locator('.drawer').getByRole('button', { name: 'Segna ricevuto' }).click(); await page.waitForTimeout(700);
  const aperta = await page.locator('dialog[open]').count();
  await page.keyboard.press('Escape'); await page.waitForTimeout(700);
  const dopoEsc = [aperta, await page.locator('dialog[open]').count(), await page.locator('.drawer').count()];
  prova('Esc chiude la finestra e lascia la scheda', dopoEsc.join() === '1,0,1', dopoEsc);

  for (const via of ['orders/all/4138', 'customers/people/c100', 'customers/people/w-pebble', 'orders/returns/R-219', 'products/catalogue/' + pid]) {
    await page.evaluate(() => IshtarModuli.imposta('demo')); await page.waitForTimeout(1300);
    await vai(via);
    const prima = await page.locator('.drawer').count();
    await page.evaluate(() => IshtarModuli.imposta('reale')); await page.waitForTimeout(1500);
    const vista = await page.evaluate(() => document.querySelector('.view')?.innerText.length ?? 0);
    // Il prodotto è lo stesso nelle due modalità; le altre voci sono della demo e devono dirsi sparite.
    const detta = via.startsWith('products') || /non è più/.test(await testo('.drawer .muted') ?? '') || await page.locator('.drawer', { hasText: 'non è più' }).count() === 1;
    prova(`cambio ai dati reali con ${via} aperta`, prima === 1 && vista > 100 && detta, [prima, vista, (await testo('.drawer .muted'))?.slice(0, 60)]);
  }
  return { passate: prove.filter(p => p[1]).length, su: prove.length, fallite: prove.filter(p => !p[1]), letture: Object.fromEntries(prove.map(p => [p[0], p[2]])), errori: [...new Set(errori)] };
}
