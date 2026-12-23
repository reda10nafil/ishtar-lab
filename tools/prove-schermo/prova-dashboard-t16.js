// Ticket 16 (23/12/2026): le funzioni nuove della Dashboard nella demo, a 1440 in italiano. Circa 40 secondi. Apre un
// ordine dalla tabella «Ultimi ordini», imballa il primo della coda, riordina un prodotto quasi finito, controlla che la
// barra in alto e «Adesso» dicano lo stesso numero, poi in Impostazioni › Negozio prova l'obiettivo del mese: zero
// (rifiutato), 24.000 (Dashboard e menu lo seguono), vuoto (si salva, la scheda manda a impostarlo). Il pannello deve già
// essere su «Dati demo». ATTENZIONE: il catalogo della demo è quello vero («Riordina» scrive le quantità in arrivo nel
// database), quindi ogni richiesta che non è GET si ferma qui: al catalogo si risponde come farebbe il server, senza
// arrivarci, il resto riceve 403. Alla fine la memoria del browser torna com'era (esito.ripristino).
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', esito = {}, errori = [], scritture = [];
  const vista = page.viewportSize();
  const suErrore = e => errori.push('pageerror: ' + e.message);
  const suConsole = m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(`${m.type()}: ${m.text()}`.slice(0, 200)); };
  const rotta = async route => {
    const r = route.request(), via = new URL(r.url()).pathname;
    if (r.method() === 'GET') return route.continue();
    scritture.push(`fermata: ${r.method()} ${via}`);
    const m = via === '/api/catalogo' && r.postDataJSON()?.modifica;
    if (!m) return route.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"fermata dalla prova"}' });
    const p = (await (await page.request.get(r.url(), { headers: { 'X-Ishtar-Local': '1' } })).json()).products.find(x => x.id === m.id);
    for (const x of m.movimenti) { p.incoming += x.in_arrivo; p.stock += x.differenza; }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ product: p }) });
  };
  const apri = async (via, sel) => { await page.goto('about:blank'); await page.goto(BASE + '#' + via, { waitUntil: 'domcontentloaded' }); await page.waitForSelector(sel, { timeout: 20000 }); await page.waitForTimeout(1500); };
  const testo = s => page.evaluate(q => document.querySelector(q)?.innerText.replace(/\s+/g, ' ').trim() ?? null, s);
  const avvisi = () => page.evaluate(() => [...document.querySelectorAll('.toast, [role="status"]')].map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));
  const memoria = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  await apri('/home', '.il-cr__ultimi');
  if (await page.evaluate(() => IshtarModuli.modalita) !== 'demo') return { errore: 'il pannello non è su Dati demo' };
  const prima = await memoria();
  page.on('pageerror', suErrore); page.on('console', suConsole); await page.context().route('**/api/**', rotta);
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => localStorage.setItem('ishtar:lingua', 'it'));
    await apri('/home', '.il-cr__ultimi');
    esito.presenti = await page.evaluate(() => [document.querySelector('.top a.live')?.innerText.trim(), document.querySelector('.live-pane__num')?.innerText.trim()]);
    // Riga e collegamento della tabella aprono lo stesso ordine; Esc chiude.
    const righe = page.locator('.il-cr__ultimi tbody tr');
    esito.righe = await righe.count();
    await righe.nth(1).locator('td').nth(3).click(); await page.waitForTimeout(900);
    esito.apreRiga = { hash: await page.evaluate(() => location.hash), pannello: (await testo('[role="dialog"]'))?.slice(0, 60) };
    await page.keyboard.press('Escape'); await page.waitForTimeout(700);
    await righe.nth(0).locator('a.oid').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(900);
    esito.apreTastiera = { hash: await page.evaluate(() => location.hash), pannello: (await testo('[role="dialog"]'))?.slice(0, 60) };
    await page.keyboard.press('Escape'); await page.waitForTimeout(700);
    // Coda: «Imballato» sul primo ordine; i conti di sottotitolo e testata scendono insieme.
    const coda = async () => ({ testo: await testo('.queue .chead p'), testata: await testo('.home .phead p, .phead p'), prima: await page.evaluate(() => document.querySelector('.queue .queue__row, .queue li, .queue [class*="queue__"]')?.innerText.replace(/\s+/g, ' ').slice(0, 90)) });
    esito.codaPrima = await coda();
    await page.locator('.queue button', { hasText: 'Imballato' }).first().click(); await page.waitForTimeout(1600);
    esito.codaDopo = await coda(); esito.avvisoCoda = await avvisi();
    // Quasi finiti: «Riordina».
    esito.bassiPrima = await testo('.low__row');
    await page.locator('.low button').first().click(); await page.waitForTimeout(900);
    esito.bassiDopo = await testo('.low__row'); esito.avvisoBassi = await avvisi(); esito.attivita = await testo('.feed li, .feed__row, .feed [class*="feed__"]');
    // Ordine di «Quasi finiti»: la lettura del catalogo risponde quattro prodotti attivi sotto la soglia e uno sopra.
    const scorte = [[4, 5], [0, 5], [9, 5], [2, 10], [3, 5]];
    const catalogo = async route => {
      if (route.request().method() !== 'GET') return route.fallback();
      const d = await (await route.fetch()).json();
      d.products.forEach((p, i) => { p.status = i < scorte.length ? 'active' : 'draft'; if (scorte[i]) [p.stock, p.reorder] = scorte[i]; p.incoming = 0; });
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
    };
    await page.context().route('**/api/catalogo', catalogo);
    await apri('/home', '.il-cr__ultimi'); await page.waitForTimeout(1200);
    esito.ordineBassi = await page.evaluate(() => [...document.querySelectorAll('.low__row')].map(e => e.querySelector('small').innerText));
    await page.locator('.card.low').screenshot({ path: 'outputs/riferimento-t16/nostro/it/quasi-finiti-1440.png' });
    await page.context().unroute('**/api/catalogo', catalogo);
    // Impostazioni › Negozio.
    const campo = () => page.locator('.field', { hasText: 'Obiettivo' }).first();
    const salva = async v => {
      await apri('/settings/store', '.field');
      const letto = await campo().locator('input').inputValue();
      await campo().locator('input').fill(v); await page.waitForTimeout(250);
      const nota = (await campo().locator('small').innerText()).trim();
      await page.locator('button', { hasText: /^Salva/ }).first().click(); await page.waitForTimeout(900);
      const r = { letto, nota, dopo: (await campo().locator('small').innerText()).trim(), rifiutato: await campo().locator('input').getAttribute('aria-invalid'), avviso: await avvisi() };
      await page.waitForTimeout(400);
      await apri('/home', '.il-cr__ultimi'); await page.waitForTimeout(900);
      return { ...r, scheda: await testo('.il-cr__obiettivo'), matita: await page.evaluate(() => document.querySelector('.il-cr__obiettivo a')?.getAttribute('href')), menu: await testo('.side .goal') };
    };
    esito.zero = await salva('0'); esito.mese = await salva('24.000'); esito.vuoto = await salva('');
    await page.screenshot({ path: 'outputs/riferimento-t16/nostro/it/home-senza-obiettivo-1440.png' });
    await apri('/settings/store', '.field');
    await page.screenshot({ path: 'outputs/riferimento-t16/nostro/it/impostazioni-obiettivo-1440.png' });
  } catch (e) { esito.eccezione = String(e).slice(0, 400); } finally {
    page.off('pageerror', suErrore); page.off('console', suConsole); await page.context().unroute('**/api/**', rotta);
    await page.goto(BASE + 'moduli/moduli.css'); // pagina senza il pannello: niente riscrive la memoria mentre la rimetto
    await page.evaluate(v => { localStorage.clear(); for (const [k, x] of JSON.parse(v)) localStorage.setItem(k, x); }, prima);
    esito.ripristino = (await memoria()) === prima;
    if (vista) await page.setViewportSize(vista);
    await apri('/home', '.il-cr__ultimi');
  }
  return { ...esito, scritture, errori: [...new Set(errori)] };
}
