// Ticket 11, passaggio A (Orders › All orders e scheda dell'ordine come nel riferimento, 22/12/2026): modifiche ai bundle
// compilati, applicate dopo quelle delle fasi 1, 2 e 4 da `node tools/modifica-bundle.mjs applica|verifica|ripristina`,
// a partire dalle copie originali in backup/codice/. Ogni «da» deve comparire esattamente una volta.
//
// Cosa cambia (i testi nuovi del bundle sono in inglese come il resto; l'italiano lo danno lingua/testi/*.mjs, i testi
// del modulo nuovo passano da t() in moduli/ordini-elenco.mjs):
// - All orders: la funzione `$` del bundle degli ordini è sostituita per intero (prima e dopo in tools/bundle-t11/).
//   Filtro del periodo 7 / 30 / 90 giorni / sempre (predefinito 30), chip Tutti / Aperti / … / Con reso contati sul
//   canale e sul periodo, riga «N ordini · X trattenuti · rimborsi e annulli esclusi» al posto della barra di selezione
//   quando non c'è niente di selezionato, data relativa con la data piena nel title, città sotto il cliente, numero
//   d'ordine (`n`) al posto dell'id del database, paginazione 10 / 25 / 50 con i numeri di pagina. Dalla barra di
//   selezione esce «Print slips» (un avviso finto, nessuna stampa). La logica è in moduli/ordini-elenco.mjs.
// - Sottotitolo: conta gli ordini degli ultimi 30 giorni, non tutti. Esportazione e resi: il numero, non l'id.
// - Scheda dell'ordine (index): titolo col numero, testata con pillole, totale e tappe (non per la cassa), attributo
//   `data-il-ordine` con l'id (lo legge moduli/azioni-ordine.js), nome del prodotto che apre la sua scheda, sezione
//   Payment (ordinato, pagato o «non ancora», canale). Avvisi, registro, ⌘K e conferma del rimborso col numero.
// - Schede cliente (customers) e coda della home: il numero al posto dell'id.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const QUI = join(dirname(fileURLToPath(import.meta.url)), 'bundle-t11');
const testo = nome => readFileSync(join(QUI, nome), 'utf8').replace(/\r?\n$/, '');

