// Navigazione del pannello dopo l'aggiunta del gruppo Money (fase 1 del rifacimento, 21/12/2026).
// - I vecchi indirizzi #/analytics/finance e #/analytics/invoices portano alle pagine vere (anche da segnalibri).
// - Il menu laterale scorre da solo fino alla voce corrente quando questa resta sotto la sfumatura (con le sottovoci
//   aperte il menu è più alto dello schermo, per esempio a 1280×800).
// - Il foglio «More» del telefono si chiude se la finestra torna larga: altrimenti restava aperto con lo sfondo sfocato.
import { Kt as menoMovimento } from '../assets/kit-BLRx7j0_.js';
import { indirizzoNuovo, scorrimentoMenu } from './navigazione.mjs';
// Lingue (fase 2): in italiano lo strato legge «Close» del pannello come «Chiudi»; il pulsante si cerca in tutte e due.
import { tr } from '../lingua/lingua.mjs';

function reindirizza() {
  const nuovo = indirizzoNuovo(location.hash);
  if (nuovo) location.replace(`${location.pathname}${location.search}${nuovo}`);
}

// Distanza dal bordo alto del contenuto del menu. offsetTop non risente delle animazioni d'entrata (trasformazioni),
// che spostano getBoundingClientRect mentre il menu compare.
function inAlto(el, nav) {
  let y = 0;
  let x = el;
  for (; x && x !== nav; x = x.offsetParent) y += x.offsetTop;
  return x === nav ? y : el.getBoundingClientRect().top - nav.getBoundingClientRect().top + nav.scrollTop;
}

// minimo: vedi scorrimentoMenu. Se la pagina aperta non è nel menu che scorre (Settings, Help in fondo) il menu torna su.
function voceInVista(minimo = false) {
  const nav = document.querySelector('.side .snav');
  if (!nav?.clientHeight) return;
  const voce = nav.querySelector('.snav__item[aria-current="page"]');
  let nuovo = 0;
  if (voce) {
    const accanto = voce.nextElementSibling;
    const sottovoci = accanto?.matches('.snav__subs') && accanto.offsetHeight ? accanto : null; // nel menu ridotto non ci sono
    const ultimo = sottovoci ?? voce;
    nuovo = scorrimentoMenu({ alto: inAlto(voce, nav), basso: inAlto(ultimo, nav) + ultimo.offsetHeight }, [nav.scrollTop, nav.clientHeight], { minimo });
  }
  if (nuovo != null && Math.abs(nuovo - nav.scrollTop) > 1) nav.scrollTo({ top: nuovo, behavior: menoMovimento() ? 'auto' : 'smooth' });
}

// Dopo un cambio di misura il disegno si assesta (menu ridotto, larghezza animata): si aspetta un attimo.
let attesaMisura = 0;
function dopoCambioMisura() {
  clearTimeout(attesaMisura);
  attesaMisura = setTimeout(() => voceInVista(true), 250);
}

// All'apertura il menu arriva dopo questo modulo: si aspetta che ci sia la voce corrente (al massimo 6 secondi).
function allApertura(tentativi = 60) {
  if (document.querySelector('.side .snav .snav__item[aria-current="page"], .side .snav-fondo [aria-current="page"]')) {
    voceInVista(true);
    for (const ms of [350, 1200]) setTimeout(() => voceInVista(true), ms); // caratteri, sottovoci e animazioni a posto
  } else if (tentativi > 0) setTimeout(() => allApertura(tentativi - 1), 100);
}

// Schede in testa alla pagina (ticket 08, 22/12/2026). Sul telefono una fila con molte schede (Impostazioni) scorre di lato:
// data-il-scorre dice da che parte c'è altro (sfumatura in moduli.css) e, a ogni pagina nuova, la scheda aperta viene
// portata in vista. Lo scorrimento a mano resta libero: la scheda si riposiziona solo quando cambia. Vale anche per i
// filtri a chip delle fatture (T12), dove il chip scelto ha aria-pressed.
const SPAZIO_BORDO = 28;
const viste = new WeakMap();
function lato(nav) {
  const resto = nav.scrollWidth - nav.clientWidth;
  if (resto <= 1) return '';
  const a = nav.scrollLeft > 1;
  const b = nav.scrollLeft < resto - 1;
  return a && b ? 'entrambi' : a ? 'sinistra' : 'destra';
}
function schedeInVista() {
  for (const nav of document.querySelectorAll('.view .tabs, .view .il-fat__filtri')) {
    const aperta = nav.querySelector('.il-ospite-tab[aria-current="page"]') || nav.querySelector('[aria-current="page"], [aria-selected="true"], [aria-pressed="true"]');
    if (aperta && viste.get(nav) !== aperta && nav.scrollWidth > nav.clientWidth + 1) {
      const sinistra = aperta.offsetLeft - SPAZIO_BORDO;
      const destra = aperta.offsetLeft + aperta.offsetWidth + SPAZIO_BORDO - nav.clientWidth;
      if (nav.scrollLeft > sinistra) nav.scrollLeft = Math.max(0, sinistra);
      else if (nav.scrollLeft < destra) nav.scrollLeft = destra;
    }
    if (aperta) viste.set(nav, aperta);
    if (!nav.dataset.ilGuardata) {
      nav.dataset.ilGuardata = '';
      nav.addEventListener('scroll', () => { const l = lato(nav); if ((nav.dataset.ilScorre || '') !== l) { if (l) nav.dataset.ilScorre = l; else delete nav.dataset.ilScorre; } }, { passive: true });
    }
    const l = lato(nav);
    if ((nav.dataset.ilScorre || '') !== l) { if (l) nav.dataset.ilScorre = l; else delete nav.dataset.ilScorre; }
  }
}
let attesaSchede = 0;
function pianificaSchede() {
  if (attesaSchede) return;
  attesaSchede = setTimeout(() => { attesaSchede = 0; schedeInVista(); }, 80);
}

export function installaNavigazione() {
  reindirizza();
  window.addEventListener('hashchange', () => { reindirizza(); setTimeout(() => voceInVista(false), 120); pianificaSchede(); });
  window.addEventListener('resize', dopoCambioMisura);
  window.addEventListener('resize', pianificaSchede);
  new MutationObserver(pianificaSchede).observe(document.body, { childList: true, subtree: true });
  new MutationObserver(dopoCambioMisura).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  allApertura();
  const largo = matchMedia('(min-width: 761px)');
  largo.addEventListener('change', e => {
    if (!e.matches) return;
    const foglio = [...document.querySelectorAll('.drawer')].find(d => d.querySelector('.allpages'));
    foglio?.querySelector(`button[aria-label="Close"], button[aria-label="${tr('Close')}"]`)?.click();
  });
}
