# Recupero del primo pannello

Aggiornato: 24 dicembre 2026 (Europe/Berlin), sera, a dati dimostrativi e campi del catalogo chiusi (piani, ticket 04). I ticket del rifacimento sono chiusi tutti tranne il 07 (provenienza delle vendite: aspetta il titolare) e il 22 (servizi esterni). I piani sono riallineati allo stato provato (`backlog.csv`, 123 voci: 17 fatte, 46 parziali, 60 da fare; 46 aperte si fanno solo su questo PC). Prossimi, in `.scratch/piani-locali/map.md`: 05 importazione ed esportazione, poi 06, 07, 10, 08 e 09. Su GitHub dal 23/12, col sì del titolare: T12 [#16](https://github.com/reda10nafil/ishtar-lab/pull/16), T05 [#17](https://github.com/reda10nafil/ishtar-lab/pull/17), T13 [#18](https://github.com/reda10nafil/ishtar-lab/pull/18), T16 [#19](https://github.com/reda10nafil/ishtar-lab/pull/19), T17 [#20](https://github.com/reda10nafil/ishtar-lab/pull/20), T18 [#21](https://github.com/reda10nafil/ishtar-lab/pull/21), T19 [#22](https://github.com/reda10nafil/ishtar-lab/pull/22), T20 [#23](https://github.com/reda10nafil/ishtar-lab/pull/23), T21 [#24](https://github.com/reda10nafil/ishtar-lab/pull/24), T23 [#25](https://github.com/reda10nafil/ishtar-lab/pull/25), T24 [#26](https://github.com/reda10nafil/ishtar-lab/pull/26), piani 01 [#27](https://github.com/reda10nafil/ishtar-lab/pull/27), piani 02 [#28](https://github.com/reda10nafil/ishtar-lab/pull/28), piani 03 [#29](https://github.com/reda10nafil/ishtar-lab/pull/29), piani 04 [#30](https://github.com/reda10nafil/ishtar-lab/pull/30), impilate sulla #15; le unisce il titolare, in ordine dalla #13 alla #30.

**24/12, sera — piani, ticket 04 (dati dimostrativi e campi del catalogo): chiuso.** Il server rifiuta di pubblicare un prodotto con il segno «dati dimostrativi» finché il prezzo non è confermato, da ogni strada tranne l'importazione CSV della console Medusa (passa al ticket 05). Nella scheda «Prezzo da confermare» e il pulsante di conferma: chi e quando, nascosto a negozio e aziende, decade se il prezzo cambia; il segno non si toglie. Prezzi e costi non confermati restano fuori da margini, valore del magazzino, «Valore al costo» dell'Inventario e costo del venduto in Finanze. Campi con unità, minimo, massimo e tipo composizione, controllati sul server e nel pannello; otto modelli di campi per categoria da aggiungere con un clic. **Errore vero corretto:** un dimostrativo senza costo restava da confermare per sempre. Il dimostrativo già pubblicato (ISH-DEMO-0031) non è stato toccato; gli 82 prezzi si confermano uno alla volta. Nessuna migrazione; backup `backup/20261224-133553` prima, verificato. Verifiche: 40/40 a schermo (39 nel giro completo di 30 minuti; `finanze-conto` da sola dopo averne aggiornato l'attesa: i prodotti veri sono tutti da confermare, quindi il costo del venduto dice «—»), pannello 459/459, ponte 11 OK, bundle ok, typecheck 0, backend 627/627, copia del database verde (`dimostrativi` 37 controlli, `magazzino`, `quadratura`). Backlog: CAT-02, CAT-03, CAT-07 e FIN-01 fatte, CAT-06 parziale. PR [#30](https://github.com/reda10nafil/ishtar-lab/pull/30).

**24/12, notte — piani, ticket 03 (magazzino nel pannello): chiuso.** In Prodotti › Inventario, accanto alle scorte: **Movimenti** (prima, dopo, motivo, data, autore; ricerca e salto dalla riga dell'articolo), **Riserve** (cosa è da parte e per chi, «Metti da parte» con scadenza facoltativa, liberazione delle scadute da sola o col pulsante) e **Conteggio** guidato (foglio senza la quantità del sistema, confronto, approvazione, verbale in CSV; cambia solo ciò che si è contato). **Errori veri corretti:** lo storico buttava i movimenti oltre gli ultimi 100 di una voce; la scorta iniziale di un prodotto nuovo non lasciava traccia; un messaggio tecnico al posto di «ce ne sono N disponibili». Una migrazione che aggiunge la tabella d'archivio; backup `20261223-230455` prima e `backup/20261224-003505` dopo, verificati. Verifiche: 39/39 a schermo, pannello 452/452, ponte 11 OK, bundle ok, typecheck 0, backend 601/601, copia del database verde. Backlog: INV-01, INV-02 e INV-05 fatte. PR [#29](https://github.com/reda10nafil/ishtar-lab/pull/29).

**23/12, notte — piani, ticket 02 (prove a schermo uniche): chiuso.** Un comando solo, `node tools/prove-schermo/tutte.mjs`, lancia 37 prove e dice cosa fallisce (29 minuti; `--veloci` per le quattro da fare dopo ogni modifica). Il confronto delle catture segnala da solo una pagina cambiata: Dashboard, catalogo, ordini, scheda e finestra, nei due temi, a 1440 e 390. C'è la prova col dito, emulata in Chromium. **Difetti veri corretti:** una finestra dei connettori chiusa con Esc restava disegnata sopra ogni pagina; sedici azioni del registro erano in inglese; la board dell'ingrosso non scorreva col dito; un pulsante delle spese era troppo basso. Verifiche: 37/37 a schermo, pannello 437/437, ponte 11 OK, bundle ok. Backend non toccato. Backlog: UX-01 e UX-07 fatte, UX-04 parziale (varianti, ticket 08). Trovato e segnato nel ticket 07: il server del pannello apre una connessione per ogni file, 134 a ricarica.

**23/12, sera — piani, ticket 01 (quadratura): chiuso.** Due prove nuove su una copia temporanea del database: `prova-resi.mjs quadratura` (172 controlli: quindici ordini di cassa, online e da carrello, con sconti, trasporto, due aliquote, annulli, resi) e `concorrenza` (17). I numeri del pannello sono uguali al centesimo alle tabelle. **Errori veri corretti:** gli ordini online si vedevano senza IVA (70,45 € al posto degli 84,09 € pagati); dopo un reso lo sconto della scheda cambiava; due ordini online insieme prendevano tutti e due l'ultimo pezzo; la cassa rifiutava certe vendite scontate per un centesimo e scriveva sempre l'IVA al 20%; il dettaglio del reso mostrava il prezzo di listino. Nessuna migrazione; backup `20261223-182318` prima, verificato. Verifiche: pannello 422/422, ponte 11 OK, bundle ok, typecheck 0, backend 579/579, a schermo 40/40 (IT/EN, cinque larghezze), console pulita nelle due modalità. Non provati: un pagamento online vero, le rotte pubbliche del negozio. **Domanda aperta per il titolare: lo stesso prezzo di 19,99 € si paga 19,99 € in cassa e 24,39 € online**, perché i prezzi online sono trattati senza IVA.

**23/12, sera — ticket 24 (difetti generali): ticket chiuso.** «Dati demo» ora è separata davvero: prima «Riordina», prezzi e quantità provati in demo finivano nel catalogo vero, e la chat leggeva il database; adesso resta tutto nel browser. **Errori veri corretti:** «29,90» veniva letto 29 in ogni campo in euro; una trattativa all'ingrosso valeva sempre pezzi × 17 €; la pagina restava bianca passando ai dati reali con una scheda aperta; in «Dati reali» la vetrina mostrava visitatori inventati. Fatto anche: distinta stampabile, «Resta dopo i rimborsi», bozze eliminabili, errori del server in italiano e in inglese, tolti orari, corrieri ed email che non esistono. Backend: una migrazione che aggiunge una colonna facoltativa alle conversazioni; backup prima, verificato. Eliminando una spesa ora si cancella anche il file della ricevuta. Verifiche: pannello 416/416, ponte 11 OK, bundle ok, typecheck 0, backend 570/570, resi e bozze dal vivo su una copia temporanea del database, prove a schermo 14/14, console pulita nelle due modalità. Non provati: la stampa della distinta su una stampante vera e le chat con un canale vero.

**23/12, sera — ticket 23 (resi, recensioni, ricevute): ticket chiuso.** All'arrivo di un reso si sceglie se il pezzo torna in vendita o si scarta; le vendite della cassa si possono rendere, e da lì non si annullano più. Le recensioni da approvare compaiono nella campanella e si possono eliminare per sempre, con conferma e registro. A una spesa si allega il PDF o la foto della ricevuta, in una cartella non pubblica. **Corretti tre errori veri che c'erano già:** gli sconti dei codici erano aumentati dell'IVA e la cassa rifiutava ogni vendita scontata (ora giusti alla cassa e nel carrello); rendendo un pezzo su due uguali si proponeva metà del rimborso giusto; «etichetta inviata per email» non era vero. Backend: una migrazione che aggiunge quattro colonne facoltative alle spese; backup prima e dopo, verificati. Verifiche: pannello 396/396, ponte 11 OK, bundle ok, typecheck 0, backend 569/569, resi provati dal vivo su una copia temporanea del database, prove a schermo nelle due modalità. Nel database vero non ci sono resi, spese né recensioni: in «Dati reali» lo schermo è provato con risposte finte. Elenco «cosa manca»: nessuna riga manca più; 273 fatte e provate, 42 in forma diversa, 27 bloccate da servizi o risposte esterne, 10 escluse, 1 da verificare.

**23/12, sera — ticket 21 (Impostazioni, Aiuto e App): ticket chiuso.** Negozio con ragione sociale (stampata in fattura), fuso orario, valuta e regola dell'IVA scritte; «Togli» nel team; avviso per le chat; attività recente in Dati. Aiuto con otto argomenti, 17 risposte e lo stato vero di server e database. App con quella consigliata, «Verifica» e «Scollega». Corretti: il sottomenu di App non cambiava la pagina e App si apriva già scorsa in fondo. Backend: due aggiunte senza migrazioni (avviso `chat`, `ragione_sociale`). Verifiche: pannello 382/382, ponte 10 OK, bundle ok, typecheck 0, backend 558/558, prova a schermo 37/37, console pulita su 36 pagine nelle due modalità. Team, app collegate e avviso di chat sono provati con risposte finte: il database ha una sola persona, nessuna app e nessuna chat. Elenco «cosa manca»: 268 righe fatte su 353, 5 mancano.

**23/12, sera — ticket 20 (Chat): ticket chiuso.** Elenco, conversazione, risposte rapide, invio con «Riprova», chiudi e riapri provati a schermo con chat finte. La scheda del cliente ora dice le stesse cose di Clienti e Ordini (segmento, stato di preparazione) e porta all'ordine e al profilo; prima un ordine consegnato risultava «In sospeso». Codice: `chat/scheda-cliente.mjs`, `chat.js`, `chat.css`; bundle e backend non toccati. Non provati l'invio vero, perché nessun canale è collegato, e una cliente vera, perché il database non ne ha. Verifiche: pannello 363/363, ponte 10 OK, bundle 11/11, console pulita su 36 pagine nelle due modalità. Elenco «cosa manca»: 258 righe fatte su 353, 12 mancano.

**23/12, sera — ticket 19 (Sconti e campagne): ticket chiuso.** Codici con tre riquadri, vendite e sconto regalato per codice, stato con date, ordine minimo, durata e nota; il minimo lo controllano davvero carrello e cassa. Campagne, sempre in Marketing, con codice collegato, budget, ritorno, durata, filtri con conteggi e «Termina ora». Gli invii restano simulati. Codice: `moduli/offerte.mjs`, `offerte.js`, `tools/bundle-t19.mjs`; backend con una migrazione che aggiunge tre colonne facoltative alle campagne. A parte, dal ticket 24: gli esempi della demo non hanno più date dopo il suo orologio (`moduli/demo-date.mjs`). Verifiche: pannello 357/357, ponte 10 OK, bundle 11/11, typecheck 0, backend 555/555, ordine minimo dal vivo 12/12. Elenco «cosa manca»: 250 righe fatte su 353, 12 mancano.

**23/12, sera — ticket 18 (menu, barra in alto e telefono): ticket chiuso.** Gruppo «Conversazioni» con Chat, Marketing e App; contatori spiegati su Ordini, Prodotti, Chat e Ingrosso; Fattura in «Nuovo» e nella ricerca rapida; sul telefono Chat al posto di Analisi, col numero da leggere; menu intero a 1280×800 e 1920×1080. Codice: `moduli/menu.mjs`, `tools/bundle-t18.mjs`, `moduli.css`; backend non toccato. A parte, dal ticket 24: tornando a «Dati demo» si rimettono sempre tutti i dati dimostrativi. Verifiche: pannello 343/343, ponte 10 OK, bundle 9/9, console pulita su 36 pagine nelle due modalità.

**23/12, pomeriggio — ticket 17 (Prodotti come nel riferimento): ticket chiuso.** Fatto in una sessione autonoma. Catalogo con ordinamento, venduti dei 30 giorni ed etichetta «Scorte basse · N»; Inventario con quattro riquadri, tabella per urgenza, filtri con conteggi, «Riordina» e «Ricevi»; punto di riordino diverso per ogni prodotto, salvato nel magazzino vero; scheda con copertura, totali di sempre e recensioni; collezioni con i pezzi in magazzino. Codice: `moduli/prodotti.mjs`, `prodotti.js`, `tools/bundle-t17.mjs`, `catalogo/` del backend (nessuna migrazione). Verifiche: pannello 337/337, ponte 10 OK, bundle 9/9, typecheck 0 errori, backend 547/547, console pulita su 36 pagine in demo e nei dati reali. Sul prodotto «Pelliccia Aurora 09 (demo)» ho provato una scrittura vera dal ponte: punto di riordino da 5 a 6, riletto in catalogo e magazzino, poi tolto; tutto è tornato com’era e lo storico delle scorte non ha righe nuove. Nel registro delle attività restano cinque voci: due «Prodotto o scorte modificati», due rifiutate apposta («Non riuscito») e una «Scorta di sicurezza dell’articolo modificata». Elenco «cosa manca»: 237 righe fatte su 353, 16 mancano.

**23/12, giorno — ticket 16 (Dashboard come nel riferimento): ticket chiuso.** Fatto in una sessione autonoma. Tre numeri in cima al grafico, «Adesso» con conversione dei 30 giorni e obiettivo del mese (matita), coda di preparazione con i soli conti veri e «Bacheca», «Più venduti» sui 30 giorni con il totale di sempre, tabella «Ultimi ordini», «Riordina» al posto di «Pour», attività e Spunto calcolati dai dati, nota in fondo. Impostazioni › Negozio: obiettivo del **mese**, facoltativo, salvato nel database (`obiettivo_mensile`, nessuna migrazione); il giorno si ricava. Nel database l'obiettivo è ancora vuoto: lo scrive il titolare. Codice: `moduli/obiettivo.mjs`, `presenze.js`, `cruscotto.js`, `vendite.mjs`, `tools/bundle-t16.mjs`. Pannello 324/324, ponte 10/10, bundle 9/9, backend 539/539, typecheck 0; catture in `outputs/riferimento-t16/confronto/`. Una prova ha scritto per sbaglio 24 pezzi in arrivo su Portamonete Dolly (il catalogo della demo è quello vero): annullati subito, quantità a 0, due righe nello storico del prodotto. Nel registro delle attività restano anche sei voci delle prove: due «Prodotto o scorte modificati» e quattro «Dati del negozio aggiornati» (due riuscite con gli stessi valori, due rifiutate apposta: «Non riuscito»).

**23/12, mattina — ticket 13, passaggi B e C (Dashboard e Collections): ticket chiuso.** Fatto in una sessione laterale, niente commit. Dashboard: cinque intervalli con «Periodo prima» a tratteggio, quota dei canali, obiettivo del mese; Collections: quota delle vendite e pezzi dei 30 giorni. Corretti in tutto il pannello: tacche ripetute sugli assi, curva sotto lo zero, barre sempre piene; il menu e la Dashboard dicono lo stesso «oggi»; rimborsi tolti da più redditizi e collezioni. In «Dati reali» nessuna visita, conversione o consiglio inventato, e l'obiettivo del giorno è solo quello del database: oggi manca, va scritto in Impostazioni › Negozio. Codice: `moduli/cruscotto.js`, `quota-collezioni.js`, `vendite.mjs`, `sistema.mjs`, `tools/bundle-t13.mjs`. Pannello 310/310, ponte 10/10, bundle 8/8; catture in `outputs/riferimento-t13/confronto/`.

**23/12, mattina — ticket 13, passaggio A (Analytics › Sales e Traffic sui dati veri).** Fatto in una sessione laterale, niente commit. In «Dati reali» Sales legge solo gli ordini del database (la tabella fissa della demo non entra più) e Traffic non inventa visite («—», avviso, stati vuoti); nella demo lo storico prima di ottobre è dichiarato nella pagina. Periodo 30/90 giorni/12 mesi (Sales) e 7/30/90 giorni (Traffic), quattro indicatori per scheda con confronto solo su periodi coperti dai dati, ricavi per canale con quota, mese per mese con l'anno prima, più redditizi, mappa degli acquisti dagli ordini. Nuovi `moduli/vendite.mjs`, `moduli/analisi.js`, `tools/bundle-t13.mjs` (bundle verifica 8/8). Pannello 291/291, ponte 10/10; catture IT/EN alle cinque larghezze affiancate al riferimento in `outputs/riferimento-t13/confronto/`. Sezione 6 dell'elenco senza righe mancanti (funnel, traffico vero e filtro per dispositivo restano bloccati, T22; provenienze, T07). Dettagli nel ticket 13.

**23/12, notte — ticket 05 (Orders › Drafts detta nella pagina): ticket chiuso.** Fatto in una sessione laterale, niente commit. Il riferimento non ha la scheda Drafts; nel pannello nessun pulsante crea una bozza (in demo sono di partenza, nei dati reali nasce solo da un ordine la cui conferma non riesce). Sottotitolo, stato vuoto e foglio «Converti D-n in ordine» con testi veri in demo e nei dati reali (IT/EN); scheda con data piena, «da» solo con l'autore, niente nota vuota; piede su due righe nelle card strette (il pulsante usciva a 1920, 1440 e 390). Codice: `tools/bundle-t05.mjs` (bundle orders e index, registrato in `tools/modifica-bundle.mjs`), `moduli/moduli.css`, `lingua/testi/pannello-pagine-a.mjs` e `pannello-index.mjs`, `verifiche/bundle-t05.test.mjs`. Prove: pannello 273/273, ponte 10 OK, bundle 7/7; dati reali con bozze finte (`tools/prove-schermo/prova-bozze-reali.js`, nessuna scrittura) e catture IT/EN affiancate in `outputs/riferimento-t05/confronto/`, mandate. In T24: «Elimina» nei dati reali e «Salva come bozza» da fare insieme (funzione che il riferimento non ha: da chiedere al titolare), riga senza prodotto col nome vuoto, date della demo. Elenco «cosa manca»: 171 fatte e provate su 353. GitHub: in attesa del sì del titolare; il ramo di T05 va impilato su quello di T12 (`feat/riferimento-esterno-t12`, foto `foto/t12`, locali e non ancora pubblicati), quindi la sua PR si apre solo dopo quella di T12. File fotografati in `t05-per-github/` nella cartella delle note della sessione `local_467731a6…`.

**23/12, notte — ticket 12, passaggio B (Invoices): ticket chiuso.** Fatto in una sessione laterale, niente commit. «Nuova fattura» nella testata; filtri a chip sopra la card; tabella che si adatta alla card (azione rapida da 760 px, elenco a schede sotto i 630) senza scorrere a nessuna larghezza, IT ed EN; dettaglio nella scheda laterale del kit con indirizzo `#/invoices/2026-0006`, stampa e azioni nel piede; conti di tutti i rivenditori. D14: incassi e rimborsi veri degli ordini annullati nel conto economico (elenco a parte, sola lettura, mai nella demo). Verifiche: pannello 270/270, ponte 10 OK, bundle 7/7 (non toccati); «Dati reali» provati con `page.route`, nessuna scrittura al database; console pulita; catture IT/EN affiancate e inviate. Elenco «cosa manca»: sezione 10 aggiornata, 170 fatte e provate su 353. Fuori: date future rifiutate dal backend (servono backup e riavvio dell'API), IVA (domanda 11). **Prossimo:** foto dei file e sì del titolare per la PR (sopra la #15), poi 05 Drafts e 13 grafici in sessioni nuove.

**22/12, notte — ticket 12, passaggio A (Finances).** Fatto in una sessione laterale, niente commit. «Registra spesa» nella testata su tutte e tre le schede; riga «Periodo» (mese, tre mesi, dodici mesi) sopra gli indicatori; Incassi trattenuti con la variazione sul periodo prima, Spese, Da incassare, Saldo con margine; grafico «Entrate e uscite» definitivo (incassi sopra lo zero, spese sotto, linea del saldo, suggerimento che resta nel grafico) accanto a «Dove sono andati» (colori fissi per categoria); Estratto con «Esporta CSV» (separatore della lingua); Accrediti con la riga sull'ingrosso; registro delle spese come nel riferimento (strumenti sopra la card, pillola della ricevuta, riga che apre la modifica con Elimina e Duplica, schede compatte sul telefono); fuoco che torna sulla stessa riga dopo ogni salvataggio. Costo del venduto: riga informativa solo con i dati reali, non tolto dal saldo (decisione D6, scritta nell'avanzamento). Verifiche: pannello 266/266, ponte 10 OK, bundle 7/7 (non toccati); catture IT/EN affiancate in `outputs/riferimento-t12/confronto/` inviate al titolare; «Dati reali» con spese e ordini finti via `page.route`, nessuna scrittura al database. Elenco «cosa manca»: sezione 9 aggiornata, 157 fatte e provate. **Prossimo:** passaggio B (Invoices, D9-D14 del ticket) in una sessione nuova, poi chiusura di T12 (graphify, foto per GitHub, sì del titolare), poi 05 e 13.

**22/12, sera — GitHub: T11 e T08 pubblicati.** Col sì del titolare, i due ticket sono nella PR #15 (https://github.com/reda10nafil/ishtar-lab/pull/15), ramo `feat/riferimento-esterno-t11-t08` impilato sulla #14: va unita dopo la #13 e la #14, dal titolare. Nel clone: 401/401 test, ponte 30 OK, `test_consegna` 4 OK; bundle 7/7 nella copia operativa (nel clone mancano gli originali di `backup/`). Unico conflitto in `PROJECT.md`, risolto tenendo il paragrafo del collaboratore. Il prossimo ticket fa la foto sopra `e19a6f7` (ramo locale `foto/t11-t08`).

**22/12, sera — ticket 08 (layout a tutte le larghezze).** Fatto in una sessione laterale. Giro di misura nuovo (`tools/prove-schermo/giro-t08.js`) su 14 sezioni e ogni scheda, sei larghezze, IT ed EN, più la barra in alto da 1920 a 761 col chip più lungo. Corretti: barra del telefono (nome della sezione, niente «+ Nuovo»), chip «Dati demo/reali» nella barra in alto e sul telefono nel foglio «Altro» (non copre più importi e pulsanti), briciola intera a ogni larghezza (ricerca a icona fra 1280 e 1799 come il riferimento, «+» quadrato col menu a icone, tema nel menu dell'account fra 761 e 999), menu ridotto compatto sugli schermi bassi e senza altezza vecchia dopo un ridimensionamento, tabella ordini senza colonne fuori a 1280/1100, schede del telefono con sfumatura, testi a capo invece dei puntini, coda di preparazione della Panoramica leggibile a 1280, connettori che non restano nascosti nella vista. Prove: 260/260, ponte OK, bundle 7/7, console vuota in demo e dati reali; catture IT/EN affiancate al riferimento inviate. Tabella fatture e azione in testata a Finances passano al ticket 12. Elenco «cosa manca»: 141 fatte e provate, 113 forma diversa, 54 da fare per intero, 27 bloccate, 10 da guardare, 7 decise no. **Prossimo:** ticket 12 (Finances e Invoices) in una sessione nuova, poi 05, 13. Niente commit.

**Proposte di satria64, autorizzate dal titolare nella issue #1:** le prime sei sono unite nel main dal 13 novembre (PR #2–#7, con merge commit): avvio su Linux (`avvio-linux`), dati demo e import CSV (`correzioni-dati-csv`), affidabilità dei salvataggi (`affidabilita-salvataggi`), sicurezza e riservatezza (`sicurezza-riservatezza`), salvataggi atomici (`salvataggi-atomici-magazzino`, blocco 3 parte A) e conflitti con movimenti di scorte (`conflitti-movimenti`, blocco 3 parte B). Settima e ottava proposta unite anch'esse (PR #8 e #9): finestra varianti della console e Magazzino delle aziende con le stesse regole del pannello (`scorte-console-magazzino`); casella dei clienti, tappa 1 del CRM omnicanale, nel backend con Telegram (`crm-tappa1`). Nona proposta unita anch'essa (PR #10): pagina «Chats» nel primo pannello con la scheda del cliente, tappa 2 del CRM (`crm-tappa2`). Decima proposta unita anch'essa (PR #11): email del negozio nella casella dei clienti e nella pagina «Chats», tappa 3 del CRM (`crm-tappa3`). Undicesima proposta (ramo `crm-tappa4`): chat del sito del negozio nella casella dei clienti, con la casella su Supabase e il widget per il sito, tappa 4 del CRM. Dettagli nelle sezioni finali; lo stato seguente descrive le consegne del titolare, a cui queste proposte si aggiungono.

**22/12 — ticket 11, passaggi B e C (Packing board e Returns).** Fatto in una sessione laterale. Board: riga di significato per colonna, «e altri N» su Spediti e Consegnati, nomi delle colonne in alto a 820 e 390, righe articolo con miniatura, pillola del canale, avviso con «Annulla», ripiego se il modulo non si carica. Resi: riquadri (resi in 30 giorni con quota, rimborsato, motivo più frequente), tabella con stato e data del reso, filtro Tutti/Aperti, motivi fissi più «Altro», pannello dei motivi con barre, «Avvia un reso» in testata, scheda del reso in pannello laterale. Prove: 260/260, ponte, bundle; demo e dati reali con risposte finte; catture IT/EN inviate. Prossimo ticket nell'ordine deciso: 08 (layout). Niente commit.

**22/12, tarda mattina — ticket 11, passaggio A (Orders › Tutti gli ordini e scheda ordine).** Fatto in una sessione laterale: riga con conteggio e trattenuto in testa, filtro periodo 7/30/90/sempre, chip Aperti e Con reso, città del cliente, età relativa, paginazione 10/25/50 con numeri, barra di selezione con Annulla selezione; scheda con pillole e totale in testa, tappe, nome dell'articolo che apre il prodotto, sezione Pagamento, «Rimborsa» che passa dal reso (dati reali). Il numero dell'ordine sostituisce l'id del database ovunque. Pannello 243/243, ponte OK, bundle 7/7; provato in demo e in «Dati reali» con ordini finti nel browser (database non toccato); catture IT/EN mandate al titolare. Elenco «cosa manca»: 121 fatte e provate, 121 forma diversa, 65 da fare per intero, 27 bloccate, 12 da guardare, 7 decise no. **Prossimo:** passaggi B (Packing board) e C (Returns) del ticket 11 in una sessione nuova, poi 08, 12, 05, 13. Niente commit.

**22/12, tarda mattina — giudizio del titolare, T11 avviato.** Il titolare ha guardato le catture di lingue, clienti e recensioni senza chiedere correzioni. Non gli era chiaro a cosa serve Customers › Segments: spiegato in chat, nessuna modifica chiesta. T04 chiuso: per la lingua alla prima apertura va bene l'italiano per tutti. Il ticket 11 (Orders) è in corso in una sessione laterale. Grafo del codice aggiornato. **GitHub aggiornato (22/12, col sì del titolare):** ramo `feat/riferimento-esterno-fasi-0-4`, pull request #14 verso main (https://github.com/reda10nafil/ishtar-lab/pull/14), da unire dopo la #13. Contiene il lavoro fino a stamattina (fasi 0-4, board, Reviews, finanza, fatture, elenco), unito a tre vie sopra il ramo della #13 senza toccare il lavoro del collaboratore; fuori il ticket 11 in corso, `.scratch/`, `_memoria/`, `outputs/` e `backup/`. Test nel clone: pannello 375/375, ponte 30 + 4 OK; backend e typecheck non eseguiti lì (mancano le dipendenze). I test della chat del collaboratore ora girano in inglese (`verifiche/lingua-inglese.mjs`, solo nel ramo).

**22/12, mattina — elenco completo, API riavviata.** Il titolare ha detto sì al riavvio dell'API e tiene «Scrivi al gruppo» come bozza di posta. Riavvio fatto dopo backup verificato (`backup/20261222-052759`): la regola dell'acquisto verificato è in uso nel codice, ma a schermo non si vede perché il database non ha recensioni né ordini di clienti (nessun dato di prova creato: un ordine non si cancella). Elenco `Riferimento esterno - cosa manca.md` completato: sei pagine del riferimento analizzate (note 11-16), righe «da verificare» guardate a schermo, 353 righe tutte con un ticket, come i difetti annotati (nuovi T16-T24); conteggi con `python tools/elenco_cosa_manca.py`: **66 voci da fare per intero**, 130 da portare alla forma del riferimento, 28 bloccate da servizi esterni, 13 da guardare, 7 decise no, 109 fatte e provate. **Prossimo:** ticket 11 (Orders) in una sessione laterale, poi 08, 12, 05, 13. Niente commit.

**22/12, notte — punto della situazione.** Grafo del codice aggiornato (`graphify update .`: 11.503 nodi, 31.178 collegamenti). Fatti il 21/12: fasi 0, 1, 2 (lingue IT/EN, pulsante in alto), 4 (Customers, ticket 09) e Recensioni (ticket 10). **Prossimo, in una sessione nuova:** (1) due risposte del titolare: riavviare l'API perché la regola dell'acquisto verificato valga nel database; «Scrivi al gruppo» resta bozza di posta o passa da Marketing; (2) completare l'elenco «cosa manca»: sei pagine del riferimento da analizzare, righe «da verificare» da guardare a schermo, un ticket per le 98 righe che non ne hanno; (3) poi i ticket aperti uno alla volta: 11 Orders, 08 layout, 12 Finances e Invoices, 05 Drafts, 13 grafici. In attesa del titolare anche il giudizio sulle catture (lingue, clienti, recensioni). Niente commit.

**Riferimento esterno — Recensioni fatte (21 dicembre, sera, ticket 10): Customers › Reviews come nel riferimento.** Schede di vetro separate in griglia con le colonne del riferimento (4/3/2/2/1/1), chip in riga propria, bordo d'attenzione sulle in attesa, data relativa con l'ora, prodotto con miniatura e prezzo, azioni in fondo con icone, risposta del negozio in riquadro tinto, editor nella scheda, media con due decimali; IT ed EN. Decisione 8 applicata nel backend e nella demo: «acquisto verificato» solo per ordini pagati e non rimborsati per intero, ricalcolato a ogni lettura. Pannello 234/234, ponte 10/10, backend 536/536, bundle intatti; catture affiancate mandate al titolare. Sezione 8 dell'elenco «cosa manca»: 11 voci su 19 fatte e provate. **Da fare:** riavviare l'API perché la regola valga nel database: finora è provata solo con i test, il ricalcolo nella lettura dell'elenco non ha ancora girato.

**Riferimento esterno — Fase 4 fatta (21 dicembre, pomeriggio, ticket 09): Customers come nel riferimento.** Gruppi esclusivi delle Decisioni (Wholesale → VIP → New → At risk → Regular, VIP da 500 €, A rischio da 45 giorni) in People (chip che sommano Tutti, colonna Segmento, stato vuoto con Aggiungi cliente), nella scheda del cliente (telefono, pillola del segmento, ultimi sei ordini anche oltre 30 giorni, piede Chiudi · Email · Nuovo ordine) e in Segments (cinque schede con regola, spesa e quota, elenco del gruppo, soglie modificabili, «Scrivi al gruppo» come bozza nel programma di posta, nessun invio). Nei dati reali telefono e nota privata arrivano dal database e la nota si salva. Bundle `customers` con `tools/bundle-fase4.mjs`. Verificato: pannello 231/231, ponte 10/10, `modifica-bundle verifica` 7/7; a schermo IT/EN a 6 larghezze in demo e in «Dati reali» con clienti finti intercettati (database non toccato); 9 catture mandate al titolare. Sezione 7 dell'elenco di controllo: 25 righe fatte e provate, 2 in forma diversa. **Aperto:** ~~conferma del titolare su «Scrivi al gruppo»~~ (22/12: la tiene come bozza di posta); date future degli ordini dei rivenditori demo; errore della scheda di un cliente che sparisce passando a «Dati reali» (anche nel bundle originale); People a 390 resta tabella impilata. **Prossimo:** ticket 10 (Recensioni).

**21/12 sera.** Pulsante «IT / EN» nella barra in alto (il titolare non trovava la lingua). Nuovo elenco di controllo `piani di implementazione/02 Roadmap/Riferimento esterno - cosa manca.md`: una riga per funzione delle dieci aree analizzate, con stato e ticket, 98 righe senza ticket in fondo; si aggiorna a ogni ticket chiuso. Non ancora completo: sei pagine del riferimento da analizzare (Discounts, Chats, Email, Apps, Settings/Notifications, Help center) e 27 righe da verificare a schermo. Restano da fare, fra l'altro, i segmenti dei clienti a schermo (chip VIP / abituali / nuovi / a rischio / ingrosso e colonna segmento, fase 4) e la pagina Recensioni come il riferimento (ticket 10).

**Riferimento esterno — Fase 2 fatta (21 dicembre, pomeriggio): italiano e inglese.** Selettore «Lingua / Language» in Settings › Appearance; senza scelta salvata il pannello si apre in italiano, ogni schermata tutta in una lingua. Il pannello originale si traduce con lo strato sul runtime JSX del kit (`frontend/ishtar-lab/lingua/strato.js`), i moduli scritti a mano con `t()`; date, importi, percentuali seguono la lingua; dati di clienti e prodotti mai tradotti (guardia `lingua/guardia.mjs`). Bundle: `tools/bundle-fase2.mjs` (kit, home, products, help, index). Verificato: pannello 223/223, ponte OK, `modifica-bundle verifica` 6/6, giro e prova dei clic in demo e in «Dati reali» con solo dati rimasti (anche sul codice finale), nessun errore in console nei giri (nei dati reali restano 8 avvisi GSAP già noti); testi del server tradotti, compreso il registro delle attività; 8 coppie di screenshot IT/EN mandate al titolare (30 in `outputs/riferimento-fase2/confronto/`). **Aperto:** giudizio del titolare (ticket 04), testo inglese della licenza da rileggere, italiano predefinito per tutti invece della lingua del browser; ticket 05 (Drafts) non fatto; titolo di `index.html` con caratteri rovinati. Dettagli in `lingua/LEGGIMI.md` e nella riga «Fase 2: lingue» dell'avanzamento. **Prossimo:** risposta del titolare sugli screenshot, poi ticket 05.

**Riferimento esterno — setup e board (21 dicembre, notte).** Nuovi `CLAUDE.md` (puntatore sottile alle regole e al vault), grafo graphify aggiornato e mappa Wayfinder con il grafo delle attività in `.scratch/riferimento-esterno/map.md`. Packing board, board dei resi e dell'ingrosso ora stanno nella larghezza disponibile (4 colonne da 900 px di spazio, 2 per vista sul tablet, 82% sul telefono, barra sottile glass solo dove si scorre); provate a 6 misure e con i gesti, screenshot mandati al titolare. `avvia_pannello.py` con coda d'attesa 128: con quella predefinita il server rifiutava connessioni quando il browser chiedeva molti moduli insieme (server riavviato, PID 80612). Nessun dato vero sulla provenienza delle vendite: progetto del grafico in `piani di implementazione/02 Roadmap/Provenienza delle vendite - progetto del grafico.md`. Base dei test invariata: pannello 209/209, ponte OK. Prossimo passo: fase 2 (lingue IT/EN), ticket 02 della mappa.

**Riferimento esterno — Fase 1 fatta (21 dicembre, sera): navigazione.** Finances (Profit & loss, Payouts, Expenses) e Invoices sono pagine vere nel gruppo Money con Discounts; Settings e Help fissi in fondo al menu; Packing board è la scheda `#/orders/packing` con contatore; i vecchi `#/analytics/finance|invoices` portano alle pagine nuove; il menu scorre fino alla voce aperta; il foglio «More» si chiude tornando larghi. Tre bundle modificati con `tools/modifica-bundle.mjs` (verifica: `node tools/modifica-bundle.mjs verifica`; originali in `backup/codice/*.originale-20261221`). Contenuto delle pagine e lingue non ancora come nel riferimento: fasi 2-7. Prove e file in `Riferimento esterno - avanzamento.md` (riga «Fase 1»); fonti dei dati per sezione in `piani di implementazione/02 Roadmap/Da dove arrivano i dati.md`. Base dei test: pannello 209/209, ponte OK (backend e typecheck non toccati: 535/535, 0). Prossimo passo: fase 2 (lingue IT/EN), a partire dalle prove (a)(b)(c).

**Riferimento esterno — Fase 0 fatta (21 dicembre, pomeriggio):** accertamenti in `piani di implementazione/02 Roadmap/Riferimento esterno - accertamenti.md` (instradamento, lingua, layout a 5 larghezze, menu; screenshot in `outputs/riferimento-accertamenti/`). Decisioni prese con il consulente nella sezione «Decisioni» di `Riferimento esterno - avanzamento.md`: Finances e Invoices pagine vere registrate come Chats (gruppo Money nel menu), Packing board scheda `#/orders/packing`, lingue IT/EN con uno strato sul runtime JSX del kit più `t()` per i moduli aggiunti e selettore in Settings › Appearance, risposte alle 15 domande. Nessun file del pannello o del backend toccato. Prossimo passo: fase 1. Base dei test invariata.

**Riferimento esterno — stato vero (21 dicembre, mattina):** il titolare non ritrova nel pannello le funzioni del riferimento e segnala layout non curato su computer, tablet e telefono, problemi con la traduzione e le lingue, voci del menu fuori posto. Verificato che nei dati reali il database è quasi vuoto (le funzioni si vedono solo in «Dati demo»), che la pagina People non è stata fatta e che packing board, finanza e fatture non hanno la forma del riferimento. **Le righe «fatte e provate» della notte vanno lette come «logica fatta, forma da rifare».** Ordine dei lavori, regola di «fatto» e limiti in `piani di implementazione/02 Roadmap/Riferimento esterno - piano di rifacimento.md`; registro di prove, backup e file in `Riferimento esterno - avanzamento.md`. Fatture: backend e scheda Invoices fatti, dati di prova tolti, restano demo, rifiuti simulati, 390 px e stampa. Base dei test: backend 535/535, typecheck 0, pannello 197/197, ponte OK.

**Superato — Riferimento esterno (21 dicembre, notte):** fatte e provate packing board degli ordini, board dei resi, riquadro clienti per spesa e a rischio e scheda Reviews in Customers (nuovo modulo `recensioni` nel backend). Restano finanza, fatture e grafici; avanzamento e domande per il titolare in `piani di implementazione/02 Roadmap/Riferimento esterno - avanzamento.md`.

**Ultimo stato (21 dicembre):** nella scheda ordine del pannello ci sono «Annulla ordine» / «Annulla vendita» (con conferma) e «Crea reso», solo in modalità dati reali e negli stati validi. Lo storico delle scorte divide in due movimenti l'evasione mista (riga riservata e riga senza riserva dello stesso articolo). Ramo GitHub `feat/annullo-resi-storico-dati-reali` (unito con il lavoro del collaboratore) pubblicato il 21/12 con il sì del titolare: pull request #13 verso main, https://github.com/reda10nafil/ishtar-lab/pull/13, aperta e unibile; il repository non ha controlli automatici. Il lavoro della notte (board, clienti per spesa, recensioni) non è nel ramo.

**Connettori (21 novembre, notte):** app sviluppatore inserita una volta e conservata cifrata; pagina App e connettori con «Accedi con…», collegamento automatico (Shopify) o chiave guidata, e campi tecnici in «Avanzate». Import in sola lettura con anteprima da Shopify, WooCommerce e API personalizzata; Ishtar Lab prevale. Verificato con server finti, sul database con un negozio finto e dal vivo con un'API pubblica di test; non ancora con gli account del titolare. Dettagli nella sezione in fondo e in `piani di implementazione/02 Roadmap/Connettori - accesso semplice e import dai negozi.md`.

**Ultimo stato (21 novembre, sera):** backend v1 completato con le rotte commerciali della versione 2 (ordini, cassa, resi, bozze, evasioni, analisi, marketing, negozio online) e prerequisiti di vendita (regione Italia EUR, IVA 22%, ritiro in negozio). Il pannello originale ha la modalità «dati reali» (indicatore in basso a destra): 17 elenchi leggono e scrivono nel database tramite `frontend/ishtar-lab/moduli/` e il ponte `/api/m/…`. Backup con verifica di ripristino in `tools/backup_ishtar.py`. Connettori: solo Telegram, casella email e chat del sito hanno flussi; gli altri verificano le credenziali. Prossimi passi in `piani di implementazione/02 Roadmap/Dalla A alla Z - completare Ishtar Lab.md`.

**Stato precedente (21 novembre):** backend locale aggiornato al main GitHub `c7020bfc433c573d55f87d981e73f5c6bbcf53d8` (dopo l'unione della PR #12). Docker, API su `127.0.0.1:9273` e primo pannello su `127.0.0.1:4273` sono in esecuzione. CRM Chats e nuova pagina App e connettori sono visibili nella prima UI; la pagina legge 20 servizi dal backend e permette configurazione, test credenziali, OAuth, disconnessione, ricerca e filtri. Nessun account è stato collegato o credenziale inserita. Le operazioni di sincronizzazione/pubblicazione dipendono da implementazioni successive: vedi `piani di implementazione/02 Roadmap/Piano collegamento end-to-end.md`. Il pannello Chats è accessibile tramite ponte same-origin limitato. Database migrato e pulizia metadati eseguita dopo backup locale; dettagli e limiti in fondo a questo documento. La copia contiene overlay locali rispetto al repository upstream: non ripulire né sovrascrivere senza confrontare stato Git e stash di sicurezza.

## Obiettivo e ambito

Conservare il design del primo pannello mostrato dall’utente, originariamente aperto su `http://127.0.0.1:4173/lumelle#/home`, e adattarlo a Ishtar Lab con catalogo moda e dati dell’utente. Non sostituirlo con la seconda console Multi Outfit né con una nuova interfaccia. Catalogo e inventario sono integrati alle API; gli altri moduli conservano la UI e dati dimostrativi nel browser.

Cartella scelta: `C:/Users/reda_/Desktop/redx`. Origine: `C:/Users/reda_/Desktop/Progetti suddivisi/pannello di amministrazione del negozio`.

## File conservati e decisioni

- `frontend/`: i 32 file del pannello funzionante, copiati da `captures/lumelle/mirror` tramite il salvataggio, compresi JavaScript, CSS, icone e font. Sono i file effettivamente eseguibili, non una ricostruzione statica della foto.
- `Recupero-pannello-2026-11-06/originale/`: copia storica di 2.554 file (138,27 MiB) del progetto esistente, inclusi sorgenti, documentazione, catture, vecchi backup e Multi Outfit. Quest'ultimo rimane solo come conservazione aggiuntiva e non viene avviato.
- `Recupero-pannello-2026-11-06/MANIFEST-SALVATAGGIO.json`: elenco dei file e SHA-256, confrontati con l'origine prima e dopo la copia. Nessun file instabile o errore rilevato nella copia.
- Escluse solo dipendenze/cache rigenerabili: `node_modules`, `.cargo-target`, `.medusa` e altre directory di cache se presenti; elenco effettivo nel manifest. Nessuna dipendenza del progetto originale è necessaria per aprire il front-end recuperato.
- `verifiche/riferimento-utente.png`: immagine fornita dall'utente; `verifiche/integrita-frontend.json`: identità dei 32 file con il salvataggio.
- `avvia_pannello.py` e `Apri pannello recuperato.cmd`: server locale separato, Python standard già disponibile, porta 4273. Il server pubblica esclusivamente `frontend/`, non backup o configurazioni private.

Il salvataggio fotografa lo stato trovato oggi, non certifica com'erano i file prima delle modifiche dell'altro assistente. La cartella originale non è stata modificata e i suoi processi non sono stati fermati. Tutte le attribuzioni e i nomi sono conservati.

## Avvio

Fare doppio clic su **Apri pannello recuperato.cmd**. Lasciare aperta la finestra di avvio mentre si usa la copia. Indirizzo: `http://127.0.0.1:4273/lumelle/#/home`.

In alternativa, da questa cartella: `python avvia_pannello.py` e aprire l'indirizzo. Non utilizzare i vecchi launcher archiviati: puntano ai servizi del progetto originale.

## Stato delle verifiche

- Verificato: salvataggio senza errori, 2.554 file stabili durante la copia; identità dei 32 file nella copia del front-end.
- Verifica browser del pannello originale: apre Overview e mostra menu, grafico, coda ordini e prodotti.
- Verificato nel browser: avvio della copia, schermata Overview, Ordini, ricerca ordini (Yuki: 12 risultati), catalogo Prodotti e Impostazioni. Nessun ordine o prodotto modificato. Risultati in `verifiche/esito-controlli.json`.
- Verificato via HTTP: tutti i 32 file serviti dalle porte 4173 e 4273 coincidono con la copia conservata; i documenti del backup non sono esposti dal server (404). Dettagli in `verifiche/confronto-http.json`.
- Controllo statico preliminare del solo front-end in `verifiche/controllo-preliminare.json`: nessun eseguibile nativo, WebSocket, EventSource, sendBeacon, eval o service worker rilevato tramite ricerca dei relativi costrutti. Gli URL presenti e i riferimenti fetch/XHR sono elencati nel rapporto; non è una garanzia di assenza di codice dannoso.
- La restrizione incontrata inizialmente riguardava le connessioni locali dell’ambiente di esecuzione, non un blocco accertato nel pannello. Server separato avviato con i permessi necessari, PID 51012 alla verifica; il PID può cambiare negli avvii successivi.
- Backend estratto separatamente in `backend/` e controllato come descritto nella sezione successiva. Ora avviato su servizi indipendenti; non ancora integrato con il primo pannello. Nessuna pubblicazione eseguita.

## Limiti del salvataggio

- La copia del codice non comprende automaticamente i dati salvati nel browser dell'utente (`localStorage`, cookie o sessioni). La nuova porta ha uno spazio di salvataggio separato. I dati dimostrativi possono cambiare per animazioni, orario o preferenze del browser.
- Non è stato eseguito un dump dei database o dei volumi Docker. Non eliminare volumi o profili browser originali per ripulire il vecchio progetto.
- I file del pannello sono JavaScript/CSS compilati. Sono stati conservati anche i progetti di supporto presenti, senza promettere che i componenti React generati ricostruiscano il sorgente originale.
- I controlli funzionali svolti qui saranno indicati esplicitamente; non si certificano pagamenti, invio email, stampa o integrazioni reali.

## Prossimo passo

Recupero e controlli di avvio conclusi. Nella nuova sessione partire da questa cartella e concordare gli elementi da riportare allo stato desiderato dall'utente, mantenendo il salvataggio storico intatto. Non sostituire la prima interfaccia con la console Multi Outfit.

## Risorse valutate

Consultati AGENTS.md e RISORSE.md della raccolta e la memoria del progetto originale. REA valutato ma non necessario: i file effettivamente serviti sono presenti sul disco; non serve ricostruirli mediante reverse engineering. prompts.chat e nuovi plugin non necessari per questa copia. Riutilizzati Python e gli strumenti browser disponibili; nessuna installazione e nessun bootstrap globale, per rispettare la conservazione dell'origine.


## 6 novembre 2026 — Backend estratto e verificato

Richiesta successiva dell’utente: conservare anche il backend e controllare restrizioni o problemi; in seguito fornirà percorsi di dati, CSV e materiali del brand. Nessun dato reale importato.

- `backend/` contiene la copia completa di `multi-outfit/` del salvataggio, inclusi workspace e applicazioni di supporto richieste dal suo sistema di build. Non sostituisce la prima interfaccia in `frontend/`.
- Integrità verificata: 729 file inizialmente identici al manifest. Dopo la scansione l’indice Git della sola copia, aggiornato dallo strumento, è stato ripristinato dal salvataggio; verifica finale di tutti i 729 file senza differenze. Nessun sorgente applicativo corretto.
- Verifica mirata con Codex Security, scan `1f5b4912-cffd-4f3f-ac40-34734fdaf49f`, conclusa con copertura complessiva parziale. Tutti i 144 file TypeScript delle API personalizzate sono stati letti dal revisore baseline; controllati inoltre configurazione, permessi, connettori, seed e parti di autenticazione/esportazione della console. Non sono stati auditati integralmente tutti i modelli, migrazioni, viste secondarie, dipendenze o binari.
- Rapporto canonico: `C:/Users/reda_/.codex/state/plugins/codex-security/scans/backend/9b815bdc63aa6a7541fd9f92341a76e175927dde_20261106T185247Z_1mvukcit/report.md`. Nella stessa cartella: coverage.json, findings.json e threatmodel.md; evidenze in artifacts/verifiche/.
- Non individuati controlli di attivazione commerciale, kill switch o comandi da input HTTP nelle API custom esaminate. I controlli su ruoli, aziende, inviti, scorte e OAuth sono funzioni di accesso e validazione; nessuna protezione rimossa. Questo non certifica assenza di malware in tutto il computer o nelle dipendenze.

### Problemi e limiti accertati

1. **Isolamento non predisposto:** `.env`, Compose (`name: multi-outfit`), porte e nomi dei volumi puntano ancora ai servizi del progetto originale. Non eseguiti `avvia.ps1`, `ferma.ps1`, seed, migrazioni o prove che modificano servizi. Prima di avviare la copia, assegnare progetto, porte, volumi, database, bucket e chiavi indipendenti.
2. **Seed dimostrativo:** crea aziende approvate con password condivisa senza guard per ambiente demo. Il rischio è condizionato all’esecuzione e al mantenimento degli account; non verificata la loro presenza nel database attuale.
3. **WooCommerce:** la verifica del sito filtra l’hostname testualmente, non gli IP risolti. Potenziale SSRF limitata a proprietario, HTTPS valido e risposta ridotta; nessuna richiesta di rete eseguita.
4. **CSV della console di supporto:** CR interno non quotato può creare un record aggiuntivo con formula. Riprodotto con helper originale in ambiente temporaneo e parser CSV, non con Excel e non tramite database. Questo riguarda l’esportatore della console conservata col backend, non un componente sostitutivo della prima interfaccia.
5. **Accesso automatico locale:** la console di sviluppo ha `/__accesso-locale`, che usa le credenziali locali per ottenere un token admin. Non classificato come bypass remoto dimostrato; non attivo nella build statica. L’utente non ha ancora scelto se conservarlo. Non dedurre il consenso storico dal codice.
6. **Configurazione futura:** segreti JWT/cookie hanno fallback costanti se le variabili mancano (le variabili locali recuperate sono presenti); connettore demo dipende dalla sola variabile CONNECTORS_DEMO_URL; cache revalidate punta al root di localhost:3000 senza controllo dello stato HTTP. Prima di pubblicazione o uso reale, rivedere queste impostazioni.

I tre rilievi nel rapporto storico erano di gravità **bassa nel contesto locale e con i prerequisiti descritti**. Sono stati corretti nella fase successiva, documentata sotto; il rapporto storico sigillato non è stato riscritto.

### Verifiche realmente eseguite

- Parsing sintattico TypeScript 5.9.3: 352 file TS/TSX senza errori; Node --check: 25 file JS/MJS senza errori; due launcher PowerShell analizzati senza errori. Non è un typecheck completo.
- Due gruppi di test puri, in una cartella temporanea, con sette file copiati e senza database/rete: 32 superati, 1 fallito. Il test fallito costruisce un account simulato “Multi Outfit” ma si aspetta “Ishtar Lab” (nel test “riconosce una chiave valida e indica l’account” di `connectors.unit.spec.ts`). Non dimostra un errore dell’API Stripe reale.
- Primo tentativo dei test con SWC fermato per binding nativo non caricabile; test poi eseguiti compilando le stesse fonti con TypeScript. Nessuna installazione e nessuna dipendenza originale modificata.
- Nessuna prova completa di avvio API, autenticazione framework, caricamento file, provider reali, invio email, pagamenti, DB o importazioni effettuata.

### Prossimo passo aggiornato

Ricevere i percorsi dei dati, CSV e materiali del brand. Prima analizzarli in sola lettura: colonne, codici prodotto/SKU, varianti, prezzi, scorte, immagini e dati da mantenere. Non importare automaticamente. Preparare l’ambiente backend separato, definire la mappatura e verificare gli eventuali account demo prima di ripopolare i dati. Il primo frontend resta quello già recuperato; la sua integrazione con il backend è ancora da realizzare.


## Stato attuale — 6 novembre 2026: Ishtar Lab isolato e personalizzato

**Implementato e verificato:** isolamento operativo, correzioni dei tre rilievi, marchio Ishtar Lab e monogramma IH con stella. **Non ancora implementato:** collegamento del primo pannello al backend reale e importazione dei dati dell’utente. Nessun CSV o inventario reale importato.

### Ambiente indipendente pronto

- Progetto Docker `ishtar-lab-redx`; rete `ishtar_lab_redx_private`; quattro servizi nuovi verificati. Volumi dedicati `ishtar_lab_redx_postgres`, `ishtar_lab_redx_redis`, `ishtar_lab_redx_storage`, diversi dai volumi multi-outfit originali.
- Porte: pannello 4273 (invariato nella copia), API 9273, PostgreSQL 55730, Redis 56730 con password, S3 59730/console 59731, email 58730/SMTP 51730. Console di supporto 5283 opzionale, non avviata.
- Database nuovo `ishtar_lab_redx`, tabelle migrate, proprietario locale con password generata, bucket nuovo `ishtar-lab-assets`. Catalogo nuovo verificato vuoto. Nessuna copia, pulizia o migrazione del vecchio DB.
- File .env rigenerati con chiavi diverse dall’archivio originale; CORS pronto per il primo pannello. Connettore demo e revalidate del vecchio sito disattivati nella configurazione della copia. Il generatore non stampa segreti.
- Launcher nuovi: `Avvia Ishtar Lab.cmd`, `Ferma backend Ishtar Lab.cmd`. I wrapper backend avvia/ferma/migra e gli script package dev/start puntano alla copia. Stop con PID e percorso verificati, senza arresti per numero di porta. Stato/processi e log sono in backend/.runtime/.
- Risolto errore osservato del watcher Medusa su Windows: l’avvio stabile usa `start` con NODE_ENV development e non usa il watcher backend. Per applicare modifiche al backend arrestare/riavviare soltanto la copia. Nessuna modifica alle dipendenze del vecchio progetto.

### Correzioni verificate

- WooCommerce: parsing URL senza userinfo/query/fragment, sottocartella WordPress e porta HTTPS preservate; controllo A/AAAA nel lookup della connessione, IP verificati senza seconda risoluzione. Esclusi indirizzi speciali IPv4/IPv6 e prefissi non pubblici anche se risolti da DNS. Nessun redirect, TLS predefinito e timeout; gestione di risposte HTTP non standard senza eccezioni fuori dal promise.
- Seed demo: guard all’inizio prima delle modifiche; richiede ambiente test/development, opt-in esplicito e password fornita individualmente. Nessun valore di password demo incorporato nel seed. Il setup reale non lo esegue.
- CSV della console di supporto: quota anche CR, conserva protezione formule, Unicode e valori numerici. Corretto il test che si aspettava un nome diverso da quello simulato.
- Proprietario: inizializzazione recuperabile dopo fallimento parziale di registrazione/collegamento; metadati conservati e nessuna riassegnazione ad altri utenti. Segreti JWT/cookie obbligatori, senza fallback costante.

### Marchio applicato al primo pannello

- Nome software **Ishtar Lab**, nome negozio **Ishtar Hub**, logo IH con stella in bianco nel riquadro rosa esistente. Aggiornati sidebar, versione mobile, accesso, titolo dinamico delle pagine e favicon (anche ICO e icona Apple).
- Asset canonici in `brand/`: `ishtar-mark.svg`, `ishtar-icon.svg`, `ishtar-icon.png`, `ishtar-icon.ico`; copie servite in frontend/brand/. Adattamento vettoriale basato sulle foto fornite, senza modificare le foto originali; riferimenti in brand/riferimenti/.
- Conservate le attribuzioni originali nel commento iniziale dell’HTML. Percorso tecnico /lumelle e namespace dei dati conservati per non perdere lo stato del browser. Migrazione del solo nome dimostrativo Saltmarsh verso Ishtar Hub, lasciando inventario e preferenze esistenti.
- Conferma browser dopo reload: titolo Overview — Ishtar Lab, monogramma caricato, testo Ishtar Lab / Ishtar Hub, favicon nuova. Prova visiva in `verifiche/ishtar-lab-brand.jpg`.

### Verifiche finali

- Rapporto delle correzioni e dei limiti: `C:/Users/reda_/.codex/state/plugins/codex-security/scans/backend/artifacts-9785f2db587c420ae3dbcc3ecff1a6ba96888cc2d5d4cabc8765c58179bbc457/artifacts/fixes/ishtar-lab-2026-11-06.md`. Conserva separato il rapporto storico della scansione sigillata.
- 80 test unitari passati, inclusi DNS/IP speciali, retest impostazioni salvate, redirect, HTTP 600, seed, recupero proprietario e calcoli outfit; `verifiche/test-correzioni.json`.
- 13 casi CSV verificati con helper originale e parser Python indipendente.
- Typecheck API senza errori; typecheck e build della console di supporto completati; bundle del primo pannello controllati sintatticamente e asset SVG validi.
- 11 controlli pratici su servizi nuovi: health, anonimo negato, accesso proprietario, permessi, catalogo vuoto, connettori, demo assente, upload/lettura/rimozione del file di prova, chiavi distinte. Esiti in `verifiche/isolamento-servizi.json`.
- Arresto/riavvio reale della sola copia e secondo avvio senza duplicati verificati. Vecchi container multi-outfit rimasti attivi (uptime di ore) e volumi distinti confermati. I log conservano anche l’errore storico del watcher, precedente al nuovo avvio stabile.

### Priorità per la ripresa

1. Ricevere i percorsi dei dati, CSV e materiali del brand indicati dall’utente; analizzarli in sola lettura e definire mappatura, duplicati, varianti, prezzi, scorte e immagini.
2. Collegare il primo pannello alle API indipendenti con autenticazione e flussi reali, preservando il design scelto. Ora il pannello contiene ancora dati locali/dimostrativi e non riflette il DB nuovo.
3. Eseguire una prova di importazione controllata e revisione dei risultati prima di ripopolare tutto. Non usare il seed demo e non toccare il vecchio DB.

## Catalogo moda, materiali e piano aggiornato — 6 novembre 2026

Richiesta: rimuovere il nome tecnico precedente dall’indirizzo e il sottotitolo sotto Ishtar Lab; progettare inventario moda, importazione CSV con trascinamento, foto e campi configurabili con selettori rapidi, tab e pannello laterale verticale. Successiva autorizzazione esplicita dell’utente a integrare nomi e dati mancanti con valori fittizi.

Implementato e verificato:

- Frontend spostato nella sola copia operativa a `frontend/ishtar-lab/`. Riferimenti HTML, CSS e caricamento dinamico aggiornati, launcher e istruzioni di avvio allineati. `/lumelle` reindirizza al percorso nuovo; in browser il bookmark `#/products` è rimasto sulla pagina corretta. Server locale della sola copia riavviato con identità del processo verificata.
- Rimossa la seconda riga sotto il marchio nella sidebar e nel menu mobile. Titolo Ishtar Lab e logo conservati, nessun reset di inventario o preferenze nel browser. Screenshot in `verifiche/ishtar-lab-senza-sottotitolo.jpg`.
- CSV originale letto e copiato in `dati/sorgenti/inventario_2026-06-21.csv`, SHA-256 `24bc4d7dc7534e9601ef3fe711be148d54d260416e45c09b59ff51540dac813c`. Analisi in `dati/analisi-2026-11-06/`: 82 record, 52 SKU che sono URL foto, 52 categorie assenti, 22 nomi “Senza Nome”.
- Cartella `C:/Users/reda_/Desktop/Gemini/Workflow Agent E-commerce/media-runs` analizzata in sola lettura: 39 immagini leggibili, 16 contenuti unici; 13 output e 26 input da nome file. Due esempi visionati; nessuna associazione automatica a SKU. JSON dei workflow non letti né pubblicati.
- Copia dimostrativa creata con Artifact Tool: `outputs/ishtar-catalogo-20261106/inventario-demo.csv`, 82 SKU unici e 25 colonne tutte compilate; Tipo Dati DEMO, stato bozza, campi fittizi segnalati. Materiali, categorie, genere, colori e prezzi proposti sono valori per le prove, non schede verificate. Tre valori di genere rappresentati; codice a barre interno DEMO, senza inventare GTIN commerciali. Prezzi/costi zero integrati nella sola demo; stock originale conservato.
- I 52 URL foto sorgenti rimangono invariati; 30 foto mancanti hanno un segnaposto locale dichiarato. Nessun CSV importato nel DB e nessuna immagine caricata nel bucket. Registro dei cambiamenti e degli identificatori in `provenienza-demo.json`; spiegazione in LEGGIMI.md accanto al CSV.
- Verifiche in `verifiche/percorso-ishtar-lab.json` e `verifiche/catalogo-demo.json`: redirect, asset/font/favicon e bundle prodotti raggiungibili; JS controllato sintatticamente; CSV riletto con parser Python indipendente, 82 record, nessuno SKU-URL, nessun campo vuoto, stock e link originali preservati. Originale esterno e copia sorgente identici.

**Piano pronto, funzioni non ancora implementate:** `PIANO-INVENTARIO.md` contiene tassonomia di otto categorie, campi specifici, variante distinta dal prodotto, gestore di campi con tipi/unità/ordine/visibilità, pannello laterale, tab, pop-up colori, foto locali/URL, drag and drop CSV, mapping riutilizzabile, deduplicazione, lotti riprendibili ed esiti per riga. Consultate fonti ufficiali Google Merchant Center, Shopify e WooCommerce; documentate come riferimenti, senza nuove dipendenze o blocchi commerciali.

**Prossimo passo concreto:** implementare modello e API del catalogo moda e collegare il primo pannello al DB indipendente, preparando componenti modificabili che ne conservino il design. Seguire le prove di accettazione del piano; usare il CSV demo prima dei dati reali. Il catalogo candele ancora visibile resta dimostrativo finché il collegamento non è realizzato. Non dichiarare il trascinamento o i campi configurabili già operativi.

## 7 novembre 2026 — Catalogo operativo e ripristino del design originale

L’utente ha chiarito che voleva funzioni nell’app, non soltanto file e piano. Dopo una prima implementazione con layout alternativo ha chiesto esplicitamente di ripristinare l’interfaccia originale in tutte le pagine. Questa indicazione è vincolante: leggere `.ai-style-rules.md` e non sostituire nuovamente i componenti originali.

### Implementato

- API autenticata `/admin/ishtar/catalogo` protetta dai permessi, con validazione di prodotti e campi. I dati principali sono prodotti/varianti/offerte/inventario Medusa/Mercur; definizioni dei campi nei metadati dello store, attributi estesi nei metadati prodotto. Azienda Ishtar Lab e otto categorie predisposte con script idempotente; nessun dato del vecchio progetto modificato.
- Ponte locale `catalog_bridge.py` su 4273: inoltra soltanto catalogo e upload verso 9273. Credenziali solo server-side, Host/Origin/Fetch-Site e intestazione locale controllati. Modalità locale a singolo proprietario; non è una soluzione di login per una futura pubblicazione multiutente.
- 82 articoli demo importati, 82 SKU unici, quantità complessiva 72. Importazione iniziale registrata in `verifiche/importazione-demo-database.json`. Catalogo reale della copia distinto dagli altri dati dimostrativi del browser.
- Ripristinati i componenti originali di catalogo, inventario e home: tab, filtri, schede/lista, tabella e grafici. `catalogo/catalogo.js` è ora un adattatore al modello originale e un controller degli strumenti, non una pagina sostitutiva. Foglio CSS di base identico al backup; nuovi dialog usano glass, token e controlli esistenti.
- Creazione e modifica prodotto, scelta categoria/taglia/colore, prezzo/costo/scorte, foto multiple caricate nel bucket e campi configurabili persistenti. Configurazione corrente: 14 campi, compreso Altezza (cm) per Borse. Conteggi e modifiche rapide della tabella originale salvano nelle offerte reali.
- CSV da pulsante o trascinamento nell’area catalogo, anteprima, mappatura, creazione di campi per colonne nuove, controllo di nomi/SKU/categorie/numeri e modalità ignora/aggiorna per SKU. La reimportazione di 82 SKU esistenti è stata provata nell’interfaccia senza duplicazione. Il trascinamento fisico da Esplora file non è stato provato.
- Recuperati e ripopolati gli altri moduli dimostrativi, preservando le loro pagine. I riferimenti prodotto di ordini, collezioni e vetrina sono coerenti con il catalogo moda. Clienti denominati Cliente Demo, email example.invalid. Questi dati restano nel browser: non sono ordini/clienti importati nel DB.
- Risolti due errori introdotti durante l’integrazione: azzeramento dello stato prima che la risposta API fosse pronta e riferimenti a prodotti mancanti che causavano pagina bianca nella vetrina. L’avvio resta leggibile durante un’interruzione API e riprova il collegamento. Backup locali `ishtar:backup-candele` e `ishtar:backup-prima-ripopolamento-v5`; migrazione ripristino versione 5. Nessun database originale cancellato.

### Verificato

- 28 pagine principali aperte nel browser con ricaricamento completo, titolo e componenti visibili: dashboard; ordini/all/drafts/returns; prodotti/catalogue/inventory/collections; clienti/people/segments; analisi/sales/traffic/builder; marketing/campaigns/automations; sconti/codes/gift; canali/storefront/till/wholesale; app/installed/browse; impostazioni/store/team/shipping/alerts/appearance/data; help. Esiti in `verifiche/pagine-ripristinate.json`.
- Creazione da GUI di un prodotto temporaneo con PNG caricato e campo Altezza=32, verifica della persistenza nel DB e lettura dell’immagine dal nuovo archivio. Rimosso soltanto l’articolo QA; catalogo riportato a 82. Foto caricata conservata nel bucket. Esito in `verifiche/qa-catalogo-operativo.json`.
- Incremento di una scorta nella tabella originale, lettura dal backend e ripristino del valore iniziale. Accesso backend anonimo negato e richieste al ponte senza intestazione/origine locale respinte.
- Cinque test parser CSV superati, sintassi JS e typecheck API completati senza errori. CSS di base e attribuzione confrontati con backup: `verifiche/integrita-design.json`.
- Dashboard originale confermata visivamente; prova in `verifiche/dashboard-ripristinata.jpg`. Le prime prove prima della correzione hanno registrato errori storici della vetrina: non confonderli con l’esito finale.

### Avvio con BAT

`Avvia Ishtar Lab.bat` nella radice di redx, con helper `tools/apri-ishtar-lab.mjs`. Controlla Python/Docker, avvia Docker Desktop se necessario, avvia la sola istanza ishtar-lab-redx, attende l’API e il pannello e apre `http://127.0.0.1:4273/ishtar-lab/#/home`. Il CMD esistente rimanda allo stesso BAT. Test del BAT con `--no-browser` concluso con codice 0 e istanza già attiva, senza duplicati. Non provato l’avvio a freddo dopo un riavvio completo di Windows o con Docker inizialmente spento.

### Ripresa

Prima confrontare le pagine effettive con il design originale e leggere le prove. Le evoluzioni ancora previste sono in PIANO-INVENTARIO.md: più varianti nella stessa scheda, importazioni annullabili per lotto, immagini remote scaricate/associate con controlli e collegamento reale degli altri moduli. Non modificare layout o cancellare liste per queste attività. Nessuna pubblicazione esterna eseguita.

## 7 novembre 2026 — Licenza e vault dei piani di implementazione

Su richiesta dell'utente predisposta una licenza personale non commerciale per gli eventuali destinatari dei contributi originali Ishtar: nome/crediti conservati, invio privato delle modifiche entro 30 giorni dal primo uso, anche privato, e concessione al titolare del diritto di riutilizzarle. Non aggiunti blocchi, scadenze, telemetria o invii automatici. Il titolare mantiene l'uso dei propri contributi per l'attività, nel rispetto delle licenze dei terzi.

**Stato della licenza: bozza, non distribuita.** Nome legale/ragione sociale e recapito modifiche chiesti all'utente, ancora non confermati. Nome pubblico provvisorio Ishtar Hub, senza presumere una persona giuridica. Canonici LICENSE.md, LICENSING-SCOPE.md, THIRD_PARTY_NOTICES.md, CONTRIBUTING.md e licensing/LICENSOR.json. Fare verifica professionale prima della consegna a terzi.

Verifica legale mirata: index.html conserva © 2026 Hasib (OVERSHOOT) e rinvia a LICENSE.md non trovato nel materiale campionato. Accesso web alla pagina originaria e alla licenza non riuscito; non accertati diritti di redistribuzione o prezzo di 90 dollari. La licenza Ishtar non può rilicenziare quel materiale. Manifest API MIT preservato. I LICENSE installati di Medusa/framework 2.22.3 dichiarano un regime misto MIT/Enterprise, riscontrato nelle fonti ufficiali del tag: prima di distribuire inventariare i percorsi effettivi. Non affermare che tutto il backend sia MIT, né dedurre automaticamente che il modulo custom permessi sia l'RBAC Enterprise.

Creato e aperto nell'app Obsidian il vault **piani di implementazione**, indice 00 Inizia qui.md: 27 note, 12 categorie funzionali, 107 interventi con ID/priorità/criteri di accettazione, roadmap per fasi, architettura e Canvas, usi/vantaggi, fonti e prove selezionate, sezione licenza. I conteggi sono della creazione; aggiornare dopo modifiche. I moduli esistenti sono distinti tra operativo, parziale, DEMO e codice presente non integrato. Catalogo/inventario collegati; home/ordini/clienti/analisi e altri moduli restano demo browser. Nessuna nuova integrazione o ricerca mercato eseguita.

Configurazione locale Obsidian con strumenti core, senza plugin community, cloud o pubblicazione. Vault registrato tramite Apri cartella come vault e indice visibile. Verificati collegamenti interni, configurazione JSON/Canvas, ID unici, identità delle copie dei testi legali e impronte di dieci file applicativi immutati. Rapporti verifiche/vault-licenza.json e vault-manifest.json. Nessuna modifica all'app, al DB o al design per questa attività.

Prossimo passo: confermare titolare/recapito e chiarire diritti per eventuali consegne; sul prodotto partire da backup completo con ripristino verificato, varianti e lotto reale controllato, poi scegliere il primo sito da collegare. Consultare il vault insieme al piano inventario esistente, senza rigenerare/sovrascrivere le note curate.

### Aggiornamento titolare e recapito — 7 novembre 2026

L'utente ha comunicato **Reda Zahloul** e **ralreda54@gmail.com**. Compilati LICENSE.md, scheda titolare, guida contributi e copie/note nel vault. Credito richiesto: Ishtar Lab — progetto Ishtar Hub — Reda Zahloul. Stato: testo compilato per i soli contributi legittimamente disponibili, non pubblicato. Nessuna email inviata; recapito fornito dall'utente, non testato. LEG-01 parziale: resta la gestione dell'accettazione dei destinatari. Diritti frontend e licenze dei terzi restano da chiarire prima di distribuire il pacchetto completo. Nessuna modifica a UI, servizi o DB.


## 7 novembre 2026 — Consegna privata GitHub e licenza 1.1

Il titolare ha autorizzato app e vault su GitHub privato e un pacchetto scaricabile, senza attendere il suo rientro. Account verificato reda10nafil; repository privato creato: https://github.com/reda10nafil/ishtar-lab . Il caricamento e la release vengono confermati nel rapporto verifiche/consegna-github.json: la sola creazione del repository non prova che i file siano già caricati.

Licenza 1.1: modifiche solo con permesso scritto preventivo di Reda Zahloul; uso commerciale consentibile soltanto mediante suo permesso e accordo scritto separato; restituzione sorgenti a ralreda54@gmail.com, senza dati privati. Aggiunto schema commerciale non firmato. Diritti dei terzi e MIT preservati, nessun trasferimento della titolarità del titolare e nessun blocco nell'app. La richiesta di questa chat autorizza il lavoro di consegna.

Copia pulita in consegne/Ishtar-Lab, separata dal backend Git esistente e dall'archivio storico. Include codice, frontend compilato, backend sorgente, comandi BAT, note Obsidian, istruzioni di collaborazione e configurazione iniziale. Esclude credenziali/env, DB/volumi, dati sorgenti privati, log, cache, dipendenze e salvataggi storici. Dataset CSV dimostrativo della sola consegna anonimizzato nei nomi/fornitore/foto; nessuna modifica al catalogo sul PC del titolare. Compose della sola consegna usa il digest pubblico della stessa immagine RustFS invece del tag locale.

Prepara Ishtar Lab.bat e tools/prepara-installazione.mjs preparano un nuovo PC con Node/Python/Bun/Docker già installati, installando dal lockfile senza lifecycle script, generando chiavi nuove e inizializzando DB/catalogo. Verificati sintassi e controllo prerequisiti; non eseguito bootstrap completo su un PC pulito. I cinque test CSV restano superati. Non si presenta lo ZIP come EXE autonomo.

Vault ora con 29 note (schema commerciale e guida GitHub aggiunti), 107 attività invariate. Accesso al collaboratore non assegnato: nome utente GitHub chiesto e ancora mancante. Nessun invito a un'identità presunta. Per proseguire, usare ramo e pull request nella copia clonata; preservare UI e leggere GUIDA-COLLABORATORE.md. Il progetto operativo resta redx, nessun originale modificato.


### Istruzione finale GitHub — 7 novembre 2026

L'utente ha ordinato esplicitamente di rendere il repository **pubblico**, scaricabile da chiunque, e di non mandare inviti a nessuno. Questa istruzione sostituisce la precedente visibilità privata e la richiesta del nome del collaboratore, che è annullata. Pubblicare app+vault e pacchetto pulito, mantenendo avvisi/licenze dei terzi e senza affermare che la visibilità conceda diritti ulteriori. Non caricare credenziali, DB, dati sorgenti privati, log o archivio storico. Il titolare prevede di poter cambiare in seguito la visibilità: nessuna modifica futura automatica viene programmata.


### Caricamento sorgenti verificato — 7 novembre 2026

Repository pubblico https://github.com/reda10nafil/ishtar-lab, ramo main, prima consegna 56c2291d449585f54cf4c5dfc8ed47e2a494cddd. Push concluso e visibilità pubblica verificata. 615 file, codice app/backend, 29 note del vault e licenza 1.1. Nessun invito. Controllo sugli oggetti Git: nessuna corrispondenza con i nove segreti della configurazione campionata; esclusi file env/credenziali, DB/volumi, archivi e dati sorgenti privati. Test CSV 5/5 e controllo prerequisiti del setup passati; bootstrap pulito non provato. Pacchetto ZIP e release in preparazione; esito finale nel rapporto di consegna. Le segnalazioni whitespace di Git appartengono a testo/bundle recuperati e non sono state usate per riscrivere il design.

### Consegna completata e verificata — 7 novembre 2026

Repository pubblico: https://github.com/reda10nafil/ishtar-lab . Release: https://github.com/reda10nafil/ishtar-lab/releases/tag/v0.1.0-preview-20261107 . ZIP Windows: https://github.com/reda10nafil/ishtar-lab/releases/download/v0.1.0-preview-20261107/Ishtar-Lab-Windows-2026-11-07.zip . Snapshot del pacchetto: c551bed7cdb290af134a438cdb76f275b9e7d5ae, 615 file, 1.637 MiB, SHA-256 b221fab00ba60b5050a5224c9d64c3297051e9f6906bdf76aac30ce3c27875b5. Controllati integrità ZIP e hash di tutti i file del manifest; scaricamento anonimo riuscito e checksum identico al file locale. Main può ricevere questi aggiornamenti documentali successivi al tag; MANIFEST-CONSEGNA.json riguarda lo snapshot della release, non i successivi rapporti.

Inclusi app frontend/backend, BAT, preparazione e vault con 29 note. Esclusi segreti, DB/volumi, dati sorgenti privati e archivio storico. Non è un EXE autonomo: su un nuovo PC leggere README/GUIDA-COLLABORATORE ed eseguire la preparazione con Node/Python/Bun/Docker disponibili. Setup a macchina pulita non testato integralmente. I diritti dei componenti terzi restano distinti; nessun sistema di blocco aggiunto. Per ordine finale del titolare il repository è pubblico e non sono stati inviati inviti. L'app locale e il suo database sono rimasti intatti.

Copia Git di consegna: consegne/Ishtar-Lab con remoto origin. ZIP locale: consegne/Ishtar-Lab-Windows-2026-11-07.zip, checksum a fianco. Rapporto: verifiche/consegna-github.json. Non usare vecchi launcher o salvataggi storici per riprendere. Prossime evoluzioni nelle note del vault; nessuna automazione futura o cambio automatico di visibilità è stato creato.

## Aggiornamento — 8 novembre 2026: avviso e provenienza

L'utente contesta che gli avvisi possano essere stati inventati dall'assistente precedente. La sola presenza di un copyright non basta per certificare autore o titolarità. Verifica mirata: gli avvisi Hasib/OVERSHOOT sono nei commenti di index.html e 11 CSS, senza quelle stringhe fuori dai commenti nei file campionati. Non sono istruzioni eseguibili né prova di infezione.

Il manifest storico di site-to-desktop indica la cattura del 6 novembre da https://demo.codeandchill.store/lumelle/ . L'8 novembre una lettura diretta della pagina pubblica ha restituito HTTP 200 e lo stesso nome/avviso, anch'esso in un commento. La pagina HTML attuale ha contenuto diverso dal manifest; i due vecchi URL CSS/JS provati rispondono 404, quindi non è stato rifatto il confronto integrale dei byte con l'origine remota. Il lettore web non riusciva ad aprire il sito: il controllo è stato eseguito con una richiesta HTTP in sola lettura, senza eseguire il contenuto.

Questi riscontri sostengono l'origine indicata dai registri, ma non sono una ricostruzione di tutta la storia o una certificazione dei diritti. Non è dimostrato che l'assistente abbia inventato gli avvisi e non è stato accertato malware per la loro presenza. Nessuna scritta cancellata, nessun controllo di licenza rimosso e nessuna modifica a app, database o GitHub. Rapporti in verifiche/provenienza-remota-2026-11-08.json e verifiche/verifica-avvisi-2026-11-08.json.

## 8 novembre 2026 — Identita Ishtar e richiesta audit separato

Su richiesta esplicita dell'utente ripuliti i nomi di branding/contatti dimostrativi del precedente negozio nel pannello operativo. Profilo dimostrativo proprietario Reda Zahloul, email fornita, collaboratori con nomi DEMO neutri. Migrazione mirata mantiene ID, relazioni e schede prodotto, non modifica il database commerciale. Per le migrazioni future salva lo stato browser precedente prima delle sostituzioni; backup dei file anteriore in verifiche/prima-identita-ishtar-2026-11-08.zip. Gli ID tecnici e i namespace del browser restano compatibili per non perdere dati. Archivio storico e progetto originale intatti.

Le 12 intestazioni ripetute HTML/CSS sono state centralizzate in frontend/legal/AVVISI-COMPONENTI.txt, con testo originale e riferimento dai file; rimangono anche in THIRD_PARTY_NOTICES.md. Non sono state cancellate le licenze/commenti obbligatori delle librerie, né attribuito il codice altrui a Reda. Rimosso il commento di cattura del sito dalla pagina operativa e aggiornati metadati, vecchie email, testi receipt/gift/export e password della sola schermata dimostrativa in ishtar-demo (non autenticazione API).

Aggiunti link discreto Reda Zahloul · Licenza nella sidebar e dialog glass con condizioni, email e testo completo della licenza, servito in frontend/legal/LICENSE-Ishtar.txt. Credito limitato ai contributi Ishtar. Regole CSS originali identiche rimuovendo i commenti; nessun ridisegno di dashboard o inventario.

Verificati sette test (CSV e migrazione identita), sintassi JS, copia identica della licenza, otto pagine con ricaricamento completo, profilo e dialog visibili. Primo tentativo browser usava una pagina rimasta aperta con server ormai fermo: riavviata soltanto questa copia con il launcher, poi verifica riuscita. Le prime letture SPA senza reload erano premature, escluse dalla prova finale. Rapporto verifiche/identita-ishtar-2026-11-08.json.

L'utente ha chiesto una nuova chat dedicata ai security audits. L'audit deve verificare vulnerabilita e comportamenti indesiderati senza presumere che avvisi di copyright siano malware; nessuna garanzia di sicurezza viene dedotta da questa pulizia. Scopo e istruzioni in verifiche/BRIEF-AUDIT-SICUREZZA.md. Stato della chat e aggiornamento GitHub da registrare dopo la creazione/pubblicazione effettive.

### Chat audit creata — 8 novembre 2026

Creata su richiesta esplicita la chat «Ishtar Lab — audit di sicurezza», thread 01a1b96e-ca82-7cf3-a1cf-df5551840130, host local, progetto redx. Incarico audit Standard con prove non distruttive, nessuna correzione automatica. L’audit non è dichiarato completato: seguire la nuova chat e il suo rapporto.

### Identita pubblicata — 8 novembre 2026

Aggiornamento caricato su GitHub, commit d5235b84b5f2078294c953bda5cea9a89c7ba708. Release v0.1.1-preview-20261108 pubblicata e ZIP scaricato senza autenticazione, hash SHA-256 verificato: f82fd1dd0f263050f6236318bbe030d0a6e6e7fab94ef53dc1fa06b0674d5a73. Download: https://github.com/reda10nafil/ishtar-lab/releases/download/v0.1.1-preview-20261108/Ishtar-Lab-Windows-2026-11-08.zip . Otto pagine e sette test superati, stile originale conservato. Audit richiesto nella nuova chat 01a1b96e-ca82-7cf3-a1cf-df5551840130 attivo, non concluso. Gli avvisi obbligatori restano separati dal branding e non sono stati attribuiti a Ishtar.

## 12 novembre 2026 — Allineamento GitHub e stato effettivo dell'audit

Su richiesta dell'utente verificato il repository pubblico `reda10nafil/ishtar-lab`, ramo `main`, con base `c3684c2746871fadac76abcb1061eb91f1977536`. La copia Git di consegna è `consegne/Ishtar-Lab`; la radice operativa redx non è un repository Git.

Il confronto della selezione pubblicabile non ha trovato nuove funzioni o modifiche applicative da caricare. Conservati gli adattamenti della sola consegna: digest pubblico RustFS, percorso del CSV importabile e anonimizzazione di nomi, fornitori e foto. Non copiare indiscriminatamente il backend o il CSV operativo sopra la consegna.

Corretta la precedente indicazione di audit «attivo»: la nota `verifiche/audit-sicurezza-2026-11-08/STATO.md` documenta che l'avvio del plugin è fallito prima di ottenere scanId/scanDir. Nessuna analisi o conclusione di sicurezza prodotta da quel tentativo. La nota viene inclusa nella revisione documentale insieme agli aggiornamenti del vault; non si avvia un nuovo audit in questa sessione.

Verifiche del 12 novembre: sette test CSV/identità superati nella copia di consegna; codice e design conservati. Nessun avvio, arresto, importazione o modifica del database. Segreti, dati sorgenti privati e archivio storico restano esclusi. I dettagli della pubblicazione e dei controlli sui file sono registrati localmente in `verifiche/aggiornamento-github-2026-11-12.json` dopo l'esito effettivo.

Questa revisione aggiorna la documentazione del ramo principale; non genera una nuova release applicativa. Il pacchetto Windows più recente resta `v0.1.1-preview-20261108`; `MANIFEST-CONSEGNA.json` descrive lo snapshot di quel pacchetto, non i successivi aggiornamenti documentali. Per app e vault con le note correnti usare il ramo main o il suo archivio ZIP.

Prossimo passo: risolvere l'errore di apertura della scansione prima di riprendere l'audit richiesto; poi seguire le priorità del vault. Il backup completo di DB/foto con ripristino provato resta da realizzare: il repository pubblico non lo sostituisce.

## 12 novembre 2026 — Seconda app e consegna tecnica al collaboratore

Richiesta successiva dell'utente: condividere il backend, tutti i piani e una copia dell'altra applicazione dalla raccolta principale, sotto il nome `versione 2`, nello stesso GitHub. Le correzioni applicative saranno curate dal collaboratore. Interpretazione verificata sulle fonti: l'altra app è `pannello di amministrazione del negozio/multi-outfit`, il cui README la chiama Ishtar Lab; non è il motore Site to Desktop né il frontend recuperato.

Copiati 685 file selezionati in `versione 2/`, identici con SHA-256 della sorgente prima/dopo e della destinazione. Nessun launcher/hook/seed eseguito, sorgente e servizi originali intatti. Manifest `versione 2/MANIFEST-ORIGINE.json`. Esclusi Git annidato, env/credenziali (anche template originali), database, dipendenze, cache, log e build. Aggiunti modelli esplicitamente non operativi, memoria e istruzioni della copia. Regola .gitattributes per preservare anche i byte CRLF della sorgente nella consegna.

Il backend principale era già incluso. L'API è Node host; Docker esegue PostgreSQL/Redis/S3/email. Non è un servizio remoto condiviso dal solo upload. Versione 2: 149 file route, 9 directory moduli, 163 TSX console; prima base: 98, 7, 112. Seconda base con 52 percorsi ulteriori, marketing e negozio-online; API /admin/ishtar/catalogo presente soltanto nella prima. Nessuna fusione automatica tra backend.

Tre nuove note nel vault (ora 32 note Markdown) spiegano architettura, configurazione, porte, accesso pubblico/fork/PR, problemi Linux, rischio di rigenerazione segreti, differenze e triage delle segnalazioni. Inventari statici in piani di implementazione/99 Fonti. Le cinque immagini ricevute sono fonti private non caricate su GitHub. Il numero di 84 problemi appartiene all'analisi esterna fotografata: rapporto completo non disponibile, non verificato autonomamente qui e distinto dal tentativo locale Codex Security fallito.

Risorse condivise: AGENTS.md/RISORSE.md della raccolta consultati; REA e prompts.chat non necessari per copia e inventario. Riutilizzati Python standard, Git e controlli locali; nessuna nuova installazione. Ambiente della seconda copia predisposto come sorgenti per sviluppo, non come nuova istanza attiva. Avvio completo e Linux restano da provare; il collaboratore deve isolare identità, volumi e porte prima dei test.

La consegna per GitHub usa la copia pulita consegne/Ishtar-Lab. Esito effettivo, commit, verifiche e pacchetto sono registrati localmente in verifiche/consegna-versione2-2026-11-12.json. I manifest dei pacchetti precedenti restano storici; non vanno riscritti come se descrivessero la nuova revisione. Nessun invito, messaggio diretto o accesso a credenziali del titolare viene effettuato.

Prossimo passo: il collaboratore salva il proprio lavoro, legge Consegna tecnica al collaboratore e confronta la base usata nell'analisi con la nuova consegna; poi ambiente separato, rapporto completo, verifica dei problemi e PR con test/migrazioni/rollback. Nessuna delle 107 attività è chiusa dalla copia.

### Pubblicazione della consegna completa verificata — 12 novembre 2026

Repository pubblico aggiornato al commit 77ad2d519373ecc5332b914f10e6440b2d66a589. Release v0.2.0-handoff-20261112 pubblicata: https://github.com/reda10nafil/ishtar-lab/releases/tag/v0.2.0-handoff-20261112 . ZIP: https://github.com/reda10nafil/ishtar-lab/releases/download/v0.2.0-handoff-20261112/Ishtar-Lab-Completo-2026-11-12.zip . Download anonimo riuscito, SHA-256 534586aa1aa51dc3e89d95b318edbb2cfad600e349cb50b9387aaa5d8a0a3ecc, 3346244 byte, 1.325 file; confrontati tutti i 1.324 hash del manifest e i 685 hash della sorgente versione 2. La copia Git in consegne/Ishtar-Lab è allineata al remoto; gli snapshot della release non vengono riscritti con questa conferma successiva.

Controlli conclusi: sintassi 529 TS/TSX, 44 JS/MJS e 3 PS1 senza errori; sette test puri della prima app superati, 32 note Markdown nel vault e nessun collegamento mancante tra le nuove guide. Nessun servizio avviato o DB modificato, nessun invito/credenziale/foto privata pubblicato. Bootstrap Linux e typecheck/build completi della seconda app non eseguiti. Rapporto locale verifiche/consegna-versione2-2026-11-12.json. Prossimo passo del collaboratore: leggere la guida, salvare il suo lavoro, configurare ambiente separato e verificare i problemi prima di proporre modifiche.

## 12 novembre 2026 — Avvio su Linux (versione modificata da satria64)

Proposta di modifica di satria64, autorizzata da Reda Zahloul nella issue #1 (commento del 12 novembre 2026) e in attesa di revisione prima dell'integrazione. Licenza Ishtar, titolarità e avvisi dei terzi restano invariati, come richiesto dal permesso. Lavoro svolto su un clone del repository pubblico (ramo `avvio-linux`, base `bf7bf01`) su Ubuntu 26.04, con Docker Engine 29.1.3 e Compose 2.40.3, Node.js 22.23.3, Python 3.14.4 e Bun 1.4.4. Istanza nuova con gli 82 articoli DEMO del CSV della consegna; nessun dato del titolare usato.

- **Preparazione bloccata su ogni PC nuovo, corretta.** Il riferimento RustFS della consegna (`sha256:d30c5e04…`) era l'ID locale dell'immagine e Docker Hub rispondeva 404. Ora è `rustfs/rustfs:1.0.5@sha256:b81d16a9…`, build pubblicata il 10/11/2026 e diversa da `rustfs/rustfs:local-d30c5e04efc4` della copia operativa. Corretta anche la sostituzione in `tools/prepara-consegna.py`. **Non copiare `compose.yaml` nella copia operativa** senza verificare prima i dati RustFS già presenti nel volume.
- **Runtime portabile.** `backend/infra/processi.mjs` riconosce e arresta i soli processi della copia anche su Linux (`/proc`) e macOS (`ps`); su Windows restano la query PowerShell e `taskkill /T /F`. `runtime.mjs` va sempre riportato insieme a `processi.mjs`.
- **Launcher Linux e macOS.** `prepara-ishtar-lab.sh`, `avvia-ishtar-lab.sh` e `ferma-ishtar-lab.sh`; `tools/ferma-ishtar-lab.mjs` ferma pannello, API e servizi. L'avvio registra il PID del pannello in `backend/.runtime/pannello.json` (log del pannello solo fuori da Windows), riusa un pannello già attivo e apre il browser con xdg-open o open.
- **Preparazione protetta, anche su Windows.** Registro `backend/.runtime/preparazione.json` e opzione `--riprendi`; arresto con indicazioni se manca un solo .env o se esistono già i volumi di un'altra copia. `prepara-ambiente.mjs` conserva le chiavi esistenti, ricava le password dei servizi dagli URL di `packages/api/.env`, non sovrascrive mai le credenziali del proprietario, avvisa se cambiano le chiavi dei connettori e salva copie `.env.*` (permessi 600) dei file che cambiano.

Verifiche in `verifiche/avvio-linux-2026-11-12.json`: preparazione a macchina pulita; avvio in circa 11 s; secondo avvio senza duplicati; arresto e riavvio con dati conservati; import demo; controlli del ponte; foto caricata e riletta con RustFS 1.0.5; ripresa della preparazione con chiavi invariate; 21 verifiche sui segreti; simulazione del ramo Windows; test 7 + 13 + 80 e typecheck API. Catalogo e Inventario visibili in Chrome senza errori. Revisione indipendente in quattro prospettive con verifica avversariale; i rilievi confermati sono stati corretti. Non provati: Windows dopo la modifica, macOS, avvio dopo un riavvio del sistema.

Osservazioni emerse dall'analisi e non corrette in questa proposta: le azioni demo di cassa, ordini e resi modificano le scorte reali nel DB tramite `ishtar:legacy-change`; l'import CSV in modalità «Aggiorna» riporta i prodotti a valori predefiniti (stato bozza, foto e campi assenti dal file); `numberCSV` legge «1.200» come 1,2.

## 12 novembre 2026 — Dati demo e import CSV (versione modificata da satria64)

Seconda proposta di satria64 (ramo `correzioni-dati-csv`, sopra `avvio-linux`), autorizzata da Reda Zahloul nella issue #1 e in attesa di revisione. Riguarda solo il codice del browser in `frontend/ishtar-lab/catalogo/`; bundle originali, licenza e avvisi invariati.

- **Scorte reali e demo separate.** Tutte le azioni del pannello passano da `os()` del kit ed emettono `ishtar:legacy-change`; cassa, nuovo ordine (anche dal menu globale sopra la pagina Prodotti), conversione di bozze e reso ricevuto cambiavano lo stock e l'adattatore lo scriveva nel database. Nuovo `catalogo/sincronizza.mjs`: si scrivono solo le modifiche della pagina Prodotti che non toccano ordini, resi o bozze; per le altre i valori del database tornano nello stato demo e compare un avviso.
- **Import CSV «Aggiorna» conservativo.** Nuovo `catalogo/importa.mjs`: per uno SKU esistente si parte dal prodotto salvato e cambiano solo le celle piene delle colonne associate; stato, foto, descrizione e campi personalizzati restano; il segnaposto non sostituisce foto vere; flag demo e stato solo con valori espliciti; intestazioni riconosciute anche con accenti e simboli. Il catalogo viene riletto dal database prima dell'anteprima, che mostra la colonna «Modifiche»; le righe invariate non vengono riscritte; per aggiornare non serve più la colonna categoria.
- **Numeri.** `numberCSV`: «1.200» = 1200, «1.234,50» = 1234,5, «1,200.50» = 1200,5, virgola decimale italiana invariata, cella vuota = non indicato, rifiutati 1e3 e 0x10.

Revisione indipendente (3 prospettive con verifica avversariale): 15 rilievi confermati e corretti, tra cui un campo numerico salvato vuoto che il backend avrebbe rifiutato, numeri ambigui decisi per colonna, foto del file in copertina, conversione di genere, Sì/No, scelte e date, CSV Windows-1252, «Pour» della Home salvato. La prova end-to-end ha trovato anche un blocco della coda dei salvataggi introdotto durante le correzioni, risolto prima della consegna.

Verifiche in `verifiche/correzioni-dati-csv-2026-11-12.json`: 46 test `node --test` (13 CSV, 20 import, 11 sincronizzazione, 2 identità); 18/18 scenari end-to-end in Chrome headless con i bundle reali e catalogo ripristinato identico; sul codice precedente la prova a 15 scenari dava 8/15. Test backend 80/80 e typecheck invariati.

## 12 novembre 2026 — Affidabilità dei salvataggi (versione modificata da satria64)

Terza proposta di satria64 (ramo `affidabilita-salvataggi`, sopra `correzioni-dati-csv`), autorizzata da Reda Zahloul nella issue #1 e in attesa di revisione. Riguarda `frontend/ishtar-lab/catalogo/`, `catalog_bridge.py` e `avvia_pannello.py`; bundle originali, licenza e avvisi invariati.

- **Coda dei salvataggi.** Prima un solo salvataggio fallito, anche per un server spento per pochi secondi, svuotava tutta la coda: le modifiche in attesa sparivano. Nuovo `catalogo/collegamento.mjs`: la coda contiene solo i campi cambiati (scorte, prezzi, stato, merce in arrivo, soglia), il corpo si compone al momento dell'invio dalla versione più recente del prodotto e una modifica esce dalla coda solo dopo la conferma del server. Rete assente, server spento, conflitto 409 o credenziali da correggere: si riprova fino a 30 s di attesa; errore interno 500: fino a 5 volte; dato rifiutato: si scarta solo quella modifica e il prodotto torna ai valori del database, con un solo avviso finale.
- **Ripresa e coerenza.** Dopo un'interruzione la coda rilegge il catalogo prima di inviare, così non cancella ciò che è stato salvato nel frattempo dalla scheda o da un'altra finestra; la scheda «Modifica prodotto» completa prima la coda; una rilettura mantiene i campi in attesa; l'import CSV aspetta che la coda sia vuota; chiudendo la scheda con salvataggi in attesa il browser chiede conferma.
- **Collegamento.** Il caricamento non si arrende più dopo 12 tentativi: riprova senza limite e subito al ritorno della rete o della scheda. Nella pagina Prodotti un avviso fisso indica, con il motivo, catalogo non collegato o modifiche in attesa; un cambio di scorte, prezzi o stato fatto senza catalogo collegato viene segnalato come non salvato.
- **Ponte e server.** Errori del ponte sempre in JSON con un messaggio leggibile (prima pagine HTML che il pannello mostrava come «Richiesta non riuscita (403)»). Con un 401 il token del proprietario viene rinnovato una sola volta. `localhost:4273` viene reindirizzato a `127.0.0.1:4273`, l'unico host accettato dal ponte, conservando la pagina; `.mjs` servito come JavaScript.
- **Finestre.** Dopo «Salva prodotto», «Salva campi» o Esc la finestra restava sullo schermo con «Salvataggio…», perché `.modal` del pannello impone `display:flex`: trovato dalle schermate della prova end-to-end e corretto in `catalogo.css`.

Revisione indipendente con il solo codice: 11 rilievi verificati sul codice e sui bundle, 9 corretti (il più grave: una copia intera del prodotto rimasta in coda poteva riportare indietro descrizione e foto salvate dalla scheda) e rieseguiti sul banco simulato del revisore. Restano documentati: un salvataggio scaduto nel ponte dopo 180 s che si completa in ritardo e due finestre che cambiano gli stessi campi (vale l'ultimo salvataggio), entrambi da chiudere con il controllo di versione del blocco 3. Chi apriva il pannello da `localhost` vede ora i dati dimostrativi del browser salvati per `127.0.0.1`.

Verifiche in `verifiche/affidabilita-salvataggi-2026-11-12.json`: 62 test `node --test`, 8 test del ponte (`verifiche/test_ponte.py`) contro un'API finta, 32/32 scenari end-to-end in Chrome headless con l'API fermata e riavviata e catalogo identico alla fine, 18/18 della prova precedente. Non provati Windows, una rete realmente assente, il database spento con l'API accesa e due schede reali.

## 12 novembre 2026 — Sicurezza e riservatezza (versione modificata da satria64)

Quarta proposta di satria64 (ramo `sicurezza-riservatezza`, sopra `affidabilita-salvataggi`), autorizzata da Reda Zahloul nella issue #1 e in attesa di revisione. Riguarda il backend in `backend/piattaforma/packages/api`, la console di sviluppo e l'import CSV del primo pannello; bundle originali, licenza e avvisi invariati.

- **Costo d'acquisto.** `GET /admin/ishtar/catalogo` lo restituiva con il solo `products:view`, mentre il resto del catalogo lo riserva al permesso `margini`: ora esce solo con `vedeMargini` e sempre dall'offerta (`vista.ts`). Il pannello del proprietario non cambia. La `POST` salva in `metadata.ishtar_v1` solo i campi senza un'altra fonte; nel pannello entrano solo i prodotti con un'offerta di Ishtar Lab, e una scheda malformata non blocca più il catalogo.
- **Negozio online.** In Mercur 2.4.1 `metadata` è tra i campi predefiniti di `GET /store/products`: la scheda Ishtar dei prodotti pubblicati (costo, note interne, fornitore, merce in arrivo, soglie) era leggibile da chiunque. Ora il middleware di `/store/*` toglie `ishtar_v1`; provato dal vivo con un prodotto demo pubblicato per pochi secondi. Nell'import CSV le colonne del prezzo d'acquisto vanno nel campo costo.
- **Dopo l'unione:** eseguire una volta, con il pannello chiuso, da `backend/piattaforma/packages/api`: `npx medusa exec ./src/scripts/pulisci-metadati-ishtar.ts controlla` (conta i prodotti da ripulire), poi lo stesso comando senza `controlla`. Lo script scrive solo la scheda Ishtar; le altre chiavi dei metadati restano.
- **Connettori.** Tag AES-GCM a 16 byte obbligatorio; una credenziale illeggibile appare «da sistemare» invece di bloccare pagina, rinnovo orario e nuovo inserimento.
- **Console di sviluppo.** `/__accesso-locale` richiede host locale e porta della console (prima un sito esterno con un suo nome puntato a 127.0.0.1 riceveva il token del proprietario); la console non si apre dentro pagine di altri siti.
- **Carte regalo.** Con la sola lettura la ricerca guarda solo nome ed email del destinatario, non più il codice.

Revisione indipendente con il solo codice: 5 rilievi sulle correzioni (il più importante: la scheda pubblica nel negozio online) e 2 problemi preesistenti, tutti corretti e riprovati. Restano documentati: qualunque programma locale può chiedere il token della console di sviluppo (non avviarla con `--host`); i campi personalizzati creati a mano restano visibili ai ruoli con `products:view`.

Verifiche in `verifiche/sicurezza-riservatezza-2026-11-12.json`: jest 100/100, 67 test `node --test`, typecheck 0 errori, prove sul database vero e prove end-to-end del pannello 18/18 e 32/32. Non provati Windows, un utente reale senza permesso sui margini e il rinnovo verso un servizio esterno reale.

## 12 novembre 2026 — Salvataggi atomici, blocco 3 parte A (versione modificata da satria64)

Quinta proposta di satria64 (ramo `salvataggi-atomici-magazzino`, sopra `sicurezza-riservatezza`), autorizzata da Reda Zahloul nella issue #1 e in attesa di revisione. Il blocco 3 è diviso in due: la parte A non richiede decisioni di gestione; la parte B (conflitti, movimenti di scorte, in arrivo e riordino) dipende dalle risposte del titolare alle domande inviate il 12 novembre.

- **Salvataggio «tutto o niente».** Prima la creazione dal pannello eseguiva fino a quattro workflow separati e la modifica tre: un errore a metà lasciava prodotti senza scheda Ishtar (invisibili nel pannello e con lo SKU occupato) o prezzo nuovo con scorte vecchie. Ora due workflow unici in `src/workflows/catalogo/salvataggio-prodotto.ts`. La compensazione di `updateProductsWorkflow` non ripristina metadati e categorie: un passo dedicato fotografa il prodotto e lo riscrive se il salvataggio viene annullato (`ripristino.ts`). L'esito distingue annullato e «a metà» (`esito.ts`).
- **Lucchetto.** Modifiche dello stesso prodotto e creazioni dello stesso SKU passano una alla volta; anche il primo deposito di un'azienda.
- **Campi obbligatori aggiunti dopo.** Richiesti alla creazione, entrando nella categoria del campo o svuotando un valore: scorte, prezzo e stato dei prodotti esistenti si salvano.
- **Campi nativi.** Stato, categoria, materiale e genere letti dai campi del prodotto: il pannello non annulla più le modifiche della console.
- **Scorte e offerta.** Scritte solo se cambiano; livello di magazzino creato nello stesso salvataggio; più depositi o nessuna voce di magazzino danno un errore esplicito; nessun prezzo di 0 € al posto di uno assente.

La scheda prodotto conserva i valori che non sa mostrare (scelta tolta dall'elenco, colore mai scelto, numero non valido, genere vuoto) e uno SKU già usato da una voce di magazzino viene rifiutato prima di creare.

Verifiche in `verifiche/salvataggi-atomici-2026-11-12.json`: workflow di comprensione a cinque lettori e revisione avversariale a otto agenti (31 rilievi confermati, quelli di questa parte corretti); jest 131/131, 69 test node, typecheck 0 errori; guasti provocati sul database vero; prove end-to-end 18/18, 32/32 e 8/8; catalogo identico a quello di partenza. Limiti noti, rimandati alla parte B: una copia vecchia del pannello può ancora riscrivere campi cambiati altrove; scorte come valore assoluto senza storico; in arrivo e riordino nei metadati.

## 13 novembre 2026 — Conflitti e movimenti di scorte, blocco 3 parte B (versione modificata da satria64)

Sesta proposta di satria64 (ramo `conflitti-movimenti`, sopra `salvataggi-atomici-magazzino`), autorizzata da Reda Zahloul nella issue #1 e in attesa di revisione. Applica le otto scelte proposte al titolare il 12 novembre, rimaste senza risposta e quindi applicate come annunciato.

- **Conflitti.** Il pannello invia solo i campi cambiati, ciascuno con il valore di partenza: un valore cambiato altrove (console, altra finestra) non viene riscritto; il pannello lo dice con il valore attuale e ricarica il catalogo. Una finestra con il codice di prima riceve l'invito a ricaricare la pagina.
- **Scorte.** +/−, «Ricevi» e «Ordina»/«Pour» sono variazioni con un id, sommate sotto il lucchetto della voce di magazzino (lo stesso di evasioni e resi) e mai contate due volte; la quantità della scheda e del CSV è un conteggio valido solo se le scorte sono ancora quelle lette. Storico del Magazzino firmato con l'email. Con più depositi le scorte si cambiano dal Magazzino.
- **In arrivo e riordino** nel magazzino vero: unità in arrivo del livello e soglia di sicurezza (voce, azienda, 5).

- **Dopo l'unione:** eseguire una volta, da `backend/piattaforma/packages/api`, `npx medusa exec ./src/scripts/pulisci-metadati-ishtar.ts controlla` e poi lo stesso comando senza `controlla`: oltre alla pulizia della quarta proposta sposta «In arrivo» e «Riordino» nel magazzino. Usa lo stesso lucchetto del pannello e si può rieseguire senza effetti.

Verifiche in `verifiche/conflitti-movimenti-2026-11-13.json`: revisione avversariale a otto agenti (22 rilievi confermati, corretti o motivati); jest 190/190, 80 test node, typecheck 0 errori; prove sul database vero (guasto provocato, concorrenza con le evasioni, secondo deposito, giacenza negativa, migrazione); prove end-to-end 18/18, 32/32, 8/8 e 20/20 con due finestre vere; database ripristinato dal backup. Restano fuori, per scelta: finestra varianti della console e correzioni del Magazzino (scorte ancora come valore assoluto) e collegamento al canale di vendita.


## 13 novembre 2026 — Scorte della console e del Magazzino delle aziende (versione modificata da satria64, PR #8)

Settima proposta di satria64 (ramo `scorte-console-magazzino`, sopra il main che contiene le PR #2–#7), autorizzata da Reda Zahloul nella issue #1. È l'ultima parte del blocco 3, la scelta 7 del 12 novembre: le stesse regole del pannello valgono ora anche per la console. L'inventario sul telefono resta di Reda; queste regole stanno nel server, quindi valgono anche per un'app che usi le stesse API.

- **Finestra varianti della console.** Manda per ogni campo il valore da cui si è aperta: si scrive solo ciò che è cambiato e solo se il valore attuale è ancora quello (altrimenti 412 con il valore attuale e l'azienda). La quantità è un conteggio sotto il lucchetto della voce di magazzino, firmato nello storico del Magazzino; variante, prezzi e scorte in un solo workflow con il lucchetto del prodotto. Con un conflitto la finestra resta aperta con il valore attuale; una giacenza sotto zero non la blocca.
- **Magazzino delle aziende.** «Change» è una variazione con un id, sommata sotto il lucchetto; «New quantity» e conteggio valgono solo se la giacenza è ancora quella mostrata. Il conteggio è «tutto o niente»: una riga cambiata mentre si contava resta segnata da ricontare.
- **Altro.** Primo deposito di un'azienda sotto il suo lucchetto; metadati delle offerte scritti per chiave; un salvataggio rimasto a metà elenca nel log le voci da sistemare.
- **Console con il codice di prima:** le finestre varianti, correzione e conteggio rispondono con l'invito a ricaricare la pagina.

Verifiche in `verifiche/scorte-console-magazzino-2026-11-13.json`: revisione avversariale a otto agenti (19 rilievi confermati, 12 distinti: 11 corretti, 1 rimandato); jest 233/233, 80 test node, typecheck di API e console 0 errori; 30/30 prove con le rotte vere; prove end-to-end nella console 6/6 e 7/7 e nel pannello 18/18, 32/32, 8/8 e 20/20; database ripristinato dal backup. Prossimo passo possibile: le schede prodotto della console (dell'azienda e del titolare) mandano ancora tutti i valori e possono riscrivere testi o prezzi cambiati altrove (difetto che c'era già).

## 13 novembre 2026 — Casella dei clienti, tappa 1 del CRM (versione modificata da satria64)

Ottava proposta di satria64 (ramo `crm-tappa1`, sopra il main con le PR #2–#8), autorizzata da Reda Zahloul nella issue #1. Risponde alla richiesta del 13 novembre: una sola casella per i messaggi dei clienti, da tutte le piattaforme. Progetto e piano: `piani di implementazione/02 Roadmap/CRM omnicanale - progetto.md` e `CRM omnicanale - piano tappa 1.md`.

- **Ricognizione.** Oggi nessun canale riceve messaggi: i connettori salvano le credenziali e fanno una prova; la «chat» della versione 2 è l'assistenza fra staff e aziende; il modulo connettori della v1 è già il migliore. TikTok resta fuori: l'API dei messaggi non è disponibile per gli account europei.
- **Casella nel backend.** Modulo nuovo `conversazioni` (contatti per canale, conversazioni, messaggi, risposte rapide), rotte `/admin/conversazioni` e `/admin/risposte-rapide`, permesso «Customer messages» dato all'operatore degli ordini.
- **Telegram.** Il bot collegato in Connettori › Telegram è il bot della casella: le sue chat private si leggono ogni minuto e le risposte partono dall'API.
- **Regole.** Un messaggio non si registra due volte; una risposta non parte mai due volte (un esito incerto non si rimanda); una pagina rimasta indietro non nasconde i messaggi nuovi; il token del bot non compare mai in errori o log.
- **Dopo l'unione:** `node infra/migra.mjs` da `backend/` crea le tabelle del modulo.

Verifiche in `verifiche/crm-tappa1-2026-11-13.json`: revisione avversariale a otto agenti (27 rilievi confermati, 18 distinti, tutti corretti); jest 268/268, 80 test node, typecheck 0 errori; 25/25 prove dal vivo con un Telegram finto; job provato contro il vero Telegram con un token finto; permessi provati con utenti veri; pannello senza regressioni; database ripristinato dal backup. Prossimo: tappa 2, la pagina «Chats» nel primo pannello con la scheda cliente.

## 13 novembre 2026 — Pagina «Chats», tappa 2 del CRM (versione modificata da satria64)

Nona proposta di satria64 (ramo `crm-tappa2`, sopra il main con le PR #2–#9), autorizzata da Reda Zahloul nella issue #1. Porta la casella dei clienti della tappa 1 nel primo pannello. Piano: `piani di implementazione/02 Roadmap/CRM omnicanale - piano tappa 2.md`.

- **Pagina «Chats».** Voce del menu dopo «Customers» con il numero delle conversazioni da leggere; schede Open e Closed; elenco con ricerca e canale; conversazione con lo stato di ogni risposta, risposte rapide (inseriscono, non inviano), chiusura e riapertura; scheda del cliente con ordini, speso e ordini recenti (colonna sugli schermi larghi, cassetto sugli altri); collegamento del contatto al cliente solo dopo una conferma con nome ed email.
- **Come è fatta.** Componente React scritto con il runtime e i componenti del kit originale (testata, schede, card, chip, pill, avatar, cassetto, finestre), classi nuove `chat-*` con i soli token del pannello; ritocchi minimi ai bundle (voce del router e delle schede nel kit; pagina, menu, titolo e badge nel bundle principale). La logica sta in moduli senza DOM provati con `node --test` (`chat/casella.mjs`, `chat/api.mjs`, `chat/controllo.mjs`).
- **Ponte locale e backend.** Solo i percorsi della casella, con id riconosciuti dal prefisso e parametri ricodificati; DELETE per le risposte rapide; il server del pannello non si lascia mostrare in cornici di altri siti e le risposte del ponte non restano nella cache del browser. La vista dei messaggi porta `id_client` (l'id della risposta dato dal pannello) e segue l'ordine di arrivo nella casella, lo stesso con cui si contano i messaggi nuovi; gli ordini recenti del cliente sono ordinati per data.
- **Regole.** Una risposta non parte mai due volte (stesso id in ogni tentativo; «Send again» solo dopo conferma) e non sparisce in silenzio («Not sent yet» con «Retry»); «letta» solo con la pagina visibile e in primo piano; i dati veri restano in memoria, mai nello stato dimostrativo del browser.
- **Dopo l'unione:** nessuna migrazione; riavviare Ishtar Lab (il ponte nuovo si carica all'avvio del pannello).

Verifiche in `verifiche/crm-tappa2-2026-11-13.json`: revisione avversariale a otto agenti (27 rilievi confermati, 21 distinti, tutti corretti, più 6 punti piccoli lasciati fuori dai revisori); jest 272/272, 123 test node, ponte 15/15; prova nel browser 67/67 con un Telegram finto (risposte singole anche con doppio clic e Telegram lento, esiti 500 e 403, API spenta durante l'invio, chiusura da una pagina rimasta indietro, collegamento del cliente con i suoi ordini, testi ostili, telefono, pagina nascosta, 30 pagine e schede del pannello); pannello senza regressioni 18/18, 32/32, 8/8 e 20/20; database ripristinato dal backup. Prossimo: tappa 3, l'email (serve una casella di prova con IMAP).

## 13 novembre 2026 — Email nella casella dei clienti, tappa 3 del CRM (versione modificata da satria64)

Decima proposta di satria64 (ramo `crm-tappa3`, sopra il main con le PR #2–#10), autorizzata da Reda Zahloul nella issue #1. Porta l'email del negozio nella casella dei clienti e nella pagina «Chats». Piano: `piani di implementazione/02 Roadmap/CRM omnicanale - piano tappa 3.md`.

- **Connettore «Shop mailbox».** Indirizzo, nome del mittente, utente e password (anche una password per app), server IMAP (porta 993, SSL) e SMTP (465 SSL o 587 STARTTLS), più un campo facoltativo per la verifica dei mittenti. La prova entra nella Posta in arrivo in sola lettura e fa il login SMTP senza inviare nulla. Solo server pubblici, certificati sempre verificati, collegamento all'indirizzo verificato; errori con testi fissi e registri di imapflow e nodemailer spenti. Cambiare server, porte, utente o indirizzo richiede di riscrivere la password (la regola vale anche per il sito di WooCommerce).
- **Lettura.** Ogni minuto e in sola lettura (EXAMINE e BODY.PEEK: le email restano «non lette» nella posta). Il primo collegamento non importa la posta già presente; se il server rinumera la casella si rileggono le email da ieri, senza doppioni. Al massimo 50 email e circa 25 MB per giro; oltre 10 MB si registrano mittente e oggetto con un segnaposto, e così un'email che il server non riesce a dare. Testo nuovo senza la citazione, HTML mai mostrato (solo il testo), allegati come «[Attachment: nome, dimensione]». Risposte automatiche, newsletter e rapporti dei server non aprono conversazioni; un rimbalzo vero («Action: failed») segna la nostra risposta come non consegnata e riapre la conversazione, anche se chiusa.
- **Risposte.** Nello stesso filo (In-Reply-To, References, un solo «Re:») e sempre all'indirizzo da cui il cliente ha scritto: un Reply-To diverso si mostra come avviso e non si usa. Mai due volte: il Message-ID nasce dall'id della risposta; se la connessione cade dopo il contenuto la risposta resta «Not confirmed» e si rimanda solo come nuova, dopo una conferma. Un rifiuto passeggero del server non spegne la casella.
- **Pagina «Chats».** Riga «Subject: Re: …» sopra la casella di scrittura, avviso Reply-To, testo citato a richiesta («Show quoted text»), avviso sulle email che non passano la verifica DMARC; nella scheda la proposta «This email address belongs to …» quando un solo cliente ha lo stesso indirizzo, con una conferma che dice se il dominio del mittente è verificato. Nelle chat email Invio va a capo: si invia con «Send» o con Ctrl/Cmd + Invio. Ritocchi: menu dei canali intero sul telefono, «Send» alto quanto la casella di scrittura.
- **Email ostili.** Testi elaborati in tempo lineare e con limiti, senza caratteri NUL né surrogati spaiati; un'email che il database rifiuta diventa un segnaposto invece di fermare la lettura; un'email che non passa DMARC non cambia nome del contatto, oggetto né filo della risposta.
- **Librerie nuove** (licenze nella PR, avvisi di terze parti invariati): imapflow 2.11.0 (MIT) e postal-mime 4.2.1 (MIT-0); nodemailer passa a 10.5.0 (MIT-0), anche per gli inviti della console.
- **Dopo l'unione:** da `backend/piattaforma` `bun install` (librerie nuove), poi da `backend/` `node infra/migra.mjs` (tabella dei cursori e dettagli dei messaggi); riavviare Ishtar Lab. La casella si collega dalla console, Connectors → Shop mailbox.
- **Limiti.** Outlook, Hotmail e Microsoft 365 accettano solo OAuth: non ancora. Nessuna copia nella cartella «Inviata» per i fornitori diversi da Gmail e Microsoft (che la salvano da soli). Una conversazione per contatto, come Telegram.

Verifiche in `verifiche/crm-tappa3-2026-11-13.json`: revisione avversariale a otto agenti (32 rilievi confermati, 23 distinti: i 2 critici e gli 8 importanti corretti con test che fallivano prima, 10 minori rimandati e annotati nel piano); jest 365/365, 131 test node, typecheck 0 errori, mutazioni dei test tutte prese; prova nel browser 58/58 con un server IMAP finto, Mailpit e un ponte SMTP che taglia la connessione; Chats con Telegram 67/67; pannello 18/18, 32/32, 8/8 e 20/20; console 7/7 con l'invito su nodemailer 10; database ripristinato dal backup. Manca la prova con una casella vera (quella di prova di Marco).

## 14 novembre 2026 — Chat del sito, tappa 4 del CRM (versione modificata da satria64)

Undicesima proposta di satria64 (ramo `crm-tappa4`, sopra il main con le PR #2–#11), autorizzata da Reda Zahloul nella issue #1. Porta nella casella dei clienti i messaggi che i visitatori scrivono sul sito del negozio. Piano: `piani di implementazione/02 Roadmap/CRM omnicanale - piano tappa 4.md`; guida per Reda e per chi gestisce il sito: `chat-sito/GUIDA.md`.

- **Casella su Supabase** (`chat-sito/casella`). Un progetto Supabase usato solo per la chat: tabelle nello schema privato `chat`, mai esposto; si entra solo da funzioni. Quelle del visitatore (utente anonimo, con il captcha Turnstile) scrivono, leggono la propria conversazione e salvano nome ed email; quelle del negozio (chiave segreta) prelevano, confermano, rispondono, verificano e puliscono. Limiti: 20 messaggi in 10 minuti e 200 al giorno per visitatore, 4000 caratteri, 10 cambi di nome o email all'ora, casella piena a 5000 messaggi non importati; un solo lettore alla volta. 60 prove pgTAP sulla Supabase locale della CLI.
- **Connettore «Site chat».** Project URL (solo `https://<rif>.supabase.co`; cambiarlo chiede di riscrivere la chiave), chiave segreta (quella pubblicabile è rifiutata) e nome che firma le risposte. La prova legge la versione dell'SQL della chat, con testi fissi per chiave rifiutata, SQL mancante o diverso, indirizzo non valido e casella irraggiungibile; la chiave non segue mai un reindirizzamento e non compare in errori o registri.
- **Lettura.** Ogni minuto dieci prelievi a cinque secondi: i messaggi entrano in Chats in pochi secondi e il widget dice «online». Si conferma solo dopo la registrazione: una caduta in mezzo fa rileggere, senza doppioni. Lettore unico con un identificativo salvato nel database: un secondo Ishtar Lab sulla stessa casella mette il connettore in errore invece di dividersi i messaggi in silenzio. Nome ed email lasciati dopo l'importazione arrivano lo stesso: l'ultimo messaggio del visitatore torna da importare e aggiorna il contatto.
- **Risposte.** Con lo stesso id del pannello la casella scrive una risposta una volta sola: un nuovo tentativo non la duplica mai. Senza una risposta chiara della casella è «incerta» e il job la cerca da solo: ritrovata diventa «Sent», non ritrovata dopo due minuti «Not sent» con Retry, e la chat torna fra quelle aperte (anche se era chiusa) con un segno da leggere.
- **Pagina «Chats».** «Visitor XXXX» per chi non lascia il nome; nome ed email segnati «typed by the visitor, not verified», senza proposta di cliente; pagina d'origine sotto il primo messaggio e quando cambia; una risposta incerta dice «Not confirmed yet: checking with the site chat…», senza «Send again».
- **Widget** (`chat-sito/widget/dist/ishtar-chat.js`, 141 KB, 36 KB compressi). Un file solo, configurato con gli attributi data- dello script: progetto, chiave pubblicabile, Turnstile, lingua (it/en), «ricorda» ed email del negozio. Shadow DOM, testo mai come HTML, funziona con CSP rigorose e temi aggressivi; ogni richiesta ha un tempo massimo. Nessuna richiesta e niente salvato nel browser prima di aprire la chat; Turnstile e accesso anonimo solo al primo invio; la conversazione vale nella scheda o, se il visitatore lo sceglie, sul dispositivo. Stati Invio, Inviato, Consegnato, Non inviato con Riprova sullo stesso id; negozio online, assente o non raggiungibile (con l'email); tastiera, 320 px e zoom al 200%.
- **Librerie nuove** (licenze nella PR, avvisi di terze parti invariati): `@supabase/supabase-js` 2.118.0 (MIT) solo dentro il widget, di cui si usa solo AuthClient (con i pacchetti di Supabase, `@supabase/phoenix` e `iceberg-js` MIT e `tslib` 0BSD: avvisi in testa al file); la CLI di Supabase 2.122.0 solo per le prove locali.
- **Dopo l'unione:** niente da migrare in Ishtar Lab; riavviarlo per il job nuovo. Per usare la chat serve il progetto Supabase di Reda con Turnstile (passi in `chat-sito/GUIDA.md`), poi il connettore dalla console (Connectors → Site chat) e lo script nel sito.
- **Limiti.** Letture a intervalli, non in tempo reale; il nome del negozio nella finestra è un testo fisso; niente allegati; conservazione e informativa da decidere con Reda (bozze nella guida); il piano gratuito di Supabase va in pausa dopo una settimana di poca attività.

Verifiche in `verifiche/crm-tappa4-2026-11-14.json`: revisione avversariale a otto agenti (27 rilievi, 26 confermati: i 6 importanti e i minori che pesavano corretti con test che fallivano prima, 7 minori rimandati e annotati nel piano); jest 412/412, 148 test node, pgTAP 60/60, typecheck 0 errori, mutazioni dei test tutte prese; contratto casella finta ↔ Supabase locale 35/35; prova completa nel browser 67/67 (negozio finto con CSP rigorosa e CSS aggressivo, Turnstile di prova, ponte che taglia le risposte, API fermata e riavviata), che ha trovato tre difetti veri, corretti; Chats con Telegram 67/67, email 58/58, pannello 18/18, 32/32, 8/8 e 20/20, console 7/7; database ripristinato dal backup. Manca la prova sul progetto Supabase vero di Reda.

## 12 novembre 2026 — Primo avvio locale isolato della versione 2

Su richiesta dell'utente di vedere la seconda app, installate 1.372 dipendenze dal lockfile con lifecycle script disabilitati. Preparata nuova istanza `ishtar-lab-v2-redx`, configurazioni e credenziali nuove esclusivamente locali; nessun env o DB copiato dall'originale. Compose locale in `versione 2/.runtime/compose.locale.yaml`, volumi `ishtar_lab_v2_redx_postgres`, `ishtar_lab_v2_redx_redis`, `ishtar_lab_v2_redx_storage` e rete dedicata. Nessuna modifica dei vecchi servizi.

Porte v2: console 5383, API 9383, PostgreSQL 55830, Redis 56830, S3 59830/59831, email 58830/SMTP 51830. Migrazioni nel nuovo DB `ishtar_lab_v2_redx` completate, creato soltanto proprietario locale e bucket privato `ishtar-v2-assets`. Nessun seed storico o prodotto demo importato; conteggio prodotti 0. Un tentativo di applicare la vecchia policy S3 pubblica è stato respinto dal controllo automatico; inizializzatore sostituito con creazione del solo bucket privato. La lettura pubblica delle foto non è attivata.

API e console avviate come processi separati e nascosti, con PID/log in .runtime. Vite usa `piattaforma/apps/console/vite.locale.config.ts`, l'env locale punta a 9383; il file originale vite.config.ts è conservato. Aggiunto script proprietario `src/scripts/prepara-proprietario-v2.ts` con guard sull'identità nuova. Nessuna sostituzione del codice applicativo del primo pannello.

Avvio successivo sulla copia già configurata: doppio clic su `Avvia Ishtar Lab versione 2.bat` nella radice redx, oppure `powershell -NoProfile -ExecutionPolicy Bypass -File avvia-locale-v2.ps1` dalla cartella versione 2. Non usare avvia.ps1/ferma.ps1 storici. Questo launcher locale non è un bootstrap completo per un altro PC né un aggiornamento della release GitHub.

Verificato: console e API v2 HTTP 200, accesso proprietario riuscito, dashboard Overview visibile nel browser su http://127.0.0.1:5383/ e prodotti 0. Primo pannello 4273 e API 9273 ancora HTTP 200. Nessuna modifica commerciale o account/provider reale. Rapporto locale `verifiche/avvio-versione2-2026-11-12.json` nella radice redx.

Limiti: nessun flusso commerciale completo provato. I log originali della v2 segnalano cache in memoria/fallback redisUrl anche se i provider Redis dedicati si collegano: non dichiarare risolta questa configurazione. Foto private richiedono un flusso di lettura autorizzato prima dell'uso reale. Per ora l'utente sta visionando un archivio nuovo vuoto. Nuovi file/configurazioni di avvio e memoria locale non caricati su GitHub in questa richiesta.

## 12 novembre 2026 — Permesso scritto al collaboratore satria64

Su istruzione esplicita del titolare pubblicata e riletta sulla issue #1 l'autorizzazione a satria64 per correggere i problemi individuati (RustFS, avvio Linux/macOS, preparazione/documentazione, dati demo e CSV), con fork pubblico e pull request da revisionare prima dell'integrazione. Commento dall'account reda10nafil: https://github.com/reda10nafil/ishtar-lab/issues/1#issuecomment-6822964299 .

Condizione esplicita: licenza Ishtar, titolarita di Reda Zahloul e avvisi/licenze terzi invariati. Comunicata la possibilita di valutare in futuro il suo nome nella licenza come riconoscimento del contributo; nessuna modifica della licenza o della titolarita attuata ora. Testo esatto e stato in licensing/AUTORIZZAZIONE-satria64-2026-11-12.md. Nessun invito, accesso di scrittura, merge o approvazione PR effettuato.

## 21 novembre 2026 — Aggiornamento locale al main e avvio completo

Su richiesta dell'utente confrontato il repository locale `backend/` con `reda10nafil/ishtar-lab`. Main avanzato dallo snapshot consegnato `77ad2d5` al commit remoto `c7020bfc433c573d55f87d981e73f5c6bbcf53d8` (PR #12 inclusa). Il messaggio Telegram documenta le PR #9–#12: CRM Telegram e pagina Chats, collegamento email, widget chat sito su Supabase; oltre agli aggiornamenti precedenti di inventario/magazzino. Il repository upstream è in `backend/backend/` e gli adattamenti locali/runtime sono conservati nei percorsi di overlay già presenti. Prima del riallineamento è stato creato il branch di recupero `codex/pre-update-2026-11-21` e uno stash `pre-update local overlay 2026-11-21`; non eliminare lo stash né assumere che il working tree sia pulito.

Aggiornato il runtime locale dipendenze con `bun install --frozen-lockfile --ignore-scripts`; lifecycle scripts disabilitati. Eseguite le migrazioni (`node infra/runtime.mjs migrate`): incluse le tabelle conversazioni. Verificata prima in modalità `controlla` e poi eseguita la pulizia richiesta nel messaggio Telegram; il controllo riportava 82 prodotti, backup DB conservato in `.codex-update/ishtar-pre-clean.dump`, esito finale: 82 record metadati ripuliti. Nessun prodotto demo ricaricato o sostituito.

Avviati in Docker soltanto i servizi isolati `ishtar-lab-redx`: PostgreSQL 55730, Redis 56730, storage 59730/59731, Mailpit 51730/58730; stato healthy/Up al controllo. Avviata l'API locale su `http://127.0.0.1:9273` e il primo pannello su `http://127.0.0.1:4273/ishtar-lab/#/home`, aperto in Chrome. Per rendere disponibile il CRM dal pannello originale è stato esteso `catalog_bridge.py` con un allowlist di rotte CRM, metodi, filtri, limiti e dimensioni body; non è un proxy generico. La home è stata osservata nel browser e le richieste iniziali catalogo/conversazioni hanno risposto 200 secondo il log del pannello. La verifica visiva della pagina Chats resta da completare se non appare nel browser.

Limiti: non eseguiti test di repository/build completi in questa sessione. Non sono stati collegati bot Telegram, casella email, progetto Supabase/Turnstile o dominio: il CRM è predisposto nel codice ma senza connettori live non riceve messaggi esterni. Non sono state inviate risposte. Backend e pannello sono lasciati avviati. Per riavvio usare le istruzioni del runtime isolato sopra, non i launcher storici.

Verifica conclusiva del 21 novembre: health API risponde HTTP 200 dal contesto autorizzato; log backend conferma richieste ripetute `GET /admin/conversazioni` e `GET /admin/risposte-rapide` con HTTP 200 mentre la pagina Chats era aperta. La pagina Chats è stata verificata visivamente: nessuna conversazione esistente; nessun messaggio inviato. Il timeout iniziale dei controlli HTTP dal contesto non autorizzato era una limitazione d'accesso locale, non un guasto persistente dell'API.

## 21 novembre 2026 — Connettori v2 nella prima UI

Integrata nella pagina originale `#/apps` la sezione Apps & connectors della console v2, mantenendo navigazione e stile della v1. La pagina usa le API connettori esistenti: 20 servizi restituiti dall'API, nove categorie, viste Collegate/Esplora, ricerca, dettagli, campi dinamici, segreti mascherati e cifrati server-side, salvataggio, test, OAuth, documentazione e disconnessione. Riutilizzati 18 marchi della console v2 con fonti conservate in `frontend/ishtar-lab/connettori/loghi/FONTI.md`.

Esteso `catalog_bridge.py` con allowlist limitata a `GET /api/connectors`, `POST/DELETE /api/connectors/:id`, `POST /api/connectors/:id/test` e `/login`. Il callback OAuth legge l'impostazione locale `CONNECTORS_RETURN_URL`, salvata nel `.env` ignorato da Git; la configurazione precedente è in `backend/.runtime/backup-configurazione/`. Nessun segreto è riportato nella memoria. Pannello e API riavviati dopo aver verificato che i processi sulle porte 4273 e 9273 appartenessero alle istanze redx.

Verifiche: sintassi Python/JavaScript, GET del ponte HTTP 200 con 20 servizi e controllo browser della pagina e del modale Instagram, inclusi campi e redirect OAuth. Nessuna credenziale inserita, OAuth avviato o collegamento/disconnessione/test verso account reali. Salvare o testare l'accesso non realizza da sé import ordini, pubblicazione social, fatturazione o report GSC/GA4; i flussi di utilizzo restano nel backlog.

Verifica conclusiva del 21 novembre: health API risponde HTTP 200 dal contesto autorizzato; log backend conferma richieste ripetute `GET /admin/conversazioni` e `GET /admin/risposte-rapide` con HTTP 200 mentre la pagina Chats era aperta. La pagina Chats è stata verificata visivamente: nessuna conversazione esistente; nessun messaggio inviato. Il timeout iniziale dei controlli HTTP dal contesto non autorizzato era una limitazione d'accesso locale, non un guasto persistente dell'API.

## 21 novembre 2026 — Ricognizione dei collegamenti mancanti e roadmap end-to-end

Su richiesta dell'utente letti il vault dei piani, lo stato effettivo di backend/UI e il catalogo connettori aggiornato. Creato `piani di implementazione/02 Roadmap/Piano collegamento end-to-end.md` come piano trasversale: spiega la distanza fra demo e uso reale, il flusso dei dati e otto fasi da backup e fonti autorevoli fino a sito, clienti/commercianti, CRM, GSC/GA4/Merchant Center, vendita, report e marketing. I criteri provider correnti sono collegati a documentazione ufficiale; ricontrollarli quando si implementa.

Aggiornati indice del vault, stato funzioni, architettura, roadmap per fasi, piani Siti/Analisi/Clienti, backlog Markdown/CSV e AGENTS. Il backlog resta esplicito: 107 interventi originari + 16 INT trasversali (123 totali); i nuovi riferimenti nei piani di categoria rimandano agli stessi INT e non duplicano conteggi.

Diagnosi: catalogo e Chats hanno collegamenti locali; Chats non ha canali reali configurati e la casella è vuota. Clienti, contatti/commercianti, dashboard, analytics, ordini/cassa, vetrina e marketing del primo pannello sono in parte demo; test di credenziali non significa sync. Nessuna piattaforma/domino del negozio, sorgente contatti, sistema autorevole o account GSC/GA4/Merchant Center è stato specificato. Pannello/API sono localhost, dunque webhook/callback pubblici non raggiungono l'istanza attuale. Non sono stati eseguiti import, collegamenti account, invii, test automatici o modifiche al codice applicativo in questo lavoro documentale.

Prossimo passo concreto: chiudere INT-01 (backup e ripristino) e INT-02 (fonti autorevoli), poi decidere piattaforma/dominio del sito e se usare Ishtar solo in locale o su hosting HTTPS. Senza queste scelte non si avvia un sync reale in sicurezza. Credenziali e dati clienti non vanno messi nelle note.

## 21 novembre 2026 — Audit mirato Cloudflare v1

**Stato:** revisione mirata statica e piano implementativo in `piani di implementazione/01 Piani per categoria/Sicurezza Cloudflare.md`. Cloudflare compare nel codice solo per Turnstile della chat del sito; non risultano integrazioni applicative di DNS/proxy, Tunnel, WAF, Access, Pages o Workers. Il launcher della v1 è documentato su loopback. Il progetto Supabase/Cloudflare del negozio e il suo dominio non sono collegati né verificati.

Rilievo condizionale da chiudere prima della chat live: il widget omette il captcha se manca la site key, perciò la registrazione anonima si può chiamare direttamente senza widget. La difesa vincolante deve essere la CAPTCHA protection Turnstile configurata lato Supabase con secret live, da provare in staging. La Supabase locale usa una chiave Turnstile test che accetta sempre, solo per prove; non riutilizzarla in produzione. Ulteriori controlli e aree non osservabili sono elencati nel piano.

La scansione automatica Deep Scan Codex Security è fallita prima dell'analisi: workbench in timeout dopo 300 secondi. Non dichiarare audit completo o esito automatico senza rilievi. Nessun codice, servizio o account esterno modificato; nessuna prova attiva eseguita. Prossimo passo per il deployment: staging con verifica diretta Siteverify/Auth, poi revisione read-only di dashboard Cloudflare, Supabase, hostname e CSP del sito.

## 21 novembre 2026 (sera) — Completamento della v1: dati reali nei moduli

Richiesta dell'utente: implementare tutto ciò che manca secondo i piani, poi recap e consigli dalla A alla Z.

**Fatto e verificato:**
- Backup e ripristino: `tools/backup_ishtar.py` (crea/verifica/elenco/ripristina). La verifica ripristina DB e archivio foto in copie temporanee e le confronta: superata (249 tabelle, 4.987 righe, 82 prodotti, foto servita). Copia dei dati del browser in `backup/browser/` dal ponte (`POST /api/backup/stato-browser`), una al giorno e su richiesta. `backup/` è ignorato da Git e contiene dati privati.
- Backend: rotte della versione 2 portate in `backend/piattaforma/packages/api/src/api/admin/{ordini,cassa,analisi,marketing,negozio-online,evasioni,impostazioni/app,catalogo/collezioni}` + moduli `marketing` e `negozio-online` con migrazioni. Adattate ai salvataggi atomici della v1 (scorte delle evasioni con il workflow `ishtar-scorte`). Typecheck pulito. Copia del codice precedente in `backup/codice/`. Script `src/scripts/prepara-vendita-ishtar.ts` eseguito.
- Pannello: motore `moduli/` (motore.mjs, moduli.js, elenco.mjs, guardie.js, moduli.css) + adattatori clienti, ordini/bozze/resi, sconti/carte regalo, ingrosso, marketing, negozio, sistema. In modalità reale il server è la fonte, le modifiche rifiutate tornano al valore salvato, gli id provvisori delle pagine sono legati agli id del database (`ishtar:alias-id`). Copia della demo in `ishtar:snapshot-demo` (17 elenchi) per tornare alla demo.
- Ponte: `/api/m/<percorso>` generato dai soli `route.ts` esistenti di 18 gruppi e dai loro metodi (94 rotte), parametri in elenco; test `verifiche/test_ponte_moduli.py`.
- Patch minime del bundle, per la sola robustezza: orologio reale in modalità dati reali (kit), fallback per i record demo «lucia» e «coast» (channels). Copie precedenti in `backup/codice/` (il kit originale è anche in `backend/frontend/`).
- Prove: 21 pagine senza errori; creazioni e modifiche dalle pagine originali per clienti, sconti, rivenditori e trattative; vendita in cassa salvata con scorte e dashboard aggiornate; pulizia dei dati di prova. Test: 113 (pannello) + 148 (copia repository) + 4 (ponte) superati.

**Limiti da non dimenticare:**
- Collezioni ancora nel browser: non esistono rotte di scrittura.
- Riquadro visite «Right now» simulato.
- Vendite non nel registro movimenti.
- Carte regalo non sospendibili: spegnerle le annulla, con conferma.
- Bozze, evasione, incasso e resi tradotti ma non provati con dati reali: servono clienti con indirizzo e prodotti pubblicati. Gli 82 DEMO sono in bozza, quindi la cassa non li vende.
- Il clic finale della cassa non si è potuto completare nel browser integrato (finestra non disegnata): provato creando l'ordine come fa la pagina.

**Non fatto:**
- Generazione testi con il connettore Claude: serve aggiungere l'SDK al backend, da concordare.
- Sincronizzazioni con sito, Google e Meta: mancano scelte e account del titolare.
- Allineamento del repository GitHub con queste modifiche.

**Prossimo passo:** leggere `piani di implementazione/02 Roadmap/Dalla A alla Z - completare Ishtar Lab.md`. Prima azione: backup su disco esterno; poi le decisioni del titolare (sito, fonti dati, hosting, account).

### Aggiornamento finale (21 novembre, sera)

- **Backend:** portati i subscriber di marketing; automazione «benvenuto» spenta.
- **Prove ripetute con il database vuoto:**
  - 35 pagine aperte senza errori;
  - andata e ritorno tra demo e dati reali;
  - vendita in cassa con il calcolo del pannello.
- **Correzione:** il primo numero d'ordine non è più «-Infinity».
- **Memoria del progetto:** vault in `_memoria/`, con VAULT-INDEX, Mappa, Continuità, Prossimi passi, Procedure e diario. Il checkpoint di sessione funziona con `--cwd C:/Users/reda_/Desktop/redx`, perché redx è registrato come progetto esterno.
- **Leggere all'avvio:** AGENTS.md, PROJECT.md, CHANGELOG.md, `_memoria/VAULT-INDEX.md` e l'ultimo diario.

## 21 novembre 2026 (notte) — Connettori semplici e import dai negozi

Richiesta del titolare: Shopify, WooCommerce ed e-commerce privato via API; connettori il più semplici possibile, con «Accedi con…» dove si può, per tutti i servizi.

**Decisioni del titolare:** Ishtar solo su questo PC ora, online in HTTPS più avanti; app sviluppatore create una volta con la guida; il sito privato ha API REST documentate (documentazione non ancora ricevuta); **Ishtar Lab prevale** su prodotti, prezzi e scorte.

**Ricerca su fonti ufficiali:** tabella per fornitore nella nota del vault; fonti complete in `piani di implementazione/99 Fonti/Connettori 2026-11-21/`. In locale funzionano i login di Google, TikTok (desktop), Pinterest e Fatture in Cloud (su localhost) e X (solo 127.0.0.1). Meta, LinkedIn e il login Shopify vogliono HTTPS. Shopify in locale usa il token automatico (client credentials, 24 ore, rinnovo da solo). WooCommerce `/wc-auth` non può funzionare in locale: chiave guidata.

**Fatto:**
- Backend:
  - tabella `connector_app` per l'app sviluppatore (cifrata, resta scollegando l'account; in alternativa `CONNECTORS_APP_<ID>_CLIENT_ID/_SECRET` nel `.env`);
  - modi di accesso calcolati dal server (login, automatico, solo online, chiave), guida e «uso» per ogni servizio;
  - Shopify con client credentials e, online, login con HMAC verificato;
  - correzioni dalla ricerca (TikTok PKCE esadecimale, ritorno localhost, token JSON di Fatture in Cloud, Plausible v2, Sendcloud v3, Stripe con chiave ristretta, Resend «solo invio»).
- Modulo `importazioni` con le tabelle `collegamento_esterno`, `lotto_importazione` e `ordine_esterno`:
  - lettori Shopify (GraphQL 2026-10), WooCommerce (REST v3) e API personalizzata (autenticazione, percorsi, paginazione e mappatura configurabili);
  - anteprima e applicazione a pezzi, ripetibile senza doppioni.
- `rete-pubblica.ts` esteso con parametri di pagina, POST e intestazioni di paginazione: i controlli su HTTPS, IP pubblici, redirect e dimensione restano tutti.
- Rotte nuove: `/admin/connectors/:id/app`, `/collega`, `/importa`, `/importa/:lotto`. L'import richiede anche i permessi sui prodotti e sui clienti. Il ponte le inoltra con un allowlist e ha nuovi test.
- Pannello: `connettori/connettori.js` riscritto sul componente esistente, viste in `connettori/viste.mjs`, stili con i token originali. Il bordo vetro dei dialoghi lunghi non scorre più col contenuto.

**Regole dell'import:**
- una variante esterna diventa un prodotto del pannello in bozza;
- una variante senza SKU riceve uno SKU generato;
- se un prodotto esiste già (SKU o legame), si collega e basta: le differenze si mostrano, i valori di Ishtar non si toccano;
- i clienti entrano con newsletter spenta, quindi senza email di benvenuto;
- gli ordini restano record esterni, che non toccano scorte né dashboard.

**Verifiche:**
- Backup `backup/20261121-203818` creato e verificato prima delle migrazioni.
- Test: backend 468, copia repository 148, pannello 118, ponte 7; typecheck pulito.
- Prova sul database con un negozio finto: 11 controlli superati e pulizia completa (`verifiche/import-finto-2026-11-21.json`).
- Rotte provate dal ponte e pagina controllata nel browser, anche a larghezza telefono.

**Non fatto o non provato:**
- Nessun account reale collegato: Shopify, WooCommerce e il sito privato aspettano le credenziali del titolare.
- Ordini importati non ancora visibili nella pagina Ordini.
- Nessuna sincronizzazione automatica né scrittura verso i siti.
- `db:migrate` ha eseguito anche due script Medusa in attesa, `create-super-admin-role` e `migrate-rbac-role-assignments`: dopo, accesso e ponte hanno funzionato.

**Rifiniture dopo la revisione:**
- Il token automatico di Shopify si rinnova solo quando serve (verifica e import): un'interruzione di rete non segna più il connettore «da sistemare». Un token ottenuto col login non viene sostituito.
- `confermato: false` (avviso «da verificare al primo collegamento») per Shopify, Stripe, WhatsApp, TikTok e API personalizzata.
- Campi GraphQL di Shopify controllati sulla documentazione 2026-10. Gli errori GraphQL vanno nel log del server, solo codici e messaggi dello schema.
- Test del giro completo di login: Fatture in Cloud con ritorno su localhost e stato monouso; Shopify con firma HMAC errata.
- `http://localhost:9273/health` raggiungibile dal browser.
- Codegen delle rotte (`.mercur/routes.d.ts`) aggiornato.
- `infra/prova-connettori.mjs` adattato al nuovo `/app`, ma non eseguito (richiede `CONNECTORS_DEMO_URL`).
- Limite noto: la console di supporto (`apps/console`, non usata) cerca ancora `client_id` tra i campi del collegamento.

**Verifica senza account (21/11, notte, su richiesta del titolare: collegherà Shopify e il sito più avanti):**
- **API personalizzata, prova reale** con un'API pubblica di test (DummyJSON, dati finti, nessun account), dal pannello attraverso ponte, backend e protezione di rete:
  - «Salva e verifica» riuscito;
  - anteprima di 194 prodotti, 208 clienti e 208 ordini in 8 secondi;
  - applicazione via HTTP di 3 elementi per tipo: 9 creati senza errori, seconda anteprima tutta «già collegata»;
  - pulizia completa: catalogo di nuovo a 82, nessun cliente di prova, connettore scollegato.
  - Rapporto: `verifiche/prova-reale-api-2026-11-21.json`.
- **Shopify:** le tre query e la prova del collegamento sono validate con il parser GraphQL contro uno schema ricavato dalla documentazione 2026-10 (un campo inventato viene scoperto). Il flusso del token e la lettura sono provati con fetch finte.
- **WooCommerce:** lettura provata con un server finto HTTP vero; la parte di rete è la stessa provata dal vivo con l'API personalizzata.
- **Migliorie nate dalla prova:**
  - nomi dei parametri dell'offset configurabili (es. skip e limit);
  - campo con l'elenco trovato da solo (products, users, carts…);
  - nuovo script `src/scripts/pulisci-import-fonte.ts <fonte> [conferma]`, che toglie solo ciò che un import ha creato.
- Test backend: 474.

**Prossimo passo:** il titolare segue la guida Shopify nella pagina App e connettori e preme «Collega», poi «Importa» per la prima anteprima reale. Per il sito privato serve la documentazione delle API.


## 20 dicembre 2026 — Collezioni nel database e storico della cassa

Richiesta del titolare: lavorare sul punto 6 dei piani («e sulle altre cose»), chiedere al consulente le risposte mancanti invece che a lui, avviare l'«applicazione desktop». Non esiste un'app desktop vera: è stato avviato Ishtar Lab con `Avvia Ishtar Lab.bat`, che ha acceso anche Docker Desktop da spento (avvio a freddo provato solo in parte).

**Fatto:**
- Backup `backup/20261220-224050` creato e verificato (258 tabelle, 82 prodotti).
- Collezioni nel database: rotte di creazione, modifica ed eliminazione in `src/api/admin/catalogo/collezioni/`, permessi `product_collections` e voci del registro. Adattatore `collezioni` in `moduli/sistema.mjs` ora scrivibile e registrato in `elenco.mjs`. In Medusa un prodotto sta in una sola collezione: il server rifiuta il secondo con un messaggio chiaro.
- Runtime del pannello (`moduli/moduli.js`, `motore.mjs`): la rilettura dopo un salvataggio non copre ciò che l'utente ha scritto nel frattempo; un adattatore può rimandare con `RIMANDA`; `unoAllaVolta` spostato nel motore.
- Cassa: `cassa/lib/storico.ts` registra vendite e annulli nello storico del Magazzino come movimenti «già applicati» del workflow `ishtar-scorte` (flag `gia_applicato` in `workflows/catalogo/movimenti.ts`). Lo storico non può far fallire una vendita incassata.
- Corretto il doppio scarico di `conStorico` per ordini con riserva (`ordini/lib/storico-scorte.ts`).

**Verifiche:** test backend 500, pannello 123, ponte 7, copia del repository 148; typecheck pulito. Collezioni provate via ponte (creazione, conflitto, titolo vuoto, eliminazione con e senza prodotti) e nel pannello vero: nome svuotato e riscritto, prodotti, visibilità, riletti dal database e dopo un vero ricaricamento. Dal pannello una collezione sparita dallo stato non viene cancellata: l'eliminazione resta solo nell'API, per un pulsante futuro. Vendita #5 in cassa: giacenza 2 → 1 → 2 con le due voci di storico, nessun avviso nei log; giacenza riportata a 0.

**Residui delle prove (dati demo locali):** ordine di cassa #5 annullato; voci di storico «Sale #5» e due rettifiche +2/−2 sul Portamonete Dolly; voci del registro delle collezioni di prova. Nessuna collezione rimasta.

**Non fatto:** pulsanti di annullo e resi nella scheda ordine (iniezione nel DOM con le classi originali) e aggiornamento GitHub con ramo e pull request: rimandati a una sessione nuova (`piani di implementazione/02 Roadmap/Passaggio di consegne 2026-12-20.md`). Nessuna pagina del pannello mostra ancora `/magazzino/movimenti`. La correzione di `conStorico` non è stata provata con un ordine online riservato sul database.

## 21 dicembre 2026 — Annullo e resi dalla scheda ordine, storico misto, ramo GitHub

Sessione avviata dalla sessione del 20 dicembre, secondo `piani di implementazione/02 Roadmap/Passaggio di consegne 2026-12-20.md`.

**Fatto:**
- Backup `backup/20261220-234507` creato e verificato (258 tabelle, 5631 righe, 82 prodotti, 19 foto) prima di toccare backend e dati.
- Scheda ordine (`frontend/ishtar-lab/moduli/azioni-ordine.mjs` puro e `azioni-ordine.js` per il DOM, avviato da `moduli.js`): pulsanti iniettati nel piè della scheda con le classi originali (`btn btn--ghost`, dialog `il-dialog modal glass`). Compaiono solo in modalità dati reali, con ordini e resi collegati. «Annulla ordine» solo se nessuna preparazione è viva; «Annulla vendita» per la cassa; «Crea reso» solo per righe spedite e non ancora rese, nascosto con un reso aperto. L'annullo chiede conferma e passa dallo stato del pannello (`salvaOra`); il reso usa l'id della riga (`rid`) quando lo stesso prodotto è su due righe.
- Storico delle scorte (`ordini/lib/storico-scorte.ts`, `movimentiEvasione`): se nella stessa preparazione arrivano una riga riservata e una no dello stesso articolo, il cambio già fatto da Medusa entra solo nello storico e il resto diventa un movimento vero. `evasione.ts` scrive i due movimenti nella stessa operazione.
- GitHub: clone pulito in `_pr-github/ishtar-lab`, ramo `feat/annullo-resi-storico-dati-reali` creato dalla base del 12/11 (`77ad2d5`) con il lavoro della copia operativa (21/11 e 20-21/12), poi unito con `origin/main` (`c7020bf`, lavoro di satria64). Conflitti risolti a mano: ponte (`catalog_bridge.py`: struttura `instrada` del collaboratore più moduli, connettori e copia del browser), avvio del pannello (intestazioni di sicurezza del collaboratore più il reindirizzamento `/connettori`), documenti. Esclusi: segreti, `.env` e modelli, `backup/`, DB, log, registri di verifica e foto private, avvio locale della versione 2.

**Verifiche:**
- Pannello vero (dati di prova creati e poi tolti): annullo di un ordine online non preparato (riserva liberata, giacenza invariata); annullo di una vendita in cassa (scorte 9 → 10, voce «Sale #8 voided»); preparazione e spedizione (pulsante di annullo sparito, scorte scalate una volta sola); reso da 1 pezzo con quantità fuori limite rifiutata, approvato e ricevuto (scorte 8 → 9, una voce).
- Caso misto sul database (ordine #9 con una riga senza riserva): preparazione 9 → 6 con le voci −2 (già applicato) e −1 (reale); col codice vecchio sarebbe rimasto 7. Riapertura 6 → 9, riserva ricreata solo per la riga riservata.
- Test sulla copia operativa: backend 505, typecheck pulito, pannello 138, ponte 7. Sul ramo unito: backend 505, typecheck pulito, pannello e prove del collaboratore 279, ponte e consegna 26.
- Database riportato al backup `20261220-234507` con un ripristino su database nuovo, confronto delle 258 tabelle e scambio dei nomi; prima del ripristino lo strumento aveva salvato `backup/20261221-000104` (stato con i dati di prova, verificato).

**Problema trovato:** `python tools/backup_ishtar.py ripristina` fallisce sull'istanza viva (`pg_restore --clean` non riesce a togliere il vincolo ereditato `cat_seller_pkey`). La `verifica` non lo vede perché ripristina in un database vuoto. Finché non è corretto usare `python tools/ripristina_sicuro.py backup/<cartella>` (solo copia operativa, non nel ramo): ripristina in un database nuovo, confronta i conteggi col manifest e scambia i nomi, lasciando il vecchio come `<nome>_prima_ripristino`. Script dei dati di prova usati per le prove: `dati-prova.mjs` nella cartella delle note condivise delle sessioni.

**Ponte e avvio uniti:** nel ramo `catalog_bridge.py` e `avvia_pannello.py` sono la fusione del lavoro del collaboratore (intestazioni di sicurezza, errori in JSON, rinnovo del token) con le nostre rotte. Sono provati solo con i test (`verifiche/test_ponte*.py`, compreso il nuovo `test_ponte_rotte_pannello.py`), non nel pannello vero: la copia operativa usa ancora le versioni precedenti. Il piano «Sicurezza Cloudflare» resta fuori dal ramo pubblico finché il titolare non decide (descrive un punto della chat del sito da chiudere prima di andare online).

**Pubblicato (21/12, con il sì del titolare):** push del ramo e pull request #13 verso main (https://github.com/reda10nafil/ishtar-lab/pull/13); 4 commit, 232 file. Il repository non ha controlli automatici: i test sono quelli elencati sopra, eseguiti nel clone. Il file compilato `kit-BLRx7j0_.js` del ramo è quello della copia operativa: non è stato letto per il blocco della privacy (contiene l'indirizzo email già pubblico); le prove del collaboratore sulla pagina Chats passano.

## 21 dicembre 2026 (notte) — Riferimento esterno: packing board e board dei resi

Sessione autonoma avviata dalla sessione principale mentre il titolare è fuori. Compito: analizzare il pannello di riferimento esterno, completare il piano, implementare le funzioni mancanti una alla volta. Stato e ripartenza in `piani di implementazione/02 Roadmap/Riferimento esterno - avanzamento.md`; analisi e confronto in `Riferimento esterno - schermate da ricostruire.md`.

**Fatto e provato:**
- Analisi dei dieci gruppi del riferimento, scritta con subagenti sul browser integrato (appunti nella cartella delle note della sessione principale, solo descrizioni), e piano completato con confronto, priorità e grafici mancanti.
- **Packing board degli ordini** (pagina Orders › All orders, selettore «Elenco / Packing board»): Da preparare → Preparati → Spediti → Consegnati, passo avanti oppure Preparati → Da preparare, conferma prima di Spediti, cassa esclusa. Trascinamento, tasti freccia, pulsante avanti, menu «Sposta in». Lo stato Flip si cattura prima di togliere lo spostamento, così la scheda parte dal punto di rilascio; un rifiuto del server la riporta indietro con movimento. File: `moduli/board.js` (motore), `vista-board.js` (selettore), `board-ordini.mjs`/`.js`.
- **Board dei resi** (pagina Orders › Returns, selettore «Elenco / Board»): Richiesti → In viaggio → Ricevuti → Rimborsati, solo avanti. Il passo usa la funzione originale della pagina Resi, quindi stessa conferma dell'importo, stesse scorte e stesso ordine rimborsato. Dal menu un reso non ancora ricevuto si annulla. File: `board-resi.mjs`/`.js`.
- **Board dell'ingrosso corretta:** ordine di cattura invertito in `assets/channels-DYxXzfFW.js` (una istruzione; originale in `backup/codice/channels-DYxXzfFW.js.originale-20261221`) e colonna in volo sopra le altre (`moduli.css`).
- Verifiche: pannello 159 test (12 + 9 nuovi), ponte 7; prove nel pannello vero con Playwright (campioni rAF del volo, z-index, database dopo ricaricamento, rifiuti veri e simulati del server, vista mobile). Dati di prova tolti con ripristino sicuro al backup `20261221-004241`. Lo stato con i dati di prova è in `backup/20261221-011129`; il database vecchio resta come `ishtar_lab_redx_prima_ripristino`.

**Da decidere (titolare):** tenere la patch del bundle dell'ingrosso; resi delle vendite al banco (oggi rifiutati da Medusa perché l'articolo non risulta spedito). Prossime funzioni del piano: clienti per spesa e a rischio, recensioni, finanza, fatture, grafici.

### 21 dicembre 2026 (notte, seguito) — Clienti per spesa e a rischio

**Fatto e provato:**
- **Riquadro «Spesa e rischio di abbandono»** nella pagina Customers › Segments, tra le schede dei gruppi e «Where they live» (`moduli/clienti-valore.mjs` logica, `clienti-valore.js` riquadro, classi originali `card`, `chead`, `seg`, `seg-card__bar`, `row-set`, `av`, `pill`). Contiene:
  - segmenti esclusivi: VIP, Abituali, Nuovi, A rischio, Senza ordini, con conteggio, quota dei clienti e quota della spesa;
  - elenco dei clienti da ricontattare per spesa, che apre la scheda originale del cliente;
  - giorni dall'ultimo ordine in fasce, più «Data non registrata» per chi ha solo ordini precedenti senza data.

  Le soglie (VIP 100/200/500/900 €, a rischio dopo 30/45/60/90 giorni; predefinite 200 € e 45 giorni) restano nel browser. Il riquadro non ha pulsanti di invio. Ordini e spesa vengono dalla stessa funzione della tabella People, i rivenditori restano fuori.
- **Ordini dal più vecchio nei dati reali** (`moduli/ordini.mjs`). Cambia il comportamento: il server li dà dal più recente, il pannello originale li vuole dal più vecchio. Prima di questa correzione, nei dati reali «Latest order» in People e l'ultimo ordine nella scheda cliente erano sbagliati, e ricerca e scheda cliente elencavano gli ordini al contrario. Ora sono giusti (provato sul database).
- **Orologio del pannello nei moduli nuovi** (`oraPannello` in `moduli/board.js`, usato da board e riquadro): con i dati reali è l'ora vera, nella demo è quella simulata (30/10/2026).
- **Board più robuste:** il pollice dei selettori è in comune (`allineaPollice`), e la radice della board, o il riquadro, non eredita gli stili d'entrata della vista lasciata. Senza questa correzione il riquadro restava invisibile dopo Segments → cliente → Segments.
- **Verifiche:**
  - test: pannello 167 (7 + 1 nuovi), ponte 7;
  - demo, senza scritture nel database: riquadro, soglie, scheda cliente e vista mobile, più un nuovo giro delle board (selettore, pulsante, trascinamento con conferma, ripiego di `corsiaDi` sotto la colonna);
  - dati reali, con backup `20261221-013416`, tre clienti e tre ordini di prova poi tolti con il ripristino sicuro: numeri uguali a People e alla scheda, ordini dal più recente in tutte le liste, clienti «a rischio» con l'orologio della pagina spostato di 50 giorni.

**Da decidere (titolare):** soglie predefinite; se contare gli ordini non pagati o rimborsati (oggi contano, come nelle schede originali); clienti con soli ordini precedenti senza data, oggi «a rischio».

**Problemi visti:** le card originali «Gone quiet» e «First-timers» sbagliano con lo storico completo dei dati reali; elenco ordini, ricerca e scheda cliente mostrano l'id del database al posto del numero. Il bundle non è stato toccato.

**Prossimo (superato, vedi sotto):** recensioni, poi finanza, fatture e grafici.

### 21 dicembre 2026 (notte, seguito) — Recensioni dei clienti

**Fatto e provato:**
- **Backend:** nuovo modulo `recensioni` (`backend/piattaforma/packages/api/src/modules/recensioni/`, tabella `recensione`, migrazione `Migration20261221010022`), registrato in `medusa-config.ts`. Una recensione ha prodotto, cliente e ordine facoltativi, voto 1-5, titolo, testo, stato (in attesa, pubblicata, nascosta), fonte, «acquisto verificato» calcolato dagli ordini del cliente e risposta del negozio. Un cliente recensisce un prodotto una volta sola (indice unico parziale). Rotte `/admin/recensioni` (elenco con riepilogo, nuova), `/[id]/stato` (pubblica o nascondi, mai di nuovo «in attesa»), `/[id]/risposta` (testo vuoto = togli); niente cancellazione. Permessi `customers` e voci del registro in `src/api/rotte/recensioni.ts`.
- **Pannello:** scheda **Reviews** in Customers, accanto a People e Segments, con contatore delle recensioni da approvare, voce nel menu laterale e nel menu del telefono (`moduli/recensioni.mjs` adattatore e logica, `recensioni.js` vista, classi originali `kpis`, `kpi`, `card`, `chips`, `seg-card__bar`, `pill`). Voto medio, da approvare, voti delle pubblicate (le barre filtrano per stelle), filtri per stato conservati nella sessione, Pubblica / Nascondi / Rispondi, risposta con contatore e Esc. Nella demo 16 recensioni ricavate dagli ordini dimostrativi, modificabili solo nel browser. Ponte: gruppo `recensioni` in `catalog_bridge.py`.
- **Sicurezza dei dati:** con i dati reali un'azione su un elenco non ancora letto dal database non cambia nulla e lo dice; un rifiuto del server riporta la riga com'era. Testi dei clienti sempre come testo.
- **Verifiche:** backend 513 (8 nuovi), typecheck pulito, pannello 172 (5 nuovi), ponte 8. Prove nel pannello vero con Playwright, dati reali con 4 recensioni di prova (rifiuti attesi, HTML come testo, pubblica/nascondi/risposta sul database, rifiuto simulato, lettura bloccata, filtri, registro, navigazione, telefono 390 px), demo senza scritture al server, console pulita. Backup prima del modulo `backup/20261221-014800`; dati di prova tolti ripristinando `backup/20261221-020426` (dopo la migrazione).
- **Attenzione:** un ripristino a un backup precedente al 21/12 ore 02:01 toglie la tabella `recensione` mentre il modulo resta registrato: dopo serve `node backend/infra/runtime.mjs migrate`.
- Corretto anche `clienti-valore.js`: GSAP non anima più elenchi vuoti (avvisi in console col database vuoto).
- Il server del pannello (4273) è stato rilanciato staccato dalla sessione.

**Da decidere (titolare):** da dove arrivano le recensioni (rotta pubblica del negozio online o import); cancellazione definitiva; «acquisto verificato» anche per ordini non pagati; automazione «Review request» (bloccata) e avviso per recensioni nuove; conferma prima di pubblicare.

**Prossimo (superato, vedi sotto):** finanza (conto economico dagli ordini, spese registrate a mano), poi fatture e grafici. Ripartenza da `piani di implementazione/02 Roadmap/Riferimento esterno - avanzamento.md`.

### 21 dicembre 2026 (notte, seguito) — Finanza: conto economico e registro spese

**Fatto e provato:**
- **Backend:** nuovo modulo `spese` (tabella `spesa`, migrazione `Migration20261221015235`), registrato in `medusa-config.ts`. Una spesa ha data, fornitore, categoria (11 da negozio di moda), importo e IVA in centesimi interi, ricevuta sì/no (solo promemoria, nessun file) e nota. Rotte `/admin/spese` (elenco, nuova) e `/admin/spese/:id` (modifica, cancellazione morbida). Permesso nuovo `spese` (view, edit): il proprietario lo ha già, `contabilita` lo vede soltanto.
- **Pannello:** scheda **Finance** in Analytics (`#/analytics/finance`, accanto a Sales, Traffic e Report builder, con voce nei menu). Mostra in una pagina quattro indicatori (incassato, spese, saldo con il confronto sul periodo precedente, da incassare), il conto economico per mese, 3 mesi o 12 mesi, le barre entrate/uscite degli ultimi 12 mesi e il registro delle spese con filtri, modifica e cancellazione nelle finestre originali. File: `moduli/spese.mjs` (adattatore), `finanza.mjs` (conti, funzioni pure), `finanza.js` (vista). La meccanica delle schede aggiunte è ora comune (`moduli/scheda-ospite.js`), usata da Reviews e Finance.
- **Soldi veri dal database:** gli ordini letti dal server portano il loro denaro (`money` in `moduli/ordini.mjs`: totale, incassi e rimborsi con la data). Il conto usa quelli, nel giorno in cui sono avvenuti. Le righe del pannello non bastavano: nei negozi online il prezzo della riga è senza IVA, mentre la spedizione la comprende. Nella demo il conto resta calcolato sulle righe.
- **Niente zeri falsi:** nei dati reali, se ordini, resi o spese non sono stati letti (permesso mancante, server spento), la pagina dice «Conti non ancora disponibili».
- **Demo pulita:** passando alla demo non compaiono più spese o recensioni del database. La copia della demo era stata salvata prima che esistessero questi elenchi.
- **Verifiche:**
  - test: backend 522 (9 nuovi), typecheck pulito, pannello 185 (12 della finanza, 2 nuovi degli ordini: `refundT` e `money`), ponte OK;
  - rotte dal vivo: 12,50 e 0,01 esatti, rifiuti attesi;
  - scenario reale con quattro ordini (non pagato, pagato con reso rimborsato, cassa, annullato) e quattro spese. Ogni cifra coincide con il conto fatto a mano, e la differenza con le analisi di vendita (il pezzo reso) è spiegata. «Mark paid» dalla scheda originale sposta l'importo in incassato;
  - rifiuti 403 simulati su crea, modifica e cancella, e lettura a 500;
  - demo senza scritture al server, telefono a 390 px (anche Reviews), console pulita.
  
  Backup prima del modulo `backup/20261221-024710`. Dati di prova tolti ripristinando `backup/20261221-025430`, preso dopo la migrazione.
- **Attenzione:** un ripristino a un backup precedente al 21/12 ore 02:53 toglie la tabella `spesa`: dopo serve `node backend/infra/runtime.mjs migrate`.

**Da decidere (titolare):**
- regime IVA e prezzi del catalogo con o senza IVA: oggi online e cassa li trattano in modo diverso;
- merce comprata come spesa o come costo del venduto;
- `contabilita` anche con la modifica;
- commissioni dei pagamenti;
- allegati delle ricevute.

**Problemi visti:**
- Analytics › Sales nei dati reali mostra numeri dimostrativi fissi.
- Il pannello mostra totali degli ordini online più bassi del vero, per l'IVA sulle righe.

**Prossimo:** fatture, poi grafici. Ripartenza da `piani di implementazione/02 Roadmap/Riferimento esterno - avanzamento.md`.
