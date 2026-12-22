// Fase 4 del rifacimento (Customers come nel riferimento, ticket 09, 21/12/2026): modifiche al bundle compilato dei
// clienti, applicate dopo quelle delle fasi 1 e 2 da `node tools/modifica-bundle.mjs applica|verifica|ripristina`, a
// partire dalla copia originale in backup/codice/customers-CqnBilLb.js.originale-20261221. Ogni «da» deve comparire
// esattamente una volta.
//
// Cosa cambia (i testi nuovi sono in inglese come il bundle; l'italiano lo dà lingua/testi/pannello-pagine-a.mjs):
// - People: chip esclusivi Tutti / VIP / Regular / New / At risk / Wholesale che sommano Tutti (precedenza e soglie in
//   moduli/clienti-valore.mjs, la stessa logica di Segments); colonna Segment al posto di Newsletter; «Last order» senza
//   ordini datati dice «Not recorded» o «No orders yet»; senza clienti «No customers yet» con Add customer; avviso se il
//   database ha più clienti di quelli letti; il sottotitolo conta i rivenditori come il gruppo Wholesale.
// - Scheda del cliente: telefono, pillola del segmento, ultimi sei ordini (anche oltre i 30 giorni, come il
//   riferimento), piede con Close, Email (mailto) e New order.
// - Segments: contenitore `[data-il-segmenti]` al posto delle sei schede originali, riempito da moduli/clienti-valore.js;
//   la scheda del cliente si apre anche da qui.

