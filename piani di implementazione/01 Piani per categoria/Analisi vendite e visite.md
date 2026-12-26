---
title: "Analisi vendite e visite"
updated: 2026-12-23
type: documentazione-progetto
tags: [ishtar-lab, piano, ana]
---

# Analisi vendite e visite

## Punto di partenza (21 novembre 2026, superato dalla tabella sotto)

Dashboard, grafici vendite, visitatori e analisi sono DEMO nel browser. Non sono dati del sito Ishtar Hub. Plausible e Google compaiono nei connettori, ma non provano l'acquisizione di visite/eventi né report economici reali. Nessun account GSC, GA4 o Plausible è collegato in questa copia. GSC misura la ricerca organica e lo stato sitemap/URL; GA4 misura eventi e comportamento; Merchant Center gestisce catalogo e destinazioni commerciali.

Evidenze: assets/home-Cg7QG5Xk.js; assets/analytics-D8Gaon-6.js; `backend/piattaforma/packages/api/src/modules/connectors/catalogo.ts`; verifiche/pagine-ripristinate.json. Piano cross-provider: [[Piano collegamento end-to-end]].

## Interventi proposti

La tabella con stato e prova è generata dal backlog; più sotto restano i criteri di accettazione. La priorità non equivale a un'autorizzazione a pubblicare, inviare messaggi, acquistare servizi o cambiare il design.

<!-- backlog: inizio, scritto da tools/backlog.py -->
11 voci: 2 fatte, 4 parziali, 5 da fare. Delle 9 aperte dipendono da: questo PC 4, account esterno 3, hosting HTTPS 2.

| ID | Priorità | Intervento | Stato | Prova e cosa manca |
|---|---|---|---|---|
| ANA-01 | P1 | Definizioni condivise degli indicatori | Fatto | Fonti per sezione in «Da dove arrivano i dati»; formule nei moduli `vendite.mjs` e `finanza.mjs`; spiegazioni in pagina e in Aiuto; elenco unico «Come si contano i numeri» in Aiuto da `moduli/indicatori.mjs`, con un test che rifà ogni definizione (T07, prova `licenza-indicatori`). |
| ANA-02 | P1 | Cruscotto vendite da ordini reali | Fatto | `prova-resi.mjs quadratura` (copia temporanea del database, 172 controlli, 23/12): giorno, canale, SKU, sconti, resi e rimborsi di Dashboard, Analisi, Finanze, Ordini e Sconti uguali al centesimo a righe, incassi e rimborsi letti dal database con query a parte. Quindici ordini: cassa, online e da carrello. |
| ANA-03 | P1 | Acquisire visite dal sito scelto | Da fare | Nei «Dati reali» nessuna visita inventata: la pagina dice che non si misurano (T13, T24). **Manca (account esterno):** Un contatore di visite collegato (GA4 o simile). |
| ANA-04 | P1 | Misurare il percorso prodotto-carrello-acquisto | Da fare | **Manca (hosting HTTPS):** Eventi dal negozio online, che non c’è ancora. |
| ANA-05 | P1 | Indicatori reali, demo e mancanti riconoscibili | Parziale | Indicatore demo o reali sempre visibile; zero, assente ed errore si distinguono; visite, obiettivo e provenienze mai inventati (T13, T16, T24); riga di fonte e ora nei riquadri grandi della Dashboard e in Analisi; elenco dei riquadri, coi motivi, in «Da dove arrivano i dati» (T07, `censimento-riquadri.js`). **Manca (questo PC):** Fonte e ora nei riquadri segnati «da fare»: i quattro numeri piccoli, Più venduti e Quasi finiti della Dashboard, Finanze, Fatture. |
| ANA-06 | P2 | Confronti e segmenti coerenti | Parziale | Periodo precedente e canali (T13); fuso del negozio (T21). **Manca (questo PC):** Clienti nuovi e di ritorno; filtri che restano. Paese e dispositivo dipendono dal sito. |
| ANA-07 | P2 | Rendimento di prodotti e scorte | Parziale | Venduti a 30 giorni e copertura in giorni, «—» quando non ci sono vendite (T17). **Manca (questo PC):** Rotazione, invenduto e resi per prodotto. |
| ANA-08 | P2 | Esportazioni e report riproducibili | Parziale | CSV degli ordini e dell’estratto conto (T11, T12). **Manca (questo PC):** CSV delle Analisi con lo stesso intervallo del grafico. |
| ANA-09 | P2 | Attribuzione marketing e spesa | Da fare | Budget e ritorno delle campagne col loro codice (T19). **Manca (hosting HTTPS):** Provenienza delle visite; aspetta anche il T07. |
| INT-12 | P2 | GA4 e eventi e-commerce | Da fare | **Manca (account esterno):** Account Google e negozio online. |
| INT-16 | P2 | KPI reali e campagne controllate | Da fare | **Manca (account esterno):** Dipende da INT-09 e INT-12. |
<!-- backlog: fine -->

### Criteri di accettazione

| ID | Priorità | Risultato e prova di accettazione |
|---|---|---|
| ANA-01 | P1 | **Definizioni condivise degli indicatori** — Per ricavi, ordini, conversione, valore medio e margine indicare formula, fonte, valuta, fuso, esclusioni e aggiornamento. |
| ANA-02 | P1 | **Cruscotto vendite da ordini reali** — Totali giornalieri e per SKU/canale riconciliati con righe, sconti e rimborsi; il confronto con la sorgente torna al centesimo. |
| ANA-03 | P1 | **Acquisire visite dal sito scelto** — Un provider approvato restituisce visite, sessioni e pagine su date note; mostrare ritardo e indisponibilità senza sostituirli con numeri inventati. |
| ANA-04 | P1 | **Misurare il percorso prodotto-carrello-acquisto** — Eventi view_item, add_to_cart, begin_checkout, purchase e refund con identificativi deduplicati; un ordine reale non viene contato due volte. |
| ANA-05 | P1 | **Indicatori reali, demo e mancanti riconoscibili** — Ogni widget indica fonte, ultimo aggiornamento e stato; assenza di dati, zero e errore non sono intercambiabili. |
| ANA-06 | P2 | **Confronti e segmenti coerenti** — Periodi precedenti, canali, dispositivo, paese e clienti nuovi/ricorrenti con filtri persistenti e fusi corretti. |
| ANA-07 | P2 | **Rendimento di prodotti e scorte** — Rotazione, giorni di copertura, sell-through, invenduto e resi per variante con definizioni e campioni verificati. |
| ANA-08 | P2 | **Esportazioni e report riproducibili** — Lo stesso intervallo produce tabella e grafico coerenti, esportabili; permessi limitano costi e dati personali. |
| ANA-09 | P2 | **Attribuzione marketing e spesa** — UTM, sorgenti e costi pubblicitari con modello esplicito; ROAS non viene confuso con profitto o causalità dimostrata. |

## Dipendenze e regole

Prima stabilità dei dati, fonti autorevoli e confine DEMO/reale; poi collegamento al pannello e prova completa. Se esiste già una funzione backend, valutarla e riutilizzarla prima di riscriverla. Conservare i componenti del primo frontend, i dati e le attribuzioni; niente azzeramenti per semplificare una migrazione.

Ogni intervento si chiude con dati di test, verifica della persistenza, gestione di errore e riavvio, aggiornamento di PROJECT.md/CHANGELOG.md e della riga del [[Backlog completo]]. I criteri descrivono la proposta, non controlli già eseguiti.

Collegamenti: [[Stato delle funzioni]] · [[Roadmap per fasi]] · [[Decisioni e criteri di consegna]].
