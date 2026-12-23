// Ticket 13 (grafici, 23/12/2026). Passaggi B e C (bundle `index`, `home`, `products`): commenti accanto alle coppie.
// Passaggio A, Analytics › Sales e Traffic: modifiche al bundle compilato
// `analytics`, applicate per ultime (dopo fasi 1, 2, 4 e ticket 11, 08 e 05; nessuna di loro tocca questo file) da
// `node tools/modifica-bundle.mjs applica|verifica|ripristina`, a partire dalla copia originale in backup/codice/.
// Ogni «da» compare una volta sola.
//
// Le schede Sales e Traffic del bundle originale disegnavano dati che non c'erano: undici mesi fissi della demo più
// ottobre dagli ordini (anche con «Dati reali», da cui «Sales dimostrativa» e «↓100%»), visite e fonti inventate anche
// sui dati reali, nessuna scelta del periodo. Le rifà moduli/analisi.js con i conti di moduli/vendite.mjs (testati in
// verifiche/moduli-vendite.test.mjs): qui il bundle importa i due moduli e passa a creaAnalisi() i componenti e i
// formati del pannello (grafici di index, selettore, pillola, numero animato, icone, miniature, stato vuoto, gsap).
//
// - Import dal kit: la tabella mensile della demo (`et`, solo per la demo) e lo stato vuoto (`o`).
// - Import di creaAnalisi e dei testi di vendite.mjs.
// - IlAn: le due schede, create una volta col runtime jsx e React del bundle.
// - Instradamento di Sales e Traffic alle schede nuove; Builder resta quello originale.
// - Sottotitolo di Sales: il nuovo (non sono più «dodici mesi» fissi); arriva già tradotto da lingua/.
// - Le funzioni V (Sales) e H (Traffic) del bundle originale non servono più e si tolgono intere.
// I testi nuovi stanno in moduli/vendite.mjs con l'inglese in lingua/testi/moduli-conti.mjs: il bundle non ne ha di suoi.

const ARGOMENTI = '{R,L,stato:()=>A,ora:x,canali:g,colori:z,tabella:IlTab,prodotto:O,visite:j,Impilato:I,Area:F,Calore:N,Divisa:M,'
  + 'Seg:S,Delta:_,Numero:w,Icona:D,Miniatura:r,Vuoto:IlVuoto,fmt:{soldi:a,compatto:u,decimali:f,perc:m,num:n},'
  + 'anima:{usa:l,carte:h,righe:p,barre:d,trova:k}}';

