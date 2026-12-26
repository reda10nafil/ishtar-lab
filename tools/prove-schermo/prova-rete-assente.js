// Piani, ticket 07 (25/12/2026, UX-03 e ANA-05): salvataggi con la rete assente, successo parziale, server che torna,
// server spento all'avvio, cambio di pagina con un salvataggio in attesa e ora dei dati nei riquadri. Coi dati veri, in sola
// lettura: ogni richiesta che non è GET viene fermata qui (risposta finta) o interrotta come se la rete mancasse, quindi al
// server non arriva nessuna scrittura. Le modifiche passano dallo stato del pannello (la funzione che usano le pagine), così
// due cambi finiscono nello stesso salvataggio. Le letture interrotte si vedono in console come errori di rete: attesi.
// Il database vero non ha clienti: l'elenco dei clienti arriva finto (tre clienti inventati, stessa forma di /admin/clienti),
// tutto il resto (impostazioni, ordini, registro…) è quello vero. Esito: solo sì/no e testi degli avvisi. Ogni avviso del
// pannello si registra appena compare (window.__avvisi), così un avviso uguale a quello di prima non si scambia per nuovo.
// Lancio: node tools/prove-schermo/esegui.mjs reale tools/prove-schermo/prova-rete-assente.js (circa 5 minuti)
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  const errori = [], fermate = [], interrotte = [], esito = {};
  let rete = true, scrivi = null, leggiNo = null;
  const finto = (id, nome, cognome) => ({ id, nome, cognome, email: `${nome.toLowerCase()}@prova.test`, telefono: null, citta: null, creato_il: '2026-11-02T10:00:00.000Z', newsletter: false, note: '', rivenditore: false, gruppi: [] });
  const CLIENTI = [finto('cus_p07_1', 'Anna', 'Prova'), finto('cus_p07_2', 'Bruno', 'Esempio'), finto('cus_p07_3', 'Carla', 'Finta')];
  page.on('pageerror', e => errori.push('pageerror: ' + String(e).slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error') errori.push(m.text().slice(0, 160)); });
  await page.context().route('**/api/**', async r => {
    const q = r.request(), u = new URL(q.url()), voce = `${q.method()} ${u.pathname}`;
    if (!rete || (q.method() === 'GET' && leggiNo?.(u))) { interrotte.push(voce); return r.abort('connectionrefused'); }
    if (q.method() === 'GET' && u.pathname === '/api/m/clienti') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ clienti: CLIENTI, conteggio: CLIENTI.length }) });
    if (q.method() === 'GET') return r.continue();
    fermate.push(voce);
    if (scrivi) return scrivi(r, u);
    return r.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ message: 'fermata dalla prova' }) });
  });
  await page.addInitScript(() => {
    window.__avvisi = [];
    const guarda = n => { if (n.nodeType !== 1) return; for (const e of [n, ...n.querySelectorAll('.toast')]) if (e.matches('.toast')) window.__avvisi.push(e.textContent.replace(/\s+/g, ' ').trim()); };
    new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(guarda))).observe(document, { childList: true, subtree: true });
  });
  const attesa = ms => page.waitForTimeout(ms);
  const quanti = () => page.evaluate(() => window.__avvisi.length);
  // Il primo avviso comparso dopo `da` (quanti ce n'erano prima della modifica) che corrisponde a `re`.
  const aspettaAvviso = async (re, da, ms = 12000) => {
    const h = await page.waitForFunction(([s, da]) => window.__avvisi.slice(da).find(t => new RegExp(s).test(t)), [re.source, da], { timeout: ms }).catch(() => null);
    return h ? h.jsonValue() : `NESSUN AVVISO per ${re}; dopo il ${da}° c'erano: ${(await page.evaluate(da => window.__avvisi.slice(da), da)).join(' | ').slice(0, 300)}`;
  };
  const kit = () => page.evaluate(async () => { const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js'); window.__p07 = { stato: k.wt, cambia: k.it }; return true; });
  const motore = () => page.evaluate(() => ({ chip: document.querySelector('.il-modalita')?.dataset.modo, nonAggiornati: [...IshtarModuli.nonAggiornati], ombre: [...IshtarModuli.ombre.keys()], reali: IshtarModuli.reali.size }));
  const cliente = i => page.evaluate(i => ({ id: __p07.stato.customers[i]?.id, note: __p07.stato.customers[i]?.note }), i);
  const notaServer = id => page.evaluate(id => IshtarModuli.server.get('customers')?.find(c => c.id === id)?.note, id);
  const torna = async (ms = 75000) => page.waitForFunction(() => IshtarModuli.reali.size >= 20 && !IshtarModuli.nonAggiornati.size && !IshtarModuli.ombre.size, null, { timeout: ms, polling: 500 }).then(() => true, () => false);
  const pariAlServer = chiavi => page.evaluate(ch => ch.every(k => JSON.stringify(__p07.stato[k]) === JSON.stringify(IshtarModuli.server.get(k))), chiavi);

  await page.goto('about:blank'); await page.goto(`${BASE}#/customers`);
  await page.waitForFunction(() => window.IshtarModuli?.reali?.size >= 20, null, { timeout: 30000 }); await kit(); await attesa(800);
  const c0 = await cliente(0), c1 = await cliente(1);
  const ids = () => page.evaluate(() => __p07.stato.customers.map(c => c.id));
  const elenco = await ids();
  const obiettivo = await page.evaluate(() => __p07.stato.settings.goal);
  esito.dati = { clienti: elenco.length };

  // A. Rete assente: tre salvataggi su tre elenchi (modifica, creazione + eliminazione, impostazioni). Nessuno sembra
  // salvato: l'avviso dice che il server non risponde e il pannello torna agli ultimi valori letti.
  rete = false;
  let n0 = await quanti();
  await page.evaluate(() => __p07.cambia(s => { s.customers[0].note = 'Prova rete assente (ticket 07)'; }));
  const a1 = await aspettaAvviso(/^Non salvato \(clienti\)/, n0);
  esito.reteCliente = { avviso: a1, tornato: (await cliente(0)).note === c0.note, motore: await motore() };
  // Creazione ed eliminazione nello stesso salvataggio: il cliente nuovo sparisce, quello eliminato torna al suo posto.
  n0 = await quanti();
  await page.evaluate(() => __p07.cambia(s => { const c = s.customers; const nuovo = { ...JSON.parse(JSON.stringify(c[0])), id: 'prova-07-nuovo', name: 'Nuovo Prova', email: 'nuovo@prova.test' }; c.splice(1, 1); c.unshift(nuovo); }));
  const a2 = await aspettaAvviso(/^Non salvato \(clienti\)/, n0);
  const dopo = await ids();
  esito.reteCreaElimina = { avviso: a2, provvisorioTolto: !dopo.includes('prova-07-nuovo'), eliminatoRimessoAlSuoPosto: JSON.stringify(dopo) === JSON.stringify(elenco) };
  n0 = await quanti();
  await page.evaluate(() => __p07.cambia(s => { s.settings.goal = (Number(s.settings.goal) || 0) + 1; }));
  const a3 = await aspettaAvviso(/^Non salvato \(impostazioni\)/, n0);
  esito.reteImpostazioni = { avviso: a3, tornato: (await page.evaluate(() => __p07.stato.settings.goal)) === obiettivo };
  esito.reteScrittureArrivate = fermate.length;   // interrotte prima del server: devono essere 0

  // B. Il server torna: le letture si ripetono da sole (5, 10, 20 s…) e il pannello è di nuovo uguale al database.
  rete = true;
  esito.serverTorna = { tornato: await torna(), pari: await pariAlServer(['customers', 'settings']), nota: (await cliente(0)).note === c0.note, elenco: JSON.stringify(await ids()) === JSON.stringify(elenco), motore: await motore() };

  // C. Successo parziale: due modifiche nello stesso salvataggio, la prima arriva (risposta finta), la seconda no.
  if (c1.id) {
    let n = 0;
    scrivi = (r, u) => (/^\/api\/m\/clienti\//.test(u.pathname) && n++ === 0
      ? r.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
      : r.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'fermata dalla prova' }) }));
    n0 = await quanti();
    await page.evaluate(() => __p07.cambia(s => { s.customers[0].note = 'A (prova 07)'; s.customers[1].note = 'B (prova 07)'; }));
    const c1a = await aspettaAvviso(/^Salvata 1 modifica su 2 \(clienti\)/, n0);
    esito.parzialeRiletto = { avviso: c1a, valoriDelDatabase: (await cliente(0)).note === c0.note && (await cliente(1)).note === c1.note };
    // Lo stesso con la rilettura che non riesce: resta la modifica arrivata, torna quella fallita, nessuna riparte da sola.
    n = 0; leggiNo = u => u.pathname.startsWith('/api/m/clienti');
    const prima = fermate.length;
    n0 = await quanti();
    await page.evaluate(() => __p07.cambia(s => { s.customers[0].note = 'A2 (prova 07)'; s.customers[1].note = 'B2 (prova 07)'; }));
    const c2a = await aspettaAvviso(/^Salvata 1 modifica su 2 \(clienti\)/, n0);
    await attesa(2500);
    esito.parzialeSenzaRilettura = {
      avviso: c2a, arrivataResta: (await cliente(0)).note === 'A2 (prova 07)', fallitaTorna: (await cliente(1)).note === c1.note,
      copiaDelServer: (await notaServer(c0.id)) === 'A2 (prova 07)' && (await notaServer(c1.id)) === c1.note, scrittureInviate: fermate.length - prima,
    };
    scrivi = null; leggiNo = null;
    esito.parzialeTorna = { tornato: await torna(), nota0: (await cliente(0)).note === c0.note, pari: await pariAlServer(['customers']) };
  }

  // D. Cambio di pagina con un salvataggio appena chiesto: la scrittura parte lo stesso. Chiusura con un salvataggio
  // in attesa: il browser chiede conferma; senza niente in attesa no.
  const primaNav = fermate.length;
  n0 = await quanti();
  await page.evaluate(() => { __p07.cambia(s => { s.customers[0].note = 'Navigazione (prova 07)'; }); location.hash = '#/orders/all'; });
  const d1 = await aspettaAvviso(/^Non salvato \(clienti\): fermata dalla prova/, n0);
  esito.navigazione = { scritturaPartita: fermate.slice(primaNav).some(v => /^POST \/api\/m\/clienti\//.test(v)), avviso: d1, tornato: (await cliente(0)).note === c0.note };
  await page.mouse.click(700, 120); await attesa(300);
  const dialogo = () => new Promise(f => { const h = d => { f(d.type()); d.dismiss().catch(() => {}); }; page.once('dialog', h); setTimeout(() => { page.off('dialog', h); f(null); }, 2500); });
  let visto = dialogo();
  n0 = await quanti();
  await page.evaluate(() => { __p07.cambia(s => { s.customers[0].note = 'Chiusura (prova 07)'; }); setTimeout(() => location.reload(), 30); });
  esito.chiusuraInAttesa = await visto;
  esito.chiusuraAvviso = await aspettaAvviso(/^Non salvato \(clienti\): fermata dalla prova/, n0); await attesa(1500);
  visto = dialogo();
  await page.evaluate(() => setTimeout(() => location.reload(), 30));
  esito.chiusuraSenzaAttesa = await visto;
  await page.waitForFunction(() => window.IshtarModuli?.reali?.size >= 20, null, { timeout: 30000 }); await kit();
  esito.dopoRicarica = { nota: (await cliente(0)).note === c0.note };

  // E. Ora dei dati nei riquadri: «Aggiornato alle…», poi una lettura fallita («Non aggiornato», l'ora resta), poi di nuovo.
  await page.goto('about:blank'); await page.goto(`${BASE}#/home`);
  await page.waitForFunction(() => window.IshtarModuli?.reali?.size >= 20, null, { timeout: 30000 }); await kit();
  await page.waitForFunction(() => /^Aggiornato alle/.test(document.querySelector('.hero > .il-agg')?.textContent ?? ''), null, { timeout: 30000 }).catch(() => {}); await attesa(800);
  const righe = () => page.evaluate(() => ({ eroe: document.querySelector('.hero > .il-agg')?.textContent, tutte: [...document.querySelectorAll('.view .il-agg')].map(e => e.textContent), coda: document.querySelector('.queue .chead p')?.textContent }));
  const e1 = await righe();
  await attesa(3500);   // gli ordini letti restano in memoria per 3 s (moduli/ordini.mjs, ricorda): la lettura deve partire davvero
  rete = false;
  await page.evaluate(() => IshtarModuli.carica(IshtarModuli.adattatori.filter(a => a.chiave === 'orders')));
  await attesa(1200);
  const e2 = await righe();
  rete = true;
  const ok = await torna();
  await attesa(800);
  const e3 = await righe();
  const ora = s => /(\d{1,2}[:.]\d{2})/.exec(s ?? '')?.[1];
  esito.riquadri = {
    prima: e1, guasto: e2, dopo: e3, tornato: ok,
    oraFerma: ora(e1.eroe) === ora(e2.eroe), avvisoNelloStato: /^Non aggiornato/.test(e2.eroe ?? '') && /Non aggiornato/.test(e2.coda ?? ''),
  };
  // F. Server spento all'apertura: nessun elenco letto. I riquadri lo dicono, un avviso elenca gli elenchi non letti, una
  // modifica avvisa che resta solo nel browser e non parte; quando il server torna, il pannello mostra i dati del database.
  rete = false;
  const giaInterrotte = interrotte.length;
  await page.goto('about:blank'); await page.goto(`${BASE}#/home`);
  const spento = await page.waitForFunction(() => window.IshtarModuli?.ombre?.size >= 20, null, { timeout: 30000 }).then(() => true, () => false);
  await kit(); await attesa(600);
  const f1 = await righe(), nF = await quanti();
  await page.evaluate(() => __p07.cambia(s => { s.settings.goal = (Number(s.settings.goal) || 0) + 7; }));
  const fAvviso = await aspettaAvviso(/^Non salvato \(impostazioni\): il database non è ancora stato letto/, nF);
  await attesa(2500);
  esito.serverSpento = {
    letture: spento, riquadri: f1, avvisoApertura: (await page.evaluate(() => window.__avvisi.find(a => /^Non letti dal database/.test(a)) ?? null)),
    avvisoModifica: fAvviso, motore: await motore(), scrittureTentate: interrotte.slice(giaInterrotte).filter(v => !v.startsWith('GET ')).length,
  };
  rete = true;
  esito.serverSpento.tornato = await torna();
  await attesa(800);
  esito.serverSpento.dopo = { obiettivo: (await page.evaluate(() => __p07.stato.settings.goal)) === obiettivo, pari: await pariAlServer(['settings', 'customers']), riquadri: await righe() };

  // Le schede di Analisi, a lettura finita.
  for (const via of ['analytics/sales', 'analytics/traffic']) {
    await page.goto('about:blank'); await page.goto(`${BASE}#/${via}`);
    await page.waitForFunction(() => { const r = [...document.querySelectorAll('.view .il-agg')]; return r.length && r.every(e => !/^Lettura dal database/.test(e.textContent)); }, null, { timeout: 30000 }).catch(() => {});
    esito[via] = await page.evaluate(() => [...document.querySelectorAll('.view .il-agg')].map(e => e.textContent));
  }
  return { esito, fermate: [...new Set(fermate)], interrotte: interrotte.length, errori: errori.filter(e => !/ERR_CONNECTION_REFUSED|status of (403|503)/.test(e)) };
}
