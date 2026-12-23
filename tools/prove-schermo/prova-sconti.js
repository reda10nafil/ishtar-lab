// Ticket 19 (23/12/2026): i gesti nuovi di Sconti e Campagne a 1440 in italiano, prima nella demo poi in «Dati reali» con un
// codice, un ordine e due campagne serviti dalla prova (id con «t19»). Circa 50 secondi. Niente si scrive: ogni richiesta che
// non è GET si ferma qui e il suo corpo si riporta in esito.inviati. Il pannello deve già essere su «Dati demo»; alla fine
// resta su «Dati reali». Uso: browser_run_code_unsafe con filename.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', USCITA = 'outputs/riferimento-t19/nostro/reale-it', G = 864e5;
  const vista = page.viewportSize(), contesto = page.context(), errori = [], inviati = [], esito = { demo: {}, reale: {} };
  const suErrore = e => errori.push('pageerror: ' + e.message);
  const suConsole = m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(`${m.type()}: ${m.text()}`.slice(0, 200)); };
  const json = (route, dati) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(dati) });
  const iso = giorni => new Date(Date.now() - giorni * G).toISOString();
  const codice = { id: 'promo_t19', codice: 'PROVAT19', descrizione: 'Prova', tipo: 'percentuale', valore: 10, minimo: 30, limite_usi: 50, usi: 1, inizio: iso(20), fine: iso(-9), stato: 'attivo', prodotti: 0, azienda: null, proposta_id: null, creato_il: iso(20) };
  const campagna = (id, altro) => ({ id, nome: 'Prova inviata', canale: 'email', oggetto: 'Oggetto', testo: 'Ciao, testo di prova.', pubblico: 'tutti', stato: 'inviata', programmata_il: null, avviata_il: iso(5), conclusa_il: iso(5), destinatari: 1, inviati: 1, falliti: 0, pubblico_ora: 1, misure: {}, dimostrativa: false, codice: 'PROVAT19', budget_centesimi: 4500, fine_il: iso(-5), created_at: iso(6), updated_at: iso(5), ...altro });
  // Un codice che parte fra cinque giorni: nella tabella deve dire «Programmato», non «Attivo».
  const futuro = { ...codice, id: 'promo_t19_f', codice: 'PROVAT19F', usi: 0, inizio: iso(-5), fine: null, stato: 'programmato' };
  const scena = { attiva: false, codici: [codice, futuro], campagne: [campagna('camp_t19_1'), campagna('camp_t19_2', { nome: 'Prova bozza', stato: 'bozza', avviata_il: null, conclusa_il: null, codice: null, budget_centesimi: null, fine_il: null })] };
  const ordine = { id: 'order_t19_1', numero: 9001, creato_il: iso(2), canale: 'online', righe: [{ id: 'riga_t19', prodotto_id: 'x', sku: 'T19', titolo: 'Prova', quantita: 1, prezzo: 100, spedite: 1, in_reso: 0, rese: 0 }], importi: { articoli: 100, totale: 95, spedizione: 5, sconti: 10, tasse: 0 }, totale: 95, codici: [{ codice: 'PROVAT19', importo: 10 }], pagamento: 'captured', evasione: 'delivered', consegna: [], cronologia: [{ quando: iso(2), titolo: 'Ordine ricevuto' }], pagamenti: [{ importo: 95, incassato_il: iso(2), rimborsi: [] }], resi: [], azioni: { annulla: false } };
  const rotta = async route => {
    const r = route.request(), via = new URL(r.url()).pathname;
    if (r.method() !== 'GET') {
      inviati.push(`${r.method()} ${via} ${r.postData() ?? ''}`.slice(0, 420));
      if (scena.attiva && via === '/api/m/sconti/codici') { const b = r.postDataJSON(); const nuovo = { ...codice, ...b, id: 'promo_t19_n', usi: 0, stato: 'attivo' }; scena.codici.push(nuovo); return json(route, { codice: nuovo }); }
      if (scena.attiva && via === '/api/m/marketing/campagne') { const nuova = campagna('camp_t19_n', { stato: 'bozza', avviata_il: null, conclusa_il: null, ...r.postDataJSON() }); scena.campagne.push(nuova); return json(route, { campagna: nuova }); }
      if (scena.attiva && via.endsWith('/offerta')) { const c = scena.campagne.find(x => via.includes(`/${x.id}/`)); Object.assign(c, r.postDataJSON()); return json(route, { campagna: c }); }
      return route.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"fermata dalla prova"}' });
    }
    if (!scena.attiva) return route.continue();
    if (via === '/api/m/sconti/codici') return json(route, { codici: scena.codici, conteggio: scena.codici.length });
    if (via === '/api/m/marketing/campagne') return json(route, { campagne: scena.campagne });
    if (via === '/api/m/ordini') return json(route, { ordini: [{ id: ordine.id, numero: ordine.numero, annullato: false, pagamento: ordine.pagamento }] });
    if (via === '/api/m/ordini/bozze') return json(route, { bozze: [] });
    if (via === '/api/m/ordini/resi') return json(route, { resi: [] });
    if (via === `/api/m/ordini/${ordine.id}`) return json(route, { ordine });
    return route.continue();
  };
  const apri = async (via, sel, reale) => {
    await page.goto('about:blank'); await page.goto(BASE + '#' + via, { waitUntil: 'domcontentloaded' });
    if (reale) await page.waitForFunction(() => window.IshtarModuli?.reali?.size >= 20, null, { timeout: 60000 });
    await page.waitForSelector(sel, { timeout: 15000 }); await page.waitForTimeout(1500);
  };
  const righe = sel => page.evaluate(s => [...document.querySelectorAll(s)].map(e => e.innerText.replace(/\s+/g, ' ').trim()), sel);
  const avviso = () => page.evaluate(() => [...document.querySelectorAll('.toast')].map(e => e.innerText.replace(/\s+/g, ' ').trim()).pop() ?? null);
  const dlg = page.locator('[role="dialog"], [role="alertdialog"]').last();
  const chiuso = () => page.waitForSelector('[role="dialog"] form', { state: 'detached', timeout: 6000 }).then(() => true, () => false);
  const nuovoCodice = async nome => {
    await page.locator('.phead .btn--primary, .view .btn--primary.magnetic').first().click(); await page.waitForSelector('[role="dialog"] form');
    const c = dlg.locator('input'), s = dlg.locator('select');
    await c.nth(0).fill(nome); await c.nth(1).fill('150'); await c.nth(3).fill('abc'); await dlg.locator('button[type="submit"]').click(); await page.waitForTimeout(500);
    const sbagli = await righe('[role="dialog"] [role="alert"]');
    await c.nth(1).fill('12,5'); await c.nth(3).fill('29,90'); await s.nth(1).selectOption('7'); await c.nth(4).fill('Nota di prova');
    await dlg.locator('button[type="submit"]').click(); return [sbagli, await chiuso()];
  };
  const nuovaCampagna = async (nome, codiceScelto) => {
    await page.locator('.phead .btn--primary, .view .btn--primary.magnetic').first().click(); await page.waitForSelector('[role="dialog"] form');
    const s = dlg.locator('select'), offerti = await s.nth(2).locator('option').allInnerTexts();
    await dlg.locator('input').nth(0).fill(nome); await s.nth(2).selectOption(codiceScelto); await dlg.locator('input[inputmode="decimal"]').fill('80'); await s.nth(3).selectOption('14');
    await dlg.locator('button[type="submit"]').click(); return [offerti, await chiuso()];
  };
  const scheda = nome => page.evaluate(n => [...document.querySelectorAll('.camp')].find(e => e.innerText.includes(n))?.innerText.replace(/\s+/g, ' ') ?? null, nome);
  const filtri = () => righe('.view .seg button').then(x => x.slice(-4));
  const termina = async nome => { await page.locator('.camp', { hasText: nome }).getByRole('button', { name: 'Termina ora' }).click(); await page.waitForTimeout(600); const testo = await dlg.innerText(); await dlg.locator('button').last().click(); await page.waitForTimeout(900); return testo.replace(/\s+/g, ' '); };
  let alias = null;
  page.on('pageerror', suErrore); page.on('console', suConsole); await contesto.route('**/api/**', rotta);
  try {
    if (await page.evaluate(() => IshtarModuli.modalita) !== 'demo') return { errore: 'il pannello non è sui Dati demo' };
    await page.setViewportSize({ width: 1440, height: 900 });
    alias = await page.evaluate(() => localStorage.getItem('ishtar:alias-id'));
    const d = esito.demo;
    await apri('/discounts/codes', '.il-off__tabella tbody tr');
    d.nuovo = await nuovoCodice('PROVADEMO'); await page.waitForTimeout(900); d.avviso = await avviso(); d.riga = (await righe('.il-off__tabella tbody tr')).find(x => x.includes('PROVADEMO'));
    await page.getByRole('radio', { name: 'In pausa e scaduti' }).or(page.getByRole('button', { name: 'In pausa e scaduti' })).or(page.getByRole('tab', { name: 'In pausa e scaduti' })).first().click(); await page.waitForTimeout(900);
    d.spenti = await righe('.il-off__tabella tbody tr');
    await page.locator('.il-off__tabella tbody tr', { hasText: 'SUMMERSALT' }).locator('[role="switch"], input[type="checkbox"], .switch').first().click({ force: true }); await page.waitForTimeout(600); d.riaccesso = await avviso();
    await apri('/marketing/campaigns', '.camp');
    d.filtri = await filtri(); d.campagna = await nuovaCampagna('Prova demo', 'AUTUMN15'); await page.waitForTimeout(900); d.scheda = await scheda('Prova demo');
    d.conferma = await termina('The Autumn Edit'); d.terminata = await scheda('The Autumn Edit'); d.dopo = await filtri(); d.avvisoFine = await avviso();
    await page.locator('.camp', { hasText: 'Summer Salt sale' }).getByRole('button', { name: 'Duplica' }).click(); await page.waitForTimeout(900);
    d.copia = await page.evaluate(() => [...document.querySelectorAll('.camp')].map(e => e.innerText.replace(/\s+/g, ' ')).find(t => /Summer Salt sale/.test(t) && /Bozza/.test(t)));
    await page.evaluate(() => { location.hash = '#/home'; }); await page.waitForTimeout(1500);
    d.registro = await page.evaluate(async () => [(await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt.log.slice(0, 1).map(x => JSON.stringify(x).slice(0, 160)), [...document.querySelectorAll('.view *')].filter(e => !e.children.length || e.matches('p, small, li')).map(e => e.innerText?.replace(/\s+/g, ' ')).filter(t => /in anticipo|programmato la campagna|creato il codice/.test(t ?? '')).slice(0, 4)]);
    // Dati reali: prima vuoti com'è il database, poi con la scena.
    await page.evaluate(() => IshtarModuli.imposta('reale')); await page.waitForTimeout(1500); inviati.push('— reale —');
    const r = esito.reale;
    await apri('/discounts/codes', '.ostat', true); r.vuotoCodici = [await righe('.ostat'), await righe('.view section.card')]; await page.screenshot({ path: `${USCITA}/codici-1440.png` });
    await apri('/marketing/campaigns', '.kpi', true); r.vuotoCampagne = [await righe('.kpi'), await filtri(), await righe('.view .card').then(x => x.slice(-2))]; await page.screenshot({ path: `${USCITA}/campagne-1440.png`, fullPage: true });
    scena.attiva = true;
    await apri('/discounts/codes', '.il-off__tabella tbody tr', true); r.riquadri = await righe('.ostat'); r.righe = await righe('.il-off__tabella tbody tr'); r.nuovo = await nuovoCodice('NUOVOT19'); await page.waitForTimeout(1800); r.avviso = await avviso(); r.dopo = await righe('.il-off__tabella tbody tr');
    await apri('/marketing/campaigns', '.camp', true); r.kpi = await righe('.kpi'); r.inviata = await scheda('Prova inviata');
    r.campagna = await nuovaCampagna('Prova nuova', 'PROVAT19'); await page.waitForTimeout(1800); r.nuovaScheda = await scheda('Prova nuova'); r.avvisoCampagna = await avviso();
    r.conferma = await termina('Prova inviata'); await page.waitForTimeout(900); r.terminata = await scheda('Prova inviata');
  } catch (e) { esito.eccezione = String(e).slice(0, 500); } finally {
    page.off('pageerror', suErrore); page.off('console', suConsole);
    await page.goto('about:blank'); await contesto.unroute('**/api/**', rotta);
    await page.goto(BASE + '#/discounts/codes', { waitUntil: 'domcontentloaded' });
    // Restano le modifiche della demo: si tolgono da «Ripristina» o ripartendo dalla copia. Gli id della prova si levano qui.
    await page.evaluate(v => (v ? localStorage.setItem('ishtar:alias-id', v) : localStorage.removeItem('ishtar:alias-id')), alias);
    if (vista) await page.setViewportSize(vista);
  }
  return { ...esito, inviati, errori: [...new Set(errori)] };
}