export const MODIFICHE_FASE4 = {
  'customers-CqnBilLb.js': [
    // Import: foglio «New order» dell'index (accetta {customer}) e segmenti dal modulo dei clienti.
    ["import{m as P,o as F,s as I}from\"./index-Bjs79DLG.js\";",
      "import{l as IlNuovoOrdine,m as P,o as F,s as I}from\"./index-Bjs79DLG.js\";import{infoClienti as IlInfo,chipClienti as IlChip,avvisoClienti as IlAvviso}from\"../moduli/clienti-valore.js\";"],
    // Il gancio della scheda laterale (E del kit, qui t) con un nome che U non nasconde.
    ["var L=T(),R=o();",
      "var L=T(),R=o(),IlScheda=t;"],
    // Segments riceve l'id del cliente da aprire.
    ["(0,R.jsx)(U,{})",
      "(0,R.jsx)(U,{openId:n[0]})"],
    // Scheda del cliente: piede con Close, Email (mailto, nessun invio dal pannello) e New order (foglio dell'index con il cliente scelto).
    ["body:()=>(0,R.jsx)(V,{id:e})}:null}",
      "body:()=>(0,R.jsx)(V,{id:e}),foot:n=>(0,R.jsxs)(R.Fragment,{children:[(0,R.jsx)(`button`,{type:`button`,className:`btn`,onClick:n,children:`Close`}),t.email&&(0,R.jsxs)(`a`,{className:`btn`,href:`mailto:${t.email}`,children:[(0,R.jsx)(k,{name:`mail`}),`Email`]}),(0,R.jsxs)(`button`,{type:`button`,className:`btn btn--primary`,onClick:()=>IlNuovoOrdine({customer:t.id}),children:[(0,R.jsx)(k,{name:`plus`}),`New order`]})]})}:null}"],
    // Ultimi sei ordini, dal più recente (il riferimento ne mostra sei, anche oltre i 30 giorni); segmento del cliente.
    ["r=D(t),a=g(t.id).slice().reverse(),[o,u]=(0,L.useState)(``);",
      "r=D(t),a=g(t.id).slice(-6).reverse(),IlK=(0,L.useMemo)(()=>IlInfo().get(e)?.segmento,[e,M.orders.length,M.customers.length,t.tags.length]),[o,u]=(0,L.useState)(``);"],
    // Telefono sotto l'email, se c'è.
    ["(0,R.jsx)(`small`,{children:t.email})",
      "(0,R.jsx)(`small`,{children:t.email}),t.phone&&(0,R.jsx)(`small`,{children:t.phone})"],
    // Pillola del segmento al posto di «Regular» da 4 ordini; l'etichetta del rivenditore non si ripete accanto a «Wholesale».
    ["children:[t.tags.map(e=>(0,R.jsx)(O,{tone:`accent`,dot:!1,children:e},e)),r.orders>=4&&(0,R.jsx)(O,{tone:`good`,dot:!1,children:`Regular`})]",
      "children:[IlK&&(0,R.jsx)(O,{tone:IlK.tono,dot:IlK.punto,children:IlK.etichetta}),t.tags.filter(e=>!(IlK?.id===`ingrosso`&&/^(stockist|wholesale|rivenditore)$/i.test(e))).map(e=>(0,R.jsx)(O,{tone:`accent`,dot:!1,children:e},e))]"],
    ["children:`Orders · last 30 days`",
      "children:`Recent orders`"],
    ["(0,R.jsxs)(`p`,{className:`muted`,children:[`No orders in the last 30 days`,t.priorOrders?` · ${t.priorOrders} before that`:``,`.`]})",
      "(0,R.jsx)(`p`,{className:`muted`,children:t.priorOrders===1?`1 earlier order, without a recorded date.`:t.priorOrders?`${t.priorOrders} earlier orders, without a recorded date.`:`No orders yet.`})"],
    // People: segmento di ogni cliente, calcolato una volta con gli stessi conteggi della tabella.
    ["_=(0,L.useMemo)(()=>M.customers.map(e=>({c:e,s:D(e)})),[M.orders.length,M.customers.length])",
      "_=(0,L.useMemo)(()=>{let IlI=IlInfo();return M.customers.map(e=>({c:e,s:D(e),k:IlI.get(e.id)}))},[M.orders.length,M.customers.length])"],
    // Chip esclusivi: Tutti (anche i rivenditori) e i cinque gruppi, che sommano Tutti.
    ["v={all:e=>!e.c.stockist,regular:e=>!e.c.stockist&&e.s.orders>=4,new:e=>!e.c.stockist&&e.c.priorOrders===0,subscribed:e=>!e.c.stockist&&e.c.consent,wholesale:e=>!!e.c.stockist}",
      "v={all:e=>!0,vip:e=>e.k?.segmento.id===`vip`,abituali:e=>e.k?.segmento.id===`abituali`,nuovi:e=>e.k?.segmento.id===`nuovi`,rischio:e=>e.k?.segmento.id===`rischio`,ingrosso:e=>e.k?.segmento.id===`ingrosso`}"],
    ["let x={all:`Everyone`,regular:`Regulars`,new:`New`,subscribed:`Subscribed`,wholesale:`Stockists`};",
      "let x=IlChip(),IlAvvisoTesto=IlAvviso();"],
    // Avviso se il database ha più clienti di quelli letti.
    ["(0,R.jsx)(`option`,{value:`name`,children:`Name`})]})]})})]})]}),b.length?",
      "(0,R.jsx)(`option`,{value:`name`,children:`Name`})]})]})})]})]}),IlAvvisoTesto&&(0,R.jsx)(`p`,{className:`il-seg__avviso`,role:`status`,children:IlAvvisoTesto}),b.length?"],
    // Colonne come nel riferimento: Customer, Town, Segment, Orders, Spent, Last order (Newsletter resta nella scheda del cliente).
    ["(0,R.jsx)(`th`,{children:`Town`}),(0,R.jsx)(`th`,{className:`r`,children:`Orders`}),(0,R.jsx)(`th`,{className:`r`,children:`Spent`}),(0,R.jsx)(`th`,{children:`Last order`}),(0,R.jsx)(`th`,{children:`Newsletter`})",
      "(0,R.jsx)(`th`,{children:`Town`}),(0,R.jsx)(`th`,{children:`Segment`}),(0,R.jsx)(`th`,{className:`r`,children:`Orders`}),(0,R.jsx)(`th`,{className:`r`,children:`Spent`}),(0,R.jsx)(`th`,{children:`Last order`})"],
    ["b.slice(0,m).map(({c:e,s:t})=>",
      "b.slice(0,m).map(({c:e,s:t,k:IlR})=>"],
    ["(0,R.jsx)(`td`,{className:`muted`,\"data-label\":`Town`,children:e.city}),",
      "(0,R.jsx)(`td`,{className:`muted`,\"data-label\":`Town`,children:e.city}),(0,R.jsx)(`td`,{\"data-label\":`Segment`,children:IlR?.segmento&&(0,R.jsx)(O,{tone:IlR.segmento.tono,dot:IlR.segmento.punto,children:IlR.segmento.etichetta})}),"],
    // Ultimo ordine: senza ordini con data non si mostra più la data d'iscrizione (domanda 5: «non registrato»).
    ["(0,R.jsx)(`td`,{className:`muted`,\"data-label\":`Last order`,children:r(t.last)}),(0,R.jsx)(`td`,{\"data-label\":`Newsletter`,children:e.consent?(0,R.jsx)(O,{tone:`good`,children:`Subscribed`}):(0,R.jsx)(O,{children:`Not subscribed`})})",
      "(0,R.jsx)(`td`,{className:`muted`,\"data-label\":`Last order`,children:IlR?.datati?r(t.last):t.orders?`Not recorded`:`No orders yet`})"],
    // Senza clienti: «No customers yet» con Add customer, non «Nobody matches».
    ["(0,R.jsx)(E,{icon:`users`,title:`Nobody matches`,",
      "M.customers.length?(0,R.jsx)(E,{icon:`users`,title:`Nobody matches`,"],
    ["children:`Clear`})})]})})}",
      "children:`Clear`})}):(0,R.jsx)(E,{icon:`users`,title:`No customers yet`,body:`Customers appear here when you add them or import them.`,children:(0,R.jsxs)(`button`,{type:`button`,className:`btn btn--sm btn--primary`,onClick:()=>I(),children:[(0,R.jsx)(k,{name:`userPlus`}),`Add customer`]})})]})})}"],
    // Segments: la scheda del cliente si apre sopra la pagina (#/customers/segments/<id>).
    ["function U(){let t=(0,L.useRef)(null),",
      "function U({openId:IlApri}){IlScheda(IlApri,`customers/segments`,B);let t=(0,L.useRef)(null),"],
    // Le schede e le barre le anima moduli/clienti-valore.js (al montaggio qui non ci sono ancora).
    ["return u(t,e=>{N(j(e,`.seg-card`),{stagger:.05}),h(j(e,`.card`)),d(j(e,`.seg-card__bar i`),{axis:`x`,delay:.4,stagger:.05})}),",
      "return u(t,e=>{h(j(e,`.card`))}),"],
    // Le sei schede originali lasciano il posto al contenitore che moduli/clienti-valore.js riempie (cinque gruppi, soglie, elenco del gruppo); «Where they live» resta.
    ["(0,R.jsx)(`div`,{className:`segs`,children:a.map(t=>{let n=t.list.reduce((e,t)=>e+t.s.spent,0)/(t.list.length||1);return(0,R.jsxs)(`article`,{className:`seg-card glass`,style:{\"--sc\":t.tone},\"data-lift\":!0,children:[(0,R.jsxs)(`div`,{className:`seg-card__top`,children:[(0,R.jsx)(`span`,{className:`seg-card__ico`,children:(0,R.jsx)(k,{name:t.icon})}),(0,R.jsxs)(`span`,{className:`cell__text`,children:[(0,R.jsx)(`b`,{children:t.name}),(0,R.jsx)(`small`,{children:t.rule})]})]}),(0,R.jsxs)(`div`,{className:`seg-card__n`,children:[(0,R.jsx)(x,{value:t.list.length,format:e}),(0,R.jsxs)(`small`,{children:[m(t.list.length/(r||1)),` of shoppers`]})]}),(0,R.jsx)(`span`,{className:`seg-card__bar`,children:(0,R.jsx)(`i`,{style:{transform:`scaleX(${t.list.length/(r||1)})`}})}),(0,R.jsxs)(`div`,{className:`seg-card__foot`,children:[(0,R.jsx)(`span`,{className:`avstack`,children:t.list.slice(0,4).map(e=>(0,R.jsx)(A,{name:e.c.name,size:`sm`},e.c.id))}),(0,R.jsxs)(`small`,{className:`muted`,children:[`avg `,i(n)]}),(0,R.jsxs)(`button`,{type:`button`,className:`btn btn--sm`,disabled:!t.list.length,onClick:()=>{b(`started a campaign for ${t.name}`,`megaphone`),F()},children:[(0,R.jsx)(k,{name:`send`}),`Send`]})]})]},t.id)})}),",
      "(0,R.jsx)(`div`,{className:`il-segmenti`,\"data-il-segmenti\":``}),"],
    // Sottotitolo di People: rivenditori contati come il gruppo Wholesale (anche i clienti con l'etichetta Stockist dei
    // dati reali), non dall'elenco dei conti all'ingrosso, che nei dati reali è vuoto.
    ["let r=M.customers.filter(e=>!e.stockist);return(0,R.jsxs)(R.Fragment,{children:[(0,R.jsx)(y,{title:`Customers`,sub:t===`people`?`${e(r.length)} shoppers and ${M.stockists.length} stockists.`",
      "let r=M.customers.filter(e=>IlInfo().get(e.id)?.segmento.id!==`ingrosso`),IlW=M.customers.length-r.length;return(0,R.jsxs)(R.Fragment,{children:[(0,R.jsx)(y,{title:`Customers`,sub:t===`people`?`${e(r.length)} shopper${r.length===1?``:`s`} and ${e(IlW)} stockist${IlW===1?``:`s`}.`"],
  ],
};
