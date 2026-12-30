// Banco di prova del pannello in Node (S02 dei salvataggi, 27/12/2026): il motore dei moduli (moduli.js, attese.js) e il
// catalogo (catalogo.js) veri, con più finestre, in tempo virtuale. Sono finti il kit (mai aperto), IndexedDB, i lucchetti,
// il canale fra le finestre, localStorage e il server dei dati del negozio (rotte e forme che gli adattatori leggono).
// Serve per i casi che a schermo dipendono dai millisecondi: chiusure durante un invio, letture che si sovrappongono,
// risposte perse, disco pieno. Lo usano attese-motore, attese-catalogo e attese-elenco (.test.mjs).
import { registerHooks } from 'node:module';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pagina } from './dom-minimo.mjs';

const BASE = new URL('../frontend/ishtar-lab/', import.meta.url).href;
const copia = v => (v === undefined ? undefined : structuredClone(v));

/* ───────────── Tempo virtuale ───────────── */

const INIZIO = Date.UTC(2026, 11, 27, 10, 0, 0);
export const tempo = { ora: INIZIO, n: 0, coda: new Map() };
Date.now = () => tempo.ora;
const metti = (f, ms, { ogni = null, viva = () => true } = {}) => {
  const id = ++tempo.n;
  tempo.coda.set(id, { id, quando: tempo.ora + Math.max(0, Number(ms) || 0), f, ogni, viva });
  return id;
};
export const dormi = ms => new Promise(r => metti(r, ms));
const calma = async (n = 12) => { for (let i = 0; i < n; i++) await new Promise(r => setImmediate(r)); };
// Fa passare `ms` millisecondi: i timer scattano in ordine, e fra l'uno e l'altro finiscono le promesse già risolte.
export async function avanza(ms) {
  const fine = tempo.ora + ms;
  await calma();
  for (;;) {
    let p = null;
    for (const x of tempo.coda.values()) if (x.quando <= fine && (!p || x.quando < p.quando || (x.quando === p.quando && x.id < p.id))) p = x;
    if (!p) break;
    tempo.ora = Math.max(tempo.ora, p.quando);
    if (p.ogni) p.quando = tempo.ora + p.ogni; else tempo.coda.delete(p.id);
    if (p.viva()) p.f();
    await calma(6);
  }
  tempo.ora = fine;
  await calma();
}

// Il risultato di una promessa del pannello, facendo passare il tempo finché arriva: aspettarla e basta fermerebbe la prova,
// perché nel banco il tempo passa solo con avanza().
export async function attendi(promessa, limite = 120000) {
  let fatto = null;
  Promise.resolve(promessa).then(v => { fatto = { v }; }, e => { fatto = { e }; });
  for (let passati = 0; !fatto; passati += 50) {
    if (passati > limite) throw Error(`niente risposta in ${limite / 1000} secondi`);
    await avanza(50);
  }
  if ('e' in fatto) throw fatto.e;
  return fatto.v;
}

/* ───────────── Cose comuni alle finestre dello stesso computer ───────────── */

export let disco, memoria, lucchetti, canali, finestre, avvisi, negozio;
let giro = 0;

// Un computer nuovo: disco vuoto, nessuna finestra, database di partenza. Da chiamare all'inizio di ogni prova.
export function nuovo() {
  for (const f of Object.values(finestre ?? {})) f.viva = false;
  tempo.coda.clear();
  tempo.ora = INIZIO + ++giro * 864e5;
  // Il disco: `guasto` fa fallire le scritture, `muto` non fa mai rispondere le letture.
  disco = { dati: new Map(), catena: Promise.resolve(), latenza: 2, guasto: null, illeggibile: null, muto: false, scritture: 0 };
  memoria = new Map([['ishtar:modalita-dati', 'reale']]);
  lucchetti = { tenuti: new Map(), fila: new Map() };
  canali = new Set();
  finestre = globalThis.__finestre = {};
  avvisi = [];
  negozio = new Negozio();
}

const eventoStorage = (altra, k, prima, v) => { const e = new Event('storage'); Object.assign(e, { key: k, oldValue: prima, newValue: v }); altra.window.dispatchEvent(e); };
const localStorageDi = f => ({
  getItem: k => memoria.get(k) ?? null,
  setItem(k, v) {
    const prima = memoria.get(k) ?? null, valore = String(v);
    memoria.set(k, valore);
    if (prima !== valore) for (const o of Object.values(finestre)) if (o !== f && o.viva) metti(() => eventoStorage(o, k, prima, valore), 1, { viva: () => o.viva });
  },
  removeItem: k => { memoria.delete(k); },
  key: i => [...memoria.keys()][i] ?? null,
  get length() { return memoria.size; },
});

