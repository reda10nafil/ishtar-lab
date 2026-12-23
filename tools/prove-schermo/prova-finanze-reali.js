// Ticket 12, passaggio A (22/12/2026): Finances › Expenses in «Dati reali» senza toccare il database. Le GET a
// /api/m/spese ricevono spese finte; le scritture verso /api/m/spese le registra e le applica un server finto (come quello
// vero: la rilettura successiva le mostra); ogni altra richiesta non GET verso /api/m/ viene fermata e registrata.
// Prova: pillola della ricevuta → POST …/spese/<id> con il solo campo cambiato; un 403 simulato → avviso e pillola che
// torna com'è sul server; «Registra spesa» dalla testata → POST /api/m/spese; Duplica (chiuso con Esc, nulla si salva);
// stato vuoto con nessuna spesa. Per browser_run_code_unsafe (parametro `filename`). Lascia il profilo su «Dati reali».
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
  let finte = [
    { id: 'spe_prova_1', data: fa(1), fornitore: 'Tessuti di prova', categoria: 'merce', importo: 240.5, iva: 43.37, ricevuta: false, nota: null, creata_il: new Date().toISOString() },
    { id: 'spe_prova_2', data: fa(3), fornitore: 'Affitto di prova', categoria: 'affitto', importo: 900, iva: null, ricevuta: true, nota: 'dicembre', creata_il: new Date().toISOString() },
    { id: 'spe_prova_3', data: fa(5), fornitore: 'Corriere di prova', categoria: 'spedizioni', importo: 18.3, iva: null, ricevuta: true, nota: null, creata_il: new Date().toISOString() },
  ];
  let rifiuta = false;
  const rotta = async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() !== 'GET') {
      scritture.push({ metodo: req.method(), percorso: url.pathname, corpo: req.postData() });
      if (!url.pathname.startsWith('/api/m/spese')) return route.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"fermata dalla prova"}' });
      if (rifiuta) return route.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"Permesso negato (prova)"}' });
      const corpo = JSON.parse(req.postData() || '{}');
      const una = url.pathname.match(/^\/api\/m\/spese\/([^/]+)$/);
      if (una && req.method() === 'POST') finte = finte.map(s => (s.id === decodeURIComponent(una[1]) ? { ...s, ...corpo } : s));
      else if (una && req.method() === 'DELETE') finte = finte.filter(s => s.id !== decodeURIComponent(una[1]));
      else if (url.pathname === '/api/m/spese' && req.method() === 'POST') finte = [{ id: `spe_prova_${finte.length + 10}`, creata_il: new Date().toISOString(), ...corpo }, ...finte];
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    }
    if (url.pathname === '/api/m/spese') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ spese: finte }) });
    return route.continue();
  };
  const pillola = n => page.evaluate(i => document.querySelector(`.il-fin__registro tbody tr:nth-child(${i}) [data-spunta]`)?.getAttribute('aria-pressed'), n);
  const avviso = () => page.evaluate(() => [...document.querySelectorAll('.toast, [role="status"], .il-avviso')].map(e => e.textContent.trim()).filter(Boolean).slice(-2));
  await page.route('**/api/m/**', rotta);
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(BASE, { waitUntil: 'load' });
    await page.evaluate(() => { localStorage.setItem('ishtar:modalita-dati', 'reale'); sessionStorage.removeItem('ishtar:finanza-filtro'); });
    await page.goto('about:blank');
    await page.goto(BASE + '#/finances/expenses', { waitUntil: 'load' });
    await page.waitForTimeout(3500);
    esito.inizio = await page.evaluate(() => ({ modo: window.IshtarModuli?.modalita, righe: document.querySelectorAll('.il-fin__registro tbody tr').length, titolo: document.querySelector('.il-fin__spese h2')?.textContent }));
    await page.screenshot({ path: `${USCITA}/finances-expenses-1440.png` });
    // 1. Pillola: solo la ricevuta va al server.
    const prima = await pillola(1);
    await page.click('.il-fin__registro tbody tr:nth-child(1) [data-spunta]');
    await page.waitForTimeout(2500);
    esito.pillola = { prima, dopo: await pillola(1), scrittura: scritture.at(-1), avviso: await avviso() };
    // 2. Un rifiuto del server (403): avviso, e la pillola torna com'è sul server.
    rifiuta = true;
    await page.click('.il-fin__registro tbody tr:nth-child(1) [data-spunta]');
    await page.waitForTimeout(3000);
    esito.rifiuto = { pillola: await pillola(1), sulServer: finte.find(s => s.id === 'spe_prova_1').ricevuta, avviso: await avviso() };
    await page.screenshot({ path: `${USCITA}/finances-expenses-403-1440.png` });
    rifiuta = false;
    // 3. Registra spesa dalla testata.
    await page.click('[data-il-azione="nuova-spesa"]');
    await page.waitForTimeout(400);
    await page.fill('.il-fin-dialog input[name="supplier"]', 'Cartoleria di prova');
    await page.selectOption('.il-fin-dialog select[name="category"]', 'imballaggi');
    await page.fill('.il-fin-dialog input[name="amount"]', '12.40');
    await page.click('.il-fin-dialog button[type="submit"]');
    await page.waitForTimeout(3000);
    esito.nuova = { scrittura: scritture.at(-1), righe: await page.evaluate(() => document.querySelectorAll('.il-fin__registro tbody tr').length), fuoco: await page.evaluate(() => document.activeElement?.dataset?.ilAzione ?? document.activeElement?.className) };
    // 4. Duplica: finestra precompilata, chiusa con Esc.
    const prime = scritture.length;
    await page.click('.il-fin__registro tbody tr:nth-child(2) td:nth-child(5)');
    await page.waitForTimeout(400);
    await page.click('.il-fin-dialog [data-duplica]');
    await page.waitForTimeout(400);
    esito.duplica = await page.evaluate(() => { const f = document.querySelector('.il-fin-dialog form').elements; return { fornitore: f.supplier.value, data: f.date.value, ricevuta: f.receipt.checked }; });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    esito.duplica.scritture = scritture.length - prime;
    // 5. Nessuna spesa: stato vuoto con il pulsante.
    finte = [];
    await page.goto('about:blank');
    await page.goto(BASE + '#/finances/expenses', { waitUntil: 'load' });
    await page.waitForTimeout(3500);
    esito.vuoto = await page.evaluate(() => ({ testo: document.querySelector('.il-fin__spese .empty b')?.textContent, pulsante: !!document.querySelector('.il-fin__spese [data-nuova]') }));
    await page.screenshot({ path: `${USCITA}/finances-expenses-vuoto-1440.png` });
  } finally {
    await page.unroute('**/api/m/**');
    if (vista) await page.setViewportSize(vista);
  }
  return { esito, scritture, errori };
}
