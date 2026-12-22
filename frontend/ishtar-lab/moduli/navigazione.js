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

export function installaNavigazione() {
  reindirizza();
  window.addEventListener('hashchange', () => { reindirizza(); setTimeout(() => voceInVista(false), 120); });
  window.addEventListener('resize', dopoCambioMisura);
  new MutationObserver(dopoCambioMisura).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  allApertura();
  const largo = matchMedia('(min-width: 761px)');
  largo.addEventListener('change', e => {
    if (!e.matches) return;
    const foglio = [...document.querySelectorAll('.drawer')].find(d => d.querySelector('.allpages'));
    foglio?.querySelector(`button[aria-label="Close"], button[aria-label="${tr('Close')}"]`)?.click();
  });
}
