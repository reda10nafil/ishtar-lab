// Ticket 05 (Orders › Drafts detto nella pagina, 23/12/2026): modifiche ai bundle compilati, applicate per ultime
// (dopo fasi 1, 2, 4 e ticket 11 e 08) da `node tools/modifica-bundle.mjs applica|verifica|ripristina`, a partire dalle
// copie originali in backup/codice/. Ogni «da» è il testo come lo lasciano le fasi precedenti e compare una volta sola.
//
// Nel pannello nessun pulsante crea una bozza d'ordine («Nuovo ordine» ha solo Annulla e Crea ordine; il riferimento
// non ha la scheda Drafts). In demo le bozze sono quelle di partenza; nei dati reali nasce una bozza solo quando la
// conferma che segue «Crea ordine» non riesce (moduli/ordini.mjs, nuovoOrdine). I testi vecchi parlavano di preventivi
// «salvati per dopo», una strada che non esiste: i nuovi dicono che cosa è una bozza e come diventa un ordine, e sono
// veri sia in demo sia nei dati reali (niente pagamento né magazzino: un ordine reale confermato resta da incassare).
// I testi nuovi del bundle sono in inglese come il resto; l'italiano lo danno lingua/testi/pannello-pagine-a.mjs e
// pannello-index.mjs (verifiche/bundle-t05.test.mjs controlla che ogni testo nuovo abbia la sua voce).
//
// - Sottotitolo della scheda Drafts: che cosa sono e dove vanno quando diventano ordini.
// - Stato vuoto: da dove arriva una bozza.
// - Scheda della bozza: data piena («Saved on 20 December 2026», `dataPiena` di moduli/resi-elenco.mjs, già importato dal
//   ticket 11) al posto dell'età relativa: nella demo le bozze sono datate 18-21 dicembre e l'orologio simulato è al 30
//   ottobre, quindi l'età diceva «tra 51 giorni» (stesso difetto dei resi del dimostrativo, che T11 ha risolto allo stesso
//   modo; il riallineamento delle date della demo resta in T24). «by» senza autore (nei dati reali `by` è null) non resta
//   appeso; la nota vuota (bozze del database senza nota) non disegna un riquadro vuoto.
// - Foglio «Convert D-n to an order» (index): sottotitolo proprio, che dice cosa controllare e che la bozza sparisce.
//   Non nomina la consegna: nei dati reali quella scelta nella finestra non passa (resta quella della bozza).
// Il piede della scheda (totale, Elimina, Trasforma in ordine) va a capo nelle card strette: regola in moduli/moduli.css.

export const TESTI_T05 = {
  sottotitolo: 'Orders that were started but not confirmed yet. They wait here until you turn them into an order, then they move to the Packing board.',
  vuoto: 'An order left unfinished shows up here, ready to be turned into an order.',
  conversione: 'Check the items and the customer: creating the order removes the draft.',
};

export const MODIFICHE_T05 = {
  'orders-CDgLPKRx.js': [
    [':e===`drafts`?`Quotes and phone orders that haven’t been paid yet.`:',
      `:e===\`drafts\`?\`${TESTI_T05.sottotitolo}\`:`],
    ['(0,Y.jsxs)(`p`,{children:[`Saved `,o(t.t),` by `,H.staff.find(e=>e.id===t.by)?.name.split(` `)[0]]})',
      '(0,Y.jsxs)(`p`,{children:[`Saved on `,IlResi.dataPiena(t.t),H.staff.find(e=>e.id===t.by)?` by `:null,H.staff.find(e=>e.id===t.by)?.name.split(` `)[0]]})'],
    ['(0,Y.jsxs)(`p`,{className:`draft__note`,children:[(0,Y.jsx)(I,{name:`note`,size:`sm`}),t.note]}),',
      't.note?(0,Y.jsxs)(`p`,{className:`draft__note`,children:[(0,Y.jsx)(I,{name:`note`,size:`sm`}),t.note]}):null,'],
    ['body:`Quotes and phone orders you save for later appear here.`',
      `body:\`${TESTI_T05.vuoto}\``],
  ],
  'index-Bjs79DLG.js': [
    ['sub:`Phone, email or market orders — it joins the packing queue.`,',
      `sub:e.draft?\`${TESTI_T05.conversione}\`:\`Phone, email or market orders — it joins the packing queue.\`,`],
  ],
};