function serviLucchetto(nome) {
  if (lucchetti.tenuti.has(nome)) return;
  const l = (lucchetti.fila.get(nome) || []).shift();
  if (!l) return;
  if (!l.finestra.viva) return serviLucchetto(nome);
  lucchetti.tenuti.set(nome, l);
  const libera = () => { if (lucchetti.tenuti.get(nome) === l) { lucchetti.tenuti.delete(nome); serviLucchetto(nome); } };
  Promise.resolve().then(() => l.lavoro({ name: nome, mode: 'exclusive' })).then(v => { libera(); l.si(v); }, e => { libera(); l.no(e); });
}
const locksDi = finestra => ({
  request(nome, opzioni, lavoro = opzioni) {
    return new Promise((si, no) => {
      if (!lucchetti.fila.has(nome)) lucchetti.fila.set(nome, []);
      lucchetti.fila.get(nome).push({ finestra, lavoro, si, no });
      Promise.resolve().then(() => serviLucchetto(nome));
    });
  },
  async query() { return { held: [...lucchetti.tenuti.keys()].map(name => ({ name, mode: 'exclusive' })), pending: [] }; },
});

// IndexedDB: transazioni una dopo l'altra, come nel browser. Una finestra chiusa a metà non riceve risposta e non chiede più
// niente (`viva`), ma ciò che aveva già chiesto al disco arriva.
function transazione(modo, viva = () => true) {
  if (!viva()) return { objectStore: () => ({ put() {}, delete() {}, getAll: () => ({}) }), commit() {} };
  const tx = { error: null }, lavori = [], letture = [];
  let partita = false;
  const parti = () => {
    if (partita) return;
    partita = true;
    const d = disco;
    d.catena = d.catena.then(async () => {
      if (d.muto && modo === 'readonly') return;
      await dormi(typeof d.latenza === 'function' ? d.latenza(modo) : d.latenza);
      const guasto = modo === 'readwrite' ? d.guasto : d.illeggibile;
      if (guasto) { tx.error = Object.assign(Error(guasto), { name: 'QuotaExceededError' }); Promise.resolve().then(() => viva() && tx.onabort?.()); return; }
      for (const f of lavori) f();
      if (modo === 'readwrite') d.scritture++;
      for (const l of letture) l.result = copia([...d.dati.values()]);
      Promise.resolve().then(() => viva() && tx.oncomplete?.());
    });
  };
  tx.objectStore = () => ({
    put: r => { const c = copia(r), d = disco; lavori.push(() => d.dati.set(c.chiave, c)); },
    delete: k => { const d = disco; lavori.push(() => d.dati.delete(k)); },
    getAll: () => { const l = {}; letture.push(l); return l; },
  });
  tx.commit = parti;
  Promise.resolve().then(parti);
  return tx;
}
const indexedDBDi = viva => ({ open() { const r = {}; Promise.resolve().then(() => { r.result = { objectStoreNames: { contains: () => true }, transaction: (_, modo) => transazione(modo, viva), close() {} }; if (viva()) r.onsuccess?.(); }); return r; } });

/* ───────────── Finestre ───────────── */

class Elemento extends EventTarget {
  constructor(tag = 'div') { super(); Object.assign(this, { tagName: tag, children: [], dataset: {}, attributi: {}, style: {}, hidden: false, isConnected: true, testo: '', html: '' }); this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false }; }
  append(...x) { this.children.push(...x); }
  insertBefore(x) { this.children.push(x); }
  remove() {} close() {} showModal() {} focus() {} toggleAttribute() {}
  get firstChild() { return this.children[0] ?? null; }
  get lastChild() { return this.children.at(-1) ?? null; }
  get firstElementChild() { return this.firstChild; }
  setAttribute(k, v) { this.attributi[k] = v; }
  getAttribute(k) { return this.attributi[k] ?? null; }
  hasAttribute(k) { return k in this.attributi; }
  querySelector() { return null; }
  querySelectorAll() { return []; }
  closest() { return null; }
  contains() { return false; }
  matches() { return false; }
  get textContent() { return this.testo; }
  set textContent(v) { this.testo = String(v); }
  get innerHTML() { return this.html; }
  set innerHTML(v) { this.html = String(v); }
}

// Stato di partenza del pannello: gli elenchi vuoti, come in un browser nuovo.
export const statoVuoto = () => ({
  products: [], customers: [], orders: [], drafts: [], returns: [], giftcards: [], discounts: [], stockists: [], deals: [], campaigns: [], automations: [],
  pages: [], settings: { store: 'N', currency: 'EUR', timeZone: 'Europe/Rome' }, staff: [], notices: [], log: [], tickets: [], apps: [], collections: [], reviews: [], expenses: [], invoices: [],
});

