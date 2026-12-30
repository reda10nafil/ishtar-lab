// S01a e S02 dei salvataggi (26-27/12/2026, UX-03, OPS-02 e UX-10): che cosa si perde chiudendo il pannello, caso per caso,
// provato a schermo. S01a mostrava che cosa si perdeva; con S02 ogni modifica non confermata resta sul computer (moduli/attese.*)
// e si vede in «Origine dei dati», da dove si invia o si scarta. Coi dati veri in sola lettura: ogni richiesta che non è GET si
// ferma qui. I clienti arrivano da un server finto CON STATO (una scrittura accettata cambia ciò che la lettura dopo rende) e il
// catalogo è quello vero con sopra le scritture accettate qui, così dopo la riapertura «salvato», «in attesa» e «perso» si
// distinguono davvero. Ogni caso apre il pannello in una finestra sua (window.open da una pagina vuota, così può chiudersi da
// sola) e scrive dallo stato del pannello, la funzione che usano le pagine; modifica e chiusura stanno nello stesso evaluate,
// perché fra due chiamate di Playwright i 300 ms del motore possono passare. Esito di ogni caso ricavato, non scritto a mano:
// scritture arrivate al server finto, valore dopo la riapertura, righe di «Modifiche in attesa», avvisi visti, conferma del
// browser. Ogni caso svuota ciò che ha lasciato in attesa; alla fine l'archivio sul computer è vuoto.
// I casi già provati da `rete-assente` (rete assente) e da `attese` (riavvio del browser, server spento all'apertura, creazioni,
// eliminazioni, rifiuti, altre finestre, demo) qui non si ripetono.
// Casi: a chiusura nei 300 ms con la conferma accettata; b chiusura confermata mentre salva (b1 il server scrive, b2 rifiuta);
// c 502 e 504 dal ponte, risposta persa dopo la scrittura; e catalogo col server fermo e chiusura confermata; f due finestre
// sullo stesso campo dello stesso cliente (la seconda rilegge ciò che ha salvato la prima), f1 modifica in attesa mentre il
// database cambia altrove («Invia» non sovrascrive, serve «Invia lo stesso»), f2 due finestre su campi diversi; g chiusura senza
// conferma (come un crash) con una modifica in coda nel motore (g1) e nel catalogo (g2), e una coda del catalogo ripresa da due
// finestre aperte insieme (g3: una sola la invia); h copia del browser: nessuna dal profilo di prova, una al giorno da un browser
// normale, una col pulsante, nessun file nuovo su disco; ops02 in «Dati reali» la pagina dei dati non offre il ripristino della
// demo.
// Lancio: node tools/prove-schermo/esegui.mjs reale tools/prove-schermo/prova-salvataggi.js (circa 5 minuti)
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  const ctx = page.context();
  const errori = [], fermate = [], copie = [], catalogoTentate = [], catalogoArrivate = [], arrivate = [], mossi = [], esito = {};
  let lettureClienti = 0;
  // Catalogo finto con stato: letture vere con sopra le scritture accettate qui (come il server: il valore attuale dev'essere
  // fra quelli di partenza, altrimenti 412).
  const catalogoScritto = new Map(), prodottiVeri = new Map();
  const nomi = new WeakMap(), dialoghi = new Map();
  const attesa = ms => page.waitForTimeout(ms);
  const json = (corpo, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(corpo) });
  const finto = (id, nome, cognome) => ({ id, nome, cognome, email: `${nome.toLowerCase()}@prova.test`, telefono: null, citta: null, creato_il: '2026-11-02T10:00:00.000Z', newsletter: false, note: '', rivenditore: false, gruppi: [] });
  const ID1 = 'cus_s01_1', ID2 = 'cus_s01_2', ID3 = 'cus_s01_3';
  const server = [finto(ID1, 'Anna', 'Prova'), finto(ID2, 'Bruno', 'Esempio'), finto(ID3, 'Carla', 'Finta')];
  const nota = id => server.find(c => c.id === id).note;
  // Come risponde il server finto alle scritture dei clienti: accetta, 502/504 (il ponte non arriva al server dei dati),
  // persa (scrive e la risposta non torna), trattieni-scrive / trattieni-rifiuta (risposta trattenuta finché la prova decide).
  let modo = 'accetta', catalogoFermo = false;
  const trattenute = [];
  const fs = globalThis.process?.getBuiltinModule?.('node:fs');
  const copieSuDisco = () => { try { return fs.readdirSync('backup/browser').filter(n => n.startsWith('stato-browser-')).sort(); } catch { return null; } };

  // h. Questo profilo è di una prova (navigator.webdriver): all'apertura fatta da esegui.mjs non ha mandato la copia.
  esito.h = { webdriver: await page.evaluate(() => navigator.webdriver), copiaFattaAllApertura: await page.evaluate(() => localStorage.getItem('ishtar:ultima-copia-browser') !== null) };
  const discoPrima = copieSuDisco();

  await ctx.route('**/api/**', async r => {
    const q = r.request(), u = new URL(q.url()), m = q.method(), via = u.pathname;
    let da = '?'; try { da = nomi.get(q.frame().page()) ?? '?'; } catch { /* richiesta senza pagina */ }
    if (m === 'GET' && via === '/api/m/clienti') { lettureClienti++; return r.fulfill(json({ clienti: server, conteggio: server.length })); }
    if (m === 'GET' && via === '/api/catalogo') {
      try {
        const risposta = await r.fetch(), dati = await risposta.json();
        for (const x of dati.products || []) prodottiVeri.set(x.id, x);
        dati.products = (dati.products || []).map(x => ({ ...x, ...(catalogoScritto.get(x.id) || {}) }));
        return await r.fulfill({ response: risposta, json: dati });
      } catch { return r.abort().catch(() => {}); /* finestra chiusa durante la lettura */ }
    }
    if (m === 'GET') return r.continue();
    if (via === '/api/backup/stato-browser') { copie.push(da); return r.fulfill(json({ salvato: 'prova-s01' })); }
    const cliente = /^\/api\/m\/clienti\/(cus_s01_\d)$/.exec(via);
    if (m === 'POST' && cliente) {
      const corpo = JSON.parse(q.postData() || '{}'), rec = server.find(c => c.id === cliente[1]);
      arrivate.push({ id: cliente[1], corpo, modo, da });
      if (modo === 'accetta') { Object.assign(rec, corpo); return r.fulfill(json({})); }
      if (modo === '502' || modo === '504') return r.fulfill({ status: Number(modo), contentType: 'text/html', body: `<p>Message: server dei dati non raggiungibile (prova ${modo})</p>` });
      if (modo === 'persa') { Object.assign(rec, corpo); return r.abort('connectionreset'); }
      if (modo === 'trattieni-scrive') Object.assign(rec, corpo);
      trattenute.push(r);
      return undefined;
    }
    if (via.startsWith('/api/catalogo') && catalogoFermo) { catalogoTentate.push(`${m} ${via}`); return r.abort('connectionrefused'); }
    const modifica = m === 'POST' && via === '/api/catalogo' ? JSON.parse(q.postData() || '{}').modifica : null;
    if (modifica && !modifica.movimenti?.length && !modifica.conteggio) {
      const vero = { ...(prodottiVeri.get(modifica.id) || {}), ...(catalogoScritto.get(modifica.id) || {}) };
      const conflitti = Object.entries(modifica.campi || {}).filter(([k, c]) => !c.prima.some(v => (v ?? '') === (vero[k] ?? ''))).map(([campo]) => ({ campo, attuale: vero[campo] ?? null }));
      catalogoArrivate.push({ da, id: modifica.id, stato: conflitti.length ? 412 : 200 });
      if (conflitti.length) return r.fulfill(json({ message: 'Modifica non salvata: il valore è cambiato altrove.', conflitti }, 412));
      catalogoScritto.set(modifica.id, { ...(catalogoScritto.get(modifica.id) || {}), ...Object.fromEntries(Object.entries(modifica.campi).map(([k, c]) => [k, c.dopo])) });
      return r.fulfill(json({ product: { ...vero, ...catalogoScritto.get(modifica.id) } }));
    }
    fermate.push(`${m} ${via}`);
    return r.fulfill(json({ message: 'fermata dalla prova' }, 403));
  });
  // Ogni avviso del pannello si registra appena compare, in ogni finestra.
  await ctx.addInitScript(() => {
    window.__avvisi = [];
    const guarda = n => { if (n.nodeType !== 1) return; for (const e of [n, ...n.querySelectorAll('.toast')]) if (e.matches('.toast')) window.__avvisi.push(e.textContent.replace(/\s+/g, ' ').trim()); };
    new MutationObserver(l => l.forEach(x => x.addedNodes.forEach(guarda))).observe(document, { childList: true, subtree: true });
  });
  await page.goto('about:blank');

  // Finestra del pannello aperta da script (può chiudersi con window.close()), pronta quando i dati reali sono letti.
  const apri = async (via, nome, sel = null) => {
    const [p] = await Promise.all([ctx.waitForEvent('page'), page.evaluate(u => { window.open(u, '_blank'); }, `${BASE}#/${via}`)]);
    return prepara(p, nome, sel);
  };
  const prepara = async (p, nome, sel) => {
    nomi.set(p, nome); dialoghi.set(nome, []);
    p.on('dialog', d => { dialoghi.get(nome).push(d.type()); d.accept().catch(() => {}); });
    p.on('pageerror', e => errori.push(`${nome} pageerror: ${String(e).slice(0, 200)}`));
    p.on('console', x => { if (x.type() === 'error') errori.push(`${nome}: ${x.text().slice(0, 160)}`); });
    await p.waitForURL(/ishtar-lab/, { timeout: 20000 });
    await p.waitForFunction(() => window.IshtarModuli?.reali?.size >= 20, null, { timeout: 30000 });
    await p.evaluate(async () => { const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js'); window.__s01 = { stato: k.wt, cambia: k.it }; });
    if (sel) await p.waitForSelector(sel, { timeout: 20000 });
    await p.waitForTimeout(800);
    return p;
  };
  // Un clic vero su un titolo: senza un gesto dell'utente il browser non chiede conferma prima di chiudere.
  const attiva = async p => { await p.locator('.view h1').first().click({ position: { x: 2, y: 2 } }).catch(() => p.mouse.click(720, 140)); await p.waitForTimeout(200); };
  const chiusura = p => p.waitForEvent('close', { timeout: 20000 }).then(() => true, () => false);
  const notaIn = (p, id) => p.evaluate(id => __s01.stato.customers.find(c => c.id === id)?.note ?? null, id);
  const avvisiDi = async (p, da = 0) => p.evaluate(da => window.__avvisi.slice(da), da).catch(() => []);
  const quanti = p => p.evaluate(() => window.__avvisi.length);
  const cambiaNota = (p, id, n) => p.evaluate(([id, n]) => __s01.cambia(s => { s.customers.find(c => c.id === id).note = n; }), [id, n]);
  const aspetta = async (prova, ms = 15000) => { const fine = Date.now() + ms; while (Date.now() < fine) { if (prova()) return true; await attesa(150); } return false; };
  // Il motore ha finito; se dopo 20 secondi lavora ancora si annota, perché i valori letti dopo non sarebbero quelli finali.
  const fermo = p => p.waitForFunction(() => !IshtarModuli.inCorso && !IshtarModuli.timer, null, { timeout: 20000 }).then(() => true, () => { mossi.push(nomi.get(p)); return false; });
  const aspettaAvviso = async (p, re, da, ms = 15000) => {
    const h = await p.waitForFunction(([s, da]) => window.__avvisi.slice(da).find(t => new RegExp(s).test(t)), [re.source, da], { timeout: ms }).catch(() => null);
    return h ? h.jsonValue() : null;
  };
  const rilascia = async (risposta) => { for (const r of trattenute.splice(0)) await r.fulfill(risposta).catch(() => {}); };
  // Modifiche in attesa (S02): numero nel chip e righe della finestra «Origine dei dati», coi pulsanti veri.
  const contate = p => p.evaluate(() => Number(document.querySelector('.il-modalita')?.dataset.attese ?? 0));
  const aspettaAttese = (p, n, ms = 12000) => p.waitForFunction(n => Number(document.querySelector('.il-modalita')?.dataset.attese ?? 0) === n, n, { timeout: ms }).then(() => true, () => false);
  const righeElenco = p => p.locator('.il-modalita-dialog .il-attese__voce').evaluateAll(l => l.map(e => ({
    chiave: e.dataset.chiave, stato: e.dataset.stato, conflitto: e.hasAttribute('data-conflitto'), titolo: e.querySelector('b')?.textContent.trim() ?? '',
    celle: [...e.querySelectorAll('tbody tr')].map(r => [...r.children].map(c => c.textContent.trim())), testo: e.querySelector('.il-attese__stato')?.textContent.replace(/\s+/g, ' ').trim() ?? '',
    bottoni: [...e.querySelectorAll('button')].map(b => b.textContent.trim()) })));
  const apriElenco = async p => {
    if (!(await p.locator('.il-modalita-dialog[open]').count())) await p.locator('.il-modalita').first().click();
    await p.waitForSelector('.il-modalita-dialog[open] .il-attese__voce', { timeout: 6000 }).catch(() => {});
    return righeElenco(p);
  };
  const chiudiElenco = p => p.locator('.il-modalita-dialog .il-close').click().catch(() => {});
  // Esito di «Invia», letto dentro la finestra.
  const letto = p => p.waitForFunction(() => document.querySelector('.il-modalita-dialog .il-attese__esito')?.textContent, null, { timeout: 10000 }).then(h => h.jsonValue(), () => null);
  const premi = (p, chiave, come) => p.locator(`.il-modalita-dialog [data-chiave="${chiave}"] [data-${come}]`).click({ timeout: 8000 });
  // «Scarta» chiede una conferma: secondo clic sullo stesso pulsante.
  const scarta = async (p, chiave) => { await premi(p, chiave, 'scarta'); await premi(p, chiave, 'scarta'); };
  // Lo stesso da tastiera, con una rilettura vera (un'altra finestra dice di aver salvato i clienti: l'elenco si ridisegna) fra i
  // due Invio: il fuoco e la conferma restano, e quando la riga esce il fuoco è ancora dentro la finestra.
  const scartaDaTastiera = async (p, chiave) => {
    const attivo = () => p.evaluate(() => { const a = document.activeElement; return { testo: a?.textContent.trim().slice(0, 40) ?? '', dentro: !!a?.closest('.il-modalita-dialog') }; });
    await p.locator(`.il-modalita-dialog [data-chiave="${chiave}"] [data-scarta]`).focus();
    // Il primo Invio resta premuto un momento: la tastiera lo ripete, e le ripetizioni non devono confermare da sole.
    await p.keyboard.down('Enter'); await attesa(100);
    for (let i = 0; i < 3; i++) { await p.keyboard.down('Enter'); await attesa(40); }
    await p.keyboard.up('Enter'); await attesa(100);
    const tenuto = await attivo();
    const n = lettureClienti;
    await p.evaluate(() => { const c = new BroadcastChannel('ishtar-attese'); c.postMessage({ tipo: 'salvato', elenchi: ['customers'] }); setTimeout(() => c.close(), 1000); });
    const riletta = await aspetta(() => lettureClienti > n, 4000);
    await attesa(500);
    const conferma = await attivo();
    await p.keyboard.press('Enter');
    await p.waitForFunction(k => !document.querySelector(`.il-modalita-dialog [data-chiave="${k}"]`), chiave, { timeout: 5000 }).catch(() => {});
    await attesa(200);
    return { tenuto, riletta, conferma, fine: await attivo() };
  };
  // Esito di un caso, dai fatti: nel database? resta fra le modifiche in attesa? un «Non salvato» del pannello visto? la conferma
  // del browser? La conferma del browser non è un avviso del pannello: ha un esito suo.
  const classifica = ({ nelDatabase, inAttesa = false, nonSalvato, conferma }) => nelDatabase ? (nonSalvato ? 'arrivato ma dichiarato non salvato' : 'salvato')
    : inAttesa ? 'resta in attesa' : nonSalvato ? 'perso con avviso' : conferma ? 'perso dopo la sola conferma del browser' : 'perso in silenzio';

  // a. Modifica e chiusura della finestra nei 300 ms prima dell'invio; il browser chiede conferma e si accetta. Riaprendo, la
  // modifica è fra quelle in attesa: «Invia» la salva.
  {
    modo = 'accetta';
    const p = await apri('customers', 'a'), prima = nota(ID1), n0 = arrivate.length;
    await attiva(p);
    const chiusa = chiusura(p);
    await p.evaluate(([id, n]) => { __s01.cambia(s => { s.customers.find(c => c.id === id).note = n; }); setTimeout(() => window.close(), 30); }, [ID1, 'Caso a (S01)']);
    const fatto = await chiusa;
    await attesa(1500);   // una scrittura partita arriverebbe qui
    const dopoLaChiusura = arrivate.length - n0;
    const q = await apri('customers', 'a-riapertura');
    const contata = await aspettaAttese(q, 1), dopo = await notaIn(q, ID1), righe = await apriElenco(q);
    const avvisoApertura = (await avvisiDi(q)).find(t => /in attesa/.test(t)) ?? null;
    if (righe[0]) await premi(q, righe[0].chiave, 'invia');
    const inviata = await aspetta(() => nota(ID1) === 'Caso a (S01)', 10000), vuotata = await aspettaAttese(q, 0), detto = await letto(q);
    await chiudiElenco(q); await fermo(q);
    esito.a = {
      conferma: dialoghi.get('a').join(','), chiusa: fatto, arrivateDopoLaChiusura: dopoLaChiusura, dopoRiapertura: dopo === prima ? 'valore di prima' : dopo,
      contata, avvisoApertura, righe: righe.length, riga: righe[0] ?? null, inviata, vuotata, detto, arrivateConInvia: arrivate.length - n0 - dopoLaChiusura, mostra: await notaIn(q, ID1),
    };
    esito.a.esito = classifica({ nelDatabase: dopoLaChiusura > 0, inAttesa: contata && righe.length === 1, nonSalvato: false, conferma: !!esito.a.conferma });
    await q.close();
  }

  // b. Salvataggio partito e risposta trattenuta; chiusura confermata. b1: il server aveva già scritto, e riaprendo non resta
  // niente in attesa; b2: poi rifiuta, e la modifica (partita senza risposta) resta in attesa: qui si scarta.
  for (const [caso, come, n] of [['b1', 'trattieni-scrive', 'Caso b1 (S01)'], ['b2', 'trattieni-rifiuta', 'Caso b2 (S01)']]) {
    modo = come;
    const p = await apri('customers', caso), prima = nota(ID2), n0 = arrivate.length, a0 = await quanti(p);
    await attiva(p);
    await cambiaNota(p, ID2, n);
    const partita = await aspetta(() => arrivate.length > n0);
    const visti = await avvisiDi(p, a0);
    const chiusa = chiusura(p);
    await p.evaluate(() => setTimeout(() => window.close(), 30));
    const fatto = await chiusa;
    await rilascia(come === 'trattieni-scrive' ? json({}) : json({ message: 'rifiutata dalla prova' }, 422));
    modo = 'accetta';
    const q = await apri('customers', `${caso}-riapertura`);
    const contata = caso === 'b2' ? await aspettaAttese(q, 1) : (await attesa(2500), (await contate(q)) === 0);
    const dopo = await notaIn(q, ID2), righe = caso === 'b2' ? await apriElenco(q) : [];
    const tastiera = righe[0] ? await scartaDaTastiera(q, righe[0].chiave) : null;
    const vuotata = await aspettaAttese(q, 0);
    await chiudiElenco(q); await attesa(500);
    esito[caso] = {
      tastiera,
      partitaPrimaDellaChiusura: partita, conferma: dialoghi.get(caso).join(','), chiusa: fatto, avvisiPrimaDellaChiusura: visti, nelDatabase: nota(ID2) === n,
      dopoRiapertura: dopo === prima ? 'valore di prima' : dopo === n ? 'valore nuovo' : dopo, contata, righe: righe.length, riga: righe[0] ?? null, vuotata,
      scrittureDopoLaRiapertura: arrivate.length - n0 - 1,
    };
    esito[caso].esito = classifica({ nelDatabase: esito[caso].nelDatabase, inAttesa: righe.length === 1, nonSalvato: visti.some(t => /^Non salvato/.test(t)), conferma: !!esito[caso].conferma });
    await q.close();
  }

  // c. Il server non risponde a metà: 502 e 504 dal ponte (la modifica resta in attesa, l'avviso lo dice, «Invia» la salva), poi
  // una risposta persa dopo che il server ha scritto (nel database c'è già: non resta in attesa, e l'avviso lo dice).
  {
    const p = await apri('customers', 'c');
    for (const [caso, come, n] of [['c502', '502', 'Caso c 502 (S01)'], ['c504', '504', 'Caso c 504 (S01)'], ['cPersa', 'persa', 'Caso c persa (S01)']]) {
      modo = come;
      const prima = nota(ID3), n0 = arrivate.length, a0 = await quanti(p);
      await cambiaNota(p, ID3, n);
      const avviso = await aspettaAvviso(p, /^(Non salvato \(clienti\)|Il server non ha risposto)/, a0);
      await fermo(p); await attesa(600);
      const mostra = await notaIn(p, ID3), contata = await contate(p), righe = contata ? await apriElenco(p) : [];
      const primaDiInvia = arrivate.length - n0, nelDatabase = nota(ID3) === n;
      modo = 'accetta';
      if (righe[0]) await premi(p, righe[0].chiave, 'invia');
      const inviata = righe[0] ? await aspetta(() => nota(ID3) === n, 10000) : null, vuotata = await aspettaAttese(p, 0);
      await chiudiElenco(p); await fermo(p);
      esito[caso] = {
        arrivate: primaDiInvia, avviso, nelDatabase, pannelloMostra: mostra === prima ? 'valore di prima' : mostra === n ? 'valore nuovo' : mostra,
        contata, riga: righe[0] ?? null, inviata, vuotata, arrivateConInvia: arrivate.length - n0 - primaDiInvia,
      };
      esito[caso].esito = classifica({ nelDatabase: esito[caso].nelDatabase, inAttesa: righe.length === 1, nonSalvato: /^Non salvato/.test(avviso ?? ''), conferma: false });
    }
    await p.close();
  }

  // e. Catalogo: modifica rapida in coda col server fermo, poi chiusura confermata. La coda resta sul computer e riaprendo (server
  // tornato) parte da sola: in «Origine dei dati» si vede e basta.
  const righe = '.il-prod__tabella tbody tr';
  const prodottoIn = (p, id) => p.evaluate(id => { const x = __s01.stato.products.find(y => y.id === id); return x && { reorder: x.reorder }; }, id);
  const rapida = async p => {
    const riga = p.locator(righe).first();
    const id = (await riga.locator('a.il-prod__nome').getAttribute('href')).split('/').pop();
    const prima = (await prodottoIn(p, id))?.reorder ?? null;
    const nuovo = (Number(prima) || 0) + 3;
    const t0 = catalogoTentate.length;
    await riga.locator('.il-prod__riordino input').fill(String(nuovo));
    await riga.locator('.il-prod__riordino input').press('Enter');
    const tentata = await aspetta(() => catalogoTentate.length > t0);
    await p.waitForTimeout(700);
    return { id, prima, nuovo, tentata, inAttesa: await p.evaluate(() => window.IshtarCatalog?.inAttesa?.()) };
  };
  {
    catalogoFermo = true;
    const p = await apri('products/inventory', 'e', righe), a0 = await quanti(p);
    const r = await rapida(p);
    const contata = await aspettaAttese(p, 1), righeE = await apriElenco(p);
    await chiudiElenco(p);
    const visti = await avvisiDi(p, a0);
    const chiusa = chiusura(p);
    await p.evaluate(() => setTimeout(() => window.close(), 30));
    const fatto = await chiusa;
    catalogoFermo = false;
    const c0 = catalogoArrivate.length;
    const q = await apri('products/inventory', 'e-riapertura', righe);
    await aspetta(() => catalogoArrivate.length > c0, 10000);
    const vuotata = await aspettaAttese(q, 0);
    await q.waitForTimeout(800);
    const dopo = (await prodottoIn(q, r.id))?.reorder ?? null;
    esito.e = {
      tentata: r.tentata, inAttesaPrimaDellaChiusura: r.inAttesa, contata, righe: righeE.length, riga: righeE[0] ?? null, avvisiPrimaDellaChiusura: visti,
      conferma: dialoghi.get('e').join(','), chiusa: fatto, scritturaRiaprendo: catalogoArrivate.slice(c0).map(x => `${x.da}: ${x.stato}`),
      dopoRiapertura: dopo === r.prima ? 'valore di prima' : dopo === r.nuovo ? 'valore nuovo' : dopo, vuotata,
    };
    esito.e.esito = classifica({ nelDatabase: dopo === r.nuovo, inAttesa: contata, nonSalvato: false, conferma: !!esito.e.conferma });
    await q.close();
  }

  // f. Due finestre sullo stesso cliente: A salva una nota e B, aperta prima, la rilegge (S02) prima di cambiarla di nuovo; poi A
  // vede quella di B. Nessuna delle due riscrive un valore che non ha visto.
  {
    modo = 'accetta';
    const fa = await apri('customers', 'fA'), fb = await apri('customers', 'fB'), n0 = arrivate.length, a0 = await quanti(fa), b0 = await quanti(fb);
    await cambiaNota(fa, ID1, 'Finestra A (S01)');
    await aspetta(() => arrivate.some((x, i) => i >= n0 && x.da === 'fA')); await fermo(fa); await attesa(2500);
    const bVede = await notaIn(fb, ID1), daBPrima = arrivate.slice(n0).filter(x => x.da === 'fB').length;
    await cambiaNota(fb, ID1, 'Finestra B (S01)');
    await aspetta(() => arrivate.some((x, i) => i >= n0 && x.da === 'fB' && x.corpo.note === 'Finestra B (S01)')); await fermo(fb); await attesa(2500);
    esito.f = {
      bVedevaLaNotaDiA: bVede === 'Finestra A (S01)', scrittureDiBPrimaDellaSuaModifica: daBPrima,
      scritture: arrivate.slice(n0).map(x => `${x.da}: ${x.corpo.note ?? Object.keys(x.corpo).join('+')}`),
      nelDatabase: nota(ID1), finestraAMostra: await notaIn(fa, ID1), finestraBMostra: await notaIn(fb, ID1),
      attese: [await contate(fa), await contate(fb)], avvisiA: await avvisiDi(fa, a0), avvisiB: await avvisiDi(fb, b0),
    };
    esito.f.esitoA = nota(ID1) === 'Finestra A (S01)' ? 'salvato' : esito.f.bVedevaLaNotaDiA ? 'cambiato da B, che lo vedeva' : 'perso in silenzio';
    await fa.close(); await fb.close();
  }

  // f1. Una modifica in attesa mentre un altro dispositivo cambia lo stesso campo nel database (nessuna finestra lo sa): «Invia»
  // rilegge, non sovrascrive e mostra i due valori; serve «Invia lo stesso».
  {
    modo = '502';
    const p = await apri('customers', 'f1'), n0 = arrivate.length, a0 = await quanti(p);
    await cambiaNota(p, ID2, 'Finestra f1 (S02)');
    const avviso = await aspettaAvviso(p, /^Non salvato \(clienti\)/, a0);
    const contata = await aspettaAttese(p, 1), prima = await apriElenco(p);
    server.find(c => c.id === ID2).note = 'Altro dispositivo (S02)';
    modo = 'accetta';
    const n1 = arrivate.length;
    if (prima[0]) await premi(p, prima[0].chiave, 'invia');
    await p.waitForSelector('.il-modalita-dialog .il-attese__voce[data-conflitto]', { timeout: 8000 }).catch(() => {});
    await fermo(p); await attesa(500);
    const conflitto = await righeElenco(p), scrittePrimoClic = arrivate.length - n1, nelDatabasePrimoClic = nota(ID2), detto = await letto(p);
    if (conflitto[0]) await premi(p, conflitto[0].chiave, 'forza').catch(() => {});
    const inviata = await aspetta(() => nota(ID2) === 'Finestra f1 (S02)', 10000), vuotata = await aspettaAttese(p, 0);
    await chiudiElenco(p); await fermo(p);
    esito.f1 = {
      avviso, contata, prima: prima[0] ?? null, scrittePrimoClic, nelDatabasePrimoClic, conflitto: conflitto[0] ?? null, detto, inviata, vuotata,
      scritture: arrivate.slice(n0).map(x => `${x.da}: ${x.corpo.note ?? Object.keys(x.corpo).join('+')} (${x.modo})`), mostra: await notaIn(p, ID2),
    };
    esito.f1.esito = scrittePrimoClic === 0 && nelDatabasePrimoClic === 'Altro dispositivo (S02)' ? 'non sovrascritto senza un secondo clic' : 'sovrascritto';
    await p.close();
  }

  // f2. Due finestre sullo stesso cliente, campi diversi: A cambia la nota, B (aperta prima) il nome. L'adattatore dei clienti
  // manda solo i campi cambiati, quindi nel database devono restare tutti e due.
  {
    modo = 'accetta';
    const fa = await apri('customers', 'f2A'), fb = await apri('customers', 'f2B'), n0 = arrivate.length, a0 = await quanti(fa), b0 = await quanti(fb);
    await cambiaNota(fa, ID2, 'Finestra A f2 (S01)');
    await aspetta(() => arrivate.some((x, i) => i >= n0 && x.da === 'f2A')); await fermo(fa); await attesa(1500);
    const bVede = await notaIn(fb, ID2);
    await fb.evaluate(([id, n]) => __s01.cambia(s => { s.customers.find(c => c.id === id).name = n; }), [ID2, 'Bruno Cambiato']);
    await aspetta(() => arrivate.some((x, i) => i >= n0 && x.da === 'f2B')); await fermo(fb); await attesa(1500);
    const rec = server.find(c => c.id === ID2);
    esito.f2 = {
      bVedevaLaNotaDiA: bVede === 'Finestra A f2 (S01)', scritture: arrivate.slice(n0).map(x => `${x.da}: ${Object.keys(x.corpo).sort().join('+')}`),
      notaNelDatabase: rec.note, nomeNelDatabase: `${rec.nome} ${rec.cognome}`, avvisiA: await avvisiDi(fa, a0), avvisiB: await avvisiDi(fb, b0),
    };
    esito.f2.esito = rec.note === 'Finestra A f2 (S01)' && rec.nome === 'Bruno' && rec.cognome === 'Cambiato' ? 'restano tutti e due' : 'uno dei due perso';
    await fa.close(); await fb.close();
  }

  // g. Chiusura senza conferma (come un crash) con modifiche in coda: restano sul computer. g1: nel motore, dietro un salvataggio
  // trattenuto (riaprendo il primo è già nel database, il secondo resta in attesa e si invia); g2: nel catalogo, col server fermo
  // (riaprendo parte da sola); g3: la stessa coda, ripresa da due finestre aperte insieme: la invia una sola.
  {
    modo = 'trattieni-scrive';
    const p = await apri('customers', 'g1'), n0 = arrivate.length;
    await cambiaNota(p, ID3, 'Caso g1 primo (S01)');
    const partita = await aspetta(() => arrivate.length > n0);
    await cambiaNota(p, ID1, 'Caso g1 in coda (S01)');
    await attesa(900);
    const inCoda = await p.evaluate(() => ({ inCorso: !!IshtarModuli.inCorso, inCoda: !!IshtarModuli.ancora || !!IshtarModuli.timer }));
    await p.close();
    await rilascia(json({}));
    modo = 'accetta';
    await attesa(800);
    const q = await apri('customers', 'g1-riapertura');
    const contata = await aspettaAttese(q, 1), dopo = await notaIn(q, ID1), righeG = await apriElenco(q);
    const arrivataPrima = arrivate.some(x => x.corpo.note === 'Caso g1 in coda (S01)');
    if (righeG[0]) await premi(q, righeG[0].chiave, 'invia');
    const inviata = await aspetta(() => nota(ID1) === 'Caso g1 in coda (S01)', 10000), vuotata = await aspettaAttese(q, 0);
    await chiudiElenco(q); await fermo(q); await q.close();
    esito.g1 = {
      primoPartito: partita, ...inCoda, conferma: dialoghi.get('g1').join(','), inCodaArrivata: arrivataPrima, primoNelDatabase: nota(ID3) === 'Caso g1 primo (S01)',
      dopoRiapertura: dopo === 'Caso g1 in coda (S01)' ? 'valore nuovo' : 'valore di prima', contata, righe: righeG.length, riga: righeG[0] ?? null, inviata, vuotata,
    };
    esito.g1.esito = classifica({ nelDatabase: arrivataPrima, inAttesa: righeG.length === 1, nonSalvato: false, conferma: !!esito.g1.conferma });

    catalogoFermo = true;
    const q2 = await apri('products/inventory', 'g2', righe);
    const r = await rapida(q2);
    await q2.close();
    catalogoFermo = false;
    const c0 = catalogoArrivate.length;
    const s2 = await apri('products/inventory', 'g2-riapertura', righe);
    await aspetta(() => catalogoArrivate.length > c0, 10000);
    const vuotata2 = await aspettaAttese(s2, 0);
    await s2.waitForTimeout(800);
    const dopo2 = (await prodottoIn(s2, r.id))?.reorder ?? null;
    await s2.close();
    esito.g2 = {
      tentata: r.tentata, inAttesaPrimaDellaChiusura: r.inAttesa, conferma: dialoghi.get('g2').join(','), scritturaRiaprendo: catalogoArrivate.slice(c0).map(x => `${x.da}: ${x.stato}`),
      dopoRiapertura: dopo2 === r.prima ? 'valore di prima' : dopo2 === r.nuovo ? 'valore nuovo' : dopo2, vuotata: vuotata2,
    };
    esito.g2.esito = classifica({ nelDatabase: dopo2 === r.nuovo, nonSalvato: false, conferma: !!esito.g2.conferma });

    catalogoFermo = true;
    const q3 = await apri('products/inventory', 'g3', righe);
    const r3 = await rapida(q3);
    await q3.close();
    catalogoFermo = false;
    const c1 = catalogoArrivate.length, due = [];
    const raccogli = x => due.push(x);
    ctx.on('page', raccogli);
    await page.evaluate(u => { window.open(u, '_blank'); window.open(u, '_blank'); }, `${BASE}#/products/inventory`);
    await aspetta(() => due.length >= 2); ctx.off('page', raccogli);
    const finestre = await Promise.all(due.slice(0, 2).map((x, i) => prepara(x, `g3${'xy'[i]}`, righe)));
    await aspetta(() => catalogoArrivate.length > c1, 10000); await attesa(3000);
    const valori = [];
    for (const x of finestre) valori.push((await prodottoIn(x, r3.id))?.reorder ?? null);
    const restano = [];
    for (const x of finestre) restano.push(await contate(x));
    esito.g3 = { tentata: r3.tentata, finestre: finestre.length, scritture: catalogoArrivate.slice(c1).map(x => x.stato), valori: valori.map(v => (v === r3.nuovo ? 'valore nuovo' : v === r3.prima ? 'valore di prima' : v)), restano };
    esito.g3.esito = esito.g3.scritture.length === 1 && esito.g3.scritture[0] === 200 ? 'inviata una volta' : `${esito.g3.scritture.length} invii`;
    for (const x of finestre) await x.close();
  }

  // Alla fine l'archivio sul computer è vuoto: ogni modifica è stata salvata o scartata.
  {
    const p = await apri('customers', 'fine');
    await attesa(2500);
    esito.fine = { archivio: await p.evaluate(async () => (await IshtarAttese.tutteLeAttese()).map(r => ({ chiave: r.chiave, stato: r.stato, elenco: r.elenco }))), contate: await contate(p) };
    await p.close();
  }

  // ops02. OPS-02, seconda metà: in «Dati reali» la pagina dei dati non offre «Ripristina i dati demo» (prova-impostazioni.js
  // lo controlla, ma è fra le prove lanciate a mano). Aprirla non manda scritture: una andrebbe in `fermate`.
  {
    const p = await apri('settings/data', 'ops02', '.set-card h2');
    esito.ops02 = {
      modalita: await p.evaluate(() => IshtarModuli.modalita), ripristino: await p.getByText('Ripristina i dati demo').count(),
      titolo: (await p.locator('.set-card h2').first().innerText()).trim(),
    };
    await p.close();
  }

  // h. Un browser normale (navigator.webdriver falso): una copia alla prima apertura, nessuna alla seconda dello stesso giorno,
  // una col pulsante «Salva copia dei dati del browser». Le copie si fermano qui: niente arriva al disco.
  {
    const ctx2 = await ctx.browser().newContext({ viewport: { width: 1440, height: 900 } });
    await ctx2.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false, configurable: true }));
    const copie2 = [];
    await ctx2.route('**/api/**', r => {
      const q = r.request(), via = new URL(q.url()).pathname;
      if (q.method() === 'GET') return r.continue();
      if (via === '/api/backup/stato-browser') { copie2.push(Object.keys(JSON.parse(q.postData() || '{}').chiavi ?? {})); return r.fulfill(json({ salvato: 'prova-s01' })); }
      fermate.push(`normale: ${q.method()} ${via}`);
      return r.fulfill(json({ message: 'fermata dalla prova' }, 403));
    });
    const p = await ctx2.newPage();
    p.on('pageerror', e => errori.push(`normale pageerror: ${String(e).slice(0, 200)}`));
    const pronta = async () => { await p.waitForFunction(() => window.IshtarModuli?.reali?.size >= 20, null, { timeout: 30000 }); await p.waitForTimeout(1500); };
    await p.goto(`${BASE}#/home`); await pronta();
    const allaPrima = copie2.length, webdriver = await p.evaluate(() => navigator.webdriver);
    await p.reload(); await pronta();
    const allaSeconda = copie2.length - allaPrima;
    await p.locator('.il-modalita').first().click();
    await p.locator('.il-modalita-dialog [data-copia]').click();
    await p.waitForTimeout(1200);
    const colPulsante = copie2.length - allaPrima - allaSeconda;
    await ctx2.close();
    const discoDopo = copieSuDisco();
    Object.assign(esito.h, {
      copieDaQuestoProfilo: copie.length, normale: { webdriver, allaPrimaApertura: allaPrima, allaSeconda, colPulsante, chiaviNellaCopia: copie2[0]?.includes('lumelle:data') ?? false },
      disco: discoPrima && discoDopo ? { prima: discoPrima.length, dopo: discoDopo.length, uguali: JSON.stringify(discoPrima) === JSON.stringify(discoDopo) } : null,
    });
  }

  return {
    esito, arrivate: arrivate.length, catalogoTentate: catalogoTentate.length, fermate: [...new Set(fermate)], mossi,
    errori: errori.filter(e => !/ERR_CONNECTION_REFUSED|ERR_CONNECTION_RESET|ERR_FAILED|status of (403|422|502|504)/.test(e)),
  };
}
