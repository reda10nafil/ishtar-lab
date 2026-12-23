// 23/12/2026 (ticket 21): Impostazioni, Aiuto e App, in demo e con «Dati reali», in un contesto nuovo (profilo vuoto).
// Le scritture verso /api sono finte e registrate, tranne una: l'interruttore «Chat» degli avvisi si spegne e si riaccende
// davvero nel database. Team, connettori e campanella con i dati reali usano risposte finte (indirizzi .test).
// Uso: browser_run_code_unsafe con filename. Attesi: `no` vuoto. Un minuto circa.
async (page) => {
  const ctx = await page.context().browser().newContext({ viewport: { width: 1280, height: 900 } });
  const no = [], si = [], scritte = [], console_ = [];
  const ok = (nome, vero, visto) => { if (vero) si.push(nome); else no.push(visto === undefined ? nome : `${nome}: ${JSON.stringify(visto)}`); };
  const finte = {}; let vere = false;
  const json = (r, corpo, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(corpo) });
  await ctx.route('**/api/**', async r => {
    const q = r.request(), via = new URL(q.url()).pathname, m = q.method(), chiave = `${m} ${via}`;
    if (finte[chiave]) return json(r, ...finte[chiave](q));
    if (m === 'GET') return r.continue();
    if (vere && via === '/api/m/avvisi/preferenze') { scritte.push([`${chiave} (vera)`, q.postDataJSON()]); return r.continue(); }
    scritte.push([chiave, q.postDataJSON?.() ?? null]);
    return json(r, { ok: true, esito: { ok: true, account: null } });
  });
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/#';
  const p = await ctx.newPage();
  p.on('console', m => { if (['error', 'warning'].includes(m.type())) console_.push(m.text().slice(0, 160)); }); p.on('pageerror', e => console_.push(`errore: ${e.message.slice(0, 160)}`));
  const vai = async (via, attesa = 1100) => { await p.goto('about:blank'); await p.goto(BASE + via); await p.waitForSelector('.view h1'); await p.waitForTimeout(attesa); };
  const stato = f => p.evaluate(async f => { const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js'); return new Function('s', `return ${f}`)(k.wt); }, f);
  const testo = sel => p.locator(sel).first().innerText();
  const riga = t => p.locator('.row-set', { hasText: t }).first();
  const dialogo = nome => p.locator('dialog[open], [role=dialog]').getByRole('button', { name: nome, exact: true }).first();
  const pronti = () => p.waitForFunction(() => window.IshtarModuli?.modalita === 'reale' && window.IshtarModuli.reali?.size >= 20, null, { timeout: 30000 });
  try {
    await p.goto(BASE + '/home'); await pronti(); await p.evaluate(() => IshtarModuli.imposta('demo')); await p.waitForTimeout(1300);
    // ── Demo: Negozio ──
    await vai('/settings/store');
    const campo = t => p.locator('label.field', { hasText: t }).locator('input,select').first();
    ok('fuso di partenza', await campo('Fuso orario').inputValue() === 'Europe/Rome');
    ok('campi mai non definiti', await campo('Ragione sociale').inputValue() === '');
    await campo('Ragione sociale').fill('Prova Ishtar S.r.l.'); await campo('Fuso orario').selectOption('Europe/London');
    await p.locator('form.set-card button[type=submit]').click(); await p.waitForTimeout(400);
    ok('negozio salvato', JSON.stringify(await stato('[s.settings.legalName, s.settings.timeZone]')) === '["Prova Ishtar S.r.l.","Europe/London"]');
    const iva = async () => [await riga('Valuta').locator('small').innerText(), await riga('IVA inclusa').locator('small').innerText()];
    const prima = await iva(); await riga('IVA inclusa').locator('button,input').first().click(); await p.waitForTimeout(250); const dopo = await iva();
    ok('valuta e IVA scritte', prima[0] !== dopo[0] && prima[1] !== dopo[1] && /Euro \(EUR\)|Sterlina/.test(prima[0]) && !/%/.test(prima + dopo), [prima, dopo]);
    await vai('/invoices', 1800); let fattura = null;
    if (await p.locator('.il-fat__riga').count()) { await p.locator('.il-fat__riga').first().click(); await p.waitForSelector('.il-fat-doc'); fattura = (await testo('.il-fat-doc__testa p')).startsWith('Prova Ishtar S.r.l.'); }
    ok('ragione sociale sulla fattura', fattura === true, [fattura, await p.evaluate(() => location.hash)]);
    // ── Demo: Team ──
    await vai('/settings/team');
    const quanti = () => stato('s.staff.length'), n = await quanti();
    ok('il titolare non si toglie', await p.locator('.member').count() - await p.locator('[data-il-togli]').count() === 1, await p.locator('[data-il-togli]').count());
    await p.locator('[data-il-togli]').first().click(); await dialogo('Annulla').click(); await p.waitForTimeout(350); ok('annulla non toglie', await quanti() === n);
    await p.locator('[data-il-togli]').first().click(); await dialogo('Togli dal team').click(); await p.waitForTimeout(1200);
    ok('persona tolta', await quanti() === n - 1 && /^removed .+ from the team$/.test(await stato('s.log[0].what')), await stato('s.log[0].what'));
    // ── Demo: Avvisi, Aspetto, Dati ──
    await vai('/settings/alerts');
    ok('avviso chat acceso', await stato('s.settings.alerts.chats ?? true') === true && await riga('Quando un messaggio di un cliente').count() === 1);
    await riga('Quando un messaggio di un cliente').locator('button,input').first().click(); await p.waitForTimeout(1200 /* la demo si salva dopo circa un secondo */); ok('avviso chat spento', await stato('s.settings.alerts.chats') === false);
    await vai('/settings/appearance');
    const moto = () => riga('Riduci movimento').locator('.pill').innerText(), a = await moto(); await p.emulateMedia({ reducedMotion: 'reduce' }); await p.waitForTimeout(250); const b = await moto(); await p.emulateMedia({ reducedMotion: 'no-preference' });
    ok('movimento dal vivo', a === 'Disattivato' && b === 'Attivato', [a, b]);
    await vai('/settings/data');
    ok('attività nella demo', await p.locator('.il-imp__attivita li').count() === 8 && /ha tolto/.test(await testo('.il-imp__attivita li')) && /ha aggiornato i dati del negozio/.test(await p.locator('.il-imp__attivita li').nth(1).innerText()), await testo('.il-imp__attivita li'));
    ok('ripristino solo nella demo', await p.getByText('Ripristina i dati demo').count() === 1);
    // ── Demo: Aiuto ──
    await vai('/help', 1800);
    const domande = () => p.locator('.faq__item').count(), tutte = await domande();
    ok('stato dei servizi', (await testo('.il-aiuto__stato')).startsWith('Server e database'), await testo('.il-aiuto__stato'));
    ok('otto riquadri', await p.locator('.il-aiuto__riquadro').count() === 8);
    await p.locator('.il-aiuto__riquadro', { has: p.getByText('Cassa', { exact: true }) }).click(); await p.waitForTimeout(300);
    ok('riquadro filtra e apre', await domande() === 2 && await p.locator('.il-aiuto__riquadro[aria-pressed=true]').count() === 1 && await p.locator('.faq__item [aria-expanded=true], .faq__item.is-open').count() >= 1, [await domande(), await p.locator('.faq__item [aria-expanded=true]').count()]);
    await p.getByRole('button', { name: 'Mostra tutte' }).click(); await p.waitForTimeout(200); ok('mostra tutte', await domande() === tutte && tutte === 17, tutte);
    await p.locator('.help-hero input').fill('reso cliente'); await p.waitForTimeout(250); ok('ricerca', await domande() >= 1 && await domande() < tutte, await domande());
    finte['GET /api/m/impostazioni'] = () => [{ message: 'giù' }, 503]; await vai('/help', 1500);
    ok('server fermo', /non risponde/.test(await testo('.il-aiuto__stato')), await testo('.il-aiuto__stato')); delete finte['GET /api/m/impostazioni'];
    // ── Dati reali: Negozio ──
    await p.evaluate(() => IshtarModuli.imposta('reale')); await p.waitForTimeout(1500); await vai('/settings/store'); await pronti(); await p.waitForTimeout(500);
    scritte.length = 0; await campo('Ragione sociale').fill('Prova Reale S.r.l.'); await campo('Fuso orario').selectOption('Asia/Dubai');
    await p.locator('form.set-card button[type=submit]').click(); await p.waitForTimeout(1500);
    const corpo = scritte.find(x => x[0] === 'POST /api/m/impostazioni/negozio')?.[1];
    ok('negozio verso il server', corpo?.ragione_sociale === 'Prova Reale S.r.l.' && corpo?.fuso === 'Asia/Dubai' && corpo?.valuta === 'EUR', corpo && Object.keys(corpo));
    // ── Dati reali: Team con risposte finte ──
    const squadra = { io: 'user_io', ruoli: [{ id: 'proprietario', etichetta: 'Owner' }, { id: 'ordini', etichetta: 'Orders' }],
      collaboratori: [{ id: 'user_io', email: 'io@prova.test', first_name: 'Prova', last_name: 'Titolare', ruolo: 'proprietario', created_at: '2026-01-01' }, { id: 'user_2', email: 'anna@prova.test', first_name: 'Anna', last_name: 'Prova', ruolo: 'ordini', created_at: '2026-02-01' }],
      inviti: [{ id: 'invite_9', email: 'luca@prova.test', ruolo: 'ordini' }] };
    finte['GET /api/m/team'] = () => [squadra]; await vai('/settings/team', 600); await pronti(); await p.waitForTimeout(700);
    const membro = t => p.locator('.member', { hasText: t }).first();
    ok('team reale: solo comandi veri', await p.locator('.member [role=switch], .member input[type=checkbox]').count() === 0 && await membro('luca@prova.test').locator('select').count() === 0 && await membro('anna@prova.test').locator('select').count() === 1,
      [await p.locator('.member').count(), await membro('luca@prova.test').locator('select').count()]);
    scritte.length = 0; await membro('luca@prova.test').locator('[data-il-togli]').click(); await dialogo('Ritira l’invito').click(); await p.waitForTimeout(1300);
    await membro('anna@prova.test').locator('[data-il-togli]').click(); await dialogo('Togli dal team').click(); await p.waitForTimeout(1300);
    ok('team reale: richieste', JSON.stringify(scritte.map(x => x[0])) === '["DELETE /api/m/team/inviti/invite_9","DELETE /api/m/team/user_2"]', scritte); delete finte['GET /api/m/team'];
    // ── Dati reali: avviso chat, spento e riacceso davvero ──
    const fonte = () => p.evaluate(() => fetch('/api/m/avvisi/preferenze', { headers: { 'X-Ishtar-Local': '1' } }).then(r => r.json()).then(d => d.fonti.map(f => `${f.id}:${f.attiva}`).join(' ')));
    await vai('/settings/alerts', 600); await pronti(); await p.waitForTimeout(500); const inizio = await fonte(); vere = true;
    const tocca = async () => { await riga('Quando un messaggio di un cliente').locator('button,input').first().click(); await p.waitForTimeout(1500); return fonte(); };
    const spenta = await tocca(), riaccesa = await tocca(); vere = false;
    ok('avviso chat nel database', /chat:true/.test(inizio) && spenta === inizio.replace('chat:true', 'chat:false') && riaccesa === inizio, [inizio, spenta, riaccesa]);
    ok('testata avvisi reale', /Nella campanella/.test(await testo('.set-card .chead')));
    await vai('/settings/data', 600); await pronti(); await p.waitForTimeout(400);
    ok('dati reali: niente ripristino', await p.getByText('Ripristina i dati demo').count() === 0 && /Dati del negozio/.test(await testo('.set-card h2')) && await p.locator('.il-imp__attivita li').count() > 0);
    // ── Campanella con una chat finta ──
    finte['GET /api/m/avvisi'] = () => [{ non_letti: 1, avvisi: [{ chiave: 'chat:conv_x:1', titolo: 'New message from Anna Prova', dettaglio: 'Orders', a: '/conversazioni/conv_x', quando: new Date().toISOString(), gravita: 'attesa', letto: false }] }];
    await vai('/home', 600); await pronti(); await p.waitForTimeout(700);
    await p.locator('button[aria-label*="otific"], button[aria-label*="vvis"]').first().click(); await p.waitForTimeout(500);
    const voce = p.getByText('Nuovo messaggio da Anna Prova').first();
    ok('campanella: titolo tradotto, testo del cliente no', await voce.count() === 1 && await p.getByText('Orders', { exact: true }).count() >= 1);
    if (await voce.count()) { await voce.click(); await p.waitForTimeout(900); ok('campanella: apre la conversazione', /^#\/chats\/open\/conv_x/.test(await p.evaluate(() => location.hash)), await p.evaluate(() => location.hash)); } delete finte['GET /api/m/avvisi'];
    // ── App ──
    await vai('/apps', 1800);
    // La pagina si apre in cima e il sottomenu, il percorso in alto e la vista vanno sempre insieme.
    const app = () => p.evaluate(() => [scrollY, location.hash, document.querySelector('.il-con-tabs [aria-pressed=true]')?.innerText.replace(/\s*\d+$/, ''), document.querySelector('nav.crumbs')?.innerText.trim().split('\n').pop()].join(' '));
    const viste = [await app()]; await p.evaluate(() => { location.hash = '#/apps/installed'; }); await p.waitForTimeout(700); viste.push(await app());
    await p.locator('.il-con-tabs [data-view=disponibili]').click(); await p.waitForTimeout(700); viste.push(await app());
    ok('App: vista, menu e scorrimento', JSON.stringify(viste) === '["0 #/apps/browse Esplora Esplora","0 #/apps/installed Collegate Installate","0 #/apps/browse Esplora Esplora"]', viste);
    await p.reload(); await p.waitForTimeout(1500); ok('App: ricaricata resta in cima', (await app()).startsWith('0 #/apps/browse'), await app());
    // Il ritorno dal login passa da /connettori (avvia_pannello.py), come fa davvero il server dopo l'accesso a un servizio.
    const ritorno = async q => { await p.goto('about:blank'); await p.goto(`http://127.0.0.1:4273/connettori?${q}`); await p.waitForSelector('.il-con-toast', { timeout: 6000 }); await p.waitForTimeout(700); return [await testo('.il-con-toast'), await p.locator('.il-con-toast').count(), await app()].join(' | '); };
    const ritorni = [await ritorno('collegato=telegram'), await ritorno('errore=negato')];
    ok('App: ritorno dal login', JSON.stringify(ritorni) === '["Collegamento completato | 1 | 0 #/apps/installed Collegate Installate","Accesso non completato | 1 | 0 #/apps/browse Esplora Esplora"]', ritorni);
    // Con la pagina originale nascosta si aprono lo stesso la guida del connettore, Nuovo, la ricerca e la campanella.
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      await p.setViewportSize({ width: w, height: h }); await vai('/apps/browse', 1500); const viste = [];
      const vede = async (nome, apre) => { await apre(); await p.waitForTimeout(600); const n = await p.evaluate(() => [...document.querySelectorAll('dialog[open], [role=dialog], [role=menu], .il-con-dialog')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 100 && r.height > 60 && getComputedStyle(e).visibility !== 'hidden'; }).length); viste.push(`${nome}:${n > 0}`); await p.keyboard.press('Escape'); await p.waitForTimeout(400); };
      await vede('collega', () => p.locator('.il-con-card button', { hasText: 'Collega' }).first().click());
      await vede('ricerca', () => p.keyboard.press('Control+k'));
      await vede('campanella', () => p.locator('header.top button[aria-label*="otific"], header.top button[aria-label*="vvis"]').first().click());
      if (w > 760) await vede('nuovo', () => p.locator('header.top').getByRole('button', { name: 'Nuovo' }).first().click());
      ok(`App: finestre a ${w}`, viste.every(x => x.endsWith('true')), viste);
    }
    await p.setViewportSize({ width: 1280, height: 900 }); await vai('/apps', 1500);
    ok('consigliata', /Telegram/.test(await testo('.il-con-consigliata')) && /non cancella i dati/.test(await testo('.il-con-heading')), await testo('.il-con-consigliata'));
    const veri = await p.evaluate(() => fetch('/api/connectors', { headers: { 'X-Ishtar-Local': '1' } }).then(r => r.json())); let collegato = true;
    finte['GET /api/connectors'] = () => [{ ...veri, connettori: veri.connettori.map(c => (c.id === 'telegram' && collegato ? { ...c, stato: 'collegato', ultimo_controllo: '2026-12-23T10:00:00Z' } : c)) }];
    await vai('/apps', 1500); ok('consigliata: passa alla successiva', !/Telegram/.test(await testo('.il-con-consigliata')), await testo('.il-con-consigliata h2'));
    await vai('/apps/installed', 1500);
    ok('collegate: ora del controllo', /Accesso controllato il 23 dic 2026/.test(await testo('.il-con-card')) && await p.locator('.il-con-consigliata').count() === 0, await testo('.il-con-card'));
    scritte.length = 0; await p.locator('[data-verifica=telegram]').click(); await p.waitForTimeout(900);
    const domandeFatte = []; let risposta = false; p.on('dialog', d => { domandeFatte.push(d.message()); return risposta ? d.accept() : d.dismiss(); });
    await p.locator('[data-scollega=telegram]').click(); await p.waitForTimeout(400); const senza = scritte.length;
    risposta = true; collegato = false; await p.locator('[data-scollega=telegram]').click(); await p.waitForTimeout(1100);
    ok('verifica e scollega', senza === 1 && JSON.stringify(scritte.map(x => x[0])) === '["POST /api/connectors/telegram/test","DELETE /api/connectors/telegram"]' && domandeFatte.length === 2 && /restano nel pannello/.test(domandeFatte[0]), [senza, scritte, domandeFatte]);
    ok('dopo: nessuna collegata', await p.locator('.il-con-card').count() === 0 && await p.locator('.il-con-empty').count() === 1);
  } catch (e) { no.push(`interrotta: ${e.message.slice(0, 500)}`); }
  finally { await ctx.unrouteAll({ behavior: 'ignoreErrors' }); await ctx.close(); }
  return { si: si.length, no, console: [...new Set(console_)] };
}
