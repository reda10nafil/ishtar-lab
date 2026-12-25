// Prove a schermo lanciate da tutte.mjs, ciascuna con ciò che deve risultare (piani, ticket 02, 23/12/2026).
// Oltre alle regole comuni di verdetto.mjs (falliti, errori, inattese… vuoti), `attesi` riceve l'esito e torna {cosa: vero/falso}:
// serve almeno un conteggio, così una prova che non ha guardato niente non passa. `ammessi`: errori voluti dalla prova.
// `pesante`: ricarica il pannello decine di volte, quindi mai due insieme (corsie.mjs).
// Una prova nuova va qui oppure in FUORI, con il motivo: lo pretende verifiche/prove-schermo.test.mjs.
const finto503 = /status of 503/;
const vuoto = x => Array.isArray(x) ? x.length === 0 : Object.keys(x ?? { manca: 1 }).length === 0;
const uguale = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const viste = o => Object.values(o).flatMap(x => Object.values(x)); // {pagina: {larghezza: misure}} → misure
const almeno = n => e => ({ [`almeno ${n} controlli`]: (Array.isArray(e.superati) ? e.superati.length : e.superati ?? e.controlli?.filter(c => /^ok/.test(c)).length ?? 0) >= n });

const lingua = e => ({ 'ricerca aperta nelle due lingue': e.it.k > 0 && e.en.k > 0, 'italiano pulito': vuoto(e.visti.it), 'inglese pulito': vuoto(e.visti.en) });

