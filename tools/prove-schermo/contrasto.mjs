// Contrasto del testo e albero di accessibilità di Chromium (piani, ticket 07, UX-05, 26/12/2026).
// Le 36 pagine e nove finestre aperte, in «Dati demo» (le modifiche in attesa in «Dati reali», l'unica modalità che le ha,
// con clienti inventati), italiano, tema scuro e chiaro, a 1440: per ogni testo visibile il
// rapporto di contrasto misurato sui punti. Due catture della stessa vista, una col testo e una col testo trasparente
// (-webkit-text-fill-color, così anche il testo dipinto con uno sfondo ritagliato sparisce): i punti che cambiano sono le
// lettere, lo sfondo è quello vero sotto le lettere. Colore del testo: quello calcolato, composto con l'alfa; dai punti se
// il testo è trasparente, sfumato, o sotto opacità e filtri (conti in contrasto-conti.mjs).
// Soglie WCAG 2.2 AA: 4,5:1, 3:1 per il testo grande. Esenti il logo e i controlli disattivati.
// Poi l'albero di accessibilità di Chromium (CDP): controlli senza nome, immagini senza nome, lingua. È l'albero che
// Chromium passa ai lettori di schermo, non un lettore di schermo vero.
// Uso, dalla radice:
//   node tools/prove-schermo/contrasto.mjs [--scuro|--chiaro] [vista …]   (vista: home, orders/all, finestra:licenza …)
//   node tools/prove-schermo/contrasto.mjs --prova   tre testi finti sulla Dashboard: deve trovare i due bassi e non il terzo
// Ritagli dei testi sotto soglia, alberi ed esito completo in outputs/prove-07/ (il repository è pubblico; gli indirizzi email
// non vi finiscono). I colori
// originali sotto soglia già elencati al titolare stanno in accessibilita-noti.mjs: lì non fanno fallire la prova.
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { catalogoFinto } from './catalogo-finto.mjs';
import { cromo, PANNELLO } from './browser.mjs';
import { leggiPng, misuraTesto, stimaInvisibile, richiesto } from './contrasto-conti.mjs';
import { NOTI } from './accessibilita-noti.mjs';

const USCITA = 'outputs/prove-07', RITAGLI = `${USCITA}/contrasto`, ALBERI = `${USCITA}/accessibilita`;
// Le stesse vie di giro-console.js.
const VIE = ['analytics/builder', 'analytics/sales', 'analytics/traffic', 'apps/browse', 'apps/installed', 'channels/storefront', 'channels/till',
  'channels/wholesale', 'chats/open', 'chats/closed', 'customers/people', 'customers/reviews', 'customers/segments', 'discounts/codes', 'discounts/gift',
  'finances/overview', 'finances/payouts', 'finances/expenses', 'help', 'home', 'invoices', 'marketing/automations', 'marketing/campaigns', 'orders/all',
  'orders/drafts', 'orders/packing', 'orders/returns', 'products/catalogue', 'products/collections', 'products/inventory', 'settings/alerts',
  'settings/appearance', 'settings/data', 'settings/shipping', 'settings/store', 'settings/team'];
