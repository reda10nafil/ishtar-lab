async (page) => {
  // Suoni dei clic (ticket 14, 21/12/2026 notte): interruttore «Sounds» in Settings › Appearance, acceso di default;
  // la goccia suona al clic su schede e link, non nei campi di testo, una volta sola per clic ravvicinati, mai con
  // l'interruttore spento. Conta i suoni da window.IshtarSuoni.suonati e gli oscillatori creati davvero. Screenshot in
  // outputs/riferimento-fase1/suoni/. Alla fine: preferenza tolta (torna il valore predefinito), «Dati reali».
  const DIR = 'C:/Users/reda_/Desktop/redx/outputs/riferimento-fase1/suoni/';
  const out = {};
  const errori = []; page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(m.text().slice(0, 120)); });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    window.__oscillatori = 0;
    const C = window.AudioContext; if (!C) return;
    const crea = C.prototype.createOscillator;
    C.prototype.createOscillator = function () { window.__oscillatori++; return crea.call(this); };
  });
  const pronto = async () => { await page.waitForLoadState('networkidle'); await page.waitForFunction(() => !!window.IshtarSuoni && !!window.IshtarModuli, null, { timeout: 15000 }); await page.waitForTimeout(1500); };
  const conta = () => page.evaluate(() => ({ suonati: window.IshtarSuoni.suonati, oscillatori: window.__oscillatori }));
  await page.goto('about:blank');
  await page.goto('http://127.0.0.1:4273/ishtar-lab/#/orders');
  await page.evaluate(() => localStorage.removeItem('ishtar:suoni'));
  await page.reload(); await pronto();
  out.inizio = await conta();
  await page.locator('.view a[href="#/orders/packing"]').first().click(); await page.waitForTimeout(400);
  out.dopoScheda = await conta();
  const campo = page.locator('.view input[type="search"], .view input[type="text"]').first();
  if (await campo.count()) { await campo.click(); await page.keyboard.type('ab'); await page.waitForTimeout(300); }
  out.dopoCampo = await conta();
  const tab = page.locator('.view a[href="#/orders/all"]').first();
  await tab.click(); await page.mouse.click(5, 5); await page.waitForTimeout(10);
  // La coppia di clic ravvicinati si conta da sola (26/12, ticket 07): con il PC carico fra il clic sulla scheda e la
  // coppia passano a volte più di 70 ms, e allora la coppia suona una volta, come deve; due suoni sarebbero l'errore.
  const b = await tab.boundingBox(); out.primaCoppia = await conta();
  await page.mouse.click(b.x + 5, b.y + 5, { clickCount: 1 }); await page.mouse.click(b.x + 6, b.y + 5);
  await page.waitForTimeout(300);
  out.dopoRaffica = await conta();
  // Settings › Appearance
  await page.goto('about:blank'); await page.goto('http://127.0.0.1:4273/ishtar-lab/#/settings'); await pronto();
  if (!(await page.locator('.view .themes').count())) { await page.locator('.view a[href="#/settings/appearance"]').first().click(); await page.waitForTimeout(800); }
  const sw = page.locator('[data-il-suoni-interruttore]');
  out.riga = await sw.count();
  out.predefinito = await sw.getAttribute('aria-checked');
  await sw.scrollIntoViewIfNeeded();
  const scheda = page.locator('.view .themes').locator('xpath=ancestor::section[1]');
  await scheda.screenshot({ path: `${DIR}appearance-suoni-acceso.png` });
  const primaSpegni = await conta();
  await sw.click(); await page.waitForTimeout(300);
  out.spento = { aria: await sw.getAttribute('aria-checked'), salvato: await page.evaluate(() => localStorage.getItem('ishtar:suoni')), suonoSpegnendo: (await conta()).suonati - primaSpegni.suonati };
  await scheda.screenshot({ path: `${DIR}appearance-suoni-spento.png` });
  // Con i suoni spenti: clic su pagine e schede, nessun suono
  const primaSpenti = await conta();
  await page.goto('about:blank'); await page.goto('http://127.0.0.1:4273/ishtar-lab/#/orders'); await pronto();
  await page.locator('.view a[href="#/orders/packing"]').first().click(); await page.waitForTimeout(300);
  await page.locator('.view a[href="#/orders/drafts"]').first().click(); await page.waitForTimeout(300);
  out.conSpenti = { suonati: (await conta()).suonati, attivi: await page.evaluate(() => window.IshtarSuoni.attivi()) };
  // Riaccensione: suona una volta per conferma
  await page.goto('about:blank'); await page.goto('http://127.0.0.1:4273/ishtar-lab/#/settings'); await pronto();
  if (!(await page.locator('.view .themes').count())) { await page.locator('.view a[href="#/settings/appearance"]').first().click(); await page.waitForTimeout(800); }
  const prima = await conta();
  await page.locator('[data-il-suoni-interruttore]').click(); await page.waitForTimeout(300);
  out.riacceso = { aria: await page.locator('[data-il-suoni-interruttore]').getAttribute('aria-checked'), suoni: (await conta()).suonati - prima.suonati, oscillatori: (await conta()).oscillatori - prima.oscillatori };
  await page.evaluate(() => localStorage.removeItem('ishtar:suoni'));
  out.modalita = await page.evaluate(() => window.IshtarModuli.modalita);
  out.errori = errori;
  void primaSpenti;
  return out;
}
