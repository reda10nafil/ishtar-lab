// S01a dei salvataggi (26/12/2026, UX-03 e OPS-02): che cosa si perde oggi, caso per caso, provato a schermo. Coi dati veri in
// sola lettura: ogni richiesta che non è GET si ferma qui. I clienti arrivano da un server finto CON STATO (una scrittura
// accettata cambia ciò che la lettura dopo rende), così dopo la riapertura «salvato» e «perso» si distinguono davvero.
// Ogni caso apre il pannello in una finestra sua (window.open da una pagina vuota, così può chiudersi da sola) e scrive dallo
// stato del pannello, la funzione che usano le pagine; modifica e chiusura stanno nello stesso evaluate, perché fra due
// chiamate di Playwright i 300 ms del motore possono passare. Esito di ogni caso ricavato, non scritto a mano: scritture
// arrivate al server finto, valore dopo la riapertura, avvisi visti, conferma del browser. I casi già provati da
// `rete-assente` (rete assente, server spento all'apertura) qui non si ripetono.
// Casi: a chiusura nei 300 ms con la conferma accettata; b chiusura confermata mentre salva (b1 il server scrive, b2 rifiuta);
// c 502 e 504 dal ponte, risposta persa dopo la scrittura; e catalogo col server fermo e chiusura confermata; f due finestre
// sullo stesso campo dello stesso cliente, f2 su campi diversi; g chiusura senza conferma (come un crash) con una modifica in
// coda nel motore e nel catalogo; h copia del browser: nessuna dal profilo di prova, una al giorno da un browser normale, una
// col pulsante, nessun file nuovo su disco; ops02 in «Dati reali» la pagina dei dati non offre il ripristino della demo.
// Gli esiti: salvato, arrivato ma dichiarato non salvato, perso con avviso (un «Non salvato» del pannello), perso dopo la sola
// conferma del browser (la finestra «Uscire dal sito?» non dice che cosa si perde), perso in silenzio.
// Lancio: node tools/prove-schermo/esegui.mjs reale tools/prove-schermo/prova-salvataggi.js (circa 4 minuti)
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  const ctx = page.context();
  const errori = [], fermate = [], copie = [], catalogoTentate = [], arrivate = [], esito = {};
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
    if (m === 'GET' && via === '/api/m/clienti') return r.fulfill(json({ clienti: server, conteggio: server.length }));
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
  const fermo = p => p.waitForFunction(() => !IshtarModuli.inCorso && !IshtarModuli.timer, null, { timeout: 20000 }).then(() => true, () => false);
  const aspettaAvviso = async (p, re, da, ms = 15000) => {
    const h = await p.waitForFunction(([s, da]) => window.__avvisi.slice(da).find(t => new RegExp(s).test(t)), [re.source, da], { timeout: ms }).catch(() => null);
    return h ? h.jsonValue() : null;
  };
  const rilascia = async (risposta) => { for (const r of trattenute.splice(0)) await r.fulfill(risposta).catch(() => {}); };
  // Esito di un caso, dai fatti: nel database dopo la riapertura? un «Non salvato» del pannello visto? la conferma del browser?
  // La conferma del browser non è un avviso del pannello: ha un esito suo.
  const classifica = ({ nelDatabase, nonSalvato, conferma }) => nelDatabase ? (nonSalvato ? 'arrivato ma dichiarato non salvato' : 'salvato')
    : nonSalvato ? 'perso con avviso' : conferma ? 'perso dopo la sola conferma del browser' : 'perso in silenzio';
  const riapri = async id => { const p = await apri('customers', 'riapertura'); const v = await notaIn(p, id); await p.close(); return v; };

  // a. Modifica e chiusura della finestra nei 300 ms prima dell'invio; il browser chiede conferma e si accetta.
  {
    modo = 'accetta';
    const p = await apri('customers', 'a'), prima = nota(ID1), n0 = arrivate.length;
    await attiva(p);
    const chiusa = chiusura(p);
    await p.evaluate(([id, n]) => { __s01.cambia(s => { s.customers.find(c => c.id === id).note = n; }); setTimeout(() => window.close(), 30); }, [ID1, 'Caso a (S01)']);
    const fatto = await chiusa;
    await attesa(1500);   // una scrittura partita arriverebbe qui
    const dopo = await riapri(ID1);
    esito.a = { conferma: dialoghi.get('a').join(','), chiusa: fatto, arrivate: arrivate.length - n0, nelDatabase: nota(ID1) === 'Caso a (S01)', dopoRiapertura: dopo === prima ? 'valore di prima' : dopo };
    esito.a.esito = classifica({ nelDatabase: esito.a.nelDatabase, nonSalvato: false, conferma: !!esito.a.conferma });
  }

  // b. Salvataggio partito e risposta trattenuta; chiusura confermata. b1: il server aveva già scritto; b2: poi rifiuta.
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
    const dopo = await riapri(ID2);
    esito[caso] = { partitaPrimaDellaChiusura: partita, conferma: dialoghi.get(caso).join(','), chiusa: fatto, avvisiPrimaDellaChiusura: visti, nelDatabase: nota(ID2) === n, dopoRiapertura: dopo === prima ? 'valore di prima' : dopo === n ? 'valore nuovo' : dopo };
    esito[caso].esito = classifica({ nelDatabase: esito[caso].nelDatabase, nonSalvato: visti.some(t => /^Non salvato/.test(t)), conferma: !!esito[caso].conferma });
  }

  // c. Il server non risponde a metà: 502 e 504 dal ponte, poi una risposta persa dopo che il server ha scritto.
  {
    const p = await apri('customers', 'c');
    for (const [caso, come, n] of [['c502', '502', 'Caso c 502 (S01)'], ['c504', '504', 'Caso c 504 (S01)'], ['cPersa', 'persa', 'Caso c persa (S01)']]) {
      modo = come;
      const prima = nota(ID3), n0 = arrivate.length, a0 = await quanti(p);
      await cambiaNota(p, ID3, n);
      const avviso = await aspettaAvviso(p, /^Non salvato \(clienti\)/, a0);
      await fermo(p); await attesa(600);
      const mostra = await notaIn(p, ID3);
      esito[caso] = { arrivate: arrivate.length - n0, avviso, nelDatabase: nota(ID3) === n, pannelloMostra: mostra === prima ? 'valore di prima' : mostra === n ? 'valore nuovo' : mostra };
      esito[caso].esito = classifica({ nelDatabase: esito[caso].nelDatabase, nonSalvato: !!avviso, conferma: false });
    }
    modo = 'accetta';
    await p.close();
  }

  // e. Catalogo: modifica rapida in coda col server fermo, poi chiusura confermata. Il catalogo ripete da solo: la coda resta.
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
    const visti = await avvisiDi(p, a0);
    const chiusa = chiusura(p);
    await p.evaluate(() => setTimeout(() => window.close(), 30));
    const fatto = await chiusa;
    catalogoFermo = false;
    const q = await apri('products/inventory', 'e-riapertura', righe);
    const dopo = (await prodottoIn(q, r.id))?.reorder ?? null;
    await q.close();
    esito.e = { tentata: r.tentata, inAttesaPrimaDellaChiusura: r.inAttesa, avvisiPrimaDellaChiusura: visti, conferma: dialoghi.get('e').join(','), chiusa: fatto, dopoRiapertura: dopo === r.prima ? 'valore di prima' : dopo === r.nuovo ? 'valore nuovo' : dopo };
    esito.e.esito = classifica({ nelDatabase: dopo === r.nuovo, nonSalvato: false, conferma: !!esito.e.conferma });
  }

  // f. Due finestre sullo stesso cliente: A salva una nota; B, aperta prima, la cambia di nuovo.
  {
    modo = 'accetta';
    const fa = await apri('customers', 'fA'), fb = await apri('customers', 'fB'), n0 = arrivate.length, a0 = await quanti(fa), b0 = await quanti(fb);
    await cambiaNota(fa, ID1, 'Finestra A (S01)');
    await aspetta(() => arrivate.some((x, i) => i >= n0 && x.da === 'fA')); await fermo(fa); await attesa(2500);
    const bVede = await notaIn(fb, ID1), daBPrima = arrivate.slice(n0).filter(x => x.da === 'fB').length;
    await cambiaNota(fb, ID1, 'Finestra B (S01)');
    await aspetta(() => arrivate.some((x, i) => i >= n0 && x.da === 'fB' && x.corpo.note === 'Finestra B (S01)')); await fermo(fb); await attesa(1500);
    esito.f = {
      bVedevaLaNotaDiA: bVede === 'Finestra A (S01)', scrittureDiBPrimaDellaSuaModifica: daBPrima,
      scritture: arrivate.slice(n0).map(x => `${x.da}: ${x.corpo.note ?? Object.keys(x.corpo).join('+')}`),
      nelDatabase: nota(ID1), finestraAMostra: await notaIn(fa, ID1), avvisiA: await avvisiDi(fa, a0), avvisiB: await avvisiDi(fb, b0),
    };
    esito.f.esitoA = classifica({ nelDatabase: nota(ID1) === 'Finestra A (S01)', nonSalvato: esito.f.avvisiA.some(t => /^Non salvato/.test(t)), conferma: false });
    await fa.close(); await fb.close();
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

  // g. Chiusura senza conferma (come un crash) con modifiche in coda. g1: nel motore, dietro un salvataggio trattenuto;
  // g2: nel catalogo, col server fermo.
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
    const dopo = await riapri(ID1);
    esito.g1 = { primoPartito: partita, ...inCoda, conferma: dialoghi.get('g1').join(','), inCodaArrivata: arrivate.some(x => x.corpo.note === 'Caso g1 in coda (S01)'), nelDatabase: nota(ID1) === 'Caso g1 in coda (S01)', primoNelDatabase: nota(ID3) === 'Caso g1 primo (S01)', dopoRiapertura: dopo === 'Caso g1 in coda (S01)' ? 'valore nuovo' : 'valore di prima' };
    esito.g1.esito = classifica({ nelDatabase: esito.g1.nelDatabase, nonSalvato: false, conferma: !!esito.g1.conferma });

    catalogoFermo = true;
    const q = await apri('products/inventory', 'g2', righe);
    const r = await rapida(q);
    await q.close();
    catalogoFermo = false;
    const s = await apri('products/inventory', 'g2-riapertura', righe);
    const dopo2 = (await prodottoIn(s, r.id))?.reorder ?? null;
    await s.close();
    esito.g2 = { tentata: r.tentata, inAttesaPrimaDellaChiusura: r.inAttesa, conferma: dialoghi.get('g2').join(','), dopoRiapertura: dopo2 === r.prima ? 'valore di prima' : dopo2 === r.nuovo ? 'valore nuovo' : dopo2 };
    esito.g2.esito = classifica({ nelDatabase: dopo2 === r.nuovo, nonSalvato: false, conferma: !!esito.g2.conferma });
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
    esito, arrivate: arrivate.length, catalogoTentate: catalogoTentate.length, fermate: [...new Set(fermate)],
    errori: errori.filter(e => !/ERR_CONNECTION_REFUSED|ERR_CONNECTION_RESET|ERR_FAILED|status of (403|422|502|504)/.test(e)),
  };
}
