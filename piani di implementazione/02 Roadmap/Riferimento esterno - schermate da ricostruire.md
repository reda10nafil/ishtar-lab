---
title: "Riferimento esterno - schermate da ricostruire"
updated: 2026-12-21
type: piano
tags: [ishtar-lab, roadmap, interfaccia]
---

# Riferimento esterno: schermate da ricostruire

Richiesta del titolare del 21 dicembre 2026. Ha aperto nel browser integrato un pannello dimostrativo di terzi con una struttura simile alla nostra: <https://demo.codeandchill.store/cirrel/#/customers/people>. Alcune funzioni gli piacciono e le vuole anche in Ishtar Lab.

**Regola:** prendiamo spunto da funzioni, flussi e dati. Non copiamo codice, grafica, testi o marchio del sito. Tutto si ricostruisce con struttura, componenti e token originali del primo pannello (`.ai-style-rules.md`), senza pagine sostitutive. Ogni modulo nuovo passa da un adattatore in `frontend/ishtar-lab/moduli/` con test in `verifiche/`.

## Cosa chiede il titolare

- Analizzare le schermate **dalla dashboard alle fatture** e ricostruire ciò che manca o che da noi è fatto peggio.
- **Ordini:** elenco, packing board e dashboard degli ordini.
- **Packing board:** la nostra esiste solo per l'ingrosso e la transizione dell'animazione è fatta male. Studiare come si spostano le schede nel riferimento e correggere la nostra, portandola anche agli ordini normali.
- **Resi e recesso:** una board come la packing board, ma «al contrario», dal cliente al magazzino. Fasi proposte: richiesto → approvato → in viaggio → ricevuto e controllato → rimesso a magazzino o scartato → rimborsato. Le fasi vere vengono dalle rotte `ordini/resi` già presenti (`richiesto`, `approvato`, `ricevuto`, `rimborsato`, `annullato`).
- **Clienti:** elenco filtrabile per chi spende di più e chi spende di meno, segmenti, clienti **a rischio di abbandono**.
- **Recensioni** dei clienti.
- **Finanza:** conto economico, versamenti, spese.
- **Fatture** (invoice).
- **Grafici:** aggiungere quelli che il riferimento ha e noi no, prima annotandoli qui.

## Mappa del riferimento (letta il 21/12 dal menu)

| Sezione | Sottopagine |
|---|---|
| Dashboard | — |
| Orders | All orders, Packing board, Returns |
| Products | Catalog, Stock, Collections |
| Analytics | Sales, Visitors, Checkout funnel |
| Customers | People, Segments, Reviews |
| Finances | Profit & loss, Payouts, Expenses |
| Invoices | — |
| Discounts, Chats, Email, Apps, Settings, Help center | fuori dal primo giro, salvo differenze evidenti |

## Confronto con Ishtar Lab (analisi del 21/12, dieci gruppi)

Appunti completi, uno per gruppo, nella cartella delle note condivise delle sessioni: `side-session-notes/local_8a280ce5-…/riferimento/01-dashboard.md` … `10-fatture.md`. Sono descrizioni a parole, senza codice o testi del sito. I numeri del riferimento cambiano da soli tra una lettura e l'altra (dati simulati): vale la forma, non le cifre.

