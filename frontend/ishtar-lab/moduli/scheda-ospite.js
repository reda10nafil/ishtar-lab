// Scheda aggiunta a una pagina del pannello originale: Clienti › Reviews (recensioni.js). Finance e Invoices erano
// schede ospite di Analytics fino al 21/12/2026: ora sono pagine vere (pagina-finanze.js, pagina-fatture.js).
// Il pannello non conosce il percorso e mostra la prima scheda della pagina: gli elementi di React
// (aria-current, linea sotto la scheda, sottotitolo, briciola, contenuto) non si toccano mai. Sulla pagina ospite
// html[data-il-ospite="<percorso>"] li spegne con il CSS (moduli.css) e accanto si mettono elementi propri, segnati con
// data-ospite; uscendo, ogni scheda toglie solo i propri e React ritrova tutto com'era.
import { tn as gsap, Kt as menoMovimento } from '../assets/kit-BLRx7j0_.js';
// Lingue (fase 2): etichetta e sottotitolo arrivano già tradotti da chi chiama. In italiano lo strato legge «Close» del
// pannello come «Chiudi»: il pulsante si cerca in tutte e due le forme.
import { tr } from '../lingua/lingua.mjs';

const CLASSI = {
  sezione: 'il-ospite',
  tab: 'il-ospite-tab',
  linea: 'il-ospite-linea',
  voce: 'il-ospite-sub',
  sottotitolo: 'il-ospite-sottotitolo',
  briciola: 'il-ospite-crumb',
  marchio: 'il-ospite-marchio',
};

function linea(nav, tab, animata) {
  let propria = nav.querySelector(`.${CLASSI.linea}`);
  const originale = nav.querySelector(`.tabs__line:not(.${CLASSI.linea})`);
  const destra = Math.max(0, nav.scrollWidth - (tab.offsetLeft + tab.offsetWidth));
  const raggio = /round [^)]+/.exec(originale?.style.clipPath || '')?.[0] || 'round 2px';
  const verso = `inset(0px ${destra}px 0px ${tab.offsetLeft}px ${raggio})`;
  if (!propria) {
    propria = document.createElement('span');
    propria.className = `tabs__line ${CLASSI.linea}`;
    propria.style.opacity = '1';
    propria.setAttribute('aria-hidden', 'true');
    nav.append(propria);
    const da = originale?.style.clipPath;
    if (animata && da && !menoMovimento()) {
      gsap.fromTo(propria, { clipPath: da }, { clipPath: verso, duration: 0.45, ease: 'expo.out' });
      return;
    }
  } else if (gsap.isTweening(propria)) return;
  if (propria.style.clipPath !== verso) propria.style.clipPath = verso;
}

/**
 * opzioni: percorso ('#/customers/reviews'), etichetta ('Reviews'), sottotitolo, nav (href di una scheda originale
 * della stessa pagina), dopo (href della sottovoce del menu dopo cui mettere la propria), conteggio() per il badge,
 * monta() → nuova <section> da mettere sotto le schede, ridisegna() quando lo stato del pannello cambia, smonta();
 * firma() facoltativa: quando il suo valore cambia (per esempio gli elenchi letti dal database) si ridisegna.
 * Restituisce { sporca() } per chiedere un ridisegno al prossimo giro.
 */
