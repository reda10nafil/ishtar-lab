// Censimento dei riquadri (piani, ticket 07, voce ANA-05, 26/12/2026): apre le 36 pagine del giro della console a 1440,
// nella modalità già accesa, e per ogni riquadro (kpi, ostats, schede con un titolo, riquadro grande della Dashboard, anello
// di oggi nel menu, contatore in alto) dice se ha la riga di fonte e ora («Aggiornato alle…», «Dati demo del browser»…),
// dentro di sé o accanto nella stessa sezione. Non scrive nulla: ogni richiesta non GET verso /api/ è fermata.
// Uscita completa in outputs/prove-07/riquadri-<modo>.json; l'elenco scritto è in «Da dove arrivano i dati».
// Lancio: node tools/prove-schermo/esegui.mjs demo|reale tools/prove-schermo/censimento-riquadri.js
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', contesto = page.context();
  const VIE = `/home /analytics/sales /analytics/traffic /analytics/builder /orders/all /orders/drafts /orders/packing /orders/returns
    /products/catalogue /products/collections /products/inventory /customers/people /customers/segments /customers/reviews
    /finances/overview /finances/payouts /finances/expenses /invoices /discounts/codes /discounts/gift /marketing/campaigns
    /marketing/automations /channels/storefront /channels/till /channels/wholesale /chats/open /chats/closed /apps/browse
    /apps/installed /settings/store /settings/data /settings/alerts /settings/appearance /settings/shipping /settings/team /help`.split(/\s+/);
  const scritture = [], errori = [];
  const modalita = await page.evaluate(() => IshtarModuli.modalita);
  await contesto.route('**/api/**', r => {
    if (r.request().method() === 'GET') return r.continue();
    scritture.push(r.request().method() + ' ' + new URL(r.request().url()).pathname);
    return r.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"fermata dalla prova"}' });
  });
  const p = await contesto.newPage();
  p.on('pageerror', e => errori.push('pageerror: ' + e.message.slice(0, 160)));
  await p.setViewportSize({ width: 1440, height: 900 });
  const pagine = {};
  let fissi = null;
  try {
    for (const via of VIE) {
      await p.goto('about:blank'); await p.goto(BASE + '#' + via, { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => window.IshtarModuli && document.querySelector('.view')?.innerText.trim().length > 20, null, { timeout: 30000 });
      if (modalita === 'reale') await p.waitForFunction(() => IshtarModuli.reali?.size >= 20, null, { timeout: 30000 });
      await p.waitForTimeout(1400);
      const dati = await p.evaluate(() => {
        const RIGA = /Aggiornato alle \d|Dati demo del browser|Non aggiornato: ultima lettura|Lettura dal database…|Non letto dal database|Visite non misurate/;
        const riga = el => {
          const a = el.querySelector('.il-agg');
          if (a) return a.innerText.trim();
          const m = RIGA.exec(el.innerText ?? '');
          return m ? m[0] : null;
        };
        const nome = el => (el.querySelector('.kpi__label, h2, h3, .chead h2')?.innerText ?? el.getAttribute('aria-label') ?? el.innerText ?? '')
          .split('\n').map(x => x.trim()).find(Boolean)?.slice(0, 60) ?? '';
        // la riga «accanto»: una riga nella stessa sezione (genitore), fuori dal riquadro, come il periodo di Analisi
        const accanto = el => {
          for (let g = el.parentElement, i = 0; g && i < 3 && !g.classList.contains('view'); g = g.parentElement, i++) {
            const a = [...g.querySelectorAll('.il-agg')].find(x => !el.contains(x));
            if (a) return a.innerText.trim();
          }
          return null;
        };
        const vista = document.querySelector('.view');
        const visti = new Set(), voci = [];
        const aggiungi = (el, tipo) => {
          if (visti.has(el) || !el.offsetParent) return;
          visti.add(el);
          voci.push({ tipo, nome: nome(el), riga: riga(el), accanto: riga(el) ? null : accanto(el) });
        };
        vista.querySelectorAll('.hero').forEach(el => aggiungi(el, 'grande'));
        vista.querySelectorAll('.kpi').forEach(el => aggiungi(el, 'kpi'));
        vista.querySelectorAll('.ostats > *').forEach(el => aggiungi(el, 'ostat'));
        vista.querySelectorAll('section.card, div.card, article.card').forEach(el => {
          if (el.querySelector(':scope > .chead h2, :scope > .chead h3, :scope > h2, :scope > h3, :scope h2') && !el.closest('.kpi')) aggiungi(el, 'scheda');
        });
        return voci;
      });
      pagine[via] = dati;
      if (!fissi) fissi = await p.evaluate(() => {
        const anello = [...document.querySelectorAll('.side *')].find(e => /\b(today|oggi)\b/i.test(e.innerText ?? '') && e.children.length <= 3 && e.querySelector('b'));
        const contatore = [...document.querySelectorAll('.top *')].find(e => /online|in linea|presenti/i.test(e.innerText ?? '') && e.children.length <= 3);
        return { anello: anello ? anello.innerText.replace(/\s+/g, ' ').trim().slice(0, 80) : null, contatore: contatore ? contatore.innerText.replace(/\s+/g, ' ').trim().slice(0, 60) : null };
      });
    }
  } catch (e) { errori.push('eccezione: ' + String(e).slice(0, 300)); } finally { await p.close(); }
  const fs = process.getBuiltinModule('node:fs');
  fs.mkdirSync('outputs/prove-07', { recursive: true });
  fs.writeFileSync(`outputs/prove-07/riquadri-${modalita}.json`, JSON.stringify({ modalita, fissi, pagine }, null, 1));
  // In breve: per pagina, i riquadri con la riga propria, accanto e senza.
  const breve = Object.fromEntries(Object.entries(pagine).map(([via, v]) => [via, {
    con: v.filter(x => x.riga).map(x => x.nome), accanto: v.filter(x => x.accanto).map(x => x.nome), senza: v.filter(x => !x.riga && !x.accanto).map(x => `${x.tipo}:${x.nome}`),
  }]));
  return { modalita, fissi, breve, scritture, errori };
}
