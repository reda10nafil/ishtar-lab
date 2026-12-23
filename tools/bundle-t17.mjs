// Modifiche ai bundle per il ticket 17 (Prodotti come nel riferimento, 23/12/2026): coppie [testo da trovare, testo nuovo],
// applicate per ultime da tools/modifica-bundle.mjs sul file già passato dalle fasi e dai ticket 11, 08, 05, 13 e 16. Alcune
// riscrivono apposta testi messi dalla fase 2 e dal ticket 13. I componenti stanno in moduli/prodotti.js, i conti in
// moduli/prodotti.mjs e moduli/vendite.mjs.
export const MODIFICHE_T17 = {
  'products-DkARKCT7.js': [
    // Componenti di moduli/prodotti.js: ricevono dal bundle il kit, lo stato e le animazioni.
    ["import{creaQuota as IlCrea}from\"../moduli/quota-collezioni.js\";",
      "import{creaQuota as IlCrea}from\"../moduli/quota-collezioni.js\";import{creaProdotti as IlCreaP}from\"../moduli/prodotti.js\";"],
    ["Vuoto:P,fmt:{perc:v,num:e}});",
      "Vuoto:P,fmt:{perc:v,num:e}}),IlPr=IlCreaP({R:q,L:K,stato:()=>H,ora:T,livello:h,muta:O,registra:S,avvisa:i,usaEntrata:m,entraSchede:y,entraRighe:_,trova:V,Icona:I,Numero:D,Seg:E,Passo:z,Barra:A,Miniatura:n,Vuoto:P,fmt:{soldi:a,decimali:g,perc:v,num:e}});"],
    // Testata: articoli non archiviati (lo stesso numero di «Tutti») e quanti sono in vendita.
    ["sub:e===`catalogue`?`${H.products.length} items · Ishtar Lab catalogue`:",
      "sub:e===`catalogue`?IlPr.sottotitolo(H.products):"],
    ["e===`inventory`&&(0,q.jsx)(ee,{})",
      "e===`inventory`&&(0,q.jsx)(IlPr.Scorte,{})"],
    // Scheda: venduti con lo stesso conto di tutta la pagina, margine senza divisioni per zero, «In vendita» al posto di «Attivi».
    ["s=Array.from({length:14},(t,n)=>H.orders.filter(e=>j(e.t)===n-13).reduce((t,n)=>t+n.lines.filter(t=>t.pid===e).reduce((e,t)=>e+t.qty,0),0)),c=p(e,30),",
      "s=IlPr.ultimi14(e),c=IlPr.conti().di(e),"],
    ["children:v(1-t.cost/t.price)})",
      "children:IlPr.margine(t)})"],
    ["(0,q.jsx)(`b`,{children:`Active`})",
      "(0,q.jsx)(`b`,{children:`On sale`})"],
    ["(0,q.jsx)(f,{label:`Active`,checked:",
      "(0,q.jsx)(f,{label:`On sale`,checked:"],
    ["(0,q.jsxs)(`small`,{children:[`Cost to make `,g(t.cost)]})",
      "(0,q.jsx)(`small`,{children:`Change it here, then press Enter`})"],
    ["\"aria-label\":`Price in pounds`",
      "\"aria-label\":`Price in euros`"],
    // Scorte della scheda: copertura al ritmo attuale, punto di riordino modificabile, merce in arrivo con «Riordina» / «Ricevi».
    ["(0,q.jsxs)(`small`,{children:[X(t),` · reorder at `,t.reorder]})",
      "(0,q.jsx)(`small`,{children:IlPr.durata(t)})"],
    ["onInc:()=>O(()=>{t.stock++})})]}),(0,q.jsxs)(`dl`,{className:`dl`,style:{marginTop:16}",
      "onInc:()=>O(()=>{t.stock++})})]}),(0,q.jsx)(IlPr.Rifornimento,{p:t}),(0,q.jsxs)(`dl`,{className:`dl`,style:{marginTop:16}"],
    ["(0,q.jsx)(`dd`,{children:t.size}),",
      "(0,q.jsx)(`dd`,{children:t.size}),(0,q.jsx)(`dt`,{children:`Colour`}),(0,q.jsx)(`dd`,{children:t.color||`—`}),"],
    ["(0,q.jsx)(`dd`,{children:u.length?u.map(e=>e.name).join(`, `):`—`})]})]})}",
      "(0,q.jsx)(`dd`,{children:u.length?u.map(e=>e.name).join(`, `):`—`})]}),(0,q.jsx)(IlPr.DaSempre,{p:t}),(0,q.jsx)(IlPr.Recensioni,{p:t})]})}"],
    // Catalogo: si parte da attivi e bozze insieme, dal più venduto; l’ordine nuovo si anima come il cambio di tipo.
    ["[l,d]=(0,K.useState)(`draft`)",
      "[l,d]=(0,K.useState)(`correnti`),[IlO,IlSo]=(0,K.useState)(`venduti`),IlC=IlPr.conti()"],
    ["w=H.products.filter(e=>e.status===l&&(a===`all`||e.kind===a)&&(!S||e.name.toLowerCase().includes(S)||e.notes.toLowerCase().includes(S)||e.sku.toLowerCase().includes(S))),T=(0,K.useRef)(null),",
      "w=IlPr.ordina(H.products.filter(e=>IlPr.nelFiltro(e,l)&&(a===`all`||e.kind===a)&&(!S||e.name.toLowerCase().includes(S)||e.notes.toLowerCase().includes(S)||e.sku.toLowerCase().includes(S))),IlO,IlC),T=(0,K.useRef)(null),IlOrd=e=>{let t=i.current;t&&f===`grid`&&!c()&&(T.current=C.getState(V(t,`.ptile`))),IlSo(e)},"],
    ["_(V(e,`tbody tr`),{stagger:.02})},[a,l,f])",
      "_(V(e,`tbody tr`),{stagger:.02})},[a,l,f,IlO])"],
    ["(0,q.jsxs)(`div`,{className:`toolbar__end`,children:[(0,q.jsx)(E,{label:`Status`,value:l,onChange:d,options:[{id:`active`",
      "(0,q.jsxs)(`div`,{className:`toolbar__end il-prod__strumenti`,children:[(0,q.jsx)(IlPr.Ordina,{valore:IlO,cambia:IlOrd}),(0,q.jsx)(E,{label:`Status`,value:l,onChange:d,options:[{id:`correnti`,label:IlPr.testi.attiviEBozze},{id:`active`"],
    ["let t=H.products.filter(t=>t.status===l&&(e===`all`||t.kind===e)).length",
      "let t=H.products.filter(t=>IlPr.nelFiltro(t,l)&&(e===`all`||t.kind===e)).length"],
    ["(0,q.jsxs)(`small`,{children:[e.kind,` · `,e.size]})]})",
      "(0,q.jsxs)(`small`,{children:[e.kind,` · `,e.size]}),(0,q.jsx)(IlPr.Venduti,{p:e,pezzi:IlC.di(e.id),stato:l})]})"],
    ["(0,q.jsx)(`small`,{children:e.sku})",
      "(0,q.jsx)(`small`,{children:IlPr.sottoSku(e,l)})"],
    ["\"data-label\":`Sold · 30d`,children:p(e.id)})",
      "\"data-label\":`Sold · 30d`,children:IlC.di(e.id)})"],
    ["(0,q.jsx)(P,{icon:`candle`,title:`Nothing here`,body:S?`No ${l===`active`?`products on sale`:l} match “${b}”.`:",
      "(0,q.jsx)(P,{icon:`box`,title:`Nothing here`,body:S?IlPr.testi.nessuno(b):"],
    ["onClick:()=>{s(`all`),x(``)}",
      "onClick:()=>{s(`all`),d(`correnti`),x(``)}"],
    // Giacenza: «Scorte basse · 3», non solo il colore; singolare giusto.
    ["X=e=>e.stock<=0?`Sold out`:`${e.stock} in stock`;",
      "X=e=>IlPr.giacenza(e);"],
    // Inventario: la tabella vecchia (e il suo «Pour») lascia il posto a Scorte di moduli/prodotti.js.
    ["function ee(){let t=(0,K.useRef)(null),[r,o]=(0,K.useState)(`all`),s=H.products.filter(e=>e.status!==`archived`),c=s.filter(e=>r===`all`||h(e)!==`ok`||e.incoming>0).sort((e,t)=>e.stock/(e.reorder||1)-t.stock/(t.reorder||1)),l=s.reduce((e,t)=>e+t.stock*t.cost,0),u=s.reduce((e,t)=>e+t.stock,0),d=s.reduce((e,t)=>e+t.incoming,0);m(t,e=>{y(V(e,`.card, .ostat`)),_(V(e,`tbody tr`),{stagger:.025,delay:.2})},[r]);let f=e=>{let t=Math.max(24,e.reorder*2-e.stock);O(()=>{e.incoming+=t,S(`started a pour of ${t} ${e.name}`,`drop`,`products/inventory`)}),i(`Pour of ${t} ${e.name} on the workshop list`,{undo:()=>O(()=>{e.incoming-=t})})},g=e=>{let t=e.incoming;O(()=>{e.stock+=t,e.incoming=0,S(`shelved ${t} ${e.name}`,`box`,`products/inventory`)}),i(`${t} ${e.name} on the shelf`,{undo:()=>O(()=>{e.stock-=t,e.incoming=t})})};return(0,q.jsxs)(`div`,{ref:t,children:[(0,q.jsxs)(`div`,{className:`ostats ostats--3`,children:[(0,q.jsxs)(`div`,{className:`ostat glass`,children:[(0,q.jsx)(`span`,{className:`ostat__ico tone--accent`,children:(0,q.jsx)(I,{name:`coins`})}),(0,q.jsxs)(`span`,{children:[(0,q.jsx)(D,{value:l,format:a,className:`ostat__v`}),(0,q.jsx)(`small`,{children:`Stock value at cost`})]})]}),(0,q.jsxs)(`div`,{className:`ostat glass`,children:[(0,q.jsx)(`span`,{className:`ostat__ico tone--info`,children:(0,q.jsx)(I,{name:`box`})}),(0,q.jsxs)(`span`,{children:[(0,q.jsx)(D,{value:u,format:e,className:`ostat__v`}),(0,q.jsx)(`small`,{children:`Units available`})]})]}),(0,q.jsxs)(`div`,{className:`ostat glass`,children:[(0,q.jsx)(`span`,{className:`ostat__ico tone--warn`,children:(0,q.jsx)(I,{name:`drop`})}),(0,q.jsxs)(`span`,{children:[(0,q.jsx)(D,{value:d,format:e,className:`ostat__v`}),(0,q.jsx)(`small`,{children:`Incoming quantity`})]})]})]}),(0,q.jsxs)(`section`,{className:`card card--flush`,children:[(0,q.jsxs)(`div`,{className:`chead`,children:[(0,q.jsxs)(`div`,{className:`chead__text`,children:[(0,q.jsx)(`h2`,{children:`Stock`}),(0,q.jsx)(`p`,{children:`Lowest first, against each product’s reorder point`})]}),(0,q.jsx)(E,{label:`Show`,value:r,onChange:o,options:[{id:`all`,label:`Everything`},{id:`low`,label:`Needs attention`}]})]}),c.length?(0,q.jsx)(`div`,{className:`table-wrap`,children:(0,q.jsxs)(`table`,{className:`table table--stack inv-table`,children:[(0,q.jsx)(`thead`,{children:(0,q.jsxs)(`tr`,{children:[(0,q.jsx)(`th`,{children:`Product`}),(0,q.jsx)(`th`,{children:`Level`}),(0,q.jsx)(`th`,{className:`r`,children:`Sold · 30d`}),(0,q.jsx)(`th`,{className:`r`,children:`Days left`}),(0,q.jsx)(`th`,{children:`Count`}),(0,q.jsx)(`th`,{className:`r`,children:`Incoming`})]})}),(0,q.jsx)(`tbody`,{children:c.map(e=>{let t=h(e),r=p(e.id,30)/30,i=r?Math.floor(e.stock/r):1/0;return(0,q.jsxs)(`tr`,{children:[(0,q.jsx)(`td`,{children:(0,q.jsxs)(`span`,{className:`cell`,children:[(0,q.jsx)(n,{pid:e.id,size:`sm`}),(0,q.jsxs)(`span`,{className:`cell__text`,children:[(0,q.jsx)(`b`,{children:e.name}),(0,q.jsxs)(`small`,{children:[e.status===`draft`?`Draft · `:``,`reorder at `,e.reorder]})]})]})}),(0,q.jsx)(`td`,{\"data-label\":`Level`,children:(0,q.jsxs)(`span`,{className:`inv-level`,children:[(0,q.jsx)(A,{value:e.stock,max:Math.max(e.reorder*2.5,e.stock),tone:t===`out`?`out`:t===`low`?`low`:void 0}),(0,q.jsx)(`small`,{className:t===`ok`?`muted`:t===`low`?`warn`:`bad`,children:e.stock})]})}),(0,q.jsx)(`td`,{className:`r`,\"data-label\":`Sold · 30d`,children:p(e.id,30)}),(0,q.jsx)(`td`,{className:`r ${i<7?`bad`:i<14?`warn`:``}`,\"data-label\":`Days left`,children:i===1/0?`—`:i>99?`99+`:i}),(0,q.jsx)(`td`,{\"data-label\":`Count`,children:(0,q.jsx)(z,{label:`${e.name} units`,value:e.stock,onDec:()=>O(()=>{e.stock=Math.max(0,e.stock-1)}),onInc:()=>O(()=>{e.stock++})})}),(0,q.jsx)(`td`,{className:`r`,\"data-label\":`Incoming`,children:e.incoming>0?(0,q.jsxs)(`button`,{type:`button`,className:`btn btn--sm btn--primary`,onClick:()=>g(e),children:[(0,q.jsx)(I,{name:`box`}),`Receive `,e.incoming]}):(0,q.jsxs)(`button`,{type:`button`,className:`btn btn--sm`,onClick:()=>f(e),children:[(0,q.jsx)(I,{name:`drop`}),`Reorder`]})})]},e.id)})})]})}):(0,q.jsx)(P,{icon:`check`,title:`Nothing needs attention`,body:`Every product is above its reorder point.`})]})]})}",
      ""],
    // Collezioni: singolare giusto e pezzi in magazzino.
    ["return(0,q.jsxs)(`article`,{className:`coll glass`",
      "let[IlN,IlM]=IlPr.prodottiEPezzi(r);return(0,q.jsxs)(`article`,{className:`coll glass`"],
    ["(0,q.jsxs)(`span`,{children:[(0,q.jsx)(`b`,{children:r.length}),` products`]}),",
      "(0,q.jsxs)(`span`,{className:`il-prod__piede`,children:[(0,q.jsxs)(`span`,{children:[(0,q.jsx)(`b`,{children:r.length}),` `,IlN,` · `,IlM]}),"],
    ["(0,q.jsx)(`b`,{children:a(o.ricavi)}),` · 30 days`]}),",
      "(0,q.jsx)(`b`,{children:a(o.ricavi)}),` · 30 days`]})]}),"],
  ],
};
