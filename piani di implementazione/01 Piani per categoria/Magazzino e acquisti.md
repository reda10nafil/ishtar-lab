---
title: "Magazzino e acquisti"
updated: 2026-12-23
type: documentazione-progetto
tags: [ishtar-lab, piano, inv]
---

# Magazzino e acquisti

## Punto di partenza (7 novembre 2026, superato dalla tabella sotto)

Le scorte del catalogo persistono nelle offerte/inventario native. Nel backend esistono route per depositi, riserve, movimenti e soglie: la presenza del codice non dimostra che siano collegate e utilizzabili dal primo pannello.

Evidenze: API admin/magazzino; admin/ishtar/catalogo; verifiche/qa-catalogo-operativo.json.

## Interventi proposti

La tabella con stato e prova è generata dal backlog; più sotto restano i criteri di accettazione. La priorità non equivale a un'autorizzazione a pubblicare, inviare messaggi, acquistare servizi o cambiare il design.

<!-- backlog: inizio, scritto da tools/backlog.py -->
8 voci: 0 fatte, 3 parziali, 5 da fare. Delle 8 aperte dipendono da: questo PC 8.

| ID | Priorità | Intervento | Stato | Prova e cosa manca |
|---|---|---|---|---|
| INV-01 | P1 | Registro dei movimenti con causale | Parziale | Vendite, annulli, resi e correzioni nello storico con prima e dopo (`admin/magazzino/movimenti`), provati dal vivo in T23. **Manca (questo PC):** Nel pannello lo storico non si vede. |
| INV-02 | P1 | Riserve e concorrenza sulle disponibilità | Parziale | `prova-resi.mjs concorrenza` (23/12): ultimo pezzo venduto due volte insieme (cassa/cassa, online/online, cassa/online), una sola vendita passa e la disponibilità non va sotto zero; la riserva si libera annullando. **Manca (questo PC):** Rilascio delle prenotazioni scadute; riserve visibili nel pannello. |
| INV-03 | P1 | Depositi, ubicazioni e trasferimenti | Da fare | Il server distingue i depositi; il pannello blocca la quantità se il prodotto sta in più depositi. **Manca (questo PC):** Schermata di depositi e trasferimenti. |
| INV-04 | P1 | Ordini di acquisto e ricezione merce | Da fare | «Riordina» e «Ricevi» con quantità in arrivo (T17). **Manca (questo PC):** Ordini al fornitore veri, arrivi parziali e differenze. |
| INV-05 | P1 | Conteggio inventariale e riconciliazione | Da fare | Il server registra un conteggio con il suo identificativo, senza doppioni. **Manca (questo PC):** Conteggio guidato, approvazione e verbale. |
| INV-06 | P1 | Avvisi di scorta basati sul DB | Parziale | Punto di riordino per prodotto salvato nel magazzino; «Sta finendo» e contatore nel menu dai dati veri (T17, T18). **Manca (questo PC):** Soglie diverse per variante e deposito. |
| INV-07 | P2 | Lettura barcode ed etichette | Da fare | **Manca (questo PC):** Lettura dei codici ed etichette. |
| INV-08 | P2 | Valorizzazione del magazzino | Da fare | Valore del magazzino in Inventario (T17). **Manca (questo PC):** Metodo di costo dichiarato e trattamento di resi e riserve. |
<!-- backlog: fine -->

### Criteri di accettazione

| ID | Priorità | Risultato e prova di accettazione |
|---|---|---|
| INV-01 | P1 | **Registro dei movimenti con causale** — Ogni carico, scarico e rettifica riporta quantità prima/dopo, motivo, data e autore; lo storico è consultabile dal pannello. |
| INV-02 | P1 | **Riserve e concorrenza sulle disponibilità** — Due vendite simultanee dell'ultimo pezzo non generano disponibilità negative; prenotazioni scadute vengono rilasciate e sono tracciabili. |
| INV-03 | P1 | **Depositi, ubicazioni e trasferimenti** — Giacenze per deposito/scaffale, trasferimenti e disponibilità aggregata riconciliati, riutilizzando le API esistenti. |
| INV-04 | P1 | **Ordini di acquisto e ricezione merce** — Ordine al fornitore, arrivi parziali e differenze alimentano quantità in arrivo e carichi reali senza semplice modifica di un contatore. |
| INV-05 | P1 | **Conteggio inventariale e riconciliazione** — Conteggio fisico per SKU, confronto con sistema, approvazione rettifiche e verbale esportabile; nessun reset generale. |
| INV-06 | P1 | **Avvisi di scorta basati sul DB** — Soglie per variante/deposito, avviso comprensibile e rientro dell'allarme; nessun alert dimostrativo presentato come reale. |
| INV-07 | P2 | **Lettura barcode ed etichette** — Scanner o fotocamera trovano lo SKU corretto; ristampa etichetta distingue barcode interno da GTIN. |
| INV-08 | P2 | **Valorizzazione del magazzino** — Metodo di costo dichiarato, quantità e costi riconciliabili; riserve e resi hanno trattamento documentato. |

## Dipendenze e regole

Prima stabilità dei dati, fonti autorevoli e confine DEMO/reale; poi collegamento al pannello e prova completa. Se esiste già una funzione backend, valutarla e riutilizzarla prima di riscriverla. Conservare i componenti del primo frontend, i dati e le attribuzioni; niente azzeramenti per semplificare una migrazione.

Ogni intervento si chiude con dati di test, verifica della persistenza, gestione di errore e riavvio, aggiornamento di PROJECT.md/CHANGELOG.md e della riga del [[Backlog completo]]. I criteri descrivono la proposta, non controlli già eseguiti.

Collegamenti: [[Stato delle funzioni]] · [[Roadmap per fasi]] · [[Decisioni e criteri di consegna]].
