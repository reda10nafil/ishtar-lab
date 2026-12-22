// Packing board: scheda Orders › Packing board (#/orders/packing), registrata nel kit e nel bundle degli ordini
// (tools/bundle-fase1.mjs). Il bundle disegna testata, schede con il contatore «da preparare» e un contenitore vuoto
// [data-il-packing]: la board va lì dentro. Fino al 21/12/2026 era un selettore «Elenco / Packing board» in All orders.
//
// Classi della board dell'ingrosso (board.js). Gli spostamenti cambiano `fulfil` nello stato del pannello (cambia del
// kit): in modalità dati reali li salva l'adattatore degli ordini, in demo restano nel browser.
import { wt as stato, it as cambia, tn as gsap } from '../assets/kit-BLRx7j0_.js';
import { conferma, h, soldi, ICONE, oraPannello, creaBoard } from './board.js';
import { COLONNE_ORDINI, colonneOrdini, mossaOrdine, conPasso } from './board-ordini.mjs';
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-board.mjs.
import { t } from '../lingua/lingua.mjs';

const sullaScheda = () => /^#\/orders\/packing(\/|$)/.test(location.hash);
const ordineDi = id => (stato.orders || []).find(o => String(o.id) === String(id));

function corpoScheda(sc) {
  const piede = sc.nonPagato
    ? `<span class="pill pill--warn">${h(t('Non pagato'))}</span>`
    : `<span>${h(sc.colonna === 'delivered' ? t('Consegnato') : t('Pagato'))}</span>`;
  const testoAvanti = sc.prossima ? h(t('Sposta in {colonna}', { colonna: sc.prossima })) : '';
  const avanti = sc.prossima
    ? `<button type="button" class="ibtn ibtn--sm ibtn--flat" data-avanti aria-label="${testoAvanti}" title="${testoAvanti}">${ICONE.avanti}</button>`
    : '';
  const articoli = sc.articoli === 1 ? t('{n} articolo', { n: sc.articoli }) : t('{n} articoli', { n: sc.articoli });
  return `<div class="dcard__top"><span class="dcard__mono" style="--t:var(--t${sc.tinta})">${h(sc.iniziali)}</span>`
    + `<span class="cell__text"><b>${h(sc.cliente)}</b><small>${h([sc.numero, sc.luogo].filter(Boolean).join(' · '))}</small></span>`
    + `<button type="button" class="ibtn ibtn--sm ibtn--flat" data-menu aria-label="${h(t('Sposta l’ordine {numero}', { numero: sc.numero }))}">${ICONE.piu}</button></div>`
    + `<p class="dcard__title">${h(articoli)} · ${h(sc.canale)} · ${h(sc.eta)}</p>`
    + `<div class="dcard__foot">${piede}<span class="il-dcard__fine"><b>${h(soldi(sc.totale))}</b>${avanti}</span></div>`;
}

export function installaBoardOrdini(moduli) {
  const leggi = () => {
    const colonne = colonneOrdini(stato.orders || [], { clienti: stato.customers || [], ora: oraPannello() });
    return colonne.map((col, i) => ({
      ...col,
      schede: col.schede.map(sc => {
        const prossima = COLONNE_ORDINI[i + 1];
        return { ...sc, prossima: prossima && mossaOrdine(ordineDi(sc.id), prossima.id).ok ? prossima.titolo : '' };
      }),
    }));
  };

  async function sposta(id, verso, esito) {
    const o = ordineDi(id);
    if (!o) return false;
    if (esito.conferma) {
      const reale = moduli.modalita === 'reale' && moduli.reali.has('orders');
      const si = await conferma({
        titolo: t('Segnare spedito l’ordine #{numero}?', { numero: o.n || o.id }),
        testo: reale ? t('La spedizione viene registrata nel database.') : t('L’ordine passa tra quelli spediti.'),
        nota: t('Dal pannello un ordine spedito non torna indietro.'),
        si: t('Segna spedito'),
      });
      if (!si) return false;
    }
    cambia(s => { s.orders = conPasso(s.orders || [], id, verso, oraPannello()); });
    return true;
  }

  const opzioni = {
    nome: 'ordini',
    etichetta: t('Preparazione degli ordini'),
    leggi,
    corpo: corpoScheda,
    descrivi: sc => {
      const valori = { numero: sc.numero, cliente: sc.cliente, n: sc.articoli, totale: soldi(sc.totale) };
      return sc.articoli === 1 ? t('Ordine {numero}, {cliente}, {n} articolo, {totale}', valori) : t('Ordine {numero}, {cliente}, {n} articoli, {totale}', valori);
    },
    ammessa: (id, verso) => mossaOrdine(ordineDi(id), verso),
    sposta,
    apri: id => { location.hash = `#/orders/all/${encodeURIComponent(id)}`; },
    avvisa: testo => moduli.avviso(testo, true),
  };
  let board = null;

  function aggiorna() {
    const contenitore = sullaScheda() ? document.querySelector('.view [data-il-packing]') : null;
    if (!contenitore) { board?.distruggi(); board = null; return; }
    board = board ?? creaBoard(opzioni);
    if (board.radice.parentElement !== contenitore) {
      // Vista nuova: la radice non deve portare gli stili lasciati dall'entrata interrotta della vista precedente.
      gsap.killTweensOf(board.radice);
      gsap.set(board.radice, { clearProps: 'opacity,transform' });
      contenitore.replaceChildren(board.radice);
    }
    board.aggiorna();
  }

  let pianificato = false;
  const pianifica = () => {
    if (pianificato) return;
    pianificato = true;
    // Timer e non requestAnimationFrame: deve funzionare anche con la scheda del browser in secondo piano.
    setTimeout(() => { pianificato = false; aggiorna(); }, 30);
  };
  new MutationObserver(pianifica).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('ishtar:legacy-change', pianifica);
  window.addEventListener('hashchange', pianifica);
  setInterval(() => board?.aggiorna(), 60e3); // età delle schede («5 min fa»)
  pianifica();
}
