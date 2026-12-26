// Tastiera nei flussi principali (piani, ticket 07, UX-05, 26/12/2026), in «Dati demo», solo coi tasti: salto al contenuto,
// menu laterale, ricerca rapida, scheda prodotto, nuovo codice sconto (errori, correzione, creazione), impostazioni,
// una scheda della board spostata con le frecce, menu «Nuovo», finestra Licenza, finestra sopra una scheda.
// Per ogni finestra: il Tab gira dentro (due giri avanti, uno indietro, niente fuori) e alla chiusura il fuoco torna da dove
// era partito. Errori, nomi e stati letti dall'albero di accessibilità di Chromium (CDP): è l'albero che Chromium passa ai
// lettori di schermo, non un lettore di schermo vero. Anello del fuoco: per ogni fermata, punti cambiati con almeno 3:1
// rispetto alla fermata prima e a quella dopo (contrasto-conti.mjs), nelle finestre e in cinque pagine nei due temi: gli
// anelli deboli sono un elenco per il titolare (colori del bundle), non un errore. Ogni scrittura verso /api è fermata.
// Circa 4 minuti.
// Uso: node tools/prove-schermo/esegui.mjs demo tools/prove-schermo/prova-tastiera.js
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/#/', KIT = '/ishtar-lab/assets/kit-BLRx7j0_.js';
  const controlli = [], errori = [], fermate = [], anelli = [], residui = [];
  const { pathToFileURL } = await import('node:url');
  const { leggiPng, misuraFuoco } = await import(pathToFileURL(`${process.cwd()}/tools/prove-schermo/contrasto-conti.mjs`).href);
  const prova = (nome, passato, letto) => controlli.push([nome, Boolean(passato), letto]);
  await page.context().route('**/api/**', r => (r.request().method() === 'GET' ? r.continue()
    : (fermate.push(`${r.request().method()} ${new URL(r.request().url()).pathname}`), r.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"fermata dalla prova della tastiera"}' }))));
  page.on('pageerror', e => errori.push(`pageerror: ${e.message.slice(0, 200)}`));
  page.on('console', m => { if (m.type() === 'error' && !/status of 403/.test(m.text())) errori.push(m.text().slice(0, 160)); });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const vai = async v => { await page.goto('about:blank'); await page.goto(BASE + v); await page.waitForFunction(() => document.querySelector('.view')?.innerText.trim().length > 20, null, { timeout: 30000 }); await page.waitForTimeout(900); };
  const tasto = async (k, n = 1) => { for (let i = 0; i < n; i++) { await page.keyboard.press(k); await page.waitForTimeout(110); } };
  const stato = f => page.evaluate(`import('${KIT}').then(({ wt }) => (${f})(wt))`);
  // Elemento col fuoco, con un numero suo (data-tk) per riconoscerlo da un Tab all'altro.
  const attivo = (strato = null) => page.evaluate(s => {
    const a = document.activeElement;
    if (!a || a === document.body || a === document.documentElement) return { tk: 'body', corpo: true, dentro: false };
    if (!a.dataset.tk) a.dataset.tk = String((window.__tk = (window.__tk || 0) + 1));
    // Posizione di ogni contenitore scorso: se fra una fermata e l'altra cambia, l'anello non si può confrontare.
    const r = a.getBoundingClientRect(), scorre = [`${scrollX},${scrollY}`];
    document.querySelectorAll('*').forEach((e, i) => { if (e.scrollTop || e.scrollLeft) scorre.push(`${i}:${e.scrollTop},${e.scrollLeft}`); });
    return { tk: a.dataset.tk, tag: a.tagName.toLowerCase(), cls: [...a.classList].slice(0, 3).join('.'), id: a.id, ruolo: a.getAttribute('role'), popup: a.getAttribute('aria-haspopup'),
      espanso: a.getAttribute('aria-expanded'), col: a.getAttribute('data-col'), etichetta: a.labels?.[0]?.querySelector('span')?.innerText.trim() ?? null,
      // Gli indirizzi email (la finestra Licenza ne mostra uno) non finiscono negli esiti.
      nome: (a.getAttribute('aria-label') || a.innerText || a.value || a.placeholder || '').trim().replace(/\s+/g, ' ').replace(/\S+@\S+/g, '‹indirizzo›').slice(0, 50),
      dentro: s ? !!a.closest(s) : null, rect: [r.x, r.y, r.width, r.height], scorre: scorre.join('|') };
  }, strato);
  const tabFino = async (cond, max = 60, indietro = false) => { for (let i = 0; i < max; i++) { await tasto(indietro ? 'Shift+Tab' : 'Tab'); const a = await attivo(); if (!a.corpo && cond(a)) return a; } return null; };
  const ax = async () => { const c = await page.context().newCDPSession(page); try { return (await c.send('Accessibility.getFullAXTree')).nodes.filter(n => !n.ignored); } finally { await c.detach(); } };
  const nodoAx = (nodi, ruoli, nome) => {
    const n = nodi.find(x => ruoli.includes(x.role?.value) && (x.name?.value ?? '').startsWith(nome));
    if (!n) return null;
    const p = Object.fromEntries((n.properties ?? []).map(q => [q.name, q.value?.value]));
    return { nome: n.name?.value, invalid: p.invalid ?? 'false', descrizione: n.description?.value ?? '', espanso: p.expanded, spuntato: p.checked };
  };

  // Giro del Tab in uno strato: avanti finché il primo elemento torna per la terza volta (due giri), con una cattura per
  // fermata; poi un giro indietro. Nelle finestre native il browser ha una fermata sua (la barra del browser): lì il fuoco
  // non è nella pagina, quindi non è un'uscita.
  // Anello del fuoco: per ogni fermata, punti con almeno 3:1 verso la fermata prima e quella dopo, a vista ferma (niente
  // scorrimento fra le tre) e con le tre fermate nello stesso strato. `limite`: quante fermate diverse misurare al massimo.
  const misuraAnelli = (nome, avanti, foto, limite, tema = null) => {
    const png = new Map(), leggi = i => png.get(i) ?? png.set(i, leggiPng(foto[i])).get(i), qui = () => anelli.filter(x => x.strato === nome).length;
    for (let i = 1; i < avanti.length - 1 && qui() < limite; i++) {
      const a = avanti[i], voce = { strato: nome, tema, tk: a.tk, tipo: `${a.tag}${a.cls ? `.${a.cls}` : ''}`, nome: `${a.tag}.${a.cls} «${a.nome}»` };
      // Un solo elemento nel giro (la ricerca): prima e dopo ha il fuoco lui stesso, non c'è niente da confrontare.
      if (a.corpo || anelli.some(x => x.strato === nome && x.tk === a.tk) || avanti[i - 1].tk === a.tk || avanti[i + 1].tk === a.tk) continue;
      if (avanti[i - 1].corpo || avanti[i + 1].corpo || avanti[i - 1].dentro === false || avanti[i + 1].dentro === false || avanti[i - 1].scorre !== a.scorre || avanti[i + 1].scorre !== a.scorre) { anelli.push({ ...voce, misurato: false }); continue; }
      const [x, y, w, h] = a.rect, A = leggi(i - 1), B = leggi(i), C = leggi(i + 1);
      const x0 = Math.max(0, Math.floor(x) - 6), y0 = Math.max(0, Math.floor(y) - 6), x1 = Math.min(B.w, Math.ceil(x + w) + 6), y1 = Math.min(B.h, Math.ceil(y + h) + 6);
      if (x1 - x0 < 4 || y1 - y0 < 4) continue;
      const m = misuraFuoco(A.d, B.d, C.d, B.w, [x0, y0, x1 - x0, y1 - y0]);
      anelli.push({ ...voce, misurato: true, ...m, ok: m.forti >= m.servono });
    }
  };

  const giro = async (nome, strato, { nativa = false, max = 50 } = {}) => {
    const avanti = [], foto = [];
    for (let i = 0; i < max; i++) {
      await tasto('Tab');
      const a = await attivo(strato);
      avanti.push(a); foto.push(await page.screenshot());
      const ids = avanti.filter(x => !x.corpo).map(x => x.tk);
      if (ids.length && ids.filter(x => x === ids[0]).length >= 3) break;
    }
    const ids = avanti.filter(x => !x.corpo).map(x => x.tk), n = ids.indexOf(ids[0], 1), ciclo = n > 0 ? ids.slice(0, n) : [];
    const fuori = avanti.filter(x => !x.corpo && !x.dentro).map(x => `${x.tag}.${x.cls} «${x.nome}»`), corpi = avanti.filter(x => x.corpo).length;
    const periodico = n > 0 && ids.every((x, i) => x === ciclo[i % n]);
    const dietro = [];
    for (let i = 0; i < n + (nativa ? 2 : 0) && dietro.length < n; i++) { await tasto('Shift+Tab'); const a = await attivo(strato); if (a.corpo) continue; dietro.push(a.tk); if (!a.dentro) fuori.push(`${a.tag}.${a.cls} «${a.nome}» (indietro)`); }
    const p = ciclo.indexOf(ids.at(-1)), inverso = n > 0 && dietro.length === n && dietro.every((x, k) => x === ciclo[(((p - 1 - k) % n) + n) % n]);
    misuraAnelli(nome, avanti, foto, n);
    return { n, fermate: ciclo.length, fuori, corpi, periodico, inverso, nomi: avanti.slice(0, n + corpi).map(x => (x.corpo ? '(barra del browser)' : x.nome)) };
  };
  const giroGiusto = (g, { nativa = false, minimo = 2 } = {}) => g.n >= minimo && g.periodico && g.inverso && g.fuori.length === 0 && (nativa || g.corpi === 0);
  // Un flusso che si ferma conta come fallito, e gli altri vanno avanti.
  const passo = async (nome, f) => { try { await f(); } catch (e) { prova(`${nome}: si è fermato`, false, String(e.message ?? e).split('\n')[0].slice(0, 200)); } };

  // 1. «Vai al contenuto»: prima fermata della pagina; con Invio la pagina resta e il fuoco va nel contenuto.
  await passo('salto', async () => {
    for (const via of ['orders/all', 'settings/store']) {
      await vai(via);
      const titolo = await page.evaluate(() => document.querySelector('.view h1')?.innerText.trim());
      await tasto('Tab'); const salto = await attivo();
      await tasto('Enter'); await page.waitForTimeout(500);
      const dopo = { hash: await page.evaluate(() => location.hash), fuoco: (await attivo()).id, titolo: await page.evaluate(() => document.querySelector('.view h1')?.innerText.trim()) };
      await tasto('Tab'); const poi = await page.evaluate(() => ({ main: !!document.activeElement.closest('#main'), menu: !!document.activeElement.closest('.side') }));
      prova(`salto al contenuto (${via}): stessa pagina, fuoco nel contenuto, poi avanti da lì`, salto.cls.includes('skip') && dopo.hash === `#/${via}` && dopo.fuoco === 'main' && dopo.titolo === titolo && poi.main && !poi.menu, { salto: salto.nome, dopo, poi });
    }
    const anello = await page.evaluate(() => getComputedStyle(document.getElementById('main')).outlineStyle);
    prova('il contenuto col fuoco non si incornicia (aspetto di prima)', anello === 'none', anello);
  });

  // 2. Menu laterale: ogni voce si raggiunge col Tab, Invio apre la pagina.
  await passo('menu laterale', async () => {
    await vai('home');
    const voci = await page.evaluate(() => document.querySelectorAll('.side a.snav__item').length);
    const visteVoci = new Set();
    const prodotti = await tabFino(a => { if (a.cls.includes('snav__item')) visteVoci.add(a.nome); return a.cls.includes('snav__item') && /^Prodotti/.test(a.nome); });
    await tasto('Enter'); await page.waitForTimeout(900);
    prova('menu laterale: «Prodotti» col Tab e Invio', prodotti && /^#\/products/.test(await page.evaluate(() => location.hash)), { voci, viste: [...visteVoci] });
  });

  // 3. Ricerca rapida: «Cerca» con Invio, frecce, Esc che rende il fuoco; il Tab non esce; l'elenco ha un nome.
  await passo('ricerca', async () => {
    await vai('products/catalogue');
    const cerca = await tabFino(a => a.cls.includes('searchpill'));
    await tasto('Enter'); await page.waitForSelector('.finder', { timeout: 5000 });
    const inCampo = await attivo('.finder');
    await page.keyboard.type('Cliente Demo 01'); await page.waitForTimeout(500);
    await tasto('ArrowDown');
    const scelta = await page.evaluate(() => { const i = document.querySelector('.finder input'); const o = document.getElementById(i?.getAttribute('aria-activedescendant') ?? ''); return { scelta: o?.getAttribute('aria-selected'), testo: o?.innerText.trim().slice(0, 40) }; });
    const elenco = nodoAx(await ax(), ['listbox'], '');
    const gR = await giro('ricerca', '.finder');
    prova('ricerca: si apre col tasto, frecce sui risultati, elenco con un nome', cerca && inCampo.dentro && inCampo.ruolo === 'combobox' && scelta.scelta === 'true' && elenco?.nome, { scelta, elenco: elenco?.nome });
    prova('ricerca: il Tab resta nella finestra', giroGiusto(gR, { minimo: 1 }), gR);
    await tasto('Escape'); await page.waitForTimeout(400);
    const dopoR = await attivo();
    prova('ricerca: Esc chiude e rimette il fuoco su «Cerca»', !(await page.locator('.finder').count()) && dopoR.tk === cerca?.tk, dopoR.nome);
  });

  // 4. Scheda prodotto dalla tessera, con Invio; Esc la chiude e il fuoco torna sulla tessera.
  await passo('scheda prodotto', async () => {
    const tessera = await tabFino(a => a.cls.includes('ptile'));
    await tasto('Enter'); await page.waitForSelector('.drawer', { timeout: 10000 }); await page.waitForTimeout(400);
    const inScheda = await attivo('.drawer');
    const gP = await giro('scheda-prodotto', '.drawer');
    prova('scheda prodotto: si apre con Invio, il fuoco è dentro', tessera && inScheda.dentro, inScheda.nome);
    prova('scheda prodotto: il Tab gira dentro, avanti e indietro', giroGiusto(gP), gP);
    await tasto('Escape'); await page.waitForTimeout(600);
    const dopoP = await attivo();
    prova('scheda prodotto: Esc chiude e rimette il fuoco sulla tessera', !(await page.locator('.drawer').count()) && dopoP.tk === tessera?.tk, dopoP.nome);
  });

  // 5. Nuovo codice sconto: Tab che gira, errori legati ai campi, correzione, creazione; il fuoco torna sul pulsante.
  await passo('nuovo codice', async () => {
    await vai('discounts/codes');
    const nuovo = await tabFino(a => a.tag === 'button' && /^Nuovo codice/.test(a.nome));
    await tasto('Enter'); await page.waitForSelector('.modal', { timeout: 5000 }); await page.waitForTimeout(300);
    const inModale = await attivo('.modal');
    const gC = await giro('nuovo-codice', '.modal');
    prova('nuovo codice: si apre con Invio, fuoco sul primo campo', nuovo && inModale.dentro && inModale.etichetta === 'Codice', inModale);
    prova('nuovo codice: il Tab gira dentro, avanti e indietro', giroGiusto(gC), gC);
    // Codice vuoto e percentuale fuori misura, poi «Crea codice» con Invio.
    await tabFino(a => a.etichetta === 'Codice', 30); await tasto('Control+a'); await tasto('Backspace');
    await tabFino(a => a.etichetta === 'Percentuale', 30); await tasto('Control+a'); await page.keyboard.type('250');
    await tabFino(a => a.tag === 'button' && /^Crea codice/.test(a.nome), 30); await tasto('Enter'); await page.waitForTimeout(500);
    let nodi = await ax();
    const errCodice = nodoAx(nodi, ['textbox'], 'Codice'), errPerc = nodoAx(nodi, ['textbox', 'spinbutton'], 'Percentuale');
    const visibili = await page.evaluate(() => [...document.querySelectorAll('.modal small.bad')].map(s => s.innerText.trim()));
    prova('nuovo codice: i due errori sono legati ai loro campi (non valido, con il messaggio come descrizione)',
      errCodice?.invalid === 'true' && errPerc?.invalid === 'true' && visibili.includes(errCodice.descrizione) && visibili.includes(errPerc.descrizione) && errCodice.descrizione !== errPerc.descrizione, { errCodice, errPerc, visibili });
    await tabFino(a => a.etichetta === 'Codice', 30, true); await page.keyboard.type('TASTIERA15');
    await tabFino(a => a.etichetta === 'Percentuale', 30); await tasto('Control+a'); await page.keyboard.type('15'); await page.waitForTimeout(300);
    nodi = await ax();
    const okCodice = nodoAx(nodi, ['textbox'], 'Codice'), okPerc = nodoAx(nodi, ['textbox', 'spinbutton'], 'Percentuale');
    prova('nuovo codice: corretti i campi, gli errori spariscono anche dall’albero', okCodice?.invalid === 'false' && !okCodice.descrizione && okPerc?.invalid === 'false' && !okPerc.descrizione, { okCodice, okPerc });
    await tabFino(a => a.tag === 'button' && /^Crea codice/.test(a.nome), 30); await tasto('Enter'); await page.waitForTimeout(900);
    const creato = await page.evaluate(() => ({ modale: document.querySelectorAll('.modal').length, inElenco: document.querySelector('.view').innerText.includes('TASTIERA15') }));
    const dopoC = await attivo();
    prova('nuovo codice: creato con la tastiera (nel browser, demo), finestra chiusa', creato.modale === 0 && creato.inElenco, creato);
    prova('nuovo codice: il fuoco torna su «Nuovo codice»', dopoC.tk === nuovo?.tk, dopoC.nome);
  });

  // 6. Impostazioni: l'interruttore dei prezzi IVA inclusa con lo Spazio, avanti e indietro.
  await passo('impostazioni', async () => {
    await vai('settings/store');
    const interr = await tabFino(a => a.ruolo === 'switch' && /IVA/.test(a.nome));
    const prima = nodoAx(await ax(), ['switch'], 'Prezzi IVA');
    await tasto(' '); await page.waitForTimeout(300);
    const girato = nodoAx(await ax(), ['switch'], 'Prezzi IVA');
    await tasto(' '); await page.waitForTimeout(300);
    const tornato = nodoAx(await ax(), ['switch'], 'Prezzi IVA');
    prova('impostazioni: interruttore col Tab e lo Spazio, e di nuovo com’era', interr && prima?.spuntato !== undefined && girato.spuntato !== prima.spuntato && tornato.spuntato === prima.spuntato, { prima, girato, tornato });
  });

  // 7. Board degli ordini: una scheda spostata con le frecce, senza mouse; il fuoco resta sulla scheda.
  await passo('board', async () => {
    await vai('orders/packing');
    const carta = await tabFino(a => a.tag === 'article' && a.cls.includes('dcard'));
    await tasto('ArrowRight'); await page.waitForTimeout(600);
    const destra = await attivo();
    const annuncio = await page.evaluate(() => [...document.querySelectorAll('[aria-live]')].map(x => x.innerText.trim()).filter(Boolean).join(' | '));
    await tasto('ArrowLeft'); await page.waitForTimeout(600);
    const sinistra = await attivo();
    const ordine = carta?.nome.match(/#\d+/)?.[0];
    prova('board: freccia a destra sposta la scheda e lo annuncia, freccia a sinistra la riporta, il fuoco resta lì',
      carta && destra.tk === carta.tk && destra.col !== carta.col && annuncio.includes(ordine) && sinistra.tk === carta.tk && sinistra.col === carta.col, { da: carta?.col, a: destra.col, annuncio, ritorno: sinistra.col });
    const sposta = await tabFino(a => a.tag === 'button' && /^Sposta l/.test(a.nome), 5);
    if (sposta?.popup) {
      await tasto('Enter'); await page.waitForTimeout(300);
      const menuB = await page.evaluate(() => ({ aperto: [...document.querySelectorAll('[role=menu]')].some(m => m.getClientRects().length), dentro: !!document.activeElement.closest('[role=menu]') }));
      await tasto('Escape'); await page.waitForTimeout(300);
      const dopoB = await attivo();
      prova('board: il menu «Sposta» si apre con Invio e Esc rimette il fuoco sul suo pulsante', menuB.aperto && dopoB.tk === sposta.tk && dopoB.espanso === 'false', { menuB, dopo: dopoB.nome });
    } else residui.push(`board: il pulsante «Sposta l’ordine» non dichiara un menu (${sposta ? 'trovato' : 'non trovato'})`);
  });

  // 8. Menu «Nuovo» della barra in alto: Invio, fuoco sulla prima voce, stato aperto; Esc lo chiude e rende il fuoco.
  await passo('menu «Nuovo»', async () => {
    await vai('home');
    const piu = await tabFino(a => a.tag === 'button' && a.popup === 'menu' && /Nuovo/.test(a.nome));
    const chiuso = piu?.espanso;
    await tasto('Enter'); await page.waitForTimeout(400);
    const voce1 = await attivo('[role=menu]'), aperto = (await page.evaluate(() => document.activeElement.closest('[role=menu]') ? document.querySelector('.top [aria-haspopup="menu"][aria-expanded="true"]')?.innerText.trim() : null));
    await tasto('ArrowDown'); const giu = await attivo('[role=menu]');
    if (giu.tk === voce1.tk) residui.push('menu «Nuovo»: le frecce non spostano il fuoco fra le voci (si va col Tab)');
    await tasto('Escape'); await page.waitForTimeout(400);
    const dopoN = await attivo();
    prova('menu «Nuovo»: si apre con Invio, fuoco sulla prima voce, il pulsante dice aperto e poi chiuso', piu && chiuso === 'false' && voce1.dentro && voce1.ruolo === 'menuitem' && aperto && dopoN.espanso === 'false', { chiuso, voce: voce1.nome, aperto, dopo: dopoN.espanso });
    prova('menu «Nuovo»: Esc rimette il fuoco sul pulsante', dopoN.tk === piu?.tk, dopoN.nome);
  });

  // 9. Finestra Licenza (nativa): si apre con Invio, il Tab resta (con la fermata del browser), Esc rende il fuoco.
  await passo('Licenza', async () => {
    await vai('home'); // il collegamento sta in fondo al menu laterale, prima del contenuto
    const licenza = await tabFino(a => a.cls.includes('ishtar-license-link'), 90);
    await tasto('Enter'); await page.waitForSelector('dialog[open]', { timeout: 5000 }); await page.waitForTimeout(300);
    const gL = await giro('licenza', 'dialog[open]', { nativa: true });
    prova('Licenza: il Tab resta nella finestra', licenza && giroGiusto(gL, { nativa: true }), gL);
    await tasto('Escape'); await page.waitForTimeout(400);
    const dopoL = await attivo();
    prova('Licenza: Esc chiude e rimette il fuoco sul collegamento', !(await page.locator('dialog[open]').count()) && dopoL.tk === licenza?.tk, dopoL.nome);
  });

  // 10. Finestra sopra una scheda (reso da segnare ricevuto): il Tab resta nella finestra, Esc chiude solo lei.
  await passo('finestra sopra la scheda', async () => {
    const reso = await stato('s => s.returns.find(r => r.step === 1)?.id');
    await vai(`orders/returns/${reso}`); await page.waitForSelector('.drawer', { timeout: 10000 });
    const ricevuto = await tabFino(a => a.tag === 'button' && /^Segna ricevuto/.test(a.nome), 40);
    await tasto('Enter'); await page.waitForSelector('dialog[open]', { timeout: 5000 }); await page.waitForTimeout(300);
    const gD = await giro('finestra-su-scheda', 'dialog[open]', { nativa: true });
    prova('finestra sopra la scheda: il Tab resta nella finestra', ricevuto && giroGiusto(gD, { nativa: true }), gD);
    await tasto('Escape'); await page.waitForTimeout(600);
    const dopoD = await attivo('.drawer');
    prova('finestra sopra la scheda: Esc chiude solo la finestra, il fuoco torna nella scheda', !(await page.locator('dialog[open]').count()) && (await page.locator('.drawer').count()) === 1 && dopoD.dentro, dopoD.nome);
  });

  // 11. Dashboard: ogni riga di «Ultimi ordini» che si apre col clic ha anche un collegamento raggiungibile col Tab.
  await passo('Dashboard', async () => {
    await vai('home');
    const righe = await page.evaluate(() => [...document.querySelectorAll('.view tr.is-click')].map(r => !!r.querySelector('a[href], button')));
    prova('Dashboard: le righe cliccabili hanno un collegamento per la tastiera', righe.length > 0 && righe.every(Boolean), { righe: righe.length });
  });

  // 12. Anello del fuoco nelle pagine, nei due temi: menu laterale, barra in alto, tessere, filtri, tabelle, schede della
  //     board, interruttori, voci del menu «Nuovo». Gli anelli deboli sono del bundle: vanno nell'elenco per il titolare.
  await passo('anello nelle pagine', async () => {
    const tema0 = await page.evaluate(() => localStorage.getItem('lumelle:theme'));
    for (const tema of ['dark', 'light']) {
      await page.evaluate(t => localStorage.setItem('lumelle:theme', JSON.stringify(t)), tema);
      for (const via of ['home', 'products/catalogue', 'orders/all', 'orders/packing', 'settings/store']) {
        await vai(via);
        const avanti = [], foto = [];
        for (let i = 0; i < 40; i++) { await tasto('Tab'); avanti.push(await attivo()); foto.push(await page.screenshot()); }
        misuraAnelli(`${tema} ${via}`, avanti, foto, 40, tema);
      }
      await vai('home');
      await tabFino(a => a.tag === 'button' && a.popup === 'menu' && /Nuovo/.test(a.nome));
      await tasto('Enter'); await page.waitForTimeout(300);
      const avanti = [await attivo('[role=menu]')], foto = [await page.screenshot()];
      for (let i = 0; i < 12; i++) { await tasto('Tab'); const a = await attivo('[role=menu]'); avanti.push(a); foto.push(await page.screenshot()); if (!a.dentro) break; }
      misuraAnelli(`${tema} menu «Nuovo»`, avanti, foto, 12, tema);
      await tasto('Escape');
    }
    await page.evaluate(t => (t === null ? localStorage.removeItem('lumelle:theme') : localStorage.setItem('lumelle:theme', t)), tema0);
  });

  // Anelli deboli raggruppati per tema e tipo di elemento, col caso peggiore.
  const gruppi = new Map();
  for (const a of anelli.filter(x => x.misurato && !x.ok)) {
    const k = `${a.tema ?? 'finestre'} ${a.tipo}`, g = gruppi.get(k);
    if (!g) gruppi.set(k, { k, n: 1, peggiore: a }); else { g.n++; if (a.forti / a.servono < g.peggiore.forti / g.peggiore.servono) g.peggiore = a; }
  }
  const deboli = [...gruppi.values()].map(g => `${g.k}: ${g.n} ${g.n === 1 ? 'elemento' : 'elementi'}, il peggiore ${g.peggiore.nome} con ${g.peggiore.forti} punti forti su ${g.peggiore.servono} (${g.peggiore.strato})`);
  const superati = controlli.filter(c => c[1]).length;
  return { superati, su: controlli.length, falliti: controlli.filter(c => !c[1]).map(c => c[0]), controlli: controlli.map(c => [c[1] ? 'ok' : 'NO', c[0]]),
    anelli: { misurati: anelli.filter(a => a.misurato).length, forti: anelli.filter(a => a.misurato && a.ok).length, nonMisurati: anelli.filter(a => !a.misurato).length, deboli }, residui, fermate, errori, dettagli: controlli.filter(c => !c[1]).map(c => [c[0], c[2]]) };
}