const nuovoCodice = async p => { await p.locator('.view button', { hasText: 'Nuovo codice' }).first().click(); await p.waitForSelector('.modal', { timeout: 10000 }); };
// Modifiche in attesa (S02 dei salvataggi): una partita senza risposta, una rifiutata e una in conflitto. Clienti inventati e
// scritture mai inoltrate; la vista ha un profilo suo, così le altre restano nella demo.
const cliente = (id, nome, cognome, note = '') => ({ id, nome, cognome, email: `${nome.toLowerCase()}@prova.test`, telefono: null, citta: null, creato_il: '2026-11-02T10:00:00.000Z', newsletter: false, note, rivenditore: false, gruppi: [] });
const finti = new WeakMap();
async function clientiFinti(p) {
  const f = { clienti: [cliente('cus_f_1', 'Anna', 'Prova'), cliente('cus_f_2', 'Bruno', 'Esempio')], rifiuta: false };
  finti.set(p, f);
  const json = (corpo, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(corpo) });
  await p.addInitScript(() => localStorage.setItem('ishtar:lingua', 'it'));
  await p.route(u => /^\/api\/m\/clienti(\/|$)/.test(u.pathname), r => r.fulfill(
    r.request().method() === 'GET' ? json({ clienti: f.clienti, conteggio: f.clienti.length })
      : f.rifiuta ? json({ message: 'Esiste già un cliente con questa email.' }, 422) : json({ message: 'x' }, 502)));
}
async function treAttese(p) {
  const f = finti.get(p);
  await p.waitForFunction(() => window.IshtarModuli?.reali?.size >= 20, null, { timeout: 30000 });
  await p.evaluate(async () => { window.__cambia = (await import('/ishtar-lab/assets/kit-BLRx7j0_.js')).it; });
  const passo = async (rifiuta, fn) => {
    f.rifiuta = rifiuta;
    await p.evaluate(x => window.__cambia(new Function('s', x)), fn);
    await p.waitForTimeout(500);
    await p.waitForFunction(() => !window.IshtarModuli.inCorso && !window.IshtarModuli.timer, null, { timeout: 20000 });
  };
  await passo(false, "Object.assign(s.customers.find(c => c.id === 'cus_f_1'), { note: 'Richiamare lunedì', tags: ['Wholesale'] })");
  await passo(true, "s.customers.unshift({ id: 'c-nuovo-1', name: 'Dario Nuovo', email: 'dario@prova.test', city: '', tags: [], note: '', consent: false })");
  await passo(false, "s.customers.find(c => c.id === 'cus_f_2').note = 'Consegna in negozio'");
  f.clienti[1].note = 'Chiamare prima della consegna';
  await p.locator('.il-modalita').first().click();
  await p.locator('.il-modalita-dialog .il-attese__voce', { hasText: 'Bruno' }).locator('[data-invia]').click();
  await p.waitForSelector('.il-modalita-dialog [data-conflitto]', { timeout: 10000 });
  await p.waitForFunction(() => document.querySelectorAll('.il-modalita-dialog .il-attese__voce').length === 3, null, { timeout: 10000 });
  await p.locator('.il-modalita-dialog summary').first().click();
  await p.waitForTimeout(500);
}
// Finestre: si misura solo ciò che sta dentro lo strato in primo piano (e il collegamento per saltare al contenuto, che si
// vede solo quando ha il fuoco).
const FINESTRE = {
  'scheda-prodotto': { via: 'products/catalogue', strato: '.drawer', apri: async p => { await p.locator('a.ptile').first().focus(); await p.keyboard.press('Enter'); await p.waitForSelector('.drawer', { timeout: 10000 }); } },
  'scheda-ordine': { via: 'orders/all/4138', strato: '.drawer', apri: async p => { await p.waitForSelector('.drawer', { timeout: 15000 }); } },
  'nuovo-codice': { via: 'discounts/codes', strato: '.modal', apri: nuovoCodice },
  'nuovo-codice-errori': { via: 'discounts/codes', strato: '.modal', apri: async p => {
    await nuovoCodice(p); await p.locator('.modal input').first().fill(''); await p.locator('.modal input').nth(1).fill('250');
    await p.locator('.modal button', { hasText: 'Crea codice' }).click(); await p.waitForSelector('.modal .is-bad', { timeout: 5000 });
  } },
  ricerca: { via: 'home', strato: '.finder', apri: async p => { await p.keyboard.press('Control+k'); await p.waitForSelector('.finder', { timeout: 5000 }); await p.keyboard.type('Ni'); await p.waitForTimeout(500); } },
  'menu-nuovo': { via: 'home', strato: '[role=menu]', apri: async p => { await p.locator('.top button', { hasText: /Nuovo/ }).first().click(); await p.waitForSelector('[role=menu]', { timeout: 5000 }); } },
  'salta-al-contenuto': { via: 'home', strato: 'a.skip', apri: async p => { await p.keyboard.press('Tab'); await p.waitForFunction(() => document.activeElement?.matches('a.skip'), null, { timeout: 5000 }); await p.waitForTimeout(300); } },
  licenza: { via: 'home', strato: 'dialog[open]', apri: async p => { await p.locator('.side__foot .ishtar-license-link').click(); await p.waitForSelector('dialog[open]', { timeout: 5000 }); } },
  // Consenso alle email (ticket 10a): la riga della scheda, poi la finestra con l'avviso della revoca, la domanda e la storia.
  'consenso-scheda': { via: 'customers/people/c100', strato: '.drawer', apri: async p => { await p.waitForSelector('.drawer .row-set [role=switch]', { timeout: 15000 }); } },
  consenso: { via: 'customers/people/c100', strato: 'dialog[open]', apri: async p => {
    const riga = p.locator('.drawer .row-set', { hasText: 'Newsletter' }).first(), acceso = async () => (await riga.getByRole('switch').getAttribute('aria-checked')) === 'true';
    await riga.waitFor({ timeout: 15000 });
    if (await acceso()) { await riga.getByRole('switch').click(); await p.locator('dialog[open] [type=submit]').click(); await p.waitForSelector('dialog[open]', { state: 'detached', timeout: 5000 }); await p.waitForTimeout(400); }
    await riga.getByRole('switch').click(); await p.waitForSelector('dialog[open] .il-cons', { timeout: 5000 });
    await p.locator('dialog[open] [type=submit]').click(); await p.waitForTimeout(300);
  } },
  attese: { via: 'home', strato: '.il-modalita-dialog', reale: true, prima: clientiFinti, apri: treAttese },
};
// Testi finti per --prova: uno troppo chiaro (colore calcolato), uno ritagliato su uno sfondo sfumato scuro (dai punti),
// uno ritagliato chiaro, che deve passare.
const PROVE = {
  basso: '.view h1 { -webkit-text-fill-color: rgba(246, 238, 240, .22) !important }',
  sfumato: '.view h1 { background: linear-gradient(90deg, #3a3036, #4a3c42) !important; -webkit-background-clip: text !important; background-clip: text !important; -webkit-text-fill-color: transparent !important }',
  chiaro: '.view h1 { background: linear-gradient(90deg, #ffffff, #fff4d6) !important; -webkit-background-clip: text !important; background-clip: text !important; -webkit-text-fill-color: transparent !important }',
};

const argomenti = process.argv.slice(2), prova = argomenti.includes('--prova'), scelte = argomenti.filter(a => !a.startsWith('--'));
const TEMI = prova ? ['dark'] : argomenti.includes('--scuro') ? ['dark'] : argomenti.includes('--chiaro') ? ['light'] : ['dark', 'light'];
const VISTE = prova ? Object.keys(PROVE).map(k => ({ nome: `prova:${k}`, via: 'home', stile: PROVE[k] }))
  : [...VIE.map(via => ({ nome: via, via })), ...Object.entries(FINESTRE).map(([nome, f]) => ({ nome: `finestra:${nome}`, ...f }))]
    .filter(v => !scelte.length || scelte.some(s => v.nome === s || v.nome.startsWith(`${s}/`) || v.nome === `finestra:${s}`));
const SEGNAPOSTO = '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#777"/></svg>';
const FOTO = { animations: 'disabled', caret: 'hide' };

