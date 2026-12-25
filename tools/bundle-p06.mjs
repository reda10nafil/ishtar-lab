// Modifiche ai bundle per i piani, ticket 06 «modifiche in blocco con anteprima e storico» (25/12/2026): coppie [testo da
// trovare, testo nuovo], applicate per ultime da tools/modifica-bundle.mjs, dopo il ticket 05.
// Pagina Prodotti › Catalogo, con i pezzi di moduli/prodotti.js e la casella del kit (Check, qui `L`) come negli Ordini:
// - vista a elenco: colonna di spunte (tutte le righe mostrate, una per riga; la riga resta un collegamento alla scheda);
// - griglia: la tessera scelta si riconosce (`is-sel`), senza caselle dentro il collegamento;
// - barra «N selezionati» sopra l'elenco, con «Modifica in blocco», «Conferma prezzi» e «Annulla selezione»;
// - filtro di stato «Prezzi da confermare», solo se c'è almeno un prodotto con prezzo o costo dimostrativo da confermare.
export const MODIFICHE_P06 = {
  'products-DkARKCT7.js': [
    ['Miniatura:n,Vuoto:P,fmt:{soldi:a,decimali:g,perc:v,num:e}}', 'Miniatura:n,Vuoto:P,Spunta:L,fmt:{soldi:a,decimali:g,perc:v,num:e}}'],
    ['function $({openId:e}){let i=(0,K.useRef)(null),', 'function $({openId:e}){let IlSel=IlPr.usaSelezione(),i=(0,K.useRef)(null),'],
    ['{id:`archived`,label:`Archived`}]', '{id:`archived`,label:`Archived`},...IlPr.statoDaConfermare(H.products,l)]'],
    ['w.length?f===`grid`?', '(0,q.jsx)(IlPr.Blocco,{mostrati:w,sel:IlSel}),w.length?f===`grid`?'],
    ['className:`ptile glass`,', 'className:`ptile glass${IlSel.has(e.id)?` is-sel`:``}`,'],
    ['(0,q.jsx)(`th`,{children:`Product`})', '(0,q.jsx)(IlPr.SpuntaTutti,{mostrati:w,sel:IlSel}),(0,q.jsx)(`th`,{children:`Product`})'],
    ['(0,q.jsxs)(`tr`,{className:`is-click`,onClick:()=>o(`products/catalogue/${e.id}`),children:[',
      '(0,q.jsxs)(`tr`,{className:`is-click${IlSel.has(e.id)?` is-sel`:``}`,onClick:()=>o(`products/catalogue/${e.id}`),children:[(0,q.jsx)(IlPr.SpuntaRiga,{p:e,sel:IlSel}),'],
  ],
};
