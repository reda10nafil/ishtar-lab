---
title: "Interfaccia e qualita"
updated: 2026-12-23
type: documentazione-progetto
tags: [ishtar-lab, piano, ux]
---

# Interfaccia e qualita

## Punto di partenza (7 novembre 2026, superato dalla tabella sotto)

Design originale ripristinato, CSS base preservato e 28 pagine aperte. Esistono bundle compilati, non il progetto React originale ricostruibile. Le nuove funzioni devono restare nei componenti e token scelti.

Evidenze: .ai-style-rules.md; verifiche/integrita-design.json; verifiche/pagine-ripristinate.json.

## Interventi proposti

La tabella con stato e prova è generata dal backlog; più sotto restano i criteri di accettazione. La priorità non equivale a un'autorizzazione a pubblicare, inviare messaggi, acquistare servizi o cambiare il design.

<!-- backlog: inizio, scritto da tools/backlog.py -->
10 voci: 0 fatte, 8 parziali, 2 da fare. Delle 10 aperte dipendono da: questo PC 8, legale 1, account esterno 1.

| ID | Priorità | Intervento | Stato | Prova e cosa manca |
|---|---|---|---|---|
| UX-01 | P0 | Bloccare le regressioni del design scelto | Parziale | Ogni ticket chiuso con catture prima e dopo alle cinque larghezze, nelle due lingue; tema chiaro in T21 e T23. **Manca (questo PC):** Un confronto automatico che segnali da solo una pagina cambiata. |
| UX-02 | P1 | Ricostruire una base sorgente mantenibile e autorizzata | Da fare | Modifiche ai file compilati ripetibili e reversibili (`tools/modifica-bundle.mjs`). **Manca (legale):** Sorgenti con diritti validi o ricostruzione concordata. |
| UX-03 | P1 | Stati di attesa, errore e salvataggio coerenti | Parziale | Nel catalogo: avvisi per server assente, modifiche in attesa, conflitti e salvataggi parziali (`sincronizza.mjs`, con test). Errori del server in due lingue (T24). **Manca (questo PC):** La stessa prova sulle altre pagine: rete assente, conflitto, cambio di pagina con modifiche non salvate. |
| UX-04 | P1 | Test di flussi completi e regressioni | Parziale | 416 test del pannello, 570 del server, prove a schermo per ogni ticket; bozze, resi e scorte dal vivo su una copia del database. **Manca (questo PC):** Le prove a schermo si lanciano una per una; foto e variante non sono coperte. |
| UX-05 | P1 | Accessibilita tastiera e lettori schermo | Parziale | Esc e Tab nelle finestre, nomi dei controlli, animazioni ridotte (T08, T21, T24). **Manca (questo PC):** Un controllo completo di contrasto, tastiera e lettore di schermo. |
| UX-06 | P2 | Italiano, date, valuta e fuso coerenti | Parziale | Italiano e inglese in tutte le pagine; valuta e fuso scritti in Impostazioni (T21); tolti i testi del modello originale (T24). **Manca (questo PC):** Il pannello usa il fuso del computer, il server quello scritto in Impostazioni: coincidono solo se sono uguali. |
| UX-07 | P2 | Layout su schermi piccoli e tabelle grandi | Parziale | Giro completo a sei larghezze, da 1920 a 390, in due lingue (T08); menu anche su finestre basse (T18, T24). **Manca (questo PC):** Prova al tocco. |
| UX-08 | P2 | Informazioni, licenza e guida nell'app | Parziale | Finestra con licenza e crediti; guida con otto argomenti (T21). **Manca (questo PC):** Versione dell’app; testo finale della licenza (legale). |
| UX-09 | P2 | Prestazioni con molti articoli e foto | Da fare | **Manca (questo PC):** Misure con un catalogo grande. |
| INT-04 | P1 | Centro connessioni nel primo pannello | Parziale | App inserita una volta, credenziali cifrate, «Verifica» e «Scollega» (T21). **Manca (account esterno):** Pausa, revoca presso il fornitore, sincronizzazione automatica. |
<!-- backlog: fine -->

### Criteri di accettazione

| ID | Priorità | Risultato e prova di accettazione |
|---|---|---|
| UX-01 | P0 | **Bloccare le regressioni del design scelto** — Confronto visivo di dashboard, catalogo, tabella e dialog nei due temi; nessuna sostituzione della struttura per aggiungere funzioni. |
| UX-02 | P1 | **Ricostruire una base sorgente mantenibile e autorizzata** — Recuperare sorgenti con diritti validi o concordare una ricostruzione originale; build riproducibile e confronto con le pagine approvate. |
| UX-03 | P1 | **Stati di attesa, errore e salvataggio coerenti** — Feedback esplicito per rete assente, conflitto e parziale successo; la navigazione non cancella dati né finge un salvataggio. |
| UX-04 | P1 | **Test di flussi completi e regressioni** — Creazione, foto, campi, CSV, variante, ordine e ripristino provati sui dati di test; un titolo visibile non prova un'integrazione reale. |
| UX-05 | P1 | **Accessibilita tastiera e lettori schermo** — Dialog con focus/ritorno, etichette, contrasto, errori associati e selettori utilizzabili senza mouse; verifica concreta dei flussi principali. |
| UX-06 | P2 | **Italiano, date, valuta e fuso coerenti** — Sostituire i testi dimostrativi come Noor e data fissa usando impostazioni vere; niente mix casuale di lingue. |
| UX-07 | P2 | **Layout su schermi piccoli e tabelle grandi** — Pannelli laterali, tab e scorrimenti mantengono controlli raggiungibili; prova touch senza ridisegnare la navigazione. |
| UX-08 | P2 | **Informazioni, licenza e guida nell'app** — Pagina compatta con crediti distinti, versione, collegamenti alla licenza finalizzata e guida. Non introdurre popup bloccanti o nuove grafiche senza necessità. |
| UX-09 | P2 | **Prestazioni con molti articoli e foto** — Benchmark con un dataset concordato, paginazione e caricamento immagini progressivo; obiettivi misurati, non dichiarati senza prova. |

## Dipendenze e regole

Prima stabilità dei dati, fonti autorevoli e confine DEMO/reale; poi collegamento al pannello e prova completa. Se esiste già una funzione backend, valutarla e riutilizzarla prima di riscriverla. Conservare i componenti del primo frontend, i dati e le attribuzioni; niente azzeramenti per semplificare una migrazione.

Ogni intervento si chiude con dati di test, verifica della persistenza, gestione di errore e riavvio, aggiornamento di PROJECT.md/CHANGELOG.md e della riga del [[Backlog completo]]. I criteri descrivono la proposta, non controlli già eseguiti.

Collegamenti: [[Stato delle funzioni]] · [[Roadmap per fasi]] · [[Decisioni e criteri di consegna]].