// ——— In pagina ———
// Stato e aiuti, una volta per vista.
function prepara() {
  const tela = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const su = function* (el) { for (let e = el; e && e.nodeType === 1; e = e.parentElement) yield getComputedStyle(e); };
  window.__cn = {
    fatti: new WeakSet(), el: [], ids: new WeakMap(), giro: null,
    // Un numero fisso per elemento: un testo riprovato a ogni passo resta lo stesso testo.
    id: el => { let i = window.__cn.ids.get(el); if (i === undefined) { i = window.__cn.el.push(el) - 1; window.__cn.ids.set(el, i); } return i; },
    rgba: s => {
      const m = /^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/.exec(s);
      if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
      tela.clearRect(0, 0, 1, 1); tela.fillStyle = 'rgba(0, 0, 0, 0)'; tela.fillStyle = s; tela.fillRect(0, 0, 1, 1);
      const d = tela.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255];
    },
    opacita: el => { let o = 1; for (const s of su(el)) o *= +s.opacity; return o; },
    effetti: el => { for (const s of su(el)) if (s.filter !== 'none' || s.mixBlendMode !== 'normal') return true; return false; },
    ritaglio: el => { for (const s of su(el)) if (s.backgroundClip === 'text' || s.webkitBackgroundClip === 'text') return true; return false; },
    firma: el => {
      const p = [];
      for (let e = el; e && e !== document.body && e !== document.documentElement && p.length < 3; e = e.parentElement) { const k = [...e.classList].slice(0, 3); p.unshift(e.tagName.toLowerCase() + (k.length ? `.${k.join('.')}` : '')); }
      return p.join(' > ');
    },
    // Testo per elemento genitore: [elemento, nodi di testo] dentro la radice.
    gruppi: radice => {
      const g = new Map(), tw = document.createTreeWalker(radice, NodeFilter.SHOW_TEXT);
      for (let n; (n = tw.nextNode());) {
        const el = n.parentElement;
        if (!n.data.trim() || !el || el.closest('script, style, noscript, template, title, select, textarea')) continue;
        (g.get(el) ?? g.set(el, []).get(el)).push(n);
      }
      return g;
    },
    righe: nodi => { const out = []; for (const n of nodi) { const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width >= 1 && r.height >= 4) out.push(r); } return out; },
  };
}

// Testi visibili adesso e non ancora misurati: un riquadro conta se sta tutto nella vista e niente lo copre.
function raccogli(strato) {
  const c = window.__cn, radice = strato ? document.querySelector(strato) : document.body;
  if (!radice) return null;
  const W = innerWidth, H = innerHeight, voci = [];
  const libero = (el, r) => r.left >= 0 && r.top >= 0 && r.right <= W && r.bottom <= H
    && [[r.left + r.width / 2, r.top + r.height / 2], [r.left + Math.min(3, r.width / 4), r.top + r.height / 2], [r.right - Math.min(3, r.width / 4), r.top + r.height / 2]]
      .every(([x, y]) => { const h = document.elementFromPoint(x, y); return h && (h === el || el.contains(h) || h.contains(el)); });
  const quadro = r => [Math.floor(r.left), Math.floor(r.top), Math.ceil(r.right) - Math.floor(r.left), Math.ceil(r.bottom) - Math.floor(r.top)];
  // Un testo tagliato (overflow con i puntini) ha righe più larghe del riquadro che si vede, e la loro coda finisce sotto
  // l'elemento vicino: le righe si tagliano al bordo di ogni contenitore che non lascia uscire niente, lui compreso.
  const scatola = el => {
    let b = null;
    for (let e = el; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      const t = getComputedStyle(e);
      if (t.overflowX === 'visible' && t.overflowY === 'visible') continue;
      const q = e.getBoundingClientRect();
      b = b ? [Math.max(b[0], q.left), Math.max(b[1], q.top), Math.min(b[2], q.right), Math.min(b[3], q.bottom)] : [q.left, q.top, q.right, q.bottom];
    }
    return b;
  };
  const taglia = (b, r) => {
    if (!b) return r;
    const x0 = Math.max(r.left, b[0]), y0 = Math.max(r.top, b[1]), x1 = Math.min(r.right, b[2]), y1 = Math.min(r.bottom, b[3]);
    return x1 - x0 >= 2 && y1 - y0 >= 2 ? new DOMRect(x0, y0, x1 - x0, y1 - y0) : null;
  };
  const aggiungi = (el, s, tutte, colore, testo, suffisso = '') => {
    const b = scatola(el), rects = tutte.map(r => taglia(b, r)).filter(Boolean);
    const visti = rects.filter(r => libero(el, r));
    if (!visti.length || (visti.length < rects.length && visti.length < 3)) return;
    c.fatti.add(el);
    const clip = c.ritaglio(el);
    voci.push({ id: c.id(el), rects: visti.map(quadro), colore, opacita: c.opacita(el), punti: c.effetti(el), trasparente: colore[3] === 0 || clip, clip,
      px: parseFloat(s.fontSize), peso: +s.fontWeight || 400, firma: c.firma(el) + suffisso, testo,
      esente: el.closest('.brand') ? 'logo' : el.closest(':disabled, [aria-disabled="true"], [inert]') ? 'inattivo' : null });
  };
  for (const [el, nodi] of c.gruppi(radice)) {
    if (c.fatti.has(el)) continue;
    const s = getComputedStyle(el);
    if (s.visibility !== 'visible' || c.opacita(el) < 0.05) continue;
    const rects = c.righe(nodi);
    if (rects.length) aggiungi(el, s, rects, c.rgba(el instanceof SVGElement ? s.fill : s.webkitTextFillColor), nodi.map(n => n.data).join(' ').replace(/\s+/g, ' ').trim().replace(/\S+@\S+/g, '‹indirizzo›').slice(0, 60));
  }
  // Campi: il valore, o il segnaposto quando sono vuoti.
  for (const el of radice.querySelectorAll('input, textarea, select')) {
    if (c.fatti.has(el) || (el.tagName === 'INPUT' && /^(hidden|checkbox|radio|range|color|file|submit|button|reset|image)$/.test(el.type))) continue;
    const s = getComputedStyle(el);
    if (s.visibility !== 'visible' || c.opacita(el) < 0.05) continue;
    const valore = el.tagName === 'SELECT' ? el.selectedOptions[0]?.text?.trim() : el.value, segnaposto = !valore && el.placeholder ? el.placeholder : null;
    if (!valore && !segnaposto) continue;
    const r = el.getBoundingClientRect(), n = k => parseFloat(s[k]) || 0;
    const sx = n('paddingLeft') + n('borderLeftWidth'), sy = n('paddingTop') + n('borderTopWidth');
    const box = new DOMRect(r.left + sx, r.top + sy, r.width - sx - n('paddingRight') - n('borderRightWidth'), r.height - sy - n('paddingBottom') - n('borderBottomWidth'));
    if (box.width < 4 || box.height < 4) continue;
    const sp = segnaposto ? getComputedStyle(el, '::placeholder') : s;
    aggiungi(el, sp, [box], c.rgba(sp.webkitTextFillColor), (valore || segnaposto).slice(0, 60), segnaposto ? ' ::placeholder' : '');
  }
  return voci;
}

