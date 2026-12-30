// S02 dei salvataggi (27/12/2026, UX-10): le modifiche in attesa nei casi trovati dalle revisioni indipendenti, provati nel
// pannello vero. `prova-salvataggi.js` prova che cosa resta chiudendo; qui che cosa succede dopo: riavvio vero del browser, server
// spento o lento all'apertura, creazioni, eliminazioni, rifiuti, numeri provvisori uguali, altre finestre, demo, copia, catalogo.
// Coi dati veri in sola lettura: ogni richiesta che non è GET si ferma qui. Clienti, ordini, cassa, campagne, una collezione e il
// catalogo arrivano da un server finto CON STATO, che si può spegnere (502 su tutto), rallentare o far rifiutare. Ogni caso apre un
// profilo suo (contesto nuovo) e scrive dallo stato del pannello, la funzione che usano le pagine; «Invia» e «Scarta» si premono
// davvero in «Origine dei dati». Gli esiti sono ricavati dai fatti: richieste arrivate, stato del server finto, righe, avvisi.
// Casi: apertura (senza toccare niente non resta né parte niente, anche con un prodotto che il catalogo non ha); riavvio (il
// processo del browser si chiude e si riapre sulla stessa cartella); primaLettura; spento (server spento all'apertura, poi torna);
// creazione (rifiutata con la sua scheda aperta, mentre dal sito arriva un cliente); vendite (due non riuscite con lo stesso numero,
// la prima con la sua scheda aperta mentre dal sito arriva un ordine); rifiuto ed elimina; finestre (righe di un'altra finestra aperta, che poi si chiude); demo; copia; campagna;
// scorte (risposta persa, variazione contata una volta); prezzo (rifiutato dal catalogo); catalogoSpento (riaprendo a catalogo
// ancora fermo); avvisi (due avvisi del negozio spenti di fila col server che non scrive); esc (la finestra chiusa con Esc mentre
// «Invia» sta inviando); scontrino (numero stampato in cassa dopo una vendita battuta mentre un'altra non riusciva).
// Solo alcuni casi: ISHTAR_CASI=esc,scontrino davanti al lancio.
// Lancio: node tools/prove-schermo/esegui.mjs reale tools/prove-schermo/prova-attese.js (circa 4 minuti)
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  const browser = page.context().browser(), esito = {}, errori = [], ignote = [];
  const nodo = n => globalThis.process.getBuiltinModule(n), fs = nodo('node:fs'), os = nodo('node:os'), percorso = nodo('node:path');
  const attesa = ms => page.waitForTimeout(ms);
  await page.goto('about:blank');

  /* ───────────── Server finto ───────────── */

  const json = (corpo, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(corpo) });
  const cliente = (id, nome, cognome) => ({ id, nome, cognome, email: `${nome.toLowerCase()}@prova.test`, telefono: null, citta: null, creato_il: '2026-11-02T10:00:00.000Z', newsletter: false, note: '', rivenditore: false, gruppi: [] });
  const ordine = (id, numero, x = {}) => ({
    id, numero, canale: 'online', annullato: false, creato_il: '2026-12-20T10:00:00.000Z', pagamento: 'captured', evasione: 'not_fulfilled', cliente: null,
    righe: [{ id: `r_${id}`, sku: 'FIN-A', titolo: 'Tazza di prova', quantita: 1, prezzo: 10, pieno: 10, pagato: 10 }], importi: { spedizione: 0 }, consegna: [{ nome: 'Corriere' }],
    cronologia: [{ quando: '2026-12-20T10:00:00.000Z', titolo: 'Ordine creato' }], richieste: [], ordini: [{ id }], pagamenti: [], ...x,
  });
  const prodotto = (id, sku, name, x = {}) => ({
    id, sku, name, category: 'Abiti', gender: 'Donna', size: 'M', color: 'Nero', material: '', demo: false, custom: {}, status: 'active', description: '',
    photos: ['http://127.0.0.1:4273/brand/segnaposto-prodotto.svg'], price: 10, cost: 4, stock: 5, incoming: 0, reorder: 3, stock_locked: false, ...x,
  });
  // `rifiuta(riga)`: null, oppure { stato, messaggio } per rifiutare senza scrivere, con `dopo` per scrivere e poi perdere la risposta.
  const nuovoServer = () => ({
    clienti: [cliente('cus_s02_1', 'Anna', 'Prova'), cliente('cus_s02_2', 'Bruno', 'Esempio')], ordini: [], campagne: [], prodotti: [prodotto('prod_s02_a', 'FIN-A', 'Tazza di prova'), prodotto('prod_s02_b', 'FIN-B', 'Piatto di prova')],
    collezioni: [{ id: 'pcol_s02', titolo: 'Collezione di prova', descrizione: '', visibile: true, prodotti: [{ id: 'prod_s02_a' }, { id: 'prod_s02_assente' }] }],
    fonti: ['scorte', 'chat', 'recensioni', 'salute'].map(id => ({ id, attiva: true })),
    movimenti: new Set(), scritture: [], copie: [], n: 0, spento: false, numeriInFila: false, ritardo: 0, trattieni: null, rifiuta: () => null,
  });
  const di = (elenco, id) => elenco.find(x => x.id === id);
  function salvaProdotto(s, m) {
    const p = di(s.prodotti, m.id), uguale = (a, b) => (a ?? '') === (b ?? '');
    const conflitti = Object.entries(m.campi || {}).filter(([k, c]) => !uguale(p[k], c.dopo) && !c.prima.some(v => uguale(v, p[k]))).map(([campo]) => ({ campo, attuale: p[campo] ?? null }));
    if (conflitti.length) return json({ message: 'Modifica non salvata: il valore è cambiato altrove.', conflitti }, 412);
    for (const [k, c] of Object.entries(m.campi || {})) p[k] = c.dopo;
    for (const x of m.movimenti || []) if (!s.movimenti.has(x.id)) { s.movimenti.add(x.id); p.stock += x.differenza || 0; p.incoming += x.in_arrivo || 0; }
    return json({ product: p });
  }
  // Risposta del server finto, o undefined se la rotta non è sua.
  function rispondi(s, m, via, corpo) {
    const p = via.replace(/^\/api\/(m\/)?/, '').split('/'), [a, b, c, d] = p, leggi = m === 'GET', id = pre => `${pre}_s02_n${++s.n}`;
    if (a === 'clienti') {
      if (!b) { if (leggi) return json({ clienti: s.clienti, conteggio: s.clienti.length }); const x = { ...cliente(id('cus'), 'x', ''), ...corpo }; s.clienti.push(x); return json({ id: x.id }); }
      const x = di(s.clienti, b);
      if (!x) return b.startsWith('cus_s02') || !leggi ? json({ message: 'Cliente non trovato' }, 404) : undefined;
      if (leggi) return json({ cliente: x, indirizzi: [] });
      if (m === 'DELETE') { s.clienti = s.clienti.filter(y => y !== x); return json({ id: b }); }
      Object.assign(x, corpo);
      return json({ id: b });
    }
    if (a === 'ordini' && !b && leggi) return json({ ordini: s.ordini, conteggio: s.ordini.length });
    if (a === 'ordini' && b === 'bozze' && leggi) return json({ bozze: [] });
    if (a === 'ordini' && b === 'resi' && leggi) return json({ resi: [] });
    if (a === 'ordini' && b && di(s.ordini, b)) { if (leggi) return json({ ordine: di(s.ordini, b) }); if (c === 'annulla') di(s.ordini, b).annullato = true; return json({}); }
    if (a === 'cassa' && leggi) return json({ mancanti: [], prodotti: s.prodotti.map(x => ({ id: x.id, titolo: x.name, taglie: [{ offerte: [{ id: `of_${x.id}`, prezzo: x.price, disponibili: x.stock }] }] })) });
    if (a === 'cassa' && b === 'vendite' && !c) { const o = ordine(id('ord'), s.numeriInFila ? Math.max(0, ...s.ordini.map(x => x.numero)) + 1 : 700 + s.n, { canale: 'cassa', evasione: 'delivered' }); s.ordini.push(o); return json({ vendita: { id: o.id } }); }
    if (a === 'avvisi' && b === 'preferenze') { if (!leggi) for (const f of s.fonti) f.attiva = !corpo.disattivate.includes(f.id); return json({ fonti: s.fonti }); }
    if (a === 'marketing' && b === 'campagne') {
      if (!c && leggi) return json({ campagne: s.campagne });
      const x = di(s.campagne, c);
      if (x && d === 'invia') x.stato = 'in_invio';
      if (x) return json({ campagna: x });
    }
    if (a === 'catalogo' && b === 'collezioni') { if (!c && leggi) return json({ collezioni: s.collezioni }); if (di(s.collezioni, c)) { if ('titolo' in corpo) di(s.collezioni, c).titolo = corpo.titolo; if (corpo.prodotti) di(s.collezioni, c).prodotti = corpo.prodotti.map(x => ({ id: x })); return json({}); } }
    if (a === 'catalogo' && !b) return leggi ? json({ products: s.prodotti, fields: [], categories: [{ id: 'pcat_s02', name: 'Abiti' }] }) : corpo?.modifica ? salvaProdotto(s, corpo.modifica) : undefined;
    return undefined;
  }
  const collega = async (ctx, s) => {
    await ctx.route('**/api/**', async r => {
      const q = r.request(), m = q.method(), via = new URL(q.url()).pathname, corpo = m === 'GET' ? null : JSON.parse(q.postData() || '{}');
      if (m === 'POST' && via === '/api/backup/stato-browser') { s.copie.push(corpo); return r.fulfill(json({ salvato: 'prova-s02' })); }
      const nostra = via === '/api/catalogo' || via.startsWith('/api/m/') || via.startsWith('/api/catalogo/');
      if (m !== 'GET') s.scritture.push({ m, via, corpo });
      if (nostra && s.spento) return r.fulfill({ status: 502, contentType: 'text/html', body: '<p>Message: server dei dati non raggiungibile (prova)</p>' });
      if (m === 'GET' && s.trattieni && via === s.trattieni.via) await s.trattieni.fine;
      if (m !== 'GET' && s.ritardo) await attesa(s.ritardo);
      const no = m === 'GET' ? null : s.rifiuta({ m, via, corpo });
      if (no && !no.dopo) return r.fulfill(json({ message: no.messaggio ?? 'rifiutata dalla prova' }, no.stato)).catch(() => {});
      const risposta = rispondi(s, m, via, corpo);
      if (no) return r.abort('connectionreset').catch(() => {});
      if (risposta) return r.fulfill(risposta).catch(() => {});
      if (m === 'GET') return r.continue().catch(() => {});
      ignote.push(`${m} ${via}`);
      return r.fulfill(json({ message: 'fermata dalla prova' }, 403));
    });
    await ctx.addInitScript(() => {
      window.__avvisi = [];
      const guarda = n => { if (n.nodeType !== 1) return; for (const e of [n, ...n.querySelectorAll('.toast')]) if (e.matches('.toast')) window.__avvisi.push(e.textContent.replace(/\s+/g, ' ').trim()); };
      new MutationObserver(l => l.forEach(x => x.addedNodes.forEach(guarda))).observe(document, { childList: true, subtree: true });
    });
    return ctx;
  };

  /* ───────────── Attrezzi ───────────── */

  const nuovoProfilo = async s => collega(await browser.newContext({ viewport: { width: 1440, height: 900 } }), s);
  const apri = async (ctx, nome, via = 'customers', { letto = true } = {}) => {
    const p = await ctx.newPage();
    p.on('pageerror', e => errori.push(`${nome} pageerror: ${String(e).slice(0, 200)}`));
    p.on('console', x => { if (x.type() === 'error') errori.push(`${nome}: ${x.text().slice(0, 160)}`); });
    p.on('dialog', d => d.accept().catch(() => {}));
    await p.goto(`${BASE}#/${via}`);
    await p.waitForFunction(letto => window.IshtarModuli && document.querySelector('.il-modalita') && (!letto || IshtarModuli.modalita !== 'reale' || IshtarModuli.reali.size >= 20), letto, { timeout: 30000 });
    await p.evaluate(async () => { const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js'); window.__s02 = { stato: k.wt, cambia: k.it }; });
    await p.waitForTimeout(800);
    return p;
  };
  const cambiaNota = (p, id, n) => p.evaluate(([id, n]) => __s02.cambia(s => { s.customers.find(c => c.id === id).note = n; }), [id, n]);
  const notaIn = (p, id) => p.evaluate(id => __s02.stato.customers.find(c => c.id === id)?.note ?? null, id);
  const fermo = p => p.waitForFunction(() => !IshtarModuli.inCorso && !IshtarModuli.timer, null, { timeout: 20000 }).then(() => true, () => false);
  const aspetta = async (prova, ms = 15000) => { const fine = Date.now() + ms; while (Date.now() < fine) { if (await prova()) return true; await attesa(150); } return false; };
  const avvisi = (p, re) => p.evaluate(s => window.__avvisi.filter(t => new RegExp(s).test(t)), re.source);
  const contate = p => p.evaluate(() => Number(document.querySelector('.il-modalita')?.dataset.attese ?? 0));
  const aspettaAttese = (p, n, ms = 15000) => aspetta(async () => (await contate(p)) === n, ms);
  const archivio = p => p.evaluate(async () => (await IshtarAttese.tutteLeAttese()).map(r => `${r.elenco} ${r.operazione ?? 'coda'} ${r.stato}`));
  const vista = p => p.evaluate(() => {
    const d = document.querySelector('.il-modalita-dialog[open]'), una = t => t?.textContent.replace(/\s+/g, ' ').trim() ?? '';
    const riga = e => ({ chiave: e.dataset.chiave, stato: e.dataset.stato, titolo: una(e.querySelector('b')), cosa: una(e.querySelector('small')).split(' · ')[0], celle: [...e.querySelectorAll('tbody tr')].map(r => [...r.children].map(una)),
      testo: una(e.querySelector('.il-attese__stato')), bottoni: [...e.querySelectorAll('button')].map(b => una(b) + (b.disabled ? ' (spento)' : '')) });
    const voci = [...(d?.querySelectorAll('.il-attese__voce') ?? [])], a = document.activeElement;
    return { titolo: una(d?.querySelector('.il-attese h3')), esito: una(d?.querySelector('.il-attese__esito')), righe: voci.filter(e => !e.hasAttribute('data-altrove')).map(riga), altrove: voci.filter(e => e.hasAttribute('data-altrove')).map(riga),
      note: [...(d?.querySelectorAll('.il-attese__nota') ?? [])].map(una), fuoco: a && d?.contains(a) ? una(a) || a.className : null };
  });
  const apriElenco = async p => {
    if (!(await p.locator('.il-modalita-dialog[open]').count())) await p.locator('.il-modalita').first().click();
    await p.waitForSelector('.il-modalita-dialog[open]', { timeout: 6000 });
    await p.waitForTimeout(500);
    return vista(p);
  };
  const chiudiElenco = p => p.locator('.il-modalita-dialog .il-close').click().catch(() => {});
  const premi = (p, riga, come) => p.locator(`.il-modalita-dialog [data-chiave="${riga?.chiave}"] [data-${come}]`).click({ timeout: 8000 });
  // «Invia» e l'esito che si legge nella finestra.
  const invia = async (p, riga, come = 'invia') => {
    await premi(p, riga, come);
    await p.waitForFunction(() => { const d = document.querySelector('.il-modalita-dialog[open]'); return d && !/Invio…/.test(d.textContent) && d.querySelector('.il-attese__esito')?.textContent; }, null, { timeout: 20000 }).catch(() => {});
    await fermo(p); await p.waitForTimeout(400);
    return vista(p);
  };
  const scarta = async (p, riga) => { await premi(p, riga, 'scarta'); await premi(p, riga, 'scarta'); await p.waitForTimeout(500); };
  const vie = (s, da = 0) => s.scritture.slice(da).map(x => `${x.m} ${x.via.replace(/^\/api\/(m\/)?/, '')}`);
  const no502 = () => ({ stato: 502, messaggio: 'server dei dati non raggiungibile (prova)' });
  const solo = (globalThis.process.env.ISHTAR_CASI ?? '').split(',').filter(Boolean);
  const caso = async (nome, f) => {
    if (solo.length && !solo.includes(nome)) return;
    const s = nuovoServer();
    let ctx = null;
    try { ctx = await nuovoProfilo(s); esito[nome] = await f(s, ctx); } catch (e) { esito[nome] = { errore: String(e.message ?? e).split('\n')[0].slice(0, 200) }; }
    await ctx?.close().catch(() => {});
  };

  /* ───────────── Casi ───────────── */

  await caso('apertura', async (s, ctx) => {
    s.ordini.push(ordine('ord_s02_1', 41));
    const p = await apri(ctx, 'apertura');
    await attesa(6000);
    const x = { scritture: vie(s), archivio: await archivio(p), chip: await contate(p), nellaPagina: await p.evaluate(() => __s02.stato.collections.find(c => c.id === 'pcol_s02')?.products) };
    // Cambiando il nome della collezione il prodotto che il catalogo non ha resta al suo posto.
    await p.evaluate(() => __s02.cambia(s => { s.collections.find(c => c.id === 'pcol_s02').name = 'Nome nuovo (S02)'; }));
    await aspetta(() => s.scritture.length > 0); await fermo(p); await attesa(1500);
    return { ...x, dopoIlNome: vie(s), collezione: s.collezioni[0].titolo, prodotti: s.collezioni[0].prodotti.map(y => y.id), chipDopo: await contate(p) };
  });

  // Il processo del browser si chiude davvero e se ne apre un altro sulla stessa cartella del profilo.
  if (!solo.length || solo.includes('riavvio')) {
    const s = nuovoServer(), cartella = fs.mkdtempSync(percorso.join(os.tmpdir(), 'ishtar-s02-'));
    const lancia = async () => collega(await browser.browserType().launchPersistentContext(cartella, { headless: true, viewport: { width: 1440, height: 900 } }), s);
    let ctx = null;
    try {
      ctx = await lancia();
      const p = await apri(ctx, 'riavvio');
      s.rifiuta = no502;
      await cambiaNota(p, 'cus_s02_1', 'Prima del riavvio (S02)');
      const contata = await aspettaAttese(p, 1);
      await ctx.close();
      s.rifiuta = () => null;
      ctx = await lancia();
      const q = await apri(ctx, 'riavvio-dopo'), ritrovata = await aspettaAttese(q, 1), prima = s.clienti[0].note;
      const righe = (await apriElenco(q)).righe, avviso = await avvisi(q, /in attesa/), dopo = await invia(q, righe[0]);
      esito.riavvio = { contata, ritrovata, avviso, riga: righe[0], nonPartitaDaSola: prima === '', nelDatabase: s.clienti[0].note, esito: dopo.esito, righeDopo: dopo.righe.length, archivio: await archivio(q) };
    } catch (e) { esito.riavvio = { errore: String(e.message ?? e).split('\n')[0].slice(0, 200) }; }
    await ctx?.close().catch(() => {});
    fs.rmSync(cartella, { recursive: true, force: true });
  }

  await caso('primaLettura', async (s, ctx) => {
    await (await apri(ctx, 'primaLettura-0')).close();
    let libera; s.trattieni = { via: '/api/m/clienti', fine: new Promise(r => { libera = r; }) };
    const p = await apri(ctx, 'primaLettura', 'customers', { letto: false });
    await cambiaNota(p, 'cus_s02_1', 'Mentre legge (S02)');
    await attesa(900);
    const durante = { scritture: vie(s), chip: await contate(p) };
    libera(); s.trattieni = null;
    await p.waitForFunction(() => IshtarModuli.reali.size >= 20, null, { timeout: 30000 });
    const contata = await aspettaAttese(p, 1);
    await attesa(5000);
    const partite = vie(s), v = await apriElenco(p), mostra = await notaIn(p, 'cus_s02_1'), avviso = await avvisi(p, /in attesa/), dopo = await invia(p, v.righe[0]);
    return { durante, contata, riga: v.righe[0], mostra, avviso, partiteDaSole: partite, nelDatabase: s.clienti[0].note, esito: dopo.esito };
  });

  await caso('spento', async (s, ctx) => {
    await (await apri(ctx, 'spento-0')).close();
    s.spento = true;
    const p = await apri(ctx, 'spento', 'customers', { letto: false });
    await fermo(p);
    await cambiaNota(p, 'cus_s02_1', 'A server spento (S02)');
    const contata = await aspettaAttese(p, 1), v = await apriElenco(p), avviso = await avvisi(p, /^Non salvato/);
    s.spento = false;
    const tornato = await p.waitForFunction(() => IshtarModuli.reali.size >= 20, null, { timeout: 90000 }).then(() => true, () => false);
    await fermo(p); await attesa(1500);
    const w = await vista(p), partite = vie(s), dopo = await invia(p, w.righe[0]);
    return { contata, prima: v.righe[0], avviso, tornato, partiteDaSole: partite, poi: w.righe[0], nelDatabase: s.clienti[0].note, esito: dopo.esito };
  });

  await caso('creazione', async (s, ctx) => {
    const p = await apri(ctx, 'creazione', 'customers/people');
    s.ritardo = 1500; s.rifiuta = no502;
    await p.evaluate(() => {
      __s02.cambia(s => { s.customers.unshift({ id: 'c1766000000000', name: 'Dora Nuova', email: 'dora@prova.test', phone: '', city: 'Udine', since: Date.now(), priorOrders: 0, priorSpent: 0, consent: false, note: '', tags: [] }); });
      location.hash = '#/customers/people/c1766000000000';
    });
    // La richiesta è in volo: dal sito arriva un cliente e la pagina cambia ancora (il titolare tocca altro), quindi il motore fa un
    // secondo giro appena finito il primo. È il punto in cui prima ripartiva la creazione e si eliminava il cliente del sito.
    await aspetta(() => s.scritture.length > 0);
    s.clienti.push(cliente('cus_s02_sito', 'Elio', 'DalSito'));
    await p.evaluate(() => __s02.cambia(() => {}));
    const contata = await aspettaAttese(p, 1, 20000);
    await fermo(p); await attesa(3000);
    const nellaPagina = await p.evaluate(() => ({ clienti: __s02.stato.customers.map(c => c.name).sort(), hash: location.hash }));
    const richieste = vie(s), v = await apriElenco(p);
    s.ritardo = 0; s.rifiuta = () => null;
    const dopo = await invia(p, v.righe[0]);
    return { contata, richieste, nellaPagina, riga: v.righe[0], nuove: vie(s, richieste.length), nelDatabase: s.clienti.map(c => c.nome), esito: dopo.esito, righeDopo: dopo.righe.length, fuoco: dopo.fuoco };
  });

  await caso('vendite', async (s, ctx) => {
    const p = await apri(ctx, 'vendite', 'orders');
    s.rifiuta = no502;
    const vendi = async (qty, scheda = false) => {
      const n = await p.evaluate(([qty, scheda]) => { let n; __s02.cambia(s => { n = Math.max(1000, ...s.orders.map(o => o.n)) + 1; s.orders.unshift({ id: `${n}`, n, t: Date.now(), channel: 'shop', lines: [{ pid: 'prod_s02_a', qty, price: 10 }], discount: 0, shipping: 0, pay: 'paid', fulfil: 'collected', method: 'Card on the till', events: [{ t: Date.now(), what: 'Sold on the shop till · card' }] }); }); if (scheda) location.hash = `#/orders/${n}`; return n; }, [qty, scheda]);
      if (scheda) { await aspetta(() => s.scritture.length > 0); s.ordini.push(ordine('ord_s02_sito', 60)); await p.evaluate(() => __s02.cambia(() => {})); await attesa(1500); }
      await attesa(1200); await fermo(p); await attesa(600);
      return n;
    };
    s.ritardo = 1500;
    const prima = await vendi(1, true), daSole = vie(s), sito = { nellaPagina: await p.evaluate(() => __s02.stato.orders.some(o => o.id === 'ord_s02_sito')), annullato: s.ordini[0].annullato };
    s.ritardo = 0;
    const numeri = [prima, await vendi(2)], contata = await aspettaAttese(p, 2), v = await apriElenco(p);
    s.rifiuta = () => null;
    const da = s.scritture.length, uno = await invia(p, v.righe[0]), due = await invia(p, uno.righe[0]);
    return {
      daSole, sito, numeri: [numeri[0], numeri[1]], contata, titoli: v.righe.map(r => r.titolo), totali: v.righe.map(r => r.celle.find(c => c[0] === 'totale')?.[1]), numeroMostrato: numeri.some(n => JSON.stringify(v).includes(String(n))), avverte: v.righe.every(r => /potrebbe esserci già/.test(r.testo)),
      esiti: [uno.esito, due.esito], vendute: s.scritture.slice(da).map(x => x.corpo.righe?.map(y => y.quantita).join()), nelDatabase: s.ordini.length, restano: due.righe.length,
    };
  });

  await caso('rifiuto', async (s, ctx) => {
    const p = await apri(ctx, 'rifiuto');
    s.rifiuta = () => ({ stato: 400, messaggio: 'Nota troppo lunga (prova).' });
    await cambiaNota(p, 'cus_s02_1', 'Rifiutata (S02)');
    const contata = await aspettaAttese(p, 1), v = await apriElenco(p), ancora = await invia(p, v.righe[0]);
    s.rifiuta = () => null;
    const poi = await invia(p, ancora.righe[0]);
    // Eliminazione non riuscita: il cliente torna nella pagina e la riga dice che cosa si toglie.
    await chiudiElenco(p);
    s.rifiuta = no502;
    await p.evaluate(() => __s02.cambia(s => { s.customers = s.customers.filter(c => c.id !== 'cus_s02_2'); }));
    const tolto = await aspettaAttese(p, 1); await fermo(p); await attesa(500);
    const torna = await p.evaluate(() => __s02.stato.customers.some(c => c.id === 'cus_s02_2')), e = await apriElenco(p);
    s.rifiuta = () => null;
    const via = await invia(p, e.righe[0]);
    return {
      contata, riga: v.righe[0], ancora: { esito: ancora.esito, testo: ancora.righe[0]?.testo, fuoco: ancora.fuoco }, poi: { esito: poi.esito, righe: poi.righe.length, titolo: poi.titolo }, nota: s.clienti[0].note,
      elimina: { tolto, torna, riga: e.righe[0], esito: via.esito, nelDatabase: s.clienti.map(c => c.nome), restano: via.righe.length },
    };
  });

  await caso('finestre', async (s, ctx) => {
    const a = await apri(ctx, 'finestre-a'), b = await apri(ctx, 'finestre-b');
    s.rifiuta = no502;
    await cambiaNota(a, 'cus_s02_1', 'Dalla finestra A (S02)');
    const contata = await aspettaAttese(a, 1);
    s.rifiuta = () => null;
    const v = await apriElenco(b), chipB = await contate(b);
    await a.close();
    const passata = await aspettaAttese(b, 1, 45000);
    await attesa(500);
    const w = await vista(b);
    if (w.righe[0]) await scarta(b, w.righe[0]);
    const z = await vista(b);
    return { contata, chipB, altrove: v.altrove, note: v.note, righeB: v.righe.length, passata, poi: w.righe[0], altroveDopo: w.altrove.length, scartata: z.esito, archivio: await archivio(b), scritture: vie(s).length };
  });

  await caso('demo', async (s, ctx) => {
    let p = await apri(ctx, 'demo');
    s.rifiuta = no502;
    await cambiaNota(p, 'cus_s02_1', 'Nei dati reali (S02)');
    const contata = await aspettaAttese(p, 1);
    s.rifiuta = () => null;
    const da = s.scritture.length;
    const passa = async m => { await p.evaluate(m => IshtarModuli.imposta(m), m); await attesa(1200); await p.reload(); await p.waitForFunction(m => window.IshtarModuli?.modalita === m && document.querySelector('.il-modalita') && (m === 'demo' || IshtarModuli.reali.size >= 20), m, { timeout: 30000 }); await p.evaluate(async () => { const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js'); window.__s02 = { stato: k.wt, cambia: k.it }; }); await attesa(1500); };
    await passa('demo');
    const v = await apriElenco(p), chip = await contate(p);
    await chiudiElenco(p);
    await p.evaluate(() => __s02.cambia(s => { s.customers[0].note = 'Nella demo (S02)'; }));
    await attesa(1500);
    const inDemo = await archivio(p), partite = s.scritture.length - da;
    await passa('reale');
    const tornata = await aspettaAttese(p, 1), w = await apriElenco(p);
    return { contata, demo: { chip, note: v.note, righe: v.righe.length, archivio: inDemo, partite }, tornata, riga: w.righe[0]?.celle };
  });

  await caso('copia', async (s, ctx) => {
    const p = await apri(ctx, 'copia');
    s.rifiuta = no502;
    await cambiaNota(p, 'cus_s02_1', 'Nella copia (S02)');
    await aspettaAttese(p, 1);
    await apriElenco(p);
    await p.locator('.il-modalita-dialog [data-copia]').click();
    await aspetta(() => s.copie.length > 0); await attesa(500);
    return { copie: s.copie.length, attese: s.copie[0]?.attese?.map(r => [r.elenco, r.id, r.dopo?.note]), avviso: await avvisi(p, /^Copia salvata/) };
  });

  await caso('campagna', async (s, ctx) => {
    s.campagne.push({ id: 'cmp_s02', nome: 'Saldi di prova', stato: 'bozza', oggetto: 'Si parte', testo: 'Da oggi al 10 gennaio.', created_at: '2026-12-01T10:00:00.000Z', pubblico_ora: 0 });
    const p = await apri(ctx, 'campagna', 'marketing');
    s.rifiuta = no502;
    await p.evaluate(() => __s02.cambia(s => { s.campaigns.find(c => c.id === 'cmp_s02').status = 'live'; }));
    const contata = await aspettaAttese(p, 1);
    s.rifiuta = () => null;
    const invii = () => s.scritture.filter(x => x.via.endsWith('/invia')).length, v = await apriElenco(p), prima = invii();
    await premi(p, v.righe[0], 'invia'); await attesa(1200);
    const primo = await vista(p), dopoPrimo = invii(), dopo = await invia(p, v.righe[0]);
    return { contata, riga: v.righe[0], primo: { esito: primo.esito, bottoni: primo.righe[0]?.bottoni, partite: dopoPrimo - prima }, secondo: { esito: dopo.esito, partite: invii() - dopoPrimo }, stato: s.campagne[0].stato };
  });

  const prodottoIn = (p, id) => p.evaluate(id => { const x = __s02.stato.products.find(y => y.id === id); return x && { price: x.price, stock: x.stock }; }, id);
  await caso('scorte', async (s, ctx) => {
    const p = await apri(ctx, 'scorte', 'products/inventory');
    let perse = 0;
    s.rifiuta = () => (perse++ ? null : { dopo: true });
    await p.evaluate(() => __s02.cambia(s => { s.products.find(x => x.id === 'prod_s02_a').stock += 3; }));
    const tornata = await aspetta(() => s.scritture.length > 1, 30000), vuotata = await aspettaAttese(p, 0);
    await attesa(1500);
    return { tornata, vuotata, stessoMovimento: new Set(s.scritture.flatMap(x => (x.corpo.modifica?.movimenti ?? []).map(m => m.id))).size, nelDatabase: s.prodotti[0].stock, nellaPagina: (await prodottoIn(p, 'prod_s02_a'))?.stock, archivio: await archivio(p) };
  });

  await caso('prezzo', async (s, ctx) => {
    const p = await apri(ctx, 'prezzo', 'products/inventory');
    s.rifiuta = () => ({ stato: 400, messaggio: 'Prezzo fuori dal listino (prova).' });
    await p.evaluate(() => __s02.cambia(s => { s.products.find(x => x.id === 'prod_s02_a').price = 12.5; }));
    const contata = await aspettaAttese(p, 1); await attesa(800);
    s.rifiuta = () => null;
    const v = await apriElenco(p), nellaPagina = (await prodottoIn(p, 'prod_s02_a'))?.price, avviso = await avvisi(p, /listino/);
    if (v.righe[0]) await scarta(p, v.righe[0]);
    const z = await vista(p);
    return { contata, riga: v.righe[0], nellaPagina, avviso, scartata: z.esito, archivio: await archivio(p), nelDatabase: s.prodotti[0].price };
  });

  await caso('catalogoSpento', async (s, ctx) => {
    const p = await apri(ctx, 'catalogoSpento', 'products/inventory');
    s.spento = true;
    await p.evaluate(() => __s02.cambia(s => { s.products.find(x => x.id === 'prod_s02_a').stock += 2; }));
    await aspettaAttese(p, 1);
    await p.close(); // come un crash
    const q = await apri(ctx, 'catalogoSpento-dopo', 'products/inventory', { letto: false });
    const contata = await aspettaAttese(q, 1), v = await apriElenco(q), nelDatabase = s.prodotti[0].stock;
    s.spento = false;
    const partita = await aspetta(() => s.prodotti[0].stock === 7, 90000), vuotata = await aspettaAttese(q, 0);
    await attesa(1500);
    return { contata, riga: v.righe[0], nelDatabasePrima: nelDatabase, partita, vuotata, nelDatabase: s.prodotti[0].stock, avviso: await avvisi(q, /finestra chiusa/), archivio: await archivio(q) };
  });

  await caso('avvisi', async (s, ctx) => {
    const p = await apri(ctx, 'avvisi', 'settings/notifications');
    s.rifiuta = no502;
    const spegni = k => p.evaluate(k => __s02.cambia(s => { s.settings.alerts = { ...s.settings.alerts, [k]: false }; }), k);
    await spegni('stock'); const una = await aspettaAttese(p, 1); await fermo(p); await attesa(500);
    await spegni('reviews'); const due = await aspettaAttese(p, 2); await fermo(p); await attesa(500);
    const v = await apriElenco(p);
    s.rifiuta = () => null;
    const primo = await invia(p, v.righe[0]), secondo = await invia(p, primo.righe[0]);
    return {
      una, due, celle: v.righe.map(r => r.celle), esiti: [primo.esito, secondo.esito], restano: secondo.righe.length, spente: s.fonti.filter(f => !f.attiva).map(f => f.id),
      nellaPagina: await p.evaluate(() => ['stock', 'reviews', 'chats'].map(k => __s02.stato.settings.alerts[k])),
    };
  });

  await caso('esc', async (s, ctx) => {
    const p = await apri(ctx, 'esc');
    s.rifiuta = no502;
    await cambiaNota(p, 'cus_s02_1', 'Chiusa con Esc (S02)');
    const contata = await aspettaAttese(p, 1), v = await apriElenco(p);
    s.rifiuta = () => null; s.ritardo = 2000;
    await premi(p, v.righe[0], 'invia');
    const inviando = await aspetta(() => p.evaluate(() => /Invio…/.test(document.querySelector('.il-modalita-dialog[open]')?.textContent ?? '')), 3000);
    await p.keyboard.press('Escape'); await attesa(300);
    const finestre = await p.locator('.il-modalita-dialog').count(), arrivata = await aspetta(() => s.clienti[0].note !== '');
    const detto = await aspetta(async () => (await avvisi(p, /^Modifica salvata nel database/)).length > 0);
    return { contata, inviando, finestre, arrivata, detto, nota: s.clienti[0].note, chip: await contate(p) };
  });

  await caso('scontrino', async (s, ctx) => {
    s.ordini.push(ordine('ord_s02_1', 41)); s.numeriInFila = true;
    const p = await apri(ctx, 'scontrino', 'channels/till');
    // Vende dalla cassa vera: riquadro del prodotto, «Incassa», carta. Restituisce la riga «Vendita #…» dello scontrino.
    const vendi = async () => {
      await p.locator('.till .tile').first().click();
      await p.locator('.till__cart .btn--primary').click();
      await p.locator('.payform .btn--primary').click();
      const riga = await p.waitForFunction(() => [...document.querySelectorAll('.rcpt small')].map(e => e.textContent).find(t => t.includes('#')), null, { timeout: 15000 }).then(h => h.jsonValue(), () => null);
      await p.locator('.paid .btn--primary').click(); await attesa(400);
      return Number(/#(\d+)/.exec(riga ?? '')?.[1]) || riga;
    };
    // La prima non riesce, ma lo dice dopo un po'; la seconda si batte intanto. Poi il server sta bene.
    let n = 0; s.ritardo = 4000; s.rifiuta = () => (n++ ? null : no502());
    const stampati = [await vendi(), await vendi()];
    await fermo(p); await aspetta(() => s.ordini.length === 2, 20000); s.ritardo = 0; await fermo(p); await attesa(1500);
    const contata = await aspettaAttese(p, 1), numeri = () => s.ordini.map(o => o.numero), primaDellaTerza = numeri();
    stampati.push(await vendi());
    await aspetta(() => s.ordini.length === 3); await fermo(p); await attesa(1000);
    return { stampati, contata, primaDellaTerza, numeri: numeri(), nellaPagina: await p.evaluate(() => __s02.stato.orders.map(o => o.n).sort((a, b) => a - b)) };
  });

  return { esito, ignote: [...new Set(ignote)], errori: errori.filter(e => !/ERR_CONNECTION_REFUSED|ERR_CONNECTION_RESET|ERR_FAILED|status of (400|403|404|412|502)/.test(e)) };
}
