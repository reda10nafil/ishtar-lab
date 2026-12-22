// Fase 1 del rifacimento (21/12/2026): modifiche ai bundle compilati del pannello originale.
// Ogni coppia [da, a] si applica alla copia originale in backup/codice/<file>.originale-20261221; «da» deve comparire
// esattamente una volta. Lo stesso elenco serve alla prova nel browser (tools/prove-schermo/prova-fase1.js, generata da
// `node tools/modifica-bundle.mjs prova`) e alla scrittura dei file (`node tools/modifica-bundle.mjs applica`).
//
// Cosa cambia:
// - kit: pagine valide `finances` e `invoices`; schede di Finances (Profit & loss, Payouts, Expenses); scheda
//   «Packing board» degli ordini, dopo All orders.
// - index: moduli delle due pagine nuove; gruppo «Money» nel menu (Finances, Invoices, Discounts); Settings e Help
//   fissi in fondo al menu, sopra l'obiettivo del giorno (IshtarFondo), anche nel foglio «More»; nomi per briciola e
//   titolo; voci della ricerca rapida.
// - orders: contatore e sottotitolo della scheda Packing board, Export anche lì, contenitore vuoto per la board.

export const DATA = '20261221';

export const MODIFICHE = {
  'kit-BLRx7j0_.js': [
    ['To=[`home`,`orders`,`products`,`customers`,`chats`,`analytics`,`marketing`,`discounts`,',
      'To=[`home`,`orders`,`products`,`customers`,`chats`,`analytics`,`marketing`,`finances`,`invoices`,`discounts`,'],
    ['var wo={orders:[{id:`all`,label:`All orders`},',
      'var wo={orders:[{id:`all`,label:`All orders`},{id:`packing`,label:`Packing board`},'],
    ['analytics:[{id:`sales`,label:`Sales`},',
      'finances:[{id:`overview`,label:`Profit & loss`},{id:`payouts`,label:`Payouts`},{id:`expenses`,label:`Expenses`}],analytics:[{id:`sales`,label:`Sales`},'],
  ],
  'index-Bjs79DLG.js': [
    ['chats:()=>Ct(()=>import(`../chat/chat.js`),__vite__mapDeps([1])),',
      'chats:()=>Ct(()=>import(`../chat/chat.js`),__vite__mapDeps([1])),finances:()=>Ct(()=>import(`../moduli/pagina-finanze.js`),__vite__mapDeps([1])),invoices:()=>Ct(()=>import(`../moduli/pagina-fatture.js`),__vite__mapDeps([1])),'],
    [',{key:`discounts`,page:`discounts`,label:`Discounts`,icon:`tag`,subs:!0}]},',
      ']},{label:`Money`,items:[{key:`finances`,page:`finances`,label:`Finances`,icon:`wallet`,subs:!0},{key:`invoices`,page:`invoices`,label:`Invoices`,icon:`file`},{key:`discounts`,page:`discounts`,label:`Discounts`,icon:`tag`,subs:!0}]},'],
    ['{label:`Extend`,items:[{key:`apps`,page:`apps`,label:`Apps`,icon:`puzzle`,subs:!0},{key:`settings`,page:`settings`,label:`Settings`,icon:`gear`},{key:`help`,page:`help`,label:`Help`,icon:`help`}]}],Ot=Dt.flatMap(e=>e.items),',
      '{label:`Extend`,items:[{key:`apps`,page:`apps`,label:`Apps`,icon:`puzzle`,subs:!0}]}],IshtarFondo=[{key:`settings`,page:`settings`,label:`Settings`,icon:`gear`},{key:`help`,page:`help`,label:`Help`,icon:`help`}],Ot=[...Dt.flatMap(e=>e.items),...IshtarFondo],'],
    ['marketing:`Marketing`,discounts:`Discounts`,apps:`Apps`,channels:`Sales channels`',
      'marketing:`Marketing`,finances:`Finances`,invoices:`Invoices`,discounts:`Discounts`,apps:`Apps`,channels:`Sales channels`'],
    ['[`marketing`,`Marketing`,`megaphone`],[`discounts`,`Discounts`,`tag`],',
      '[`marketing`,`Marketing`,`megaphone`],[`finances`,`Finances`,`wallet`],[`invoices`,`Invoices`,`file`],[`discounts`,`Discounts`,`tag`],'],
    ['(0,A.jsx)(`div`,{className:`side__foot`,children:(0,A.jsxs)(`a`,{className:`goal`',
      '(0,A.jsxs)(`div`,{className:`side__foot`,children:[(0,A.jsx)(`nav`,{className:`snav-fondo`,"aria-label":`Settings and help`,children:IshtarFondo.map(e=>(0,A.jsxs)(`a`,{className:`snav__item`,"data-key":e.key,href:`#/${e.page}`,"aria-current":e.key===o?`page`:void 0,"data-tip":a?e.label:void 0,"aria-label":a?e.label:void 0,children:[(0,A.jsx)(C,{name:e.icon}),(0,A.jsx)(`span`,{className:`snav__label`,children:e.label})]},e.key))}),(0,A.jsxs)(`a`,{className:`goal`'],
    ['` goal`]})]})]})})]})}function Bt({page:t,sub:n,onMenu:r})',
      '` goal`]})]})]})]})]})}function Bt({page:t,sub:n,onMenu:r})'],
  ],
  'orders-CDgLPKRx.js': [
    ['let r={drafts:H.drafts.length,returns:b().length};',
      'let r={packing:H.orders.filter(e=>e.fulfil===`unfulfilled`).length,drafts:H.drafts.length,returns:b().length};'],
    ['sub:e===`all`?`${n(H.orders.length)} orders',
      'sub:e===`all`||e===`packing`?`${n(H.orders.length)} orders'],
    ['children:[e===`all`&&(0,Y.jsxs)(`button`,{type:`button`,className:`btn`,onClick:()=>Z(H.orders)',
      'children:[(e===`all`||e===`packing`)&&(0,Y.jsxs)(`button`,{type:`button`,className:`btn`,onClick:()=>Z(H.orders)'],
    ['e===`all`&&(0,Y.jsx)($,{openId:t[0]}),',
      'e===`all`&&(0,Y.jsx)($,{openId:t[0]}),e===`packing`&&(0,Y.jsx)(`div`,{className:`il-packing`,"data-il-packing":``}),'],
  ],
};

// Applica le coppie a un testo; errore se un «da» non compare esattamente una volta o se la lunghezza finale non torna.
export function applicaModifiche(testo, coppie, nome) {
  let atteso = testo.length;
  for (const [da, a] of coppie) {
    const n = testo.split(da).length - 1;
    if (n !== 1) throw new Error(`${nome}: «${da.slice(0, 70)}» compare ${n} volte`);
    testo = testo.replace(da, () => a);
    atteso += a.length - da.length;
  }
  if (testo.length !== atteso) throw new Error(`${nome}: lunghezza ${testo.length}, attesa ${atteso}`);
  return testo;
}
