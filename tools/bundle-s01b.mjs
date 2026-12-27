// Modifiche ai bundle per S01b dei salvataggi (voce UX-03, 27/12/2026): coppie [testo da trovare, testo nuovo], applicate per
// ultime da tools/modifica-bundle.mjs, dopo il ticket 07 dei piani.
// Frasi di successo vere: coi «Dati reali» le pagine dicevano «Store details saved», «… is now …», «… is live» appena
// cliccato, prima che il server dei dati del negozio rispondesse, e la frase restava anche se poi il salvataggio non
// riusciva. Ogni chiamata all'avviso del kit che dice un successo passa ora da moduli/esiti.mjs (IlEs.poi): stesso avviso
// (stesso alias del kit nel bundle), stessi argomenti calcolati al clic, stesso «Annulla». In demo parte subito come prima;
// coi dati reali solo dopo la conferma del server (giro pulito dell'elenco, o coda del catalogo per i prodotti).
// Restano come sono gli avvisi d'errore o d'attenzione ({warn:!0}), le copie, le esportazioni e le stampe.
// Forma decisa dal consulente su delega del titolare (27/12/2026); inventario nelle note di S01b e in
// .scratch/salvataggi-desktop/issues/01-salvato-vero.md.
const IMPORTA = ';import*as IlEs from"../moduli/esiti.mjs"';
// Import di esiti.mjs subito dopo un import già presente e unico nel bundle.
const importa = ancora => [ancora, `${ancora}${IMPORTA}`];
// Avvolge una chiamata all'avviso: `t(ARGOMENTI)` → `IlEs.poi(`chiave`,t,ARGOMENTI)`. `prima` è il carattere che nel bundle
// sta davanti alla chiamata (di solito la virgola): così il testo non si confonde con un nome più lungo che finisce uguale.
const avvolgi = (alias, argomenti, chiave, prima = '') => [`${prima}${alias}(${argomenti})`, `${prima}IlEs.poi(\`${chiave}\`,${alias},${argomenti})`];

