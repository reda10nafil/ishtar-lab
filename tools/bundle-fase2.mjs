// Fase 2 del rifacimento (lingue, 21/12/2026): modifiche ai bundle compilati, applicate dopo quelle della fase 1
// dallo stesso script (`node tools/modifica-bundle.mjs applica|verifica|ripristina`), sempre a partire dalle copie
// originali in backup/codice/<file>.originale-20261221. Ogni «da» deve comparire esattamente una volta.
//
// Cosa cambia:
// - formati: i letterali `en-GB` di date, ore e importi (7 nel kit, 1 nella home, 1 nei prodotti) leggono la lingua
//   del pannello da globalThis.__ilLocale (impostata dallo script del primo disegno di index.html; senza: en-GB).
//   Nel kit i formati Ls, Rs, zs nascono quando il kit viene valutato: per questo la variabile si imposta prima.
//   useGrouping `always`: in italiano anche 5.005,74 € ha il punto (di serie Intl lo mette solo da 10.000), come
//   32.950,00 € accanto; in inglese non cambia nulla. Anche l'importo compatto (U: «€5.2k» → «5,2k €»), la percentuale
//   (W) e la variazione ↑/↓ del componente delta usano la virgola dell'italiano.
// - ricerca rapida ⌘K (index): il confronto accetta anche il testo tradotto (globalThis.IshtarTr, lingua/strato.js),
//   così in italiano «ordini» trova Orders; in inglese IshtarTr restituisce il testo e nulla cambia.
// - prodotti: la zona del catalogo, scritta in italiano prima della fase 2, torna in inglese (titolo, pulsanti,
//   Stock, Incoming, stati): così in inglese la pagina è tutta in una lingua e in italiano la traduce il dizionario.
// - index: pulsante «New» con la chiave `New (button)` (data-il-chiave) e voci «New order/product/customer» del foglio
//   «More» in un solo testo.
const L = '(globalThis.__ilLocale||`en-GB`)';

