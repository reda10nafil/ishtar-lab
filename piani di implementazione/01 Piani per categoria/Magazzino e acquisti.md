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
8 voci: 3 fatte, 1 parziali, 4 da fare. Delle 5 aperte dipendono da: questo PC 5.

| ID | Priorità | Intervento | Stato | Prova e cosa manca |
|---|---|---|---|---|
| INV-01 | P1 | Registro dei movimenti con causale | Fatto | Prodotti › Inventario › Movimenti (23/12): quantità prima e dopo, differenza, motivo, data e autore di vendite, annulli, resi, rifornimenti, correzioni, conteggi e scorta iniziale; ricerca, filtro e salto dalla riga dell’articolo. I movimenti oltre gli ultimi 100 di una voce restano in una tabella d’archivio. Provato su una copia del database con `prova-resi.mjs magazzino` e a schermo con `prova-magazzino.js`. |
| INV-02 | P1 | Riserve e concorrenza sulle disponibilità | Fatto | `prova-resi.mjs concorrenza`: l’ultimo pezzo venduto due volte insieme passa una volta sola e la disponibilità non va sotto zero. Una riserva messa a mano può avere una scadenza: passata quella si libera da sola (controllo ogni ora) o col pulsante, e resta fra le liberate con chi, quando e perché (`prova-resi.mjs magazzino`). In Inventario › Riserve si vedono, si aggiungono e si liberano. Le riserve degli ordini seguono l’ordine. |
| INV-03 | P1 | Depositi, ubicazioni e trasferimenti | Da fare | Il server distingue i depositi; il pannello blocca la quantità se il prodotto sta in più depositi. **Manca (questo PC):** Schermata di depositi e trasferimenti. |
| INV-04 | P1 | Ordini di acquisto e ricezione merce | Da fare | «Riordina» e «Ricevi» con quantità in arrivo (T17). **Manca (questo PC):** Ordini al fornitore veri, arrivi parziali e differenze. |
| INV-05 | P1 | Conteggio inventariale e riconciliazione | Fatto | Inventario › Conteggio (23/12): foglio per SKU senza la quantità del sistema, confronto, approvazione, verbale in CSV con chi, quando, prima, contata e differenza. Cambia solo ciò che si è contato: una riga vuota resta com’è e non c’è un azzeramento generale. Se le scorte cambiano mentre si conta il server rifiuta tutto e quelle righe si ricontano. Provato su una copia del database e a schermo. |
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
