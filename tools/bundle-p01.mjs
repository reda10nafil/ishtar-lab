// Modifiche ai bundle per i piani, ticket 01 «quadratura» (23/12/2026): coppie [testo da trovare, testo nuovo], applicate per
// ultime da tools/modifica-bundle.mjs, dopo il ticket 24.
// - Cassa: il totale si arrotonda una volta sola, come sul server (moduli/cassa.mjs). Con lo sconto arrotondato a parte la
//   vendita veniva rifiutata per un centesimo.
// - Cassa: «Includes VAT» era sempre un sesto del totale; con «Dati reali» è l'IVA vera, o niente (moduli/cassa.js).
export const MODIFICHE_P01 = {
  'channels-DYxXzfFW.js': [
    ['function Z(){let e=(0,K.useRef)(null),[t,r]=(0,K.useState)(`all`),', 'import{totaleCassa as IlTotale}from"../moduli/cassa.mjs";import{usaIva as IlUsaIva}from"../moduli/cassa.js";function Z(){let e=(0,K.useRef)(null),[t,r]=(0,K.useState)(`all`),'],
    ['M=A?U(A.kind===`percent`?k*A.value/100:A.kind===`amount`?Math.min(k,A.value):0):0,P=U(k-M),', 'P=IlTotale(k,A),M=U(k-P),IlIva=IlUsaIva(K,c,P),'],
    ['(0,q.jsx)(`span`,{children:`Includes VAT`}),(0,q.jsx)(`b`,{children:b(P/6)}),', 'IlIva!==null&&(0,q.jsxs)(q.Fragment,{children:[(0,q.jsx)(`span`,{children:`Includes VAT`}),(0,q.jsx)(`b`,{children:b(IlIva)})]}),'],
  ],
};
