// Ticket 08 (fase 3, layout a tutte le larghezze, 22/12/2026): modifiche ai bundle compilati, applicate dopo quelle delle
// fasi 1, 2, 4 e del ticket 11 da `node tools/modifica-bundle.mjs applica|verifica|ripristina`, a partire dalle copie
// originali in backup/codice/. Ogni «da» deve comparire esattamente una volta.
//
// - Barra del telefono (index): il titolo accanto al marchio è il nome della pagina («Ordini», «Finanze»), come nel
//   riferimento, non quello della scheda aperta («Tutti gli ordini», «Conto economico»), che a 390 px si tagliava coi
//   puntini. Fanno eccezione i canali di vendita: lì ogni scheda (Negozio online, Cassa, Ingrosso) è una voce del menu e
//   il nome della pagina («Canali di vendita») non compare da nessuna parte.
// - Pillola del menu e linea delle schede (kit, `Co`): prima di misurare il contenitore si toglie la misura scritta la
//   volta prima. La pillola sta dentro il menu che scorre, quindi la sua altezza entrava nello scrollHeight che poi le si
//   assegnava: passando da 1440 a 1100 px il menu restava alto 696 px invece di 633, e scorreva a vuoto anche dopo un
//   cambio di pagina (difetto del ticket 08).
export const MODIFICHE_T08 = {
  'index-Bjs79DLG.js': [
    ['(0,A.jsx)(`b`,{children:p??kt[t]})',
      '(0,A.jsx)(`b`,{children:t===`channels`?p??kt[t]:kt[t]})'],
  ],
  'kit-BLRx7j0_.js': [
    ['let a=e.parentElement;if(!t||!t.offsetWidth){J.set(e,{opacity:0});return}let o=getComputedStyle(a)',
      'let a=e.parentElement;if(!t||!t.offsetWidth){J.set(e,{opacity:0});return}e.style.removeProperty(`width`),e.style.removeProperty(`height`);let o=getComputedStyle(a)'],
  ],
};