// Testo trasparente per la seconda cattura; gli sfondi ritagliati sul testo spariscono con lui.
function nascondi(acceso) {
  document.getElementById('cn-nascondi')?.remove();
  document.querySelectorAll('[data-cn-clip]').forEach(e => e.removeAttribute('data-cn-clip'));
  if (!acceso) return;
  for (const e of document.querySelectorAll('body *')) { const s = getComputedStyle(e); if (s.backgroundClip === 'text' || s.webkitBackgroundClip === 'text') e.setAttribute('data-cn-clip', ''); }
  const st = Object.assign(document.createElement('style'), { id: 'cn-nascondi' });
  // :is(…, #cn#cn#cn) vale come tre id: vince anche sulle regole !important del pannello, che sono meno specifiche.
  const forte = sel => `:is(${sel}, #cn#cn#cn)`;
  st.textContent = `${forte('*')}, ${forte('*')}::before, ${forte('*')}::after { -webkit-text-fill-color: transparent !important }`
    + ` ${forte('*')}::placeholder { -webkit-text-fill-color: transparent !important; color: transparent !important }`
    + ` ${forte('svg text, svg tspan')} { fill: transparent !important; stroke: transparent !important } ${forte('[data-cn-clip]')} { background: none !important }`;
  document.head.appendChild(st);
}

// Prossima posizione: prima la pagina, poi ogni contenitore che scorre (a passi del 60% in verticale, 80% in orizzontale),
// al massimo 14 posizioni per la pagina e 6 per un contenitore. Falso quando non ce ne sono più.
function scorri(strato) {
  const c = window.__cn;
  if (!c.giro) {
    const radice = strato ? document.querySelector(strato) : document.body;
    const scorre = e => { const s = getComputedStyle(e), su = /(auto|scroll|overlay)/; return (su.test(s.overflowY) && e.scrollHeight > e.clientHeight + 4) || (su.test(s.overflowX) && e.scrollWidth > e.clientWidth + 4); };
    const interni = [...(strato ? [radice] : []), ...radice.querySelectorAll('*')].filter(e => e.clientHeight > 40 && e.clientWidth > 40 && scorre(e));
    c.giro = { lista: [...(strato ? [] : [document.scrollingElement]), ...interni], i: 0, pos: null, tagliati: 0 };
  }
  const g = c.giro;
  while (g.i < g.lista.length) {
    const e = g.lista[g.i], pagina = e === document.scrollingElement;
    if (!g.pos) {
      if (!e.isConnected) { g.i++; continue; }
      if (!pagina) e.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
      const h = pagina ? innerHeight : e.clientHeight, w = pagina ? innerWidth : e.clientWidth, ys = [], xs = [];
      for (let y = 0; ; y += Math.max(80, Math.round(h * 0.6))) { ys.push(Math.max(0, Math.min(y, e.scrollHeight - h))); if (y >= e.scrollHeight - h) break; }
      for (let x = 0; ; x += Math.max(80, Math.round(w * 0.8))) { xs.push(Math.max(0, Math.min(x, e.scrollWidth - w))); if (x >= e.scrollWidth - w) break; }
      const tutte = xs.flatMap(x => ys.map(y => [x, y])), limite = pagina ? 14 : 6;
      g.tagliati += Math.max(0, tutte.length - limite); g.pos = tutte.slice(0, limite); g.k = 0;
    }
    while (g.k < g.pos.length) {
      const [x, y] = g.pos[g.k++];
      if (Math.abs(e.scrollTop - y) < 2 && Math.abs(e.scrollLeft - x) < 2) continue;
      e.scrollTo({ left: x, top: y, behavior: 'instant' });
      return true;
    }
    e.scrollTo({ left: 0, top: 0, behavior: 'instant' });
    g.i++; g.pos = null;
  }
  return false;
}

// Alla fine: testi mai raccolti, cioè mai del tutto visibili e scoperti (coperti sempre, o oltre il limite delle posizioni).
// Quelli raccolti ma senza punti cambiati sono a parte, fra gli invisibili.
function maiVisti(strato) {
  const c = window.__cn, radice = strato ? document.querySelector(strato) : document.body, esempi = [];
  let n = 0;
  for (const [el, nodi] of c.gruppi(radice)) {
    if (c.ids.has(el) || getComputedStyle(el).visibility !== 'visible' || c.opacita(el) < 0.05 || !c.righe(nodi).length) continue;
    // «Vai al contenuto» compare solo col fuoco: si misura nella sua vista (salto-al-contenuto), qui non conta.
    if (!strato && el.closest('a.skip')) continue;
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    n++; if (esempi.length < 40) esempi.push({ firma: c.firma(el), testo: nodi.map(x => x.data).join(' ').replace(/\s+/g, ' ').trim().replace(/\S+@\S+/g, '‹indirizzo›').slice(0, 40),
      dove: `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}×${Math.round(r.height)}`, overflow: s.overflow !== 'visible' ? s.overflow : undefined });
  }
  return { n, esempi, tagliati: c.giro?.tagliati ?? 0, canvas: radice.querySelectorAll('canvas').length, lingua: document.documentElement.lang };
}

