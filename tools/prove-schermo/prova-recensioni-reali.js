// Ticket 10 (21/12/2026): Customers › Reviews in «Dati reali» senza toccare il database. Le richieste GET a
// /api/m/recensioni ricevono recensioni finte (prima nessuna, poi tre con prodotti e clienti veri letti dallo stato del
// pannello); ogni richiesta che non è GET verso /api/m/ viene fermata qui e registrata, quindi nulla arriva al server.
// Prova: stato vuoto, spunta «Acquisto verificato» presa così com'è dal server, Pubblica → POST …/stato intercettato.
// Per browser_run_code_unsafe (parametro `filename`). Lascia il profilo su «Dati reali» e rimette lingua e finestra.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  const USCITA = 'outputs/riferimento-t10/nostro/reali';
  const errori = [];
  const scritture = [];
  page.on('pageerror', e => errori.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(`${m.type()}: ${m.text()}`); });
  const vista = page.viewportSize();
  let finte = [];
  const ora = Date.now();
  const iso = ms => new Date(ms).toISOString();
  const rotta = async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() !== 'GET') {
      scritture.push({ metodo: req.method(), percorso: url.pathname, corpo: req.postData() });
      // Il server finto si comporta come quello vero: il cambio di stato resta nella rilettura successiva.
      const cambio = url.pathname.match(/^\/api\/m\/recensioni\/([^/]+)\/stato$/);
      if (cambio) {
        const { stato } = JSON.parse(req.postData() || '{}');
        finte = finte.map(r => (r.id === decodeURIComponent(cambio[1]) ? { ...r, stato, pubblicata_il: stato === 'pubblicata' ? iso(Date.now()) : r.pubblicata_il } : r));
      }
      return url.pathname.startsWith('/api/m/recensioni')
        ? route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
        : route.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"fermata dalla prova"}' });
    }
    if (url.pathname === '/api/m/recensioni') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ recensioni: finte }) });
    }
    return route.continue();
  };
  await page.route('**/api/m/**', rotta);
  const apri = async () => {
    await page.goto('about:blank');
    await page.goto(BASE + '#/customers/reviews', { waitUntil: 'load' });
    await page.waitForTimeout(3000);
  };
  const esito = {};
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE, { waitUntil: 'load' });
    await page.evaluate(() => {
      localStorage.setItem('ishtar:modalita-dati', 'reale');
      localStorage.removeItem('ishtar:lingua');
      sessionStorage.removeItem('ishtar:recensioni-filtro');
    });
    // 1. Database senza recensioni: stato vuoto.
    await apri();
    esito.vuoto = await page.evaluate(() => ({
      modo: window.IshtarModuli?.modalita,
      schede: document.querySelectorAll('.il-rec__scheda').length,
      vuoto: document.querySelector('.il-rec .empty')?.textContent.trim().replace(/\s+/g, ' ') ?? null,
    }));
    await page.screenshot({ path: `${USCITA}/clienti-reviews-vuoto-1440.png` });
    // 2. Tre recensioni finte su prodotti e clienti veri: la spunta è quella del server (true, false, true).
    const veri = await page.evaluate(async () => {
      const { wt } = await import('/ishtar-lab/assets/kit-BLRx7j0_.js');
      return { prodotti: (wt.products || []).slice(0, 3).map(p => p.id), clienti: (wt.customers || []).slice(0, 3).map(c => ({ id: c.id, nome: c.name })) };
    });
    const base = (i, extra) => ({
      id: `rcn_prova_${i + 1}`, prodotto_id: veri.prodotti[i] ?? null, cliente_id: veri.clienti[i]?.id ?? null,
      ordine_id: null, nome: veri.clienti[i]?.nome ?? 'Cliente', fonte: 'sito', risposta: null, risposta_il: null,
      pubblicata_il: null, creata_il: iso(ora - (i + 1) * 5 * 36e5), ...extra,
    });
    finte = [
      base(0, { voto: 5, titolo: '', testo: 'Prova: in attesa, acquisto verificato dal server.', stato: 'in_attesa', acquisto_verificato: true }),
      base(1, { voto: 2, titolo: '', testo: 'Prova: pubblicata, ordine rimborsato quindi senza spunta.', stato: 'pubblicata', acquisto_verificato: false, pubblicata_il: iso(ora - 9 * 36e5), risposta: 'Risposta di prova.', risposta_il: iso(ora - 8 * 36e5) }),
      base(2, { voto: 4, titolo: '', testo: 'Prova: nascosta.', stato: 'nascosta', acquisto_verificato: true }),
    ];
    await apri();
    esito.schede = await page.evaluate(() => [...document.querySelectorAll('.il-rec__scheda')].map(s => ({
      id: s.dataset.id, stato: s.dataset.recStato, verificato: !!s.querySelector('.il-rec__verificato'),
      prodotto: !!s.querySelector('.il-rec__prodotto'), risposta: !!s.querySelector('.il-rec__risposta'),
    })));
    await page.screenshot({ path: `${USCITA}/clienti-reviews-finte-1440.png` });
    // 3. Pubblica sulla prima: deve partire POST /api/m/recensioni/rcn_prova_1/stato, fermato qui.
    const prima = scritture.length;
    await page.locator('.il-rec__scheda[data-id="rcn_prova_1"] [data-azione="pubblica"]').click();
    await page.waitForTimeout(2500);
    esito.dopoPubblica = await page.evaluate(() => document.querySelector('.il-rec__scheda[data-id="rcn_prova_1"]')?.dataset.recStato ?? null);
    await page.screenshot({ path: `${USCITA}/clienti-reviews-pubblicata-1440.png` });
    esito.scrittureDopoPubblica = scritture.slice(prima);
  } finally {
    await page.unroute('**/api/m/**', rotta);
    await page.evaluate(() => { localStorage.setItem('ishtar:modalita-dati', 'reale'); localStorage.removeItem('ishtar:lingua'); sessionStorage.removeItem('ishtar:recensioni-filtro'); });
    if (vista) await page.setViewportSize(vista);
  }
  return { esito, scritture, errori };
}