export const PROVE = [
  // Il minimo dopo ogni modifica: tutte le pagine senza errori, niente di cambiato alla vista, tutto raggiungibile col dito.
  { nome: 'console-demo', pesante: true, veloce: true, modo: 'demo', file: ['giro-console.js'], cosa: '36 pagine a 1440 e 390: console pulita, niente pagine vuote',
    attesi: e => ({ 'nessuna pagina con problemi': vuoto(e.pagine) && vuoto(e.vie), 'nessuna scrittura': vuoto(e.scritture), 'modalità demo': e.modalita === 'demo' }) },
  { nome: 'console-reale', pesante: true, veloce: true, modo: 'reale', file: ['giro-console.js'], cosa: 'lo stesso in «Dati reali»',
    attesi: e => ({ 'nessuna pagina con problemi': vuoto(e.pagine) && vuoto(e.vie), 'nessuna scrittura': vuoto(e.scritture), 'modalità reale': e.modalita === 'reale' }) },
  { nome: 'catture', veloce: true, comando: ['catture.mjs'], cosa: 'dashboard, catalogo, ordini, scheda e finestra uguali alle catture accettate',
    attesi: e => ({ 'venti viste uguali': e.stato === 'uguali' && e.uguali?.length === 20 }) },
  { nome: 'tocco', pesante: true, veloce: true, modo: 'demo', file: ['prova-tocco.js'], minuti: 6, cosa: 'telefono e tavoletta col dito: menu, board, schede, 21 pagine',
    attesi: e => ({ ...almeno(75)(e), 'nessuna scrittura': vuoto(e.scritture) }) },

  // Tutte le larghezze e le due lingue.
  ...['1920,1440', '1280,1100', '820,390'].map(l => ({ nome: `layout-${l.replace(',', '-')}`, pesante: true, modo: 'demo', file: ['giro-t08.js'], ambiente: { LARGHEZZE: l }, minuti: 8, cosa: `ogni pagina e scheda a ${l.replace(',', ' e ')}: niente fuori dal bordo`,
    attesi: e => { const v = Object.entries(e).filter(([k]) => /-\d+$/.test(k)).map(([, x]) => x); return { 'almeno 60 viste': (e.fine?.viste ?? 0) >= 60, 'nessuna pagina scorre di lato': v.every(x => !x.scrollX), 'niente oltre il bordo': v.every(x => !x.fuori?.length) }; } })),
  { nome: 'lingua-demo', pesante: true, modo: 'demo', file: ['giro-lingua.js'], minuti: 6, cosa: 'nessun testo inglese in italiano, né italiano in inglese', attesi: lingua },
  // Lasciando Collezioni senza nemmeno una collezione, la transizione d'uscita del kit non trova niente da animare e lo scrive in console;
  // a schermo non cambia nulla (ticket 07). Vale solo per quel passaggio, Collezioni → Clienti: altrove lo stesso avviso fa fallire la prova.
  { nome: 'lingua-reale', pesante: true, modo: 'reale', file: ['giro-lingua.js'], ammessi: /^\/customers warning: GSAP target {2}not found/, minuti: 6, cosa: 'lo stesso con i testi del server', attesi: lingua },
  { nome: 'finestre', modo: 'demo', file: ['clic-lingua.js'], cosa: 'menu e finestre in IT e EN, chiuse con Esc: niente resta sullo schermo', attesi: e => ({ ...almeno(32)(e), 'nessuna scrittura': vuoto(e.scritture) }) },
  { nome: 'menu-finestre', modo: 'reale', file: ['chat-finte.js', 'foto-menu.js'], ammessi: finto503, cosa: 'menu intero e leggibile a undici finestre, IT e EN',
    attesi: e => { const v = Object.entries(e.misure); return { 'ventidue viste': v.length === 22, 'nessuna voce tagliata': v.every(([, m]) => vuoto(m.tagliati)), 'nessuna pagina scorre di lato': v.every(([, m]) => m.largo === false), 'menu da scorrere solo nelle finestre basse': v.every(([k, m]) => !m.sotto?.length || /1366x650|761x900/.test(k)), 'cinque voci sul telefono': v.filter(([, m]) => m.telefono).every(([, m]) => m.telefono.length === 5) }; } },
  { nome: 'board-larghezze', pesante: true, modo: 'demo', file: ['prova-board-larghezze.js'], cosa: 'board di ordini, resi e ingrosso da 390 a 1920',
    attesi: e => ({ 'almeno 18 viste': viste(e.demo).length >= 18, 'nessuna pagina scorre di lato': viste(e.demo).every(x => x.pagina === false), 'niente oltre il bordo': viste(e.demo).every(x => vuoto(x.sforano)), 'quattro colonne intere da 1100': viste(e.demo).every(x => x.contenitore < 900 || x.intere === 4) }) },
  { nome: 'board-1024', modo: 'demo', file: ['prova-board-1024.js'], cosa: 'board intorno a 1000 px: testi interi',
    attesi: e => ({ 'almeno 14 viste': viste(e.demo).length >= 14, 'nessun testo tagliato': viste(e.demo).every(x => x.tagliati === 0 && vuoto(x.nomiTagliati)), 'niente oltre il bordo': viste(e.demo).every(x => vuoto(x.sforano) && x.pagina === false) }) },

  // Gesti in «Dati demo».
  { nome: 'board-gesti', modo: 'demo', file: ['prova-board-gesti.js'], cosa: 'trascinare avanti e indietro, conferma, scorrere col dito',
    attesi: e => ({ 'avanti di una colonna': e.colonnaDopo === 'packed' && e.c1100dopo[1] === e.c1100prima[1] + 1, 'e indietro': e.colonnaRitorno === 'unfulfilled' && uguale(e.c1100ritorno, e.c1100prima), 'spedire chiede conferma': e.conferma820 === true && uguale(e.c820dopoAnnullo, e.c1100prima), 'il dito scorre e non apre': e.dito390.scrollLeft === e.dito390.secondaColonna && e.dito390.schedaAperta === false }) },
  { nome: 'dashboard', modo: 'demo', file: ['prova-dashboard-t16.js'], cosa: 'coda, quasi finiti, obiettivo del mese',
    attesi: e => ({ 'la coda scende di uno': /^6 /.test(e.codaPrima.testo) && /^5 /.test(e.codaDopo.testo), 'riga e tastiera aprono un ordine': /^Ordine #/.test(e.apreRiga.pannello) && /^Ordine #/.test(e.apreTastiera.pannello), 'riordino in arrivo': /in arrivo/i.test(e.bassiDopo), 'obiettivo zero rifiutato': e.zero.rifiutato === 'true', 'obiettivo salvato': /24\.000/.test(e.mese.scheda), ripristino: e.ripristino === true, 'nessuna scrittura': vuoto(e.scritture) }) },
  { nome: 'date-demo', modo: 'demo', file: ['prova-date-demo.js'], cosa: 'la demo ha sempre le stesse date, da qualunque strada',
    attesi: e => ({ '581 ordini uguali': e.uguali === 581, 'diverso solo il 4138': uguale(e.diversi, ['4138']), 'nessuno prima': e.prima === 0 }) },
  { nome: 'demo-isolata', modo: 'demo', file: ['prova-demo-isolata.js'], ammessi: finto503, cosa: 'niente della demo arriva al server', attesi: almeno(21) },
  { nome: 'difetti', modo: 'demo', file: ['prova-difetti-t24.js'], cosa: 'rimborsi, distinta, virgola, ricerca, Esc, cambio di dati a scheda aperta', attesi: e => ({ 'quattordici su quattordici': e.passate === 14 && e.su === 14 }) },
  { nome: 'prodotti', modo: 'demo', file: ['prova-prodotti.js'], cosa: 'ordine, filtri, punto di riordino, riordina e ricevi',
    attesi: e => ({ 'i filtri contano ciò che mostrano': Object.entries(e.filtri).length >= 3 && Object.entries(e.filtri).every(([k, n]) => k.endsWith(` ${n}`)) && Object.values(e.conteggi).every(([n, t]) => String(n) === t), 'punto di riordino cambiato e annullato': e.riordino.campo === '8' && e.riordinoAnnullato.campo === '5', 'valore sbagliato rifiutato': /numero intero/.test(e.riordinoSbagliato.avviso) && e.riordinoSbagliato.campo === '5', 'riordina, poi ricevi': /Ricevi 10/.test(e.riordina.riga) && /sugli scaffali/.test(e.ricevi.avviso), 'tre recensioni nella scheda': e.recensioni.stelle.length === 3, ripristino: e.ripristino === true, 'nessuna scrittura': vuoto(e.scritture) }) },
  { nome: 'magazzino-demo', modo: 'demo', minuti: 6, file: ['prova-magazzino.js'], cosa: 'conteggio sulle scorte del browser, viste in IT e EN', attesi: e => ({ ...almeno(39)(e), 'nessuna scrittura': vuoto(e.scritture) }) },
  { nome: 'magazzino-reale', modo: 'reale', minuti: 7, file: ['prova-magazzino.js'], ammessi: /status of 412/, cosa: 'movimenti, riserve, conteggio con rifiuto e verbale, server finto',
    attesi: e => ({ ...almeno(68)(e), 'cinque scritture': e.scritture.length === 5 }) },
  { nome: 'sconti', modo: 'demo', file: ['prova-sconti.js'], cosa: 'codici e campagne, demo e «Dati reali» finti',
    attesi: e => ({ 'codice creato': /attivo al checkout/.test(e.demo.avviso) && /12,5%/.test(e.demo.riga), 'un codice scaduto non si riaccende': /scaduto/.test(e.demo.riaccesso), 'campagna terminata': /terminata/.test(e.demo.avvisoFine) && /Offerta finita/.test(e.reale.terminata), 'tre richieste in reale, nessuna in demo': e.inviati.length === 4 && e.inviati[0] === '— reale —' }) },
  { nome: 'recensioni-ricevute-demo', modo: 'demo', file: ['prova-recensioni-ricevute.js'], cosa: 'eliminare una recensione, file delle ricevute', attesi: e => ({ ...almeno(19)(e), 'nessuna scrittura': vuoto(e.scritture) }) },
  { nome: 'recensioni-ricevute-reale', modo: 'reale', file: ['prova-recensioni-ricevute.js'], cosa: 'lo stesso in «Dati reali», server finto', attesi: almeno(22) },
  { nome: 'resi-demo', modo: 'demo', file: ['prova-resi.js'], cosa: 'arrivo, dove va il pezzo, rimborso, reso al banco', attesi: e => ({ ...almeno(28)(e), 'nessuna scrittura': vuoto(e.scritture) }) },
  { nome: 'resi-reale', modo: 'reale', file: ['prova-resi.js'], cosa: 'lo stesso in «Dati reali», server finto', attesi: e => ({ ...almeno(30)(e), 'cinque scritture': e.scritture.length === 5 }) },
  { nome: 'suoni', modo: 'demo', file: ['prova-suoni.js'], cosa: 'suoni dei clic, interruttore, tutto zitto da spenti',
    attesi: e => ({ 'un suono per clic, non a raffica': e.dopoScheda.suonati === 1 && e.dopoCampo.suonati === 1 && e.dopoRaffica.suonati === 2, 'spenti: silenzio': e.spento.salvato === 'spenti' && e.conSpenti.suonati === 0 && e.conSpenti.attivi === false, 'riaccesi: uno di conferma': e.riacceso.aria === 'true' && e.riacceso.suoni === 1 }) },

  // Gesti in «Dati reali» con un server finto nel browser: il database non cambia.
  { nome: 'catalogo', modo: 'reale', file: ['prova-catalogo-gesti.js'], cosa: 'nuovo prodotto, foto, campi personalizzati, importazione CSV con lotto, ripresa, resoconto, annullamento e profili, foto abbinate e senza prodotto, esportazione CSV e XLSX con andata e ritorno', attesi: e => ({ ...almeno(43)(e), 'sei scritture': e.inviati === 6, 'due esportazioni': e.esportazioni === 2, 'tre lotti (il file, il CSV esportato e quello con una cella cambiata)': e.lotti === 3, 'un profilo': e.profili === 1 }) },
  { nome: 'dimostrativi', modo: 'reale', file: ['prova-dimostrativi.js'], cosa: 'prezzo da confermare e conferma, controlli dei campi, modelli per categoria, Inventario',
    attesi: e => ({ ...almeno(20)(e), 'tre conferme, una scheda, una configurazione': e.conferme === 3 && e.inviati === 5 }) },
  { nome: 'menu', modo: 'reale', file: ['chat-finte.js', 'prova-menu.js'], ammessi: finto503, cosa: '«Nuovo», ricerca rapida, suggerimenti, chat sul telefono',
    attesi: e => ({ 'sette voci in «Nuovo»': e.crea.length === 7, 'la fattura si apre da menu e ricerca': e.fattura.titolo === 'Nuova fattura' && e.daRicerca.titolo === 'Nuova fattura' && e.dopoEsc.titolo === null, 'il numero delle chat segue i messaggi': e.telefono.prima === '2' && e.telefono.arriva === '3' && e.telefono.letta === '2', 'scritta solo la lettura': e.scritture.length === 1 && /\/letta$/.test(e.scritture[0]) }) },
  { nome: 'chat', modo: 'reale', file: ['chat-finte.js', 'prova-chat.js'], ammessi: finto503, cosa: 'scrivere, riprovare, chiudere, collegare un cliente',
    attesi: e => ({ 'tre chat': e.elenco.righe.length === 3, 'riprova con lo stesso codice': e.ripresa.stessoId === true && /Riprova/.test(e.guasta.at(-1)) && /Inviata/.test(e.ripresa.bolle.at(-1)), 'il messaggio nuovo si segna letto': e.nuovo.daLeggere === 1 && e.nuovo.dopo === 0, 'conclusa e riaperta': uguale(e.riaperta.schede, e.elenco.schede) && e.chiusa.campo === 0, 'apre ordine e cliente giusti': e.ordine.indirizzo === '#/orders/all/order_p1052' && e.daCassetto.indirizzo === '#/customers/people/cus_prova' }) },
  { nome: 'board-resi', modo: 'reale', file: ['prova-board-resi-reali.js'], cosa: 'freccia e «Annulla», approva, rimborsa, avvia un reso',
    attesi: ({ esito: e, scritture, inattese, errori }) => ({ 'avanti e «Annulla»': e.dopoFreccia.colonna === 'packed' && e.dopoAnnulla === 'unfulfilled', 'approvato, poi rimborsato': e.dopoApprova.pill === 'In viaggio' && e.dopoRimborsa.pill === 'Rimborsato', 'ordine con un reso aperto rifiutato': /già un reso aperto/.test(e.rifiuto), 'reso creato': /^R-11 /.test(e.dopoCrea[0]), 'mai l’id del server': e.idVisibile === false, 'cinque scritture': scritture.length === 5, 'niente di finto dopo': uguale(e.finti, [0, 0, 0]), pulita: vuoto(inattese) && vuoto(errori) }) },
  { nome: 'bozze', modo: 'reale', file: ['prova-bozze-reali.js'], cosa: 'bozze in IT e EN, foglio di conversione, stato vuoto',
    attesi: ({ esito: e, inattese, errori }) => ({ 'due bozze nelle due lingue': e['it-piene'].schede.length === 2 && e['en-piene'].schede.length === 2, 'piede dentro la scheda': [...e['it-piene'].schede, ...e['en-piene'].schede].every(x => x.fuori === false) && uguale(e['it-390'], [false, false]) && uguale(e['en-390'], [false, false]), 'foglio di conversione': e['it-foglio'].titolo === 'Converti D-901 in ordine' && e['en-foglio'].titolo === 'Convert D-901 to an order', 'niente di finto dopo': e.bozzeDopo === 0, pulita: vuoto(inattese) && vuoto(errori) }) },
  { nome: 'cruscotto', modo: 'reale', file: ['prova-cruscotto-reali.js'], cosa: 'totali della Dashboard con 0, 3 e 26 mesi di ordini finti',
    attesi: e => ({ 'totali uguali alla somma degli ordini': e.treMesi.intervalli.uguali === true && e.lungo.intervalli.uguali === true && e.treMesi.intervalli.somme[4] > 0, 'visite mai inventate': /non ancora misurate/.test(e.treMesi.dalVivo) && /non ancora misurate/.test(e.nessuno.dalVivo), 'i canali si spengono e si riaccendono': Object.values(e.interruttore).every(x => x === true), 'niente di finto dopo': e.ordiniFintiDopo === 0, 'nessuna scrittura': vuoto(e.scritture) }) },
  { nome: 'fatture', modo: 'reale', file: ['prova-fatture-reali.js'], ammessi: /status of 403/, cosa: 'segna pagata, rifiuto del server, bozza inviata, collegamento diretto',
    attesi: ({ esito: e, scritture }) => ({ 'quattro fatture': e.inizio.righe === 4, 'pagata': e.pagata.riga === 'pagata', 'rifiutata: torna com’era': e.rifiuto.riga === 'inviata' && /Non salvato/.test(e.rifiuto.avviso[0]), 'il numero lo dà il server': /^\d{4}\/0004$/.test(e.invio.numero) && e.invio.fuoco === 'fat_prova_1', 'collegamento diretto con rete lenta': /^Fattura /.test(e.freddo.dopo.titolo), 'tre scritture': scritture.length === 3 }) },
  { nome: 'finanze-conto', modo: 'reale', file: ['prova-finanze-conto-reali.js'], cosa: 'conto economico: incassi, costi, saldo uguale all’estratto',
    attesi: ({ esito: e, scritture, errori }) => ({ 'costo del venduto: solo i costi veri, «—» se nessuno': e.mese.costo.includes(`${e.atteso.conCosto} articoli su ${e.atteso.articoli}`) && (e.atteso.conCosto ? e.mese.costo.includes(e.atteso.costo.toFixed(2).replace('.', ',')) : e.mese.costo.includes('—')), 'saldo uguale all’estratto': e.mese.kpi[3].includes(e.mese.saldoEstratto) && e.treMesi.kpi[3].includes(e.treMesi.saldoEstratto), 'niente di finto dopo': e.dopo.finti === 0, 'a 390 non scorre di lato': e.orizzontale390 === false, pulita: vuoto(scritture) && vuoto(errori) }) },
  { nome: 'finanze', modo: 'reale', file: ['prova-finanze-reali.js'], ammessi: /status of 403/, cosa: 'spese: ricevuta, rifiuto del server, nuova, duplica, stato vuoto',
    attesi: ({ esito: e, scritture }) => ({ 'ricevuta segnata': e.pillola.prima === 'false' && e.pillola.dopo === 'true', 'rifiutata: torna com’era': e.rifiuto.pillola === 'true' && e.rifiuto.sulServer === true, 'nuova spesa in elenco': e.nuova.righe === e.inizio.righe + 1, 'duplica non salva da sola': e.duplica.scritture === 0 && e.duplica.ricevuta === false, 'stato vuoto con il suo pulsante': e.vuoto.pulsante === true, 'tre scritture': scritture.length === 3 }) },
  { nome: 'ordini', modo: 'reale', file: ['prova-ordini-reali.js'], cosa: 'numero e mai id in elenco, CSV, scheda, rimborso, cliente, ricerca',
    attesi: ({ esito: e, scritture, errori }) => ({ 'numeri in elenco': uguale(e.elenco.numeri, ['#1001', '#1002', '#1003']) && uguale(e.cercaNumero, ['#1002']), 'mai l’id': e.elenco.idVisibile === false && e.cercaId === 0 && e.cliente.id === false && e.home.id === false && !/order_t11/.test(JSON.stringify(e.csv)), 'quattro righe nel CSV': /"1004"/.test(e.csv.righe[1]), 'finestra di rimborso e conferma': /#1002/.test(e.finestraRimborso) && /^Rimborsare .*#1003/.test(e.confermaRimborso), 'reso col numero dell’ordine': /^#1003 R-7/.test(e.resi[0]), 'niente di finto dopo': e.ordiniDopo === 0 && e.clientiDopo === 0, pulita: vuoto(scritture) && vuoto(errori) }) },
  { nome: 'importa-esporta-reale', modo: 'reale', file: ['prova-importa-esporta-reale.js'], cosa: '«Importa ed esporta» con il catalogo vero in sola lettura: elenchi dal server, CSV esportato e reimportato fino all’anteprima, senza differenze',
    attesi: ({ esito: e, fermate }) => ({
      'elenchi letti dal server': /Importazioni CSV/.test(e.lotti) && /Profili dei fornitori/.test(e.profili) && /Foto senza prodotto/.test(e.orfane) && !/fermata dalla prova/.test(e.lotti + e.profili + e.orfane),
      'una riga per prodotto vero': e.esportazione.prodotti > 0 && e.esportazione.righe === e.esportazione.prodotti && e.esportazione.intestazione === 'SKU;Nome;Descrizione;Categoria' && /^catalogo-ishtar-lab-\d{4}-\d{2}-\d{2}\.csv$/.test(e.esportazione.nome),
      'reimportato: nessun prodotto, campo o valore diverso': e.differenze === `${e.esportazione.prodotti} righe valide · 0 nuovi · ${e.esportazione.prodotti} SKU già presenti · 0 nuovi campi · 0 con modifiche` && e.importabile,
      'nessuna scrittura arrivata al server': fermate.length === 0,
    }) },
  { nome: 'blocco', modo: 'reale', file: ['prova-blocco.js'], cosa: 'modifiche in blocco: filtro «Prezzi da confermare», spunte, stato, prezzo −10%, campo personalizzato, conferma dei prezzi, conflitto su una riga, storico e annullamento, «Interrompi», «Dati demo», inglese, da 1100 a 390',
    attesi: e => ({ ...almeno(33)(e), 'cinque lotti, nessuna richiesta inattesa': e.lotti === 5 && vuoto(e.inattese) }) },
  { nome: 'blocco-reale', modo: 'reale', file: ['prova-blocco-reale.js'], cosa: 'modifiche in blocco con il catalogo vero in sola lettura: filtro, selezione, anteprime di conferma, stato e prezzo, storico dal server',
    attesi: ({ esito: e, fermate }) => ({
      'filtro con i prodotti veri da confermare': e.daConfermare === 0 ? e.filtro === 0 : e.filtro === 1 && e.tessere === e.daConfermare && new RegExp(`^${e.daConfermare} selezionat`).test(e.barra ?? ''),
      'conferma: una riga per prodotto vero, non applicata': e.daConfermare === 0 || (e.conferma.titolo === 'Conferma dei prezzi dimostrativi' && e.conferma.righe === e.daConfermare && e.conferma.tutti),
      'anteprime di stato e prezzo complete': e.daConfermare === 0 || (e.stato.righe === e.daConfermare && e.stato.saltatiConMotivo === e.stato.attesi && e.prezzo.righe === e.daConfermare && e.prezzo.centesimi),
      'storico letto dal server': /Modifiche in blocco/.test(e.storico) && !/fermata dalla prova/.test(e.storico),
      'nessuna scrittura arrivata al server': fermate.length === 0,
    }) },
  { nome: 'prodotti-reale', modo: 'reale', file: ['prova-prodotti-reali.js'], cosa: 'catalogo vero in IT e EN, poi vendite e recensioni finte',
    attesi: e => ({ 'nove viste senza scorrere di lato': Object.values(e.altre).length === 9 && Object.values(e.altre).every(x => x[0] === 0), 'tre venduti e copertura': / 3 \d+ giorni /.test(e.rigaFinta), 'cinque pezzi e una sola recensione': /Pezzi venduti 5 /.test(e.schedaFinta) && /1 recensione /.test(e.schedaFinta), 'nessuna scrittura': vuoto(e.scritture) }) },
  { nome: 'recensioni', modo: 'reale', file: ['prova-recensioni-reali.js'], cosa: 'stato vuoto, spunta dal server, pubblica',
    attesi: ({ esito: e, scritture, errori }) => ({ 'vuoto spiegato': e.vuoto.schede === 0 && /Nessuna recensione/.test(e.vuoto.vuoto), 'verificato lo dice il server': uguale(e.schede.map(x => x.verificato), [true, false, true]), pubblicata: e.dopoPubblica === 'published' && scritture.length === 1, pulita: vuoto(errori) }) },
];

export const FUORI = {
  'modello-fase1.js': 'modello da cui nasce prova-fase1.js',
  'prova-fase1.js': 'prototipo della fase 1, servito al posto dei bundle: ora le modifiche sono nei bundle',
  'prova-pagina-finanze.js': 'prototipo della pagina Finanze, superato dalla pagina vera',
  'prova-lingua-runtime.js': 'prototipo dello strato delle lingue, superato da lingua/strato.js',
  'prova-lingua-decisioni.js': 'prototipo dello strato delle lingue, superato da lingua/strato.js',
  'prova-menu-money.js': 'misure del menu prima del ticket 18: ora le fa menu-finestre',
  'giro-layout.js': 'primo giro di misure, superato da giro-t08.js',
  'giro-riferimento.js': 'legge il sito del riferimento, non il pannello',
  'prova-impostazioni.js': 'spegne e riaccende davvero un avviso nel database: si lancia a mano, mai due insieme',
  'prova-dashboard-t16-reali.js': 'confronta il negozio vero prima e dopo: si lancia a mano',
  'prova-quadratura.js': 'vuole i dati di backend/infra/prova-resi.mjs quadratura (variabile DATI)',
};