// ——— In Node ———
const chiave = (tema, firma, colore) => `${tema}|${firma}|${colore.map(v => Math.round(v * 100) / 100).join(',')}`;
// Chiave per l'elenco dei noti: tema, regola CSS che dà il colore (foglio e selettore, o il predefinito del browser) e colore.
// Regge ai cambi di struttura della pagina meglio della firma; senza fonte resta la firma.
const chiaveRegola = (tema, fonte, firma, colore) => (fonte?.foglio ? `${tema}|${fonte.foglio}|${fonte.selettore ?? fonte.valore}|${colore.map(v => Math.round(v * 100) / 100).join(',')}` : `${chiave(tema, firma, colore)}`);
const noti = new Set(NOTI.map(n => chiaveRegola(n.tema, n.fonte, n.firma, n.colore)));
const sotto = v => !v.esente && v.rapporto != null && v.rapporto < richiesto(v.px, v.peso);
const nomeFile = s => s.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '');

// Da dove viene il colore di un testo sotto soglia: foglio e selettore della regola che vince (CDP, CSS.getMatchedStylesForNode).
async function fonteColore(p, stato, id, segnaposto = false) {
  if (!stato.cdp) {
    stato.cdp = await p.context().newCDPSession(p); stato.fogli = new Map();
    stato.cdp.on('CSS.styleSheetAdded', ({ header: h }) => stato.fogli.set(h.styleSheetId, h.sourceURL ? h.sourceURL.split('/').pop().split('?')[0] : h.isInline ? 'stile nella pagina' : h.origin));
    await stato.cdp.send('DOM.enable'); await stato.cdp.send('CSS.enable');
  }
  await p.evaluate(i => window.__cn.el[i]?.setAttribute('data-cn-id', String(i)), id);
  try {
    const { root } = await stato.cdp.send('DOM.getDocument', { depth: 0 });
    const { nodeId } = await stato.cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: `[data-cn-id="${id}"]` });
    if (!nodeId) return null;
    const m = await stato.cdp.send('CSS.getMatchedStylesForNode', { nodeId });
    const dichiara = st => st?.cssProperties?.find(x => /^(color|-webkit-text-fill-color)$/.test(x.name) && x.value && !x.disabled && x.parsedOk !== false);
    const vince = regole => {
      for (let i = (regole ?? []).length - 1; i >= 0; i--) {
        const r = regole[i].rule, d = dichiara(r.style);
        if (d) return { foglio: r.origin === 'user-agent' ? 'browser' : stato.fogli.get(r.styleSheetId) ?? r.origin, selettore: r.selectorList.text.slice(0, 120), valore: d.value.slice(0, 80) };
      }
      return null;
    };
    if (segnaposto) {
      const ps = (m.pseudoElements ?? []).filter(x => /placeholder/i.test(x.pseudoType)).flatMap(x => x.matches ?? []);
      return vince(ps) ?? { foglio: 'browser', valore: 'colore predefinito del segnaposto: il pannello non ne dà uno' };
    }
    const proprio = dichiara(m.inlineStyle) ? { foglio: 'style nell’elemento', valore: dichiara(m.inlineStyle).value } : vince(m.matchedCSSRules);
    if (proprio) return proprio;
    for (const [k, avo] of (m.inherited ?? []).entries()) {
      const r = dichiara(avo.inlineStyle) ? { foglio: 'style nell’elemento', valore: dichiara(avo.inlineStyle).value } : vince(avo.matchedCSSRules);
      if (r) return { ...r, ereditato: k + 1 };
    }
    return null;
  } catch (e) { return { errore: String(e.message).slice(0, 120) }; } finally { await p.evaluate(i => window.__cn.el[i]?.removeAttribute('data-cn-id'), id).catch(() => {}); }
}

// Albero di accessibilità di Chromium: controlli e immagini senza nome; una copia leggibile in outputs/prove-07/accessibilita/.
const INTERATTIVI = new Set(['button', 'link', 'textbox', 'searchbox', 'combobox', 'checkbox', 'radio', 'switch', 'menuitem', 'menuitemcheckbox', 'menuitemradio',
  'tab', 'option', 'slider', 'spinbutton', 'listbox', 'treeitem']);
async function albero(p, nome) {
  const cdp = await p.context().newCDPSession(p);
  try {
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const perId = new Map(nodes.map(n => [n.nodeId, n])), righe = [], senzaNome = [];
    const descrivi = async id => {
      try { const { node } = await cdp.send('DOM.describeNode', { backendNodeId: id }); const a = Object.fromEntries((node.attributes ?? []).reduce((o, v, i, t) => (i % 2 ? o : [...o, [v, t[i + 1]]]), [])); return `${node.localName}${a.class ? `.${a.class.trim().split(/\s+/).slice(0, 3).join('.')}` : ''}`; } catch { return '?'; }
    };
    const visita = (n, liv) => {
      if (!n) return;
      if (!n.ignored) {
        const prop = Object.fromEntries((n.properties ?? []).map(x => [x.name, x.value?.value]));
        const extra = ['focusable', 'invalid', 'expanded', 'checked', 'disabled', 'modal', 'required', 'haspopup', 'selected'].filter(k => prop[k] !== undefined && prop[k] !== false && prop[k] !== 'false').map(k => (prop[k] === true ? k : `${k}=${prop[k]}`));
        righe.push(`${'  '.repeat(liv)}${n.role?.value} «${(n.name?.value ?? '').replace(/\s+/g, ' ').replace(/\S+@\S+/g, '‹indirizzo›').slice(0, 80)}»${n.description?.value ? ` (descrizione: ${n.description.value.slice(0, 80)})` : ''}${extra.length ? ` [${extra.join(', ')}]` : ''}`);
        const ruolo = n.role?.value;
        if ((INTERATTIVI.has(ruolo) || ruolo === 'image' || ruolo === 'img') && !(n.name?.value ?? '').trim()) senzaNome.push({ ruolo, id: n.backendDOMNodeId });
      }
      for (const c of n.childIds ?? []) visita(perId.get(c), n.ignored ? liv : liv + 1);
    };
    visita(nodes[0], 0);
    await writeFile(`${ALBERI}/${nomeFile(nome)}.txt`, righe.join('\n'));
    return { nodi: righe.length, senzaNome: await Promise.all(senzaNome.map(async s => ({ ruolo: s.ruolo, elemento: await descrivi(s.id) }))) };
  } finally { await cdp.detach().catch(() => {}); }
}