export const MODIFICHE_T11 = {
  'orders-CDgLPKRx.js': [
    // Logica dell'elenco dal modulo nuovo (percorso relativo ad assets/).
    ['import{a as W,f as G,i as K,l as q}from"./index-Bjs79DLG.js";',
      'import{a as W,f as G,i as K,l as q}from"./index-Bjs79DLG.js";import{PERIODI as IlPeriodi,PERIODO_PREDEFINITO as IlPeriodo0,PER_PAGINA as IlPerPagina,PER_PAGINA_PREDEFINITO as IlPerPagina0,CHIP as IlChip,elencoOrdini as IlElenco,trattenuto as IlTrattenuto,pagine as IlPagine,contaOrdini as IlConta,numeroOrdine as IlNum,nelPeriodo as IlNelPeriodo,prendiFiltro as IlPrendiFiltro,TESTI as IlTesti}from"../moduli/ordini-elenco.mjs";import*as IlResi from"../moduli/resi-elenco.mjs";'],
    // Barra del kit (u, Meter) per il pannello dei motivi dei resi.
    ['wt as H,y as U}from"./kit-BLRx7j0_.js";',
      'wt as H,y as U,u as IlMetro}from"./kit-BLRx7j0_.js";'],
    // Data relativa (G del kit, qui o) e orologio del pannello (gt, qui E) con nomi che `$` non nasconde.
    ['var J=M(),Y=u();',
      'var J=M(),Y=u(),IlEta=o,IlOra=E,IlResiT=IlResi.TESTI;'],
    // Sottotitolo: gli ordini degli ultimi 30 giorni (prima contava tutti gli ordini). Il «da» contiene per intero il testo
    // della fase 1, che qui si riscrive di proposito (verifiche/moduli-navigazione.test.mjs lo sa).
    ['sub:e===`all`||e===`packing`?`${n(H.orders.length)} orders in the last 30 days',
      'sub:e===`all`||e===`packing`?`${n(H.orders.filter(e=>IlNelPeriodo(e,`30`,E())).length)} orders in the last 30 days'],
    // Esportazione: il numero dell'ordine nella prima colonna.
    ['...e.map(e=>[e.id,new Date(e.t).toISOString()',
      '...e.map(e=>[IlNum(e),new Date(e.t).toISOString()'],
    // All orders riscritto (vedi intestazione).
    [testo('ordini-tutti.prima.js'), testo('ordini-tutti.dopo.js')],
    // Packing board (passaggio B): ripiego se il modulo della board non si carica. Il contenitore della fase 1 riceve un
    // figlio React che dopo 2,5 s mostra un messaggio con «Ricarica» e «Tutti gli ordini»; moduli.css lo nasconde quando
    // la board c'è (board-ordini.js la mette in testa al contenitore senza togliere il figlio). Il «da» è per intero il
    // testo della fase 1, riscritto di proposito (verifiche/moduli-navigazione.test.mjs lo sa).
    ['e===`packing`&&(0,Y.jsx)(`div`,{className:`il-packing`,"data-il-packing":``})',
      'e===`packing`&&(0,Y.jsx)(`div`,{className:`il-packing`,"data-il-packing":``,children:(0,Y.jsx)(IlRipiego,{})})'],
    ['function Z(e){',
      'function IlRipiego(){let[e,t]=(0,J.useState)(!1);(0,J.useEffect)(()=>{let e=setTimeout(()=>t(!0),2500);return()=>clearTimeout(e)},[]);return(0,Y.jsx)(`div`,{className:`il-packing__ripiego`,children:e&&(0,Y.jsx)(`section`,{className:`card`,children:(0,Y.jsx)(P,{icon:`box`,title:`The packing board didn’t load`,body:`Reload the page. Meanwhile you can move orders on from All orders.`,children:(0,Y.jsxs)(`div`,{className:`il-packing__azioni`,children:[(0,Y.jsxs)(`button`,{type:`button`,className:`btn btn--sm`,onClick:()=>location.reload(),children:[(0,Y.jsx)(I,{name:`refresh`}),`Reload`]}),(0,Y.jsx)(`a`,{className:`btn btn--sm btn--primary`,href:`#/orders/all`,children:`All orders`})]})})})})}function Z(e){'],
    // Resi (passaggio C): la funzione `ne` è sostituita per intero (prima e dopo in tools/bundle-t11/). Riquadri «Resi,
    // 30 giorni» con la quota sugli ordini, «Rimborsato» e «Motivo più frequente»; filtro Tutti / Aperti; tabella con
    // ordine, cliente, motivo, stato e rimborso, sottotitolo «Il rimborso torna sul pagamento originale»; pannello dei
    // motivi con le barre e il totale di sempre; stato vuoto in tre casi. La riga apre la scheda del reso
    // (#/orders/returns/R-n) con il passo successivo nel piè (la funzione originale del bundle principale, W). La logica
    // e i testi sono in moduli/resi-elenco.mjs; «Avvia un reso» lancia l'evento `ishtar:avvia-reso`, che gestisce
    // moduli/azioni-ordine.js (il pulsante si vede solo quando quel modulo è caricato).
    [testo('resi.prima.js'), testo('resi.dopo.js')],
    ['(0,Y.jsx)(ne,{})', '(0,Y.jsx)(ne,{openId:t[0]})'],
    ['onClick:()=>Z(H.orders),children:[(0,Y.jsx)(I,{name:`download`}),`Export`]}),',
      'onClick:()=>Z(H.orders),children:[(0,Y.jsx)(I,{name:`download`}),`Export`]}),e===`returns`&&(0,Y.jsxs)(`button`,{type:`button`,className:`btn il-avvia-reso`,onClick:IlAvvia,children:[(0,Y.jsx)(I,{name:`undo`}),IlResiT.avvia]}),'],
  ],
  'index-Bjs79DLG.js': [
    // Tappe del kit (y) per la testata della scheda.
    ['yt as Me}from"./kit-BLRx7j0_.js"',
      'yt as Me,y as IlTappe}from"./kit-BLRx7j0_.js"'],
    ['title:`Order #${t.id}`',
      'title:`Order #${t.n||t.id}`'],
    // Quando è stato pagato: incasso del database, evento «Payment of», altrimenti la data dell'ordine se è pagato.
    ['n=De(t.customer),a=O.returns.find(e=>e.order===t.id);',
      'n=De(t.customer),a=O.returns.find(e=>e.order===t.id),IlPagato=t.money?.paid?.[0]?.t??t.events.find(e=>/^Payment of/.test(e.what))?.t??(t.pay===`pending`?null:t.t);'],
    // Testata: pillole e totale sulla stessa riga, sotto le tappe (non per le vendite in cassa, già concluse). Un ordine
    // andato avanti senza pagamento (l'ingrosso a fattura si spedisce prima) non ha la tappa Paid: lo dice la pillola.
    ['(0,A.jsxs)(`div`,{className:`chips`,style:{marginBottom:16},children:[(0,A.jsx)(Se,{ch:t.channel}),(0,A.jsx)(he,{p:t.pay}),(0,A.jsx)(pe,{f:t.fulfil})]})',
      '(0,A.jsxs)(`div`,{className:`il-ordine-testa`,"data-il-ordine":t.id,children:[(0,A.jsxs)(`div`,{className:`il-ordine-testa__riga`,children:[(0,A.jsxs)(`div`,{className:`chips`,children:[(0,A.jsx)(Se,{ch:t.channel}),(0,A.jsx)(he,{p:t.pay}),(0,A.jsx)(pe,{f:t.fulfil})]}),(0,A.jsx)(`b`,{className:`amt il-ordine-testa__totale`,children:S(xe(t))})]}),t.channel!==`shop`&&(0,A.jsx)(IlTappe,t.pay===`pending`&&t.fulfil!==`unfulfilled`?{steps:[`Placed`,`Packed`,`Shipped`,`Delivered`],at:{delivered:4,collected:4,shipped:2,packed:1}[t.fulfil]}:{steps:[`Placed`,`Paid`,`Packed`,`Shipped`,`Delivered`],at:{delivered:5,collected:5,shipped:3,packed:2}[t.fulfil]??(t.pay===`pending`?0:1)})]})'],
    // Il nome del prodotto apre la sua scheda nel catalogo.
    ['(0,A.jsx)(`b`,{children:t?.name??e.pid})',
      't?(0,A.jsx)(`a`,{className:`linkbtn`,href:`#/products/catalogue/${e.pid}`,children:(0,A.jsx)(`b`,{children:t.name})}):(0,A.jsx)(`b`,{children:e.pid})'],
    // Sezione Payment prima della cronologia.
    ['(0,A.jsx)(`div`,{className:`section-label`,children:`Timeline`})',
      '(0,A.jsx)(`div`,{className:`section-label`,children:`Payment`}),(0,A.jsxs)(`div`,{className:`totals il-ordine-pagamento`,children:[(0,A.jsx)(`span`,{children:`Placed`}),(0,A.jsx)(`b`,{children:m(t.t)}),(0,A.jsx)(`span`,{children:`Paid`}),(0,A.jsx)(`b`,{children:IlPagato?m(IlPagato):`Not yet`}),(0,A.jsx)(`span`,{children:`Channel`}),(0,A.jsx)(`b`,{children:le[t.channel].name})]}),(0,A.jsx)(`div`,{className:`section-label`,children:`Timeline`})'],
    // Numero dell'ordine negli avvisi, nel registro, nella ricerca ⌘K e nella conferma del rimborso.
    ['Packing slip for #${e.id}', 'Packing slip for #${e.n||e.id}'],
    ['me(`marked #${t.id} ${r}`', 'me(`marked #${t.n||t.id} ${r}`'],
    ['s(`#${t.id} ${r===', 's(`#${t.n||t.id} ${r==='],
    ['me(`marked #${t.id} paid`', 'me(`marked #${t.n||t.id} paid`'],
    ['s(`#${t.id} marked paid`', 's(`#${t.n||t.id} marked paid`'],
    ['me(`created order #${c.id} for', 'me(`created order #${c.n||c.id} for'],
    ['s(`Order #${c.id} for', 's(`Order #${c.n||c.id} for'],
    ['card used on #${n.order}.', 'card used on #${O.orders.find(e=>e.id===n.order)?.n||n.order}.'],
    ['a(e.id,De(e.customer)?.name,e.code)', 'a(`${e.n||e.id}`,De(e.customer)?.name,e.code)'],
    ['title:`#${e.id} · ${t?.name??`Walk-in`}`', 'title:`#${e.n||e.id} · ${t?.name??`Walk-in`}`'],
  ],
  'customers-CqnBilLb.js': [
    ['(0,R.jsxs)(`b`,{children:[`#`,e.id]})', '(0,R.jsxs)(`b`,{children:[`#`,e.n||e.id]})'],
  ],
  'home-Cg7QG5Xk.js': [
    ['className:`queue__id`,children:[`#`,e.id]', 'className:`queue__id`,children:[`#`,e.n||e.id]'],
    ['children:[`#`,e.id,` · `,s(e.t)]', 'children:[`#`,e.n||e.id,` · `,s(e.t)]'],
  ],
};
