// Ticket 20 (23/12/2026): gesti della pagina Chat, in «Dati demo» con le chat finte. Prima: chat-finte.js attivo (risponde
// al posto del server e ferma ogni scrittura: nessun invio reale). Circa 70 secondi. Uso: browser_run_code_unsafe con filename.
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/', esito = {}, errori = [], chat = page.context().__chat;
  if (!chat) return 'manca chat-finte.js';
  const suE = e => errori.push('pageerror: ' + e.message), suC = m => { if (['error', 'warning'].includes(m.type())) errori.push(m.text().slice(0, 160)); };
  const attesa = ms => page.waitForTimeout(ms);
  const apri = async (dove, w, h) => { await page.setViewportSize({ width: w, height: h }); await page.goto('about:blank'); await page.goto(`${BASE}#/${dove}`, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('.view > *', { timeout: 15000 }); await attesa(2500); };
  const righe = () => page.evaluate(() => [...document.querySelectorAll('.chat-riga')].map(r => r.innerText.replace(/\n+/g, ' | ')));
  const conti = () => page.evaluate(() => [...document.querySelectorAll('.tabs a, .tabs button')].map(e => e.textContent.trim()));
  const bolle = () => page.evaluate(() => [...document.querySelectorAll('.chat-bolla')].slice(-2).map(b => b.innerText.replace(/\n+/g, ' | ')));
  const scheda = () => page.evaluate(() => { const s = document.querySelector('.chat-scheda'); return s && { segni: [...s.querySelectorAll('.chat-scheda__segni > *')].map(e => e.textContent), ordini: [...s.querySelectorAll('.chat-ordine')].map(e => [e.tagName, e.getAttribute('href'), e.innerText.replace(/\n+/g, ' | ')]), profilo: s.querySelector('.chat-scheda__profilo')?.getAttribute('href') ?? null }; });
  const dove = () => page.evaluate(() => ({ indirizzo: location.hash, finestra: [...document.querySelectorAll('.drawer h2, .drawer h3, dialog[open] h2')].filter(e => e.getClientRects().length).map(e => e.textContent) }));
  const campo = '.chat-scrivi__testo';
  try {
    await apri('home', 1440, 900);
    esito.prima = await page.evaluate(() => IshtarModuli.modalita);
    if (esito.prima !== 'demo') { await page.evaluate(() => IshtarModuli.imposta('demo')); await attesa(1500); }
    page.on('pageerror', suE); page.on('console', suC);
    // Una cliente che la demo ha davvero, con la forma del server. È VIP nel pannello e la spesa è a zero apposta: il
    // segmento deve essere quello di Clienti, non quello che verrebbe dai numeri del server.
    const vera = await page.evaluate(async () => {
      const { wt } = await import('/ishtar-lab/assets/kit-BLRx7j0_.js'), { infoClienti } = await import('/ishtar-lab/moduli/clienti-valore.js');
      const info = infoClienti(), di = c => wt.orders.filter(o => o.customer === c.id).sort((a, b) => b.t - a.t);
      const c = wt.customers.find(x => info.get(x.id).segmento.id === 'vip' && di(x).length >= 3) ?? wt.customers.find(x => di(x).length >= 3);
      const suoi = di(c), [nome, ...resto] = c.name.split(' ');
      return { gruppo: info.get(c.id).segmento.etichetta, evasioni: suoi.slice(0, 5).map(o => o.fulfil), cliente: { id: c.id, nome, cognome: resto.join(' '), email: c.email, citta: c.city, ordini: suoi.length, speso: 0, ultimo_ordine: new Date(suoi[0].t).toISOString() }, ordini: suoi.map(o => ({ id: o.id, numero: o.n || o.id, stato: 'pending', totale: 50, valuta: 'eur', bozza: false, creato_il: new Date(o.t).toISOString() })) };
    });
    chat.usaCliente(vera.cliente, vera.ordini);
    // 1. Elenco: contatori delle schede, «Tu:» sulla chat in attesa, non letti; aprendo una chat il segno sparisce.
    await apri('chats/open', 1440, 900);
    esito.elenco = { righe: await righe(), schede: await conti(), menu: await page.evaluate(() => document.querySelector('a.snav__item[aria-current] .snav__count, .snav [aria-current="page"] .snav__count')?.textContent ?? null) };
    await page.locator('.chat-riga[data-id="cv_2"]').click(); await attesa(1800);
    esito.letta = (await righe())[1];
    // 2. Ricerca e canale.
    await page.locator('.chat__strumenti input').fill('svizzera'); await attesa(900); esito.ricerca = (await righe()).length;
    await page.locator('.chat__strumenti input').fill(''); await attesa(900);
    await page.selectOption('.chat__canale', 'email'); await attesa(900); esito.canale = await righe();
    await page.selectOption('.chat__canale', ''); await attesa(900);
    // 3. Risposta rapida: entra nel campo e non parte; poi Invio la manda.
    await page.locator('.chat-riga[data-id="cv_1"]').click(); await attesa(1800);
    esito.scheda = { atteso: [vera.gruppo, vera.evasioni], ...(await scheda()) };
    await page.locator('.chat-rapide .chip').first().click(); await attesa(300);
    esito.rapida = { campo: await page.inputValue(campo), partite: chat.invii.length };
    await page.press(campo, 'Enter'); await attesa(1200);
    esito.inviata = { bolle: await bolle(), campo: await page.inputValue(campo), partite: chat.invii.length, riga: (await righe())[0] };
    // 4. Server spento alla prima: «Non ancora inviata», poi Riprova con lo stesso id.
    chat.guasti = 1;
    await page.fill(campo, 'La M è disponibile.'); await page.locator('.chat-scrivi .btn--primary').click(); await attesa(1200);
    esito.guasta = await bolle();
    await page.locator('.chat-bolla__azioni .btn').first().click(); await attesa(1200);
    esito.ripresa = { bolle: await bolle(), stessoId: new Set(chat.invii.slice(-2).map(x => x.id)).size === 1 };
    // 5. Messaggio nuovo mentre si legge più in su: avviso, e non risulta letto finché non si torna in fondo.
    await page.setViewportSize({ width: 1440, height: 640 }); await attesa(500);
    await page.evaluate(() => { document.querySelector('.chat__registro').scrollTop = 0; }); await attesa(300);
    chat.arriva('cv_1', 'Perfetto, la prendo!'); await attesa(6000);
    esito.nuovo = { avviso: await page.evaluate(() => document.querySelector('.chat-nuovi')?.textContent ?? null), daLeggere: chat.righe[0].non_letti };
    await page.locator('.chat-nuovi .btn').click(); await attesa(1200);
    esito.nuovo.dopo = chat.righe[0].non_letti;
    await page.setViewportSize({ width: 1440, height: 900 });
    // 6. Chiudi: passa a Concluse senza campo; riapri.
    await page.locator('.chat__azioni .btn').first().click(); await attesa(1500);
    esito.chiusa = { schede: await conti(), campo: await page.locator(campo).count(), testo: await page.evaluate(() => document.querySelector('.chat-chiusa')?.innerText.replace(/\n+/g, ' | ')) };
    await page.locator('.chat-chiusa .btn').click(); await attesa(1500);
    esito.riaperta = { schede: await conti(), campo: await page.locator(campo).count() };
    // 7. Collegamenti: ordine e profilo; scollega e ricollega dalla ricerca.
    await page.locator('a.chat-ordine').first().click(); await attesa(1800); esito.ordine = await dove();
    await apri('chats/open/cv_1', 1440, 900);
    await page.locator('.chat-scheda__profilo').click(); await attesa(1800); esito.profilo = await dove();
    await apri('chats/open/cv_1', 1440, 900);
    await page.locator('.chat-scheda__scollega').click(); await attesa(600);
    await page.locator('[role="alertdialog"] .btn, dialog[open] .btn, .modal .btn').last().click(); await attesa(1200);
    esito.scollegata = await page.evaluate(() => document.querySelector('.chat-scheda')?.innerText.slice(0, 160));
    await page.locator('.chat-scheda .btn--primary').click(); await attesa(900);
    await page.locator('.chat-cerca input').fill(vera.cliente.nome); await attesa(1200);
    // «Collega» chiede conferma: il nome del contatto lo sceglie chi scrive e non prova chi è.
    await page.locator('.chat-cerca__righe .btn').first().click(); await attesa(700);
    await page.locator('[role="alertdialog"] .btn, dialog[open] .btn, .modal .btn').last().click(); await attesa(1500);
    esito.ricollegata = (await scheda())?.profilo;
    // 8. Due colonne: la scheda sta nel cassetto; aprendo un ordine da lì il cassetto della chat si chiude.
    await apri('chats/open/cv_1', 820, 1180);
    await page.locator('.chat__azioni .btn').first().click(); await attesa(1200);
    esito.cassetto = await dove();
    await page.locator('.chat-scheda__profilo').click(); await attesa(1800); esito.daCassetto = await dove();
  } catch (e) { esito.eccezione = String(e).slice(0, 400); } finally {
    page.off('pageerror', suE); page.off('console', suC);
  }
  return { ...esito, scritture: chat.scritture, errori: [...new Set(errori)] };
}
