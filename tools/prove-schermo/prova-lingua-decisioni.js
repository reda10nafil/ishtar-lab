// Ticket 02 (fase 2, lingue): prove (a), (b), (c) della sezione «Decisioni» di «Riferimento esterno - avanzamento».
// Nessun file del pannello toccato: lo strato di prova è servito con page.route prima dell'index (come
// prova-lingua-runtime.js) e si accende con localStorage['ishtar:lingua-prova']='it'.
// (a) interazioni in IT uguali a EN: chip degli ordini, ordinamento dei clienti, <option> senza value, ricerca ⌘K.
// (b) collisione con i dati: cliente «All» con città ed etichetta «Store», collezione «New», aggiunti alla demo (poi tolti).
// (c) registro dei testi non tradotti visti a schermo.
// Va lanciata in «Dati demo». Uso: browser_run_code_unsafe con filename.
async (page) => {
  const errori = [];
  page.on('pageerror', e => errori.push('pageerror: ' + e.message.slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error') errori.push('console: ' + m.text().slice(0, 200)); });
  const modulo = `
import { J, wt as stato } from '/ishtar-lab/assets/kit-BLRx7j0_.js';
const attiva = localStorage.getItem('ishtar:lingua-prova') === 'it';
const D = new Map(Object.entries({
  'Overview':'Panoramica','Orders':'Ordini','Products':'Prodotti','Customers':'Clienti','Analytics':'Analisi',
  'All orders':'Tutti gli ordini','Drafts':'Bozze','Returns':'Resi','Packing board':'Packing board','To pack':'Da preparare',
  'Unfulfilled':'Da evadere','Packed':'Preparati','Shipped':'Spediti','Delivered':'Consegnati','Unpaid':'Non pagati',
  'Refunded':'Rimborsati','Store':'Negozio','Online':'Online','Wholesale':'Ingrosso','Export':'Esporta','New order':'Nuovo ordine',
  'People':'Persone','Segments':'Segmenti','All':'Tutti','New':'Nuovi','VIP':'VIP','Regular':'Abituali','At risk':'A rischio',
  'Most spent':'Più spesa','Most orders':'Più ordini','Latest order':'Ultimo ordine','Name':'Nome',
  'Catalogue':'Catalogo','Inventory':'Inventario','Collections':'Collezioni','Help':'Aiuto','Settings':'Impostazioni',
  'Shipping':'Spedizioni','Returns and refunds':'Resi e rimborsi','Payments':'Pagamenti','Something else':'Altro',
  'Go to':'Vai a','Actions':'Azioni','Page':'Pagina','Action':'Azione',
}));
const P = [
  [/^(\\S+) orders in the last 30 days across the online shop, the till and wholesale\\.?$/, '$1 ordini negli ultimi 30 giorni tra negozio online, cassa e ingrosso.'],
  [/^(\\d[\\d,.]*) in stock$/, '$1 disponibili'],
];
// Guardia: testi inseriti da persone (nomi, codici, note, città, etichette…) non si traducono mai.
const CAMPI = { products:['name','sku','size','notes','family','kind','color'], collections:['name','desc'], customers:['name','city','tags'],
  drafts:['note'], returns:['reason'], discounts:['code','note'], campaigns:['name','subject'], stockists:['name','town','contact'],
  deals:['title'], pages:['title'], tickets:['subject','body'], reviews:['name','title','body','reply'], staff:['name'], expenses:['supplier','note'] };
let guardia = new Set(), sporca = true;
const ricostruisci = () => {
  const g = new Set();
  for (const [k, campi] of Object.entries(CAMPI)) for (const r of stato[k] || []) for (const c of campi) {
    const v = r?.[c]; if (typeof v === 'string' && v) g.add(v); else if (Array.isArray(v)) v.forEach(x => typeof x === 'string' && g.add(x));
  }
  guardia = g; sporca = false;
};
window.addEventListener('ishtar:legacy-change', () => { sporca = true; });
const mancanti = new Map();
window.__linguaProva = { mancanti, guardia: () => guardia, usaGuardia: localStorage.getItem('ishtar:lingua-prova-senza-guardia') !== '1', tradotti: 0, protetti: 0 };
const testo = s => /[A-Za-z]{2}/.test(s) && !/^[#€$\\d]/.test(s);
const tr = (s, dove) => {
  if (typeof s !== 'string' || !s.trim()) return s;
  if (sporca) ricostruisci();
  const prot = guardia.has(s);
  const d = D.get(s);
  if (d !== undefined) { if (prot && window.__linguaProva.usaGuardia) { window.__linguaProva.protetti++; return s; } window.__linguaProva.tradotti++; return d; }
  for (const [re, r] of P) if (re.test(s)) return s.replace(re, r);
  if (!prot && testo(s)) mancanti.set(s, (mancanti.get(s) || '') || dove);
  return s;
};
const trFigli = (c, dove) => Array.isArray(c) ? c.map(x => trFigli(x, dove)) : tr(c, dove);
const rt = J();
const avvolgi = f => function (type, props, key) {
  if (props && typeof props === 'object') {
    let p = props, copiato = false;
    const set = (k, v) => { if (v !== p[k]) { if (!copiato) { p = { ...p }; copiato = true; } p[k] = v; } };
    if (typeof type === 'string') {
      if (type === 'option' && !('value' in p) && typeof p.children === 'string') set('value', p.children);
      if ('children' in p) set('children', trFigli(p.children, type));
      for (const k of ['placeholder','aria-label','title','data-tip']) if (typeof p[k] === 'string') set(k, tr(p[k], type + '@' + k));
    } else { for (const k of ['title','label','sub','placeholder']) if (typeof p[k] === 'string') set(k, tr(p[k], 'prop:' + k)); }
    props = p;
  }
  return f.call(this, type, props, key);
};
if (attiva) { rt.jsx = avvolgi(rt.jsx); rt.jsxs = avvolgi(rt.jsxs); window.__linguaOk = true; }
`;
  await page.route('**/ishtar-lab/lingua-prova.js', r => r.fulfill({ contentType: 'text/javascript', body: modulo, headers: { 'cache-control': 'no-store' } }));
  await page.route('**/ishtar-lab/', async route => {
    const r = await route.fetch(); let body = await r.text();
    body = body.replace('<script type="module" crossorigin="" src="/ishtar-lab/assets/index-Bjs79DLG.js">', '<script type="module" src="/ishtar-lab/lingua-prova.js"></script><script type="module" crossorigin="" src="/ishtar-lab/assets/index-Bjs79DLG.js">');
    await route.fulfill({ response: r, body, headers: { ...r.headers(), 'cache-control': 'no-store' } });
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  const apri = async (hash, lingua) => {
    await page.evaluate(l => l ? localStorage.setItem('ishtar:lingua-prova', l) : localStorage.removeItem('ishtar:lingua-prova'), lingua);
    await page.goto('about:blank');
    await page.goto('http://127.0.0.1:4273/ishtar-lab/' + hash);
    await page.waitForTimeout(2200);
  };
  const righe = () => page.evaluate(() => document.querySelectorAll('.view table tbody tr, .view .olist > *').length);
  const chipTesti = () => page.evaluate(() => [...document.querySelectorAll('.view .toolbar .chip, .view .chips .chip')].map(c => c.textContent.trim()));

  // (a) interazioni
  const a = {};
  for (const lingua of ['en', 'it']) {
    await apri('#/orders/all', lingua === 'it' ? 'it' : null);
    const modalita = await page.evaluate(() => window.IshtarModuli?.modalita);
    const chips = await chipTesti();
    const conteggi = [];
    const n = await page.evaluate(() => document.querySelectorAll('.view .toolbar .chip, .view .chips .chip').length);
    for (let i = 0; i < n; i++) {
      await page.evaluate(i => document.querySelectorAll('.view .toolbar .chip, .view .chips .chip')[i].click(), i);
      await page.waitForTimeout(350);
      conteggi.push(await righe());
    }
    await apri('#/customers/people', lingua === 'it' ? 'it' : null);
    const ordina = await page.evaluate(() => { const s = document.querySelector('.view select'); return s ? [...s.options].map(o => o.value + '=' + o.textContent) : null; });
    const primi = [];
    for (const v of ['spent', 'orders', 'last', 'name']) {
      await page.evaluate(v => { const s = document.querySelector('.view select'); if (!s) return; const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(s, v); s.dispatchEvent(new Event('change', { bubbles: true })); }, v);
      await page.waitForTimeout(300);
      primi.push(await page.evaluate(() => document.querySelector('.view table tbody tr td, .view .plist > * ')?.textContent.trim().slice(0, 30)));
    }
    await apri('#/help', lingua === 'it' ? 'it' : null);
    const aiuto = await page.evaluate(() => [...document.querySelectorAll('.view select option')].map(o => o.value + '=' + o.textContent));
    // ⌘K con le parole inglesi e con quelle italiane
    const cerca = async q => {
      await page.keyboard.press('Control+k'); await page.waitForTimeout(450);
      await page.keyboard.type(q); await page.waitForTimeout(400);
      const r = await page.evaluate(() => [...document.querySelectorAll('.finder__item')].map(e => e.textContent.replace(/\s+/g, ' ').trim().slice(0, 50)));
      await page.keyboard.press('Escape'); await page.waitForTimeout(450);
      return r;
    };
    const k_en = await cerca('orders');
    const k_it = await cerca('ordini');
    a[lingua] = { modalita, chips, conteggi, ordina, primi, aiuto, k_en: k_en.slice(0, 4), k_en_n: k_en.length, k_it: k_it.slice(0, 4), k_it_n: k_it.length };
  }

  // (b) collisione con i dati: cliente «All» con città ed etichetta «Store», collezione «New» (solo nella demo del browser)
  await apri('#/customers/people', 'it');
  await page.evaluate(async () => {
    const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js');
    k.it(s => {
      s.customers.unshift({ ...s.customers[0], id: 'prova-lingua-all', name: 'All', city: 'Store', tags: ['Store'] });
      s.collections.unshift({ ...s.collections[0], id: 'prova-lingua-new', name: 'New', desc: 'Store' });
    });
  });
  await page.waitForTimeout(500);
  const b = {};
  for (const guard of [true, false]) {
    await page.evaluate(g => g ? localStorage.removeItem('ishtar:lingua-prova-senza-guardia') : localStorage.setItem('ishtar:lingua-prova-senza-guardia', '1'), guard);
    await apri('#/customers/people', 'it');
    await page.fill('.view input[type=search]', 'All');
    await page.waitForTimeout(500);
    const clienti = await page.evaluate(() => [...document.querySelectorAll('.view table tbody tr')].slice(0, 2).map(r => r.textContent.replace(/\s+/g, ' ').trim().slice(0, 90)));
    await page.evaluate(() => { location.hash = '#/customers/people/prova-lingua-all'; });
    await page.waitForTimeout(1200);
    const scheda = await page.evaluate(() => document.querySelector('.drawer')?.innerText.replace(/\s+/g, ' ').slice(0, 160) || null);
    await page.evaluate(() => { location.hash = '#/products/collections'; });
    await page.waitForTimeout(1200);
    const collezione = await page.evaluate(() => { const el = [...document.querySelectorAll('.view .card, .view .ptile, .view article, .view table tbody tr')].find(e => /^(New|Nuovi)\b/.test(e.textContent.trim()) || e.querySelector('h3,b,strong')?.textContent.trim().match(/^(New|Nuovi)$/)); return el ? el.textContent.replace(/\s+/g, ' ').trim().slice(0, 80) : null; });
    b[guard ? 'con_guardia' : 'senza_guardia'] = { clienti, scheda, collezione, protetti: await page.evaluate(() => window.__linguaProva.protetti) };
  }
  await page.evaluate(() => localStorage.removeItem('ishtar:lingua-prova-senza-guardia'));
  await page.evaluate(async () => {
    const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js');
    k.it(s => { s.collections = s.collections.filter(p => p.id !== 'prova-lingua-new'); s.customers = s.customers.filter(c => c.id !== 'prova-lingua-all'); });
  });
  await page.waitForTimeout(600);
  const tolti = await page.evaluate(async () => { const k = await import('/ishtar-lab/assets/kit-BLRx7j0_.js'); return !k.wt.collections.some(p => p.id === 'prova-lingua-new') && !k.wt.customers.some(c => c.id === 'prova-lingua-all'); });

  // (c) registro dei testi non tradotti su qualche pagina
  const c = {};
  for (const hash of ['#/orders/all', '#/orders/packing', '#/customers/people', '#/settings/appearance']) {
    await apri(hash, 'it');
    const m = await page.evaluate(() => [...window.__linguaProva.mancanti.keys()]);
    c[hash] = { n: m.length, esempi: m.slice(0, 12) };
  }
  await page.evaluate(() => localStorage.removeItem('ishtar:lingua-prova'));
  await page.unroute('**/ishtar-lab/'); await page.unroute('**/ishtar-lab/lingua-prova.js');
  return { a, b, tolti, c, errori };
}
