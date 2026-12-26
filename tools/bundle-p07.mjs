// Modifiche ai bundle per i piani, ticket 07 «accessibilità, avvisi, versioni e stato dei servizi» (25/12/2026): coppie
// [testo da trovare, testo nuovo], applicate per ultime da tools/modifica-bundle.mjs, dopo il ticket 06.
// - Transizione d'uscita delle pagine (kit): anima le schede visibili (`.card, .kpi, .lane, .glass`). Lasciando una pagina
//   che non ne ha nessuna (Prodotti › Collezioni senza collezioni: il riquadro «Nuova collezione» è `.coll`) GSAP scriveva in
//   console «GSAP target  not found». A schermo non cambiava nulla: il cambio di pagina lo fa il terzo tween, sulla pagina
//   intera, che resta. Stessa guardia del ticket 02 per Clienti › Valore: niente animazione senza elementi.
// - Coda della Dashboard (voce ANA-05): con la coda vuota il sottotitolo diceva solo «È partito tutto», senza dire di quando
//   sono i dati; ora dice anche «Aggiornato alle…» o «Non aggiornato…» come con la coda piena (moduli/cruscotto.js, coda()).
// - Stato del server (voce OPS-10): in Impostazioni › Avvisi un interruttore «Server health» (con i dati reali è la fonte
//   «salute» della campanella, per ogni account: moduli/sistema.mjs, AVVISI_SERVER); in Impostazioni › Dati il riquadro con lo
//   stato di database, archivio, code e spazio su disco e le soglie degli avvisi, prima dell'attività (moduli/salute.js).
// - Fuso del negozio (voce UX-06, 26/12/2026): oggi, ieri, settimane, mesi, ore del giorno e date scritte seguono il fuso di
//   Settings › Store, come il server dei dati del negozio, non quello del computer. Il kit e i bundle importano moduli/fuso.mjs
//   (IlFu): orologio della demo (30 ottobre 2026, 10:24 nel fuso del negozio), inizio del giorno, giorni prima e dopo, ordini
//   dimostrativi, grafico delle ore, mese di ottobre della tabella, formati di ora e data (timeZone), saluto della Dashboard,
//   vendite al banco di oggi, grafico giornaliero di Analytics, «salvato alle» dei prodotti, giorno nel nome del CSV degli
//   ordini (prima era il giorno UTC). Il giorno della settimana degli ordini dimostrativi è quello del calendario (UTC), che
//   non dipende dal fuso.
// - Modulo di Settings › Store (voce UX-03, trovato il 26/12/2026 con la prova della riapertura): dopo un salvataggio rifiutato
//   riprende i valori del database invece di mostrare quelli non salvati.
// - Aiuto (voce ANA-01, 26/12/2026): scheda «Come si contano i numeri» sotto le domande frequenti (moduli/indicatori.mjs).
export const MODIFICHE_P07 = {
  'kit-BLRx7j0_.js': [
    ['J.to(a,{opacity:0,y:8,scale:.985,duration:nl,ease:`power2.in`,stagger:.008,overwrite:!0}),', 'a.length&&J.to(a,{opacity:0,y:8,scale:.985,duration:nl,ease:`power2.in`,stagger:.008,overwrite:!0}),'],
    ['import {normalizeIshtarIdentity} from "../identita.mjs";', 'import {normalizeIshtarIdentity} from "../identita.mjs";import * as IlFu from "../moduli/fuso.mjs";'],
    ['return new Date(2026,9,30,10,24,0).getTime()})()', 'return IlFu.istante({anno:2026,mese:10,giorno:30,ora:10,minuto:24})})()'],
    ['Lo=e=>new Date(e).setHours(0,0,0,0)', 'Lo=e=>IlFu.inizioGiorno(e)'],
    ['Bo=e=>{let d=new Date(Fo);return new Date(d.getFullYear(),d.getMonth(),d.getDate()+e).getTime()}', 'Bo=e=>IlFu.piuGiorni(Fo,e)'],
    ['Z=(e,t,n=0)=>{let d=new Date(Fo);return new Date(d.getFullYear(),d.getMonth(),d.getDate()-e,t,n).getTime()}', 'Z=(e,t,n=0)=>{let d=IlFu.partiNelFuso(Fo);return IlFu.istante({anno:d.anno,mese:d.mese,giorno:d.giorno-e,ora:t,minuto:n})}'],
    ['let r=new Date(2026,9,30-n).getDay()', 'let r=new Date(Date.UTC(2026,9,30-n)).getUTCDay()'],
    ['d=new Date(2026,9,30-n,Math.floor(c),Math.floor(c%1*60)).getTime()', 'd=IlFu.istante({anno:2026,mese:10,giorno:30-n,ora:Math.floor(c),minuto:Math.floor(c%1*60)})'],
    ['let r=Math.max(7,new Date(n.t).getHours())', 'let r=Math.max(7,IlFu.partiNelFuso(n.t).ora)'],
    ['let n=new Date(Io()).getHours()', 'let n=IlFu.partiNelFuso(Io()).ora'],
    ['new Date(t.t).getMonth()===9', 'IlFu.partiNelFuso(t.t).mese===10'],
    ['Gs=e=>new Date(e).toLocaleTimeString((globalThis.__ilLocale||`en-GB`),{hour:', 'Gs=e=>new Date(e).toLocaleTimeString((globalThis.__ilLocale||`en-GB`),{timeZone:IlFu.fusoAttivo(),hour:'],
    ['Ks=(e,t=!1)=>new Date(e).toLocaleDateString((globalThis.__ilLocale||`en-GB`),{day:', 'Ks=(e,t=!1)=>new Date(e).toLocaleDateString((globalThis.__ilLocale||`en-GB`),{timeZone:IlFu.fusoAttivo(),day:'],
    ['qs=e=>new Date(e).toLocaleDateString((globalThis.__ilLocale||`en-GB`),{weekday:`long`', 'qs=e=>new Date(e).toLocaleDateString((globalThis.__ilLocale||`en-GB`),{timeZone:IlFu.fusoAttivo(),weekday:`long`'],
    ['${new Date(e).toLocaleDateString((globalThis.__ilLocale||`en-GB`),{weekday:`short`', '${new Date(e).toLocaleDateString((globalThis.__ilLocale||`en-GB`),{timeZone:IlFu.fusoAttivo(),weekday:`short`'],
    ['Zs=e=>Math.round((new Date(e).setHours(0,0,0,0)-Ro)/No)', 'Zs=e=>Math.round((IlFu.inizioGiorno(e)-Ro)/No)'],
  ],
  'analytics-D8Gaon-6.js': [
    [';import{TESTI as IlTV}from"../moduli/vendite.mjs"', ';import{TESTI as IlTV}from"../moduli/vendite.mjs";import*as IlFu from"../moduli/fuso.mjs"'],
    ['Math.round((new Date(e.t).setHours(0,0,0,0)-new Date(x()).setHours(0,0,0,0))/864e5)', 'Math.round((IlFu.inizioGiorno(e.t)-IlFu.inizioGiorno(x()))/864e5)'],
    ['c=new Date(x());return c.setDate(c.getDate()+r),{label:s(c.getTime()),', 'c=IlFu.stessaOraPiuGiorni(x(),r);return{label:s(c),'],
  ],
  'channels-DYxXzfFW.js': [
    [';import{usaIva as IlUsaIva}from"../moduli/cassa.js"', ';import{usaIva as IlUsaIva}from"../moduli/cassa.js";import*as IlFu from"../moduli/fuso.mjs"'],
    ['new Date(e.t).getDate()===new Date(O()).getDate()', 'IlFu.chiaveGiorno(e.t)===IlFu.chiaveGiorno(O())'],
  ],
  'products-DkARKCT7.js': [
    [';import{creaProdotti as IlCreaP}from"../moduli/prodotti.js"', ';import{creaProdotti as IlCreaP}from"../moduli/prodotti.js";import*as IlFu from"../moduli/fuso.mjs"'],
    ['new Date(T()).toLocaleTimeString((globalThis.__ilLocale||`en-GB`),{hour:', 'new Date(T()).toLocaleTimeString((globalThis.__ilLocale||`en-GB`),{timeZone:IlFu.fusoAttivo(),hour:'],
  ],
  'home-Cg7QG5Xk.js': [
    ['children:Y.length?IlC.testo:`Everything is out of the door`', 'children:Y.length?IlC.testo:IlC.vuoto'],
    ['import{creaCruscotto as IlCrea}from"../moduli/cruscotto.js"', 'import{creaCruscotto as IlCrea}from"../moduli/cruscotto.js";import*as IlFu from"../moduli/fuso.mjs"'],
    ['$=new Date(E()).getHours()', '$=IlFu.partiNelFuso(E()).ora'],
  ],
  'orders-CDgLPKRx.js': [
    ['import*as IlResi from"../moduli/resi-elenco.mjs"', 'import*as IlResi from"../moduli/resi-elenco.mjs";import*as IlFu from"../moduli/fuso.mjs"'],
    ['download:`ishtar-orders-${new Date(E()).toISOString().slice(0,10)}.csv`', 'download:`ishtar-orders-${IlFu.chiaveGiorno(E())}.csv`'],
  ],
  'settings-FLOWvINR.js': [
    ['[`chats`,`Chats`,`When a customer message is waiting to be read`],[`digest`,`Morning digest`,',
      '[`chats`,`Chats`,`When a customer message is waiting to be read`],[`health`,`Server health`,`When the database, file storage, queues or disk space need attention`],[`digest`,`Morning digest`,'],
    ['(0,D.jsx)(IlIm.Attivita,{})]})}export{O as default};', '(0,D.jsx)(IlIm.Salute,{}),(0,D.jsx)(IlIm.Attivita,{})]})}export{O as default};'],
    // Modulo di Settings › Store: copiava le impostazioni solo all'apertura. Con un salvataggio rifiutato il motore rimette
    // nello stato il valore del database, ma il campo continuava a mostrare quello scritto. Ora, quando i valori salvati
    // cambiano da fuori (IlDi.salvatiNegozio), il modulo li riprende e toglie gli errori di prima; mentre si scrive non
    // cambiano, quindi niente si perde. Stessi elementi: il fuoco resta dov'è.
    ['goalMonth:IlOb.testoMensile(e,IlOra())}),[i,o]=(0,E.useState)([]),',
      'goalMonth:IlOb.testoMensile(e,IlOra())}),[i,o]=(0,E.useState)([]),IlRiprendi=(0,E.useEffect)(()=>{r({store:e.store,email:e.email,phone:e.phone,address:e.address,vatNo:e.vatNo,legalName:IlDi.testoRagione(e),timeZone:IlDi.fusoDi(e),goalMonth:IlOb.testoMensile(e,IlOra())}),o([])},[IlDi.salvatiNegozio(e)]),'],
  ],
  // Aiuto (voce ANA-01): sotto le domande frequenti, nella stessa colonna, la scheda «Come si contano i numeri» di
  // moduli/aiuto.js (Indicatori), con la voce a scomparsa delle domande del bundle (w). La colonna diventa uno `stack`, come
  // quella accanto, così le due schede stanno una sotto l'altra con lo spazio di sempre.
  'help-CflCBVmm.js': [
    ['(0,x.jsxs)(`div`,{className:`help-grid`,children:[(0,x.jsxs)(`section`,{className:`card`,children:[',
      '(0,x.jsxs)(`div`,{className:`help-grid`,children:[(0,x.jsxs)(`div`,{className:`stack`,children:[(0,x.jsxs)(`section`,{className:`card`,children:['],
    ['body:`Send us a ticket and a person will answer.`})]}),(0,x.jsxs)(`div`,{className:`stack`,children:[(0,x.jsx)(T,{})',
      'body:`Send us a ticket and a person will answer.`})]}),(0,x.jsx)(IlAi.Indicatori,{Voce:w})]}),(0,x.jsxs)(`div`,{className:`stack`,children:[(0,x.jsx)(T,{})'],
  ],
};