// Testo delle funzioni V e H del bundle originale (da «function V(){» a prima di «var U=[{id:`sales`»).
const MORTO = "function V(){let t=(0,L.useRef)(null),n=T(),i=e.map((e,t)=>n.reduce((e,n)=>e+n[t],0)),o=i.reduce((e,t)=>e+t,0),s=g.map((e,t)=>({c:e,v:n[t].reduce((e,t)=>e+t,0)})),c=i[11],f=i[10],v=A.products.map(e=>({p:e,rev:A.orders.reduce((t,n)=>t+n.lines.filter(t=>t.pid===e.id).reduce((e,t)=>e+t.qty*t.price,0),0)})).filter(e=>e.rev>0).sort((e,t)=>t.rev-e.rev).slice(0,6);return l(t,e=>{h(k(e,`.card, .kpi`)),p(k(e,`tbody tr`),{stagger:.025,delay:.3}),d(k(e,`.prev__bar i`),{axis:`x`,delay:.4,stagger:.05})}),(0,R.jsxs)(`div`,{className:`an`,ref:t,children:[(0,R.jsxs)(`div`,{className:`kpis`,children:[(0,R.jsxs)(`div`,{className:`kpi`,style:{\"--kc\":`var(--ch-online)`},children:[(0,R.jsxs)(`div`,{className:`kpi__label`,children:[`Last 12 months`,(0,R.jsx)(`span`,{className:`kpi__ico`,children:(0,R.jsx)(D,{name:`coins`})})]}),(0,R.jsx)(w,{value:o,format:a,className:`kpi__value`}),(0,R.jsx)(`div`,{className:`kpi__foot`,children:(0,R.jsx)(`span`,{children:`Nov 2025 – Oct 2026`})})]}),(0,R.jsxs)(`div`,{className:`kpi`,style:{\"--kc\":`var(--ch-shop)`},children:[(0,R.jsxs)(`div`,{className:`kpi__label`,children:[`October`,(0,R.jsx)(`span`,{className:`kpi__ico`,children:(0,R.jsx)(D,{name:`calendar`})})]}),(0,R.jsx)(w,{value:c,format:a,className:`kpi__value`}),(0,R.jsxs)(`div`,{className:`kpi__foot`,children:[(0,R.jsx)(_,{v:c/f-1}),(0,R.jsx)(`span`,{children:`vs September`})]})]}),(0,R.jsxs)(`div`,{className:`kpi`,style:{\"--kc\":`var(--ch-wholesale)`},children:[(0,R.jsxs)(`div`,{className:`kpi__label`,children:[`Best month`,(0,R.jsx)(`span`,{className:`kpi__ico`,children:(0,R.jsx)(D,{name:`star`})})]}),(0,R.jsxs)(`div`,{className:`kpi__value`,children:[e[i.indexOf(Math.max(...i))],` · `,u(Math.max(...i))]}),(0,R.jsx)(`div`,{className:`kpi__foot`,children:(0,R.jsx)(`span`,{children:`Christmas, every year`})})]}),(0,R.jsxs)(`div`,{className:`kpi`,style:{\"--kc\":`#e9774f`},children:[(0,R.jsxs)(`div`,{className:`kpi__label`,children:[`Monthly average`,(0,R.jsx)(`span`,{className:`kpi__ico`,children:(0,R.jsx)(D,{name:`chart`})})]}),(0,R.jsx)(w,{value:o/12,format:a,className:`kpi__value`}),(0,R.jsx)(`div`,{className:`kpi__foot`,children:(0,R.jsx)(`span`,{children:`all three channels`})})]})]}),(0,R.jsxs)(`section`,{className:`card`,children:[(0,R.jsx)(`div`,{className:`chead`,children:(0,R.jsxs)(`div`,{className:`chead__text`,children:[(0,R.jsx)(`h2`,{children:`Sales by month`}),(0,R.jsx)(`p`,{children:`Online, the shop till and wholesale, stacked`})]})}),(0,R.jsx)(I,{labels:e,series:g.map((e,t)=>({name:e.short,color:z[e.id],values:n[t]})),format:u,height:300}),(0,R.jsxs)(`div`,{className:`an__split`,children:[(0,R.jsx)(M,{label:`Year by channel`,format:a,parts:s.map(({c:e,v:t})=>({name:e.name,value:t,color:z[e.id]}))}),(0,R.jsx)(`div`,{className:`legend`,children:s.map(({c:e,v:t})=>(0,R.jsxs)(`span`,{children:[(0,R.jsx)(`i`,{style:{background:z[e.id]}}),e.name,` · `,a(t),` · `,m(t/o)]},e.id))})]})]}),(0,R.jsxs)(`div`,{className:`an__two`,children:[(0,R.jsxs)(`section`,{className:`card card--flush`,children:[(0,R.jsx)(`div`,{className:`chead`,children:(0,R.jsxs)(`div`,{className:`chead__text`,children:[(0,R.jsx)(`h2`,{children:`Month by month`}),(0,R.jsx)(`p`,{children:`The books, closed through September`})]})}),(0,R.jsx)(`div`,{className:`table-wrap`,children:(0,R.jsxs)(`table`,{className:`table table--stack`,children:[(0,R.jsx)(`thead`,{children:(0,R.jsxs)(`tr`,{children:[(0,R.jsx)(`th`,{children:`Month`}),g.map(e=>(0,R.jsx)(`th`,{className:`r`,children:e.short},e.id)),(0,R.jsx)(`th`,{className:`r`,children:`Total`})]})}),(0,R.jsx)(`tbody`,{children:e.map((e,t)=>({mo:e,i:t})).reverse().map(({mo:e,i:t})=>(0,R.jsxs)(`tr`,{children:[(0,R.jsxs)(`td`,{children:[(0,R.jsxs)(`b`,{children:[e,` `,t<2?`2025`:`2026`]}),t===11&&(0,R.jsx)(`small`,{className:`muted`,children:` · to date`})]}),g.map((e,r)=>(0,R.jsx)(`td`,{className:`r muted`,\"data-label\":e.short,children:a(n[r][t])},e.id)),(0,R.jsx)(`td`,{className:`r amt`,\"data-label\":`Total`,children:a(i[t])})]},e))})]})})]}),(0,R.jsxs)(`section`,{className:`card`,children:[(0,R.jsx)(`div`,{className:`chead`,children:(0,R.jsxs)(`div`,{className:`chead__text`,children:[(0,R.jsx)(`h2`,{children:`Top earners`}),(0,R.jsx)(`p`,{children:`Revenue by product · last 30 days`})]})}),(0,R.jsx)(`div`,{className:`prev`,children:v.map(({p:e,rev:t})=>(0,R.jsxs)(`div`,{className:`prev__row`,children:[(0,R.jsx)(r,{pid:e.id,size:`sm`}),(0,R.jsxs)(`span`,{className:`cell__text`,children:[(0,R.jsx)(`b`,{children:e.name}),(0,R.jsx)(`span`,{className:`prev__bar`,children:(0,R.jsx)(`i`,{style:{transform:`scaleX(${t/v[0].rev})`}})})]}),(0,R.jsx)(`b`,{className:`amt`,children:a(t)})]},e.id))})]})]})]})}function H(){let e=(0,L.useRef)(null),[t,r]=(0,L.useState)(30),i=j(30),a=i.slice(30-t),o=i.slice(0,t).map(e=>Math.round(e*.86)),c=Array.from({length:t},(e,n)=>{let r=new Date(x());return r.setDate(r.getDate()-(t-1-n)),s(r.getTime())}),u=a.reduce((e,t)=>e+t,0),d=y(t).count.reduce((e,t)=>e+t,0),f=[`Mon`,`Tue`,`Wed`,`Thu`,`Fri`,`Sat`,`Sun`],g=[`8a`,`10a`,`12p`,`2p`,`4p`,`6p`,`8p`,`10p`],v=(0,L.useMemo)(()=>f.map((e,t)=>g.map((e,n)=>{let r=[.4,.55,.75,.7,.62,.85,1,.7][n];return Math.round(r*(t>=5?1.25:t===0?.85:1)*140+(t*7+n*3)%11*4)})),[]),b=[{name:`Instagram`,value:.34,color:`var(--ch-online)`},{name:`Google search`,value:.27,color:`var(--ch-shop)`},{name:`Newsletter`,value:.17,color:`var(--ch-wholesale)`},{name:`Direct`,value:.14,color:`#e9774f`},{name:`Pinterest & other`,value:.08,color:`var(--muted)`}];return l(e,e=>{h(k(e,`.card, .kpi`)),p(k(e,`.page-row`),{stagger:.04,delay:.3})}),(0,R.jsxs)(`div`,{className:`an`,ref:e,children:[(0,R.jsxs)(`div`,{className:`kpis`,children:[(0,R.jsxs)(`div`,{className:`kpi`,style:{\"--kc\":`var(--ch-online)`},children:[(0,R.jsxs)(`div`,{className:`kpi__label`,children:[`Visits`,(0,R.jsx)(`span`,{className:`kpi__ico`,children:(0,R.jsx)(D,{name:`eye`})})]}),(0,R.jsx)(w,{value:u,format:n,className:`kpi__value`}),(0,R.jsxs)(`div`,{className:`kpi__foot`,children:[(0,R.jsx)(_,{v:.16}),(0,R.jsxs)(`span`,{children:[`last `,t,` days`]})]})]}),(0,R.jsxs)(`div`,{className:`kpi`,style:{\"--kc\":`var(--ch-shop)`},children:[(0,R.jsxs)(`div`,{className:`kpi__label`,children:[`Conversion`,(0,R.jsx)(`span`,{className:`kpi__ico`,children:(0,R.jsx)(D,{name:`activity`})})]}),(0,R.jsx)(w,{value:d/u,format:e=>m(e,2),className:`kpi__value`}),(0,R.jsx)(`div`,{className:`kpi__foot`,children:(0,R.jsx)(`span`,{children:`visits that bought`})})]}),(0,R.jsxs)(`div`,{className:`kpi`,style:{\"--kc\":`var(--ch-wholesale)`},children:[(0,R.jsxs)(`div`,{className:`kpi__label`,children:[`Basket rate`,(0,R.jsx)(`span`,{className:`kpi__ico`,children:(0,R.jsx)(D,{name:`bag`})})]}),(0,R.jsx)(w,{value:.094,format:e=>m(e,1),className:`kpi__value`}),(0,R.jsxs)(`div`,{className:`kpi__foot`,children:[(0,R.jsx)(_,{v:.04}),(0,R.jsx)(`span`,{children:`added something`})]})]}),(0,R.jsxs)(`div`,{className:`kpi`,style:{\"--kc\":`#e9774f`},children:[(0,R.jsxs)(`div`,{className:`kpi__label`,children:[`Busiest hour`,(0,R.jsx)(`span`,{className:`kpi__ico`,children:(0,R.jsx)(D,{name:`clock`})})]}),(0,R.jsx)(`div`,{className:`kpi__value`,children:`Sat, 8pm`}),(0,R.jsx)(`div`,{className:`kpi__foot`,children:(0,R.jsx)(`span`,{children:`after dinner, phone in hand`})})]})]}),(0,R.jsxs)(`section`,{className:`card`,children:[(0,R.jsxs)(`div`,{className:`chead`,children:[(0,R.jsxs)(`div`,{className:`chead__text`,children:[(0,R.jsx)(`h2`,{children:`Visits`}),(0,R.jsx)(`p`,{children:`Dashed line: the same days a month earlier`})]}),(0,R.jsx)(S,{label:`Range`,value:String(t),onChange:e=>r(e===`14`?14:30),options:[{id:`14`,label:`14 days`},{id:`30`,label:`30 days`}]})]}),(0,R.jsx)(F,{values:a,labels:c,compare:o,compareLabel:`A month before`,format:n,height:250,valueLabel:`visits`})]}),(0,R.jsxs)(`div`,{className:`an__two`,children:[(0,R.jsxs)(`section`,{className:`card`,children:[(0,R.jsx)(`div`,{className:`chead`,children:(0,R.jsxs)(`div`,{className:`chead__text`,children:[(0,R.jsx)(`h2`,{children:`When people visit`}),(0,R.jsx)(`p`,{children:`Average visits by day and hour`})]})}),(0,R.jsx)(N,{rows:f,cols:g,values:v,format:e=>`${e} visits`,peak:[5,6]})]}),(0,R.jsxs)(`section`,{className:`card`,children:[(0,R.jsx)(`div`,{className:`chead`,children:(0,R.jsxs)(`div`,{className:`chead__text`,children:[(0,R.jsx)(`h2`,{children:`Where they come from`}),(0,R.jsxs)(`p`,{children:[`Share of visits · last `,t,` days`]})]})}),(0,R.jsx)(M,{label:`Sources`,format:e=>m(e),parts:b}),(0,R.jsx)(`div`,{className:`sources`,children:b.map(e=>(0,R.jsxs)(`div`,{className:`sources__row`,children:[(0,R.jsx)(`i`,{style:{background:e.color}}),(0,R.jsx)(`span`,{children:e.name}),(0,R.jsx)(`b`,{children:n(u*e.value)}),(0,R.jsx)(`small`,{className:`muted`,children:m(e.value)})]},e.name))}),(0,R.jsx)(`div`,{className:`section-label`,children:`Top pages`}),A.pages.filter(e=>e.status===`live`).slice(0,4).map(e=>(0,R.jsxs)(`div`,{className:`page-row`,children:[(0,R.jsxs)(`span`,{className:`cell__text`,children:[(0,R.jsx)(`b`,{children:e.title}),(0,R.jsx)(`small`,{children:e.path})]}),(0,R.jsx)(`b`,{children:n(e.views)})]},e.id))]})]})]})}";

