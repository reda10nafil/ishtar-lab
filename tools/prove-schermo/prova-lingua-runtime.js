async (page) => {
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message.slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error' || m.text().startsWith('LINGUA')) errors.push(m.type() + ': ' + m.text().slice(0, 200)); });
  const modulo = `
import { J } from '/ishtar-lab/assets/kit-BLRx7j0_.js';
const D = new Map(Object.entries({
  'Overview':'Panoramica','Orders':'Ordini','Products':'Prodotti','Customers':'Clienti','Analytics':'Analisi','Chats':'Chat',
  'All orders':'Tutti gli ordini','Drafts':'Bozze','Returns':'Resi','To pack':'Da preparare','Packed':'Preparati','Shipped':'Spediti',
  'Delivered':'Consegnati','Unpaid':'Non pagati','Refunded':'Rimborsati','Store':'Negozio','Export':'Esporta','New order':'Nuovo ordine',
  'People':'Persone','Segments':'Segmenti','Settings':'Impostazioni','Help':'Aiuto','All':'Tutti',' on the shop':' sul negozio',
  'Order number, customer or scent':'Numero ordine, cliente o profumo','Ready to ship':'Pronti da spedire','Returns open':'Resi aperti'
}));
const P = [[/^(\\S+) orders in the last 30 days across the online shop, the till and wholesale\\.?$/, '$1 ordini negli ultimi 30 giorni tra negozio online, cassa e ingrosso.']];
const tr = s => { if (typeof s !== 'string') return s; const d = D.get(s); if (d !== undefined) return d; for (const [re, r] of P) if (re.test(s)) return s.replace(re, r); return s; };
const trFigli = c => Array.isArray(c) ? c.map(trFigli) : tr(c);
const rt = J();
const desc = Object.getOwnPropertyDescriptor(rt, 'jsx');
console.log('LINGUA descr jsx writable=' + desc?.writable + ' configurable=' + desc?.configurable + ' get=' + !!desc?.get);
const avvolgi = f => function (type, props, key) {
  if (props && typeof props === 'object') {
    let p = props, cambia = false;
    const set = (k, v) => { if (v !== p[k]) { if (!cambia) { p = { ...p }; cambia = true; } p[k] = v; } };
    if (typeof type === 'string') { if ('children' in p) set('children', trFigli(p.children)); for (const k of ['placeholder','aria-label','title']) if (typeof p[k] === 'string') set(k, tr(p[k])); }
    else { for (const k of ['title','label','sub','placeholder']) if (typeof p[k] === 'string') set(k, tr(p[k])); }
    props = p;
  }
  return f.call(this, type, props, key);
};
try { rt.jsx = avvolgi(rt.jsx); rt.jsxs = avvolgi(rt.jsxs); window.__linguaOk = rt.jsx.name; } catch (e) { console.log('LINGUA errore ' + e.message); }
`;
  await page.route('**/ishtar-lab/lingua-prova.js', r => r.fulfill({ contentType: 'text/javascript', body: modulo }));
  await page.route('**/ishtar-lab/', async route => {
    const r = await route.fetch(); let body = await r.text();
    body = body.replace('<script type="module" crossorigin="" src="/ishtar-lab/assets/index-Bjs79DLG.js">', '<script type="module" src="/ishtar-lab/lingua-prova.js"></script><script type="module" crossorigin="" src="/ishtar-lab/assets/index-Bjs79DLG.js">');
    await route.fulfill({ response: r, body, headers: { ...r.headers(), 'cache-control': 'no-store' } });
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('about:blank');
  await page.goto('http://127.0.0.1:4273/ishtar-lab/#/orders/all');
  await page.waitForTimeout(3000);
  const leggi = () => page.evaluate(() => ({
    ok: window.__linguaOk, menu: [...document.querySelectorAll('.snav__label')].map(e => e.textContent).slice(0, 8).join(', '),
    gruppo: document.querySelector('.snav__group')?.textContent, tabs: [...document.querySelectorAll('.view nav.tabs a')].map(a => a.textContent).join(', '),
    crumbs: document.querySelector('.crumbs')?.textContent, h1: document.querySelector('.view h1')?.textContent, sub: document.querySelector('.view .phead p')?.textContent,
    chips: [...document.querySelectorAll('.view .chip')].map(c => c.textContent).join(', '), ph: document.querySelector('.view input[type=search]')?.placeholder,
    live: document.querySelector('.top')?.innerText.replace(/\s+/g, ' ').match(/\d+ (sul negozio|on the shop)/)?.[0], title: document.title,
  }));
  const a = await leggi();
  const contatore = []; for (let i = 0; i < 4; i++) { await page.waitForTimeout(2500); contatore.push((await leggi()).live); }
  await page.click('.snav a[href="#/customers"]'); await page.waitForTimeout(1500);
  const b = await leggi();
  await page.screenshot({ path: 'C:/Users/reda_/Desktop/redx/outputs/riferimento-accertamenti/nostro/prova-lingua-runtime.png' });
  await page.unroute('**/ishtar-lab/'); await page.unroute('**/ishtar-lab/lingua-prova.js');
  return { a, contatore, b, errori: errors };
}
