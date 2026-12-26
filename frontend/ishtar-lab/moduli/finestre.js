// Finestre del pannello e tastiera.
import { prossimo, scegliStrato, fermateTab, descritto } from './finestre.mjs';
import { t } from '../lingua/lingua.mjs';

// Una finestra aperta sopra una scheda laterale del pannello (ticket 23 e 24): senza questo Esc e Tab li prende anche la
// scheda sotto, che si chiude al posto della finestra o le toglie il fuoco. Esc continua a chiudere la finestra: lo fa il
// browser, non il tasto.
export const tieniTasti = d => { d.addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Tab') e.stopPropagation(); }); return d; };

// ——— Tastiera nelle finestre del bundle (piani, ticket 07, UX-05, 26/12/2026) ———
// Il bundle non si tocca: qui si aggiunge solo comportamento, niente aspetto. Regole pure in finestre.mjs.
// 1. Le finestre che si dichiarano modali (scheda laterale, «Nuovo codice», ricerca rapida) tengono il Tab: dall'ultimo
//    elemento si torna al primo e, con Maiusc+Tab, dal primo all'ultimo. Le finestre native (<dialog> aperte con
//    showModal) le tiene già il browser e restano fuori.
// 2. Il menu «Nuovo» chiuso con Esc rimette il fuoco sul pulsante che l'ha aperto; il pulsante dice se il menu è aperto.
// 3. Un campo segnato come sbagliato (classe is-bad del bundle) lo dice anche all'albero di accessibilità: aria-invalid e,
//    se c'è, il messaggio sotto il campo come descrizione.
// 4. «Vai al contenuto» porta il fuoco nel contenuto della pagina (#main, come voleva il bundle): prima cambiava
//    l'indirizzo in #main e il pannello, che legge le pagine dall'indirizzo, apriva la Dashboard.
// 5. L'elenco dei risultati della ricerca rapida ha un nome per i lettori di schermo.
// 6. Una finestra modale del bundle chiusa senza Esc (per esempio dopo «Crea codice») lasciava il fuoco nel vuoto: torna
//    sull'elemento che lo aveva prima che la finestra si aprisse, se c'è ancora. Con Esc ci pensa già il bundle.
const MODALI = '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]';
const RAGGIUNGIBILI = 'a[href], area[href], button, input, select, textarea, iframe, summary, [contenteditable=""], [contenteditable="true"], [tabindex]';
const MENU = '[role="menu"]';
const visibile = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible';

function raggiungibili(strato) {
  const tutti = [...strato.querySelectorAll(RAGGIUNGIBILI)]
    .filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert]') && !(el.tagName === 'INPUT' && el.type === 'hidden') && visibile(el));
  const fermate = fermateTab(tutti.map(el => ({ gruppo: el.tagName === 'INPUT' && el.type === 'radio' && el.name ? el.name : null, scelto: el.checked })));
  return tutti.filter((_, i) => fermate[i]);
}

function stratoAttivo() {
  if (document.querySelector('dialog:modal')) return null;
  const strati = [...document.querySelectorAll(MODALI)], a = document.activeElement;
  const i = scegliStrato(strati.map(s => ({ visibile: visibile(s), conFuoco: s.contains(a) })));
  return i >= 0 ? strati[i] : null;
}

let ultimoTab = 0, indietro = false;
function alTab(e) {
  if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey) return;
  ultimoTab = performance.now(); indietro = e.shiftKey;
  const strato = stratoAttivo();
  if (!strato) return;
  const elenco = raggiungibili(strato), a = document.activeElement;
  let i = elenco.indexOf(a);
  // Fuoco su qualcosa dentro la finestra che il Tab non raggiunge (la finestra stessa, un titolo): se c'è un elemento
  // dopo (o prima, all'indietro) ci va il browser; altrimenti si gira dall'altro capo.
  if (i < 0 && a && a !== strato && strato.contains(a)) {
    const j = elenco.findIndex(el => a.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
    if (e.shiftKey ? (j === -1 ? elenco.length > 0 : j > 0) : j >= 0) return;
  }
  const k = prossimo(elenco.length, i, e.shiftKey);
  if (k === null) return;
  e.preventDefault();
  (k < 0 ? strato : elenco[k]).focus();
}

// Riparo: se dopo un Tab il fuoco finisce comunque fuori dalla finestra modale (un elemento che il browser raggiunge e
// l'elenco no), torna dentro dal capo giusto. Intanto si tengono gli ultimi elementi col fuoco (punto 6): una finestra
// aperta da dentro un'altra (una scheda) torna al pulsante nella scheda, non alla pagina dietro.
const storia = [];
function alFuoco(e) {
  if (e.target instanceof Element && e.target !== document.body && storia.at(-1) !== e.target) { storia.push(e.target); if (storia.length > 20) storia.shift(); }
  if (performance.now() - ultimoTab > 400) return;
  const strato = stratoAttivo();
  if (!strato || strato.contains(e.target)) return;
  const elenco = raggiungibili(strato);
  (elenco.length ? elenco[indietro ? elenco.length - 1 : 0] : strato).focus();
}

