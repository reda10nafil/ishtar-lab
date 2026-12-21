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

## Confronto con Ishtar Lab (da completare con l'analisi)

| Funzione | Ishtar Lab oggi | Da fare |
|---|---|---|
| Packing board | Solo ingrosso; animazione da correggere | Board anche per gli ordini, transizioni fluide |
| Board dei resi | Resi in elenco; creazione dalla scheda ordine (21/12) | Board dal cliente al magazzino |
| Dashboard ordini | Home e analisi dagli ordini reali | Vista dedicata agli ordini, se il riferimento ne ha una |
| Clienti per spesa e a rischio | Segmenti calcolati sugli ordini caricati | Classifiche, filtro a rischio, criteri spiegati |
| Recensioni | Assenti | Modello dati, rotta e pagina |
| Finanza | Pagina con dati demo | Conto economico, versamenti, spese dai dati reali |
| Fatture | Assenti | Numerazione, stato, PDF; legarle a ordini e clienti |
| Grafici | Vendite e visite (demo) | Elenco dei grafici mancanti, poi implementazione |

## Come procedere

1. Una sessione dedicata avvia circa dieci agenti economici (Haiku), uno per gruppo di schermate. Ognuno descrive ciò che vede: dati, filtri, azioni, stati vuoti, grafici, transizioni. Gli appunti vanno in una cartella condivisa, mai codice del sito.
2. Si confronta con Ishtar Lab e si completa la tabella qui sopra, con priorità.
3. Si implementa una funzione per volta: test prima, adattatore, rotta backend se serve, prova nel pannello vero con dati di prova poi tolti, backup verificato prima di toccare backend o dati.
4. Restano fuori: push sul repository pubblico senza il sì del titolare, chiavi API, account reali.
