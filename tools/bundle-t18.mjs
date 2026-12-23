// Modifiche ai bundle per il ticket 18 (menu, barra in alto e telefono, 23/12/2026): coppie [testo da trovare, testo nuovo],
// applicate per ultime da tools/modifica-bundle.mjs sul file già passato dalle fasi e dai ticket 11, 08, 05, 13, 16 e 17.
// Testi e azioni stanno in moduli/menu.mjs.
export const MODIFICHE_T18 = {
  'index-Bjs79DLG.js': [
    ["pt as we,q as C,", "pt as we,ft as IlBassi,q as C,"],
    ["import{usaPresenti as IlPresenti}",
      "import*as IlMenu from\"../moduli/menu.mjs\";import{usaPresenti as IlPresenti}"],
    // Gruppi come nel riferimento: Chat, Marketing e App insieme dopo i conti (così il numero delle chat resta in vista anche
    // con le sottovoci di Ordini aperte), al posto di «Extend». «Sell on» è in più e chiude. Contatore dei prodotti da riordinare.
    // Prodotti con la scatola del set originale: la candela era del negozio dimostrativo da cui nasce il pannello.
    ["{key:`products`,page:`products`,label:`Products`,icon:`candle`,subs:!0},{key:`customers`,",
      "{key:`products`,page:`products`,label:`Products`,icon:`box`,count:()=>IlBassi().length,subs:!0},{key:`customers`,"],
    ["{key:`chats`,page:`chats`,label:`Chats`,icon:`chat`,count:()=>IshtarChatCount(),hot:!0,subs:!0},{key:`analytics`,page:`analytics`,label:`Analytics`,icon:`chart`,subs:!0},{key:`marketing`,page:`marketing`,label:`Marketing`,icon:`megaphone`,subs:!0}]}",
      "{key:`analytics`,page:`analytics`,label:`Analytics`,icon:`chart`,subs:!0}]}"],
    ["{label:`Sell on`,items:[",
      "{label:`Conversations`,items:[{key:`chats`,page:`chats`,label:`Chats`,icon:`chat`,count:()=>IshtarChatCount(),hot:!0,subs:!0},{key:`marketing`,page:`marketing`,label:`Marketing`,icon:`megaphone`,subs:!0},{key:`apps`,page:`apps`,label:`Apps`,icon:`puzzle`,subs:!0}]},{label:`Sell on`,items:["],
    ["{label:`Extend`,items:[{key:`apps`,page:`apps`,label:`Apps`,icon:`puzzle`,subs:!0}]}]", "]"],
    // Verso dell'animazione fra due pagine: segue il menu com'è adesso, non più l'elenco delle pagine del kit.
    ["jt=(e,t)=>re.indexOf(e)*10+Math.max(0,(c[e]??[]).findIndex(e=>e.id===t)),",
      "jt=(e,t)=>IlMenu.posto(Ot,At(e,t),(c[e]??[]).findIndex(e=>e.id===t)),"],
    // Il numero si spiega: suggerimento sul contatore, e nel nome della voce quando il menu è a icone.
    ["\"aria-current\":r?`page`:void 0,\"data-tip\":a?e.label:void 0,\"aria-label\":a?e.label:void 0,children:[(0,A.jsx)(C,{name:e.icon}),(0,A.jsx)(`span`,{className:`snav__label`,children:e.label}),n>0&&(0,A.jsx)(`span`,{className:`snav__count${e.hot?` is-hot`:``}`,children:n})]",
      "\"aria-current\":r?`page`:void 0,\"data-tip\":a?IlMenu.nomeConNota(e.key,e.label,n):void 0,\"aria-label\":a||n>0?IlMenu.nomeConNota(e.key,e.label,n):void 0,children:[(0,A.jsx)(C,{name:e.icon}),(0,A.jsx)(`span`,{className:`snav__label`,children:e.label}),n>0&&(0,A.jsx)(`span`,{className:`snav__count${e.hot?` is-hot`:``}`,\"data-tip\":a?void 0:IlMenu.nota(e.key,n),children:n})]"],
    // Menu «Crea» e ricerca rapida: fattura. I primi tre restano i pulsanti del foglio «Altro» del telefono.
    ["var Kt=[[`receipt`,`Order`,()=>tt()],[`candle`,`Product`,",
      "var Kt=[[`receipt`,`Order`,()=>tt()],[`box`,`Product`,"],
    ["[`tag`,`Discount code`,()=>st()],[`megaphone`,",
      "[`tag`,`Discount code`,()=>st()],[`file`,`Invoice`,()=>IlMenu.nuovaFattura(d)],[`megaphone`,"],
    ["[`New product`,`candle`,()=>rt()]",
      "[`New product`,`box`,()=>rt()]"],
    ["[`New discount code`,`tag`,()=>st()],",
      "[`New discount code`,`tag`,()=>st()],[`New invoice`,`file`,()=>IlMenu.nuovaFattura(d)],"],
    ["[`products`,`Products`,`candle`]",
      "[`products`,`Products`,`box`]"],
    ["`added the product ${t.trim()}`,`candle`,",
      "`added the product ${t.trim()}`,`box`,"],
    // Barra del telefono: Chat al posto di Analisi (che resta in «Altro»), col numero di quelle da leggere.
    ["{id:`products`,label:`Products`,icon:`candle`},{id:`analytics`,label:`Analytics`,icon:`chart`}];function Yt({page:e,onMore:t}){",
      "{id:`products`,label:`Products`,icon:`box`},{id:`chats`,label:`Chats`,icon:`chat`}];function Yt({page:e,onMore:t}){let IlN=(0,k.useSyncExternalStore)(IshtarChatSub,IshtarChatCount);"],
    ["\"aria-current\":t.id===e?`page`:void 0,children:[(0,A.jsx)(C,{name:t.icon}),t.label]},t.id))",
      "\"aria-current\":t.id===e?`page`:void 0,\"aria-label\":t.id===`chats`&&IlN>0?IlMenu.nomeConNota(t.id,t.label,IlN):void 0,children:[(0,A.jsx)(C,{name:t.icon}),t.label,t.id===`chats`&&IlN>0&&(0,A.jsx)(`span`,{className:`ibtn__badge`,children:IlN})]},t.id))"],
  ],
  'products-DkARKCT7.js': [
    ["`${e?`published`:`unpublished`} ${t.name}`,`candle`", "`${e?`published`:`unpublished`} ${t.name}`,`box`"],
  ],
};
