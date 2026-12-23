// Piani, ticket 01 (23/12/2026): scheda ordine, dettaglio del reso e cassa in «Dati reali» con ordini veri, presi dalla copia
// temporanea del database. Le risposte arrivano dal file scritto da `ISHTAR_TIENI_DATI=<file> node backend/infra/prova-resi.mjs
// quadratura`: nel database del negozio non si scrive nulla e ogni richiesta che non è GET si ferma qui.
// Uso: DATI=<file> FOTO=<cartella> node tools/prove-schermo/esegui.mjs reale tools/prove-schermo/prova-quadratura.js
async (page) => {
  const fs = process.getBuiltinModule('node:fs'), { risposte, nomi, gruppi = {} } = JSON.parse(fs.readFileSync(process.env.DATI, 'utf8'));
  const FOTO = process.env.FOTO, errori = [], esiti = [], inviate = [];
  const uguale = (nome, ho, voglio) => esiti.push(JSON.stringify(ho) === JSON.stringify(voglio) ? `OK ${nome}` : `NO ${nome}: ${JSON.stringify(ho)} invece di ${JSON.stringify(voglio)}`);
  page.on('pageerror', e => errori.push('pageerror: ' + e.message));
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) errori.push(`${m.type()}: ${m.text()}`.slice(0, 200)); });
  const attivi = risposte['/api/catalogo'].products.filter(p => ['SKU-001', 'SKU-002'].includes(p.sku));
  const aliquota = { 'SKU-001': 22, 'SKU-002': 10 };
  const altre = {
    '/api/m/cassa': { mancanti: [], prodotti: attivi.map(p => ({ id: p.id, titolo: p.name, aliquota: aliquota[p.sku], taglie: [{ id: 'v', titolo: 'Unica', offerte: [{ id: `offer_${p.sku}`, prezzo: p.price, disponibili: 30 }] }] })) },
    '/api/m/sconti/codici': { codici: [{ id: 'promo_1', codice: 'PROVA15', tipo: 'percentuale', valore: 15, stato: 'attivo', attivo: true, usi: 0, minimo: null, descrizione: 'Prova' }], count: 1, totale: 1 },
  };
  await page.context().route('**/api/**', r => {
    const q = r.request(), u = new URL(q.url()), via = u.pathname + u.search;
    if (q.method() !== 'GET') { inviate.push({ via, corpo: q.postDataJSON?.() ?? null }); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ vendita: { id: 'order_finto', numero: 1 } }) }); }
    const corpo = risposte[via] ?? risposte[decodeURIComponent(via)] ?? altre[u.pathname];
    return corpo ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corpo) }) : r.continue();
  });
  const apri = async (via, sel) => { await page.goto('about:blank'); await page.goto(`http://127.0.0.1:4273/ishtar-lab/#/${via}`); await page.waitForSelector(sel, { timeout: 20000 }); await page.waitForTimeout(1500); };
  const totali = sel => page.evaluate(s => { const t = [...document.querySelector(s).querySelectorAll('.totals > *')].map(e => e.textContent.replace(/\s+/g, ' ').trim()); return Object.fromEntries(t.flatMap((x, i) => (i % 2 ? [] : [[x, t[i + 1]]]))); }, sel);
  const cent = s => Math.round(Number(String(s).replace(/[^\d.,-]/g, '').replace(/\.(?=\d{3})/g, '').replace(',', '.')) * 100);
  const scatta = async (nome, sel) => { if (FOTO) await page.locator(sel).first().screenshot({ path: `${FOTO}/${nome}.png` }); };

  for (const [n, atteso] of [['o1', 8409], ['c2', 5722], ['o4', null], ['o2', 2342], ['o5', 5504], ['o6', 2439]]) {
    await apri(`orders/all/${gruppi[nomi[n]] ?? nomi[n]}`, '.drawer .totals');
    const t = await totali('.drawer'), righe = await page.evaluate(() => [...document.querySelectorAll('.drawer .lines .amt')].map(e => e.textContent));
    const v = k => cent(Object.entries(t).find(([x]) => x.startsWith(k))?.[1] ?? '0');
    uguale(`${n}: le righe lette fanno il subtotale`, righe.reduce((s, x) => s + cent(x), 0), v('Subtotale'));
    uguale(`${n}: subtotale − sconto + spedizione = totale`, v('Subtotale') - Math.abs(v('Sconto')) + (v('Spedizione') || 0), v('Totale'));
    if (atteso) uguale(`${n}: totale pagato dal cliente`, v('Totale'), atteso);
    esiti.push(`-- ${n} ${JSON.stringify(t)}`);
    await scatta(`ordine-${n}`, '.drawer .totals');
  }
  // Cassa: due pezzi da 7,35 con il 15%, il caso a metà centesimo.
  await apri('channels/till', '.till');
  const nome = attivi.find(p => p.sku === 'SKU-002').name;
  const bottone = page.locator('.till button', { hasText: nome }).first();
  await bottone.click(); await bottone.click();
  await page.locator('.till__code input').fill('PROVA15');
  await page.locator('.till__code button[type=submit]').click();
  await page.waitForTimeout(500);
  const t = await totali('.till');
  esiti.push(`-- cassa ${JSON.stringify(t)}`);
  uguale('cassa: da pagare', Object.values(t).map(cent).at(-1), 1250);
  uguale('cassa: IVA al 10%', cent(t['IVA inclusa']), 114);
  await scatta('cassa', '.till .totals');
  await page.locator('.till__pay').click();
  await page.waitForSelector('.payform');
  await page.locator('.payform button[type=submit], .payform .btn--primary').last().click();
  await page.waitForTimeout(1800);
  const vendita = inviate.find(x => x.via === '/api/m/cassa/vendite')?.corpo;
  uguale('cassa: totale inviato al server', [vendita?.totale_atteso, vendita?.codice, vendita?.righe], [12.5, 'PROVA15', [{ offerta_id: 'offer_SKU-002', quantita: 2 }]]);
  // Due lingue e cinque larghezze: niente esce dal riquadro dei totali e non compaiono valori rotti.
  for (const lingua of ['it', 'en']) {
    await page.evaluate(l => localStorage.setItem('ishtar:lingua', l), lingua);
    for (const [w, h] of [[1920, 1080], [1440, 900], [1280, 800], [768, 1024], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h });
      for (const [via, sel] of [[`orders/all/${gruppi[nomi.o5] ?? nomi.o5}`, '.drawer'], ['channels/till', '.till']]) {
        await apri(via, sel);
        const male = await page.evaluate(s => {
          const e = document.querySelector(s), out = [];
          if (document.documentElement.scrollWidth > innerWidth + 1) out.push('scorre di lato');
          for (const x of e.querySelectorAll('.totals > *, .lines .amt')) if (x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline') out.push('tagliato: ' + x.textContent);
          if (/\b(NaN|undefined|null|Infinity)\b/.test(e.innerText)) out.push('valore rotto');
          return out;
        }, sel);
        uguale(`${lingua} ${w} ${sel}`, male, []);
        if (FOTO && [1440, 390].includes(w)) await page.screenshot({ path: `${FOTO}/${sel.slice(1)}-${lingua}-${w}.png` });
      }
    }
  }
  return { esiti, inviate: inviate.map(x => x.via), errori };
}
