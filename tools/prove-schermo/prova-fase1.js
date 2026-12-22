async (page) => {
  // Modello della prova della fase 1: `node tools/modifica-bundle.mjs prova [--finta]` lo copia in prova-fase1.js con le
  // modifiche ai bundle al posto del segnaposto. I bundle modificati arrivano al browser con page.route: i file del
  // pannello restano com'erano. Controlla menu, Settings e Help fissi, menu ridotto, foglio «More», briciola, titolo,
  // ricerca rapida e la scheda Packing board. Screenshot in outputs/riferimento-fase1/prova/.
  const MODIFICHE = {"kit-BLRx7j0_.js":[["To=[`home`,`orders`,`products`,`customers`,`chats`,`analytics`,`marketing`,`discounts`,","To=[`home`,`orders`,`products`,`customers`,`chats`,`analytics`,`marketing`,`finances`,`invoices`,`discounts`,"],["var wo={orders:[{id:`all`,label:`All orders`},","var wo={orders:[{id:`all`,label:`All orders`},{id:`packing`,label:`Packing board`},"],["analytics:[{id:`sales`,label:`Sales`},","finances:[{id:`overview`,label:`Profit & loss`},{id:`payouts`,label:`Payouts`},{id:`expenses`,label:`Expenses`}],analytics:[{id:`sales`,label:`Sales`},"],["var Ls=new Intl.NumberFormat(`en-GB`),","var Ls=new Intl.NumberFormat((globalThis.__ilLocale||`en-GB`),{useGrouping:`always`}),"],["Rs=new Intl.NumberFormat(`en-GB`,{sty","Rs=new Intl.NumberFormat((globalThis.__ilLocale||`en-GB`),{useGrouping:`always`,sty"],["zs=new Intl.NumberFormat(`en-GB`,{sty","zs=new Intl.NumberFormat((globalThis.__ilLocale||`en-GB`),{useGrouping:`always`,sty"],["Gs=e=>new Date(e).toLocaleTimeString(`en-GB`,{hou","Gs=e=>new Date(e).toLocaleTimeString((globalThis.__ilLocale||`en-GB`),{hou"],["Ks=(e,t=!1)=>new Date(e).toLocaleDateString(`en-GB`,{day","Ks=(e,t=!1)=>new Date(e).toLocaleDateString((globalThis.__ilLocale||`en-GB`),{day"],["qs=e=>new Date(e).toLocaleDateString(`en-GB`,{wee","qs=e=>new Date(e).toLocaleDateString((globalThis.__ilLocale||`en-GB`),{wee"],["Ro-6*864e5?`${new Date(e).toLocaleDateString(`en-GB`,{wee","Ro-6*864e5?`${new Date(e).toLocaleDateString((globalThis.__ilLocale||`en-GB`),{wee"],["return t>=1e3?`${n}€${(t/1e3).toFixed(t>=1e4?0:1)}k`:`${n}€${Math.round(t)}`","let c=t>=1e3?(t/1e3).toLocaleString((globalThis.__ilLocale||`en-GB`),{minimumFractionDigits:t>=1e4?0:1,maximumFractionDigits:t>=1e4?0:1})+`k`:`${Math.round(t)}`;return (globalThis.__ilLocale||`en-GB`).startsWith(`it`)?`${n}${c} €`:`${n}€${c}`"],["(e,t=0)=>`${(e*100).toFixed(t)}%`","(e,t=0)=>`${(e*100).toLocaleString((globalThis.__ilLocale||`en-GB`),{minimumFractionDigits:t,maximumFractionDigits:t})}%`"],["Math.abs(e*100).toFixed(+(Math.abs(e)<.1))","Math.abs(e*100).toLocaleString((globalThis.__ilLocale||`en-GB`),{minimumFractionDigits:+(Math.abs(e)<.1),maximumFractionDigits:+(Math.abs(e)<.1)})"]],"index-Bjs79DLG.js":[["chats:()=>Ct(()=>import(`../chat/chat.js`),__vite__mapDeps([1])),","chats:()=>Ct(()=>import(`../chat/chat.js`),__vite__mapDeps([1])),finances:()=>Ct(()=>import(`../moduli/pagina-finanze.js`),__vite__mapDeps([1])),invoices:()=>Ct(()=>import(`../moduli/pagina-fatture.js`),__vite__mapDeps([1])),"],[",{key:`discounts`,page:`discounts`,label:`Discounts`,icon:`tag`,subs:!0}]},","]},{label:`Money`,items:[{key:`finances`,page:`finances`,label:`Finances`,icon:`wallet`,subs:!0},{key:`invoices`,page:`invoices`,label:`Invoices`,icon:`file`},{key:`discounts`,page:`discounts`,label:`Discounts`,icon:`tag`,subs:!0}]},"],["{label:`Extend`,items:[{key:`apps`,page:`apps`,label:`Apps`,icon:`puzzle`,subs:!0},{key:`settings`,page:`settings`,label:`Settings`,icon:`gear`},{key:`help`,page:`help`,label:`Help`,icon:`help`}]}],Ot=Dt.flatMap(e=>e.items),","{label:`Extend`,items:[{key:`apps`,page:`apps`,label:`Apps`,icon:`puzzle`,subs:!0}]}],IshtarFondo=[{key:`settings`,page:`settings`,label:`Settings`,icon:`gear`},{key:`help`,page:`help`,label:`Help`,icon:`help`}],Ot=[...Dt.flatMap(e=>e.items),...IshtarFondo],"],["marketing:`Marketing`,discounts:`Discounts`,apps:`Apps`,channels:`Sales channels`","marketing:`Marketing`,finances:`Finances`,invoices:`Invoices`,discounts:`Discounts`,apps:`Apps`,channels:`Sales channels`"],["[`marketing`,`Marketing`,`megaphone`],[`discounts`,`Discounts`,`tag`],","[`marketing`,`Marketing`,`megaphone`],[`finances`,`Finances`,`wallet`],[`invoices`,`Invoices`,`file`],[`discounts`,`Discounts`,`tag`],"],["(0,A.jsx)(`div`,{className:`side__foot`,children:(0,A.jsxs)(`a`,{className:`goal`","(0,A.jsxs)(`div`,{className:`side__foot`,children:[(0,A.jsx)(`nav`,{className:`snav-fondo`,\"aria-label\":`Settings and help`,children:IshtarFondo.map(e=>(0,A.jsxs)(`a`,{className:`snav__item`,\"data-key\":e.key,href:`#/${e.page}`,\"aria-current\":e.key===o?`page`:void 0,\"data-tip\":a?e.label:void 0,\"aria-label\":a?e.label:void 0,children:[(0,A.jsx)(C,{name:e.icon}),(0,A.jsx)(`span`,{className:`snav__label`,children:e.label})]},e.key))}),(0,A.jsxs)(`a`,{className:`goal`"],["` goal`]})]})]})})]})}function Bt({page:t,sub:n,onMenu:r})","` goal`]})]})]})]})]})}function Bt({page:t,sub:n,onMenu:r})"],["a=(...e)=>!t||e.some(e=>e&&e.toLowerCase().includes(t))","a=(...e)=>!t||e.some(e=>e&&(e.toLowerCase().includes(t)||String(globalThis.IshtarTr?.(e)??e).toLowerCase().includes(t)))"],["\"aria-keyshortcuts\":`N`,children:[(0,A.jsx)(C,{name:`plus`}),(0,A.jsx)(`span`,{children:`New`})","\"aria-keyshortcuts\":`N`,children:[(0,A.jsx)(C,{name:`plus`}),(0,A.jsx)(`span`,{\"data-il-chiave\":`New (button)`,children:`New`})"],["(0,A.jsxs)(`span`,{children:[`New `,t.toLowerCase()]})","(0,A.jsx)(`span`,{children:`New ${t.toLowerCase()}`})"]],"orders-CDgLPKRx.js":[["let r={drafts:H.drafts.length,returns:b().length};","let r={packing:H.orders.filter(e=>e.fulfil===`unfulfilled`).length,drafts:H.drafts.length,returns:b().length};"],["sub:e===`all`?`${n(H.orders.length)} orders","sub:e===`all`||e===`packing`?`${n(H.orders.length)} orders"],["children:[e===`all`&&(0,Y.jsxs)(`button`,{type:`button`,className:`btn`,onClick:()=>Z(H.orders)","children:[(e===`all`||e===`packing`)&&(0,Y.jsxs)(`button`,{type:`button`,className:`btn`,onClick:()=>Z(H.orders)"],["e===`all`&&(0,Y.jsx)($,{openId:t[0]}),","e===`all`&&(0,Y.jsx)($,{openId:t[0]}),e===`packing`&&(0,Y.jsx)(`div`,{className:`il-packing`,\"data-il-packing\":``}),"]],"home-Cg7QG5Xk.js":[["n===7?r.toLocaleDateString(`en-GB`,","n===7?r.toLocaleDateString((globalThis.__ilLocale||`en-GB`),"]],"products-DkARKCT7.js":[["new Date(T()).toLocaleTimeString(`en-GB`,","new Date(T()).toLocaleTimeString((globalThis.__ilLocale||`en-GB`),"],["title:`Prodotti`,sub:e===`catalogue`?`${H.products.length} articoli · catalogo Ishtar Lab`:e===`inventory`?`Conteggia e aggiorna le scorte del tuo inventario.`","title:`Products`,sub:e===`catalogue`?`${H.products.length} items · Ishtar Lab catalogue`:e===`inventory`?`Count and update the stock in your inventory.`"],["children:`Personalizza campi`","children:`Customise fields`"],["children:`Importa CSV`","children:`Import CSV`"],["`Nuovo prodotto`]","`New product`]"],["children:`Modifica dettagli, foto e campi`","children:`Edit details, photos and fields`"],["(0,q.jsx)(`b`,{children:`Scorte`})","(0,q.jsx)(`b`,{children:`Stock`})"],["(0,q.jsx)(`th`,{children:`Scorte`})","(0,q.jsx)(`th`,{children:`Stock`})"],["\"data-label\":`Scorte`","\"data-label\":`Stock`"],["(0,q.jsx)(`h2`,{children:`Scorte`})","(0,q.jsx)(`h2`,{children:`Stock`})"],["{id:`active`,label:`Attivi`},{id:`draft`,label:`Bozze`},{id:`archived`,label:`Archiviati`}","{id:`active`,label:`Active`},{id:`draft`,label:`Drafts`},{id:`archived`,label:`Archived`}"],["children:`Valore del magazzino al costo`","children:`Stock value at cost`"],["children:`Quantità in arrivo`","children:`Incoming quantity`"],["(0,q.jsx)(`th`,{className:`r`,children:`In arrivo`})","(0,q.jsx)(`th`,{className:`r`,children:`Incoming`})"],["\"data-label\":`In arrivo`","\"data-label\":`Incoming`"],["(0,q.jsx)(`b`,{children:`Attivi`})","(0,q.jsx)(`b`,{children:`Active`})"],[":`Archiviati`})]})",":`Archived`})]})"],["(0,q.jsx)(f,{label:`Attivi`,checked","(0,q.jsx)(f,{label:`Active`,checked"],["(0,q.jsx)(`dt`,{children:`Descrizione`})","(0,q.jsx)(`dt`,{children:`Description`})"],["(0,q.jsx)(`dt`,{children:`Materiale`})","(0,q.jsx)(`dt`,{children:`Material`})"],["`Ordina`]})","`Reorder`]})"],["children:`Pezzi disponibili`","children:`Units available`"],["`Ricevi `,e.incoming]","`Receive `,e.incoming]"]],"help-CflCBVmm.js":[[".filter(e=>!p||e.t.toLowerCase().includes(p)||e.a.toLowerCase().includes(p))",".filter(e=>!p||[e.t,e.a].some(s=>s.toLowerCase().includes(p)||String(globalThis.IshtarTr?.(s)??s).toLowerCase().includes(p)))"],["onClick:()=>l(e.toLowerCase())","onClick:()=>l(String(globalThis.IshtarTr?.(e)??e).toLowerCase())"]],"customers-CqnBilLb.js":[["import{m as P,o as F,s as I}from\"./index-Bjs79DLG.js\";","import{l as IlNuovoOrdine,m as P,o as F,s as I}from\"./index-Bjs79DLG.js\";import{infoClienti as IlInfo,chipClienti as IlChip,avvisoClienti as IlAvviso}from\"../moduli/clienti-valore.js\";"],["var L=T(),R=o();","var L=T(),R=o(),IlScheda=t;"],["(0,R.jsx)(U,{})","(0,R.jsx)(U,{openId:n[0]})"],["body:()=>(0,R.jsx)(V,{id:e})}:null}","body:()=>(0,R.jsx)(V,{id:e}),foot:n=>(0,R.jsxs)(R.Fragment,{children:[(0,R.jsx)(`button`,{type:`button`,className:`btn`,onClick:n,children:`Close`}),t.email&&(0,R.jsxs)(`a`,{className:`btn`,href:`mailto:${t.email}`,children:[(0,R.jsx)(k,{name:`mail`}),`Email`]}),(0,R.jsxs)(`button`,{type:`button`,className:`btn btn--primary`,onClick:()=>IlNuovoOrdine({customer:t.id}),children:[(0,R.jsx)(k,{name:`plus`}),`New order`]})]})}:null}"],["r=D(t),a=g(t.id).slice().reverse(),[o,u]=(0,L.useState)(``);","r=D(t),a=g(t.id).slice(-6).reverse(),IlK=(0,L.useMemo)(()=>IlInfo().get(e)?.segmento,[e,M.orders.length,M.customers.length,t.tags.length]),[o,u]=(0,L.useState)(``);"],["(0,R.jsx)(`small`,{children:t.email})","(0,R.jsx)(`small`,{children:t.email}),t.phone&&(0,R.jsx)(`small`,{children:t.phone})"],["children:[t.tags.map(e=>(0,R.jsx)(O,{tone:`accent`,dot:!1,children:e},e)),r.orders>=4&&(0,R.jsx)(O,{tone:`good`,dot:!1,children:`Regular`})]","children:[IlK&&(0,R.jsx)(O,{tone:IlK.tono,dot:IlK.punto,children:IlK.etichetta}),t.tags.filter(e=>!(IlK?.id===`ingrosso`&&/^(stockist|wholesale|rivenditore)$/i.test(e))).map(e=>(0,R.jsx)(O,{tone:`accent`,dot:!1,children:e},e))]"],["children:`Orders · last 30 days`","children:`Recent orders`"],["(0,R.jsxs)(`p`,{className:`muted`,children:[`No orders in the last 30 days`,t.priorOrders?` · ${t.priorOrders} before that`:``,`.`]})","(0,R.jsx)(`p`,{className:`muted`,children:t.priorOrders===1?`1 earlier order, without a recorded date.`:t.priorOrders?`${t.priorOrders} earlier orders, without a recorded date.`:`No orders yet.`})"],["_=(0,L.useMemo)(()=>M.customers.map(e=>({c:e,s:D(e)})),[M.orders.length,M.customers.length])","_=(0,L.useMemo)(()=>{let IlI=IlInfo();return M.customers.map(e=>({c:e,s:D(e),k:IlI.get(e.id)}))},[M.orders.length,M.customers.length])"],["v={all:e=>!e.c.stockist,regular:e=>!e.c.stockist&&e.s.orders>=4,new:e=>!e.c.stockist&&e.c.priorOrders===0,subscribed:e=>!e.c.stockist&&e.c.consent,wholesale:e=>!!e.c.stockist}","v={all:e=>!0,vip:e=>e.k?.segmento.id===`vip`,abituali:e=>e.k?.segmento.id===`abituali`,nuovi:e=>e.k?.segmento.id===`nuovi`,rischio:e=>e.k?.segmento.id===`rischio`,ingrosso:e=>e.k?.segmento.id===`ingrosso`}"],["let x={all:`Everyone`,regular:`Regulars`,new:`New`,subscribed:`Subscribed`,wholesale:`Stockists`};","let x=IlChip(),IlAvvisoTesto=IlAvviso();"],["(0,R.jsx)(`option`,{value:`name`,children:`Name`})]})]})})]})]}),b.length?","(0,R.jsx)(`option`,{value:`name`,children:`Name`})]})]})})]})]}),IlAvvisoTesto&&(0,R.jsx)(`p`,{className:`il-seg__avviso`,role:`status`,children:IlAvvisoTesto}),b.length?"],["(0,R.jsx)(`th`,{children:`Town`}),(0,R.jsx)(`th`,{className:`r`,children:`Orders`}),(0,R.jsx)(`th`,{className:`r`,children:`Spent`}),(0,R.jsx)(`th`,{children:`Last order`}),(0,R.jsx)(`th`,{children:`Newsletter`})","(0,R.jsx)(`th`,{children:`Town`}),(0,R.jsx)(`th`,{children:`Segment`}),(0,R.jsx)(`th`,{className:`r`,children:`Orders`}),(0,R.jsx)(`th`,{className:`r`,children:`Spent`}),(0,R.jsx)(`th`,{children:`Last order`})"],["b.slice(0,m).map(({c:e,s:t})=>","b.slice(0,m).map(({c:e,s:t,k:IlR})=>"],["(0,R.jsx)(`td`,{className:`muted`,\"data-label\":`Town`,children:e.city}),","(0,R.jsx)(`td`,{className:`muted`,\"data-label\":`Town`,children:e.city}),(0,R.jsx)(`td`,{\"data-label\":`Segment`,children:IlR?.segmento&&(0,R.jsx)(O,{tone:IlR.segmento.tono,dot:IlR.segmento.punto,children:IlR.segmento.etichetta})}),"],["(0,R.jsx)(`td`,{className:`muted`,\"data-label\":`Last order`,children:r(t.last)}),(0,R.jsx)(`td`,{\"data-label\":`Newsletter`,children:e.consent?(0,R.jsx)(O,{tone:`good`,children:`Subscribed`}):(0,R.jsx)(O,{children:`Not subscribed`})})","(0,R.jsx)(`td`,{className:`muted`,\"data-label\":`Last order`,children:IlR?.datati?r(t.last):t.orders?`Not recorded`:`No orders yet`})"],["(0,R.jsx)(E,{icon:`users`,title:`Nobody matches`,","M.customers.length?(0,R.jsx)(E,{icon:`users`,title:`Nobody matches`,"],["children:`Clear`})})]})})}","children:`Clear`})}):(0,R.jsx)(E,{icon:`users`,title:`No customers yet`,body:`Customers appear here when you add them or import them.`,children:(0,R.jsxs)(`button`,{type:`button`,className:`btn btn--sm btn--primary`,onClick:()=>I(),children:[(0,R.jsx)(k,{name:`userPlus`}),`Add customer`]})})]})})}"],["function U(){let t=(0,L.useRef)(null),","function U({openId:IlApri}){IlScheda(IlApri,`customers/segments`,B);let t=(0,L.useRef)(null),"],["return u(t,e=>{N(j(e,`.seg-card`),{stagger:.05}),h(j(e,`.card`)),d(j(e,`.seg-card__bar i`),{axis:`x`,delay:.4,stagger:.05})}),","return u(t,e=>{h(j(e,`.card`))}),"],["(0,R.jsx)(`div`,{className:`segs`,children:a.map(t=>{let n=t.list.reduce((e,t)=>e+t.s.spent,0)/(t.list.length||1);return(0,R.jsxs)(`article`,{className:`seg-card glass`,style:{\"--sc\":t.tone},\"data-lift\":!0,children:[(0,R.jsxs)(`div`,{className:`seg-card__top`,children:[(0,R.jsx)(`span`,{className:`seg-card__ico`,children:(0,R.jsx)(k,{name:t.icon})}),(0,R.jsxs)(`span`,{className:`cell__text`,children:[(0,R.jsx)(`b`,{children:t.name}),(0,R.jsx)(`small`,{children:t.rule})]})]}),(0,R.jsxs)(`div`,{className:`seg-card__n`,children:[(0,R.jsx)(x,{value:t.list.length,format:e}),(0,R.jsxs)(`small`,{children:[m(t.list.length/(r||1)),` of shoppers`]})]}),(0,R.jsx)(`span`,{className:`seg-card__bar`,children:(0,R.jsx)(`i`,{style:{transform:`scaleX(${t.list.length/(r||1)})`}})}),(0,R.jsxs)(`div`,{className:`seg-card__foot`,children:[(0,R.jsx)(`span`,{className:`avstack`,children:t.list.slice(0,4).map(e=>(0,R.jsx)(A,{name:e.c.name,size:`sm`},e.c.id))}),(0,R.jsxs)(`small`,{className:`muted`,children:[`avg `,i(n)]}),(0,R.jsxs)(`button`,{type:`button`,className:`btn btn--sm`,disabled:!t.list.length,onClick:()=>{b(`started a campaign for ${t.name}`,`megaphone`),F()},children:[(0,R.jsx)(k,{name:`send`}),`Send`]})]})]},t.id)})}),","(0,R.jsx)(`div`,{className:`il-segmenti`,\"data-il-segmenti\":``}),"]]};
  const applicaModifiche = function applicaModifiche(testo, coppie, nome) {
  let atteso = testo.length;
  for (const [da, a] of coppie) {
    const n = testo.split(da).length - 1;
    if (n !== 1) throw new Error(`${nome}: «${da.slice(0, 70)}» compare ${n} volte`);
    testo = testo.replace(da, () => a);
    atteso += a.length - da.length;
  }
  if (testo.length !== atteso) throw new Error(`${nome}: lunghezza ${testo.length}, attesa ${atteso}`);
  return testo;
};
  const FINTA = false;
  const errori = [];
  page.on('pageerror', e => errori.push('pageerror: ' + e.message.slice(0, 200)));
  page.on('requestfailed', r => errori.push('requestfailed: ' + r.url().slice(0, 120) + ' ' + (r.failure()?.errorText || '')));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errori.push(m.type() + ': ' + m.text().slice(0, 200)); });
  const OUT = 'C:/Users/reda_/Desktop/redx/outputs/riferimento-fase1/prova/';
  const BASE = 'http://127.0.0.1:4273/ishtar-lab/';
  await page.unrouteAll({ behavior: 'ignoreErrors' }); // rotte rimaste da una prova interrotta
  const rotte = [];
  for (const [nome, coppie] of Object.entries(MODIFICHE)) {
    const url = `**/ishtar-lab/assets/${nome}`;
    rotte.push(url);
    await page.route(url, async route => {
      const r = await route.fetch();
      const testo = await r.text();
      const giaApplicate = coppie.every(([, a]) => testo.includes(a)); // dopo `applica` i file serviti sono già modificati
      await route.fulfill({ response: r, body: giaApplicate ? testo : applicaModifiche(testo, coppie, nome), headers: { ...r.headers(), 'cache-control': 'no-store' } });
    });
  }
  // Moduli sempre freschi: cache del browser spenta (una rotta per ogni modulo apriva troppe connessioni al server).
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (FINTA) {
    const pagina = titolo => `import { nn as modulo, d as Testata, b as Schede } from '/ishtar-lab/assets/kit-BLRx7j0_.js';
const React = modulo(); const h = React.createElement;
export default function Prova({ sub }) {
  return h(React.Fragment, null, h(Testata, { title: '${titolo}', sub: 'Test page served with page.route.' }),
    '${titolo}' === 'Finances' ? h(Schede, { page: 'finances', sub, counts: { expenses: 3 } }) : null,
    h('section', { className: 'card', style: { padding: '24px' } }, 'Test content: ${titolo} / ' + (sub || '-')));
}`;
    for (const [file, titolo] of [['pagina-finanze.js', 'Finances'], ['pagina-fatture.js', 'Invoices']]) {
      const url = `**/ishtar-lab/moduli/${file}`;
      rotte.push(url);
      await page.route(url, r => r.fulfill({ contentType: 'text/javascript', body: pagina(titolo) }));
    }
  }
  const leggi = () => page.evaluate(() => {
    const box = e => { if (!e) return null; const b = e.getBoundingClientRect(); return b.height ? [Math.round(b.top), Math.round(b.bottom)] : null; };
    const pill = document.querySelector('.snav__pill');
    const corrente = document.querySelector('.snav__item[aria-current]');
    return {
      hash: location.hash, title: document.title,
      gruppi: [...document.querySelectorAll('.snav [role=group]')].map(g => g.querySelector('.snav__group')?.textContent + ': ' + [...g.querySelectorAll('.snav__label')].map(e => e.textContent).join(', ')),
      fondo: [...document.querySelectorAll('.snav-fondo .snav__item')].map(a => a.dataset.key + (a.getAttribute('aria-current') ? '*' : '')).join(', '),
      corrente: corrente?.dataset.key, correnteBox: box(corrente),
      pill: pill ? { opacita: getComputedStyle(pill).opacity, clip: pill.style.clipPath } : null,
      sottovoci: [...document.querySelectorAll('.snav__subs a')].map(a => a.textContent + (a.getAttribute('aria-current') ? '*' : '')).join(', '),
      h1: document.querySelector('.view h1')?.textContent, sub: document.querySelector('.view .phead p')?.textContent,
      azioni: [...document.querySelectorAll('.view .phead__actions button')].map(b => b.textContent.trim()).join(', '),
      schede: [...document.querySelectorAll('.view nav.tabs a')].map(a => a.textContent + (a.getAttribute('aria-current') ? '*' : '')).join(', '),
      briciola: [...document.querySelectorAll('.crumbs > *')].map(e => e.textContent).filter(Boolean).join(' › '),
      marchio: document.querySelector('.top__brand b')?.textContent,
      packing: !!document.querySelector('.view [data-il-packing]'),
      board: document.querySelector('.view [data-il-packing] .il-board') ? [...document.querySelectorAll('.view [data-il-packing] .lane')].map(l => (l.querySelector('.lane__head b, .lane__title, h3')?.textContent || '?') + ':' + l.querySelectorAll('.dcard').length).join(', ') : null,
      pagina: document.querySelector('.il-pagina')?.dataset.pagina || null,
      vista: document.querySelector('.il-pagina > section')?.dataset.vista || null,
      testo: (document.querySelector('.il-pagina')?.innerText || '').replace(/\s+/g, ' ').slice(0, 160),
      titoli: [...document.querySelectorAll('.view h1, .view h2')].filter(e => e.getBoundingClientRect().height).map(e => e.textContent).slice(0, 6).join(' | '),
      titoliNascosti: [...document.querySelectorAll('.view h1, .view h2')].filter(e => !e.getBoundingClientRect().height).map(e => e.textContent).slice(0, 6).join(' | '),
      scorrimentoMenu: Math.round(document.querySelector('.side .snav')?.scrollTop || 0),
      larghezzaPagina: document.documentElement.scrollWidth,
      settings: box(document.querySelector('.snav-fondo [data-key=settings], .snav [data-key=settings]')),
      help: box(document.querySelector('.snav-fondo [data-key=help], .snav [data-key=help]')),
      nav: box(document.querySelector('.snav')), goal: box(document.querySelector('.goal')), altezza: innerHeight,
    };
  });
  // goto su un altro frammento della stessa pagina non ricarica: `ricarica` passa da about:blank per un'apertura vera.
  const vai = async (hash, attesa = 1800, ricarica = false) => { if (ricarica) await page.goto('about:blank'); await page.goto(BASE + hash); await page.waitForTimeout(attesa); return leggi(); };
  const esiti = {};
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('about:blank');
  esiti.finances = await vai('#/finances', 3500);
  await page.screenshot({ path: OUT + 'finances-reale-1440.png' });
  esiti.speseDiretto = await vai('#/finances/expenses', 2500, true);
  esiti.fattureDiretto = await vai('#/invoices', 2500, true);
  await page.screenshot({ path: OUT + 'invoices-reale-1440.png' });
  esiti.vecchioFinance = await vai('#/analytics/finance', 2500, true);
  esiti.vecchioInvoices = await vai('#/analytics/invoices', 2500, true);
  await page.evaluate(() => { location.hash = '#/analytics/finance'; }); await page.waitForTimeout(1500);
  esiti.vecchioDaHashchange = await leggi();
  esiti.modalitaIniziale = await page.evaluate(() => window.IshtarModuli?.modalita);
  await page.evaluate(() => window.IshtarModuli.imposta('demo')); await page.waitForTimeout(1500);
  esiti.finances = await vai('#/finances/overview', 2500);
  await page.screenshot({ path: OUT + 'finances-1440.png' });
  await page.click('.view nav.tabs a[href="#/finances/payouts"]'); await page.waitForTimeout(1200);
  esiti.payouts = await leggi();
  await page.click('.snav a[href="#/invoices"]'); await page.waitForTimeout(1500);
  esiti.invoices = await leggi();
  await page.screenshot({ path: OUT + 'invoices-1440.png' });
  await page.click('.snav-fondo a[href="#/settings"]'); await page.waitForTimeout(1500);
  esiti.settings = await leggi();
  await page.screenshot({ path: OUT + 'settings-1440.png' });
  await page.click('.snav-fondo a[href="#/help"]'); await page.waitForTimeout(1500);
  esiti.help = await leggi();
  await page.click('.snav a[href="#/orders"]'); await page.waitForTimeout(1500);
  esiti.ritornoOrdini = await leggi();
  esiti.packing = await vai('#/orders/packing', 2500);
  await page.screenshot({ path: OUT + 'orders-packing-1440.png' });
  await page.keyboard.press('Control+k'); await page.waitForTimeout(800);
  await page.keyboard.type('inv'); await page.waitForTimeout(800);
  esiti.ricerca = await page.evaluate(() => [...document.querySelectorAll('.finder [role=option]')].map(e => e.textContent.trim()).slice(0, 8));
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  await page.setViewportSize({ width: 1280, height: 800 });
  esiti.menu1280 = await vai('#/orders/all', 2500);
  await page.screenshot({ path: OUT + 'menu-1280x800.png' });
  esiti.apps1280 = await vai('#/apps/installed', 2500, true);
  esiti.wholesale1280 = await vai('#/channels/wholesale');
  await page.screenshot({ path: OUT + 'wholesale-1280x800.png' });
  await page.setViewportSize({ width: 1100, height: 800 });
  esiti.ridotto = await vai('#/settings', 2500);
  esiti.ridottoVoci = await page.evaluate(() => [...document.querySelectorAll('.snav__item')].map(a => a.dataset.key + (a.getAttribute('aria-current') ? '*' : '') + ':' + (a.dataset.tip || '')).join(', '));
  await page.hover('.snav-fondo [data-key=help]'); await page.waitForTimeout(600);
  await page.screenshot({ path: OUT + 'ridotto-1100.png' });
  await page.setViewportSize({ width: 820, height: 1180 });
  esiti.tablet = await vai('#/finances/expenses', 2500);
  await page.screenshot({ path: OUT + 'expenses-820.png' });
  esiti.tabletFatture = await vai('#/invoices', 2000);
  await page.screenshot({ path: OUT + 'invoices-820.png' });
  esiti.tabletPacking = await vai('#/orders/packing', 2000);
  await page.screenshot({ path: OUT + 'orders-packing-820.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  esiti.telefono = await vai('#/finances/payouts', 2500);
  await page.click('.tabbar__more'); await page.waitForTimeout(1200);
  esiti.more = await page.evaluate(() => [...document.querySelectorAll('.allpages__area')].map(s => s.querySelector('.allpages__head b')?.textContent + (s.classList.contains('is-on') ? '*' : '') + (s.querySelector('.allpages__subs') ? ' [' + [...s.querySelectorAll('.allpages__subs a')].map(a => a.textContent + (a.getAttribute('aria-current') ? '*' : '')).join(', ') + ']' : '')));
  await page.screenshot({ path: OUT + 'more-390.png' });
  await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(800);
  esiti.foglioDopoAllargamento = await page.evaluate(() => ({ aperto: !!document.querySelector('.drawer'), velo: !!document.querySelector('.scrim, .drawer__scrim, .veil') }));
  await page.screenshot({ path: OUT + 'foglio-dopo-allargamento-1440.png' });
  await page.evaluate(() => window.IshtarModuli.imposta('reale')); await page.waitForTimeout(2500);
  esiti.modalitaFinale = await page.evaluate(() => window.IshtarModuli?.modalita);
  for (const url of rotte) await page.unroute(url);
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: false }); await cdp.detach();
  await page.goto('about:blank');
  return { esiti, errori };
}