// Chiave = elenco del motore (moduli/moduli.js) che la mutazione cambia, o `products` per la coda del catalogo. Frasi
// lasciate fuori, con il motivo nell'inventario: esportazioni (analytics, orders, settings «Data exported»), copia del
// codice, stampa dello scontrino, «Demo data reset» (solo demo), «Welcome back» (accesso), avvisi {warn:!0}, e
// «… saved as a draft» del nuovo prodotto (index): «Nuovo prodotto» apre la scheda del catalogo, il dialog originale non
// è più raggiungibile.
export const MODIFICHE_S01B = {
  'settings-FLOWvINR.js': [
    importa('import*as IlOb from"../moduli/obiettivo.mjs"'),
    avvolgi('t', '`Store details saved`', 'settings'),
    avvolgi('t', '`${e.name.split(` `)[0]} is now ${n.target.value}`', 'staff', ','),
    avvolgi('t', 'n?`${e.name.split(` `)[0]} can sign in`:`${e.name.split(` `)[0]} is switched off`', 'staff', ','),
    avvolgi('t', '`Invite sent to ${i}`', 'staff', ','),
    // Tariffe di spedizione e ritiro in negozio: campi solo del browser (il database non li ha). Coi dati reali il motore
    // dice «Salvato solo in questo browser (…)»; la frase della pagina non parte, perché nessuna scrittura la conferma.
    avvolgi('t', '`${r} set to ${s(a)}`', 'settings', ','),
    avvolgi('t', 'n?`Click & collect is on`:`Click & collect is off`', 'settings', ','),
  ],
  'apps-Ckefupve.js': [
    importa('from"./kit-BLRx7j0_.js"'),
    avvolgi('n', 'e?`${t.name} is on`:`${t.name} is off`', 'apps', ','),
    avvolgi('n', '`${t.name} uninstalled`,{undo:()=>u(()=>{t.installed=!0,t.on=!0})}', 'apps', ','),
    avvolgi('n', '`${e.name} installed and switched on`', 'apps', ','),
  ],
  'channels-DYxXzfFW.js': [
    importa('import*as IlFu from"../moduli/fuso.mjs"'),
    // Barra degli annunci: come le tariffe, campo solo del browser.
    avvolgi('i', '`Announcement bar updated`', 'settings', ','),
    avvolgi('i', 'e?`${t.title} is on the menu`:`${t.title} hidden`', 'pages', ','),
    avvolgi('i', '`Deal added to Enquiry`', 'deals', ','),
    avvolgi('i', '`${r(e.stockist).name} → ${C[n]}`,{undo:()=>{c.current=D.getState(V(t.current,`.dcard`)),j(()=>{e.stage=a})}}', 'deals', ','),
  ],
  'customers-CqnBilLb.js': [
    importa('import{infoClienti as IlInfo,chipClienti as IlChip,avvisoClienti as IlAvviso}from"../moduli/clienti-valore.js"'),
    avvolgi('n', 'e?`${t.name.split(` `)[0]} subscribed`:`${t.name.split(` `)[0]} unsubscribed`', 'customers', ','),
  ],
  'discounts-By3xEkne.js': [
    importa('import{creaOfferte as IlCreaOf}from"../moduli/offerte.js"'),
    avvolgi('t', 'e?`${r.code} is live`:`${r.code} paused`', 'discounts', ','),
    avvolgi('t', '`${u(n)} gift card ••${a} issued`', 'giftcards', ','),
    avvolgi('t', 'n?`••${e.last4} re-activated`:`••${e.last4} frozen`', 'giftcards', ','),
  ],
  'help-CflCBVmm.js': [
    importa('import*as IlTe from"../moduli/aiuto.mjs"'),
    avvolgi('t', '`${s} saved in your tickets`', 'tickets', ','),
  ],
  'home-Cg7QG5Xk.js': [
    importa('import*as IlFu from"../moduli/fuso.mjs"'),
    // Riordino: «in arrivo» del prodotto, scritto dalla coda del catalogo.
    avvolgi('o', 'IlCr.testi.riordinato(t,e.name),{undo:()=>A(()=>{e.incoming-=t})}', 'products', ','),
  ],
  'index-Bjs79DLG.js': [
    importa('import*as IlMenu from"../moduli/menu.mjs"'),
    avvolgi('s', '`#${t.n||t.id} ${r===`packed`?`packed`:r===`shipped`?`shipped`:`delivered`}`,{undo:()=>_e(()=>{t.fulfil=n,t.events.pop()})}', 'orders', ','),
    avvolgi('s', '`#${t.n||t.id} marked paid`,{undo:()=>_e(()=>{t.pay=`pending`,t.events.pop()})}', 'orders', ','),
    avvolgi('s', '`Order #${c.n||c.id} for ${o.name.split(` `)[0]} · ${S(xe(c))}`', 'orders', ','),
    avvolgi('s', '`${t.trim()} added`', 'customers', ','),
    avvolgi('s', '`${h} is live at checkout`', 'discounts', ','),
    avvolgi('s', '`${t.trim()} scheduled for ${g(i)}`', 'campaigns', ','),
    avvolgi('s', 'n.step===3?`${S(n.refund)} refunded`:`${n.id} ${[``,`approved — waiting for the parcel`,IlD===`scarta`?`received — discarded`:`received — back on sale`][n.step]}`', 'returns', ','),
  ],
  'marketing-DwyfNzxb.js': [
    importa('import{creaOfferte as IlCreaOf}from"../moduli/offerte.js"'),
    avvolgi('n', '`${r.name} is sending to ${t(r.audience)} people`', 'campaigns', ','),
    avvolgi('n', '`Copied as a draft`,{undo:()=>y(e=>{e.campaigns=e.campaigns.filter(e=>e.id!==t.id)})}', 'campaigns', ','),
    avvolgi('n', 't?`${e.name} is running`:`${e.name} paused`', 'automations', ','),
  ],
  'orders-CDgLPKRx.js': [
    importa('import*as IlResi from"../moduli/resi-elenco.mjs"'),
    avvolgi('a', '`${e.length} orders moved on`', 'orders', ','),
    avvolgi('a', '`${t.id} deleted`,{undo:()=>k(e=>{e.drafts.splice(n,0,t)})}', 'drafts', ','),
  ],
  'products-DkARKCT7.js': [
    importa('import*as IlFu from"../moduli/fuso.mjs"'),
    avvolgi('i', '`${t.name} is now ${g(e)}`,{undo:()=>O(()=>{t.price=n})}', 'products', ','),
    avvolgi('i', 'e?`${t.name} is on sale`:`${t.name} moved to drafts`', 'products', ','),
    avvolgi('i', 't?`${e.name} is showing on the shop`:`${e.name} is hidden`', 'collections', ','),
  ],
};
