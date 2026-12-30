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
11 voci: 4 fatte, 5 parziali, 2 da fare. Delle 7 aperte dipendono da: questo PC 3, legale 2, titolare 1, account esterno 1.

| ID | Priorità | Intervento | Stato | Prova e cosa manca |
|---|---|---|---|---|
| UX-01 | P0 | Bloccare le regressioni del design scelto | Fatto | `tools/prove-schermo/catture.mjs` (23/12): Dashboard, catalogo, tabella degli ordini, scheda e finestra, nei due temi, a 1440 e 390, confrontate da sole con le catture accettate; una modifica provocata è stata trovata, e solo quella. Le funzioni si aggiungono dentro i componenti originali; un ticket chiude con le prove a schermo verdi. |
| UX-02 | P1 | Ricostruire una base sorgente mantenibile e autorizzata | Da fare | Modifiche ai file compilati ripetibili e reversibili (`tools/modifica-bundle.mjs`). **Manca (legale):** Sorgenti con diritti validi o ricostruzione concordata. |
| UX-03 | P1 | Stati di attesa, errore e salvataggio coerenti | Parziale | Nel catalogo: avvisi per server assente, modifiche in attesa, conflitti e salvataggi parziali (`sincronizza.mjs`, con test). Errori del server in due lingue (T24); motore degli avvisi su tutte le pagine (`moduli.js`, `motore.mjs`): rete assente, conflitto, successo parziale, server che torna o spento all’apertura, cambio di pagina e chiusura con un salvataggio in attesa (T07, prova `rete-assente`); Impostazioni › Negozio riprende i valori del database dopo un rifiuto (T07). «Salvato» vero coi dati reali (S01b, 27/12): le frasi di successo delle pagine e della board degli ordini compaiono solo dopo la conferma del server, quando il giro che tocca il loro elenco (o la coda del catalogo) è pulito; in demo subito (`moduli/esiti.mjs`, coppie di `tools/bundle-s01b.mjs`, prova `frasi-successo` con le risposte trattenute e rifiutate su tutto l'inventario e un giro confermato per meccanismo). Ciò che il server non ha confermato resta sul PC, si vede e si invia o si scarta (S02, prove `salvataggi` e `attese`); una risposta persa dopo la scrittura si riconosce dalla rilettura e l'avviso dice che la modifica è già nel database; il conflitto mostra i due valori e chiede un secondo clic; dopo un salvataggio le altre finestre rileggono; la frase di successo di una pagina non copre l'avviso dell'elenco che ha salvato. **Manca (questo PC):** Da S03: una creazione con la risposta persa dice ancora «Non salvato» e, reinviata, può doppiarsi (la riga lo dice); la coda del catalogo di una finestra chiusa può disfare una decisione presa dopo (l'avviso nomina i prodotti); una scelta rimessa com'era prima di partire lascia in elenco la riga più vecchia; le finestre che chiamano l'API da sole, fuori dal motore e dalla coda del catalogo, non hanno il diario. |
| UX-04 | P1 | Test di flussi completi e regressioni | Parziale | `node tools/prove-schermo/tutte.mjs` (23/12): 37 prove con un verdetto solo, in 29 minuti: nuovo prodotto, due foto, campi personalizzati, CSV, ordini, resi, cassa, con un server finto nel browser. 437 test del pannello. Ordini, resi e scorte sul database in una copia temporanea (VEN-01, VEN-06); ripristino in OPS-01. **Manca (questo PC):** La variante (taglia e colore): non c’è ancora, è il ticket 08 dei piani. |
| UX-05 | P1 | Accessibilita tastiera e lettori schermo | Parziale | Esc e Tab nelle finestre, nomi dei controlli, animazioni ridotte (T08, T21, T24); tastiera provata coi tasti veri (`prova-tastiera.js`, 26/26): il Tab gira dentro scheda, «Nuovo codice», ricerca e finestre native, alla chiusura il fuoco torna da dove era, menu con stato aperto e chiuso, errori legati ai campi (non valido e messaggio come descrizione), board con le frecce, salto al contenuto che resta nella pagina (`moduli/finestre.js`, T07); contrasto misurato sui punti dello schermo in 44 viste nei due temi (`contrasto.mjs`); albero di accessibilità di Chromium con tutti i controlli col nome; coi dati reali e le scritture fermate 19 controlli su 24 (`esegui.mjs reale prova-tastiera.js`, 26/12): gli altri cinque cercano dati che nel negozio vero non ci sono (cliente e reso demo, schede della board, righe della Dashboard) o scrivono (nuovo codice, fermato). **Manca (titolare):** 64 regole di colore originali sotto AA e anelli del fuoco deboli in `.menu__item` e `.btn--primary` (stili del bundle: elenco e domanda al titolare in «Accessibilità - colori sotto soglia», correggerli cambia l’aspetto); frecce nel menu «Nuovo»; nessuna prova con un lettore di schermo vero (solo l’albero di Chromium); i flussi che scrivono (nuovo codice, board) provati solo in «Dati demo». |
| UX-06 | P2 | Italiano, date, valuta e fuso coerenti | Fatto | Italiano e inglese in tutte le pagine; valuta e fuso scritti in Impostazioni (T21); tolti i testi del modello originale (T24); fuso del negozio usato da pannello e server, provato da due browser lontani, con la riapertura e su una copia del database a Kiritimati (T07, prove `fuso` e `fuso-riapertura`). |
| UX-07 | P2 | Layout su schermi piccoli e tabelle grandi | Fatto | Ogni pagina e scheda a sei larghezze, da 1920 a 390, senza niente oltre il bordo (`giro-t08.js`, T08 e 23/12). Prova al tocco `prova-tocco.js`: menu, schede, tabelle, board, pannelli laterali su 21 pagine a 390 e la tavoletta a 820; corretta la board dell’ingrosso che non scorreva col dito. È il tocco emulato in Chromium, non un dito su un telefono. |
| UX-08 | P2 | Informazioni, licenza e guida nell'app | Parziale | Finestra con licenza e crediti; guida con otto argomenti (T21); versione dell’app (data dell’ultimo titolo del CHANGELOG) e avvisi dei componenti nella finestra Licenza (T07, prova `licenza-indicatori`). **Manca (legale):** Testo finale della licenza (legale). |
| UX-09 | P2 | Prestazioni con molti articoli e foto | Da fare | **Manca (questo PC):** Misure con un catalogo grande. |
| UX-10 | P1 | Modifiche in attesa conservate sul PC | Fatto | Diario in IndexedDB (`moduli/attese.mjs`, `attese.js`, `attese-archivio.js`), elenco in «Origine dei dati» con «Invia» e «Scarta» (`attese-elenco.js`, `attese-vista.mjs`); il catalogo riprende la coda da solo, i moduli chiedono al titolare; conflitto mostrato, due finestre coordinate, avvisi del negozio e prodotti di una collezione voce per voce (S02, 30/12). Prova `salvataggi`: chiusura nei 300 ms, chiusura mentre salva, 502 e 504, crash nel motore e nel catalogo, server fermo, due finestre, conflitto, archivio vuoto alla fine. Prova `attese`: riavvio vero del browser, server spento o lento all'apertura, creazioni, eliminazioni, rifiuti, altre finestre, demo, copia, campagna, due avvisi spenti di fila, Esc mentre invia, scontrino. Motore e catalogo veri in Node con più finestre e disco finto: `attese-motore`, `attese-catalogo`, `attese-elenco` (`verifiche/`). Vale per ciò che passa dal motore dei moduli e dalla coda del catalogo; le finestre che chiamano l'API da sole aspettano la risposta aperte (elenco nella issue 02 dei salvataggi). |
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