export const MODIFICHE_T13 = {
  'analytics-D8Gaon-6.js': [
    ['import{$ as e,At as t,B as n,', 'import{et as IlTab,o as IlVuoto,$ as e,At as t,B as n,'],
    ['from"./index-Bjs79DLG.js";',
      'from"./index-Bjs79DLG.js";import{creaAnalisi as IlCrea}from"../moduli/analisi.js";import{TESTI as IlTV}from"../moduli/vendite.mjs";'],
    ['wholesale:`var(--ch-wholesale)`};function B({sub:e})',
      `wholesale:\`var(--ch-wholesale)\`};var IlAn=IlCrea(${ARGOMENTI});function B({sub:e})`],
    ['sub:e===`sales`?`Twelve months of sales, split by where they happened.`:', 'sub:e===`sales`?IlTV.sottotitoloVendite:'],
    ['e===`sales`&&(0,R.jsx)(V,{}),e===`traffic`&&(0,R.jsx)(H,{}),',
      'e===`sales`&&(0,R.jsx)(IlAn.Vendite,{}),e===`traffic`&&(0,R.jsx)(IlAn.Visite,{}),'],
    [MORTO, ''],
  ],
  // ── Passaggio B, Dashboard ──
  // Grafico impilato e assi (index): tacche intere senza ripetizioni (prima «0, 1, 1, 2, 2 €»), linea tratteggiata del
  // periodo prima (compare/compareLabel, facoltativi) con la sua riga nel suggerimento, nessun bordo per un canale a zero.
  // L'effetto che ridisegna guarda anche i valori del confronto: accendendolo senza cambiare scala il tracciato era vuoto.
  'index-Bjs79DLG.js': [
    // Curva dei grafici: i punti di controllo restano fra i due valori vicini (prima, con vendite rade, scendeva sotto lo zero).
    ["t+=` C${(i[0]+(a[0]-r[0])/6).toFixed(1)},${(i[1]+(a[1]-r[1])/6).toFixed(1)} ${(a[0]-(o[0]-i[0])/6).toFixed(1)},${(a[1]-(o[1]-i[1])/6).toFixed(1)} ",
      "let IlP=t=>{let n=e[t][1],r=n-(e[t-1]??e[t])[1],i=(e[t+1]??e[t])[1]-n;return!t||t===e.length-1?(r+i)/6:r*i<=0?0:Math.sign(r)*Math.min(Math.abs(r+i)/6,Math.abs(r),Math.abs(i))};t+=` C${(i[0]+(a[0]-r[0])/6).toFixed(1)},${(i[1]+IlP(n)).toFixed(1)} ${(a[0]-(o[0]-i[0])/6).toFixed(1)},${(a[1]-IlP(n+1)).toFixed(1)} "],
    // Anello del giorno nella barra laterale: ricavi di oggi con lo stesso conto della Dashboard (prima la somma grezza delle
    // righe, rimborsi compresi); senza obiettivo (0) divideva per zero.
    ['from"./kit-BLRx7j0_.js";', 'from"./kit-BLRx7j0_.js";import{ricaviOggi as IlOggi}from"../moduli/vendite.mjs";'],
    ["let f=ee(1),p=O.settings.goal;", "let f={sales:IlOggi(O,ge())},p=O.settings.goal;"],
    ["\"data-tip\":a?`Today ${u(f.sales)} of ${u(p)}`:void 0,\"aria-label\":`Today's sales ${u(f.sales)} of a ${u(p)} goal`",
      "\"data-tip\":a?p?`Today ${u(f.sales)} of ${u(p)}`:`No daily goal set`:void 0,\"aria-label\":p?`Today's sales ${u(f.sales)} of a ${u(p)} goal`:`No daily goal set`"],
    ["(0,A.jsx)(Ge,{value:f.sales/p,size:44,stroke:5,children:(0,A.jsxs)(`b`,{children:[Math.round(f.sales/p*100),`%`]})})",
      "(0,A.jsx)(Ge,{value:p?f.sales/p:0,size:44,stroke:5,children:p?(0,A.jsxs)(`b`,{children:[Math.round(f.sales/p*100),`%`]}):(0,A.jsx)(`b`,{children:`—`})})"],
    ["(0,A.jsxs)(`small`,{children:[`of a `,u(p),` goal`]})",
      "!p?(0,A.jsx)(`small`,{children:`No daily goal set`}):(0,A.jsxs)(`small`,{children:[`of a `,u(p),` goal`]})"],
    ["function Be(e,t=4){let n=e/t,r=10**Math.floor(Math.log10(n||1)),i=[1,2,2.5,5,10].map(e=>e*r).find(e=>e>=n)??n;",
      "function Be(e,t=4){let n=e/t,r=10**Math.floor(Math.log10(n||1)),i=Math.max(1,(r<10?[1,2,5,10]:[1,2,2.5,5,10]).map(e=>e*r).find(e=>e>=n)??n);"],
    ["function Ke({labels:e,series:t,format:r,height:i=260,upto:a}){let o=",
      "function Ke({labels:e,series:t,format:r,height:i=260,upto:a,compare:IlC,compareLabel:IlCN}){let IlCR=(0,k.useRef)(null),o="],
    ["v=Be(Math.max(..._,1)*1.12)",
      "v=Be(Math.max(..._,...(IlC??[]),1)*1.12)"],
    ["c.current[r]?.setAttribute(`d`,a)})},ne=",
      "c.current[r]?.setAttribute(`d`,a)}),IlC&&IlCR.current?.setAttribute(`d`,He(IlC.slice(0,g+1).map((e,n)=>[ee(n),t(e)])))},ne="],
    ["(0,k.useLayoutEffect)(()=>{te()},[l]);let re=",
      "(0,k.useLayoutEffect)(()=>{te()},[l,(IlC??[]).join(`,`)]);let re="],
    ["className:`stack-chart__edge`,stroke:e.color},t))",
      "className:`stack-chart__edge`,stroke:e.color,style:{opacity:+e.values.some(e=>e>0)}},t)),IlC&&(0,A.jsx)(`path`,{ref:IlCR,className:`area__cmp il-cmp-linea`})"],
    ["top:Math.max(0,ae-118)",
      "top:Math.max(0,ae-(IlC?142:118))"],
    ["(0,A.jsx)(`em`,{children:r(e.values[d]??0)})]},e.name))]})]})}",
      "(0,A.jsx)(`em`,{children:r(e.values[d]??0)})]},e.name)),IlC&&(0,A.jsxs)(`small`,{className:`charttip__row`,children:[(0,A.jsx)(`i`,{className:`il-cmp`}),IlCN,(0,A.jsx)(`em`,{children:r(IlC[d]??0)})]})]})]})}"],
  ],
  // Home: riquadro grande, obiettivo del mese e conti dei riquadri da moduli/cruscotto.js (prima, anche nei «Dati reali»,
  // «30 giorni» e «12 mesi» leggevano la tabella fissa della demo); visite, imbuto e spunto inventati solo nella demo.
  'home-Cg7QG5Xk.js': [
    ["import{d as H,g as U,",
      "import{_ as IlDivisa,d as H,g as U,"],
    ["from\"./index-Bjs79DLG.js\";",
      "from\"./index-Bjs79DLG.js\";import{creaCruscotto as IlCrea}from\"../moduli/cruscotto.js\";"],
    ["function ye(t){if(t===`today`){let e=z();return{labels:e.labels,byCh:e.byCh,upto:e.upto}}if(t===`12m`)return{labels:e,byCh:N(),upto:11};let n=t===`7d`?7:30,r=C(n);return{labels:Array.from({length:n},(e,t)=>{let r=new Date(E());return r.setDate(r.getDate()-(n-1-t)),n===7?r.toLocaleDateString((globalThis.__ilLocale||`en-GB`),{weekday:`short`,day:`numeric`}):f(r.getTime())}),byCh:r.byCh,upto:n-1}}function be(e,t){if(e===`7d`)return{delta:t/(m(7,7).sales||1)-1,vs:`vs the week before`};if(e===`30d`)return{delta:t/x.reduce((e,t)=>e+w[t.id][10],0)-1,vs:`vs September`};if(e===`today`){let e=new Date(E()).getHours()+new Date(E()).getMinutes()/60,n=V.orders.filter(t=>M(t.t)===-7&&new Date(t.t).getHours()+new Date(t.t).getMinutes()/60<=e).reduce((e,t)=>e+O(t),0);return{delta:n?t/n-1:NaN,vs:`vs last Friday by now`}}return{delta:NaN,vs:`${l(x.reduce((e,t)=>e+w[t.id].slice(0,11).reduce((e,t)=>e+t,0),0)/11)} a month on average`}}",
      "var IlCr=IlCrea({R:G,L:W,stato:()=>V,ora:E,canali:x,colori:ve,tabella:w,visite:fe,Impilato:_e,Divisa:IlDivisa,Anello:U,Seg:D,Delta:S,Numero:k,Icona:I,Vuoto:F,fmt:{soldi:l,compatto:_,decimali:y,perc:b}});"],
    ["[r,d]=(0,W.useState)(`7d`),[f,g]=(0,W.useState)([]),w=(0,W.useMemo)(()=>ye(r),[r,V.orders.length]),T=x.map((e,t)=>({name:e.short,color:ve[e.id],values:f.includes(e.id)?w.byCh[t].map(()=>0):w.byCh[t]})),O=T.reduce((e,t)=>e+t.values.slice(0,w.upto+1).reduce((e,t)=>e+t,0),0),j=be(r,O),M=x.map((e,t)=>({c:e,v:w.byCh[t].slice(0,w.upto+1).reduce((e,t)=>e+t,0)})),",
      ""],
    ["R=C(14),z=fe(14),U=N.orders/z.slice(7).reduce((e,t)=>e+t,0),K=P.orders/z.slice(0,7).reduce((e,t)=>e+t,0),",
      "IlT=IlCr.riquadri(),"],
    ["Q=m(1),xe=V.settings.goal,Se=ue()",
      "Se=ue()"],
    ["(0,G.jsxs)(`section`,{className:`card hero`,\"aria-label\":`Sales by channel`,children:[(0,G.jsxs)(`div`,{className:`hero__head`,children:[(0,G.jsxs)(`div`,{className:`hero__fig`,children:[(0,G.jsxs)(`span`,{className:`hero__label`,children:[`Sales · `,r===`today`?`today so far`:r===`7d`?`last 7 days`:r===`30d`?`last 30 days`:`last 12 months`]}),(0,G.jsxs)(`div`,{className:`hero__num`,children:[(0,G.jsx)(k,{value:O,format:y,className:`hero__value`,duration:.9}),isFinite(j.delta)&&(0,G.jsx)(S,{v:j.delta})]}),(0,G.jsx)(`small`,{className:`muted`,children:j.vs})]}),(0,G.jsx)(D,{label:`Range`,value:r,onChange:d,options:[{id:`today`,label:`Today`},{id:`7d`,label:`7 days`},{id:`30d`,label:`30 days`},{id:`12m`,label:`12 months`}]})]}),(0,G.jsx)(`div`,{className:`hero__chips chips`,role:`group`,\"aria-label\":`Channels`,children:M.map(({c:e,v:t})=>{let n=!f.includes(e.id);return(0,G.jsxs)(`button`,{type:`button`,className:`chip chip--ch chip--${e.id}`,\"aria-pressed\":n,onClick:()=>g(t=>n?t.length<2?[...t,e.id]:t:t.filter(t=>t!==e.id)),children:[(0,G.jsx)(`i`,{}),e.short,(0,G.jsx)(`b`,{children:_(t)})]},e.id)})}),(0,G.jsx)(_e,{labels:w.labels,series:T,format:_,height:innerWidth>=1280?352:innerWidth>760?280:230,upto:w.upto})]}),",
      "(0,G.jsx)(IlCr.Eroe,{}),"],
    ["(0,G.jsx)(J,{goal:xe,today:Q.sales,orders:Q.orders})",
      "(0,G.jsx)(J,{})"],
    ["(0,G.jsx)(q,{label:`Orders`,icon:`receipt`,color:`var(--ch-online)`,value:N.orders,fmt:n,delta:N.orders/P.orders-1,spark:R.count.slice(7),sub:`last 7 days`}),(0,G.jsx)(q,{label:`Average order`,icon:`bag`,color:`var(--ch-wholesale)`,value:N.aov,fmt:y,delta:N.aov/P.aov-1,spark:R.byCh[0].slice(7).map((e,t)=>e/(R.count[7+t]||1)),sub:`per order`}),(0,G.jsx)(q,{label:`Conversion`,icon:`activity`,color:`var(--ch-shop)`,value:U,fmt:e=>b(e,2),delta:U/K-1,spark:R.count.slice(7).map((e,t)=>e/(z[7+t]||1)),sub:`of shop visits`}),(0,G.jsx)(q,{label:`Returning`,icon:`heart`,color:`#e9774f`,value:N.returning/(N.customers||1),fmt:e=>b(e),delta:N.returning/(N.customers||1)/(P.returning/(P.customers||1))-1,spark:[31,33,30,35,36,34,38],sub:`customers back again`})",
      "(0,G.jsx)(q,{label:`Orders`,icon:`receipt`,color:`var(--ch-online)`,value:IlT.ordini.valore,fmt:n,delta:IlT.ordini.variazione,spark:IlT.ordini.serie,sub:`last 7 days`}),(0,G.jsx)(q,{label:`Average order`,icon:`bag`,color:`var(--ch-wholesale)`,value:IlT.medio.valore,fmt:y,delta:IlT.medio.variazione,spark:IlT.medio.serie,sub:`per order`}),(0,G.jsx)(q,{label:`Conversion`,icon:`activity`,color:`var(--ch-shop)`,value:IlT.conversione.valore,fmt:IlT.conversione.formato,delta:IlT.conversione.variazione,spark:IlT.conversione.serie,sub:IlCr.reale()?IlCr.testi.nonMisurate:`of shop visits`}),(0,G.jsx)(q,{label:`Returning`,icon:`heart`,color:`#e9774f`,value:N.returning/(N.customers||1),fmt:e=>b(e),delta:N.returning/(N.customers||1)/(P.returning/(P.customers||1))-1,spark:IlT.ritorno.serie,sub:`customers back again`})"],
    ["(0,G.jsx)(T,{values:o,color:n})",
      "o&&(0,G.jsx)(T,{values:o,color:n})"],
    ["function J({goal:e,today:n,orders:i}){",
      "function J(){"],
    ["(0,W.useEffect)(()=>{let e=setInterval(",
      "(0,W.useEffect)(()=>{if(IlCr.reale())return;let e=setInterval("],
    ["(0,G.jsx)(`p`,{children:`On the online shop`})",
      "(0,G.jsx)(`p`,{children:IlCr.reale()?IlCr.testi.visite:`On the online shop`})"],
    [",(0,G.jsxs)(`span`,{className:`live`,children:[(0,G.jsx)(`i`,{}),`Live`]})]",
      ",!IlCr.reale()&&(0,G.jsxs)(`span`,{className:`live`,children:[(0,G.jsx)(`i`,{}),`Live`]})]"],
    ["\"aria-live\":`polite`,children:a})",
      "\"aria-live\":`polite`,children:IlCr.reale()?`—`:a})"],
    ["(0,G.jsx)(T,{values:c,w:110,h:40,color:`var(--ch-online)`})",
      "!IlCr.reale()&&(0,G.jsx)(T,{values:c,w:110,h:40,color:`var(--ch-online)`})"],
    ["transform:`scaleX(${Math.max(.06,e.n/(a||1))})`",
      "width:`${IlCr.reale()?0:Math.max(.06,Math.min(1,e.n/(a||1)))*100}%`"],
    // L'animazione d'ingresso del kit alla fine cancella `transform`: con scaleX le barre di «Adesso» e «Più venduti» tornavano piene.
    ["(0,G.jsx)(`i`,{style:{transform:`scaleX(${t/(Z[0].n||1)})`}})",
      "(0,G.jsx)(`i`,{style:{width:`${t/(Z[0].n||1)*100}%`}})"],
    ["(0,G.jsx)(`b`,{children:e.n})]},e.label)",
      "(0,G.jsx)(`b`,{children:IlCr.reale()?`—`:e.n})]},e.label)"],
    ["(0,G.jsxs)(`div`,{className:`live-pane__goal`,ref:p,children:[(0,G.jsx)(U,{value:n/e,size:64,stroke:7,children:(0,G.jsxs)(`b`,{children:[Math.min(999,Math.round(n/e*100)),`%`]})}),(0,G.jsxs)(`span`,{className:`cell__text`,children:[(0,G.jsxs)(`b`,{children:[l(n),` of `,l(e)]}),(0,G.jsxs)(`small`,{children:[`Today’s goal · `,i,` orders so far`]})]}),(0,G.jsx)(`a`,{className:`ibtn ibtn--sm`,href:`#/settings/store`,\"aria-label\":`Change the daily goal`,children:(0,G.jsx)(I,{name:`edit`})})]})",
      "(0,G.jsx)(IlCr.Obiettivo,{rif:p})"],
    ["(0,G.jsxs)(`h3`,{children:[`The Autumn Edit email brought in `,l(V.campaigns.find(e=>e.id===`m1`)?.revenue??0)]})",
      "IlCr.reale()?(0,G.jsx)(`h3`,{children:IlCr.testi.spuntoTitolo}):(0,G.jsxs)(`h3`,{children:[`The Autumn Edit email brought in `,l(V.campaigns.find(e=>e.id===`m1`)?.revenue??0)]})"],
    ["(0,G.jsx)(`p`,{children:`Orders jumped 60%",
      "(0,G.jsx)(`p`,{children:IlCr.reale()?IlCr.testi.spuntoTesto:`Orders jumped 60%"],
  ],
  // ── Passaggio C, Collections ──
  // Quota e pezzi per collezione dagli ordini (prima: pezzi × prezzo di oggi); prodotto ripetuto nella collezione contato una volta.
  'products-DkARKCT7.js': [
    ["from\"./index-Bjs79DLG.js\";var K=N(),q=s();",
      "from\"./index-Bjs79DLG.js\";import{creaQuota as IlCrea}from\"../moduli/quota-collezioni.js\";var K=N(),q=s(),IlQ=IlCrea({R:q,stato:()=>H,ora:T,Vuoto:P,fmt:{perc:v,num:e}});"],
    ["{W(V(e,`.coll`),{stagger:.06})});let t=e=>k({",
      "{W(V(e,`.coll`),{stagger:.06})});let IlPc=IlQ.calcola(),t=e=>k({"],
    ["return(0,q.jsxs)(`div`,{className:`colls`,ref:e,children:[H.collections.map(",
      "return(0,q.jsxs)(q.Fragment,{children:[(0,q.jsxs)(`div`,{className:`colls`,ref:e,children:[H.collections.map("],
    ["let r=e.products.map(e=>B(e)).filter(Boolean),o=r.reduce((e,t)=>e+p(t.id)*t.price,0);",
      "let r=[...new Set(e.products)].map(e=>B(e)).filter(Boolean),o=IlPc.di(e.id);"],
    ["children:e.desc}),(0,q.jsxs)(`div`,{className:`coll__foot`",
      "children:e.desc}),(0,q.jsx)(IlQ.Quota,{riga:o}),(0,q.jsxs)(`div`,{className:`coll__foot`"],
    ["(0,q.jsx)(`b`,{children:a(o)})",
      "(0,q.jsx)(`b`,{children:a(o.ricavi)})"],
    ["children:`Group products for the online shop`})]})]})}",
      "children:`Group products for the online shop`})]})]}),(0,q.jsx)(IlQ.Grafico,{righe:IlPc.righe})]})}"],
  ],
};