// Il kit, visto da fuori (sonda del 27/12): gli id dei prodotti che `products` non ha diventano quelli di un prodotto
// presente (sempre lo stesso), in collezioni, campagne, ordini, bozze, resi e recensioni; null resta null; senza prodotti non fa niente.
export function riparaCome(s) {
  const ids = (s.products || []).map(p => p.id);
  if (!ids.length) return;
  const di = id => (id == null || ids.includes(id) ? id : ids[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % ids.length]);
  for (const c of [...(s.collections || []), ...(s.campaigns || [])]) if (Array.isArray(c.products)) c.products = c.products.map(di);
  for (const o of [...(s.orders || []), ...(s.drafts || [])]) for (const l of o.lines || []) l.pid = di(l.pid);
  for (const r of [...(s.returns || []), ...(s.reviews || [])]) if ('pid' in r) r.pid = di(r.pid);
}

let contatore = 0;
const nomiUsati = new Set();
// Apre una finestra del pannello: `stato` è ciò che il kit ha salvato nel browser (di solito quello della finestra di prima).
export async function apri({ nome = `f${++contatore}`, stato = statoVuoto(), hash = '#/home', moduli = true, catalogo = false, lingua = null } = {}) {
  // Node tiene i moduli già caricati: un nome già usato darebbe quelli della finestra di prima.
  if (nomiUsati.has(nome)) throw Error(`nome di finestra già usato: ${nome}`);
  nomiUsati.add(nome);
  const f = finestre[nome] = { nome, viva: true, stato: copia(stato), ricariche: 0 };
  const w = f.window = new EventTarget(), viva = () => f.viva;
  const documento = Object.assign(new EventTarget(), {
    readyState: 'complete', visibilityState: 'visible', body: new Elemento('body'), documentElement: new Elemento('html'), activeElement: null,
    querySelector: () => null, querySelectorAll: () => [],
    createElement: tag => { const C = w.customElements.get(tag); return C ? new C(tag) : new Elemento(tag); },
  });
  documento.body.append = (...x) => { for (const e of x) { documento.body.children.push(e); e.connectedCallback?.(); } };
  const location = { hash, get href() { return `http://127.0.0.1:4273/ishtar-lab/${this.hash}`; }, reload() { f.ricariche++; } };
  class Canale extends EventTarget {
    constructor(n) { super(); this.n = n; this.finestra = f; canali.add(this); }
    postMessage(dati) { const x = copia(dati); for (const c of canali) if (c !== this && c.n === this.n) metti(() => { const e = new Event('message'); e.data = x; c.dispatchEvent(e); }, 1, { viva: () => c.finestra.viva }); }
  }
  const fetch = async (percorso, { method = 'GET', body } = {}) => {
    const mai = new Promise(() => {});
    if (!f.viva) return mai;
    let r;
    try { r = await negozio.rispondi(percorso, method, body === undefined ? undefined : JSON.parse(body), nome); } catch (e) { if (f.viva) throw e; return mai; }
    if (!f.viva) return mai;
    // `interrotta`: la risposta comincia e non finisce (true) o arriva tagliata (il pezzo di testo arrivato).
    const testo = async () => { if (r.interrotta === true) throw TypeError('network error'); return r.interrotta ?? JSON.stringify(r.corpo ?? {}); };
    return { ok: r.stato < 400, status: r.stato, text: testo, json: async () => JSON.parse(await testo()) };
  };
  Object.assign(w, {
    window: w, document: documento, location, navigator: { locks: locksDi(f), webdriver: true, storage: { persist: async () => true } }, localStorage: localStorageDi(f),
    history: { state: null, replaceState(_s, _t, dove) { if (String(dove).startsWith('#')) location.hash = dove; } },
    sessionStorage: { getItem: () => null, setItem() {} }, indexedDB: indexedDBDi(viva), BroadcastChannel: Canale, fetch, crypto: globalThis.crypto, confirm: () => true,
    setTimeout: (g, ms) => metti(g, ms, { viva }), clearTimeout: id => tempo.coda.delete(id), setInterval: (g, ms) => metti(g, ms, { ogni: ms, viva }), clearInterval: id => tempo.coda.delete(id),
    queueMicrotask: g => queueMicrotask(() => { if (f.viva) g(); }), MutationObserver: class { observe() {} disconnect() {} }, matchMedia: () => ({ matches: true, addEventListener() {} }),
    HTMLElement: Elemento, HTMLInputElement: Elemento, HashChangeEvent: Event, FormData: globalThis.FormData,
    customElements: { m: new Map(), get(n) { return this.m.get(n); }, define(n, c) { this.m.set(n, c); } }, IshtarRepairRefs: riparaCome, __ilFuso: 'Europe/Rome', ...(lingua ? { __ilLingua: lingua } : {}),
  });
  f.avviso = (testo, o) => { avvisi.push({ da: nome, testo: String(testo), errore: !!o?.warn, alle: tempo.ora }); };
  // Come il pannello: ogni cambio dello stato lo dice subito, nello stesso giro (moduli.js lo riconosce con `applicando`).
  f.cambia = g => { g(f.stato); w.dispatchEvent(new Event('ishtar:legacy-change')); };
  // Chiusura o crash: i lucchetti cadono, niente più timer, risposte o scritture nuove.
  f.chiudi = ({ crash = false } = {}) => {
    if (!crash) w.dispatchEvent(new Event('pagehide'));
    f.viva = false;
    for (const [n, l] of [...lucchetti.tenuti]) if (l.finestra === f) { lucchetti.tenuti.delete(n); serviLucchetto(n); }
  };
  const carica = percorso => import(`${BASE}${percorso}?f=${nome}`);
  if (catalogo) { await carica('catalogo/catalogo.js'); f.catalogo = w.IshtarCatalog; }
  if (moduli) { await carica('moduli/moduli.js'); f.moduli = w.IshtarModuli; }
  f.attese = await carica('moduli/attese.js');
  f.regole = await carica('moduli/attese.mjs');
  f.diario = f.attese.diario;
  return f;
}