export const MODIFICHE_FASE2 = {
  'kit-BLRx7j0_.js': [
    ['var Ls=new Intl.NumberFormat(`en-GB`),', `var Ls=new Intl.NumberFormat(${L},{useGrouping:\`always\`}),`],
    ['Rs=new Intl.NumberFormat(`en-GB`,{sty', `Rs=new Intl.NumberFormat(${L},{useGrouping:\`always\`,sty`],
    ['zs=new Intl.NumberFormat(`en-GB`,{sty', `zs=new Intl.NumberFormat(${L},{useGrouping:\`always\`,sty`],
    ['Gs=e=>new Date(e).toLocaleTimeString(`en-GB`,{hou', `Gs=e=>new Date(e).toLocaleTimeString(${L},{hou`],
    ['Ks=(e,t=!1)=>new Date(e).toLocaleDateString(`en-GB`,{day', `Ks=(e,t=!1)=>new Date(e).toLocaleDateString(${L},{day`],
    ['qs=e=>new Date(e).toLocaleDateString(`en-GB`,{wee', `qs=e=>new Date(e).toLocaleDateString(${L},{wee`],
    ['Ro-6*864e5?`${new Date(e).toLocaleDateString(`en-GB`,{wee', `Ro-6*864e5?\`\${new Date(e).toLocaleDateString(${L},{wee`],
    // Importo compatto (export U: «€5.2k», assi dei grafici e chip dei canali): in italiano «5,2k €»; in inglese uguale.
    ['return t>=1e3?`${n}€${(t/1e3).toFixed(t>=1e4?0:1)}k`:`${n}€${Math.round(t)}`',
      'let c=t>=1e3?(t/1e3).toLocaleString(' + L + ',{minimumFractionDigits:t>=1e4?0:1,maximumFractionDigits:t>=1e4?0:1})+`k`:`${Math.round(t)}`;return ' + L + '.startsWith(`it`)?`${n}${c} €`:`${n}€${c}`'],
    // Percentuale (export W) e variazione ↑/↓ del componente delta: la virgola decimale segue la lingua.
    ['(e,t=0)=>`${(e*100).toFixed(t)}%`', '(e,t=0)=>`${(e*100).toLocaleString(' + L + ',{minimumFractionDigits:t,maximumFractionDigits:t})}%`'],
    ['Math.abs(e*100).toFixed(+(Math.abs(e)<.1))', 'Math.abs(e*100).toLocaleString(' + L + ',{minimumFractionDigits:+(Math.abs(e)<.1),maximumFractionDigits:+(Math.abs(e)<.1)})'],
  ],
  'home-Cg7QG5Xk.js': [
    ['n===7?r.toLocaleDateString(`en-GB`,', `n===7?r.toLocaleDateString(${L},`],
  ],
  'products-DkARKCT7.js': [
    ['new Date(T()).toLocaleTimeString(`en-GB`,', `new Date(T()).toLocaleTimeString(${L},`],
    // La zona del catalogo era stata scritta in italiano prima della fase 2: torna in inglese come il resto del
    // bundle, e in italiano la ritraduce il dizionario (lingua/testi/pannello-pagine-a.mjs).
    ['title:`Prodotti`,sub:e===`catalogue`?`${H.products.length} articoli · catalogo Ishtar Lab`:e===`inventory`?`Conteggia e aggiorna le scorte del tuo inventario.`',
      'title:`Products`,sub:e===`catalogue`?`${H.products.length} items · Ishtar Lab catalogue`:e===`inventory`?`Count and update the stock in your inventory.`'],
    ['children:`Personalizza campi`', 'children:`Customise fields`'],
    ['children:`Importa CSV`', 'children:`Import CSV`'],
    ['`Nuovo prodotto`]', '`New product`]'],
    ['children:`Modifica dettagli, foto e campi`', 'children:`Edit details, photos and fields`'],
    ['(0,q.jsx)(`b`,{children:`Scorte`})', '(0,q.jsx)(`b`,{children:`Stock`})'],
    ['(0,q.jsx)(`th`,{children:`Scorte`})', '(0,q.jsx)(`th`,{children:`Stock`})'],
    ['"data-label":`Scorte`', '"data-label":`Stock`'],
    ['(0,q.jsx)(`h2`,{children:`Scorte`})', '(0,q.jsx)(`h2`,{children:`Stock`})'],
    ['{id:`active`,label:`Attivi`},{id:`draft`,label:`Bozze`},{id:`archived`,label:`Archiviati`}',
      '{id:`active`,label:`Active`},{id:`draft`,label:`Drafts`},{id:`archived`,label:`Archived`}'],
    ['children:`Valore del magazzino al costo`', 'children:`Stock value at cost`'],
    ['children:`Quantità in arrivo`', 'children:`Incoming quantity`'],
    ['(0,q.jsx)(`th`,{className:`r`,children:`In arrivo`})', '(0,q.jsx)(`th`,{className:`r`,children:`Incoming`})'],
    ['"data-label":`In arrivo`', '"data-label":`Incoming`'],
    ['(0,q.jsx)(`b`,{children:`Attivi`})', '(0,q.jsx)(`b`,{children:`Active`})'],
    [':`Archiviati`})]})', ':`Archived`})]})'],
    ['(0,q.jsx)(f,{label:`Attivi`,checked', '(0,q.jsx)(f,{label:`Active`,checked'],
    ['(0,q.jsx)(`dt`,{children:`Descrizione`})', '(0,q.jsx)(`dt`,{children:`Description`})'],
    ['(0,q.jsx)(`dt`,{children:`Materiale`})', '(0,q.jsx)(`dt`,{children:`Material`})'],
    ['`Ordina`]})', '`Reorder`]})'],
    ['children:`Pezzi disponibili`', 'children:`Units available`'],
    ['`Ricevi `,e.incoming]', '`Receive `,e.incoming]'],
  ],
  // Aiuto: la ricerca confronta anche le domande e risposte tradotte, e i chip scrivono la parola nella lingua della
  // pagina («ordini»), come la ricerca ⌘K. In inglese IshtarTr restituisce il testo e nulla cambia.
  'help-CflCBVmm.js': [
    ['.filter(e=>!p||e.t.toLowerCase().includes(p)||e.a.toLowerCase().includes(p))',
      '.filter(e=>!p||[e.t,e.a].some(s=>s.toLowerCase().includes(p)||String(globalThis.IshtarTr?.(s)??s).toLowerCase().includes(p)))'],
    ['onClick:()=>l(e.toLowerCase())', 'onClick:()=>l(String(globalThis.IshtarTr?.(e)??e).toLowerCase())'],
  ],
  'index-Bjs79DLG.js': [
    ['a=(...e)=>!t||e.some(e=>e&&e.toLowerCase().includes(t))',
      'a=(...e)=>!t||e.some(e=>e&&(e.toLowerCase().includes(t)||String(globalThis.IshtarTr?.(e)??e).toLowerCase().includes(t)))'],
    // Pulsante «New» della testata: «New» da solo è anche il segmento dei clienti («Nuovi»); la chiave dice a
    // lingua/strato.js quale voce usare («Nuovo»). In inglese l'attributo non cambia nulla.
    ['"aria-keyshortcuts":`N`,children:[(0,A.jsx)(C,{name:`plus`}),(0,A.jsx)(`span`,{children:`New`})',
      '"aria-keyshortcuts":`N`,children:[(0,A.jsx)(C,{name:`plus`}),(0,A.jsx)(`span`,{"data-il-chiave":`New (button)`,children:`New`})'],
    // Foglio «More» sul telefono: «New order» in un solo testo, così l'italiano non diventa «Nuovo » + «order».
    ['(0,A.jsxs)(`span`,{children:[`New `,t.toLowerCase()]})', '(0,A.jsx)(`span`,{children:`New ${t.toLowerCase()}`})'],
  ],
};
