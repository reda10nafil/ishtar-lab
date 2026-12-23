// Modifiche ai bundle per il ticket 21 (Impostazioni e Aiuto, 23/12/2026): coppie [testo da trovare, testo nuovo], applicate
// per ultime da tools/modifica-bundle.mjs sul file già passato dalle fasi e dai ticket 11, 08, 05, 13, 16, 17, 18 e 19.
// Regole e testi in moduli/impostazioni.mjs e moduli/aiuto.mjs, componenti in moduli/impostazioni.js e moduli/aiuto.js.
// La pagina App non passa di qui: la disegna connettori/connettori.js.
export const MODIFICHE_T21 = {
  'settings-FLOWvINR.js': [
    ["import*as IlOb from\"../moduli/obiettivo.mjs\";var E=_(),D=n();",
      "import{o as IlVuoto,G as IlQuando}from\"./kit-BLRx7j0_.js\";import*as IlOb from\"../moduli/obiettivo.mjs\";import*as IlDi from\"../moduli/impostazioni.mjs\";import{creaImpostazioni as IlCrea}from\"../moduli/impostazioni.js\";var E=_(),D=n(),IlIm=IlCrea({R:D,L:E,stato:()=>S,muta:g,registra:m,avvisa:t,conferma:e,Icona:y,Pillola:v,Avatar:u,Vuoto:IlVuoto,quando:IlQuando});"],
    // Negozio: ragione sociale accanto al nome, fuso orario, valuta e regola dell'IVA scritte. L'aliquota (20%) non c'è più:
    // il pannello non la conosce.
    ["vatNo:e.vatNo,goalMonth:IlOb.testoMensile(e,IlOra())}",
      "vatNo:e.vatNo,legalName:IlDi.testoRagione(e),timeZone:IlDi.fusoDi(e),goalMonth:IlOb.testoMensile(e,IlOra())}"],
    ["c(`store`,`Store name`,{span:!0}),",
      "c(`store`,`Store name`),c(`legalName`,IlIm.testi.ragione,{nota:IlIm.testi.ragioneNota}),"],
    ["nota:IlOb.notaCampo(n.goalMonth,IlOra(),IlSoldi,i.includes(`goalMonth`))})]}),",
      "nota:IlOb.notaCampo(n.goalMonth,IlOra(),IlSoldi,i.includes(`goalMonth`))}),(0,D.jsx)(IlIm.Fuso,{valore:n.timeZone,ora:IlOra(),cambia:e=>r({...n,timeZone:e})})]}),(0,D.jsx)(IlIm.Valuta,{settings:e}),"],
    ["(0,D.jsxs)(`div`,{className:`row-set`,style:{marginTop:10},children:[(0,D.jsxs)(`span`,{className:`row-set__text`,children:[(0,D.jsx)(`b`,{children:`Prices include VAT`}),(0,D.jsx)(`small`,{children:`Shown to customers with 20% VAT included`})]})",
      "(0,D.jsxs)(`div`,{className:`row-set`,children:[(0,D.jsxs)(`span`,{className:`row-set__text`,children:[(0,D.jsx)(`b`,{children:`Prices include VAT`}),(0,D.jsx)(`small`,{children:e.vat?IlIm.testi.ivaSi:IlIm.testi.ivaNo})]})"],
    // Team: togliere una persona o ritirare un invito. Con i dati reali niente interruttore (il server non sospende gli accessi)
    // e niente scelta del livello per un invito: erano comandi che davano solo un errore.
    ["e.access===`Owner`?(0,D.jsx)(v,{tone:`accent`,dot:!1,children:`Owner`}):(0,D.jsx)(`select`",
      "e.access===`Owner`?(0,D.jsx)(v,{tone:`accent`,dot:!1,children:`Owner`}):!IlIm.comandi(e).accesso?(0,D.jsx)(v,{dot:!1,children:e.access}):(0,D.jsx)(`select`"],
    ["e.access!==`Owner`&&(0,D.jsx)(a,{label:`${e.name} active`",
      "IlIm.comandi(e).attivo&&(0,D.jsx)(a,{label:`${e.name} active`"],
    ["`${e.name.split(` `)[0]} is switched off`)}})]},e.id))",
      "`${e.name.split(` `)[0]} is switched off`)}}),(0,D.jsx)(IlIm.Togli,{persona:e})]},e.id))"],
    // Avvisi: chat da leggere (con i dati reali è la fonte «chat» del server). Le email degli avvisi non partono: con i dati reali
    // la testata dice solo la campanella.
    ["(0,D.jsxs)(`p`,{children:[`Sent to `,S.settings.email,` and the bell`]})",
      "IlIm.reale()?(0,D.jsx)(`p`,{children:IlIm.testi.avvisiReali}):(0,D.jsxs)(`p`,{children:[`Sent to `,S.settings.email,` and the bell`]})"],
    ["[`digest`,`Morning digest`,",
      "[`chats`,`Chats`,`When a customer message is waiting to be read`],[`digest`,`Morning digest`,"],
    ["(0,D.jsx)(a,{label:n,checked:e[t],onChange:n=>g(()=>{e[t]=n})})",
      "(0,D.jsx)(a,{label:n,checked:e[t]??!0,onChange:n=>g(()=>{e[t]=n})})"],
    // Aspetto: «Riduci movimento», in fondo (dopo c'è solo «Suoni», che aggiunge moduli/suoni.js).
    ["options:[{id:`full`,label:`Full`},{id:`rail`,label:`Icons`}]})]})]})}",
      "options:[{id:`full`,label:`Full`},{id:`rail`,label:`Icons`}]})]}),(0,D.jsx)(IlIm.Movimento,{})]})}"],
    // Dati: attività recente del team. Con i dati reali niente «Ripristina i dati demo»: metteva gli esempi al posto dei dati veri
    // e il pannello avrebbe provato a salvarli nel database.
    ["function I(){return(0,D.jsxs)(`section`,{className:`card set-card`,children:[(0,D.jsx)(`div`,{className:`chead`,children:(0,D.jsxs)(`div`,{className:`chead__text`,children:[(0,D.jsx)(`h2`,{children:`Demo data`}),(0,D.jsxs)(`p`,{children:[`Everything you change is kept in this browser`,b?` (not while recording)`:``]})]})})",
      "function I(){let IlR=IlIm.reale();return(0,D.jsxs)(D.Fragment,{children:[(0,D.jsxs)(`section`,{className:`card set-card`,children:[(0,D.jsx)(`div`,{className:`chead`,children:(0,D.jsxs)(`div`,{className:`chead__text`,children:[(0,D.jsx)(`h2`,{children:IlR?IlIm.testi.datiReali:`Demo data`}),IlR?(0,D.jsx)(`p`,{children:IlIm.testi.datiRealiSotto}):(0,D.jsxs)(`p`,{children:[`Everything you change is kept in this browser`,b?` (not while recording)`:``]})]})})"],
    ["(0,D.jsx)(y,{name:`download`}),`Export`]})]}),(0,D.jsxs)(`div`,{className:`row-set`",
      "(0,D.jsx)(y,{name:`download`}),`Export`]})]}),!IlR&&(0,D.jsxs)(`div`,{className:`row-set`"],
    ["children:[(0,D.jsx)(y,{name:`refresh`}),`Reset`]})]})]})}",
      "children:[(0,D.jsx)(y,{name:`refresh`}),`Reset`]})]})]}),(0,D.jsx)(IlIm.Attivita,{})]})}"],
  ],
  'help-CflCBVmm.js': [
    ["var b=p(),x=r(),S=[{topic:`Orders`,t:`How do I pack and ship several orders at once?`,a:`In Orders, tick the orders in the To pack filter and press Move on. Packed orders go to Ready to ship; press it again after the 2pm collection.`},{topic:`Orders`,t:`A customer wants to return something`,a:`Returns has four steps: approve (a label is emailed), mark received, then refund. The refund goes back to the card used and the stock is put back unless it arrived broken.`},{topic:`Till`,t:`Can the till take a discount code?`,a:`Yes — type it under the basket and press Apply. Percentage and amount codes work on the till; free-postage codes only apply online.`},{topic:`Till`,t:`How do I give change for cash?`,a:`Choose Cash, type what you were handed (or tap a quick amount) and the change shows in green before you take the payment.`},{topic:`Stock`,t:`What does Pour do?`,a:`It adds a batch to the workshop list as “curing”. When the candles are ready, press Shelve on the Inventory page and the units join the stock.`},{topic:`Wholesale`,t:`How do I move a wholesale deal along?`,a:`Drag the card to the next column, use the ⋯ menu on it, or focus it and press the arrow keys.`},{topic:`Account`,t:`How do I switch to dark mode?`,a:`Use the moon in the top bar, your account menu, or Settings › Appearance. Match system follows your device.`}];",
      "import*as IlTe from\"../moduli/aiuto.mjs\";import{creaAiuto as IlCrea}from\"../moduli/aiuto.js\";var b=p(),x=r(),IlAi=IlCrea({R:x,L:b,Icona:g,Pillola:h});"],
    // Ricerca e argomento insieme; scrivere una ricerca lascia l'argomento, scegliere un argomento svuota la ricerca.
    ["[u,d]=(0,b.useState)(0),p=r.trim().toLowerCase(),g=S.map((e,t)=>({...e,i:t})).filter(e=>!p||[e.t,e.a].some(s=>s.toLowerCase().includes(p)||String(globalThis.IshtarTr?.(s)??s).toLowerCase().includes(p)));",
      "[u,d]=(0,b.useState)(0),[IlAr,IlSc]=(0,b.useState)(null),IlTutte=()=>{IlSc(null),d(0)},IlScegli=e=>{if(!e)return IlTutte();IlSc(e),l(``),d(IlTe.primaDi(e))},g=IlTe.cercaDomande(r,IlAr);"],
    ["(0,x.jsx)(f,{value:r,onChange:l,placeholder:`Try “return”, “cash” or “pour”`}),(0,x.jsx)(`div`,{className:`chips`,children:[`Orders`,`Till`,`Stock`,`Wholesale`].map(e=>(0,x.jsx)(`button`,{type:`button`,className:`chip`,onClick:()=>l(String(globalThis.IshtarTr?.(e)??e).toLowerCase()),children:e},e))})]}),",
      "(0,x.jsx)(f,{value:r,onChange:e=>{l(e),IlSc(null)},placeholder:IlTe.TESTI_AIUTO.cerca}),(0,x.jsx)(IlAi.Stato,{})]}),(0,x.jsx)(IlAi.Riquadri,{scelto:IlAr,cambia:IlScegli}),"],
    ["(0,x.jsx)(`div`,{className:`chead`,children:(0,x.jsxs)(`div`,{className:`chead__text`,children:[(0,x.jsx)(`h2`,{children:`Common questions`}),(0,x.jsxs)(`p`,{children:[g.length,` `,g.length===1?`answer`:`answers`]})]})})",
      "(0,x.jsxs)(`div`,{className:`chead`,children:[(0,x.jsxs)(`div`,{className:`chead__text`,children:[(0,x.jsx)(`h2`,{children:`Common questions`}),(0,x.jsx)(`p`,{children:IlTe.TESTI_AIUTO.conta(g.length,IlAr)})]}),IlAr&&(0,x.jsx)(`button`,{type:`button`,className:`btn btn--sm`,onClick:IlTutte,children:IlTe.TESTI_AIUTO.tutte})]})"],
  ],
};