export function installaSchedaOspite(o) {
  const { percorso, etichetta } = o;
  const base = percorso.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const sullaPagina = () => new RegExp(`^${base}(/|$|\\?)`).test(location.hash);
  const mio = `[data-ospite="${percorso}"]`;
  let sezione = null;
  let eraSulla = false;
  let sporco = true;
  let firma = '';
  let titoloProprio = '';
  let titoloPrima = '';

  function schede(sulla, conteggio, entrando) {
    for (const nav of document.querySelectorAll('.view nav.tabs')) {
      if (!nav.querySelector(`a[href="${o.nav}"]`)) continue;
      let tab = nav.querySelector(`.${CLASSI.tab}${mio}`);
      if (!tab) {
        tab = document.createElement('a');
        tab.className = CLASSI.tab;
        tab.dataset.ospite = percorso;
        tab.href = percorso;
        tab.innerHTML = `${etichetta}<span class="badge" hidden></span>`;
        const lineaOriginale = nav.querySelector('.tabs__line');
        if (lineaOriginale) lineaOriginale.before(tab); else nav.append(tab);
      }
      const badge = tab.querySelector('.badge');
      const testo = conteggio ? String(conteggio) : '';
      if (badge.textContent !== testo) badge.textContent = testo;
      badge.hidden = !conteggio;
      if (sulla) { tab.setAttribute('aria-current', 'page'); linea(nav, tab, entrando); }
      else {
        tab.removeAttribute('aria-current');
        // La linea è una sola per tutte le schede ospite della pagina (se ce ne fossero due): si toglie solo se
        // nessun'altra scheda ospite è quella attiva, altrimenti due schede se la toglierebbero a vicenda a ogni giro.
        if (!nav.querySelector(`.${CLASSI.tab}[aria-current]`)) nav.querySelector(`.${CLASSI.linea}`)?.remove();
      }
    }
    // Sottovoci del menu laterale (.snav__subs) e del foglio «tutte le pagine» del telefono (.allpages__subs).
    for (const subs of document.querySelectorAll('.snav__subs, .allpages__subs')) {
      const prima = subs.querySelector(`a[href="${o.dopo}"]`);
      if (!prima) continue;
      let voce = subs.querySelector(`.${CLASSI.voce}${mio}`);
      if (!voce) {
        voce = document.createElement('a');
        voce.className = CLASSI.voce;
        voce.dataset.ospite = percorso;
        voce.href = percorso;
        voce.textContent = etichetta;
        // Nel foglio del telefono le voci originali chiudono il foglio: la nostra usa il suo pulsante «Close».
        voce.addEventListener('click', () => setTimeout(() => voce.closest('.drawer')?.querySelector(`button[aria-label="Close"], button[aria-label="${tr('Close')}"]`)?.click(), 0));
        prima.after(voce);
      }
      if (sulla) voce.setAttribute('aria-current', 'page'); else voce.removeAttribute('aria-current');
    }
  }

  // Un testo di React con il nome della scheda originale (briciola, titolo della barra mobile): l'originale si spegne
  // con il CSS e accanto va un elemento proprio, tolto quando si lascia la pagina.
  function accanto(selettore, classe, corrente) {
    const originale = document.querySelector(`${selettore}:not(.${classe})`);
    if (!originale || originale.nextElementSibling?.matches(`.${classe}${mio}`)) return;
    document.querySelector(`.${classe}${mio}`)?.remove();
    const b = document.createElement('b');
    b.className = classe;
    b.dataset.ospite = percorso;
    if (corrente) b.setAttribute('aria-current', 'page');
    b.textContent = etichetta;
    originale.after(b);
  }

  function titolo(sulla) {
    if (sulla) {
      const proprio = document.title.replace(/^[^·]+·/, `${etichetta} ·`);
      if (document.title !== proprio && /·/.test(document.title)) { titoloPrima = document.title; document.title = proprio; titoloProprio = proprio; }
    } else if (titoloProprio && document.title === titoloProprio) {
      document.title = titoloPrima;
      titoloProprio = '';
    }
  }

  function esci() {
    const html = document.documentElement;
    if (html.dataset.ilOspite === percorso) delete html.dataset.ilOspite;
    if (sezione) { sezione.remove(); sezione = null; o.smonta?.(); }
    document.querySelectorAll(`.${CLASSI.sottotitolo}${mio}, .${CLASSI.briciola}${mio}, .${CLASSI.marchio}${mio}`).forEach(e => e.remove());
  }

  function aggiorna() {
    const sulla = sullaPagina();
    const entrando = sulla && !eraSulla;
    eraSulla = sulla;
    schede(sulla, o.conteggio?.() || 0, entrando);
    titolo(sulla);
    const nav = sulla ? document.querySelector('.view nav.tabs') : null;
    if (!nav) { esci(); return; }
    document.documentElement.dataset.ilOspite = percorso;
    const testa = document.querySelector('.view .phead__text');
    if (testa && !testa.querySelector(`.${CLASSI.sottotitolo}${mio}`)) {
      const p = document.createElement('p');
      p.className = CLASSI.sottotitolo;
      p.dataset.ospite = percorso;
      p.textContent = o.sottotitolo;
      testa.append(p);
    }
    accanto('.crumbs > b[aria-current="page"]', CLASSI.briciola, true);   // briciola in alto
    // Titolo della barra del telefono: dal ticket 08 è il nome della pagina (Clienti), già giusto; niente marchio proprio.
    if (nav.nextElementSibling !== sezione) {
      // Vista nuova: elemento nuovo, senza gli stili lasciati dall'entrata interrotta della vista precedente.
      if (sezione) { sezione.remove(); o.smonta?.(); }
      sezione = o.monta();
      sezione.classList.add(CLASSI.sezione);
      nav.after(sezione);
      sporco = false;
      firma = o.firma?.() ?? '';
      o.ridisegna();
      if (!menoMovimento()) gsap.from(sezione, { opacity: 0, y: 8, scale: 0.985, duration: 0.5, ease: 'expo.out', clearProps: 'opacity,transform' });
      return;
    }
    const adesso = o.firma?.() ?? '';
    if (sporco || adesso !== firma) { sporco = false; firma = adesso; o.ridisegna(); }
  }

  let pianificato = false;
  const pianifica = () => {
    if (pianificato) return;
    pianificato = true;
    setTimeout(() => { pianificato = false; aggiorna(); }, 30);
  };
  new MutationObserver(pianifica).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('ishtar:legacy-change', () => { sporco = true; pianifica(); });
  window.addEventListener('hashchange', pianifica);
  window.addEventListener('resize', pianifica);
  pianifica();
  return { sporca: () => { sporco = true; pianifica(); } };
}
