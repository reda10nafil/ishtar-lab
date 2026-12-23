// Modifiche ai bundle per il ticket 24 (difetti generali, 23/12/2026): coppie [testo da trovare, testo nuovo], applicate per
// ultime da tools/modifica-bundle.mjs sul file già passato dalle fasi e dai ticket 11, 08, 05, 13, 16, 17, 18, 19, 21 e 23.
// I testi nuovi sono in inglese come il resto dei bundle; l'italiano sta in lingua/testi/pannello-*.mjs.
//
// - Nome del negozio: i bundle scrivevano «Ishtar Hub» a mano; ora leggono le Impostazioni.
// - Niente promesse che il pannello non mantiene: orari e tempi dell'assistenza, email mai spedite, corrieri e indirizzo del
//   modello originale, negozio online «dal vivo», visitatori inventati nei dati reali, suggerimento sbagliato all'accesso.
// - Importi scritti con la virgola (moduli/importi.mjs): «29,90» veniva letto 29.
// - Scheda cliente, ordine o prodotto aperta mentre la voce sparisce (cambio fra demo e dati reali): la pagina restava bianca.
// - Ordini: rimborsi sotto il totale, distinta stampata davvero, righe senza prodotto col titolo del database.
const NEGOZIO = 'settings.store';

export const MODIFICHE_T24 = {
  'settings-FLOWvINR.js': [
    // «Ripristina i dati demo»: tolti anche i prodotti cambiati nel browser e la vecchia copia della demo, poi la pagina si
    // riapre. Senza, fino al ricaricamento comparivano i prodotti del pannello originale.
    ['&&(f(),t(`Demo data reset`))}', '&&(f(),t(`Demo data reset`),globalThis.IshtarModuli?.demoRipristinata?.())}'],
    ['sub:`Ishtar Hub · how the store runs.`', `sub:\`\${S.${NEGOZIO}} · how the store runs.\``],
    ['defaultValue:e[n],"aria-label":r,onBlur:i=>{let a=parseFloat(i.target.value);a>=0&&a!==e[n]?(g(()=>{e[n]=a}),t(`${r} set to ${s(a)}`)):i.target.value=String(e[n])}',
      'defaultValue:IlScrivi(e[n]),"aria-label":r,onBlur:i=>{let a=IlLeggi(i.target.value);a!==null&&a!==e[n]&&(g(()=>{e[n]=a}),t(`${r} set to ${s(a)}`)),i.target.value=IlScrivi(e[n])}'],
    ['n(`flat`,`Royal Mail Tracked 48`,`Standard UK delivery, 2–3 days`),n(`express`,`DPD next day`,`Order by 2pm for next-day delivery`)',
      'n(`flat`,`Standard delivery`,`The usual way an order is sent`),n(`express`,`Express delivery`,`For customers who need it sooner`)'],
    ['children:`Free · ready in two hours at Kensington Gardens`', 'children:`Free · the customer picks it up at the counter`'],
    ['function N(){let e=S.settings,', 'import{leggiImporto as IlLeggi,scriviImporto as IlScrivi}from"../moduli/importi.mjs";function N(){let e=S.settings,'],
  ],
  'index-Bjs79DLG.js': [
    ['import{usaPresenti as IlPresenti}from"../moduli/presenze.js";',
      'import{usaPresenti as IlPresenti}from"../moduli/presenze.js";import{stampaDistinta as IlDistinta}from"../moduli/distinta.mjs";import{rimborsiOrdine as IlRimborsi}from"../moduli/ordini-elenco.mjs";'],
    ['children:`That password isn’t right. Try saltmarsh.`', 'children:`That password isn’t right.`'],
    // Menu della ricerca rapida: stesso ordine del menu a sinistra (moduli/menu.mjs).
    ['[`customers`,`Customers`,`users`],[`chats`,`Chats`,`chat`],[`analytics`,`Analytics`,`chart`],[`marketing`,`Marketing`,`megaphone`],[`finances`,`Finances`,`wallet`],[`invoices`,`Invoices`,`file`],[`discounts`,`Discounts`,`tag`],[`apps`,`Apps`,`puzzle`]',
      '[`customers`,`Customers`,`users`],[`analytics`,`Analytics`,`chart`],[`finances`,`Finances`,`wallet`],[`invoices`,`Invoices`,`file`],[`discounts`,`Discounts`,`tag`],[`chats`,`Chats`,`chat`],[`marketing`,`Marketing`,`megaphone`],[`apps`,`Apps`,`puzzle`]'],
    ['title:`#${e.n||e.id} · ${t?.name??`Walk-in`}`', 'title:`#${e.n||e.id} · ${t?.name??(e.channel===`shop`?`Walk-in`:`No customer given`)}`'],
    ['children:[`Walk-in at the shop`,', 'children:[t.channel===`shop`?`Walk-in at the shop`:`No customer given`,'],
    // Scheda ordine: se l'ordine sparisce mentre è aperta (cambio dell'origine dei dati) lo dice, invece di fermare la pagina.
    ['body:()=>(0,A.jsx)(Xe,{id:e}),foot:t=>(0,A.jsx)(Ze,{id:e,close:t})}:null}',
      'body:()=>(0,A.jsx)(IlXe,{id:e}),foot:t=>O.orders.some(t=>t.id===e)?(0,A.jsx)(Ze,{id:e,close:t}):null}:null}function IlXe({id:e}){return y(),O.orders.some(t=>t.id===e)?(0,A.jsx)(Xe,{id:e}):(0,A.jsx)(`p`,{className:`muted`,children:`This order is no longer in the list.`})}'],
    ['a=O.returns.find(e=>e.order===t.id),IlPagato=', 'IlR=IlRimborsi(t,O.returns,xe(t)),IlPagato='],
    ['a&&a.step===3&&(0,A.jsxs)(A.Fragment,{children:[(0,A.jsxs)(`span`,{children:[`Refunded (`,a.id,`)`]}),(0,A.jsxs)(`b`,{children:[`−`,S(a.refund)]})]}),(0,A.jsx)(`span`,{className:`is-total`,children:`Total`}),(0,A.jsx)(`b`,{className:`is-total`,children:S(xe(t))})]}),',
      '(0,A.jsx)(`span`,{className:`is-total`,children:`Total`}),(0,A.jsx)(`b`,{className:`is-total`,children:S(xe(t))}),IlR.voci.map(e=>(0,A.jsxs)(k.Fragment,{children:[e.id?(0,A.jsxs)(`span`,{children:[`Refunded (`,e.id,`)`]}):(0,A.jsx)(`span`,{children:`Refunded`}),(0,A.jsxs)(`b`,{children:[`−`,S(e.importo)]})]},e.id??`altri`)),IlR.voci.length>0&&(0,A.jsxs)(A.Fragment,{children:[(0,A.jsx)(`span`,{className:`is-total`,children:`Left after refunds`}),(0,A.jsx)(`b`,{className:`is-total`,children:S(IlR.resta)})]})]}),'],
    // Righe dell'ordine e della conversione di una bozza: senza prodotto nel catalogo si legge il titolo del database.
    ['t?(0,A.jsx)(`a`,{className:`linkbtn`,href:`#/products/catalogue/${e.pid}`,children:(0,A.jsx)(`b`,{children:t.name})}):(0,A.jsx)(`b`,{children:e.pid}),(0,A.jsxs)(`small`,{children:[t?.size,` · `,S(e.price),` each`]})',
      't?(0,A.jsx)(`a`,{className:`linkbtn`,href:`#/products/catalogue/${e.pid}`,children:(0,A.jsx)(`b`,{children:t.name})}):(0,A.jsx)(`b`,{children:e.titolo??e.pid}),(0,A.jsxs)(`small`,{children:[t?.size,t?.size?` · `:null,S(e.price),` each`]})'],
    ['(0,A.jsx)(`b`,{className:`amt`,children:S(e.qty*e.price)})]},e.pid)})}),(0,A.jsxs)(`div`,{className:`totals`',
      '(0,A.jsx)(`b`,{className:`amt`,children:S(e.qty*e.price)})]},e.pid??e.titolo)})}),(0,A.jsxs)(`div`,{className:`totals`'],
    ['children:a.map(e=>(0,A.jsxs)(`div`,{className:`lines__row`,children:[(0,A.jsx)(r,{pid:e.pid,size:`sm`}),(0,A.jsxs)(`span`,{className:`cell__text`,children:[(0,A.jsx)(`b`,{children:Ae(e.pid)?.name}),',
      'children:a.map(e=>(0,A.jsxs)(`div`,{className:`lines__row`,children:[(0,A.jsx)(r,{pid:e.pid,size:`sm`}),(0,A.jsxs)(`span`,{className:`cell__text`,children:[(0,A.jsx)(`b`,{children:Ae(e.pid)?.name??e.titolo}),'],
    ['(0,A.jsx)(ke,{label:Ae(e.pid)?.name??`item`,value:e.qty,onDec:()=>c(t=>t.flatMap(t=>t.pid===e.pid?t.qty>1?[{...t,qty:t.qty-1}]:[]:[t])),onInc:()=>c(t=>t.map(t=>t.pid===e.pid?{...t,qty:t.qty+1}:t))}),(0,A.jsx)(`b`,{className:`amt`,children:S(e.qty*e.price)})]},e.pid))})',
      '(0,A.jsx)(ke,{label:Ae(e.pid)?.name??e.titolo??`item`,value:e.qty,onDec:()=>c(t=>t.flatMap(t=>t===e?t.qty>1?[{...t,qty:t.qty-1}]:[]:[t])),onInc:()=>c(t=>t.map(t=>t===e?{...t,qty:t.qty+1}:t))}),(0,A.jsx)(`b`,{className:`amt`,children:S(e.qty*e.price)})]},e.rid??e.pid))})'],
    // Consegne: niente nomi di corrieri del modello originale.
    ['`DPD next day`:`Royal Mail Tracked 48`,events:', '`Express delivery`:`Standard delivery`,events:'],
    ['children:[`Royal Mail Tracked 48 · `,', 'children:[`Standard delivery · `,'],
    ['children:[`DPD next day · `,', 'children:[`Express delivery · `,'],
    ['?`shipped — tracking emailed`:`delivered`', '?`shipped`:`delivered`'],
    // Nuovo cliente: città vuota (era «Brighton») e newsletter non iscritta finché non lo si sceglie: il consenso lo dà il cliente.
    ['[a,o]=(0,k.useState)(`Brighton`),[c,l]=(0,k.useState)(!0),', '[a,o]=(0,k.useState)(``),[c,l]=(0,k.useState)(!1),'],
    ['function Qe(e){s(`Packing slip for #${e.n||e.id} sent to the workshop printer`)}', 'function Qe(e){IlDistinta(e,{cliente:De(e.customer),prodotto:Ae,negozio:O.settings})}'],
  ],
  'orders-CDgLPKRx.js': [
    // Scheda di un reso che sparisce mentre è aperta: restava vuota, ora lo dice come quelle di ordini, clienti e prodotti.
    ['let t=H.returns.find(t=>t.id===e);if(!t)return null;let IlD', 'let t=H.returns.find(t=>t.id===e);if(!t)return(0,Y.jsx)(`p`,{className:`muted`,children:`This return is no longer in the list.`});let IlD'],
    ['R(e.customer)?.name??`Walk-in`,e.channel,', 'R(e.customer)?.name??(e.channel===`shop`?`Walk-in`:`No customer given`),e.channel,'],
    ['children:n?.name??`Walk-in`}', 'children:n?.name??(e.channel===`shop`?`Walk-in`:`No customer given`)}'],
    ['(0,Y.jsx)(`b`,{children:B(e.pid)?.name}),(0,Y.jsxs)(`small`,{children:[h(e.price),` each`]})]}),(0,Y.jsxs)(`span`,{className:`muted`,children:[`× `,e.qty]}),(0,Y.jsx)(`b`,{className:`amt`,children:h(e.qty*e.price)})]},e.pid))})',
      '(0,Y.jsx)(`b`,{children:B(e.pid)?.name??e.titolo}),(0,Y.jsxs)(`small`,{children:[h(e.price),` each`]})]}),(0,Y.jsxs)(`span`,{className:`muted`,children:[`× `,e.qty]}),(0,Y.jsx)(`b`,{className:`amt`,children:h(e.qty*e.price)})]},e.rid??e.pid))})'],
  ],
  'customers-CqnBilLb.js': [
    ['body:()=>(0,R.jsx)(V,{id:e}),', 'body:()=>(0,R.jsx)(IlV,{id:e}),'],
    ['children:`Shoppers by town · Brighton is home turf`', 'children:`Shoppers by town`'],
    ['function V({id:e}){c();', 'function IlV({id:e}){return c(),M.customers.some(t=>t.id===e)?(0,R.jsx)(V,{id:e}):(0,R.jsx)(`p`,{className:`muted`,children:`This customer is no longer in the list.`})}function V({id:e}){c();'],
  ],
  'products-DkARKCT7.js': [
    ['children:[(0,q.jsx)(Q,{id:e}),', 'children:[(0,q.jsx)(IlQs,{id:e}),'],
    ['function Q({id:e}){l();', 'import{leggiImporto as IlLeggi,scriviImporto as IlScrivi}from"../moduli/importi.mjs";function IlQs({id:e}){return l(),B(e)?(0,q.jsx)(Q,{id:e}):(0,q.jsx)(`p`,{className:`muted`,children:`This product is no longer in the catalogue.`})}function Q({id:e}){l();'],
    ['(0,K.useState)(String(t.price)),o=', '(0,K.useState)(IlScrivi(t.price)),o='],
    ['m=()=>{let e=parseFloat(r);if(!(e>0)||e===t.price){a(String(t.price));return}let n=t.price;O(()=>{t.price=U(e),',
      'm=()=>{let e=IlLeggi(r);if(!(e>0)||e===t.price){a(IlScrivi(t.price));return}let n=t.price;a(IlScrivi(e)),O(()=>{t.price=U(e),'],
  ],
  'home-Cg7QG5Xk.js': [
    ['let t=Math.max(24,e.reorder*2-e.stock);', 'let t=IlCr.daRiordinare(e);'],
    ['(0,G.jsx)(S,{v:a}),(0,G.jsx)(`span`,{children:s})', '(0,G.jsx)(IlCr.Variazione,{v:a}),(0,G.jsx)(`span`,{children:s})'],
  ],
  'channels-DYxXzfFW.js': [
    ['?`Ishtar Hub — what visitors see, and who is looking right now.`:', `?\`\${H.${NEGOZIO}} — what visitors see.\`:`],
    ['?`Ishtar Hub · ${(H.staff.find(e=>e.id===`lucia`)??H.staff[0]??{name:`Il team`}).name.split(` `)[0]} is on the till today.`:`${H.stockists.length} independent shops stock Ishtar Hub. Drag a deal to move it on.`',
      `?\`\${H.${NEGOZIO}} · sales made in person.\`:\`\${H.stockists.length===1?\`1 independent shop stocks\`:\`\${H.stockists.length} independent shops stock\`} \${H.${NEGOZIO}}. Drag a deal to move it on.\``],
    ['onClick:()=>i(`Opening Ishtar Hub in a new tab`)', 'onClick:()=>i(`The online shop has no public address yet.`,{warn:!0})'],
    ['(0,q.jsx)(`span`,{children:`Ishtar Hub`})', `(0,q.jsx)(\`span\`,{children:H.${NEGOZIO}})`],
    ['(0,q.jsx)(`b`,{children:`Ishtar Hub`}),(0,q.jsx)(`span`,{children:`Shop · Collections', `(0,q.jsx)(\`b\`,{children:H.${NEGOZIO}}),(0,q.jsx)(\`span\`,{children:\`Shop · Collections`],
    ['children:`Saved to the live shop as you go`', 'children:`Saved as you go`'],
    // Visitatori per città: sono inventati anche nella demo; con «Dati reali» non si mostrano (come la Dashboard, ticket 16).
    ['d=[[`Brighton`,7],[`London`,6],[`Manchester`,3],[`Bristol`,2],[`Edinburgh`,2],[`Elsewhere`,3]];', 'd=globalThis.IshtarModuli?.modalita===`reale`?[]:[[`Brighton`,7],[`London`,6],[`Manchester`,3],[`Bristol`,2],[`Edinburgh`,2],[`Elsewhere`,3]];'],
    ['(0,q.jsx)(`p`,{children:`By town · updates every few seconds`})]}),(0,q.jsxs)(`span`,{className:`live`,children:[(0,q.jsx)(`i`,{}),d.reduce((e,t)=>e+t[1],0)]})]}),',
      '(0,q.jsx)(`p`,{children:d.length?`By town · sample numbers`:`Visits to the online shop aren’t measured yet.`})]}),d.length>0&&(0,q.jsxs)(`span`,{className:`live`,children:[(0,q.jsx)(`i`,{}),d.reduce((e,t)=>e+t[1],0)]})]}),'],
    ['y=parseFloat(f)||0,', 'y=IlLeggi(f)??0,'],
    ['function X(){let t=(0,K.useRef)(null),r=H.settings,', 'import{leggiImporto as IlLeggi}from"../moduli/importi.mjs";function X(){let t=(0,K.useRef)(null),r=H.settings,'],
    ['(0,q.jsx)(`b`,{className:`rcpt__shop`,children:`Ishtar Hub`}),(0,q.jsxs)(`small`,{children:[`Ishtar Hub · `,d(g.t),', `(0,q.jsx)(\`b\`,{className:\`rcpt__shop\`,children:H.${NEGOZIO}}),(0,q.jsxs)(\`small\`,{children:[d(g.t),`],
    // Nuova trattativa: il valore era pezzi × 17 €, il prezzo all'ingrosso di una candela, e finiva così nel database. Ora si scrive.
    ['[c,l]=(0,K.useState)(`48`),[u,d]=(0,K.useState)(!1);return(0,q.jsxs)(`form`,{onSubmit:n=>{n.preventDefault();let o=parseInt(c);if(a.trim().length<3||!(o>0)){',
      '[c,l]=(0,K.useState)(`48`),[u,d]=(0,K.useState)(!1),[IlVa,IlSva]=(0,K.useState)(``),IlN=IlLeggi(IlVa);return(0,q.jsxs)(`form`,{onSubmit:n=>{n.preventDefault();let o=parseInt(c);if(a.trim().length<3||!(o>0)||IlN===null){'],
    ['units:o,value:o*17,t:O()', 'units:o,value:IlN,t:O()'],
    ['(0,q.jsxs)(`div`,{className:`field`,children:[(0,q.jsx)(`span`,{children:`Value at trade`}),(0,q.jsx)(`div`,{className:`formtotal`,children:s((parseInt(c)||0)*17)})]})',
      '(0,q.jsxs)(`label`,{className:`field`,children:[(0,q.jsx)(`span`,{children:`Value at trade (€)`}),(0,q.jsx)(`input`,{className:`input${u&&IlN===null?` is-bad`:``}`,inputMode:`decimal`,value:IlVa,onChange:e=>IlSva(e.target.value)})]})'],
    ['children:`Independent shops carrying Ishtar Hub`', `children:\`Independent shops carrying \${H.${NEGOZIO}}\``],
    ['children:[t.length,` orders · 30d`]', 'children:[t.length,t.length===1?` order`:` orders`]'],
  ],
  'discounts-By3xEkne.js': [
    ['children:[`Ishtar Hub`,(0,M.jsx)(`br`,{}),', `children:[O.${NEGOZIO},(0,M.jsx)(\`br\`,{}),`],
    ['sub:`The code is emailed to them straight away.`', 'sub:`No email goes out from here: pass the code on to the customer.`'],
  ],
  'help-CflCBVmm.js': [
    ['t(`${s} sent — we usually reply within 2 hours`)', 't(`${s} saved in your tickets`)'],
    ['children:`Weekdays 8am–6pm · Saturday mornings`', 'children:`It stays in your tickets below, open until it’s sorted`'],
  ],
};
