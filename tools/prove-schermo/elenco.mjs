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
  // Lasciando Collezioni senza nemmeno una collezione, la transizione d'uscita del kit non trovava niente da animare e lo scriveva in
  // console: dal ticket 07 il kit anima solo se c'è qualcosa (tools/bundle-p07.mjs), quindi nessun avviso è più ammesso.
  { nome: 'lingua-reale', pesante: true, modo: 'reale', file: ['giro-lingua.js'], minuti: 6, cosa: 'lo stesso con i testi del server', attesi: lingua },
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
    attesi: e => ({ 'un suono per clic, non a raffica': e.dopoScheda.suonati === 1 && e.dopoCampo.suonati === 1 && e.primaCoppia.suonati === 2 && e.dopoRaffica.suonati - e.primaCoppia.suonati <= 1, 'spenti: silenzio': e.spento.salvato === 'spenti' && e.conSpenti.suonati === 0 && e.conSpenti.attivi === false, 'riaccesi: uno di conferma': e.riacceso.aria === 'true' && e.riacceso.suoni === 1 }) },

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
  // Ticket 07 (UX-03, ANA-05): rete assente, successo parziale, server che torna o spento all'apertura, cambio di pagina e
  // chiusura con un salvataggio in attesa, ora dei dati nei riquadri. Coi dati veri in sola lettura, clienti finti.
  { nome: 'rete-assente', modo: 'reale', file: ['prova-rete-assente.js'], minuti: 8, cosa: 'salvataggi senza rete, successo parziale, server che torna o spento all’apertura, cambio di pagina e chiusura con un salvataggio in attesa, ora dei dati nei riquadri',
    attesi: ({ esito: e, fermate }) => {
      const senzaRete = /^Non salvato \((clienti|impostazioni)\): il server non risponde\. Il pannello mostra di nuovo gli ultimi valori letti dal database/;
      const s = e.serverSpento ?? {};
      return {
        'senza rete niente sembra salvato e tutto torna com’era': [e.reteCliente, e.reteCreaElimina, e.reteImpostazioni].every(x => senzaRete.test(x?.avviso ?? ''))
          && e.reteCliente.tornato && e.reteCliente.motore.chip === 'parziale' && e.reteCreaElimina.provvisorioTolto && e.reteCreaElimina.eliminatoRimessoAlSuoPosto
          && e.reteImpostazioni.tornato && e.reteScrittureArrivate === 0,
        'il server torna: pannello uguale al database': e.serverTorna.tornato && e.serverTorna.pari && e.serverTorna.nota && e.serverTorna.elenco && e.serverTorna.motore.chip === 'reale',
        'successo parziale detto e mostrato (la modifica non arrivata resta in attesa)': /^Salvata 1 modifica su 2 \(clienti\); le altre no: il server non risponde\. Il pannello mostra i valori del database\. La modifica resta fra quelle in attesa, in «Origine dei dati»\.$/.test(e.parzialeRiletto?.avviso ?? '')
          && e.parzialeRiletto.valoriDelDatabase && /mostra di nuovo gli ultimi valori letti/.test(e.parzialeSenzaRilettura?.avviso ?? '') && e.parzialeSenzaRilettura.arrivataResta
          && e.parzialeSenzaRilettura.fallitaTorna && e.parzialeSenzaRilettura.copiaDelServer && e.parzialeSenzaRilettura.scrittureInviate === 2 && e.parzialeTorna.tornato && e.parzialeTorna.pari,
        'cambio di pagina e chiusura con un salvataggio in attesa': e.navigazione.scritturaPartita && e.navigazione.tornato && e.dopoRicarica.nota
          && /^Non salvato \(clienti\): fermata dalla prova\. Il pannello mostra i valori del database\. La modifica resta fra quelle in attesa, in «Origine dei dati»\.$/.test(e.navigazione.avviso) && e.chiusuraInAttesa === 'beforeunload' && e.chiusuraSenzaAttesa === null,
        'ora dei dati: ferma e segnalata se la lettura fallisce': e.riquadri.tornato && e.riquadri.oraFerma && e.riquadri.avvisoNelloStato && /^Aggiornato alle/.test(e.riquadri.dopo.eroe ?? '')
          && e['analytics/sales'].length >= 4 && e['analytics/sales'].every(x => /^Aggiornato alle/.test(x)) && e['analytics/traffic'].includes('Visite non misurate'),
        'server spento all’apertura': s.letture && /^Non letto dal database/.test(s.riquadri?.eroe ?? '') && /^Non letti dal database/.test(s.avvisoApertura ?? '')
          && /^Non salvato \(impostazioni\): il database non è ancora stato letto/.test(s.avvisoModifica ?? '') && s.scrittureTentate === 0 && s.tornato && s.dopo?.obiettivo && s.dopo?.pari,
        'scritture solo verso i clienti finti, mai al server': fermate.length > 0 && fermate.every(v => /^POST \/api\/m\/clienti\/cus_p07_\d$/.test(v)),
      };
    } },
  // S01a e S02 dei salvataggi (UX-03, OPS-02, UX-10): che cosa si perde chiudendo, col server a metà, con due finestre o un crash.
  // Con S02 ogni modifica non confermata resta sul computer e si vede in «Origine dei dati»; il catalogo parte da solo.
  // Clienti finti con stato; catalogo vero in lettura con sopra le scritture accettate dalla prova.
  { nome: 'salvataggi', modo: 'reale', file: ['prova-salvataggi.js'], minuti: 10, cosa: 'modifiche non confermate che restano in attesa sul computer: chiusura, server a metà, due finestre, crash, catalogo; copia del browser una al giorno e mai dalle prove',
    attesi: ({ esito: e, fermate, mossi }) => {
      const attesa = 'La modifica resta fra quelle in attesa, in «Origine dei dati».';
      const nonRisponde = 'Non salvato (clienti): il server non risponde. Il pannello mostra i valori del database.';
      const riga = (x, stato, voluto, database) => x?.riga?.stato === stato && /^clienti · /.test(x.riga.titolo) && uguale(x.riga.celle, [['nota', voluto, database]]);
      return {
        'a: chiusura nei 300 ms prima dell’invio, resta in attesa e «Invia» la salva': e.a?.esito === 'resta in attesa' && e.a.conferma === 'beforeunload' && e.a.chiusa === true && e.a.arrivateDopoLaChiusura === 0
          && e.a.dopoRiapertura === 'valore di prima' && e.a.righe === 1 && riga(e.a, 'non-inviata', 'Caso a (S01)', '(vuoto)') && /la finestra si è chiusa prima/.test(e.a.riga.testo) && uguale(e.a.riga.bottoni, ['Invia', 'Scarta'])
          && e.a.avvisoApertura === '1 modifica in attesa: la trovi in «Origine dei dati».' && e.a.inviata && e.a.arrivateConInvia === 1 && e.a.vuotata && e.a.detto === 'Modifica salvata nel database.' && e.a.mostra === 'Caso a (S01)',
        'b1: chiusura mentre salva, il server scrive: salvato, e riaprendo non resta niente in attesa': e.b1?.esito === 'salvato' && e.b1.partitaPrimaDellaChiusura && e.b1.chiusa === true && e.b1.conferma === 'beforeunload' && e.b1.dopoRiapertura === 'valore nuovo'
          && vuoto(e.b1.avvisiPrimaDellaChiusura) && e.b1.contata && e.b1.scrittureDopoLaRiapertura === 0,
        'b2: chiusura mentre salva, il server rifiuta: resta in attesa «senza risposta» finché non la si scarta': e.b2?.esito === 'resta in attesa' && e.b2.conferma === 'beforeunload' && e.b2.partitaPrimaDellaChiusura
          && e.b2.dopoRiapertura === 'valore di prima' && e.b2.righe === 1 && riga(e.b2, 'senza-risposta', 'Caso b2 (S01)', 'Caso b1 (S01)') && /forse è arrivata/.test(e.b2.riga.testo) && e.b2.vuotata && e.b2.scrittureDopoLaRiapertura === 0,
        'b2: «Scarta» da tastiera, Invio tenuto premuto non conferma da solo; con una rilettura in mezzo conferma e fuoco restano, alla fine il fuoco è nella finestra': e.b2?.tastiera?.tenuto?.testo === 'Scarta davvero' && e.b2.tastiera.riletta === true && e.b2.tastiera.conferma.testo === 'Scarta davvero' && e.b2.tastiera.fine.dentro === true,
        'c: 502 e 504 dal ponte, il pannello mostra il database e la modifica resta in attesa; «Invia» la salva': ['c502', 'c504'].every(k => e[k]?.esito === 'resta in attesa' && e[k].arrivate === 1 && e[k].avviso === `${nonRisponde} ${attesa}`
          && e[k].pannelloMostra === 'valore di prima' && e[k].contata === 1 && e[k].riga?.stato === 'senza-risposta' && e[k].riga.celle[0]?.[1] === `Caso c ${k.slice(1)} (S01)` && e[k].inviata && e[k].arrivateConInvia === 1 && e[k].vuotata),
        'c: risposta persa dopo la scrittura, non resta in attesa e l’avviso dice che il database ce l’ha già': e.cPersa?.esito === 'salvato' && e.cPersa.avviso === 'Il server non ha risposto, ma la modifica è già nel database (clienti).'
          && e.cPersa.pannelloMostra === 'valore nuovo' && e.cPersa.contata === 0 && e.cPersa.arrivate === 1,
        'e: catalogo col server fermo, la coda chiusa resta sul computer e riaprendo parte da sola': e.e?.esito === 'salvato' && e.e.tentata && e.e.inAttesaPrimaDellaChiusura === true && e.e.contata && e.e.righe === 1
          && e.e.riga?.stato === 'in-riprova' && uguale(e.e.riga.bottoni, []) && /la invia da solo/.test(e.e.riga.testo) && e.e.conferma === 'beforeunload' && uguale(e.e.scritturaRiaprendo, ['e-riapertura: 200']) && e.e.dopoRiapertura === 'valore nuovo' && e.e.vuotata,
        'f: stesso campo da due finestre, la seconda rilegge la prima prima di cambiarla, senza avvisi': e.f?.esitoA === 'cambiato da B, che lo vedeva' && e.f.bVedevaLaNotaDiA && e.f.scrittureDiBPrimaDellaSuaModifica === 0
          && uguale(e.f.scritture, ['fA: Finestra A (S01)', 'fB: Finestra B (S01)']) && e.f.nelDatabase === 'Finestra B (S01)' && e.f.finestraAMostra === 'Finestra B (S01)' && e.f.finestraBMostra === 'Finestra B (S01)'
          && uguale(e.f.attese, [0, 0]) && vuoto(e.f.avvisiA) && vuoto(e.f.avvisiB),
        'f1: in attesa mentre il database cambia altrove, «Invia» non sovrascrive e serve «Invia lo stesso»': e.f1?.esito === 'non sovrascritto senza un secondo clic' && e.f1.avviso === `${nonRisponde} ${attesa}` && e.f1.contata
          && riga({ riga: e.f1.conflitto }, 'in-conflitto', 'Finestra f1 (S02)', 'Altro dispositivo (S02)') && e.f1.conflitto.conflitto && uguale(e.f1.conflitto.bottoni, ['Invia lo stesso', 'Scarta'])
          && /^Nel database c’è un valore diverso/.test(e.f1.conflitto.testo) && /^Non inviata: nel database c’è un valore diverso/.test(e.f1.detto ?? '') && e.f1.inviata && e.f1.vuotata && e.f1.mostra === 'Finestra f1 (S02)' && uguale(e.f1.scritture, ['f1: Finestra f1 (S02) (502)', 'f1: Finestra f1 (S02) (accetta)']),
        'f2: campi diversi da due finestre, restano tutti e due': e.f2?.esito === 'restano tutti e due' && uguale(e.f2.scritture, ['f2A: note', 'f2B: cognome+nome']),
        'g1: chiusura senza conferma con una modifica in coda dietro un salvataggio: la prima è arrivata, la seconda resta in attesa e si invia': e.g1?.esito === 'resta in attesa' && e.g1.primoPartito && e.g1.primoNelDatabase
          && e.g1.inCoda && e.g1.inCodaArrivata === false && e.g1.conferma === '' && e.g1.righe === 1 && e.g1.riga?.stato === 'non-inviata' && e.g1.riga.celle[0]?.[1] === 'Caso g1 in coda (S01)' && e.g1.inviata && e.g1.vuotata,
        'g2: chiusura senza conferma con la coda del catalogo, riaprendo parte da sola': e.g2?.esito === 'salvato' && e.g2.tentata && e.g2.inAttesaPrimaDellaChiusura === true && e.g2.conferma === '' && uguale(e.g2.scritturaRiaprendo, ['g2-riapertura: 200'])
          && e.g2.dopoRiapertura === 'valore nuovo' && e.g2.vuotata,
        'g3: la coda del catalogo di un crash, ripresa da due finestre aperte insieme, parte una volta sola': e.g3?.esito === 'inviata una volta' && e.g3.finestre === 2 && uguale(e.g3.valori, ['valore nuovo', 'valore nuovo']) && uguale(e.g3.restano, [0, 0]),
        'alla fine l’archivio delle modifiche in attesa è vuoto': vuoto(e.fine?.archivio) && e.fine?.contate === 0,
        'h: copia del browser mai dalle prove, una al giorno e una col pulsante, nessun file nuovo su disco': e.h?.webdriver === true && e.h.copiaFattaAllApertura === false && e.h.copieDaQuestoProfilo === 0
          && e.h.normale?.webdriver === false && e.h.normale.allaPrimaApertura === 1 && e.h.normale.allaSeconda === 0 && e.h.normale.colPulsante === 1 && e.h.normale.chiaviNellaCopia === true && e.h.disco?.uguali === true,
        'ops02: in «Dati reali» niente ripristino della demo': e.ops02?.modalita === 'reale' && e.ops02.ripristino === 0 && /Dati del negozio/.test(e.ops02.titolo ?? ''),
        'nessuna scrittura arrivata al server': fermate.length === 0,
        'ogni valore letto a motore fermo': vuoto(mossi),
      };
    } },
  // S02 dei salvataggi (27/12/2026, UX-10): i casi trovati dalle revisioni indipendenti. Server finto con stato, un profilo per caso,
  // e il riavvio vero del browser. Gli stessi difetti in tempo virtuale: verifiche/attese-*.test.mjs.
  { nome: 'attese', modo: 'reale', file: ['prova-attese.js'], minuti: 8, cosa: 'modifiche in attesa dopo un riavvio del browser, col server spento o lento all’apertura, creazioni, eliminazioni, rifiuti, altre finestre, demo, copia, campagna, catalogo',
    attesi: ({ esito: e, ignote }) => {
      const salvata = 'Modifica salvata nel database.', nota = (r, voluto, database) => r?.titolo === 'clienti · Anna Prova' && uguale(r.celle, [['nota', voluto, database]]);
      const comandi = r => uguale(r?.bottoni, ['Invia', 'Scarta']), unaNelloSchermo = l => uguale(l, ['1 modifica in attesa: la trovi in «Origine dei dati».']);
      return {
        'apertura senza toccare niente: niente in attesa e niente inviato, e un prodotto che il catalogo non ha resta nella sua collezione': vuoto(e.apertura?.scritture) && vuoto(e.apertura.archivio) && e.apertura.chip === 0
          && uguale(e.apertura.nellaPagina, ['prod_s02_a', 'prod_s02_b']) && uguale(e.apertura.dopoIlNome, ['POST catalogo/collezioni/pcol_s02']) && e.apertura.collezione === 'Nome nuovo (S02)'
          && uguale(e.apertura.prodotti, ['prod_s02_a', 'prod_s02_assente']) && e.apertura.chipDopo === 0,
        'riavvio del browser: la modifica c’è ancora, non parte da sola, «Invia» la salva': e.riavvio?.contata && e.riavvio.ritrovata && unaNelloSchermo(e.riavvio.avviso) && nota(e.riavvio.riga, 'Prima del riavvio (S02)', '(vuoto)') && comandi(e.riavvio.riga)
          && e.riavvio.nonPartitaDaSola && e.riavvio.nelDatabase === 'Prima del riavvio (S02)' && e.riavvio.esito === salvata && e.riavvio.righeDopo === 0 && vuoto(e.riavvio.archivio),
        'modifica fatta mentre si legge: si conta subito, resta in attesa, mai inviata da sola': vuoto(e.primaLettura?.durante?.scritture) && e.primaLettura.durante.chip === 1 && e.primaLettura.contata && vuoto(e.primaLettura.partiteDaSole)
          && nota(e.primaLettura.riga, 'Mentre legge (S02)', '(vuoto)') && comandi(e.primaLettura.riga) && e.primaLettura.mostra === '' && unaNelloSchermo(e.primaLettura.avviso) && e.primaLettura.nelDatabase === 'Mentre legge (S02)' && e.primaLettura.esito === salvata,
        'server spento all’apertura: la riga c’è già, senza pulsanti; quando torna si invia da lì': e.spento?.contata && nota(e.spento.prima, 'A server spento (S02)', '—') && vuoto(e.spento.prima.bottoni) && /non è ancora stato letto/.test(e.spento.prima.testo)
          && e.spento.avviso?.length === 1 && e.spento.tornato && vuoto(e.spento.partiteDaSole) && nota(e.spento.poi, 'A server spento (S02)', '(vuoto)') && comandi(e.spento.poi) && e.spento.nelDatabase === 'A server spento (S02)' && e.spento.esito === salvata,
        'creazione rifiutata con la scheda aperta: una richiesta sola, il cliente arrivato dal sito resta, «Invia» la salva': e.creazione?.contata && uguale(e.creazione.richieste, ['POST clienti']) && uguale(e.creazione.nellaPagina, { clienti: ['Anna Prova', 'Bruno Esempio', 'Elio DalSito'], hash: '#/customers/people' })
          && e.creazione.riga?.titolo === 'clienti · Dora Nuova' && e.creazione.riga.cosa === 'Nuovo record' && uguale(e.creazione.riga.celle, [['nome', 'Dora Nuova'], ['email', 'dora@prova.test'], ['città', 'Udine']]) && /potrebbe esserci già, controlla in clienti/.test(e.creazione.riga.testo)
          && uguale(e.creazione.nuove, ['POST clienti']) && uguale(e.creazione.nelDatabase, ['Anna', 'Bruno', 'Elio', 'Dora']) && e.creazione.esito === `${salvata} Cliente aggiunto senza la città: nel database si salva con un indirizzo completo.` && e.creazione.righeDopo === 0 && /^Modifiche in attesa/.test(e.creazione.fuoco ?? ''),
        'vendite non riuscite con lo stesso numero: due righe col loro importo e senza numero, l’ordine del sito non si annulla, si inviano tutte e due': e.vendite?.contata && e.vendite.numeri[0] === e.vendite.numeri[1] && uguale(e.vendite.daSole, ['POST cassa/vendite']) && uguale(e.vendite.sito, { nellaPagina: true, annullato: false })
          && uguale(e.vendite.titoli, ['ordini · Cliente al banco', 'ordini · Cliente al banco']) && uguale(e.vendite.totali.map(x => x?.replace(/\s/g, ' ')), ['10,00 €', '20,00 €']) && e.vendite.numeroMostrato === false && e.vendite.avverte
          && uguale(e.vendite.esiti, [salvata, salvata]) && uguale(e.vendite.vendute, ['1', '2']) && e.vendite.nelDatabase === 3 && e.vendite.restano === 0,
        'rifiuto: il motivo del server nella riga e nell’esito, il fuoco resta su «Invia»': e.rifiuto?.contata && e.rifiuto.riga?.testo === 'Rifiutata dal server: Nota troppo lunga (prova). Apri la pagina' && uguale(e.rifiuto.ancora, { esito: 'Rifiutata dal server: Nota troppo lunga (prova).', testo: e.rifiuto.riga.testo, fuoco: 'Invia' })
          && uguale(e.rifiuto.poi, { esito: salvata, righe: 0, titolo: 'Modifiche in attesa (0)' }) && e.rifiuto.nota === 'Rifiutata (S02)',
        'eliminazione non riuscita: il cliente torna, la riga dice chi si toglie, «Invia» lo toglie': e.rifiuto?.elimina?.tolto && e.rifiuto.elimina.torna && e.rifiuto.elimina.riga?.cosa === 'Eliminazione' && uguale(e.rifiuto.elimina.riga.celle, [['nome', 'Bruno Esempio'], ['email', 'bruno@prova.test']])
          && e.rifiuto.elimina.esito === salvata && uguale(e.rifiuto.elimina.nelDatabase, ['Anna']) && e.rifiuto.elimina.restano === 0,
        'altra finestra aperta: riga senza pulsanti, chip a zero; chiusa quella, la riga passa qui': e.finestre?.contata && e.finestre.chipB === 0 && e.finestre.righeB === 0 && e.finestre.altrove?.length === 1 && nota(e.finestre.altrove[0], 'Dalla finestra A (S02)', '(vuoto)') && vuoto(e.finestre.altrove[0].bottoni)
          && /^In un’altra finestra aperta del pannello/.test(e.finestre.note?.[0] ?? '') && e.finestre.passata && comandi(e.finestre.poi) && e.finestre.altroveDopo === 0 && e.finestre.scartata === 'Modifica scartata.' && vuoto(e.finestre.archivio) && e.finestre.scritture === 1,
        'demo: dice quante aspettano nei dati reali, niente chip, niente registrato né inviato': e.demo?.contata && uguale(e.demo.demo, { chip: 0, note: ['1 modifica dei dati reali aspetta il database: la trovi passando a «Dati reali».'], righe: 0, archivio: ['customers aggiorna senza-risposta'], partite: 0 })
          && e.demo.tornata && uguale(e.demo.riga, [['nota', 'Nei dati reali (S02)', '(vuoto)']]),
        'copia del browser: contiene la modifica col suo valore': e.copia?.copie === 1 && uguale(e.copia.attese, [['customers', 'cus_s02_1', 'Nella copia (S02)']]) && uguale(e.copia.avviso, ['Copia salvata in backup/browser/prova-s02']),
        'campagna: il primo clic su «Invia» avverte, il secondo la manda': e.campagna?.contata && uguale(e.campagna.riga?.celle, [['stato', 'in invio', 'bozza']]) && /le email partono subito verso i destinatari/.test(e.campagna.riga.testo)
          && uguale(e.campagna.primo, { esito: 'Le email partono subito: premi di nuovo per confermare.', bottoni: ['Invia davvero', 'Scarta'], partite: 0 }) && uguale(e.campagna.secondo, { esito: salvata, partite: 1 }) && e.campagna.stato === 'in_invio',
        'catalogo, risposta persa: la variazione di scorte conta una volta': e.scorte?.tornata && e.scorte.vuotata && e.scorte.stessoMovimento === 1 && e.scorte.nelDatabase === 8 && e.scorte.nellaPagina === 8 && vuoto(e.scorte.archivio),
        'catalogo, prezzo rifiutato: resta col motivo, solo da scartare': e.prezzo?.contata && uguale(e.prezzo.riga?.celle.map(r => r.map(x => x.replace(/\s/g, ' '))), [['prezzo', '12,50 €', '10,00 €']]) && /^Rifiutata dal server: Prezzo fuori dal listino/.test(e.prezzo.riga.testo) && uguale(e.prezzo.riga.bottoni, ['Scarta'])
          && e.prezzo.nellaPagina === 10 && e.prezzo.avviso?.length === 1 && e.prezzo.scartata === 'Modifica scartata.' && vuoto(e.prezzo.archivio) && e.prezzo.nelDatabase === 10,
        'catalogo ancora fermo riaprendo: la coda si vede, poi parte da sola e dice quali prodotti': e.catalogoSpento?.contata && uguale(e.catalogoSpento.riga?.celle, [['scorte', '+2', '—']]) && vuoto(e.catalogoSpento.riga.bottoni) && e.catalogoSpento.nelDatabasePrima === 5 && e.catalogoSpento.partita && e.catalogoSpento.vuotata
          && e.catalogoSpento.nelDatabase === 7 && /«Tazza di prova»/.test(e.catalogoSpento.avviso?.[0] ?? '') && vuoto(e.catalogoSpento.archivio),
        'due avvisi del negozio spenti di fila a server fermo: due righe, ognuna col suo, e si salvano tutti e due': e.avvisi?.una && e.avvisi.due && uguale(e.avvisi.celle, [[['avvisi', 'scorte: no', 'scorte: sì']], [['avvisi', 'recensioni: no', 'recensioni: sì']]])
          && uguale(e.avvisi.esiti, [salvata, salvata]) && e.avvisi.restano === 0 && uguale(e.avvisi.spente, ['scorte', 'recensioni']) && uguale(e.avvisi.nellaPagina, [false, false, true]),
        'chiusa con Esc mentre invia: la finestra esce dalla pagina e l’esito si legge in un avviso': e.esc?.contata && e.esc.inviando && e.esc.finestre === 0 && e.esc.arrivata && e.esc.detto && e.esc.nota === 'Chiusa con Esc (S02)' && e.esc.chip === 0,
        'scontrino: dopo una vendita battuta mentre un’altra non riusciva, il numero stampato è quello del database': e.scontrino?.contata && uguale(e.scontrino.primaDellaTerza, [41, 42]) && uguale(e.scontrino.numeri, [41, 42, 43]) && e.scontrino.stampati[2] === 43 && uguale(e.scontrino.nellaPagina, [41, 42, 43]),
        'nessuna scrittura verso una rotta che la prova non conosce': vuoto(ignote),
      };
    } },
  // S01b dei salvataggi (27/12/2026, UX-03): coi «Dati reali» nessuna frase di successo prima della conferma del server dei
  // dati del negozio, in demo le frasi partono subito. Ogni richiesta non GET è fermata o trattenuta dalla prova; le letture
  // sono quelle vere. Inventario e classificazione nella issue 01 della mappa .scratch/salvataggi-desktop.
  { nome: 'frasi-successo', modo: 'reale', file: ['prova-frasi-successo.js'], minuti: 20, cosa: 'frasi di successo solo dopo la risposta del server coi dati reali, subito nella demo: Negozio e tutto l’inventario delle pagine che scrivono (34 frasi dei bundle, la board degli ordini)',
    attesi: ({ esito: e, fermate }) => {
      const inv = e.inventario || [], caso = id => inv.find(v => v.id === id), premuti = inv.filter(v => !v.reale?.soloDemo);
      return {
        'Negozio, dati reali, risposta trattenuta e poi rifiutata: nessuna «Dati del negozio salvati», resta «Non salvato»': e.rifiutata.arrivata && vuoto(e.rifiutata.durante) && e.rifiutata.successi === 0 && e.rifiutata.nonSalvato,
        'Negozio, dati reali, risposta trattenuta e poi confermata: la frase arriva dopo la risposta': e.confermata.arrivata && e.confermata.successiDurante === 0 && e.confermata.frase === 'Dati del negozio salvati' && e.confermata.dopoLaRisposta === true,
        'Negozio, demo: la frase subito, niente verso il server': e.demo.frase === 'Dati del negozio salvati' && e.demo.msDopoIlClic < 3000 && vuoto(e.demo.scritture),
        'inventario, demo: 31 frasi (30 dei bundle più la board degli ordini), ognuna subito dopo il gesto e senza scritture': inv.length === 31 && inv.every(v => v.demo?.frase && v.demo.ms < 3000 && v.demo.scritture === 0),
        'inventario, dati reali: nessuna frase di successo né con la risposta trattenuta né dopo il rifiuto': premuti.every(v => v.reale && !v.reale.errore && vuoto(v.reale.duranteSuccessi) && vuoto(v.reale.successi)),
        'inventario, dati reali: ogni frase aspetta l’elenco che il clic cambia (giro del motore o coda del catalogo)': premuti.length === 30 && premuti.every(v => v.reale?.toccato === true || (v.id === 'ordine-nuovo' && v.senzaClienti?.clienti === 0)),
        'dati reali, «Nuovo ordine» col database senza clienti: la finestra resta aperta, nessuna scrittura, nessuna frase (con dei clienti vale il giro qui sopra)': caso('ordine-nuovo')?.senzaClienti?.clienti > 0 || (caso('ordine-nuovo')?.senzaClienti?.clienti === 0 && caso('ordine-nuovo').senzaClienti.finestraAperta === true && vuoto(caso('ordine-nuovo').reale?.richieste)),
        'inventario, dati reali: la pagina chiede la conferma solo con la chiave del suo elenco, e la chiede sempre quando scrive (nessuna chiave sbagliata o sconosciuta nelle coppie)': premuti.every(v => Array.isArray(v.reale?.chiavi) && v.reale.chiavi.every(k => k === v.chiave) && (!(v.reale.scritture > 0) || v.reale.chiavi.length > 0)),
        'inventario, dati reali: con la scrittura trattenuta la conferma aspetta ancora il giro (non risponde «no» prima), dopo il rifiuto ogni conferma è chiusa (il motore non resta in attesa)': premuti.every(v => (!(v.reale?.scritture > 0) || v.reale.aperteDurante > 0) && v.reale?.aperteDopo === 0),
        'dati reali, «Cliente nuovo» rifiutato: una sola richiesta di creazione (prima della correzione di S01b, con la conferma che salvava subito, a volte due)': caso('cliente-nuovo')?.reale?.richieste?.filter(x => x === '/api/m/clienti').length === 1,
        'dati reali: l’interruttore «attivo» del team non c’è (il server non sospende gli accessi)': caso('attivo')?.reale?.soloDemo === true && caso('attivo').reale.comandi === 0,
        'pagina App originale nascosta dal ticket 21 in demo e coi dati reali: i suoi interruttori ci sono ma non si vedono': [e.appDemo, e.appReale].every(a => a?.segno && a.esplora.nelDom + a.collegate.nelDom > 0 && a.esplora.visibili === 0 && a.collegate.visibili === 0),
        'campi solo del browser (tariffa, ritiro in negozio, barra degli annunci): resta «Salvato solo in questo browser (…)»': ['tariffa', 'ritiro', 'annuncio'].every(id => caso(id)?.reale?.consentite?.length > 0),
        'coda del catalogo, risposta confermata: la frase del prezzo arriva dopo la risposta': e.catalogoConfermato.arrivata && vuoto(e.catalogoConfermato.successiDurante) && e.catalogoConfermato.dopoLaRisposta === true,
        'board degli ordini (modulo), risposta confermata: la frase arriva dopo la risposta': e.boardConfermata.arrivata && vuoto(e.boardConfermata.successiDurante) && e.boardConfermata.dopoLaRisposta === true,
        '«Nuovo prodotto» apre la scheda del catalogo (dati reali) o l’avviso «solo dati reali» (demo): il dialog con «… saved as a draft» non si apre': e.nuovoProdottoReale.scheda === true && e.nuovoProdottoDemo.scheda === false,
        'nessuna scrittura dalla demo; coi dati reali ogni scrittura fermata o trattenuta dalla prova': fermate.length > 0 && fermate.every(f => f.startsWith('reale: ')),
      };
    } },
  // Ticket 07 (OPS-10, OPS-05): stato del server coi dati veri e con risposte finte, soglie, campanella, interruttore per
  // account; registro con il rimedio e il riferimento. Le scritture sono tutte finte: al server non arriva niente.
  { nome: 'licenza-indicatori', modo: 'demo', file: ['prova-licenza-indicatori.js'], minuti: 3, cosa: 'finestra Licenza (versione, avvisi, guida) ed elenco «Come si contano i numeri» in Aiuto, anche in inglese',
    attesi: ({ esito: e }) => ({
      'Licenza: versione uguale a VERSIONE, avvisi e licenza completa 200 come testo': e.licenza.versione === `Ishtar Lab, versione ${e.versione}.` && e.licenza.crediti === true
        && ['avvisiStato', 'licenzaStato'].every(k => e.licenza[k][0] === 200 && e.licenza[k][1] === 'text/plain' && e.licenza[k][2] === true),
      'la guida chiude la finestra e porta ad Aiuto': e.dopoGuida.hash === '#/help' && e.dopoGuida.aperte === 0,
      'Aiuto: cinque numeri chiusi, sotto le domande, nella stessa colonna': e.chiusa.voci.join() === 'Ricavi,Ordini,Valore medio,Conversione,Margine' && e.chiusa.aperte.length === 0
        && e.chiusa.colonna === 'stack' && e.chiusa.primaSorella === 'domande',
      'Invio sul titolo apre la voce; ogni voce aperta da sola, con le sette righe e il fuso': e.tastiera.aperta === 'true' && e.voci.length === 5
        && e.voci.every((v, i) => v.length === 1 && v[0].titolo === e.chiusa.voci[i] && v[0].righe.join() === 'Dove,Formula,Fonte,Valuta,Fuso,Esclusioni,Aggiornamento' && /Europe\/Rome/.test(v[0].testo)),
      'in inglese gli stessi cinque, tradotti': e.inglese.titolo === 'How the figures are counted' && e.inglese.voci.join() === 'Revenue,Orders,Average order value,Conversion,Margin',
    }) },
  { nome: 'salute', modo: 'reale', file: ['prova-salute.js'], minuti: 4, cosa: 'stato del server vero e finto, soglie, campanella, interruttore per account, registro con rimedio e riferimento',
    attesi: ({ esito: e, fermate }) => {
      const rimedi = { 400: /^Il server non ha accettato i dati/, 404: /^L’oggetto non c’è più/, 412: /^Qualcuno l’ha cambiato/ };
      const giusti = r => r.visti.length > 0 && JSON.stringify(r.visti.map(v => v.rimedio)) === JSON.stringify(r.attesi) && r.visti.every(v => !v.rimedio || (rimedi[v.rimedio] ?? /\S/).test(v.testo));
      const riga = id => e.rossa.righe.find(r => r.id === id) ?? {};
      return {
        'dati veri: quattro servizi in ordine, ora del controllo e soglie': e.vero.righe.map(r => r.id).join() === 'database,archivio,code,spazio'
          && e.vero.righe.every(r => r.stato === 'ok' && /pill--good/.test(r.pill) && r.etichetta === 'In ordine') && /^Controllato alle \d{2}:\d{2}$/.test(e.vero.note[0] ?? '')
          && e.vero.campi.spazio === '5' && e.vero.campi.coda === '100' && e.vero.titolo === 'Stato del server',
        'dati veri: rimedio sulle voci non riuscite del registro, in Impostazioni e nella Dashboard': giusti(e.registroVero.impostazioni) && giusti(e.registroVero.cruscotto)
          && e.registroVero.impostazioni.visti.some(v => v.rimedio) && e.registroVero.conRiferimento > 0,
        'dati veri: Aiuto con una pillola per servizio': /^Server e database/.test(e.aiutoVero.pillola) && e.aiutoVero.servizi.length === 4
          && e.aiutoVero.servizi.every(s => /: In ordine$/.test(s.testo) && s.titolo) && e.aiutoVero.link === '#/settings/data',
        'finti: rossi e gialli con i motivi': ['database', 'archivio', 'code', 'spazio'].map(id => riga(id).stato).join() === 'errore,errore,attenzione,attenzione'
          && /pill--bad/.test(riga('database').pill) && /pill--warn/.test(riga('spazio').pill) && riga('database').testo === 'Non risponde.' && /contenitore dei file non c’è/.test(riga('archivio').testo)
          && riga('code').testo === '9 in attesa · oltre la soglia di 5 · 1 non riuscito in passato' && riga('spazio').testo === '3,2 GB liberi su 476,9 GB (disco C:) · sotto la soglia di 10 GB'
          && e.rossa.campi.spazio === '10' && e.rossa.campi.coda === '5',
        'soglia sbagliata: errore sul campo, niente invio': e.sbagliato.errore === 'Scrivi uno spazio fra 0,5 e 100.000 GB.' && e.sbagliato.invalido === 'true'
          && e.sbagliato.descritto === 'il-salute-errore' && /is-bad/.test(e.sbagliato.classe ?? '') && e.sbagliato.inviati === 0,
        'soglie salvate con la virgola, poi rilette': e.salvate.inviato?.spazio_gb === 2.5 && e.salvate.inviato?.coda === 7 && /^Soglie salvate/.test(e.salvate.avviso ?? '')
          && e.salvate.riletto && e.salvate.erroreTolto && e.salvate.campi.spazio === '2,5' && e.salvate.campi.coda === '7',
        'salvataggio non riuscito detto con il motivo, tradotto': /^Soglie non salvate: il server dei dati non risponde/.test(e.nonSalvate ?? '') && /^Soglie non salvate: Usa un numero intero di lavori/.test(e.rifiutate ?? ''),
        'Aiuto con i servizi in rosso': e.aiutoRossa.servizi.map(s => s.testo).join(' | ') === 'Database: Non funziona | Archivio dei file: Non funziona | Lavori in sottofondo: Da guardare | Spazio su disco: Da guardare'
          && /pill--bad/.test(e.aiutoRossa.servizi[0]?.pill ?? ''),
        'permesso negato o nessuna risposta: detto nel riquadro': /Stato non letto: il tuo ruolo non può vedere le impostazioni del server/.test(e.vietato.riquadro ?? '') && e.vietato.soglie === 0
          && /il tuo ruolo non può vedere/.test(e.vietatoAiuto ?? '') && /Stato non letto: il server dei dati non risponde/.test(e.senzaRisposta ?? ''),
        'campanella: titolo e dettaglio tradotti, apre Impostazioni › Dati': e.campanella.titolo === 1 && e.campanella.dettaglio === 1 && /^#\/settings\/data/.test(e.campanella.va ?? '')
          && (e.campanella.segnati ?? []).includes('salute:spazio:C::sotto:5'),
        'registro: riferimento accanto all’azione e rimedio': [e.registroFinto.cruscotto, e.registroFinto.impostazioni].every(r => /· #1023$/.test(r[0]?.cosa ?? '')
          && /^Qualcuno l’ha cambiato/.test(r[0]?.rimedio ?? '') && /· …AB12$/.test(r[1]?.cosa ?? '') && r[1]?.rimedio === null),
        'interruttore per account: spento e riacceso, cambia solo «salute»': e.interruttore.fonte?.attiva === true && e.interruttore.riga === 1 && e.interruttore.prima === 'true'
          && e.interruttore.spento === 'false' && e.interruttore.riacceso === 'true' && e.interruttore.inviati.length === 2 && e.interruttore.inviati[0].includes('salute')
          && !e.interruttore.inviati[1].includes('salute') && JSON.stringify(e.interruttore.inviati[0].filter(x => x !== 'salute')) === JSON.stringify(e.interruttore.inviati[1]),
        'demo: testo fisso, nessuna lettura': e.demo.righe === 0 && e.demo.letture === 0 && /Con «Dati reali» qui vedi lo stato/.test(e.demo.riquadro ?? ''),
        'nessuna scrittura arrivata al server': fermate.length === 0,
      };
    } },
  // Ticket 10a (CRM-02): il consenso alle email si dà e si toglie da finestre che chiedono da dove viene; un server dei clienti finto con
  // le regole di quello vero. 400 e 502 sono i rifiuti e il server spento della prova.
  { nome: 'consensi', modo: 'reale', file: ['prova-consensi.js'], minuti: 5, ammessi: /status of (400|502)/, cosa: 'consenso alle email: iscrivere, cambiare, togliere, riaccendere, esclusi, server spento, telefono, inglese, demo',
    attesi: e => ({ ...almeno(35)(e), 'nove scritture dei clienti, nessun’altra': e.scritture === 9 && vuoto(e.fermate) }) },
  // Ticket 07 (UX-06): giorni e ore nel fuso del negozio. Due browser lontani (Kiritimati, Los Angeles) con lo stesso orologio
  // dicono le stesse cose, con il negozio a New York e con il negozio a Roma; ordini a cavallo delle due mezzanotti. Fuso e
  // ordini esistono solo nelle risposte GET servite dalla prova; le richieste non GET sono fermate.
  { nome: 'fuso', modo: 'reale', file: ['prova-fuso.js'], minuti: 5, ammessi: finto503, cosa: 'giorni e ore nel fuso del negozio, non in quello del computer: due browser lontani, stesso risultato',
    attesi: ({ esito: e, fermate }) => {
      const ny = [e.kiritimati, e.losAngeles], roma = [e.roma, e.romaLosAngeles];
      const riga = (x, n) => x.righeOrdini.find(t => t.startsWith(`#${n} `)) ?? '';
      return {
        'fuso del negozio nei due browser, riaperti una volta sola': ny.every(x => x.fuso === 'America/New_York' && x.cache === 'America/New_York' && x.aperture === 2 && x.modalita === 'reale'),
        'New York: oggi solo l’ordine delle 00:30, gli altri di ieri': ny.every(x => /^20(,00)?\s€ oggi$/.test(x.oggi) && /Ieri, 23:30/.test(riga(x, 901)) && /30 min fa/.test(riga(x, 902))
          && /Ieri, 17:30/.test(riga(x, 903)) && /Ieri, 18:30/.test(riga(x, 904))),
        'Roma: oggi tre ordini, quello delle 23:30 di ieri detto «Ieri, 23:30»': roma.every(x => /^60(,00)?\s€ oggi$/.test(x.oggi) && x.fuso === 'Europe/Rome' && x.aperture === 1 && x.cache === null
          && /Ieri, 23:30/.test(riga(x, 903)) && [901, 902, 904].every(n => riga(x, n) && !/Ieri/.test(riga(x, n)))),
        'stesso risultato a Kiritimati e a Los Angeles, con tutti e due i fusi': e.uguali === true && e.ugualiRoma === true,
        'nessuna scrittura tentata sul server dei dati': fermate.every(f => /: POST \/api\/backup\/stato-browser$/.test(f)),
      };
    } },
  // Ticket 07 (UX-06): la pagina si riapre una volta sola quando il fuso cambia da Impostazioni nella demo; coi dati reali,
  // se il server rifiuta il salvataggio, non si riapre, non scrive niente nel browser, il campo torna al valore del database
  // e uscire non chiede conferma (la chiede solo mentre il salvataggio è in corso). Richieste non GET fermate dalla prova.
  { nome: 'fuso-riapertura', modo: 'reale', file: ['prova-fuso-riapertura.js'], minuti: 3, ammessi: finto503, cosa: 'fuso cambiato da Impostazioni: una riapertura nella demo, nessuna con il salvataggio rifiutato',
    attesi: ({ esito: e, fermate }) => ({
      'demo: una sola riapertura, fuso della demo scritto e usato': e.demoPrima.aperture === 1 && e.demoRiaperta === true && e.demo.aperture === 2 && e.demo.fuso === 'America/New_York'
        && e.demo.salvatoDemo === 'America/New_York' && e.demo.salvatoReale === null && e.demo.diverso === null && e.demo.campo === 'America/New_York',
      'dati reali, salvataggio rifiutato: nessuna riapertura, niente scritto nel browser': e.reale.aperture === e.realePrima.aperture && e.reale.fuso === e.dbPrima
        && e.reale.salvatoReale === e.realePrima.salvatoReale && e.reale.riaperto === null && e.reale.diverso === null,
      'avviso «Non salvato» e campo tornato al fuso del database': (e.reale.avvisi ?? []).some(t => /^Non salvato \(impostazioni\)/.test(t)) && e.reale.campo === e.dbPrima && e.durante.campo === e.nuovo,
      'conferma all’uscita solo mentre salva: dopo si esce senza finestre': e.arrivato === true && e.durante.conferma === true && e.reale.conferma === false && e.uscita === true && e.dialoghi.length === 0,
      'database non cambiato, una sola scrittura tentata e fermata': e.dbPrima === e.dbDopo && fermate.filter(f => f === 'reale: POST /api/m/impostazioni/negozio').length === 1
        && fermate.every(f => /^(demo|reale): POST \/api\/(backup\/stato-browser|m\/impostazioni\/negozio)$/.test(f)),
    }) },
  // Ticket 07 (UX-05): i flussi principali solo con la tastiera (salto al contenuto, menu, ricerca, scheda prodotto, nuovo
  // codice con gli errori legati ai campi, impostazioni, board, menu «Nuovo», Licenza, finestra sopra una scheda): il Tab
  // resta nelle finestre e il fuoco torna dov'era. Nomi, errori e stati dall'albero di accessibilità di Chromium, che non è
  // un lettore di schermo vero. Gli anelli del fuoco deboli sono un elenco per il titolare, non un errore.
  { nome: 'tastiera', modo: 'demo', file: ['prova-tastiera.js'], minuti: 15, cosa: 'flussi principali senza mouse: Tab nelle finestre, fuoco che torna, errori legati ai campi, board con le frecce',
    attesi: e => ({ 'ventisei controlli su ventisei': e.superati === 26 && e.su === 26, 'anelli del fuoco misurati nelle finestre e nelle pagine': (e.anelli?.misurati ?? 0) >= 300,
      'nessuna scrittura tentata': vuoto(e.fermate) }) },
  // Ticket 07 (UX-05): contrasto misurato sui punti dello schermo (AA: 4,5 e 3 per il testo grande) in 36 pagine e 11 finestre,
  // nei due temi, testi trasparenti compresi; albero di accessibilità di Chromium senza controlli senza nome. Le regole
  // originali sotto soglia mostrate al titolare stanno in accessibilita-noti.mjs: una nuova fa fallire la prova, una sparita
  // finisce in «risolti» e va tolta dall'elenco.
  { nome: 'contrasto', pesante: true, comando: ['contrasto.mjs'], minuti: 15, cosa: 'contrasto AA nei due temi su 47 viste, modifiche in attesa e consensi compresi; controlli tutti con un nome',
    attesi: e => ({ 'novantaquattro viste': e.viste === 94, 'almeno diecimila testi misurati': (e.misurati ?? 0) >= 10000, 'nessun controllo senza nome': vuoto(e.senzaNome),
      'pagine in italiano': e.lingua === 'it', 'nessuna regola nota sparita senza aggiornare l’elenco': vuoto(e.risolti) }) },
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
  'censimento-riquadri.js': 'non è una prova: elenca i riquadri e la loro riga di fonte e ora (ANA-05), si lancia a mano in demo e in reale',
};
