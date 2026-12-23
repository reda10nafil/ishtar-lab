// Ticket 12, passaggio B (22/12/2026): Invoices in «Dati reali» senza toccare il database. Le GET a /api/m/fatture e
// /api/m/ingrosso/rivenditori ricevono fatture e rivenditori finti; le scritture verso /api/m/fatture le registra e le
// applica un server finto (come quello vero: numero all'invio, rilettura con lo stato nuovo); ogni altra richiesta non GET
// verso /api/m/ viene fermata e registrata. Prova:
// 1. elenco, sottotitolo coi termini, indicatori e conti dai dati del server;
// 2. «Segna pagata» dalla riga → POST …/fatture/<id>/stato con stato e giorno, riga pagata dopo la rilettura;
// 3. un 403 simulato → avviso e riga com'è sul server (l'unica voce attesa in console è la risposta 403 di rete);
// 3b. bozza → «Segna inviata» dalla scheda: POST …/stato, numero dal server, fuoco sulla riga, scheda riaperta col numero;
// 4. indirizzo della scheda aperto a freddo con le fatture lente (2 s): la scheda si apre quando arrivano, senza tornare
//    a #/invoices;
// 5. scheda aperta e passaggio alla demo: la fattura del database sparisce, la scheda si chiude su #/invoices;
// 6. chiave sconosciuta → #/invoices.
// Per browser_run_code_unsafe (parametro `filename`). Lascia il profilo su «Dati reali».
async (page) => {
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  const USCITA = 'outputs/riferimento-t12/nostro/reali';
  const errori = [], scritture = [], esito = {};
  page.on('pageerror', e => errori.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(`${m.type()}: ${m.text()}`); });
  const vista = page.viewportSize();
  const oggi = new Date();
  const giorno = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const fa = n => giorno(new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() - n));
  const piu = (g, n) => { const [a, m, d] = g.split('-').map(Number); return giorno(new Date(a, m - 1, d + n)); };
  const rivenditori = [
    { id: 'riv_prova_1', nome: 'Bottega di prova', citta: 'Bologna', referente: 'Referente uno', pagamento: 'Net 30', created_at: fa(200) },
    { id: 'riv_prova_2', nome: 'Emporio di prova', citta: 'Torino', referente: 'Referente due', pagamento: 'Net 14', created_at: fa(150) },
    { id: 'riv_prova_3', nome: 'Negozio di prova', citta: 'Lecce', referente: null, pagamento: 'Net 30', created_at: fa(90) },
  ];
  const riv = id => rivenditori.find(r => r.id === id);
  const fattura = ({ id, numero = null, stato, rivenditore, giorni, emessa = null, pagata = null, righe }) => {
    const r = riv(rivenditore);
    const totale = righe.reduce((s, [, q, p]) => s + q * p, 0);
    return {
      id, numero, stato, rivenditore_id: r.id,
      destinatario: { nome: r.nome, referente: r.referente, email: null, partita_iva: null, indirizzo: null, citta: r.citta },
      giorni_pagamento: giorni, data_emissione: emessa, scadenza: emessa ? piu(emessa, giorni) : null, pagata_il: pagata, annullata_il: null,
      righe: righe.map(([descrizione, quantita, prezzo]) => ({ descrizione, quantita, prezzo, importo: quantita * prezzo })),
      totale, nota: null, creata_il: new Date().toISOString(),
    };
  };
  const anno = oggi.getFullYear();
  let finte = [
    fattura({ id: 'fat_prova_1', stato: 'bozza', rivenditore: 'riv_prova_3', giorni: 30, righe: [['Articolo di prova A', 3, 20]] }),
    fattura({ id: 'fat_prova_2', numero: `${anno}/0003`, stato: 'inviata', rivenditore: 'riv_prova_1', giorni: 30, emessa: fa(5), righe: [['Articolo di prova B', 4, 25.5], ['Articolo di prova C', 2, 40]] }),
    fattura({ id: 'fat_prova_3', numero: `${anno}/0002`, stato: 'inviata', rivenditore: 'riv_prova_2', giorni: 14, emessa: fa(20), righe: [['Articolo di prova D', 6, 15]] }),
    fattura({ id: 'fat_prova_4', numero: `${anno}/0001`, stato: 'pagata', rivenditore: 'riv_prova_1', giorni: 30, emessa: fa(40), pagata: fa(12), righe: [['Articolo di prova E', 10, 12]] }),
  ];
  let rifiuta = false, ritardo = 0;
  const json = (body, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });
  const rotta = async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() !== 'GET') {
      scritture.push({ metodo: req.method(), percorso: url.pathname, corpo: req.postData() });
      if (!url.pathname.startsWith('/api/m/fatture')) return route.fulfill(json({ message: 'fermata dalla prova' }, 503));
      if (rifiuta) return route.fulfill(json({ message: 'Permesso negato (prova)' }, 403));
      const corpo = JSON.parse(req.postData() || '{}');
      const stato = url.pathname.match(/^\/api\/m\/fatture\/([^/]+)\/stato$/);
      if (stato) {
        const id = decodeURIComponent(stato[1]);
        const g = corpo.data ?? giorno(oggi);
        finte = finte.map(f => {
          if (f.id !== id) return f;
          if (corpo.stato === 'inviata' && f.stato === 'bozza') return { ...f, stato: 'inviata', numero: `${anno}/${String(finte.filter(x => x.numero).length + 1).padStart(4, '0')}`, data_emissione: g, scadenza: piu(g, f.giorni_pagamento) };
          if (corpo.stato === 'pagata') return { ...f, stato: 'pagata', pagata_il: g };
          if (corpo.stato === 'annullata') return { ...f, stato: 'annullata', annullata_il: g };
          return { ...f, stato: 'inviata', pagata_il: null };
        });
        return route.fulfill(json({ fattura: finte.find(f => f.id === id) }));
      }
      return route.fulfill(json({ message: 'non prevista dalla prova' }, 503));
    }
    if (url.pathname === '/api/m/fatture') {
      if (ritardo) await new Promise(r => setTimeout(r, ritardo));
      return route.fulfill(json({ fatture: finte }));
    }
    if (url.pathname === '/api/m/ingrosso/rivenditori') return route.fulfill(json({ rivenditori, conteggio: rivenditori.length }));
    return route.continue();
  };
  const riga = id => page.locator(`.il-fat__riga[data-id="${id}"]`);
  const statoRiga = id => page.evaluate(i => document.querySelector(`.il-fat__riga[data-id="${i}"]`)?.className.match(/il-fat__riga--(\w+)/)?.[1], id);
  const avviso = () => page.evaluate(() => [...document.querySelectorAll('.toast, [role="status"], .il-avviso')].map(e => e.textContent.trim()).filter(Boolean).slice(-2));
  const scheda = () => page.evaluate(() => ({ hash: location.hash, titolo: document.querySelector('.drawer .drawer__head h2, .drawer .drawer__head')?.textContent.replace(/\s+/g, ' ').trim() ?? null }));
  await page.route('**/api/m/**', rotta);
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE, { waitUntil: 'load' });
    await page.evaluate(() => { localStorage.setItem('ishtar:modalita-dati', 'reale'); sessionStorage.removeItem('ishtar:fatture-filtro'); });
    await page.goto('about:blank');
    await page.goto(BASE + '#/invoices', { waitUntil: 'load' });
    await page.waitForTimeout(3500);
    // 1. Elenco dai dati del server.
    esito.inizio = await page.evaluate(() => ({
      modo: window.IshtarModuli?.modalita,
      righe: document.querySelectorAll('.il-fat__riga').length,
      sottotitolo: document.querySelector('.view header p, .page-head p')?.textContent,
      indicatori: [...document.querySelectorAll('.il-fat .il-fin__indicatori > *')].map(e => e.innerText.replace(/\s+/g, ' ')),
      conti: [...document.querySelectorAll('.il-fat__conti li')].map(e => e.innerText.replace(/\s+/g, ' ')),
    }));
    await page.screenshot({ path: `${USCITA}/invoices-1440.png` });
    // 2. «Segna pagata» dalla riga scaduta: finestra, conferma, stato e giorno al server.
    await riga('fat_prova_3').locator('[data-pagata]').click();
    await page.waitForTimeout(400);
    await page.click('.il-fat-dialog button[type="submit"]');
    await page.waitForTimeout(3000);
    esito.pagata = { scrittura: scritture.at(-1), riga: await statoRiga('fat_prova_3'), avviso: await avviso() };
    // 3. Un rifiuto del server (403): avviso, e la riga resta com'è sul server.
    rifiuta = true;
    await riga('fat_prova_2').locator('[data-pagata]').click();
    await page.waitForTimeout(400);
    await page.click('.il-fat-dialog button[type="submit"]');
    await page.waitForTimeout(3000);
    esito.rifiuto = { riga: await statoRiga('fat_prova_2'), sulServer: finte.find(f => f.id === 'fat_prova_2').stato, avviso: await avviso() };
    await page.screenshot({ path: `${USCITA}/invoices-403-1440.png` });
    rifiuta = false;
    // 3b. Bozza → «Segna inviata» dalla scheda: la chiave passa dall'id al numero dato dal server.
    await riga('fat_prova_1').locator('.il-fat__c-riv').click();
    await page.waitForTimeout(800);
    esito.invio = { scheda: await scheda() };
    await page.click('.drawer [data-il-fattura="invia"]');
    await page.waitForTimeout(900);
    await page.click('.il-fat-dialog [data-conferma]');
    await page.waitForTimeout(3000);
    Object.assign(esito.invio, {
      scrittura: scritture.at(-1), dopo: await scheda(), riga: await statoRiga('fat_prova_1'),
      numero: await page.evaluate(() => document.querySelector('.il-fat__riga[data-id="fat_prova_1"] .il-fat__c-num')?.textContent.trim()),
      fuoco: await page.evaluate(() => document.activeElement?.dataset?.id ?? document.activeElement?.className),
    });
    await riga('fat_prova_1').locator('.il-fat__c-riv').click();
    await page.waitForTimeout(800);
    esito.invio.riaperta = await scheda();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    // 4. Indirizzo della scheda a freddo, con le fatture che arrivano dopo 2 s.
    ritardo = 2000;
    await page.goto('about:blank');
    await page.goto(BASE + `#/invoices/${anno}-0003`, { waitUntil: 'load' });
    await page.waitForTimeout(1000);
    esito.freddo = { durante: await scheda() };
    await page.waitForTimeout(4500);
    esito.freddo.dopo = await scheda();
    await page.screenshot({ path: `${USCITA}/invoices-scheda-1440.png` });
    ritardo = 0;
    // 5. Scheda aperta e passaggio alla demo: la fattura del database non c'è più, si torna all'elenco.
    await page.evaluate(() => window.IshtarModuli.imposta('demo'));
    await page.waitForTimeout(1500);
    esito.demo = { ...(await scheda()), modo: await page.evaluate(() => window.IshtarModuli?.modalita) };
    await page.evaluate(() => window.IshtarModuli.imposta('reale'));
    await page.waitForTimeout(3500);
    // 6. Chiave sconosciuta.
    await page.evaluate(() => { location.hash = '#/invoices/2099-9999'; });
    await page.waitForTimeout(1500);
    esito.sconosciuta = await scheda();
    esito.fine = { modo: await page.evaluate(() => window.IshtarModuli?.modalita), salvato: await page.evaluate(() => localStorage.getItem('ishtar:modalita-dati')) };
  } finally {
    await page.unroute('**/api/m/**');
    if (vista) await page.setViewportSize(vista);
  }
  return { esito, scritture, errori };
}
