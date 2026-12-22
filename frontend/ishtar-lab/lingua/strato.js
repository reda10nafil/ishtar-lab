// Strato delle lingue per il pannello originale (fase 2, 21/12/2026). Caricato da index.html prima dell'index, quindi
// prima del primo disegno di React. In italiano avvolge jsx/jsxs del runtime del kit (J()) e traduce, con tr():
// - i figli di testo degli elementi e gli attributi placeholder, aria-label, title, data-tip;
// - le proprietà title, label, sub, placeholder dei componenti (così il titolo diviso in lettere si traduce intero).
// React tiene i suoi nodi: i contatori continuano ad aggiornarsi. In inglese non tocca nulla.
// Prove che hanno deciso la forma: tools/prove-schermo/prova-lingua-runtime.js e prova-lingua-decisioni.js (ticket 02).
// - <option> senza value: il valore resta il testo inglese, così la logica della pagina non cambia.
// - Guardia: i testi scritti da persone (nomi, città, etichette, codici, note…) non si traducono mai, anche se
//   coincidono con una voce del dizionario (un cliente «All», una città «Store»).
// - Titolo della scheda del browser: scritto da un effetto del bundle, si traduce quando cambia.
import { J, wt as stato } from '../assets/kit-BLRx7j0_.js';
import { lingua, locale, traduciDaInglese, t, tr, mancanti, salvaLingua, CHIAVE, NOMI, dizionari } from './lingua.mjs';
import { costruisciGuardia } from './guardia.mjs';

let guardia = new Set();
let sporca = true;
function ricostruisci() {
  guardia = costruisciGuardia(stato);
  sporca = false;
}
const protetto = s => { if (sporca) ricostruisci(); return guardia.has(s) || guardia.has(s.trim()); };
const trPannello = s => traduciDaInglese(s, protetto);
const trFigli = c => (Array.isArray(c) ? c.map(trFigli) : typeof c === 'string' ? trPannello(c) : c);
// Contesto per classe: lo stesso testo inglese può volere due forme. Nei chip dei filtri il plurale («Packed» →
// «Preparati»; nelle pillole del singolo ordine «Preparato»), nel distintivo di un'app il singolare («Installed» →
// «Installata»; nella scheda «Installate»). Se il dizionario ha «<testo> (<contesto>)», in quegli elementi vale quella.
const CONTESTI = [[/(^|\s)chip(\s|$)/, 'filter'], [/(^|\s)installed(\s|$)/, 'badge']];
// La voce di contesto vale anche se lo stesso testo è un dato altrove (la demo ha una pagina del negozio «Stockists»,
// il chip dei clienti è un'etichetta): le voci «(filter)» e «(badge)» esistono solo per etichette dell'interfaccia.
const trContesto = (c, ctx) => {
  if (Array.isArray(c)) return c.map(x => trContesto(x, ctx));
  if (typeof c !== 'string') return trFigli(c);
  const k = `${c.trim()} (${ctx})`;
  return dizionari.IT.has(k) ? c.replace(c.trim(), dizionari.IT.get(k)) : trFigli(c);
};

// data-label: etichette delle tabelle impilate sul telefono (CSS content: attr(data-label)).
const ATTRIBUTI = ['placeholder', 'aria-label', 'title', 'data-tip', 'alt', 'data-label'];
// Proprietà di testo dei componenti del kit (contate nei bundle); `name` no: è il nome dell'icona o della persona.
const PROPRIETA = ['title', 'label', 'sub', 'placeholder', 'body', 'hint', 'valueLabel', 'compareLabel'];
// «sub» è il sottotitolo nelle testate ma l'id della scheda nelle pagine (z({sub:'people', params})) e nella barra
// delle schede ({page, sub}): un id tradotto («people» → «persone») aprirebbe la scheda sbagliata. Gli id sono parole
// minuscole senza spazi; i sottotitoli no.
const eIdScheda = p => 'page' in p || 'params' in p || /^[a-z0-9-]+$/.test(p.sub);

function avvolgi(originale) {
  return function (type, props, key) {
    if (props && typeof props === 'object') {
      let p = props;
      let copiato = false;
      const imposta = (k, v) => { if (v !== p[k]) { if (!copiato) { p = { ...p }; copiato = true; } p[k] = v; } };
      if (typeof type === 'string') {
        if (type === 'option' && !('value' in p) && typeof p.children === 'string') imposta('value', p.children);
        // data-il-chiave: il bundle indica quale voce usare quando lo stesso testo inglese ha due traduzioni
        // («New» pulsante → «Nuovo», «New» segmento → «Nuovi»). Non passa dalla guardia: è testo dell'interfaccia.
        const chiaveIl = p['data-il-chiave'];
        if (typeof chiaveIl === 'string' && typeof p.children === 'string') {
          const v = traduciDaInglese(chiaveIl, () => false);
          if (v !== chiaveIl) imposta('children', v);
        } else if ('children' in p && type !== 'style' && type !== 'script') {
          const ctx = CONTESTI.find(([re]) => re.test(p.className || ''))?.[1];
          imposta('children', ctx ? trContesto(p.children, ctx) : trFigli(p.children));
        }
        for (const k of ATTRIBUTI) if (typeof p[k] === 'string') imposta(k, trPannello(p[k]));
      } else {
        // Con `page` la proprietà `sub` è l'id della scheda aperta (barra delle schede: {page:'customers', sub:'people'}),
        // non un sottotitolo: tradurla farebbe perdere la scheda.
        for (const k of PROPRIETA) if (typeof p[k] === 'string' && !(k === 'sub' && eIdScheda(p))) imposta(k, trPannello(p[k]));
        if (typeof p.children === 'string' || Array.isArray(p.children)) imposta('children', trFigli(p.children));
      }
      props = p;
    }
    return originale.call(this, type, props, key);
  };
}

function traduciTitolo() {
  const el = document.querySelector('head > title');
  if (!el) return;
  const fai = () => { const n = trPannello(document.title); if (n !== document.title) document.title = n; };
  fai();
  new MutationObserver(fai).observe(el, { childList: true, characterData: true, subtree: true });
}

function traduciPagina() {
  const salta = document.querySelector('a.skip');
  if (salta) salta.textContent = tr('Skip to content');
}

window.addEventListener('ishtar:legacy-change', () => { sporca = true; });

if (lingua() === 'it') {
  const rt = J();
  rt.jsx = avvolgi(rt.jsx);
  rt.jsxs = avvolgi(rt.jsxs);
  traduciTitolo();
  traduciPagina();
}

function imposta(valore) {
  let archivio = null;
  try { archivio = window.localStorage; } catch { archivio = null; }
  if (!salvaLingua(archivio, valore)) return false;
  location.reload();
  return true;
}

window.IshtarLingua = { lingua, locale, t, tr: trPannello, imposta, mancanti, protetto, chiave: CHIAVE, nomi: NOMI };
// Per le poche righe dei bundle che confrontano testi (ricerca rapida ⌘K): in inglese restituisce il testo.
globalThis.IshtarTr = s => (lingua() === 'it' ? trPannello(s) : s);
