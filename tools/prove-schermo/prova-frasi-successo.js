// S01b dei salvataggi (27/12/2026, voce UX-03): coi «Dati reali» nessuna frase di successo prima della conferma del server
// dei dati del negozio; nella demo le frasi restano e partono subito, come nel pannello originale. Forma decisa dal
// consulente su delega del titolare: moduli/esiti.mjs e le coppie di tools/bundle-s01b.mjs (inventario in
// .scratch/salvataggi-desktop/issues/01-salvato-vero.md).
// Ogni richiesta non GET è fermata o trattenuta dalla prova e registrata: nessuna scrittura arriva al server. Le letture
// sono quelle vere, in sola lettura; la sola lettura finta è la scheda di un ordine finto (sotto). Gli avvisi si annotano
// con l'ora in cui compaiono; l'ora della risposta la segna la prova un attimo prima di rilasciarla, così «prima» e «dopo»
// si confrontano sullo stesso orologio.
// 1. Impostazioni › Negozio, «Salva i dati» (il pilota): coi dati reali, risposta trattenuta 3 s e poi rifiutata → nessuna
//    «Dati del negozio salvati», resta «Non salvato (impostazioni)»; risposta trattenuta 2 s e poi confermata (200 finto)
//    → la frase arriva, e solo dopo la risposta; in demo la frase arriva subito e niente parte verso il server.
// 2. Inventario: ogni frase di successo delle pagine che scrivono (CASI), con un clic vero. In demo la frase arriva subito.
//    Coi dati reali le scritture sono trattenute 2 s e poi rifiutate (403): nessuna frase di successo né durante né
//    dopo, il giro del motore tocca l'elenco della frase (o la coda del catalogo riceve la modifica), e si annotano
//    scritture e avvisi. Gli elenchi che nel database sono vuoti (ordini, clienti, sconti…) si riempiono per la prova
//    con la copia della demo, data al motore come se l'avesse letta dal server: nessuna scrittura per metterli.
// 3. Un giro confermato per meccanismo oltre al pilota: coda del catalogo (prezzo di un prodotto vero) e un flusso dei
//    moduli (board degli ordini, ordine finto: la sua scheda la dà la prova). La frase arriva dopo la risposta.
// 4. «Nuovo prodotto» apre la scheda del catalogo (il dialog originale con «… saved as a draft» non si apre più).
// 5. «Annulla» di un avviso in demo: si annota se il kit mostra un secondo avviso.
// Frasi che il titolare non può far comparire, controllate a schermo invece che premute: la pagina App originale è nascosta
// dal ticket 21 (al suo posto App e connettori), quindi i suoi interruttori ci sono ma non si vedono; coi dati reali
// l'interruttore «attivo» del team non c'è (il server non sospende gli accessi, sistema.mjs).
// Prima di ogni caso si torna alla Home, così nessuna finestra del caso prima resta aperta.
// Lancio: node tools/prove-schermo/esegui.mjs reale tools/prove-schermo/prova-frasi-successo.js
async (page) => {
  const BASE = 'http://127.0.0.1:4273';
  const fermate = [], errori = [], contesti = [];
  const stato = { modo: 'rifiuta', rifiuto: 503, trattenute: [], arrivi: [], ordiniFinti: new Set(), finti: false };
  const rilascia = async (risposta) => { const ora = Date.now(); for (const r of stato.trattenute.splice(0)) await r.fulfill(risposta).catch(() => {}); return ora; };
  const json = (corpo, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(corpo) });
  const attendi = async (cond, ms) => {
    const fine = Date.now() + ms;
    while (Date.now() < fine) { if (await cond()) return true; await new Promise(r => setTimeout(r, 100)); }
    return false;
  };

  async function apri(nome, modalita, indirizzo) {
    const ctx = await page.context().browser().newContext({ viewport: { width: 1440, height: 900 }, locale: 'it-IT' });
    contesti.push(ctx);
    await ctx.route('**/api/**', async r => {
      const q = r.request(), u = new URL(q.url());
      if (q.method() === 'GET') {
        // Scheda di un ordine finto (elenco preso dalla demo): l'adattatore degli ordini la legge prima di scrivere.
        const id = u.pathname.match(/^\/api\/m\/ordini\/([^/]+)$/)?.[1];
        if (id && stato.ordiniFinti.has(decodeURIComponent(id))) return r.fulfill(json({ ordine: {} }));
        return r.continue();
      }
      fermate.push(`${nome}: ${q.method()} ${u.pathname}`);
      stato.arrivi.push({ nome, percorso: u.pathname, t: Date.now() });
      if (stato.modo === 'trattieni') { stato.trattenute.push(r); return; }
      if (stato.modo === 'conferma') return r.fulfill(json({}));
      return r.fulfill(json({ message: 'fermata dalla prova' }, stato.rifiuto));
    });
    await ctx.addInitScript(() => {
      window.__avvisi = [];
      const guarda = n => {
        if (n.nodeType !== 1) return;
        for (const e of [n, ...n.querySelectorAll('.toast')]) if (e.matches('.toast')) window.__avvisi.push({ t: Date.now(), testo: e.textContent.replace(/\s+/g, ' ').trim(), attenzione: e.classList.contains('is-warn') });
      };
      new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(guarda))).observe(document, { childList: true, subtree: true });
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(8000); // un comando che manca fallisce presto: il caso lo segna come errore
    p.on('pageerror', e => errori.push(`${nome}: ${String(e).slice(0, 200)}`));
    // 503 e 403 sono i rifiuti della prova; un 404 durante un caso con elenchi finti è la lettura di una riga finta che il
    // database non ha (per esempio la scheda di una campagna della demo).
    p.on('console', m => { if (m.type() === 'error' && !/status of (503|403)/.test(m.text()) && !(stato.finti && /status of 404/.test(m.text()))) errori.push(`${nome}: ${m.text().slice(0, 200)}`); });
    // Pagina dello stesso indirizzo senza il pannello: la modalità si sceglie prima che il pannello parta.
    await p.goto(`${BASE}/ishtar-lab/moduli/moduli.css`);
    await p.evaluate(m => localStorage.setItem('ishtar:modalita-dati', m), modalita);
    await p.goto(`${BASE}/ishtar-lab/${indirizzo}`);
    await p.waitForFunction(m => window.IshtarModuli?.modalita === m && (m === 'demo' || window.IshtarModuli.reali?.size >= 20), modalita, { timeout: 45000 });
    // I casi sui prodotti prendono il primo prodotto del catalogo: col PC carico il catalogo arriva dopo i moduli (27/12: 3 s) e
    // la prova lo leggeva vuoto. Si aspetta che sia pronto.
    await p.waitForFunction(() => window.IshtarCatalog?.ready === true, null, { timeout: 45000 });
    await p.waitForTimeout(1200);
    return p;
  }
  const avvisi = (p, da = 0) => p.evaluate(da => window.__avvisi.filter(a => a.t >= da), da).catch(() => []);
  // Chiavi con cui le pagine chiedono la conferma (moduli/esiti.mjs → confermato del motore o del catalogo): una coppia con
  // la chiave sbagliata farebbe sparire la frase coi dati reali anche quando il salvataggio riesce, e i casi rifiutati non
  // lo vedrebbero. Una chiave che il motore non conosce non arriva a confermato: non si annota, e il caso lo segna.
  // Per ogni conferma si annota anche quando la promessa si chiude: con la scrittura trattenuta deve essere ancora aperta
  // (aspetta davvero il giro, non risponde «no» perché il giro non c'era ancora), dopo il rifiuto chiusa (fermo() non resta appeso).
  const annotaChiavi = p => p.evaluate(() => {
    window.__conferme = [];
    const m = window.IshtarModuli, c = window.IshtarCatalog;
    const segna = (k, promessa) => {
      const x = { k, fatto: false }; window.__conferme.push(x);
      Promise.resolve(promessa).then(() => { x.fatto = true; }, () => { x.fatto = true; });
      return promessa;
    };
    if (!m.__annotato) { const f = m.confermato.bind(m); m.confermato = k => segna(k, f(k)); m.__annotato = true; }
    if (c && !c.__annotato) { const f = c.confermato.bind(c); c.confermato = ids => segna('products', f(ids)); c.__annotato = true; }
  });
  const conferme = p => p.evaluate(() => window.__conferme.map(x => ({ k: x.k, fatto: x.fatto })));
  const successo = (lista, re) => lista.filter(a => !a.attenzione && re.test(a.testo));
  // Le finestre del pannello sono div non modali: Escape e il cambio di pagina non sempre le chiudono, e una rimasta aperta
  // copre o confonde i campi del caso dopo. Si chiudono col loro «Chiudi».
  const vai = async (p, indirizzo) => {
    await p.keyboard.press('Escape').catch(() => {});
    for (const b of await p.locator('[role=dialog] button[aria-label="Chiudi"]:visible').all()) await b.click({ timeout: 2000 }).catch(() => {});
    // Il pannello toglie la pagina di prima con un'animazione e mette la nuova quando finisce. Col PC carico (27/12: memoria
    // impegnata al 96%) i fotogrammi arrivano così di rado che l'animazione dura decine di secondi, e un altro cambio di pagina
    // la fa ripartire: la prova restava ferma sulla pagina di prima. Si aspetta che la pagina sia cambiata davvero.
    const passa = async h => {
      const uguale = await p.evaluate(h => { const x = location.hash === h; window.__vista = document.querySelector('.view')?.firstElementChild ?? null; location.hash = h; return x; }, h);
      if (!uguale) await attendi(() => p.evaluate(() => !!document.querySelector('.view')?.firstElementChild && !window.__vista?.isConnected), 45000);
    };
    await passa('#/home'); await p.waitForTimeout(400);
    await passa(indirizzo); await p.waitForTimeout(1300);
  };
  // Ora dell'ultimo gesto di un caso (il tempo della frase in demo si conta da qui, non dalle finestre aperte prima).
  let clic = 0;
  const premi = async loc => { clic = Date.now(); await loc.click(); };
  // Motore fermo (nessun giro in corso né in attesa) e coda del catalogo vuota.
  const quieto = p => attendi(() => p.evaluate(() => {
    const m = window.IshtarModuli, c = window.IshtarCatalog;
    return !m.inCorso && !m.timer && !c?.flushing && !c?.pendingWrites?.size;
  }), 15000);

  // Comandi delle pagine, con i nomi italiani che il pannello mostra.
  const campo = (p, etichetta) => p.locator('label, .field').filter({ hasText: etichetta }).locator('input, textarea, select').last();
  // Campo della finestra aperta, con l'etichetta che comincia col testo dato: con gli elenchi della demo le righe delle
  // pagine hanno campi nascosti con le stesse etichette («Nome», «Codice»), e «Tipo: Sconto percentuale» contiene
  // «percentuale».
  const campoFinestra = (p, etichetta) => p.locator('[role=dialog]:visible').last().locator('label, .field')
    .filter({ hasText: new RegExp(`^${etichetta.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) }).locator('input, textarea, select').first();
  const bottone = (p, nome) => p.getByRole('button', { name: nome, exact: typeof nome === 'string' });
  const interruttore = (p, nome) => p.getByRole('switch', { name: nome, exact: true }).first();
  const nuovoValore = async (c, a, b) => ((await c.inputValue()) === a ? b : a);

  // Impostazioni › Negozio: ragione sociale nuova e «Salva i dati». Restituisce l'ora del clic.
  const salvaNegozio = async (p, valore) => {
    const c = p.locator('label.field', { hasText: 'Ragione sociale' }).locator('input');
    await c.waitFor({ timeout: 20000 });
    await c.fill(valore);
    await p.waitForTimeout(200);
    const t = Date.now();
    await p.locator('button', { hasText: /^Salva i dati$/ }).first().click();
    return t;
  };
  const NEGOZIO = /^Dati del negozio salvati/;
  const cambiaPrezzo = async p => {
    const c = p.getByLabel('Prezzo in euro', { exact: true });
    await c.waitFor({ timeout: 15000 });
    await c.fill(await nuovoValore(c, '99', '98'));
    await c.press('Enter');
    await c.blur().catch(() => {});
  };

  // Una voce per frase di successo dell'inventario. chiave: elenco del motore che la frase aspetta (products = coda del
  // catalogo); finti: elenchi presi dalla demo quando nel database sono vuoti; reali: si usa l'elenco vero.
  const CASI = [
    { id: 'tariffa', pagina: '#/settings/shipping', chiave: 'settings', soloBrowser: true, azione: async p => {
      const c = p.getByLabel('Consegna standard', { exact: true }); await c.fill(await nuovoValore(c, '7,90', '8,90')); clic = Date.now(); await c.press('Tab'); } },
    { id: 'ritiro', pagina: '#/settings/shipping', chiave: 'settings', soloBrowser: true, azione: p => premi(interruttore(p, 'Ritiro in negozio')) },
    { id: 'annuncio', pagina: '#/channels/storefront', chiave: 'settings', soloBrowser: true, azione: async p => {
      const c = campo(p, 'Barra degli annunci'); await c.fill(await nuovoValore(c, 'Prova S01b', 'Prova S01b bis')); clic = Date.now(); await c.press('Tab'); } },
    { id: 'pagina-menu', pagina: '#/channels/storefront', chiave: 'pages', finti: ['pages'], azione: p => premi(interruttore(p, 'Home visibile')) },
    { id: 'trattativa-nuova', pagina: '#/channels/wholesale', chiave: 'deals', finti: ['stockists', 'deals'], azione: async p => {
      await bottone(p, 'Nuova trattativa').click(); await p.waitForTimeout(500);
      await campoFinestra(p, 'Oggetto').fill('Prova S01b'); await campoFinestra(p, 'Pezzi').fill('10'); await campoFinestra(p, 'Valore').fill('100');
      await premi(bottone(p, 'Aggiungi trattativa')); } },
    { id: 'trattativa-sposta', pagina: '#/channels/wholesale', chiave: 'deals', finti: ['stockists', 'deals'], azione: async p => {
      await bottone(p, 'Sposta Kiln House').click(); await p.waitForTimeout(400); await premi(p.getByRole('menuitem', { name: 'Campioni inviati', exact: true })); } },
    { id: 'newsletter', pagina: '#/customers/people/c100', chiave: 'customers', finti: ['customers'], azione: async p => { // dal ticket 10a l'interruttore apre una finestra: si scrive confermandola
      await interruttore(p, 'Newsletter').click(); const f = p.locator('dialog.il-azioni-dialog[open]'); await f.waitFor();
      if (await f.locator('[name=fonte]').count()) await f.locator('[name=fonte]').selectOption('negozio');
      await premi(f.locator('[type=submit]')); } },
    { id: 'codice-attivo', pagina: '#/discounts/codes', chiave: 'discounts', finti: ['discounts'], azione: p => premi(interruttore(p, 'SALTWATER10 attivo')) },
    { id: 'carta-emessa', pagina: '#/discounts/gift', chiave: 'giftcards', finti: ['giftcards', 'customers'], azione: async p => {
      await bottone(p, 'Emetti carta regalo').click(); await p.waitForTimeout(500); await premi(bottone(p, /^Emetti \d/)); } },
    { id: 'carta-sospesa', pagina: '#/discounts/gift', chiave: 'giftcards', finti: ['giftcards'], azione: p => premi(interruttore(p, 'Carta regalo K7Q2 attiva')) },
    { id: 'richiesta-aiuto', pagina: '#/help', chiave: 'tickets', azione: async p => {
      await campo(p, 'Oggetto').fill('Prova S01b'); await campo(p, 'Cosa succede?').fill('Prova della frase di successo.');
      await premi(bottone(p, 'Invia richiesta')); } },
    { id: 'riordino', pagina: '#/home', chiave: 'products', azione: p => premi(bottone(p, 'Riordina').first()) },
    { id: 'evasione', pagina: '#/orders/all/{daPreparare}', chiave: 'orders', finti: ['orders', 'customers'], azione: p => premi(bottone(p, /^Segna (preparato|spedito|consegnato)$/)) },
    { id: 'pagato', pagina: '#/orders/all/{nonPagato}', chiave: 'orders', finti: ['orders', 'customers'], azione: p => premi(bottone(p, 'Segna pagato')) },
    // L'unico prodotto in vendita è esaurito e il dialogo non lo lascia scegliere: prima un pezzo in più (in demo resta nel
    // browser; coi dati reali la prova conferma con un 200 finto la scrittura del catalogo, il database non cambia).
    // Nessun elenco finto: coi clienti finti una creazione rifiutata ripartiva a ogni rilettura (prova del 27/12). Coi dati
    // reali il database non ha clienti e senza cliente «Crea ordine» non crea niente (la finestra resta aperta): si annota
    // che nessuna scrittura parte e nessuna frase compare.
    { id: 'ordine-nuovo', pagina: '#/orders/all', chiave: 'orders', scorta: true, senzaClienti: true, azione: async p => {
      await bottone(p, 'Nuovo ordine').first().click(); await p.waitForTimeout(600);
      const cliente = p.getByRole('dialog').locator('select').first();
      if (await cliente.locator('option').count() > 1) await cliente.selectOption({ index: 1 });
      const prodotto = p.getByLabel('Prodotto da aggiungere', { exact: true });
      await prodotto.selectOption(await prodotto.evaluate(s => [...s.options].find(o => o.value && !o.disabled)?.value));
      await bottone(p, 'Aggiungi').click(); await p.waitForTimeout(200); await premi(bottone(p, 'Crea ordine')); } },
    { id: 'cliente-nuovo', pagina: '#/customers/people', chiave: 'customers', azione: async p => {
      await bottone(p, 'Aggiungi cliente').first().click(); await p.waitForTimeout(500);
      await campoFinestra(p, 'Nome e cognome').fill('Prova Esse'); await campoFinestra(p, 'Email').fill('prova.s01b@esempio.test');
      await premi(bottone(p, 'Aggiungi cliente').last()); } },
    { id: 'codice-nuovo', pagina: '#/discounts/codes', chiave: 'discounts', finti: ['discounts'], azione: async p => {
      await bottone(p, 'Nuovo codice').click(); await p.waitForTimeout(500);
      await campoFinestra(p, 'Codice').fill('PROVAS01B'); await campoFinestra(p, 'Percentuale').fill('10'); await premi(bottone(p, 'Crea codice')); } },
    { id: 'campagna-nuova', pagina: '#/marketing/campaigns', chiave: 'campaigns', finti: ['campaigns', 'discounts'], azione: async p => {
      await bottone(p, 'Nuova campagna').click(); await p.waitForTimeout(500);
      await campoFinestra(p, 'Nome').fill('Prova S01b'); await campoFinestra(p, 'Oggetto').fill('Prova'); await premi(bottone(p, 'Programma')); } },
    { id: 'reso-passo', pagina: '#/orders/returns/R-224', chiave: 'returns', finti: ['returns', 'orders', 'customers'], azione: p => premi(bottone(p, 'Approva')) },
    { id: 'campagna-invia', pagina: '#/marketing/campaigns', chiave: 'campaigns', finti: ['campaigns'], azione: async p => {
      await bottone(p, 'Invia ora').first().click(); await p.waitForTimeout(500); await premi(bottone(p, 'Invia ora').last()); } },
    { id: 'campagna-duplica', pagina: '#/marketing/campaigns', chiave: 'campaigns', finti: ['campaigns'], azione: p => premi(bottone(p, 'Duplica').first()) },
    { id: 'automazione', pagina: '#/marketing/automations', chiave: 'automations', azione: p => premi(p.locator('.view [role=switch]').first()) },
    // Coi dati reali il periodo predefinito (30 giorni dall'ora vera) esclude gli ordini della demo: si sceglie «Sempre».
    { id: 'ordini-avanti', pagina: '#/orders/all', chiave: 'orders', finti: ['orders', 'customers'], azione: async p => {
      await p.locator('select.il-ordini-periodo').selectOption({ label: 'Sempre' }); await p.waitForTimeout(400);
      await bottone(p, /^Da preparare/).first().click(); await p.waitForTimeout(600);
      await p.getByRole('checkbox', { name: /^Seleziona #/ }).first().click(); await p.waitForTimeout(300);
      await premi(bottone(p, 'Avanza')); } },
    { id: 'bozza-eliminata', pagina: '#/orders/drafts', chiave: 'drafts', finti: ['drafts', 'customers'], azione: async p => {
      await bottone(p, 'Elimina').first().click(); await p.waitForTimeout(500); await premi(bottone(p, 'Elimina bozza')); } },
    { id: 'prezzo', pagina: '#/products/catalogue/{prodotto}', chiave: 'products', azione: async p => { clic = Date.now(); await cambiaPrezzo(p); } },
    { id: 'in-vendita', pagina: '#/products/catalogue/{prodotto}', chiave: 'products', azione: p => premi(interruttore(p, 'In vendita')) },
    { id: 'collezione', pagina: '#/products/collections', chiave: 'collections', finti: ['collections'], azione: p => premi(p.locator('.view [role=switch]').first()) },
    { id: 'accesso', pagina: '#/settings/team', chiave: 'staff', finti: ['staff'], azione: async p => {
      const s = p.getByLabel('Collaboratore Demo 1 access', { exact: true });
      const altra = await s.evaluate(e => [...e.options].find(o => !o.selected)?.value); clic = Date.now(); await s.selectOption(altra); } },
    { id: 'attivo', pagina: '#/settings/team', chiave: 'staff', finti: ['staff'], soloDemo: true,
      assente: p => p.getByRole('switch', { name: 'Collaboratore Demo 1 active', exact: true }).count(),
      azione: p => premi(interruttore(p, 'Collaboratore Demo 1 active')) },
    { id: 'invito', pagina: '#/settings/team', chiave: 'staff', azione: async p => {
      await bottone(p, 'Invita').click(); await p.waitForTimeout(500);
      await campoFinestra(p, 'Nome').fill('Prova Esse'); await campoFinestra(p, 'Email').fill('prova.s01b@esempio.test');
      await premi(bottone(p, 'Invia invito')); } },
    { id: 'board-ordini', pagina: '#/orders/packing', chiave: 'orders', finti: ['orders', 'customers'], azione: p => premi(bottone(p, 'Sposta in Preparati').first()) },
  ];
  // Pagina App originale (frasi «… is on/off», «… uninstalled», «… installed and switched on»): nascosta dal ticket 21.
  const APP_NASCOSTA = p => p.evaluate(async () => {
    const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const conta = () => {
      const c = [...document.querySelectorAll('[role=switch]'), ...[...document.querySelectorAll('button')].filter(b => /^(Disinstalla|Installa)\b/.test(b.textContent.trim()))];
      return { nelDom: c.length, visibili: c.filter(vis).length };
    };
    const esplora = conta();
    location.hash = '#/apps/installed'; await new Promise(r => setTimeout(r, 1200));
    return { segno: document.documentElement.hasAttribute('data-il-app'), esplora, collegate: conta() };
  });
  // Avvisi che non annunciano un salvataggio: campi che il database non ha (consulente, 27/12) e, coi dati reali, il
  // catalogo che rimette le scorte vere quando un ordine nuovo le muove nel browser (dice che non è cambiato niente).
  const CONSENTITE = [/^Salvato solo in questo browser \(.+\): il database non ha questi campi\./,
    /^Azione dimostrativa: scorte e prezzi reali del catalogo non sono stati modificati\./];

  const esito = { inventario: [] };
  let demo = null, prodotto = null, esaurito = null;
  const ordini = {};
  const indirizzo = pagina => pagina.replace('{prodotto}', prodotto).replace('{daPreparare}', ordini.daPreparare).replace('{nonPagato}', ordini.nonPagato);
  // Un pezzo in più al prodotto in vendita esaurito, perché il dialogo «Nuovo ordine» lo lasci scegliere. In demo resta nel
  // browser; coi dati reali la scrittura del catalogo riceve un 200 finto dalla prova (il database non cambia).
  const unPezzo = async (p, modalita) => {
    if (!esaurito) return;
    await vai(p, `#/products/catalogue/${esaurito}`);
    if (modalita === 'reale') stato.modo = 'conferma';
    try {
      await bottone(p, 'Uno in più: pezzi').click();
      await p.waitForTimeout(400);
      if (modalita === 'reale') await quieto(p);
    } finally { stato.modo = 'rifiuta'; }
  };
  try {
    // ── Demo: copia degli elenchi (prima di ogni clic), pilota e frasi dell'inventario ──
    {
      const p = await apri('demo', 'demo', '#/settings/store');
      demo = await p.evaluate(() => JSON.parse(localStorage.getItem('lumelle:data') || '{}'));
      prodotto = await p.evaluate(() => window.IshtarCatalog?.data?.products?.[0]?.id ?? null);
      esaurito = await p.evaluate(() => (window.IshtarCatalog?.data?.products || []).find(x => x.status === 'active' && !(Number(x.stock) > 0))?.id ?? null);
      ordini.daPreparare = (demo.orders || []).find(o => o.fulfil === 'unfulfilled')?.id;
      ordini.nonPagato = (demo.orders || []).find(o => o.pay === 'pending')?.id;
      const a = fermate.length;
      const clicNegozio = await salvaNegozio(p, 'Prova S01b demo');
      await attendi(async () => successo(await avvisi(p, clicNegozio), NEGOZIO).length > 0, 3000);
      const frase = successo(await avvisi(p, clicNegozio), NEGOZIO)[0];
      esito.demo = { frase: frase?.testo ?? null, msDopoIlClic: frase ? frase.t - clicNegozio : null, scritture: fermate.slice(a) };
      esito.appDemo = await (async () => { await vai(p, '#/apps'); return APP_NASCOSTA(p); })().catch(e => ({ errore: String(e).slice(0, 160) }));
      // «Nuovo prodotto» in demo: la scheda del catalogo si ferma con l'avviso «solo dati reali».
      esito.nuovoProdottoDemo = await (async () => {
        await vai(p, '#/products/catalogue');
        const t0 = Date.now();
        await bottone(p, 'Nuovo prodotto').first().click();
        await p.waitForTimeout(800);
        return { scheda: await p.locator('#il-product-form').isVisible().catch(() => false), avvisi: (await avvisi(p, t0)).map(x => x.testo) };
      })().catch(e => ({ errore: String(e).slice(0, 160) }));
      for (const caso of CASI) {
        const voce = { id: caso.id, chiave: caso.chiave, finti: caso.finti || [] };
        esito.inventario.push(voce);
        try {
          if (caso.scorta) await unPezzo(p, 'demo');
          await vai(p, indirizzo(caso.pagina));
          const f0 = fermate.length, t0 = Date.now();
          clic = t0;
          await caso.azione(p);
          await attendi(async () => (await avvisi(p, t0)).some(x => !x.attenzione), caso.attesaDemo ?? 2500);
          const prima = (await avvisi(p, t0)).find(x => !x.attenzione);
          voce.demo = { frase: prima?.testo ?? null, ms: prima ? prima.t - clic : null, scritture: fermate.length - f0 };
          if (caso.id === 'campagna-duplica' && prima) {
            // «Annulla» dell'avviso: il kit mostra un secondo avviso?
            const t1 = Date.now();
            await p.locator('.toast button', { hasText: 'Annulla' }).last().click().catch(e => { voce.annulla = String(e).slice(0, 80); });
            await p.waitForTimeout(1500);
            esito.annulla = (await avvisi(p, t1)).map(x => ({ testo: x.testo, attenzione: x.attenzione }));
          }
        } catch (e) { voce.demo = { errore: String(e).slice(0, 160) }; }
        await p.keyboard.press('Escape').catch(() => {});
      }
    }

    // ── Dati reali ──
    const p = await apri('reale', 'reale', '#/settings/store');
    await p.waitForFunction(() => window.IshtarModuli.reali.has('settings'), null, { timeout: 20000 });
    stato.ordiniFinti = new Set((demo.orders || []).map(o => String(o.id)));
    {
      // 1. Pilota: risposta trattenuta, poi rifiutata.
      stato.modo = 'trattieni';
      const a = stato.arrivi.length;
      const clic = await salvaNegozio(p, 'Prova S01b rifiutata');
      const arrivata = await attendi(() => stato.arrivi.slice(a).some(x => x.percorso === '/api/m/impostazioni/negozio'), 10000);
      await p.waitForTimeout(3000);
      const durante = await avvisi(p, clic);
      stato.modo = 'rifiuta';
      const risposta = await rilascia(json({ message: 'rifiutata dalla prova' }, 503));
      await attendi(async () => (await avvisi(p, risposta)).some(x => /^Non salvato \(impostazioni\)/.test(x.testo)), 10000);
      await p.waitForTimeout(1500);
      const dopo = await avvisi(p, clic);
      esito.rifiutata = { arrivata, durante: durante.map(x => x.testo), dopo: dopo.map(x => x.testo), successi: successo(dopo, NEGOZIO).length,
        nonSalvato: dopo.some(x => x.attenzione && /^Non salvato \(impostazioni\)/.test(x.testo)) };
      await p.screenshot({ path: 'outputs/prove-s01b/negozio-rifiutato.png' });
      // Pilota: risposta trattenuta, poi confermata con un 200 finto (il database non cambia: la rilettura vera rimette i suoi valori).
      await quieto(p);
      await p.waitForTimeout(800);
      stato.modo = 'trattieni';
      const b = stato.arrivi.length;
      const clic2 = await salvaNegozio(p, 'Prova S01b confermata');
      const arrivata2 = await attendi(() => stato.arrivi.slice(b).some(x => x.percorso === '/api/m/impostazioni/negozio'), 10000);
      await p.waitForTimeout(2000);
      const durante2 = await avvisi(p, clic2);
      stato.modo = 'conferma';
      const risposta2 = await rilascia(json({}));
      await attendi(async () => successo(await avvisi(p, clic2), NEGOZIO).length > 0, 10000);
      const dopo2 = await avvisi(p, clic2);
      const frase = successo(dopo2, NEGOZIO)[0];
      esito.confermata = { arrivata: arrivata2, durante: durante2.map(x => x.testo), successiDurante: successo(durante2, NEGOZIO).length,
        frase: frase?.testo ?? null, dopoLaRisposta: frase ? frase.t >= risposta2 : null, msDopoLaRisposta: frase ? frase.t - risposta2 : null };
      stato.modo = 'rifiuta';
      await quieto(p);
      await p.screenshot({ path: 'outputs/prove-s01b/negozio-confermato.png' });
    }

    // Elenchi della demo dati al motore come letti dal server: copia del server = stato, quindi nessun giro parte.
    const riempi = chiavi => p.evaluate(async ({ chiavi, dati }) => {
      const m = window.IshtarModuli, kit = await import('/ishtar-lab/assets/kit-BLRx7j0_.js');
      m.applica(dati);
      for (const k of chiavi) m.server.set(k, JSON.parse(JSON.stringify(kit.wt[k])));
    }, { chiavi, dati: Object.fromEntries(chiavi.map(k => [k, demo[k]])) });

    esito.appReale = await (async () => { await vai(p, '#/apps'); return APP_NASCOSTA(p); })().catch(e => ({ errore: String(e).slice(0, 160) }));
    // 4. «Nuovo prodotto» coi dati reali: si apre la scheda del catalogo, non il dialog originale (poi si chiude).
    esito.nuovoProdottoReale = await (async () => {
      await vai(p, '#/products/catalogue');
      await bottone(p, 'Nuovo prodotto').first().click();
      const scheda = await p.locator('#il-product-form').waitFor({ timeout: 8000 }).then(() => true, () => false);
      const titolo = await p.locator('dialog[open] h2, dialog[open] h3').first().textContent().catch(() => null);
      await p.keyboard.press('Escape').catch(() => {});
      if (await p.locator('#il-product-form').isVisible().catch(() => false)) await p.locator('dialog[open] .il-close').first().click().catch(() => {});
      return { scheda, titolo, chiusa: !(await p.locator('#il-product-form').isVisible().catch(() => false)) };
    })().catch(e => ({ errore: String(e).slice(0, 160) }));

    // 2. Inventario coi dati reali: scritture trattenute 2 s, poi rifiutate.
    stato.rifiuto = 403;
    for (const caso of CASI) {
      const voce = esito.inventario.find(v => v.id === caso.id);
      try {
        await quieto(p);
        if (caso.scorta) await unPezzo(p, 'reale');
        stato.finti = Boolean(caso.finti?.length);
        if (stato.finti) await riempi(caso.finti);
        await vai(p, indirizzo(caso.pagina));
        if (caso.soloDemo) { voce.reale = { soloDemo: true, comandi: await caso.assente(p) }; continue; }
        const giri = await p.evaluate(() => window.IshtarModuli.giri);
        await annotaChiavi(p);
        stato.modo = 'trattieni';
        const a0 = stato.arrivi.length, t0 = Date.now();
        await caso.azione(p);
        await attendi(async () => stato.arrivi.length > a0 || await p.evaluate(g => {
          const m = window.IshtarModuli; return m.esitiGiri.some(x => x.n > g && x.finito) && !m.inCorso && !m.timer;
        }, giri), 8000);
        await p.waitForTimeout(2000);
        const durante = await avvisi(p, t0), confermeDurante = await conferme(p);
        stato.modo = 'rifiuta';
        await rilascia(json({ message: 'rifiutata dalla prova' }, 403));
        await quieto(p);
        await p.waitForTimeout(1200);
        // Le riletture dopo il rifiuto vanno al server vero: si aspetta che le conferme si chiudano, fino a 20 s.
        await attendi(async () => (await conferme(p)).every(x => x.fatto), 20000);
        const dopo = await avvisi(p, t0), confermeDopo = await conferme(p);
        const giro = await p.evaluate(({ g, k }) => {
          const x = window.IshtarModuli.esitiGiri.find(x => x.n > g && x.toccati.has(k));
          return x ? { n: x.n, scritture: x.elenchi.get(k)?.scritture ?? 0, pulito: !!x.elenchi.get(k)?.pulito, errori: x.errori } : null;
        }, { g: giri, k: caso.chiave });
        const richieste = stato.arrivi.slice(a0).map(x => x.percorso);
        if (caso.senzaClienti) voce.senzaClienti = await p.evaluate(() => ({ clienti: window.IshtarModuli.server.get('customers')?.length ?? null,
          finestraAperta: [...document.querySelectorAll('[role=dialog]')].some(d => d.getBoundingClientRect().width > 0 && /Nuovo ordine/.test(d.textContent)) }));
        voce.reale = {
          chiavi: confermeDopo.map(x => x.k),
          aperteDurante: confermeDurante.filter(x => !x.fatto).length,
          aperteDopo: confermeDopo.filter(x => !x.fatto).length,
          toccato: caso.chiave === 'products' ? richieste.includes('/api/catalogo') : Boolean(giro),
          scritture: caso.chiave === 'products' ? richieste.filter(x => x === '/api/catalogo').length : giro?.scritture ?? 0,
          errori: giro?.errori ?? null, richieste,
          duranteSuccessi: durante.filter(x => !x.attenzione && !CONSENTITE.some(r => r.test(x.testo))).map(x => x.testo),
          successi: dopo.filter(x => !x.attenzione && !CONSENTITE.some(r => r.test(x.testo))).map(x => x.testo),
          consentite: dopo.filter(x => CONSENTITE.some(r => r.test(x.testo))).map(x => x.testo),
          avvisi: dopo.filter(x => x.attenzione).map(x => x.testo),
        };
      } catch (e) { voce.reale = { errore: String(e).slice(0, 160) }; stato.modo = 'rifiuta'; await rilascia(json({ message: 'rifiutata dalla prova' }, 403)); }
      await p.keyboard.press('Escape').catch(() => {});
      await quieto(p);
      stato.finti = false;
    }
    await p.screenshot({ path: 'outputs/prove-s01b/inventario-reale.png' });

    // 3a. Coda del catalogo, risposta confermata: prezzo di un prodotto vero (il 200 è finto, il database non cambia).
    try {
      await quieto(p);
      await vai(p, `#/products/catalogue/${prodotto}`);
      stato.modo = 'trattieni';
      const a0 = stato.arrivi.length, t0 = Date.now();
      await cambiaPrezzo(p);
      const arrivata = await attendi(() => stato.arrivi.slice(a0).some(x => x.percorso === '/api/catalogo'), 8000);
      await p.waitForTimeout(2000);
      const durante = await avvisi(p, t0);
      stato.modo = 'conferma';
      const risposta = await rilascia(json({}));
      await attendi(async () => (await avvisi(p, t0)).some(x => !x.attenzione), 8000);
      const frase = (await avvisi(p, t0)).find(x => !x.attenzione);
      esito.catalogoConfermato = { arrivata, successiDurante: durante.filter(x => !x.attenzione).map(x => x.testo), frase: frase?.testo ?? null,
        dopoLaRisposta: frase ? frase.t >= risposta : null, msDopoLaRisposta: frase ? frase.t - risposta : null };
    } catch (e) { esito.catalogoConfermato = { errore: String(e).slice(0, 160) }; }
    stato.modo = 'rifiuta'; await rilascia(json({ message: 'fermata dalla prova' }, 403));
    // 3b. Board degli ordini (modulo), risposta confermata: ordine finto, scheda data dalla prova, «avanza» confermato.
    try {
      await quieto(p);
      await riempi(['orders', 'customers']);
      await vai(p, '#/orders/packing');
      stato.modo = 'trattieni';
      const a0 = stato.arrivi.length, t0 = Date.now();
      await bottone(p, 'Sposta in Preparati').first().click();
      const arrivata = await attendi(() => stato.arrivi.slice(a0).some(x => /^\/api\/m\/ordini\/[^/]+\/avanza$/.test(x.percorso)), 8000);
      await p.waitForTimeout(2000);
      const durante = await avvisi(p, t0);
      stato.modo = 'conferma';
      const risposta = await rilascia(json({}));
      await attendi(async () => (await avvisi(p, t0)).some(x => !x.attenzione), 8000);
      const frase = (await avvisi(p, t0)).find(x => !x.attenzione);
      esito.boardConfermata = { arrivata, richieste: stato.arrivi.slice(a0).map(x => x.percorso), successiDurante: durante.filter(x => !x.attenzione).map(x => x.testo),
        frase: frase?.testo ?? null, dopoLaRisposta: frase ? frase.t >= risposta : null, msDopoLaRisposta: frase ? frase.t - risposta : null };
    } catch (e) { esito.boardConfermata = { errore: String(e).slice(0, 160) }; }
    stato.modo = 'rifiuta'; await rilascia(json({ message: 'fermata dalla prova' }, 403));
    await quieto(p);
  } finally {
    for (const r of stato.trattenute.splice(0)) await r.fulfill(json({ message: 'fermata dalla prova' }, 503)).catch(() => {});
    for (const ctx of contesti) { await ctx.unrouteAll({ behavior: 'ignoreErrors' }); await ctx.close(); }
  }
  return { esito, fermate, errori };
}