async function misuraVista(p, vista, tema) {
  const strato = vista.strato ?? null, misurati = [], invisibili = new Map(), stato = {}, ritagliati = new Set();
  await p.evaluate(prepara);
  for (let passo = 0; passo < 60; passo++) {
    const nuove = await p.evaluate(raccogli, strato);
    if (nuove === null) throw new Error(`strato ${strato} assente`);
    if (nuove.length) {
      const a = leggiPng(await p.screenshot(FOTO));
      await p.evaluate(nascondi, true);
      const b = leggiPng(await p.screenshot(FOTO));
      await p.evaluate(nascondi, false);
      const riprova = [];
      for (const v of nuove) {
        const m = misuraTesto(a.d, b.d, a.w, v);
        if (m.stato === 'invisibile') { riprova.push(v.id); invisibili.set(v.id, { ...v, stima: stimaInvisibile(b.d, b.w, v) }); continue; }
        invisibili.delete(v.id);
        const r = { vista: vista.nome, tema, ...v, ...m, testo: v.testo, coloreTesto: m.testo, richiesto: richiesto(v.px, v.peso) };
        delete r.rects; delete r.id; misurati.push(r);
        // Ritaglio e fonte del colore del primo testo sotto soglia di ogni tipo, finché la vista è ferma qui.
        const k = chiave(tema, v.firma, v.colore);
        if (sotto(r) && !ritagliati.has(k)) {
          ritagliati.add(k);
          const x0 = Math.max(0, Math.min(...v.rects.map(q => q[0])) - 8), y0 = Math.max(0, Math.min(...v.rects.map(q => q[1])) - 8);
          const x1 = Math.min(a.w, Math.max(...v.rects.map(q => q[0] + q[2])) + 8), y1 = Math.min(a.h, Math.max(...v.rects.map(q => q[1] + q[3])) + 8);
          r.ritaglio = `${RITAGLI}/${tema}-${nomeFile(vista.nome)}-${nomeFile(v.firma).slice(-60)}.png`;
          await p.screenshot({ ...FOTO, path: r.ritaglio, clip: { x: x0, y: y0, width: Math.min(700, x1 - x0), height: Math.min(260, y1 - y0) } });
          r.fonte = await fonteColore(p, stato, v.id, / ::placeholder$/.test(v.firma));
        }
      }
      if (riprova.length) await p.evaluate(ids => ids.forEach(i => window.__cn.fatti.delete(window.__cn.el[i])), riprova);
    }
    if (!(await p.evaluate(scorri, strato))) break;
    await p.waitForTimeout(150);
  }
  const fine = await p.evaluate(maiVisti, strato);
  if (stato.cdp) await stato.cdp.detach().catch(() => {});
  return { misurati, invisibili: [...invisibili.values()], ...fine };
}