// «Modifiche in attesa» della finestra «Origine dei dati», aperta davvero (attese-elenco.js) su una pagina minima.
export async function apriElenco(f) {
  const doc = pagina(), dialogo = doc.crea('dialog'), sezione = doc.crea('section'), chiudi = doc.crea('button');
  chiudi.attributi.set('class', 'il-close');
  sezione.hidden = true;
  dialogo.append(sezione, chiudi);
  doc.body.append(dialogo);
  Object.defineProperty(f.window.document, 'activeElement', { configurable: true, get: () => doc.activeElement });
  f.window.document.body = doc.body;
  (await import(`${BASE}moduli/attese-elenco.js?f=${f.nome}`)).sezioneAttese(sezione, f.moduli);
  const righeDi = altrove => sezione.querySelectorAll('li').filter(x => x.hasAttribute('data-altrove') === altrove);
  const leggi = x => ({
    titolo: x.querySelector('b').textContent, sotto: x.querySelector('small').textContent, testo: (x.querySelector('.il-attese__stato')?.textContent ?? '').trim(),
    campi: x.querySelectorAll('tr').slice(1).map(r => r.figli.map(c => c.textContent)), pulsanti: x.querySelectorAll('button').map(b => `${b.textContent}${b.disabled ? ' (spento)' : ''}`),
  });
  return {
    sezione, dialogo, chiudi, doc,
    titolo: () => (sezione.hidden ? null : sezione.querySelector('h3').textContent),
    esito: () => sezione.querySelector('.il-attese__esito').textContent,
    righe: () => righeDi(false).map(leggi),
    altrove: () => righeDi(true).map(leggi),
    pulsante: (testo, riga = 0) => righeDi(false)[riga]?.querySelectorAll('button').find(b => b.textContent === testo),
    fuoco: () => doc.activeElement.textContent || doc.activeElement.tag,
  };
}

const NOMI = ['window', 'document', 'location', 'history', 'navigator', 'localStorage', 'sessionStorage', 'indexedDB', 'BroadcastChannel', 'setTimeout', 'clearTimeout', 'setInterval',
  'clearInterval', 'queueMicrotask', 'fetch', 'MutationObserver', 'matchMedia', 'HTMLElement', 'customElements', 'HashChangeEvent', 'HTMLInputElement', 'confirm'];