| Funzione | Riferimento | Ishtar Lab oggi | Da fare | Priorità |
|---|---|---|---|---|
| Packing board | Scheda di Orders, 4 colonne (da imballare, imballati, spediti, consegnati), freccia di avanzamento e trascinamento; nessuna animazione allo spostamento | Board solo per le trattative dell'ingrosso. Difetti trovati nel codice: al rilascio la trasformazione si toglie prima di catturare lo stato Flip (la scheda salta all'origine e poi vola); le colonne «glass» creano un contesto di sovrapposizione, quindi la scheda trascinata passa sotto le colonne a destra | Correggere la board dell'ingrosso; board degli ordini con spostamento fluido dal punto di rilascio | Alta |
| Board dei resi | Elenco, non board: 3 indicatori (resi e quota sugli ordini, rimborsato, motivo principale), barre per motivo | Elenco con filtro aperti/tutti; creazione dalla scheda ordine (21/12); stato vuoto che dice «tutti rimborsati» anche senza resi | Board dal cliente al magazzino con le fasi reali (richiesto, approvato, ricevuto, rimborsato); il rimborso chiede sempre conferma dell'importo | Alta |
| Elenco ordini | Ricerca, canale, periodo 7/30/90 giorni, chip di stato con contatori, selezione multipla con azione di gruppo, totale del filtro | Riquadri in testa, chip, canale, ricerca; niente periodo, niente totale del filtro | Periodo e totale del filtro (dopo le board) | Media |
| Scheda ordine | Pannello laterale con tappe (ordinato, pagato, imballato, spedito, consegnato) | Pannello laterale con azioni; annullo e reso aggiunti il 21/12 | Tappe visibili (facoltativo) | Bassa |
| Clienti per spesa e a rischio | Segmenti esclusivi con soglie: VIP (spesa alta), abituali, nuovi, a rischio (nessun ordine da 45 giorni), ingrosso; quota di spesa per segmento; ordinamento per spesa | Sei segmenti fissi e non esclusivi (a rischio = 30 giorni), nessuna quota, città fisse; elenco limitato a 200 senza avviso | Classifica per spesa (più e meno), segmento a rischio con criterio spiegato e quota di spesa | Alta |
| Recensioni | Scheda di Customers: media, da approvare, istogramma 5→1; filtri tutte/in attesa/pubblicate/nascoste; pubblica, nascondi, rispondi | Assenti | Modello dati, rotte, pagina con moderazione e risposta; niente richieste automatiche ai clienti | Media |
| Finanza | Conto economico (vendite trattenute, spese, commissioni, utile), versamenti, spese con ricevuta | Nessuna pagina finanza | Conto economico dagli ordini reali (ricavi, sconti, rimborsi, spedizioni) + registro spese manuale; commissioni e versamenti «non collegati» finché non c'è un fornitore di pagamenti | Media |
| Fatture | Elenco INV-nnnn, stati bozza/inviata/scaduta/pagata, da incassare, scadute, giorni medi di incasso; nuova fattura con righe libere | Nessun modulo fatture (esiste solo «Packing slip» nella scheda ordine) | Da decidere col titolare: numerazione fiscale, IVA, PDF | Bassa finché il titolare non decide |
| Dashboard | Oggi / 7 giorni / ordini di oggi con confronto; obiettivo del mese con ritmo necessario; coda di imballaggio; scorte basse; vendite per canale; ultimi ordini | Home originale con grafici; mancano «oggi», confronto, vendite per canale, ultimi ordini, coda di imballaggio | Riquadri aggiunti con le classi della Home, dopo le board | Media |
| Prodotti | Stock con punto di riordino per prodotto, copertura in giorni, filtri basso/esaurito; collezioni con unità, ricavo e quota | Punto di riordino 5 per tutti; collezioni vuote | Punto di riordino per prodotto (in seguito) | Bassa |
| Analisi | Vendite con periodo 30g/90g/12m e confronto; visite con mappa di calore giorno×ora; imbuto del checkout a 5 fasi | Vendite fisse a 12 mesi; nessun imbuto; il confronto delle visite c'è già | Periodo selezionabile, scontrino medio; imbuto solo quando arrivano dati veri del negozio online | Media |

### Grafici che il riferimento ha e Ishtar Lab no

| Grafico | Pagina | Tipo | Dati necessari | Fattibile oggi |
|---|---|---|---|---|
| Ricavi per periodo con confronto e selettore 7g/30g/6m/12m | Dashboard, Analisi | Area/linee | Ordini reali | Sì |
| Vendite per canale | Dashboard | Barra impilata con percentuali | Ordini reali (canale) | Sì |
| Resi per motivo | Resi | Barre orizzontali | Resi reali (motivo) | Sì |
| Distribuzione delle stelle | Recensioni | Istogramma 5→1 | Recensioni (nuove) | Dopo le recensioni |
| Quota di spesa per segmento | Clienti | Barre | Ordini e clienti reali | Sì |
| Entrate, uscite e netto per mese | Finanza | Barre raggruppate | Ordini + spese manuali | Dopo il registro spese |
| Spese per categoria | Finanza | Ciambella o barre | Spese manuali | Dopo il registro spese |
| Ordini per giorno e ora | Analisi | Mappa di calore | Ordini reali | Sì |
| Imbuto del checkout | Analisi | Imbuto a 5 fasi | Eventi del negozio online | No (mancano dati) |
| Unità vendute per collezione | Prodotti | Barre | Ordini + collezioni | Sì |

### Problemi nostri visti durante l'analisi (da verificare prima di correggere)

- Home: riquadro «insight» con testo fisso in conflitto con i dati; etichette dell'asse Y ripetute sui valori piccoli; contatori delle visite diversi tra intestazione e riquadro (le visite sono simulate).
- Resi: stato vuoto «tutti rimborsati» anche quando non ci sono resi.
- Clienti: elenco vuoto con il messaggio «nessun risultato» invece di «nessun cliente»; limite di 200 senza avviso.
- Inventario: tutte le righe «Draft» anche quando il dettaglio dice «Attivi» (gli 82 DEMO sono davvero bozze).

## Come procedere

1. Una sessione dedicata avvia circa dieci agenti economici (Haiku), uno per gruppo di schermate. Ognuno descrive ciò che vede: dati, filtri, azioni, stati vuoti, grafici, transizioni. Gli appunti vanno in una cartella condivisa, mai codice del sito.
2. Si confronta con Ishtar Lab e si completa la tabella qui sopra, con priorità.
3. Si implementa una funzione per volta: test prima, adattatore, rotta backend se serve, prova nel pannello vero con dati di prova poi tolti, backup verificato prima di toccare backend o dati.
4. Restano fuori: push sul repository pubblico senza il sì del titolare, chiavi API, account reali.