const browser = await cromo();
const esito = { viste: 0, misurati: 0, esenti: 0, invisibili: 0, maiVisti: 0, tagliati: 0, trasparenti: { trovati: 0, misurati: 0 }, canvas: [], sotto: [], falliti: [], noti: 0, risolti: [], senzaNome: [], lingua: null, errori: [] };
let codice = 1;
try {
  const contesto = async (opzioni, tema) => {
    const c = await browser.newContext({ reducedMotion: 'reduce', deviceScaleFactor: 1, locale: 'it-IT', timezoneId: 'Europe/Rome', viewport: { width: 1440, height: 900 }, ...opzioni });
    // Come catture.mjs: niente scritture, catalogo inventato, niente rete esterna, contatori e ora fermi.
    await c.route('**/*', r => {
      const u = new URL(r.request().url());
      if (u.protocol === 'data:' || u.protocol === 'blob:') return r.continue();
      if (u.origin !== new URL(PANNELLO).origin) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: SEGNAPOSTO });
      if (!u.pathname.startsWith('/api/')) return r.continue();
      if (r.request().method() !== 'GET') return r.fulfill({ status: 403, contentType: 'application/json', body: '{"message":"fermata dalla prova del contrasto"}' });
      if (u.pathname === '/api/catalogo') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(catalogoFinto()) });
      return r.continue();
    });
    await c.addInitScript(t => {
      let sotto = window.setInterval;
      const filtro = function (f, ms, ...a) { return ms >= 2000 ? 0 : sotto.call(this ?? window, f, ms, ...a); };
      Object.defineProperty(window, 'setInterval', { configurable: true, get: () => filtro, set: v => { if (v !== filtro) sotto = v; } });
      if (t) localStorage.setItem('lumelle:theme', JSON.stringify(t));
    }, tema);
    return c;
  };
  const pagina = async c => { const p = await c.newPage(); await p.clock.setFixedTime(new Date('2026-12-23T11:00:00Z')); return p; };

  const c0 = await contesto({});
  const p0 = await pagina(c0);
  await p0.goto(`${PANNELLO}#/home`);
  await p0.waitForFunction(() => window.IshtarModuli?.reali?.size >= 20, null, { timeout: 30000 });
  await p0.evaluate(() => window.IshtarModuli.imposta('demo')); await p0.waitForTimeout(1300);
  await p0.evaluate(() => localStorage.setItem('ishtar:lingua', 'it'));
  const profilo = await c0.storageState(); await c0.close();

  if (!VISTE.length) throw new Error('nessuna vista con questo nome');
  await rm(RITAGLI, { recursive: true, force: true }); await mkdir(RITAGLI, { recursive: true }); await mkdir(ALBERI, { recursive: true });
  const tutti = [], invisibiliTutti = [], senzaNome = new Map(), maiVistiTutti = new Map(), inizio = Date.now();
  await Promise.all(TEMI.map(async tema => {
    const c = await contesto({ storageState: profilo }, tema);
    for (const vista of VISTE) {
      const suo = vista.reale ? await contesto({}, tema) : null, p = await pagina(suo ?? c);
      try {
        if (vista.prima) await vista.prima(p);
        await p.goto(`${PANNELLO}#/${vista.via}`);
        await p.waitForSelector('.view', { timeout: 20000 });
        await p.waitForFunction(m => window.IshtarModuli?.modalita === m, vista.reale ? 'reale' : 'demo', { timeout: 15000 });
        await p.waitForFunction(() => document.querySelector('.view')?.innerText.trim().length > 20, null, { timeout: 20000 });
        await p.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important }' });
        if (vista.stile) await p.addStyleTag({ content: vista.stile });
        await p.evaluate(() => document.fonts.ready);
        await p.waitForTimeout(900);
        if (vista.apri) await vista.apri(p);
        await p.mouse.move(0, 0); await p.waitForTimeout(500);
        const r = await misuraVista(p, vista, tema);
        tutti.push(...r.misurati); invisibiliTutti.push(...r.invisibili.map(v => ({ ...v, vista: vista.nome, tema })));
        esito.viste++; esito.maiVisti += r.n; esito.tagliati += r.tagliati;
        for (const x of r.esempi) { const k = `${tema}|${x.firma}|${x.testo}`, e = maiVistiTutti.get(k); if (e) e.viste.push(vista.nome); else maiVistiTutti.set(k, { tema, ...x, viste: [vista.nome] }); }
        if (r.canvas) esito.canvas.push(`${vista.nome} (${r.canvas})`);
        if (esito.lingua === null || r.lingua !== 'it') esito.lingua = r.lingua;
        if (tema === TEMI[0] && !prova) for (const s of (await albero(p, vista.nome)).senzaNome) { const k = `${s.ruolo} ${s.elemento}`; senzaNome.set(k, [...(senzaNome.get(k) ?? []), vista.nome]); }
      } catch (e) { esito.errori.push(`${tema} ${vista.nome}: ${String(e.message ?? e).split('\n')[0].slice(0, 160)}`); }
      await p.close(); await suo?.close();
    }
    await c.close();
  }));

  // Riepilogo: un testo sotto soglia per tipo (tema, firma, colore), col caso peggiore.
  const tipi = new Map();
  for (const v of tutti) {
    if (v.esente) { esito.esenti++; continue; }
    if (v.trasparente) esito.trasparenti.misurati++;
    if (!sotto(v)) continue;
    const k = chiave(v.tema, v.firma, v.colore), t = tipi.get(k);
    if (!t) tipi.set(k, { ...v, volte: 1, viste: [v.vista] });
    else { t.volte++; if (!t.viste.includes(v.vista)) t.viste.push(v.vista); if (v.rapporto < t.rapporto) Object.assign(t, { rapporto: v.rapporto, testo: v.testo, sfondo: v.sfondo }); t.ritaglio ??= v.ritaglio; t.fonte ??= v.fonte; }
  }
  // Testi raccolti che non cambiano un punto. Col colore calcolato uguale allo sfondo (entro la soglia dei punti) sono
  // illeggibili e valgono come sotto soglia; con un colore diverso c'è qualcosa sopra (un'immagine, un altro elemento):
  // coperti, elencati a parte e non contati.
  const elencoInvisibili = new Map();
  for (const v of invisibiliTutti) {
    esito.invisibili++;
    if (v.trasparente) esito.trasparenti.trovati++;
    const uguale = v.stima && v.stima.testo.every((x, i) => Math.abs(x - v.stima.sfondo[i]) <= 4);
    const stato = v.esente ? `esente (${v.esente})` : !v.stima ? 'senza stima' : uguale ? 'uguale allo sfondo' : 'coperto';
    const ki = `${v.tema}|${v.firma}|${stato}`, e = elencoInvisibili.get(ki);
    if (e) { if (!e.viste.includes(v.vista)) e.viste.push(v.vista); } else elencoInvisibili.set(ki, { tema: v.tema, firma: v.firma, testo: v.testo, stato, stima: v.stima ? Math.round(v.stima.rapporto * 100) / 100 : null, viste: [v.vista] });
    if (v.esente || !uguale) continue;
    const k = chiave(v.tema, v.firma, v.colore);
    if (!tipi.has(k)) tipi.set(k, { ...v, metodo: 'stima', rapporto: v.stima.rapporto, sfondo: v.stima.sfondo, coloreTesto: v.stima.testo, richiesto: richiesto(v.px, v.peso), volte: 1, viste: [v.vista] });
  }
  esito.elencoInvisibili = [...elencoInvisibili.values()].map(e => ({ ...e, viste: e.viste.slice(0, 3), altreViste: Math.max(0, e.viste.length - 3) }));
  esito.trasparenti.trovati += esito.trasparenti.misurati;
  esito.misurati = tutti.length;
  const arrotonda = c => c?.map(x => Math.round(x));
  esito.sotto = [...tipi.entries()].sort((a, b) => a[1].rapporto - b[1].rapporto).map(([k, t]) => ({
    tema: t.tema, firma: t.firma, colore: t.colore.map(v => Math.round(v * 100) / 100), rapporto: Math.round(t.rapporto * 100) / 100, richiesto: t.richiesto, metodo: t.metodo,
    px: t.px, peso: t.peso, testo: t.testo, coloreTesto: arrotonda(t.coloreTesto), sfondo: arrotonda(t.sfondo), volte: t.volte, viste: t.viste.slice(0, 4), altreViste: Math.max(0, t.viste.length - 4), ritaglio: t.ritaglio ?? null, fonte: t.fonte ?? null,
    regola: chiaveRegola(t.tema, t.fonte, t.firma, t.colore), noto: noti.has(chiaveRegola(t.tema, t.fonte, t.firma, t.colore)) }));
  esito.falliti = esito.sotto.filter(s => !s.noto).map(s => `${s.tema} ${s.firma} ${s.rapporto}:1 (serve ${s.richiesto}) «${s.testo}» in ${s.viste.join(', ')}${s.altreViste ? ` e altre ${s.altreViste}` : ''}${s.fonte?.foglio ? ` — colore da ${s.fonte.foglio} ${s.fonte.selettore ?? ''}` : ''}`);
  esito.noti = esito.sotto.filter(s => s.noto).length;
  // Le regole sotto soglia, una riga ciascuna: è l'elenco da mostrare al titolare e, una volta deciso, da copiare in
  // accessibilita-noti.mjs (tema, fonte, colore, più il caso peggiore e qualche esempio per chi legge).
  const regole = new Map();
  for (const s of esito.sotto) {
    const r = regole.get(s.regola);
    if (!r) regole.set(s.regola, { tema: s.tema, fonte: s.fonte?.foglio ? { foglio: s.fonte.foglio, selettore: s.fonte.selettore, valore: s.fonte.valore } : null, firma: s.fonte?.foglio ? undefined : s.firma, colore: s.colore,
      rapporto: s.rapporto, richiesto: s.richiesto, tipi: 1, esempio: `«${s.testo}» in ${s.viste[0]}`, noto: s.noto });
    else { r.tipi++; if (s.rapporto < r.rapporto) Object.assign(r, { rapporto: s.rapporto, richiesto: s.richiesto, esempio: `«${s.testo}» in ${s.viste[0]}` }); }
  }
  esito.regole = [...regole.values()].sort((a, b) => a.tema.localeCompare(b.tema) || a.rapporto - b.rapporto);
  // Con un filtro sulle viste non si può dire che un noto sia sparito.
  esito.risolti = prova || scelte.length ? [] : NOTI.filter(n => TEMI.includes(n.tema) && !regole.has(chiaveRegola(n.tema, n.fonte, n.firma, n.colore))).map(n => `${n.tema} ${n.fonte?.foglio ?? ''} ${n.fonte?.selettore ?? n.firma ?? ''}`);
  esito.elencoMaiVisti = [...maiVistiTutti.values()].map(e => ({ ...e, viste: e.viste.slice(0, 3), altreViste: Math.max(0, e.viste.length - 3) }));
  esito.senzaNome = [...senzaNome].map(([k, viste]) => `${k} in ${viste.slice(0, 3).join(', ')}${viste.length > 3 ? ` e altre ${viste.length - 3}` : ''}`);
  esito.minuti = Math.round((Date.now() - inizio) / 6000) / 10;
  await writeFile(`${USCITA}/contrasto.json`, JSON.stringify({ ...esito, tutti: tutti.map(v => ({ ...v, rapporto: Math.round(v.rapporto * 100) / 100 })) }, null, 1));

  if (prova) {
    const di = n => esito.sotto.find(s => s.viste.includes(`prova:${n}`) && /h1/.test(s.firma));
    const misH1 = n => tutti.find(v => v.vista === `prova:${n}` && /h1/.test(v.firma));
    const controlli = {
      'testo chiaro trovato col colore calcolato': di('basso')?.metodo === 'colore' && di('basso').rapporto < 4.5,
      'testo trasparente su sfondo scuro trovato dai punti': di('sfumato')?.metodo === 'punti' && di('sfumato').rapporto < 3,
      'testo trasparente chiaro misurato e sopra soglia': misH1('chiaro')?.metodo === 'punti' && misH1('chiaro').rapporto >= 4.5 && !di('chiaro'),
    };
    console.log(JSON.stringify({ prova: Object.values(controlli).every(Boolean) ? 'valida' : 'NON VALIDA', controlli, h1: ['basso', 'sfumato', 'chiaro'].map(n => [n, misH1(n)?.metodo, misH1(n) && Math.round(misH1(n).rapporto * 100) / 100]) }, null, 1));
    codice = Object.values(controlli).every(Boolean) ? 0 : 1;
  } else {
    const breve = { ...esito, sotto: esito.sotto.length, regole: esito.regole.length, elencoMaiVisti: esito.elencoMaiVisti.length, elencoInvisibili: esito.elencoInvisibili.length };
    console.log(JSON.stringify(breve, null, 1));
    codice = esito.falliti.length || esito.errori.length || esito.senzaNome.length ? 1 : 0;
  }
} catch (e) { esito.eccezione = String(e.stack ?? e).slice(0, 600); console.error(esito.eccezione); } finally { await browser.close(); }
if (process.env.ISHTAR_ESITO) await writeFile(process.env.ISHTAR_ESITO, JSON.stringify([{ ...esito, sotto: esito.sotto.length, regole: esito.regole?.length ?? 0, elencoMaiVisti: esito.elencoMaiVisti?.length ?? 0, elencoInvisibili: esito.elencoInvisibili?.length ?? 0 }]));
process.exit(codice);
