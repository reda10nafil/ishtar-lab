---
title: "Clienti e marketing"
updated: 2026-12-23
type: documentazione-progetto
tags: [ishtar-lab, piano, crm]
---

# Clienti e marketing

## Punto di partenza (21 novembre 2026, superato dalla tabella sotto)

Elenco clienti, segmenti, campagne e automazioni nel primo pannello sono DEMO. Esistono API clienti, sconti, carte regalo, assistenza e connettori riutilizzabili. Il CRM conversazioni è un modulo separato, con la nuova pagina Chats collegata alle API nel pannello scelto. Telegram/email/chat sito sono implementati nel codice ma qui nessun account reale è impostato: nessun messaggio live è stato provato. La pagina Clienti non è ancora collegata all'elenco e agli ordini reali.

Evidenze: assets/customers-CqnBilLb.js; assets/marketing-DwyfNzxb.js; API admin/clienti, conversazioni, sconti, carte-regalo, assistenza; `backend/chat-sito/GUIDA.md`. Per l'ordine dei collegamenti leggere [[Piano collegamento end-to-end]] e le specifiche CRM in `backend/piani di implementazione/02 Roadmap/`.

## Interventi proposti

La tabella con stato e prova è generata dal backlog; più sotto restano i criteri di accettazione. La priorità non equivale a un'autorizzazione a pubblicare, inviare messaggi, acquistare servizi o cambiare il design.

<!-- backlog: inizio, scritto da tools/backlog.py -->
11 voci: 1 fatte, 7 parziali, 3 da fare. Delle 10 aperte dipendono da: questo PC 4, account esterno 4, titolare 2.

| ID | Priorità | Intervento | Stato | Prova e cosa manca |
|---|---|---|---|---|
| CRM-01 | P1 | Anagrafica clienti e storico reale | Parziale | Clienti, note, telefono ed etichette nel database, collegati agli ordini (T09). **Manca (titolare):** I clienti veri: il database ne ha zero (INT-05). |
| CRM-02 | P1 | Preferenze di contatto e consensi | Fatto | Fonte, finalità, data e revoca di ogni consenso, con la storia nella scheda del cliente; chi si toglie entra in una lista di esclusione legata all'indirizzo (solo impronta), che vale anche se il cliente viene eliminato, ricreato, reimportato o cambia indirizzo; campagne e benvenuto chiedono la stessa regola per ogni destinatario subito prima di scrivergli (piani, ticket 10a, 2/1). Prove: `prova-resi.mjs consensi` su una copia del database (38 controlli: campagna, benvenuto, link firmato, import, consenso riscritto a mano, indirizzo cambiato, chi si toglie a campagna in corso, scritture insieme e interrotte, 120 esclusi), 17 test delle regole nel server, `moduli-consensi` e `bundle-p10a` in Node, prova a schermo `consensi`. |
| CRM-03 | P2 | Segmenti dinamici spiegabili | Parziale | Gruppi esclusivi con regole scritte e soglie regolabili, conteggi uguali fra elenco, schede e gruppi (T09). **Manca (questo PC):** Filtri liberi su acquisti e interessi. |
| CRM-04 | P2 | Campagne con bozza, anteprima e invio di prova | Parziale | Bozze, duplica, durata, codice e budget; nessun invio dal pannello. **Manca (account esterno):** Anteprima e invio di prova: serve un servizio email. |
| CRM-05 | P2 | Automazioni con controllo e cronologia | Parziale | Interruttori delle automazioni, tutte spente; il benvenuto parte una volta sola e solo col consenso. **Manca (account esterno):** Anteprima dei destinatari, limiti e cronologia. |
| CRM-06 | P2 | Promozioni e carte regalo collegate agli ordini | Parziale | Codici controllati da carrello e cassa, anche con ordine minimo; carte regalo con saldo e movimenti. **Manca (questo PC):** Pagare con una carta regalo alla cassa. |
| CRM-07 | P2 | Assistenza e resi nello storico cliente | Parziale | Chat con scheda del cliente e collegamento all’ordine (T20); note. **Manca (questo PC):** Resi e richieste nella scheda del cliente. |
| CRM-08 | P3 | Risultati delle campagne | Da fare | **Manca (account esterno):** Dati di un servizio email. |
| INT-05 | P1 | Import contatti e commercianti in dry-run | Da fare | Le regole contro i doppioni per email ci sono negli import dai negozi. **Manca (titolare):** Il file dei contatti veri; import con anteprima. |
| INT-09 | P1 | Collegare un canale CRM reale | Da fare | Telegram, email e chat del sito pronti nel server, provati con risposte finte (T20). **Manca (account esterno):** Un canale vero. |
| INT-10 | P1 | Collegamento aziende commercianti e ruoli | Parziale | Rivenditori separati dai clienti; ruoli e aziende isolati nel server. **Manca (questo PC):** Listini e ordini B2B nel pannello. |
<!-- backlog: fine -->

### Criteri di accettazione

| ID | Priorità | Risultato e prova di accettazione |
|---|---|---|
| CRM-01 | P1 | **Anagrafica clienti e storico reale** — Schede persistenti collegate agli ordini, indirizzi e note con deduplicazione email/ID e visibilità regolata. |
| CRM-02 | P1 | **Preferenze di contatto e consensi** — Registrare fonte, data, finalità e revoca; ogni invio controlla le preferenze e mantiene liste di esclusione. |
| CRM-03 | P2 | **Segmenti dinamici spiegabili** — Filtri su acquisti e interessi producono conteggi riconciliabili; dati sensibili e categorie non necessarie esclusi. |
| CRM-04 | P2 | **Campagne con bozza, anteprima e invio di prova** — Liste e contenuto revisionati, test su destinatario scelto e autorizzazione concreta prima dell'invio reale. |
| CRM-05 | P2 | **Automazioni con controllo e cronologia** — Trigger, limiti di frequenza, stop e anteprima dei destinatari; nessuna attivazione periodica senza scelta dell'utente. |
| CRM-06 | P2 | **Promozioni e carte regalo collegate agli ordini** — Riutilizzare le API esistenti, verificando validità, cumulabilità, saldo e storni; non soltanto badge dimostrativi. |
| CRM-07 | P2 | **Assistenza e resi nello storico cliente** — Richieste e messaggi collegati a ordini e autorizzazioni; informazioni private non esposte ad altri clienti. |
| CRM-08 | P3 | **Risultati delle campagne** — Invii, consegne, errori, disiscrizioni e ricavi attribuiti con fonte; apertura email non presentata come lettura certa. |

## Dipendenze e regole

Prima stabilità dei dati, fonti autorevoli e confine DEMO/reale; poi collegamento al pannello e prova completa. Se esiste già una funzione backend, valutarla e riutilizzarla prima di riscriverla. Conservare i componenti del primo frontend, i dati e le attribuzioni; niente azzeramenti per semplificare una migrazione.

Ogni intervento si chiude con dati di test, verifica della persistenza, gestione di errore e riavvio, aggiornamento di PROJECT.md/CHANGELOG.md e della riga del [[Backlog completo]]. I criteri descrivono la proposta, non controlli già eseguiti.

Le attività trasversali per attivare un canale vero, collegare contatti/aziende e definire il lifecycle sono INT-05, INT-09, INT-10 e INT-15 nel [[Piano collegamento end-to-end]]; sono lo stesso lavoro, non righe aggiuntive da duplicare.

Collegamenti: [[Stato delle funzioni]] · [[Roadmap per fasi]] · [[Decisioni e criteri di consegna]].
