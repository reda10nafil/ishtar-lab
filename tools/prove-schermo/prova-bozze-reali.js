// Ticket 05 (23/12/2026): Orders › Drafts in «Dati reali» senza toccare il database (che ha 0 bozze). Con page.route la
// GET di /api/m/ordini/bozze riceve due bozze finte (`odr_t05_…`, numeri 901-902): una con un prodotto vero del catalogo
// e una nota, l'altra senza nota e con una riga che non corrisponde a nessun prodotto; nessuna delle due ha un cliente
// (il database ne ha 0) e nei dati reali l'autore è sempre null. Ogni richiesta non GET verso /api/m/ viene fermata con
// 503 e registrata in `inattese`. Controlla in IT e EN: sottotitolo, nessun «da/by» appeso, nessun riquadro di nota vuoto,
// nome del prodotto vuoto (atteso per la riga senza prodotto: va in T24), piede dentro la card, foglio «Converti D-901 in
// ordine» col suo sottotitolo (chiuso con Esc, nulla si salva), poi lo stato vuoto (bozze = []). Alla fine toglie la
// rotta, rilegge i dati veri e conta le bozze rimaste (atteso 0). Lascia il profilo su «Dati reali» e la lingua di prima.
// Uso: browser_run_code_unsafe con filename.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  const USCITA = 'outputs/riferimento-t05/reali';
  const vista = page.viewportSize();
  const linguaPrima = await page.evaluate(() => localStorage.getItem('ishtar:lingua'));
  const errori = [], inattese = [], esito = {};
  page.on('pageerror', e => errori.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errori.push('error: ' + m.text()); });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.clearBrowserCache');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('about:blank');
  await page.goto(BASE + '#/orders/drafts', { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.IshtarModuli.imposta('reale'));
  await page.waitForFunction(() => window.IshtarModuli?.reali?.has?.('orders'), null, { timeout: 20000 });
  const prodotto = await page.evaluate(async () => (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt.products.find(p => p.name)?.name);
  const giorno = 86400000;
  let bozze = [
    { id: 'odr_t05_1', numero: 901, creata_il: new Date(Date.now() - 2 * giorno).toISOString(), cliente_id: null, email: null, ha_indirizzo: false,
      righe: [{ id: 'ordli_t05_1', titolo: prodotto, quantita: 2, prezzo: 34 }], nota: 'Prova T05: telefonata, richiamare domani' },
    { id: 'odr_t05_2', numero: 902, creata_il: new Date(Date.now() - 5 * giorno).toISOString(), cliente_id: null, email: null, ha_indirizzo: false,
      righe: [{ id: 'ordli_t05_2', titolo: 'Prodotto inesistente (prova T05)', quantita: 1, prezzo: 12.5 }], nota: '' },
  ];
  const finto = async route => {
    const req = route.request();
    if (req.method() !== 'GET') { inattese.push(`${req.method()} ${new URL(req.url()).pathname}`); return route.fulfill({ status: 503, body: '{"message":"bloccato dalla prova"}', contentType: 'application/json' }); }
    if (new URL(req.url()).pathname.endsWith('/api/m/ordini/bozze')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ bozze }) });
    return route.fallback();
  };
  await page.route('**/api/m/**', finto);
  const leggi = () => page.evaluate(() => {
    const card = [...document.querySelectorAll('.draft')];
    return {
      sottotitolo: document.querySelector('.phead p')?.textContent,
      schede: card.map(c => ({
        id: c.querySelector('h3')?.textContent,
        salvata: c.querySelector('.chead__text p')?.textContent,
        nota: !!c.querySelector('.draft__note'),
        prodotti: [...c.querySelectorAll('.lines__row .cell__text b')].map(b => b.textContent),
        fuori: [...c.querySelectorAll('.draft__foot > *')].some(k => k.getBoundingClientRect().right > c.getBoundingClientRect().right - 1),
      })),
      vuoto: document.querySelector('.view .empty, .view [class*=empty]')?.innerText ?? null,
    };
  });
  try {
    for (const lingua of ['it', 'en']) {
      await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
      await page.goto('about:blank');
      await page.goto(BASE + '#/orders/drafts', { waitUntil: 'load' });
      await page.waitForFunction(() => window.IshtarModuli?.reali?.has?.('drafts'), null, { timeout: 20000 });
      await page.waitForTimeout(1500);
      esito[`${lingua}-piene`] = await leggi();
      await page.screenshot({ path: `${USCITA}/${lingua}/bozze-finte-1440.png` });
      await page.locator('.draft').first().locator('.btn--primary').click();
      await page.waitForTimeout(900);
      esito[`${lingua}-foglio`] = await page.evaluate(() => { const d = document.querySelector('dialog[open], [role=dialog]'); return d ? { titolo: d.querySelector('h2, h3')?.textContent, testo: d.innerText.slice(0, 260) } : null; });
      await page.screenshot({ path: `${USCITA}/${lingua}/bozze-finte-converti-1440.png` });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(600);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(800);
      esito[`${lingua}-390`] = (await leggi()).schede.map(s => s.fuori);
      await page.screenshot({ path: `${USCITA}/${lingua}/bozze-finte-390.png`, fullPage: true });
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    // stato vuoto: il database risponde senza bozze
    const piene = bozze; bozze = [];
    await page.goto('about:blank');
    await page.goto(BASE + '#/orders/drafts', { waitUntil: 'load' });
    await page.waitForFunction(() => window.IshtarModuli?.reali?.has?.('drafts'), null, { timeout: 20000 });
    await page.waitForTimeout(1500);
    esito['en-vuoto'] = await page.evaluate(() => document.querySelector('.view section.card')?.innerText);
    bozze = piene;
  } finally {
    await page.unroute('**/api/m/**', finto);
    await page.evaluate(l => (l ? localStorage.setItem('ishtar:lingua', l) : localStorage.removeItem('ishtar:lingua')), linguaPrima);
    await page.goto('about:blank');
    await page.goto(BASE + '#/orders/drafts', { waitUntil: 'load' });
    await page.waitForFunction(() => window.IshtarModuli?.reali?.has?.('drafts'), null, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(1500);
    esito.bozzeDopo = await page.evaluate(async () => (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).wt.drafts.length);
    esito.modalita = await page.evaluate(() => window.IshtarModuli?.modalita);
    if (vista) await page.setViewportSize(vista);
  }
  return { esito, inattese, errori };
}
