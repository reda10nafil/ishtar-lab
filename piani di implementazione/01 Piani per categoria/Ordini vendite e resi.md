---
title: "Ordini vendite e resi"
updated: 2026-12-23
type: documentazione-progetto
tags: [ishtar-lab, piano, ven]
---

# Ordini vendite e resi

## Punto di partenza (7 novembre 2026, superato dalla tabella sotto)

Ordini, bozze e resi del primo pannello usano dati browser DEMO. Il backend commerciale possiede primitive e API da valutare; non è stato verificato un ciclo di vendita reale da questo frontend.

Evidenze: assets/orders-CDgLPKRx.js; backend API catalogo/offerte e workflow Medusa; PROJECT.md.

## Interventi proposti

La tabella con stato e prova è generata dal backlog; più sotto restano i criteri di accettazione. La priorità non equivale a un'autorizzazione a pubblicare, inviare messaggi, acquistare servizi o cambiare il design.

<!-- backlog: inizio, scritto da tools/backlog.py -->
10 voci: 3 fatte, 5 parziali, 2 da fare. Delle 7 aperte dipendono da: account esterno 3, questo PC 3, titolare 1.

| ID | Priorità | Intervento | Stato | Prova e cosa manca |
|---|---|---|---|---|
| VEN-01 | P1 | Collegare ordini e righe ai dati reali | Fatto | `prova-resi.mjs quadratura` (copia temporanea del database, 172 controlli, 23/12): SKU, variante, quantità, prezzi, valuta, data e canale di ogni ordine uguali alle tabelle; un processo nuovo con la memoria svuotata rilegge gli stessi ordini campo per campo. Demo separata (T24). |
| VEN-02 | P1 | Stati ordine e transizioni verificabili | Fatto | `prova-resi.mjs quadratura` (copia temporanea del database, 172 controlli, 23/12): da bozza a consegnato un passo alla volta, con annullo e reso; ogni passaggio non ammesso rifiutato con un messaggio leggibile. |
| VEN-03 | P1 | Totali, tasse e sconti coerenti | Parziale | `prova-resi.mjs quadratura` (copia temporanea del database, 172 controlli, 23/12): righe, IVA, trasporto e sconti fanno il totale al centesimo, anche con due aliquote e con spedizione gratis; alla cassa il totale del pannello è quello del server (`moduli-cassa`, `conto`). **Manca (account esterno):** Un ordine nato da un carrello incassa il totale con tutti i decimali (55,04151): da portare al centesimo quando si collega un pagamento online vero. |
| VEN-04 | P1 | Pagamenti reali e riconciliazione | Da fare | **Manca (account esterno):** Un fornitore di pagamenti in modalità di prova. |
| VEN-05 | P1 | Preparazione, spedizioni e tracking | Parziale | Bacheca di preparazione, distinta stampabile, tracking scritto a mano (T11, T24). **Manca (questo PC):** Spedizioni parziali dal pannello; etichette ed errori del corriere (account). |
| VEN-06 | P1 | Resi e rimborsi collegati a scorte e ricavi | Fatto | `prova-resi.mjs quadratura` (copia temporanea del database, 172 controlli, 23/12): resi interi e parziali, scontati e no, alla cassa e online, tolti allo stesso modo da Finanze, Dashboard, Analisi e venduti per prodotto. Pezzo rimesso in vendita o scartato, nota e storico: `prova-resi.mjs` (T23). |
| VEN-07 | P2 | Preventivi, bozze e B2B dal pannello | Parziale | Rivenditori, trattative col valore scritto a mano (T24) e bozze. **Manca (questo PC):** Il server trasforma una trattativa in ordine, il pannello no; listini. |
| VEN-08 | P2 | Cassa fisica e modalità di emergenza | Parziale | Vendita vera con scorte, sconto, contanti o carta, annullo e reso. **Manca (questo PC):** Scontrino di cortesia stampabile; funzionamento senza rete. |
| INT-08 | P1 | Ordini reali e storico cliente collegati | Parziale | Ordini, resi e clienti legati nel database; la scheda cliente mostra gli ultimi ordini (T09). **Manca (titolare):** Ordini dal sito e una cliente vera. Il riscontro dei totali su questo PC sta in ANA-02. |
| INT-14 | P1/P2 | Checkout pagamenti stock spedizioni e resi | Da fare | Scorte, spedizione e reso provati sul database, senza pagamento. **Manca (account esterno):** Pagamenti di prova. |
<!-- backlog: fine -->

### Criteri di accettazione

| ID | Priorità | Risultato e prova di accettazione |
|---|---|---|
| VEN-01 | P1 | **Collegare ordini e righe ai dati reali** — Ordine importato o creato dal canale compare dopo riavvio con SKU, variante, prezzi, valuta, data e origine; i dati demo restano distinti. |
| VEN-02 | P1 | **Stati ordine e transizioni verificabili** — Bozza, confermato, pagato, preparato, spedito, annullato e reso rispettano regole; transizioni non valide vengono respinte. |
| VEN-03 | P1 | **Totali, tasse e sconti coerenti** — Righe, imposte, trasporto e sconti sommano esattamente al totale in centesimi e valuta; nessun errore da floating point. |
| VEN-04 | P1 | **Pagamenti reali e riconciliazione** — Autorizzazione, cattura, rimborso e fallimenti provati prima in test; eventi duplicati non producono doppi addebiti o ordini. |
| VEN-05 | P1 | **Preparazione, spedizioni e tracking** — Picking, etichetta e tracking aggiornano lo stato con gestione delle spedizioni parziali e degli errori del corriere. |
| VEN-06 | P1 | **Resi e rimborsi collegati a scorte e ricavi** — Restituzione parziale reintegra soltanto merce ricevuta e accettata; note e movimenti economici riconciliabili. |
| VEN-07 | P2 | **Preventivi, bozze e B2B dal pannello** — Riutilizzare trattative/ingrosso backend con listini e approvazioni; conversione in ordine senza duplicazioni. |
| VEN-08 | P2 | **Cassa fisica e modalità di emergenza** — La pagina Shop till esegue una vendita reale con ricevuta e stock, poi riconcilia operazioni offline senza vendere due volte lo stesso pezzo. |

## Dipendenze e regole

Prima stabilità dei dati, fonti autorevoli e confine DEMO/reale; poi collegamento al pannello e prova completa. Se esiste già una funzione backend, valutarla e riutilizzarla prima di riscriverla. Conservare i componenti del primo frontend, i dati e le attribuzioni; niente azzeramenti per semplificare una migrazione.

Ogni intervento si chiude con dati di test, verifica della persistenza, gestione di errore e riavvio, aggiornamento di PROJECT.md/CHANGELOG.md e della riga del [[Backlog completo]]. I criteri descrivono la proposta, non controlli già eseguiti.

Collegamenti: [[Stato delle funzioni]] · [[Roadmap per fasi]] · [[Decisioni e criteri di consegna]].
