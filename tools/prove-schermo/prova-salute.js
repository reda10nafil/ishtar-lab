// Piani, ticket 07 (25/12/2026, OPS-10 e OPS-05): stato del server in Impostazioni › Dati e in Aiuto, soglie degli avvisi,
// interruttore «Stato del server» per account, avviso nella campanella e registro con il rimedio e il riferimento.
// Prima coi dati veri, in sola lettura: stato dei servizi, voci del registro (le ultime sono i rifiuti voluti delle prove dei
// ticket passati) e fonti degli avvisi arrivano dal server. Poi con risposte finte per i casi che il server vero non dà:
// servizi rossi e gialli, permesso negato, nessuna risposta, salvataggio rifiutato, un avviso di poco spazio, una voce con
// il riferimento. Ogni richiesta che non è GET si ferma qui (risposta finta): al server non arriva nessuna scrittura.
// Esito: solo sì/no, testi e conteggi; nessun indirizzo email. Gli avvisi del pannello si registrano appena compaiono.
// Lancio: node tools/prove-schermo/esegui.mjs reale tools/prove-schermo/prova-salute.js (circa 3 minuti)
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/#/';
  const S = '/api/m/impostazioni/salute';
  const errori = [], fermate = [], letture = [], esito = {};
  const finte = {};
  const json = (r, corpo, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(corpo) });
  page.on('pageerror', e => errori.push('pageerror: ' + String(e).slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error') errori.push(m.text().slice(0, 160)); });
  await page.context().route('**/api/**', async r => {
    const q = r.request(), u = new URL(q.url()), voce = `${q.method()} ${u.pathname}`;
    if (q.method() === 'GET') letture.push(u.pathname);
    if (finte[voce]) return finte[voce](r, q);
    if (q.method() === 'GET') return r.continue();
    fermate.push(voce);
    return json(r, { message: 'fermata dalla prova' }, 403);
  });
  await page.addInitScript(() => {
    window.__avvisi = [];
    const guarda = n => { if (n.nodeType !== 1) return; for (const e of [n, ...n.querySelectorAll('.toast')]) if (e.matches('.toast')) window.__avvisi.push(e.textContent.replace(/\s+/g, ' ').trim()); };
    new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(guarda))).observe(document, { childList: true, subtree: true });
  });
  const attesa = ms => page.waitForTimeout(ms);
  const quanti = () => page.evaluate(() => window.__avvisi.length);
  const aspettaAvviso = async (re, da, ms = 10000) => {
    const h = await page.waitForFunction(([s, da]) => window.__avvisi.slice(da).find(t => new RegExp(s).test(t)), [re.source, da], { timeout: ms }).catch(() => null);
    return h ? h.jsonValue() : `NESSUN AVVISO per ${re}: ${(await page.evaluate(da => window.__avvisi.slice(da), da)).join(' | ').slice(0, 300)}`;
  };
  const vai = async (via, ms = 900) => {
    await page.goto('about:blank'); await page.goto(BASE + via);
    await page.waitForFunction(() => window.IshtarModuli?.reali?.size >= 20 && document.querySelector('.view h1'), null, { timeout: 30000 });
    await attesa(ms);
  };
  const aspettaRighe = () => page.waitForFunction(() => document.querySelectorAll('[data-il-salute] .row-set[data-il-servizio]').length === 4, null, { timeout: 20000 }).then(() => true, () => false);
  const righe = () => page.evaluate(() => [...document.querySelectorAll('[data-il-salute] .row-set[data-il-servizio]')].map(r => ({
    id: r.dataset.ilServizio, stato: r.dataset.ilStato, pill: r.querySelector('.pill')?.className ?? '', etichetta: r.querySelector('.pill')?.textContent ?? '', testo: r.querySelector('small')?.textContent ?? '',
  })));
  const riquadro = () => page.evaluate(() => document.querySelector('[data-il-salute]')?.innerText.replace(/\s+/g, ' ').trim() ?? null);
  const note = () => page.evaluate(() => [...document.querySelectorAll('[data-il-salute] .il-salute__nota')].map(e => e.textContent));
  const campi = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-il-soglia]')].map(i => [i.dataset.ilSoglia, i.value])));
  const campo = n => page.locator(`[data-il-soglia="${n}"]`);
  const salva = () => page.locator('.il-salute__soglie button[type=submit]').click();
  const pillole = () => page.evaluate(() => ({
    pillola: document.querySelector('.il-aiuto__stato [role=status]')?.textContent ?? '',
    servizi: [...document.querySelectorAll('.il-salute__pillole li')].map(li => ({ id: li.dataset.ilServizio, stato: li.dataset.ilStato, pill: li.querySelector('.pill')?.className ?? '', testo: li.textContent, titolo: li.title })),
    link: document.querySelector('.il-salute__link')?.getAttribute('href') ?? null,
  }));
  // Le righe del registro mostrate (Dashboard o Impostazioni) contro le voci del server, nello stesso ordine.
  const registro = (sel, voci) => page.evaluate(([sel, voci]) => {
    const li = [...document.querySelectorAll(sel)];
    const visti = li.map(x => ({ cosa: x.querySelector('b')?.textContent ?? '', rimedio: x.querySelector('.il-rimedio')?.dataset.ilRimedio ?? null, testo: x.querySelector('.il-rimedio')?.textContent ?? '' }));
    const attesi = [...voci].sort((a, b) => Date.parse(b.quando) - Date.parse(a.quando)).slice(0, li.length).map(v => (v.esito >= 400 ? String(v.esito) : null));
    return { visti, attesi };
  }, [sel, voci]);
  const leggi = via => page.evaluate(async via => (await (await fetch(via, { headers: { 'X-Ishtar-Local': '1' } })).json()), via);

  // ── Dati veri ──
  await vai('settings/data');
  esito.vero = { righe: (await aspettaRighe()) ? await righe() : [], note: await note(), campi: await campi(), titolo: await page.locator('[data-il-salute] h2').textContent().catch(() => null) };
  const voci = (await leggi('/api/m/registro')).voci ?? [];
  esito.registroVero = { voci: voci.length, conRiferimento: voci.filter(v => v.riferimento).length, impostazioni: await registro('.il-imp__attivita li', voci) };
  await vai('home', 1200);
  esito.registroVero.cruscotto = await registro('.feed__list li', voci);
  await vai('help', 1500);
  await page.waitForFunction(() => document.querySelectorAll('.il-salute__pillole li').length === 4, null, { timeout: 20000 }).catch(() => {});
  esito.aiutoVero = await pillole();

  // ── Risposte finte: servizi rossi e gialli ──
  const ROSSA = { controllato_alle: new Date().toISOString(), soglie: { spazio_gb: 10, coda: 5 }, servizi: [
    { id: 'database', stato: 'errore', motivo: 'non_risponde' },
    { id: 'archivio', stato: 'errore', ms: 7, motivo: 'contenitore_mancante' },
    { id: 'code', stato: 'attenzione', ms: 3, code: [{ nome: 'events-queue', in_attesa: 9, attivi: 0, ritardati: 0, falliti: 1 }, { nome: 'medusa-workflows', in_attesa: 0, attivi: 0, ritardati: 0, falliti: 0 }] },
    { id: 'spazio', stato: 'attenzione', disco: 'C:', libero_gb: 3.2, totale_gb: 476.9 },
  ] };
  let letteFinte = 0;
  finte[`GET ${S}`] = r => { letteFinte += 1; return json(r, ROSSA); };
  await vai('settings/data');
  esito.rossa = { righe: (await aspettaRighe()) ? await righe() : [], campi: await campi() };
  // Soglia fuori dai limiti: errore sul campo, niente invio.
  await campo('spazio').fill('0,1'); await salva(); await attesa(400);
  esito.sbagliato = {
    errore: await page.locator('.il-salute__errore').textContent().catch(() => null), invalido: await campo('spazio').getAttribute('aria-invalid'),
    descritto: await campo('spazio').getAttribute('aria-describedby'), classe: await campo('spazio').getAttribute('class'), inviati: fermate.filter(v => v === `POST ${S}`).length,
  };
  // Soglie giuste, con la virgola.
  let inviato = null;
  finte[`POST ${S}`] = (r, q) => { inviato = q.postDataJSON(); return json(r, { soglie: inviato }); };
  const primaDi = letteFinte, n1 = await quanti();
  await campo('spazio').fill('2,5'); await campo('coda').fill('7'); await salva();
  const avvisoSalvate = await aspettaAvviso(/^Soglie salvate/, n1);
  await attesa(700);
  esito.salvate = { inviato, avviso: avvisoSalvate, riletto: letteFinte > primaDi, campi: await campi(), erroreTolto: await page.locator('.il-salute__errore').count() === 0 };
  // Salvataggio rifiutato: server spento, poi un rifiuto con il suo messaggio (tradotto dal pannello).
  finte[`POST ${S}`] = r => json(r, { message: 'giù' }, 503);
  const n2 = await quanti(); await salva();
  esito.nonSalvate = await aspettaAvviso(/^Soglie non salvate/, n2);
  finte[`POST ${S}`] = r => json(r, { message: 'Use a whole number of jobs' }, 400);
  const n3 = await quanti(); await salva();
  esito.rifiutate = await aspettaAvviso(/^Soglie non salvate/, n3);
  delete finte[`POST ${S}`];
  // Aiuto con gli stessi servizi.
  await vai('help', 1500);
  await page.waitForFunction(() => document.querySelectorAll('.il-salute__pillole li').length === 4, null, { timeout: 20000 }).catch(() => {});
  esito.aiutoRossa = await pillole();
  // Permesso negato e nessuna risposta.
  finte[`GET ${S}`] = r => json(r, { message: 'Forbidden' }, 403);
  await vai('settings/data');
  await page.waitForFunction(() => /Stato non letto/.test(document.querySelector('[data-il-salute]')?.textContent ?? ''), null, { timeout: 15000 }).catch(() => {});
  esito.vietato = { riquadro: await riquadro(), soglie: await campo('spazio').count() };
  await vai('help', 1500);
  esito.vietatoAiuto = await page.evaluate(() => document.querySelector('.il-aiuto__stato')?.innerText.replace(/\s+/g, ' ').trim() ?? null);
  finte[`GET ${S}`] = r => r.abort('connectionrefused');
  await vai('settings/data');
  await page.waitForFunction(() => /Stato non letto/.test(document.querySelector('[data-il-salute]')?.textContent ?? ''), null, { timeout: 15000 }).catch(() => {});
  esito.senzaRisposta = await riquadro();
  delete finte[`GET ${S}`];

  // ── Campanella: un avviso di poco spazio, in testa agli avvisi veri ──
  const AVVISO = { chiave: 'salute:spazio:C::sotto:5', titolo: 'Low disk space on C:', dettaglio: '3.2 GB free of 476.9 GB · threshold 5 GB', a: '/impostazioni/dati', quando: null, gravita: 'attesa', letto: false };
  finte['GET /api/m/avvisi'] = async r => {
    const d = await (await r.fetch()).json().catch(() => ({}));
    return json(r, { non_letti: (d.non_letti ?? 0) + 1, avvisi: [AVVISO, ...(d.avvisi ?? [])] });
  };
  let segnati = null;
  finte['POST /api/m/avvisi/letti'] = (r, q) => { segnati = q.postDataJSON(); return json(r, { ok: true }); };
  await vai('home', 900);
  await page.locator('button[aria-label*="otific"], button[aria-label*="vvis"]').first().click(); await attesa(600);
  const voceAvviso = page.getByText('Poco spazio su disco (C:)', { exact: true }).first();
  esito.campanella = { titolo: await voceAvviso.count(), dettaglio: await page.getByText('3,2 GB liberi su 476,9 GB · soglia 5 GB', { exact: true }).count() };
  if (esito.campanella.titolo) { await voceAvviso.click(); await attesa(1200); esito.campanella.va = await page.evaluate(() => location.hash); esito.campanella.segnati = segnati?.chiavi ?? null; }
  delete finte['GET /api/m/avvisi']; delete finte['POST /api/m/avvisi/letti'];

  // ── Registro finto: una modifica non riuscita con il numero dell'ordine e una carta regalo con le ultime 4 cifre ──
  finte['GET /api/m/registro'] = async r => {
    const d = await (await r.fetch()).json().catch(() => ({}));
    const vere = d.voci ?? [], chi = vere[0]?.chi ?? 'Ishtar Lab', adesso = Date.now();
    return json(r, { ...d, voci: [
      { id: 'reg_p07_rif', quando: new Date(adesso).toISOString(), chi, azienda: null, azione: 'Failed: order updated', esito: 412, riferimento: '#1023' },
      { id: 'reg_p07_carta', quando: new Date(adesso - 1000).toISOString(), chi, azienda: null, azione: 'Gift card updated', esito: 200, riferimento: '…AB12' },
      ...vere,
    ] });
  };
  const primaRiga = sel => page.evaluate(sel => [...document.querySelectorAll(sel)].slice(0, 2).map(li => ({ cosa: li.querySelector('b')?.textContent ?? '', rimedio: li.querySelector('.il-rimedio')?.textContent ?? null })), sel);
  await vai('home', 1200);
  esito.registroFinto = { cruscotto: await primaRiga('.feed__list li') };
  await vai('settings/data');
  esito.registroFinto.impostazioni = await primaRiga('.il-imp__attivita li');
  delete finte['GET /api/m/registro'];

  // ── Interruttore «Stato del server» (per account): spento e riacceso, risposte finte ──
  // Anche la lettura delle fonti è finta da qui: dopo un salvataggio il pannello rilegge, e deve ritrovare quello che ha inviato.
  const fontiVere = (await leggi('/api/m/avvisi/preferenze')).fonti ?? [];
  const inviati = [];
  let fonti = fontiVere.map(f => ({ ...f }));
  finte['GET /api/m/avvisi/preferenze'] = r => json(r, { fonti });
  finte['POST /api/m/avvisi/preferenze'] = (r, q) => {
    const b = q.postDataJSON(); inviati.push(b.disattivate);
    fonti = fontiVere.map(f => ({ ...f, attiva: !b.disattivate.includes(f.id) }));
    return json(r, { fonti });
  };
  await vai('settings/alerts');
  const rigaSalute = page.locator('.row-set', { hasText: 'Stato del server' }).first();
  const interruttore = rigaSalute.locator('[role=switch]');
  esito.interruttore = { fonte: fontiVere.find(f => f.id === 'salute') ?? null, riga: await rigaSalute.count(), nota: await rigaSalute.locator('small').textContent().catch(() => null), prima: await interruttore.getAttribute('aria-checked').catch(() => null) };
  const aspettaInvio = async n => { for (let i = 0; i < 40 && inviati.length < n; i += 1) await attesa(250); };
  if (esito.interruttore.riga) {
    await interruttore.click(); await aspettaInvio(1); esito.interruttore.spento = await interruttore.getAttribute('aria-checked');
    await interruttore.click(); await aspettaInvio(2); esito.interruttore.riacceso = await interruttore.getAttribute('aria-checked');
  }
  esito.interruttore.inviati = inviati;
  delete finte['GET /api/m/avvisi/preferenze']; delete finte['POST /api/m/avvisi/preferenze'];

  // ── Demo: testo fisso, nessuna lettura dello stato ──
  await page.evaluate(() => IshtarModuli.imposta('demo')); await attesa(1300);
  const lettePrima = letture.filter(v => v === S).length;
  await page.goto('about:blank'); await page.goto(BASE + 'settings/data');
  await page.waitForFunction(() => window.IshtarModuli?.modalita === 'demo' && document.querySelector('[data-il-salute]'), null, { timeout: 30000 }).catch(() => {});
  await attesa(1500);
  esito.demo = { riquadro: await riquadro(), righe: await page.locator('[data-il-salute] .row-set').count(), letture: letture.filter(v => v === S).length - lettePrima };
  await page.evaluate(() => IshtarModuli.imposta('reale')); await attesa(1300);

  // Errori attesi in console: le risposte finte 403/503/400 e la lettura interrotta.
  return { esito, fermate: [...new Set(fermate)], errori: errori.filter(e => !/status of (400|403|503)|ERR_CONNECTION_REFUSED|ERR_FAILED/.test(e)) };
}