const vuote = (...nomi) => () => nomi.map(n => `export const ${n} = () => {};`).join('\n');
const FINTI = {
  'assets/kit-BLRx7j0_.js': f => `const f = globalThis.__finestre[${JSON.stringify(f)}]; export const wt = f.stato; export const it = g => f.cambia(g); export const F = (a, b) => f.avviso(a, b); export const J = () => ({ jsx() {} });`,
  'assets/products-DkARKCT7.js': () => 'export default function () {}',
  'moduli/finestre.js': () => 'export const tieniTasti = d => d; export const installaTastiera = () => {};',
  'moduli/azioni-ordine.js': vuote('installaAzioniOrdine'), 'moduli/board-ordini.js': vuote('installaBoardOrdini'), 'moduli/board-resi.js': vuote('installaBoardResi'),
  'moduli/clienti-valore.js': vuote('installaClientiValore'), 'moduli/recensioni.js': vuote('installaRecensioni'), 'moduli/finanza.js': vuote('installaFinanza'), 'moduli/fatture.js': vuote('installaFatture'),
  'moduli/guardie.js': vuote('installaGuardie'), 'moduli/navigazione.js': vuote('installaNavigazione'), 'moduli/suoni.js': vuote('installaSuoni'), 'lingua/selettore.js': vuote('installaSelettoreLingua'),
  'branding-ui.mjs': () => '', 'catalogo/blocco.js': vuote('apriBlocco'),
  // «Importa ed esporta» riceve dal catalogo la sua funzione di salvataggio: la prova la usa come fanno scheda, CSV e blocchi.
  'catalogo/strumenti.js': f => `export const apriStrumenti = async (c, api) => { globalThis.__finestre[${JSON.stringify(f)}].api = api; }; export const scaricaEsito = () => {}, caricaFoto = () => {};`,
};
const finestraDi = url => /[?&]f=(\w+)/.exec(url ?? '')?.[1];
registerHooks({
  resolve(spec, ctx, next) {
    const f = finestraDi(ctx.parentURL);
    if (f && spec.startsWith('.')) { const u = new URL(spec, ctx.parentURL); u.search = `?f=${f}`; return { url: u.href, format: 'module', shortCircuit: true }; }
    return finestraDi(spec) ? { url: spec, format: 'module', shortCircuit: true } : next(spec, ctx);
  },
  load(url, ctx, next) {
    const f = finestraDi(url);
    if (!f) return next(url, ctx);
    const pulito = url.split('?')[0], nome = pulito.slice(BASE.length);
    if (FINTI[nome]) return { format: 'module', source: FINTI[nome](f), shortCircuit: true };
    if (nome.startsWith('assets/')) throw Error(`il banco non apre ${nome}`);
    const testo = fs.readFileSync(fileURLToPath(pulito), 'utf8').replaceAll('globalThis', 'window');
    const nomi = NOMI.filter(n => n === 'window' || !new RegExp(`(?:const|let|var|function|class)\\s+${n}\\b`).test(testo));
    return { format: 'module', source: `const { ${nomi.join(', ')} } = globalThis.__finestre[${JSON.stringify(f)}].window;${testo}`, shortCircuit: true };
  },
});

/* ───────────── Server dei dati del negozio, finto e con memoria ───────────── */

const quando = () => new Date(tempo.ora).toISOString();
export const cliente = (id, nome, x = {}) => ({ id, nome, cognome: 'Prova', email: `${nome.toLowerCase()}@prova.test`, telefono: null, citta: null, creato_il: '2026-11-02T10:00:00Z', newsletter: false, note: '', rivenditore: false, gruppi: [], ...x });
export const ordine = (id, numero, x = {}) => ({
  id, numero, canale: 'online', annullato: false, creato_il: '2026-12-20T10:00:00Z', pagamento: 'captured', evasione: 'not_fulfilled', cliente: null,
  righe: [{ id: `r_${id}`, sku: 'P1', titolo: 'Prodotto p1', quantita: 1, prezzo: 50, pieno: 50, pagato: 50 }], importi: { spedizione: 0 }, consegna: [{ nome: 'Corriere' }],
  cronologia: [{ quando: '2026-12-20T10:00:00Z', titolo: 'Ordine creato' }], richieste: [], ordini: [{ id }], pagamenti: [], ...x,
});
export const prodotto = (id, x = {}) => ({ id, name: `Prodotto ${id}`, sku: id.toUpperCase(), category: 'Abiti', price: 10, cost: 4, stock: 5, incoming: 0, reorder: 3, status: 'active', photos: [], ...x });
export const bozza = (id, numero, x = {}) => ({ id, numero, creata_il: '2026-12-20T10:00:00Z', cliente_id: null, email: 'a@prova.test', ha_indirizzo: true, righe: [{ id: `r_${id}`, sku: 'P1', titolo: 'Prodotto p1', quantita: 1, prezzo: 50 }], note: '', ...x });

