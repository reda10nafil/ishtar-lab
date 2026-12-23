// Modifiche ai bundle per il ticket 19 (Sconti e Campagne come nel riferimento, 23/12/2026): coppie [testo da trovare,
// testo nuovo], applicate per ultime da tools/modifica-bundle.mjs sul file già passato dalle fasi e dai ticket prima. I
// componenti stanno in moduli/offerte.js, i conti e i testi in moduli/offerte.mjs.
const IMPORTA = 'import{creaOfferte as IlCreaOf}from"../moduli/offerte.js";';

export const MODIFICHE_T19 = {
  'discounts-By3xEkne.js': [
    ['import{B as e,F as t,I as n,', 'import{i as IlNu,W as IlPe,H as IlIn,B as e,F as t,I as n,'],
    ['import{c as A}from"./index-Bjs79DLG.js";var j=b(),M=r();',
      `import{c as A}from"./index-Bjs79DLG.js";${IMPORTA}var j=b(),M=r(),IlOf=IlCreaOf({R:M,L:j,stato:()=>O,ora:g,Icona:C,Numero:IlNu,Pillola:S,fmt:{soldi:u,interi:IlIn,num:e,perc:IlPe}});`],
    // Schede con il numero di codici e di carte attivi.
    ['(0,M.jsx)(p,{page:`discounts`,sub:e})', '(0,M.jsx)(p,{page:`discounts`,sub:e,counts:IlOf.conteggi()})'],
    // Riquadri sopra la tabella.
    ['l(r,e=>{f(D(e,`.card`))', 'l(r,e=>{f(D(e,`.card, .ostat`))'],
    ['let b=(e,n)=>{s(n),', 'let IlU=IlOf.uso(),b=(e,n)=>{s(n),'],
    ['return(0,M.jsx)(`div`,{ref:r,children:(0,M.jsxs)(`section`,{className:`card card--flush`,children:[',
      'return(0,M.jsxs)(`div`,{ref:r,children:[(0,M.jsx)(IlOf.Riquadri,{uso:IlU}),(0,M.jsxs)(`section`,{className:`card card--flush`,children:['],
    ['children:`New code`})})]})})}function I(){', 'children:`New code`})})]})]})}function I(){'],
    // Tabella: vendite e sconto di ogni codice; stato con la data al posto della sola scadenza.
    ['(0,M.jsxs)(`table`,{className:`table table--stack`,', '(0,M.jsxs)(`table`,{className:`table table--stack il-off__tabella`,'],
    ['(0,M.jsx)(`th`,{children:`Ends`})',
      '(0,M.jsx)(`th`,{className:`r`,children:IlOf.testi.colonnaVendite}),(0,M.jsx)(`th`,{className:`r`,children:IlOf.testi.colonnaSconto}),(0,M.jsx)(`th`,{children:IlOf.testi.stato})'],
    ['(0,M.jsx)(`td`,{"data-label":`Ends`,children:r.ends?a<0?(0,M.jsxs)(S,{children:[`Ended `,i(r.ends)]}):(0,M.jsx)(S,{tone:a<14?`warn`:`info`,children:a===0?`Ends today`:`${a} days left`}):(0,M.jsx)(`span`,{className:`muted`,children:`No end date`})})',
      '(0,M.jsx)(IlOf.Celle,{c:r,uso:IlU})'],
    ['if(e&&r.ends&&n(r.ends)<0){', 'if(e&&IlOf.finito(r)){'],
  ],
  'index-Bjs79DLG.js': [
    ['import{usaPresenti as IlPresenti}', `${IMPORTA}import{usaPresenti as IlPresenti}`],
    ['function st(){b({title:`New discount code`', 'var IlOf=IlCreaOf({R:A,L:k,stato:()=>O,ora:ge});function st(){b({title:`New discount code`'],
    // Nuovo codice: ordine minimo, durata, nota; il valore accetta la virgola e una percentuale non supera 100.
    ['[p,m]=(0,k.useState)(null),h=t.trim().toUpperCase()', '[p,m]=(0,k.useState)(null),[IlX,IlSx]=(0,k.useState)(IlOf.vuoto),IlV=IlOf.valore(r,a),h=t.trim().toUpperCase()'],
    ['_=r===`shipping`||parseFloat(a)>0;', '_=IlV!==null&&IlOf.importoOk(IlX.minimo);'],
    ['value:r===`shipping`?0:parseFloat(a),uses:0', 'value:IlV,uses:0'],
    ['note:`Created just now`})', 'note:`Created just now`,...IlOf.extraCodice(IlX)})'],
    ['className:`input${u&&!_?` is-bad`:``}`,inputMode:`decimal`,value:r===`shipping`?`—`:a,disabled:r===`shipping`,onChange:e=>o(e.target.value)})]})',
      'className:`input${u&&IlV===null?` is-bad`:``}`,inputMode:`decimal`,value:r===`shipping`?`—`:a,disabled:r===`shipping`,onChange:e=>o(e.target.value)}),u&&IlV===null&&(0,A.jsx)(`small`,{className:`bad`,role:`alert`,children:IlOf.testi.valoreSbagliato(r)})]})'],
    ['(0,A.jsxs)(`label`,{className:`field span2`,children:[(0,A.jsx)(`span`,{children:`Use limit (optional)`})',
      '(0,A.jsxs)(`label`,{className:`field`,children:[(0,A.jsx)(`span`,{children:`Use limit (optional)`})'],
    ['placeholder:`No limit`})]})]})', 'placeholder:`No limit`})]}),(0,A.jsx)(IlOf.CampiCodice,{x:IlX,scrivi:IlSx,provato:u})]})'],
    // Nuova campagna: codice, budget, durata; nei dati reali il pubblico sono gli iscritti veri.
    ['[p,m]=(0,k.useState)(null),h=O.customers.filter(e=>e.consent).length*62;',
      '[p,m]=(0,k.useState)(null),[IlX,IlSx]=(0,k.useState)(IlOf.vuoto),h=IlOf.pubblico(O.customers.filter(e=>e.consent).length*62);'],
    ['if(n.preventDefault(),t.trim().length<3){f(!0),qe(p);return}let i=ge()+parseInt(c)*864e5;',
      'if(n.preventDefault(),t.trim().length<3||!IlOf.importoOk(IlX.budget)){f(!0),qe(p);return}let i=ge()+parseInt(c)*864e5;'],
    ['subject:a.trim()||void 0}),me(`scheduled the campaign', 'subject:a.trim()||void 0,...IlOf.extraCampagna(IlX,i)}),me(`scheduled the campaign'],
    ['r===`Email`&&(0,A.jsxs)(`label`,{className:`field span2`,children:[(0,A.jsx)(`span`,{children:`Subject line`})',
      '(0,A.jsx)(IlOf.CampiCampagna,{x:IlX,scrivi:IlSx,provato:u}),r===`Email`&&(0,A.jsxs)(`label`,{className:`field span2`,children:[(0,A.jsx)(`span`,{children:`Subject line`})'],
  ],
  'marketing-DwyfNzxb.js': [
    ['import{m as O,o as k}from"./index-Bjs79DLG.js";var A=b(),j=o();',
      `import{m as O,o as k}from"./index-Bjs79DLG.js";${IMPORTA}var A=b(),j=o(),IlOf=IlCreaOf({R:j,L:A,stato:()=>E,ora:g,Icona:C,Barra:w,conferma:e,muta:y,registra:h,avvisa:n,fmt:{interi:a,num:t,perc:d}});`],
    // Filtri con i conteggi: tutte, attive, in programma, finite.
    ['E.campaigns.filter(e=>o===`all`||(o===`sent`?e.status===`sent`:e.status!==`sent`))', 'E.campaigns.filter(e=>IlOf.nelFiltro(e,o))'],
    ['options:[{id:`all`,label:`All`},{id:`upcoming`,label:`Upcoming`},{id:`sent`,label:`Sent`}]', 'options:IlOf.filtri()'],
    ['body:`It goes to ${t(r.audience)} people straight away instead of ${s(r.date)}.`', 'body:IlOf.senzaData(r)?IlOf.testi.inviaSubito(r.audience):`It goes to ${t(r.audience)} people straight away instead of ${s(r.date)}.`'],
    // Indicatori: nei dati reali niente numeri di esempio.
    ['(0,j.jsxs)(`span`,{children:[p.length,` sends · 90 days`]})', '(0,j.jsx)(`span`,{children:IlOf.testi.invii(p.length)})'],
    ['m=p.reduce((e,t)=>e+t.revenue,0),', 'm=IlOf.incassato(p.reduce((e,t)=>e+t.revenue,0)),'],
    ['(0,j.jsx)(v,{value:b,format:e=>d(e,1),className:`kpi__value`})', '(0,j.jsx)(v,{value:b,format:e=>IlOf.reale()?`—`:d(e,1),className:`kpi__value`})'],
    ['(0,j.jsx)(`span`,{children:`industry: about 38%`})', '(0,j.jsx)(`span`,{children:IlOf.reale()?IlOf.testi.apertureNo:`industry: about 38%`})'],
    ['(0,j.jsx)(v,{value:6530,format:t,className:`kpi__value`})', '(0,j.jsx)(v,{value:IlOf.iscritti(6530),format:t,className:`kpi__value`})'],
    ['(0,j.jsx)(`span`,{children:`+118 this month`})', '(0,j.jsx)(`span`,{children:IlOf.piedeIscritti(`+118 this month`)})'],
    // Scheda: codice accanto al canale, incasso (nei dati reali dal codice), budget e ritorno, avanzamento, «Termina ora».
    ['?r(e.date):`goes out ${s(e.date)}`]})', '?r(e.date):IlOf.senzaData(e)?IlOf.testi.daDecidere:`goes out ${s(e.date)}`,(0,j.jsx)(`span`,{translate:`no`,children:IlOf.codiceDi(e)})]})'],
    ['e.opens>0&&(0,j.jsx)(w,{value:e.opens,max:e.audience,label:`Opened`}),', 'e.opens>0&&(0,j.jsx)(w,{value:e.opens,max:e.audience,label:`Opened`}),(0,j.jsx)(IlOf.Resa,{c:e}),'],
    ['e.status===`sent`&&(0,j.jsxs)(`small`,{className:`muted`,children:[e.orders,` orders`]}),',
      'e.status===`sent`&&(0,j.jsx)(`small`,{className:`muted`,children:IlOf.ordini(e)}),(0,j.jsx)(IlOf.Termina,{c:e}),'],
    ['(0,j.jsx)(`b`,{children:e.revenue?a(e.revenue):`—`})]})]}),e.opens>0', '(0,j.jsx)(`b`,{children:IlOf.incasso(e)})]})]}),e.opens>0'],
    ['revenue:0,date:g()+7*864e5}', 'revenue:0,date:g()+7*864e5,...IlOf.copia(e,g()+7*864e5)}'],
    // Il grafico compare con il primo invio: senza, mostrerebbe solo un asse vuoto.
    ['(0,j.jsxs)(`section`,{className:`card`,style:{marginTop:`var(--gap)`},children:[(0,j.jsx)(`div`,{className:`chead`,children:(0,j.jsxs)(`div`,{className:`chead__text`,children:[(0,j.jsx)(`h2`,{children:`What each send earned`})',
      'p.length>0&&(0,j.jsxs)(`section`,{className:`card`,style:{marginTop:`var(--gap)`},children:[(0,j.jsx)(`div`,{className:`chead`,children:(0,j.jsxs)(`div`,{className:`chead__text`,children:[(0,j.jsx)(`h2`,{children:`What each send earned`})'],
    ['values:p.map(e=>e.revenue),format:a,height:200,highlight:p.map(e=>e.revenue).indexOf(Math.max(...p.map(e=>e.revenue)))',
      'values:p.map(IlOf.reso),format:a,height:200,highlight:p.map(IlOf.reso).indexOf(Math.max(...p.map(IlOf.reso)))'],
  ],
};
