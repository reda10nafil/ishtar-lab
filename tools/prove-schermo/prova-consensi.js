// Piani, ticket 10a (CRM-02): consenso alle email dalla scheda del cliente, da «Nuovo cliente» e da Segmenti, con clic veri.
// «Dati reali» con un server dei clienti finto CON STATO, che applica le regole di quello vero (modules/marketing/consensi.ts, provate
// sulla copia del database): il codice del rifiuto, la data della revoca da superare, la storia, gli esclusi. Tutto il resto si legge
// dal server vero (per primo l'elenco degli esclusi, in sola lettura); nessuna scrittura ci arriva. In demo le stesse finestre scrivono solo nel browser.
// Casi: iscrivere (nessuna scelta prima di «Iscrivi», fonte e finalità obbligatorie, frase solo dopo la risposta), cambiare le finalità,
// togliere (si può tornare indietro), riaccendere dopo la revoca (avviso, conferma, data vista), chi si è tolto dal link mentre la scheda
// era aperta, server spento, cliente nuovo con un indirizzo escluso, elenco degli esclusi, «Scrivi al gruppo», tastiera, inglese, demo.
// Lancio: node tools/prove-schermo/esegui.mjs reale tools/prove-schermo/prova-consensi.js (circa 2 minuti)
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', FOTO = 'outputs/piani-10a/schermo/';
  const superati = [], falliti = [], errori = [], fermate = [], arrivate = [];
  const ok = (nome, vero, dettaglio) => { (vero ? superati : falliti).push(vero ? nome : `${nome} → ${JSON.stringify(dettaglio)?.slice(0, 400)}`); };
  const uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const attesa = ms => page.waitForTimeout(ms);

  /* ───────────── Server finto ───────────── */
  const adesso = () => new Date().toISOString();
  const cliente = (id, nome, x = {}) => ({ id, nome, cognome: 'Prova', email: `${nome.toLowerCase()}@prova.test`, telefono: null, citta: null, creato_il: '2026-11-02T10:00:00.000Z', note: '', rivenditore: false, gruppi: [], consenso: { stato: 'mai', dal: null, fonte: null, finalita: [], revocato_il: null, dopo_revoca: null }, storia: [], ...x });
  const TUTTE = ['campagne', 'automatici'];
  const clienti = [
    cliente('cus_10a_1', 'Anna'),
    cliente('cus_10a_2', 'Bruno', { consenso: { stato: 'tolto', dal: null, fonte: 'link_email', finalita: [], revocato_il: '2026-12-03T11:00:00.000Z', dopo_revoca: null }, storia: [{ id: 's0', azione: 'tolto', fonte: 'link_email', finalita: TUTTE, dopo_revoca_del: null, chi: null, quando: '2026-12-03T11:00:00.000Z' }] }),
    cliente('cus_10a_3', 'Carla', { consenso: { stato: 'attivo', dal: null, fonte: null, finalita: TUTTE, revocato_il: null, dopo_revoca: null } }),
    cliente('cus_10a_4', 'Elio', { consenso: { stato: 'attivo', dal: '2026-12-10T09:00:00.000Z', fonte: 'sito', finalita: ['automatici'], revocato_il: null, dopo_revoca: null } }),
  ];
  const esclusi = [{ email: 'gina@prova.test', quando: '2026-11-20T08:00:00.000Z', fonte: 'pannello' }, { email: 'bruno@prova.test', quando: '2026-12-03T11:00:00.000Z', fonte: 'link_email' }];
  const togli = (c, fonte, chi) => {
    const quando = adesso();
    c.storia.unshift({ id: `s${quando}`, azione: 'tolto', fonte, finalita: c.consenso.finalita, dopo_revoca_del: null, chi, quando });
    c.consenso = { stato: 'tolto', dal: null, fonte, finalita: [], revocato_il: quando, dopo_revoca: null };
    esclusi.unshift({ email: c.email, quando, fonte });
  };
  const NO = { message: "This address asked to stop marketing emails: turn them on again from the customer's page, only if they asked for it", code: 'consenso_tolto' };
  // Le regole di passoDi: null = accettata.
  function scegli(c, corpo) {
    if (corpo.newsletter === false) { if (c.consenso.stato === 'attivo') togli(c, 'pannello', 'titolare@prova.test'); return null; }
    if (corpo.newsletter === undefined && !corpo.consenso) return null;
    const attivo = c.consenso.stato === 'attivo', quando = adesso(), fonte = corpo.consenso?.fonte ?? (attivo ? c.consenso.fonte : 'non_indicata'), finalita = corpo.consenso?.finalita ?? TUTTE;
    if (!attivo && corpo.newsletter === undefined) return { message: "This customer doesn't get marketing emails: turn the newsletter on first" };
    if (!attivo && c.consenso.revocato_il && corpo.consenso?.riattiva_dopo !== c.consenso.revocato_il) return NO;
    c.storia.unshift({ id: `s${quando}`, azione: attivo ? 'modificato' : 'dato', fonte, finalita, dopo_revoca_del: attivo ? null : c.consenso.revocato_il, chi: 'titolare@prova.test', quando });
    c.consenso = { stato: 'attivo', dal: attivo ? c.consenso.dal : quando, fonte, finalita, revocato_il: null, dopo_revoca: attivo ? c.consenso.dopo_revoca : c.consenso.revocato_il };
    const i = esclusi.findIndex(e => e.email === c.email); if (i >= 0) esclusi.splice(i, 1);
    return null;
  }
  const scheda = ({ storia, ...c }) => ({ ...c, newsletter: c.consenso.stato === 'attivo' });
  let spento = false, ritardo = 0;
  const json = (corpo, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(corpo) });
  // Il server vero, prima di mettere quello finto: la pagina e l'elenco si leggono anche con le sue risposte.
  let vero = null;
  await page.context().route('**/api/**', async r => {
    if (!vero) { if (r.request().method() === 'GET') return r.continue(); fermate.push(`${r.request().method()} ${new URL(r.request().url()).pathname}`); return r.fulfill(json({ message: 'fermata dalla prova' }, 403)); }
    const q = r.request(), m = q.method(), via = new URL(q.url()).pathname, corpo = m === 'POST' ? JSON.parse(q.postData() || '{}') : null;
    const [, resto] = /^\/api\/m\/clienti\/?(.*)$/.exec(via) ?? [];
    if (resto === undefined) { if (m === 'GET') return r.continue(); fermate.push(`${m} ${via}`); return r.fulfill(json({ message: 'fermata dalla prova' }, 403)); }
    if (spento) return r.fulfill({ status: 502, contentType: 'text/html', body: '<p>Message: server dei dati non raggiungibile (prova)</p>' });
    if (m === 'GET' && !resto) return r.fulfill(json({ clienti: clienti.map(scheda), conteggio: clienti.length }));
    if (m === 'GET' && resto === 'esclusioni') return r.fulfill(json({ esclusioni: esclusi.map((e, i) => { const c = clienti.find(x => x.email === e.email); return { id: `e${i}`, quando: e.quando, fonte: e.fonte, cliente: c ? { id: c.id, nome: `${c.nome} ${c.cognome}`, email: c.email } : null }; }), conteggio: esclusi.length }));
    const c = clienti.find(x => x.id === resto);
    if (m === 'GET') return c ? r.fulfill(json({ cliente: scheda(c), indirizzi: [], ordini: [], storia_consensi: c.storia })) : r.fulfill(json({ message: 'Customer not found' }, 404));
    if (m !== 'POST') { fermate.push(`${m} ${via}`); return r.fulfill(json({ message: 'fermata dalla prova' }, 403)); }
    arrivate.push({ chi: c?.nome ?? 'nuovo', corpo });
    if (ritardo) await new Promise(f => setTimeout(f, ritardo));
    if (c) { const no = scegli(c, corpo); return no ? r.fulfill(json(no, 400)) : r.fulfill(json({ cliente: scheda(c), storia_consensi: c.storia })); }
    const nuovo = cliente(`cus_10a_n${clienti.length}`, corpo.nome, { cognome: corpo.cognome ?? '', email: corpo.email }), escluso = esclusi.find(e => e.email === corpo.email);
    if (escluso) nuovo.consenso = { ...nuovo.consenso, stato: 'tolto', fonte: escluso.fonte, revocato_il: escluso.quando };
    const no = corpo.newsletter ? scegli(nuovo, corpo) : null;
    if (no) return r.fulfill(json(no, 400));
    clienti.push(nuovo);
    return r.fulfill(json({ id: nuovo.id }, 201));
  });

  /* ───────────── Pannello ───────────── */
  page.on('pageerror', e => errori.push(`pageerror: ${String(e).slice(0, 200)}`));
  page.on('console', x => { if (x.type() === 'error') errori.push(x.text().slice(0, 200)); });
  await page.addInitScript(() => {
    window.__avvisi = [];
    const guarda = n => { if (n.nodeType !== 1) return; for (const e of [n, ...n.querySelectorAll('.toast')]) if (e.matches('.toast')) window.__avvisi.push({ t: Date.now(), testo: e.textContent.replace(/\s+/g, ' ').trim() }); };
    new MutationObserver(l => l.forEach(x => x.addedNodes.forEach(guarda))).observe(document, { childList: true, subtree: true });
  });
  const pronta = async modo => {
    await page.waitForFunction(m => window.IshtarModuli?.modalita === m && (m === 'demo' || window.IshtarModuli.reali?.size >= 20), modo, { timeout: 45000 });
    await page.evaluate(async () => { const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js'); window.__p = { stato: k.wt }; });
    await attesa(700);
  };
  const vai = async (via, sel) => { await page.evaluate(h => { location.hash = h; }, `#/${via}`); await page.waitForSelector(sel, { timeout: 20000 }); await attesa(500); };
  // Pagina di un cliente: si passa dalla Home, così la scheda si riapre anche quando l'indirizzo è lo stesso.
  // Su un PC lento la scheda di prima resta a schermo più a lungo: si aspetta che sia andata via, se no si legge quella.
  const apri = async id => {
    await vai('home', '.view');
    await page.locator('.row-set [role=switch]').first().waitFor({ state: 'detached', timeout: 20000 });
    await vai(`customers/people/${id}`, '.row-set [role=switch]');
  };
  const fermo = async () => { await page.waitForFunction(() => !IshtarModuli.inCorso && !IshtarModuli.timer, null, { timeout: 20000 }); await attesa(500); };
  const riga = () => page.locator('.row-set', { hasText: 'Newsletter' }).first();
  const interruttore = () => riga().getByRole('switch');
  const leggi = async () => ({ testo: (await riga().locator('small').textContent()).trim(), acceso: await interruttore().getAttribute('aria-checked'), dettagli: await riga().locator('button.btn').count() });
  const finestra = page.locator('dialog.il-azioni-dialog[open]');
  const nella = () => finestra.evaluateAll(d => d.map(x => ({ titolo: x.querySelector('h2').textContent, testo: x.querySelector('.il-dialog-body').innerText.replace(/\s+/g, ' ').trim(), errore: x.querySelector('.il-form-error')?.textContent ?? null }))[0] ?? null);
  const aspettaFinestra = async (aperta = true) => { await (aperta ? finestra.first().waitFor({ timeout: 8000 }) : finestra.first().waitFor({ state: 'detached', timeout: 8000 })); await attesa(250); };
  const avvisi = re => page.evaluate(s => window.__avvisi.filter(a => new RegExp(s).test(a.testo)), re.source);
  const invia = nome => finestra.getByRole('button', { name: nome, exact: true }).click();
  const foto = async nome => { await page.screenshot({ path: `${FOTO}${nome}.png` }); };
  const sulPannello = id => page.evaluate(id => { const c = window.__p.stato.customers.find(x => x.id === id); return c && { si: !!c.consent, da: c.consentFrom, che: c.consentFor }; }, id);
  const da = () => arrivate.length;

  let eccezione = null, alBuio = null;
  try {
  await pronta('reale');
  await vai('customers/segments', '[data-esclusi]');
  await page.locator('[data-esclusi]').click(); await aspettaFinestra(); await attesa(1500);
  const veri = await page.evaluate(async () => { const { esclusioni } = await IshtarModuli.apiServer('/api/m/clienti/esclusioni'); return { quanti: esclusioni.length, clienti: window.__p.stato.customers.length, senzaCampi: window.__p.stato.customers.filter(c => !('consentFrom' in c)).length }; });
  const reali = await nella();
  ok('dati veri: l’elenco degli esclusi si legge dal server', reali.titolo === 'Esclusi dalle email' && (veri.quanti ? await finestra.locator('.lines__row').count() === veri.quanti : /Nessuno, per ora\.$/.test(reali.testo)) && veri.senzaCampi === 0, { reali, veri });
  await page.keyboard.press('Escape'); await aspettaFinestra(false);
  vero = veri;
  await page.reload(); await pronta('reale');

  // 1. Iscrivere: l'interruttore non basta, servono la fonte e almeno una finalità.
  await apri('cus_10a_1');
  ok('chi non ha mai scelto: «Non iscritto», senza dettagli', uguali(await leggi(), { testo: 'Non iscritto', acceso: 'false', dettagli: 0 }), await leggi());
  await foto('01-mai-iscritto');
  await interruttore().click(); await aspettaFinestra();
  const domanda = await nella();
  ok('accendere apre la domanda e non salva', domanda.titolo === 'Anna Prova vuole ricevere le email?' && (await leggi()).acceso === 'false' && da() === 0, { domanda, arrivate });
  await foto('02-iscrivere');
  await invia('Iscrivi');
  ok('senza fonte: lo dice e il fuoco torna sulla scelta', (await nella()).errore === 'Scegli dove ha detto sì.' && await page.evaluate(() => document.activeElement?.name === 'fonte'), await nella());
  await finestra.locator('[name=fonte]').selectOption('telefono');
  for (const x of TUTTE) await finestra.locator(`[value=${x}]`).uncheck();
  await invia('Iscrivi');
  ok('senza nemmeno un tipo di email: lo dice', (await nella()).errore === 'Scegli almeno un tipo di email.' && da() === 0, await nella());
  await finestra.locator('[value=campagne]').check();
  ritardo = 1200;
  const clic = Date.now();
  await invia('Iscrivi'); await aspettaFinestra(false); await fermo(); ritardo = 0;
  const frase = await avvisi(/^Anna: iscrizione attivata/);
  ok('parte una sola scrittura, con fonte e finalità', uguali(arrivate, [{ chi: 'Anna', corpo: { newsletter: true, consenso: { fonte: 'telefono', finalita: ['campagne'] } } }]), arrivate);
  ok('la frase di successo arriva dopo la risposta', frase.length === 1 && frase[0].t - clic > 1200, { frase, clic });
  ok('la scheda dice da quando, da dove e che cosa', /^Iscritto dal \d+ \S+ 20\d\d, al telefono · solo campagne e novità$/.test((await leggi()).testo) && (await leggi()).acceso === 'true', await leggi());

  // 2. Dettagli: storia e cambio delle finalità.
  await riga().locator('button.btn').click(); await aspettaFinestra(); await attesa(600);
  const dettagli = await nella();
  ok('i dettagli mostrano fonte, finalità e storia', dettagli.titolo === 'Consenso alle email di Anna Prova' && /Iscritto, al telefono .*campagne e novità · titolare@prova\.test/.test(dettagli.testo) && await finestra.locator('[name=fonte]').inputValue() === 'telefono' && !(await finestra.locator('[value=automatici]').isChecked()), dettagli);
  await foto('03-dettagli');
  await finestra.locator('[value=campagne]').uncheck(); await invia('Salva');
  ok('nessuna finalità: rimanda all’interruttore', /spegni l’interruttore/.test((await nella()).errore), await nella());
  for (const x of TUTTE) await finestra.locator(`[value=${x}]`).check();
  await invia('Salva'); await aspettaFinestra(false); await fermo();
  ok('cambiare le finalità non è un nuovo sì', uguali(arrivate[1], { chi: 'Anna', corpo: { consenso: { fonte: 'telefono', finalita: TUTTE } } }) && (await avvisi(/^Preferenze di Anna Prova salvate/)).length === 1, { ultima: arrivate[1], avvisi: await avvisi(/./) });

  // 3. Togliere: chiede conferma, e tornando indietro non succede niente.
  await interruttore().click(); await aspettaFinestra();
  const conferma = await nella();
  ok('spegnere avverte che l’indirizzo resta fra gli esclusi', conferma.titolo === 'Togliere Anna Prova dalle email?' && /resta fra gli esclusi/.test(conferma.testo), conferma);
  await foto('04-togliere');
  await page.keyboard.press('Escape'); await aspettaFinestra(false); await fermo();
  ok('Esc: niente è cambiato', da() === 2 && (await leggi()).acceso === 'true', { arrivate, ora: await leggi() });
  await interruttore().click(); await aspettaFinestra(); await invia('Togli dalle email'); await aspettaFinestra(false); await fermo();
  ok('confermando: tolto, con la data', uguali(arrivate[2], { chi: 'Anna', corpo: { newsletter: false } }) && /^Disiscritto il \d+ \S+ 20\d\d, dal pannello$/.test((await leggi()).testo) && (await avvisi(/^Anna: iscrizione annullata/)).length === 1, { ultima: arrivate[2], ora: await leggi() });

  // 4. Riaccendere dopo la revoca.
  const revoca = clienti[0].consenso.revocato_il;
  await interruttore().click(); await aspettaFinestra();
  ok('riaccendere mostra la revoca e chiede di confermare', /Disiscritto il .+ dal pannello\. Riaccendile solo se te lo ha chiesto dopo quella data\./.test((await nella()).testo), await nella());
  await foto('05-riaccendere');
  await finestra.locator('[name=fonte]').selectOption('negozio'); await invia('Iscrivi');
  ok('senza la conferma non si riaccende', (await nella()).errore === 'Conferma che te lo ha chiesto di nuovo.' && da() === 3, await nella());
  await finestra.locator('[name=dinuovo]').check(); await invia('Iscrivi'); await aspettaFinestra(false); await fermo();
  ok('con la conferma viaggia la data della revoca vista', uguali(arrivate[3], { chi: 'Anna', corpo: { newsletter: true, consenso: { fonte: 'negozio', finalita: TUTTE, riattiva_dopo: revoca } } }) && (await leggi()).acceso === 'true', { ultima: arrivate[3], revoca });
  await riga().locator('button.btn').click(); await aspettaFinestra(); await attesa(600);
  ok('la storia conserva tutto', await finestra.locator('[data-storia] .lines__row').count() === 4 && /Iscritto di nuovo, in negozio.+Disiscritto, dal pannello.+Preferenze cambiate, al telefono.+Iscritto, al telefono/.test((await nella()).testo), await nella());
  await foto('06-storia'); await page.keyboard.press('Escape'); await aspettaFinestra(false);
  ok('chiudendo con Esc il fuoco torna alla riga', await page.evaluate(() => !!document.activeElement?.closest?.('.row-set')), await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 160)));

  // 5. Si è tolto dal link mentre la scheda era aperta: chi non ha visto la revoca non la cancella.
  await apri('cus_10a_4');
  ok('chi riceve solo i messaggi automatici', /, dal sito · solo messaggi automatici$/.test((await leggi()).testo), await leggi());
  togli(clienti[3], 'link_email', null);
  let prima = da();
  await riga().locator('button.btn').click(); await aspettaFinestra(); await finestra.locator('[value=campagne]').check(); await invia('Salva'); await aspettaFinestra(false); await fermo();
  const rifiutata = await leggi();
  ok('cambiare le finalità di chi si è appena tolto: rifiutato, e la scheda si aggiorna', da() === prima + 1 && clienti[3].consenso.stato === 'tolto' && (await avvisi(/^Preferenze di Elio/)).length === 0 && /dal link nelle email$/.test(rifiutata.testo) && rifiutata.acceso === 'false', { ora: rifiutata, avvisi: await avvisi(/Elio|Non salvat|newsletter/) });
  const attese = () => page.evaluate(async () => (await IshtarAttese.tutteLeAttese()).map(r => ({ id: r.id, stato: r.stato, campi: r.campi })));
  const origine = async () => { await vai('home', '.view'); await page.locator('.il-modalita').first().click(); await page.waitForSelector('.il-modalita-dialog[open]'); await attesa(500); return page.locator('.il-modalita-dialog[open] .il-attese').innerText(); };
  const rifiuto = await origine();
  ok('il rifiuto si legge in italiano fra le modifiche in attesa', uguali((await attese()).map(r => r.id), ['cus_10a_4']) && /prima accendi la newsletter/.test(rifiuto), { rifiuto, attese: await attese() });
  for (let i = 0; i < 2; i++) await page.locator('.il-modalita-dialog [data-chiave] [data-scarta]').first().click();
  await attesa(600); await page.keyboard.press('Escape'); await attesa(400);

  // 6. Server spento: la scelta non si perde e non dice «fatto». Tornato il server, si riparte da ciò che il server sa.
  await apri('cus_10a_3');
  ok('chi era iscritto prima di questo ticket: la fonte non è registrata', (await leggi()).testo === 'Iscritto, fonte non registrata', await leggi());
  spento = true;
  await interruttore().click(); await aspettaFinestra(); await invia('Togli dalle email'); await aspettaFinestra(false); await fermo();
  alBuio = { scheda: await leggi(), pannello: await sulPannello('cus_10a_3'), frase: (await avvisi(/^Carla: iscrizione annullata/)).length, attese: await attese() };
  ok('server spento: resta fra le modifiche in attesa, senza frase di successo', alBuio.frase === 0 && alBuio.attese.length === 1 && alBuio.attese[0].id === 'cus_10a_3', alBuio);
  spento = false;
  const inAttesa = await origine();
  await foto('07-in-attesa');
  await page.locator('.il-modalita-dialog [data-chiave] [data-invia]').first().click();
  await page.waitForFunction(() => document.querySelector('.il-attese__esito')?.textContent && !/Invio…/.test(document.querySelector('.il-modalita-dialog')?.textContent ?? ''), null, { timeout: 20000 }).catch(() => {});
  await fermo();
  ok('la modifica in attesa si legge e si invia', /newsletter/i.test(inAttesa) && clienti[2].consenso.stato === 'tolto' && (await attese()).length === 0, { inAttesa, consenso: clienti[2].consenso, attese: await attese() });
  await page.keyboard.press('Escape'); await attesa(400);

  // 7. Cliente nuovo: di partenza non iscritto; un indirizzo escluso entra senza email e lo si dice.
  const nuovo = async (nome, email, scelta) => {
    await vai('customers/people', '.view h1'); await page.getByRole('button', { name: 'Aggiungi cliente' }).first().click();
    const f = page.locator('[role=dialog]', { hasText: 'Newsletter' }).last(); await f.waitFor({ timeout: 8000 }); await attesa(400);
    await f.getByLabel('Nome e cognome').fill(nome); await f.getByLabel('Email').fill(email);
    const scelte = await f.getByLabel('Newsletter').locator('option').allTextContents(), partenza = await f.getByLabel('Newsletter').inputValue();
    if (scelta) await f.getByLabel('Newsletter').selectOption(scelta);
    if (scelta) await foto(`08-nuovo-${scelta}`);
    await f.getByRole('button', { name: 'Aggiungi cliente' }).click(); await attesa(800); await fermo();
    return { scelte, partenza };
  };
  prima = da();
  const senza = await nuovo('Fabio Prova', 'fabio@prova.test', null);
  ok('un cliente nuovo parte non iscritto e la fonte è nella stessa scelta', senza.partenza === 'n' && senza.scelte.length === 7 && senza.scelte[1] === 'Iscritto, in negozio' && arrivate[prima]?.corpo.newsletter === false && !('consenso' in arrivate[prima].corpo), { senza, arrivata: arrivate[prima] });
  prima = da();
  await nuovo('Gina Prova', 'gina@prova.test', 'negozio');
  const gina = clienti.find(c => c.email === 'gina@prova.test');
  ok('indirizzo escluso: il cliente si aggiunge senza email e un avviso lo dice', uguali(arrivate.slice(prima).map(x => x.corpo.newsletter), [true, false]) && gina?.consenso.stato === 'tolto' && (await avvisi(/^Cliente aggiunto senza newsletter/)).length === 1 && (await avvisi(/^Hai aggiunto Gina/)).length === 0 && (await attese()).length === 0, { attese: await attese(), arrivate: arrivate.slice(prima), avvisi: await avvisi(/Gina|Cliente/) });
  // La pagina tiene l'id che aveva dato al cliente nuovo: quello del database lo conosce il motore (alias).
  await apri(await page.evaluate(() => window.__p.stato.customers.find(x => x.email === 'gina@prova.test').id));
  ok('la sua scheda dice da quando', /^Disiscritto il 20 \S+ 2026, dal pannello$/.test((await leggi()).testo), await leggi());

  // 8. Segmenti: esclusi, e «Scrivi al gruppo» solo a chi vuole le campagne.
  await vai('customers/segments', '[data-esclusi]');
  await page.locator('[data-esclusi]').click(); await aspettaFinestra(); await attesa(600);
  const elenco = await nella();
  ok('l’elenco degli esclusi, con il nome di chi è ancora un cliente', elenco.titolo === 'Esclusi dalle email' && await finestra.locator('.lines__row').count() === esclusi.length && /Bruno Prova bruno@prova\.test · Disiscritto il 3 dic 2026, dal link nelle email/.test(elenco.testo) && /Gina Prova/.test(elenco.testo), { elenco, esclusi });
  await foto('09-esclusi');
  await page.keyboard.press('Escape'); await aspettaFinestra(false);

  // «Scrivi al gruppo»: chi si è tolto dal link mentre la pagina era aperta non finisce fra gli indirizzi.
  // Senza ordini sono tutti fra i «Nuovi»; il VIP di partenza è vuoto e il suo pulsante spento.
  const bozza = page.locator('dialog.il-seg-dialog[open]'), scrivi = page.locator('[data-scrivi]');
  await page.locator('[data-seg="nuovi"]').click();
  const vogliono = () => clienti.filter(c => c.consenso.stato === 'attivo' && c.consenso.finalita.includes('campagne')).map(c => c.email).sort();
  const indirizzi = async () => {
    await scrivi.click(); await bozza.waitFor({ timeout: 8000 });
    const a = await bozza.locator('[data-bozza]').getAttribute('href');
    await page.keyboard.press('Escape'); await bozza.waitFor({ state: 'detached', timeout: 8000 });
    return { bcc: a ? (new URL(a).searchParams.get('bcc') ?? '').split(',').sort() : [], fuoco: await scrivi.evaluate(e => e === document.activeElement) };
  };
  const primaDelLink = { attesi: vogliono(), ...await indirizzi() };
  togli(clienti[0], 'link_email', null);
  const dopoIlLink = { attesi: vogliono(), ...await indirizzi() };
  spento = true;
  await scrivi.click(); await page.waitForFunction(() => window.__avvisi.some(a => /^Bozza non preparata/.test(a.testo)), null, { timeout: 20000 }).catch(() => {});
  ok('«Scrivi al gruppo» rilegge chi vuole ancora le email, e senza server non prepara la bozza', uguali(primaDelLink.bcc, primaDelLink.attesi) && primaDelLink.bcc.includes('anna@prova.test') && uguali(dopoIlLink.bcc, dopoIlLink.attesi) && !dopoIlLink.bcc.includes('anna@prova.test') && primaDelLink.fuoco && dopoIlLink.fuoco && (await avvisi(/^Bozza non preparata/)).length === 1 && await bozza.count() === 0, { primaDelLink, dopoIlLink, avvisi: await avvisi(/Bozza/) });
  spento = false; await attesa(500);
  // Anna torna iscritta: le viste che seguono la vogliono così.
  scegli(clienti[0], { newsletter: true, consenso: { fonte: 'negozio', finalita: TUTTE, riattiva_dopo: clienti[0].consenso.revocato_il } });

  // 9. Le finestre stanno in un telefono, nei due temi, e in inglese.
  const larga = async () => page.evaluate(() => { const d = document.querySelector('dialog[open]'), r = d.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 0.5 && [...d.querySelectorAll('.il-dialog-body *')].every(e => { const x = e.getBoundingClientRect(); return !x.width || x.right <= r.right + 0.5; }); });
  await page.setViewportSize({ width: 390, height: 844 });
  await apri('cus_10a_2'); await foto('10-telefono-scheda');
  const rigaIntera = await riga().evaluate(e => [...e.querySelectorAll('*')].every(x => x.getBoundingClientRect().right <= innerWidth + 0.5));
  await interruttore().click(); await aspettaFinestra(); await foto('11-telefono-riaccendere');
  ok('sul telefono la riga e la finestra stanno nello schermo', rigaIntera && await larga(), { rigaIntera });
  await page.keyboard.press('Escape'); await aspettaFinestra(false);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => { localStorage.setItem('ishtar:lingua', 'en'); }); await page.reload(); await pronta('reale');
  await apri('cus_10a_1');
  const inglese = { riga: (await leggi()).testo };
  await riga().locator('button.btn').click(); await aspettaFinestra(); await attesa(600); inglese.dettagli = (await nella()).testo; await foto('12-inglese'); await page.keyboard.press('Escape'); await aspettaFinestra(false);
  await interruttore().click(); await aspettaFinestra(); inglese.togli = `${(await nella()).titolo} ${(await nella()).testo}`; await page.keyboard.press('Escape'); await aspettaFinestra(false);
  await apri('cus_10a_2'); await interruttore().click(); await aspettaFinestra(); inglese.riaccendi = `${(await nella()).titolo} ${(await nella()).testo}`; await page.keyboard.press('Escape'); await aspettaFinestra(false);
  ok('in inglese non resta italiano', /^Subscribed since .+, in the shop$/.test(inglese.riga) && !/\b(che|della?|dal|alle|negozio|iscritt|solo|non)\b/i.test(Object.values(inglese).join(' ')), inglese);
  await page.evaluate(() => { localStorage.setItem('ishtar:lingua', 'it'); });

  // 10. Demo: stesse finestre, niente verso il server.
  prima = da();
  await page.evaluate(() => IshtarModuli.imposta('demo')); await attesa(1200); await page.reload(); await pronta('demo');
  const demo = await page.evaluate(() => { const c = window.__p.stato.customers; return { si: c.find(x => x.consent).id, no: c.find(x => !x.consent).id }; });
  await apri(demo.no); await interruttore().click(); await aspettaFinestra();
  await finestra.locator('[name=fonte]').selectOption('modulo'); await invia('Iscrivi'); await aspettaFinestra(false); await attesa(500);
  const inDemo = await leggi();
  await riga().locator('button.btn').click(); await aspettaFinestra();
  ok('demo: si iscrive nel browser, e la storia dice che non si conserva', /^Iscritto dal .+, con un modulo firmato$/.test(inDemo.testo) && /la storia non si conserva/.test((await nella()).testo) && da() === prima, { inDemo, finestra: await nella() });
  await page.keyboard.press('Escape'); await aspettaFinestra(false);
  await apri(demo.si); await interruttore().click(); await aspettaFinestra(); await invia('Togli dalle email'); await aspettaFinestra(false); await attesa(400);
  ok('demo: si toglie', /^Disiscritto il /.test((await leggi()).testo), await leggi());
  await vai('customers/segments', '.il-seg__barra');
  ok('demo: gli esclusi sono un elenco del server, il pulsante non c’è', await page.locator('[data-esclusi]').count() === 0, null);
  await page.evaluate(() => IshtarModuli.imposta('reale')); await attesa(1200);
  } catch (e) { eccezione = String(e.message ?? e).split('\n').slice(0, 3).join(' '); await foto('99-interrotta').catch(() => {}); }

  return { superati: superati.length, falliti, eccezione, vero, alBuio, errori, fermate, scritture: arrivate.length, passati: superati };
};
