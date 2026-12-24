// Modifiche ai bundle per i piani, ticket 05 «importazione ed esportazione» (24/12/2026): coppie [testo da trovare, testo
// nuovo], applicate per ultime da tools/modifica-bundle.mjs, dopo il ticket 02.
// - Pagina Prodotti: comando «Import & export» accanto a «Import CSV», che apre la finestra degli strumenti del catalogo
//   (catalogo/strumenti.js: importazioni precedenti con resoconto e annullamento, profili, foto, esportazione).
export const MODIFICHE_P05 = {
  'products-DkARKCT7.js': [
    ['(0,q.jsx)(`button`,{type:`button`,className:`btn`,onClick:()=>window.IshtarCatalog.importChoose(),children:`Import CSV`})',
      '(0,q.jsx)(`button`,{type:`button`,className:`btn`,onClick:()=>window.IshtarCatalog.strumenti(),children:`Import & export`}),(0,q.jsx)(`button`,{type:`button`,className:`btn`,onClick:()=>window.IshtarCatalog.importChoose(),children:`Import CSV`})'],
  ],
};
