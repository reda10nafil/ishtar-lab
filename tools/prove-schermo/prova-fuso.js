// Piani, ticket 07 (26/12/2026, UX-06): il pannello conta i giorni nel fuso del negozio, non in quello del computer.
// Quattro browser con lo stesso orologio fermo (1 marzo 2027, 06:00 UTC), due a Kiritimati (UTC+14, già sera del 1 marzo) e
// due a Los Angeles (UTC−8, ancora sera del 28 febbraio): una coppia con il negozio a New York (01:00 del 1 marzo), l'altra
// con il negozio a Roma (07:00 del 1 marzo). Quattro ordini online dimostrativi, due a cavallo della mezzanotte di New York
// (#901 alle 23:30 del 28 febbraio, #902 alle 00:30 del 1 marzo) e due a cavallo di quella di Roma (#903 alle 23:30 del 28,
// #904 alle 00:30 del 1). Dati reali in sola lettura: fuso di New York e ordini esistono solo nelle risposte GET servite qui;
// ogni richiesta che non è GET viene fermata e registrata, nessuna scrittura arriva al server.
// Attesi: i due browser di una coppia dicono le stesse cose (fuso del pannello, incasso di oggi nel menu, righe degli ordini).
// Negozio a New York: oggi solo #902 (20 €), #901, #903 e #904 «Ieri». Negozio a Roma: oggi #901, #902 e #904 (60 €), #903
// «Ieri, 23:30». Con l'ora del computer tutti e quattro sarebbero di oggi (80 €) in entrambi i browser. Il pannello si riapre una volta sola quando scopre il fuso, e senza scrivere sul server:
// l'unica richiesta fermata deve essere il salvataggio dello stato del browser che il pannello fa da sé.
// Lancio: node tools/prove-schermo/esegui.mjs reale tools/prove-schermo/prova-fuso.js
async (page) => {
  const BASE = 'http://127.0.0.1:4273', OROLOGIO = new Date('2027-03-01T06:00:00Z'), NY = 'America/New_York';
  const ORDINI = [['order_prova_fuso_1', 901, '2027-03-01T04:30:00.000Z'], ['order_prova_fuso_2', 902, '2027-03-01T05:30:00.000Z'],
    ['order_prova_fuso_3', 903, '2027-02-28T22:30:00.000Z'], ['order_prova_fuso_4', 904, '2027-02-28T23:30:00.000Z']];
  const fermate = [], errori = [], contesti = [];
  const blocca = async (ctx, nome, servi = async () => false) => ctx.route('**/api/**', async r => {
    const q = r.request(), u = new URL(q.url());
    if (q.method() !== 'GET') {
      fermate.push(`${nome}: ${q.method()} ${u.pathname}`);
      return r.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'fermata dalla prova' }) });
    }
    if (!(await servi(r, u))) await r.continue();
  });
  await blocca(page.context(), 'pagina di partenza');
  const h = { 'X-Ishtar-Local': '1' };
  const elenco = await (await page.request.get(`${BASE}/api/m/ordini?tutte=1`, { headers: h })).json();
  const modello = (await (await page.request.get(`${BASE}/api/m/ordini/${elenco.ordini[0].id}`, { headers: h })).json()).ordine;
  const riga = { ...modello.righe[0], id: 'ordli_prova_fuso', titolo: 'Prova fuso', quantita: 1, consegnate: 0, prezzo: 20, pieno: 20, pagato: 20, totale: 20 };
  const voce = ([id, numero, creato_il]) => ({ ...elenco.ordini[0], id, numero, creato_il, canale: 'online', pagamento: 'captured', evasione: 'not_fulfilled', annullato: false, totale: 20, articoli: 1 });
  const dettaglio = ([id, numero, creato_il]) => {
    const { pagamenti, ...resto } = modello;
    return { ...resto, id, numero, creato_il, canale: 'online', pagamento: 'captured', evasione: 'not_fulfilled', annullato: false, totale: 20, articoli: 1,
      gruppo_id: null, ordini: [], righe: [riga], importi: { ...modello.importi, articoli: 20, totale: 20, tasse: 0 }, incassato: 0, rimborsato: 0, resi: [], cronologia: [], azioni: [] };
  };
  const servi = fuso => async (r, u) => {
    if (u.pathname === '/api/m/impostazioni' && fuso) {
      const risposta = await r.fetch(), json = await risposta.json();
      await r.fulfill({ response: risposta, json: { ...json, negozio: { ...json.negozio, fuso } } });
      return true;
    }
    if (u.pathname === '/api/m/ordini' && u.searchParams.get('tutte') === '1') {
      const risposta = await r.fetch(), json = await risposta.json();
      await r.fulfill({ response: risposta, json: { ...json, ordini: [...ORDINI.map(voce), ...json.ordini] } });
      return true;
    }
    const o = ORDINI.find(x => u.pathname === `/api/m/ordini/${x[0]}`);
    if (!o) return false;
    await r.fulfill({ json: { ordine: dettaglio(o) } });
    return true;
  };

  async function guarda(nome, timezoneId, fuso) {
    const ctx = await page.context().browser().newContext({ viewport: { width: 1440, height: 900 }, timezoneId, locale: 'it-IT' });
    contesti.push(ctx);
    await blocca(ctx, nome, servi(fuso));
    const p = await ctx.newPage();
    p.on('pageerror', e => errori.push(`${nome}: ${String(e).slice(0, 200)}`));
    p.on('console', m => { if (m.type() === 'error') errori.push(`${nome}: ${m.text().slice(0, 200)}`); });
    await p.clock.setFixedTime(OROLOGIO);
    let aperture = 0;
    p.on('load', () => { aperture++; });
    await p.goto(`${BASE}/ishtar-lab/#/home`);
    const atteso = fuso ?? 'Europe/Rome';
    await p.waitForFunction(f => globalThis.__ilFuso === f && window.IshtarModuli?.reali?.has('orders') && window.IshtarModuli?.reali?.has('settings'), atteso, { timeout: 45000 });
    await p.waitForTimeout(1500);
    const esito = await p.evaluate(() => {
      const st = window.IshtarModuli;
      return { fuso: globalThis.__ilFuso, cache: localStorage.getItem('ishtar:fuso-reale'), modalita: st.modalita, oraComputer: new Date().toString().slice(16, 24) };
    });
    esito.aperture = aperture;
    esito.oggi = (await p.locator('.goal__text b').first().innerText()).replace(/\s+/g, ' ').trim();
    await p.goto(`${BASE}/ishtar-lab/#/orders`); await p.waitForTimeout(2000);
    esito.righeOrdini = await p.evaluate(() => [...document.querySelectorAll('tr, [role=row], .orow, .row')].map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(t => /^#90[1-4]\b/.test(t)).sort());
    await p.screenshot({ path: `outputs/prove-07/fuso-${nome}.png` });
    return esito;
  }

  const esito = {};
  try {
    esito.kiritimati = await guarda('kiritimati-ny', 'Pacific/Kiritimati', NY);
    esito.losAngeles = await guarda('losangeles-ny', 'America/Los_Angeles', NY);
    esito.roma = await guarda('kiritimati-roma', 'Pacific/Kiritimati', null);
    esito.romaLosAngeles = await guarda('losangeles-roma', 'America/Los_Angeles', null);
  } finally {
    for (const ctx of contesti) { await ctx.unrouteAll({ behavior: 'ignoreErrors' }); await ctx.close(); }
    await page.context().unrouteAll({ behavior: 'ignoreErrors' });
  }
  const vista = x => JSON.stringify([x.oggi, x.righeOrdini]);
  esito.uguali = vista(esito.kiritimati) === vista(esito.losAngeles);
  esito.ugualiRoma = vista(esito.roma) === vista(esito.romaLosAngeles);
  return { esito, fermate, errori };
}