let apertoDa = null, rientro = null;
function segnaMenu(e) {
  const p = e.target.closest?.('[aria-haspopup="menu"], [aria-haspopup="true"]');
  if (p) apertoDa = p;
  if (e.type === 'keydown' && e.key === 'Escape' && document.activeElement?.closest(MENU)) rientro = apertoDa;
}

function allineaMenu() {
  const aperto = [...document.querySelectorAll(MENU)].some(visibile);
  for (const b of document.querySelectorAll('[aria-haspopup="menu"]')) {
    const v = aperto && b === apertoDa ? 'true' : 'false';
    if (b.getAttribute('aria-expanded') !== v) b.setAttribute('aria-expanded', v);
  }
  if (!aperto && rientro) {
    const a = document.activeElement;
    if ((!a || a === document.body || !a.isConnected) && rientro.isConnected && visibile(rientro)) rientro.focus();
    rientro = null;
  }
}

const segnati = new Map(); // campo → id del messaggio aggiunto a aria-describedby (null se il campo non ne ha)
let contaErrori = 0;
function allineaErrori() {
  const ora = new Set();
  for (const c of document.querySelectorAll('input.is-bad, select.is-bad, textarea.is-bad')) {
    if (!segnati.has(c) && c.hasAttribute('aria-invalid')) continue; // lo dice già il suo modulo (offerte, magazzino, salute)
    ora.add(c);
    const msg = c.closest('.field')?.querySelector('small.bad');
    if (msg && !msg.id) msg.id = `il-errore-${++contaErrori}`;
    const prima = segnati.get(c) ?? null, id = msg?.id ?? null;
    if (c.getAttribute('aria-invalid') !== 'true') c.setAttribute('aria-invalid', 'true');
    if (prima !== id) {
      let d = c.getAttribute('aria-describedby');
      if (prima) d = descritto(d, prima, false);
      if (id) d = descritto(d, id, true);
      if (d) c.setAttribute('aria-describedby', d); else c.removeAttribute('aria-describedby');
    }
    segnati.set(c, id);
  }
  for (const [c, id] of segnati) {
    if (ora.has(c)) continue;
    if (c.isConnected) {
      c.removeAttribute('aria-invalid');
      const d = id ? descritto(c.getAttribute('aria-describedby'), id, false) : c.getAttribute('aria-describedby');
      if (d) c.setAttribute('aria-describedby', d); else c.removeAttribute('aria-describedby');
    }
    segnati.delete(c);
  }
}

function alSalto(e) {
  const a = e.target.closest?.('a.skip');
  if (!a || e.button > 0) return;
  const dove = document.getElementById('main');
  if (!dove) return;
  e.preventDefault();
  if (!dove.hasAttribute('tabindex')) { dove.setAttribute('tabindex', '-1'); dove.setAttribute('data-il-salto', ''); }
  dove.focus({ preventScroll: true });
  dove.scrollIntoView({ block: 'start' });
}

const ritorni = new Map(); // finestra modale aperta → elemento che aveva il fuoco prima
function allineaStrati() {
  const ora = new Set(document.querySelectorAll(MODALI));
  for (const st of ora) if (!ritorni.has(st)) ritorni.set(st, storia.findLast(el => el.isConnected && !st.contains(el)) ?? null);
  for (const [st, el] of ritorni) {
    if (ora.has(st)) continue;
    ritorni.delete(st);
    const a = document.activeElement;
    if ((!a || a === document.body || !a.isConnected) && el?.isConnected && visibile(el) && !document.querySelector('dialog:modal')) el.focus();
  }
}

function allineaNomi() {
  for (const l of document.querySelectorAll('.finder [role="listbox"]:not([aria-label]):not([aria-labelledby])')) l.setAttribute('aria-label', t('Risultati della ricerca'));
}

let installata = false;
export function installaTastiera() {
  if (installata) return;
  installata = true;
  window.addEventListener('keydown', alTab, true);
  document.addEventListener('focusin', alFuoco, true);
  for (const tipo of ['pointerdown', 'keydown']) document.addEventListener(tipo, segnaMenu, true);
  document.addEventListener('click', alSalto, true);
  let atteso = false;
  const allinea = () => { atteso = false; allineaErrori(); allineaMenu(); allineaStrati(); allineaNomi(); };
  new MutationObserver(() => { if (!atteso) { atteso = true; queueMicrotask(allinea); } })
    .observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  allinea();
}