// `guasto(riga)`: { stato, messaggio, prima: true } non scrive e rifiuta; { stato, dopo: true } scrive e poi risponde male; stato 0
// = rete caduta. `ritardo(riga)`: millisecondi prima che il server legga o scriva (la risposta è la fotografia di quel
// momento); `ritorno(riga)`: millisecondi prima che la risposta arrivi.
export class Negozio {
  constructor() {
    Object.assign(this, { clienti: [], ordini: [], bozze: [], resi: [], carte: [], codici: [], pagine: [], recensioni: [], prodotti: [prodotto('p1')], spese: [], rivenditori: [], trattative: [], avvisi: [], collezioni: [], campagne: [], richieste: [], fonti: [], negozio: { nome: 'N', valuta: 'EUR', fuso: 'Europe/Rome', prezzi_con_iva: true }, cassa: { mancanti: [], prodotti: [] } });
    Object.assign(this, { scritture: [], letture: [], movimenti: new Set(), n: 0, spento: false, ritardo: () => 5, ritorno: () => 5, guasto: () => null });
  }
  // Scritture arrivate, in una riga ciascuna: «POST clienti/cus_1 {"note":"x"}»; con `via` solo quelle di quel percorso.
  scritte(via) { return this.scritture.filter(r => !via || r.via.includes(via)).map(r => `${r.metodo} ${r.via.replace(/^\/api\/(m\/)?/, '')} ${JSON.stringify(r.corpo ?? {})}`); }
  async rispondi(percorso, metodo, corpo, da) {
    const riga = { metodo, via: percorso.split('?')[0], corpo, da, alle: tempo.ora };
    (metodo === 'GET' ? this.letture : this.scritture).push(riga);
    await dormi(this.ritardo(riga));
    const g = this.spento ? { stato: 502, messaggio: 'server dei dati spento' } : this.guasto(riga);
    const r = g && !g.dopo && !g.interrotta ? { stato: g.stato, corpo: { message: g.messaggio ?? 'errore', ...g.dati } } : this.esegui(riga.via, metodo, corpo);
    const esito = copia(g?.dopo ? { stato: g.stato, corpo: { message: g.messaggio ?? 'errore' } } : g?.interrotta ? { ...r, interrotta: g.interrotta } : r);
    riga.stato = esito.stato;
    await dormi(this.ritorno(riga));
    if (esito.stato === 0) throw TypeError('Failed to fetch');
    return esito;
  }
  esegui(via, metodo, corpo = {}) {
    const ok = (c = {}) => ({ stato: 200, corpo: c }), no = (stato, message, dati = {}) => ({ stato, corpo: { message, ...dati } });
    const p = via.replace(/^\/api\/(m\/)?/, '').split('/').map(decodeURIComponent), [a, b, c, d] = p, leggi = metodo === 'GET';
    const nuovoId = pre => `${pre}_${++this.n}`, di = (elenco, id) => elenco.find(x => x.id === id);
    const togli = (nome, id) => { this[nome] = this[nome].filter(x => x.id !== id); return ok(); };
    const testo = v => (typeof v === 'string' ? v.trim() : v);
    if (a === 'catalogo' && p.length === 1) return leggi ? ok({ products: this.prodotti, fields: [], categories: [{ name: 'Abiti' }] }) : this.salvaProdotto(corpo, ok, no);
    if (a === 'clienti') {
      if (!b) { if (leggi) return ok({ clienti: this.clienti, conteggio: this.clienti.length }); const x = { ...cliente(nuovoId('cus'), corpo.nome || 'x'), ...corpo }; this.clienti.push(x); return ok({ id: x.id }); }
      const x = di(this.clienti, b);
      if (!x) return no(404, 'Cliente non trovato');
      if (leggi) return ok({ cliente: x, indirizzi: x.indirizzi ?? [] });
      if (metodo === 'DELETE') return togli('clienti', b);
      for (const [k, v] of Object.entries(corpo)) x[k] = k === 'email' ? testo(v).toLowerCase() : testo(v);
      return ok({ id: b });
    }
    if (a === 'ordini') {
      if (!b) return ok({ ordini: this.ordini });
      if (b === 'bozze') {
        if (!c) { if (leggi) return ok({ bozze: this.bozze }); const x = bozza(nuovoId('ord'), 900 + this.n, { cliente_id: corpo.cliente_id }); this.bozze.push(x); return ok({ id: x.id, numero: x.numero }); }
        const x = di(this.bozze, c);
        if (!x) return no(404, 'Bozza non trovata');
        this.bozze = this.bozze.filter(y => y !== x);
        if (d === 'conferma') this.ordini.push(ordine(x.id, x.numero, { cliente: x.cliente_id ? { id: x.cliente_id } : null, pagamento: 'not_paid' }));
        return ok({ id: x.id });
      }
      if (b === 'resi') { if (!c && leggi) return ok({ resi: this.resi }); return no(404, 'reso finto assente'); }
      const o = di(this.ordini, b);
      if (!o) return no(404, 'Ordine non trovato');
      if (!c) return ok({ ordine: o });
      const scala = ['not_fulfilled', 'fulfilled', 'shipped', 'delivered'];
      if (c === 'avanza') { o.evasione = scala[scala.indexOf(o.evasione) + 1]; o.cronologia = [{ quando: quando(), titolo: 'Preparato' }, ...o.cronologia]; return ok(); }
      if (c === 'incassa') { o.pagamento = 'captured'; return ok(); }
      if (c === 'annulla') { o.annullato = true; return ok(); }
    }
    if (a === 'cassa') {
      if (!b) return ok(this.cassa);
      if (!c) { const o = ordine(nuovoId('ord'), 500 + this.n, { canale: 'cassa', evasione: 'delivered', corpo }); this.ordini.push(o); return ok({ vendita: { id: o.id } }); }
      if (d === 'annulla') { di(this.ordini, c).annullato = true; return ok(); }
    }
    if (a === 'carte-regalo') {
      if (!b) { if (leggi) return ok({ carte: this.carte, conteggio: this.carte.length }); const x = { id: nuovoId('gc'), codice: 'XXXX1234', importo_iniziale: corpo.importo, saldo: corpo.importo, destinatario_email: corpo.destinatario_email, creata_il: quando(), stato: 'attiva' }; this.carte.push(x); return ok({ carta: x }); }
      if (c === 'movimenti') { di(this.carte, b).saldo += corpo.importo; return ok(); }
      if (c === 'annulla') { Object.assign(di(this.carte, b), { stato: 'annullata', saldo: 0 }); return ok(); }
    }
    if (a === 'sconti') {
      if (!c) { if (leggi) return ok({ codici: this.codici, conteggio: this.codici.length }); const x = { id: nuovoId('disc'), stato: 'attivo', usi: 0, creato_il: quando(), ...corpo }; this.codici.push(x); return ok({ codice: x }); }
      const x = di(this.codici, c);
      if (!x) return no(404, 'Codice non trovato');
      if (leggi) return ok({ codice: x });
      if (metodo === 'DELETE') return togli('codici', c);
      Object.assign(x, d === 'stato' ? { stato: corpo.attivo ? 'attivo' : 'sospeso' } : corpo);
      return ok({ codice: x });
    }
    if (a === 'negozio-online') {
      if (!b) return ok({ pagine: this.pagine });
      if (!c) { const x = { id: nuovoId('pag'), ...corpo, updated_at: quando() }; this.pagine.push(x); return ok({ pagina: x }); }
      Object.assign(di(this.pagine, c), corpo, { updated_at: quando() });
      return ok();
    }
    if (a === 'recensioni') {
      if (!b) return ok({ recensioni: this.recensioni });
      if (metodo === 'DELETE') return togli('recensioni', b);
      const x = di(this.recensioni, b);
      if (c === 'stato') Object.assign(x, { stato: corpo.stato, pubblicata_il: quando() });
      if (c === 'risposta') Object.assign(x, { risposta: testo(corpo.testo), risposta_il: quando() });
      return ok();
    }
    if (a === 'spese') {
      if (!b) { if (leggi) return ok({ spese: this.spese }); const spesa = { id: nuovoId('sp'), creata_il: quando(), ...corpo }; this.spese.push(spesa); return ok({ spesa }); }
      if (metodo === 'DELETE') return togli('spese', b);
      Object.assign(di(this.spese, b), corpo);
      return ok();
    }
    if (a === 'avvisi') { if (b === 'preferenze') { if (!leggi) for (const x of this.fonti) x.attiva = !corpo.disattivate.includes(x.id); return ok({ fonti: this.fonti }); } if (b === 'letti') { for (const x of this.avvisi) if (corpo.chiavi.includes(x.chiave)) x.letto = true; return ok(); } return ok({ avvisi: this.avvisi }); }
    if (a === 'catalogo' && b === 'collezioni') {
      const forma = x => ({ ...(('titolo' in x) ? { titolo: testo(x.titolo) } : {}), ...(('descrizione' in x) ? { descrizione: x.descrizione } : {}), ...(('visibile' in x) ? { visibile: x.visibile } : {}), ...(x.prodotti ? { prodotti: x.prodotti.map(id => ({ id })) } : {}) });
      if (!c) { if (leggi) return ok({ collezioni: this.collezioni }); const x = { id: nuovoId('pcol'), prodotti: [], ...forma(corpo) }; this.collezioni.push(x); return ok({ collezione: x }); }
      Object.assign(di(this.collezioni, c), forma(corpo));
      return ok();
    }
    if (a === 'marketing') {
      if (b === 'automazioni') return ok({ automazioni: [] });
      if (!c && leggi) return ok({ campagne: this.campagne });
      if (!c || d === 'duplica') { const { fine_il, ...copiata } = c ? di(this.campagne, c) : {}, x = { ...copiata, ...corpo, id: nuovoId('cmp'), stato: 'bozza', created_at: quando(), ...(c ? { nome: `${copiata.nome} (copy)` } : {}) }; this.campagne.push(x); return ok({ campagna: x }); }
      const x = di(this.campagne, c);
      if (d === 'offerta') Object.assign(x, corpo);
      if (d === 'invia') Object.assign(x, { stato: 'in_invio', avviata_il: quando() });
      return ok({ campagna: x });
    }
    if (a === 'impostazioni') { if (b === 'app') return ok({ app: [] }); if (!leggi) Object.assign(this.negozio, corpo); return ok({ negozio: this.negozio }); }
    if (a === 'team') return ok({ io: 'u1', collaboratori: [{ id: 'u1', email: 'io@prova.test', created_at: '2026-01-01' }], inviti: [], ruoli: [] });
    if (a === 'ingrosso' && b === 'rivenditori') {
      if (!c) { if (leggi) return ok({ rivenditori: this.rivenditori, conteggio: this.rivenditori.length }); const x = { id: nuovoId('riv'), created_at: quando(), ...corpo }; this.rivenditori.push(x); return ok({ rivenditore: x }); }
      Object.assign(di(this.rivenditori, c), corpo);
      return ok();
    }
    if (a === 'ingrosso' && b === 'trattative') { if (!c) return ok({ trattative: this.trattative }); const x = di(this.trattative, c); Object.assign(x, d === 'sposta' ? { fase: corpo.fase } : corpo); return ok(); }
    if (a === 'registro') return ok({ voci: [] });
    if (a === 'backup') return ok({ salvato: 'copia-di-prova.json' });
    if (a === 'assistenza') { if (leggi) return ok({ richieste: this.richieste }); if (!c) { const x = { id: nuovoId('ric'), aperta_il: quando(), stato: 'aperta', ...corpo }; this.richieste.unshift(x); return ok({ richiesta: x }); } if (d === 'stato') { di(this.richieste, c).stato = corpo.stato; return ok(); } }
    if (a === 'fatture') return ok({ fatture: [] });
    return no(404, `rotta finta assente: ${metodo} ${via}`);
  }
  // Le regole del salvataggio vero (salvataggio.ts, movimenti.ts): un campo si scrive solo se il valore attuale è fra quelli di
  // partenza, una variazione già ricevuta non conta due volte, le scorte non scendono sotto zero e la merce in arrivo nemmeno (in ordine:
  // «Ricevi» prima di «Ordina» è un conflitto).
  salvaProdotto(corpo, ok, no) {
    if (corpo.product) { const p = prodotto(`n${++this.n}`, corpo.product); this.prodotti.push(p); return ok({ product: p }); }
    const m = corpo.modifica, p = this.prodotti.find(x => x.id === m?.id), ug = (x, y) => JSON.stringify(x ?? '') === JSON.stringify(y ?? '');
    if (!p) return no(400, 'Il prodotto non esiste.');
    const campi = Object.entries(m.campi || {}), nuovi = (m.movimenti || []).filter(x => !this.movimenti.has(x.id));
    const conflitti = campi.filter(([k, v]) => !ug(p[k], v.dopo) && !v.prima.some(x => ug(x, p[k]))).map(([campo]) => ({ campo, attuale: p[campo] }));
    if (conflitti.length) return no(412, `Modifica non salvata: ${conflitti.map(x => x.campo).join(', ')} cambiato altrove.`, { conflitti });
    if (campi.some(([k, v]) => k === 'price' && !(v.dopo > 0))) return no(400, 'Il prezzo deve essere più di zero.');
    if (p.stock + nuovi.reduce((s, x) => s + x.differenza, 0) < 0) return no(400, 'Le scorte non possono scendere sotto zero.', { code: 'scorte' });
    let inArrivo = p.incoming ?? 0;
    for (const x of nuovi) {
      if (inArrivo + x.in_arrivo < 0) return no(412, `Le unità in arrivo sono state cambiate altrove: ora sono ${inArrivo}`, { conflitti: [{ campo: 'incoming', attuale: inArrivo }] });
      inArrivo += x.in_arrivo;
    }
    for (const [k, v] of campi) p[k] = v.dopo;
    for (const x of nuovi) { this.movimenti.add(x.id); p.stock += x.differenza; p.incoming += x.in_arrivo; }
    return ok({ product: p });
  }
}

/* ───────────── Attrezzi delle prove ───────────── */

export const nota = (f, id, testo) => f.cambia(s => { s.customers = s.customers.map(c => (c.id === id ? { ...c, note: testo } : c)); });
export const notaDi = (f, id) => f.stato.customers.find(c => c.id === id)?.note;
// Record sul disco e in memoria di una finestra, in forma breve: [elenco, operazione, stato].
const breve = r => [r.elenco, r.operazione ?? 'coda', r.stato];
export const sulDisco = () => [...disco.dati.values()].map(breve);
export const inMemoria = f => [...f.diario.registri.values()].map(breve);
// Righe che il titolare vede in «Origine dei dati».
export const righe = f => f.regole.daMostrare(f.diario.registri, f.attese.FINESTRA);
export const avvisiDi = f => avvisi.filter(a => a.da === f.nome).map(a => a.testo);

process.on('unhandledRejection', e => { throw e; });
