// Packing board: scheda Orders › Packing board (#/orders/packing), registrata nel kit e nel bundle degli ordini
// (tools/bundle-fase1.mjs). Il bundle disegna testata, schede con il contatore «da preparare» e un contenitore vuoto
// [data-il-packing]: la board va lì dentro. Fino al 21/12/2026 era un selettore «Elenco / Packing board» in All orders.
//
// Classi della board dell'ingrosso (board.js). Gli spostamenti cambiano `fulfil` nello stato del pannello (cambia del
// kit): in modalità dati reali li salva l'adattatore degli ordini, in demo restano nel browser.
import { wt as stato, it as cambia, tn as gsap, F as avvisoKit } from '../assets/kit-BLRx7j0_.js';
import { conferma, h, soldi, ICONE, oraPannello, creaBoard } from './board.js';
import { COLONNE_ORDINI, colonneOrdini, mossaOrdine, conPasso, annullabile, avvisoSpostamento } from './board-ordini.mjs';
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-board.mjs.
import { t, data as dataLingua, ora as oraLingua } from '../lingua/lingua.mjs';
// S01b dei salvataggi (27/12/2026): coi dati reali l'avviso dello spostamento parte solo dopo la conferma del server.
import { poi } from './esiti.mjs';

const sullaScheda = () => /^#\/orders\/packing(\/|$)/.test(location.hash);
const ordineDi = id => (stato.orders || []).find(o => String(o.id) === String(id));

// Icone dei canali del pannello (le stesse dei chtag di Tutti gli ordini).
const ICONA_CANALE = {
  online: '<svg class="ico ico--sm" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"></circle><path d="M3.5 12h17M12 3.5c2.4 2.4 3.6 5.2 3.6 8.5S14.4 18.1 12 20.5C9.6 18.1 8.4 15.3 8.4 12S9.6 5.9 12 3.5Z"></path></svg>',
  wholesale: '<svg class="ico ico--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 6.5h11v10h-11zM13.5 10h4l3 3.2v3.3h-7"></path><circle cx="6.5" cy="17.5" r="1.8"></circle><circle cx="17" cy="17.5" r="1.8"></circle></svg>',
};

// Miniatura del prodotto come quella del kit (thumb): foto se c'è, altrimenti le iniziali sulla tinta del prodotto.
const miniatura = r => `<span class="thumb thumb--sm" style="--t:var(--t${Number(r.tinta) || 1})" aria-hidden="true">`
  + (r.foto ? `<img src="${h(r.foto)}" alt="" loading="lazy" onerror="this.style.display='none'">` : '')
  + `<b>${h(r.iniziali)}</b><i></i></span>`;

// Scheda come nel riferimento (ticket 11, passaggio B): numero a sinistra e tempo a destra in alto, cliente con le
// iniziali, righe articolo con miniatura, piede con totale, canale a pillola e freccia che fa avanzare.
function corpoScheda(sc) {
  const testoAvanti = sc.prossima ? h(t('Sposta in {colonna}', { colonna: sc.prossima })) : '';
  const avanti = sc.prossima
    ? `<button type="button" class="ibtn ibtn--sm ibtn--flat" data-avanti aria-label="${testoAvanti}" title="${testoAvanti}">${ICONE.avanti}</button>`
    : '';
  const quando = sc.quando ? `${dataLingua(sc.quando)}, ${oraLingua(sc.quando)}` : '';
  const righe = sc.righe.map(r => `<li>${miniatura(r)}<small>${h(r.quantita)}× ${h(r.nome)}</small></li>`).join('')
    + (sc.altreRighe ? `<li class="il-dcard__altre"><small class="muted">${h(t('e altri {n}', { n: sc.altreRighe }))}</small></li>` : '');
  return `<div class="dcard__top il-dcard__testa"><b class="il-dcard__num">${h(sc.numero)}</b><small class="muted" title="${h(quando)}">${h(sc.eta)}</small>`
    + `<button type="button" class="ibtn ibtn--sm ibtn--flat" data-menu aria-haspopup="menu" aria-label="${h(t('Sposta l’ordine {numero}', { numero: sc.numero }))}">${ICONE.piu}</button></div>`
    + `<div class="il-dcard__chi"><span class="dcard__mono" style="--t:var(--t${sc.tinta})">${h(sc.iniziali)}</span>`
    + `<span class="cell__text"><b>${h(sc.cliente)}</b>${sc.luogo ? `<small>${h(sc.luogo)}</small>` : ''}</span></div>`
    + (righe ? `<ul class="il-dcard__righe">${righe}</ul>` : '')
    + `<div class="dcard__foot"><b>${h(soldi(sc.totale))}</b><span class="chtag chtag--${h(sc.canaleId)}">${ICONA_CANALE[sc.canaleId] ?? ''}${h(sc.canale)}</span>`
    + (sc.nonPagato ? `<span class="pill pill--warn">${h(t('Non pagato'))}</span>` : '')
    + `<span class="il-dcard__fine">${avanti}</span></div>`;
}

// «e altri N» negli spediti e nei consegnati porta a Tutti gli ordini col chip della colonna già scelto (letto una volta
// da moduli/ordini-elenco.mjs, prendiFiltro).
const FILTRO_ALTRI = { shipped: { chip: 'shipped', periodo: 'tutti' }, delivered: { chip: 'done', periodo: '30' } };

export function installaBoardOrdini(moduli) {
  const leggi = () => {
    const colonne = colonneOrdini(stato.orders || [], { clienti: stato.customers || [], prodotti: stato.products || [], ora: oraPannello() });
    return colonne.map((col, i) => ({
      ...col,
      ...(FILTRO_ALTRI[col.id] ? { altri: '#/orders/all' } : {}),
      schede: col.schede.map(sc => {
        const prossima = COLONNE_ORDINI[i + 1];
        return { ...sc, prossima: prossima && mossaOrdine(ordineDi(sc.id), prossima.id).ok ? prossima.titolo : '' };
      }),
    }));
  };

  // Avviso del kit dopo lo spostamento, con numero e nuovo stato (coi dati reali dopo la conferma del server, esiti.mjs);
  // «Annulla» solo dove la mossa inversa è ammessa
  // (fra da preparare e preparati). L'annullo passa dalla board (stessa animazione, stesso salvataggio: nei dati reali
  // /riapri o /avanza) e non mostra un secondo avviso; con la board chiusa cambia solo lo stato.
  function avvisaSpostamento(id, da, verso) {
    const o = ordineDi(id);
    if (!o) return;
    const undo = annullabile(o, da)
      ? () => { if (board) board.vai(id, da, { annullo: true }); else cambia(s => { s.orders = conPasso(s.orders || [], id, da, oraPannello()); }); }
      : null;
    setTimeout(() => poi('orders', avvisoKit, avvisoSpostamento(o, verso), undo ? { undo } : {}), 0);
  }

  async function sposta(id, verso, esito, { annullo = false } = {}) {
    const o = ordineDi(id);
    if (!o) return false;
    const da = o.fulfil;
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
    if (!annullo && ordineDi(id)?.fulfil === verso) avvisaSpostamento(id, da, verso);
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
    altri: colonna => { try { sessionStorage.setItem('ishtar:ordini-filtro', JSON.stringify(FILTRO_ALTRI[colonna] ?? {})); } catch { /* spazio non disponibile */ } },
    indice: true,
    attenua: true,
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
      // In testa al contenitore, senza togliere il figlio React del bundle (il ripiego «la board non si è caricata»,
      // nascosto da moduli.css quando la board c'è): togliere un nodo di React rompe i suoi aggiornamenti.
      contenitore.prepend(board.radice);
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
