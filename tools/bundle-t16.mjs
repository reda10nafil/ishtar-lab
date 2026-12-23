// Modifiche ai bundle per il ticket 16 (Dashboard come nel riferimento, 23/12/2026): coppie [testo da trovare, testo nuovo],
// applicate per ultime da tools/modifica-bundle.mjs sul file già passato dalle fasi e dai ticket 11, 08, 05 e 13. Alcune
// riscrivono apposta testi messi dal ticket 13 (spunto, «Adesso», componenti passati a creaCruscotto): i test del 13 le saltano.
// I componenti stanno in moduli/cruscotto.js, i conti in moduli/vendite.mjs, l'obiettivo in moduli/obiettivo.mjs, il
// contatore dei visitatori in moduli/presenze.js.
export const MODIFICHE_T16 = {
  'home-Cg7QG5Xk.js': [
    // I bottoni e le pillole del kit che servono agli «Ultimi ordini».
    ["y as pe}from\"./kit-BLRx7j0_.js\";",
      "y as pe,f as IlPaga,c as IlEvaso,n as IlCanale}from\"./kit-BLRx7j0_.js\";"],
    ["Vuoto:F,fmt:{soldi:l,compatto:_,decimali:y,perc:b}});",
      "Vuoto:F,Linea:T,Miniatura:i,Avatar:de,Canale:IlCanale,Pagamento:IlPaga,Evasione:IlEvaso,cliente:L,quando:s,apri:H,pulsa:g,gira:e=>R.fromTo(e,{rotation:-20,opacity:0},{rotation:0,opacity:1,duration:r(.9),ease:`expo.out`,delay:r(.3),clearProps:`transform,opacity`}),fmt:{soldi:l,compatto:_,decimali:y,perc:b,num:n}});"],
    // Coda di preparazione, più venduti e spunto: conti di moduli/vendite.mjs.
    ["Y=ee().slice().reverse(),",
      "IlC=IlCr.coda(ee()),IlSp=IlCr.spunto(),Y=IlC.righe,"],
    ["Z=V.products.filter(e=>e.status===`active`).map(e=>({p:e,n:te(e.id,7)})).sort((e,t)=>t.n-e.n).slice(0,5),",
      "Z=IlCr.venduti(),"],
    ["(0,G.jsxs)(`b`,{className:`ink`,children:[Y.length,` orders`]}),` to pack`,",
      "(0,G.jsx)(`b`,{className:`ink`,children:IlCr.testi.daPreparareTestata(IlC.daPreparare)}),"],
    // «Adesso» viene dal modulo (contatore unico con la barra in alto): la funzione J del bundle non serve più.
    ["(0,G.jsx)(J,{})",
      "(0,G.jsx)(IlCr.Adesso,{})"],
    ["function J(){let[a,o]=(0,W.useState)(23),[c,u]=(0,W.useState)([18,20,19,22,24,21,23,25,22,23]),d=(0,W.useRef)(null);(0,W.useEffect)(()=>{if(IlCr.reale())return;let e=setInterval(()=>{o(e=>{let t=Math.max(14,Math.min(38,e+(Math.random()<.5?-1:1)*(Math.random()<.7?1:2)));return u(e=>[...e.slice(1),t]),t}),g(d.current)},t(4200));return()=>clearInterval(e)},[]);let f=[{label:`Browsing`,n:a,tone:`var(--ch-online)`},{label:`In a basket`,n:Math.round(a*.32)+1,tone:`var(--ch-wholesale)`},{label:`At checkout`,n:Math.max(1,Math.round(a*.12)),tone:`var(--ch-shop)`}],p=(0,W.useRef)(null);return(0,W.useEffect)(()=>{p.current&&R.fromTo(p.current,{rotation:-20,opacity:0},{rotation:0,opacity:1,duration:r(.9),ease:`expo.out`,delay:r(.3),clearProps:`transform,opacity`})},[]),(0,G.jsxs)(`section`,{className:`card live-pane`,\"aria-label\":`Right now`,children:[(0,G.jsxs)(`div`,{className:`chead`,children:[(0,G.jsxs)(`div`,{className:`chead__text`,children:[(0,G.jsx)(`h2`,{children:`Right now`}),(0,G.jsx)(`p`,{children:IlCr.reale()?IlCr.testi.visite:`On the online shop`})]}),!IlCr.reale()&&(0,G.jsxs)(`span`,{className:`live`,children:[(0,G.jsx)(`i`,{}),`Live`]})]}),(0,G.jsxs)(`div`,{className:`live-pane__big`,children:[(0,G.jsx)(`b`,{ref:d,className:`live-pane__num`,\"aria-live\":`polite`,children:IlCr.reale()?`—`:a}),(0,G.jsxs)(`span`,{className:`muted`,children:[`people`,(0,G.jsx)(`br`,{}),`browsing`]}),!IlCr.reale()&&(0,G.jsx)(T,{values:c,w:110,h:40,color:`var(--ch-online)`})]}),(0,G.jsx)(`div`,{className:`funnel`,children:f.map(e=>(0,G.jsxs)(`div`,{className:`funnel__row`,children:[(0,G.jsx)(`span`,{children:e.label}),(0,G.jsx)(`span`,{className:`funnel__bar`,children:(0,G.jsx)(`i`,{style:{background:e.tone,width:`${IlCr.reale()?0:Math.max(.06,Math.min(1,e.n/(a||1)))*100}%`}})}),(0,G.jsx)(`b`,{children:IlCr.reale()?`—`:e.n})]},e.label))}),(0,G.jsxs)(`div`,{className:`live-pane__latest`,children:[(0,G.jsx)(`small`,{className:`muted`,children:`Latest sales`}),V.orders.slice(-3).reverse().map(e=>{let t=L(e.customer);return(0,G.jsxs)(`a`,{className:`latest`,href:`#/orders/all/${e.id}`,children:[(0,G.jsx)(`span`,{className:`latest__dot latest__dot--${e.channel}`}),(0,G.jsxs)(`span`,{className:`cell__text`,children:[(0,G.jsx)(`b`,{children:t?t.name:`Walk-in at the shop`}),(0,G.jsxs)(`small`,{children:[`#`,e.n||e.id,` · `,s(e.t)]})]}),(0,G.jsx)(`b`,{className:`amt`,children:y(j(e))})]},e.id)})]}),(0,G.jsx)(IlCr.Obiettivo,{rif:p})]})}",
      ""],
    // Coda: ordini pagati che aspettano, collegamento alla bacheca, numero e articoli nella riga, totale vero dell'ordine.
    ["`${Y.filter(e=>e.fulfil===`unfulfilled`).length} to pack · ${Y.filter(e=>e.fulfil===`packed`).length} ready for the 2pm collection`",
      "IlC.testo"],
    ["href:`#/orders/all`,children:[`All orders`,",
      "href:`#/orders/packing`,children:[IlCr.testi.bacheca,"],
    ["{children:[s(e.t),e.note?` · gift note`",
      "{children:[(0,G.jsxs)(`span`,{className:`il-cr__num`,children:[`#`,e.n||e.id,` · `]}),s(e.t),` · `,IlCr.testi.pezzi(e),e.note?` · gift note`"],
    ["y(e.lines.reduce((e,t)=>e+t.qty*t.price,0)-e.discount+e.shipping)",
      "y(IlCr.valore(e))"],
    ["e.fulfil===`unfulfilled`?`Pack`:`Ship`]",
      "e.fulfil===`unfulfilled`?IlCr.testi.imballato:`Ship`]"],
    // In coda non ci sono vendite al banco (nascono ritirate): senza cliente non è un «cliente al banco».
    ["(0,G.jsx)(`b`,{children:t?.name??`Walk-in`})",
      "(0,G.jsx)(`b`,{children:t?.name??IlCr.testi.senzaCliente})"],
    // Più venduti: 30 giorni, ogni prodotto venduto (anche in bozza), incasso di sempre; vuoto se non c'è nulla. Poi gli ultimi ordini.
    ["`Units sold in the last 7 days`",
      "IlCr.testi.vendutiSotto"],
    ["(0,G.jsx)(`ol`,{className:`best__list`,children:Z.map(({p:e,n:t},n)=>",
      "Z.length?(0,G.jsx)(`ol`,{className:`best__list`,children:Z.map(({p:e,n:t,sempre:IlS},n)=>"],
    ["e.kind,` · `,l(t*e.price)]",
      "e.kind,` · `,IlS]"],
    ["]},e.id))})]}),(0,G.jsxs)(`section`,{className:`card low`",
      "]},e.id))}):(0,G.jsx)(F,{icon:`tag`,title:IlCr.testi.vendutiVuoti,body:IlCr.testi.vendutiVuotiTesto})]}),(0,G.jsx)(IlCr.Ultimi,{}),(0,G.jsxs)(`section`,{className:`card low`"],
    // Quasi finiti: la soglia resta scritta anche quando è finito; «Riordina» al posto di «Pour» (le colate delle candele).
    [":`Sold out`,e.incoming?` · ${e.incoming} pouring`:``]",
      ":IlCr.testi.esaurito(e.reorder),e.incoming?` · ${IlCr.testi.nInArrivo(e.incoming)}`:``]"],
    ["se(`started a pour of ${t} ${e.name}`,`drop`,`products/inventory`)",
      "se(`restocked ${t} ${e.name}`,`box`,`products/inventory`)"],
    ["o(`Pour of ${t} ${e.name} added to the workshop list`,",
      "o(IlCr.testi.riordinato(t,e.name),"],
    ["{name:`drop`}),e.incoming?`Pouring`:`Pour`]",
      "{name:`box`}),e.incoming?IlCr.testi.inArrivo:IlCr.testi.riordina]"],
    // Attività: singolare giusto; per le voci del database prima il fatto e poi chi l'ha fatto.
    ["(0,G.jsxs)(`p`,{children:[V.staff.filter(e=>e.active).length,` people on today`]})",
      "(0,G.jsx)(`p`,{children:IlCr.testi.inServizio(V.staff.filter(e=>e.active).length)})"],
    ["(0,G.jsx)(`b`,{children:t?.name.split(` `)[0]??`Someone`}),` `,e.href?(0,G.jsx)(`a`,{href:`#/${e.href}`,children:e.what}):e.what,(0,G.jsx)(`small`,{children:s(e.t)})]",
      "...IlCr.attivita(e,t)]"],
    // Spunto dai dati, mai un testo fisso.
    ["IlCr.reale()?(0,G.jsx)(`h3`,{children:IlCr.testi.spuntoTitolo}):(0,G.jsxs)(`h3`,{children:[`The Autumn Edit email brought in `,l(V.campaigns.find(e=>e.id===`m1`)?.revenue??0)]})",
      "(0,G.jsx)(`h3`,{children:IlSp.titolo})"],
    ["(0,G.jsx)(`p`,{children:IlCr.reale()?IlCr.testi.spuntoTesto:`Orders jumped 60% the two days after it landed. A gift-guide send before Bonfire Night would land in the same window.`",
      "(0,G.jsx)(`p`,{children:IlSp.testo"],
    // Nota in fondo.
    ["`Plan a send`]})]})]})]})}function q(",
      "`Plan a send`]})]})]}),(0,G.jsx)(`p`,{className:`muted il-cr__nota`,children:IlCr.testi.notaDiOggi()})]})}function q("],
  ],
  'index-Bjs79DLG.js': [
    // Barra in alto: «N online» dal contatore di moduli/presenze.js, lo stesso di «Adesso»; con «Dati reali» (visite non misurate) non c'è.
    ["(function(){let e=document.createElement(`link`).relList;",
      "import{usaPresenti as IlPresenti}from\"../moduli/presenze.js\";(function(){let e=document.createElement(`link`).relList;"],
    ["[l,u]=(0,k.useState)(23);(0,k.useEffect)(()=>{let t=setInterval(()=>u(e=>Math.max(14,Math.min(38,e+(Math.random()<.5?-1:1)*(Math.random()<.7?1:2)))),e(4200));return()=>clearInterval(t)},[]),(0,k.useLayoutEffect)",
      "l=IlPresenti(k);(0,k.useLayoutEffect)"],
    ["children:[(0,A.jsxs)(`a`,{className:`live`,",
      "children:[l!==null&&(0,A.jsxs)(`a`,{className:`live`,"],
  ],
  'settings-FLOWvINR.js': [
    // Impostazioni › Negozio: obiettivo del mese al posto di quello del giorno, facoltativo (con zero non si salvava più nulla). Anche
    // l'email è facoltativa, come sul server: con l'email vuota il modulo rifiutava tutto il resto.
    ["var E=_(),D=n();function O(",
      "import{gt as IlOra,H as IlSoldi}from\"./kit-BLRx7j0_.js\";import*as IlOb from\"../moduli/obiettivo.mjs\";var E=_(),D=n();function O("],
    ["goal:String(e.goal)}",
      "goalMonth:IlOb.testoMensile(e,IlOra())}"],
    ["!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(n.email)&&`email`",
      "n.email.trim()&&!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(n.email.trim())&&`email`"],
    ["!(parseFloat(n.goal)>0)&&`goal`",
      "!IlOb.mensileValido(n.goalMonth)&&`goalMonth`"],
    ["{...n,goal:parseFloat(n.goal)}",
      "{...n,...IlOb.daSalvare(n.goalMonth,IlOra())}"],
    ["value:n[e],onChange:t=>r({...n,[e]:t.target.value})})]})",
      "value:n[e],\"aria-invalid\":i.includes(e)||void 0,onChange:t=>r({...n,[e]:t.target.value})}),a.nota&&(0,D.jsx)(`small`,{className:i.includes(e)?`bad`:``,children:a.nota})]})"],
    ["c(`goal`,`Daily sales goal (€)`,{mode:`decimal`})",
      "c(`goalMonth`,IlOb.TESTI_OBIETTIVO.campo,{mode:`decimal`,nota:IlOb.notaCampo(n.goalMonth,IlOra(),IlSoldi,i.includes(`goalMonth`))})"],
  ],
};
