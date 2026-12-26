---
title: "Sicurezza backup e continuita"
updated: 2026-12-23
type: documentazione-progetto
tags: [ishtar-lab, piano, ops]
---

# Sicurezza backup e continuita

## Punto di partenza (7 novembre 2026, superato dalla tabella sotto)

Servizi e porte sono isolati e locali. Il ponte opera come singolo proprietario e inoltra catalogo/foto con credenziali server-side. Esistono ruoli e registri backend; la modalità attuale non è un login remoto multiutente. I tre rilievi storici corretti non equivalgono a un audit totale.

Evidenze: catalog_bridge.py; backend/infra/runtime.mjs e compose.yaml; PROJECT.md; rapporti verifiche.

## Interventi proposti

La tabella con stato e prova è generata dal backlog; più sotto restano i criteri di accettazione. La priorità non equivale a un'autorizzazione a pubblicare, inviare messaggi, acquistare servizi o cambiare il design.

<!-- backlog: inizio, scritto da tools/backlog.py -->
13 voci: 6 fatte, 3 parziali, 4 da fare. Delle 7 aperte dipendono da: hosting HTTPS 2, legale 2, titolare 2, account esterno 1.

| ID | Priorità | Intervento | Stato | Prova e cosa manca |
|---|---|---|---|---|
| OPS-01 | P0 | Backup completo con ripristino provato | Fatto | `tools/backup_ishtar.py crea` e `verifica`: ripristino su database e archivio temporanei. Ultimo verificato il 23/12. |
| OPS-02 | P0 | Piano di recupero dei dati browser demo | Fatto | Copia giornaliera dei dati del browser in `backup/browser`. Ricontrollata il 26/12 (S01a dei salvataggi): le 30 copie tenute erano tutte di un giro di prove delle 15:00, perché i browser guidati dalle prove a schermo facevano la loro copia. Ora le prove non la fanno (`navigator.webdriver`, `moduli.js`) e il ponte tiene le ultime 30 più l'ultima di ognuno degli ultimi 30 giorni (`test_ponte_copie.py`; vale dal prossimo avvio del pannello). La prova `salvataggi` controlla: nessuna copia dalle prove, una al giorno da un browser normale, una col pulsante, nessun file nuovo su disco; in «Dati reali» niente «Ripristina i dati demo». |
| OPS-03 | P1 | Operazioni atomiche e gestione dei conflitti | Fatto | `prova-resi.mjs concorrenza` (23/12): il prezzo fallisce a metà salvataggio e nome, scorta, storico, soglia e genere tornano come prima; due salvataggi insieme: in conflitto uno è rifiutato, su campi diversi restano entrambi. |
| OPS-04 | P1 | Accesso remoto progettato separatamente | Da fare | **Manca (hosting HTTPS):** Si progetta quando si sceglie l’hosting. |
| OPS-05 | P1 | Registro azioni e diagnosi leggibile | Fatto | Registro del server in Impostazioni › Dati e nell’attività della Dashboard: azione, autore, esito, senza credenziali (T16, T21); riferimento accanto all’azione e rimedio per gli errori che l’utente può correggere (T07, prova `salute`). |
| OPS-06 | P1 | Privacy e conservazione dati | Da fare | **Manca (legale):** Tempi di conservazione e ruoli, prima degli account veri. |
| OPS-07 | P1 | Aggiornamenti riproducibili e inventario componenti | Fatto | Dipendenze bloccate dal lockfile; immagine dell’archivio fissata per impronta; Postgres 17.12, Redis e Mailpit fissati per impronta, cambio provato prima su una copia, ritorno indietro in `backend/infra/AGGIORNARE-I-SERVIZI.md`; inventario con versioni e licenze in `INVENTARIO-COMPONENTI.md` (T07). |
| OPS-08 | P1 | Avvio a freddo, arresto e diagnostica | Parziale | Avvio con un doppio clic; l’arresto ferma solo Ishtar Lab e conserva i dati, usato più volte il 23/12. **Manca (titolare):** Prova dopo un riavvio di Windows con Docker spento, da fare a mano. L’avviso sullo spazio su disco sta in OPS-10. |
| OPS-09 | P2 | Backup automatici scelti e verificati | Da fare | Il backup completo si fa con un comando. **Manca (titolare):** Frequenza, copie da tenere e disco esterno. |
| OPS-10 | P2 | Monitoraggio code, disponibilita e risorse | Parziale | Aiuto mostra lo stato vero di server e database (T21); database, archivio dei file, lavori in sottofondo e spazio su disco con dati veri in Impostazioni › Dati e in Aiuto, soglie scritte dall’utente, campanella (T07, prove `salute` e `prova-resi.mjs salute`). **Manca (account esterno):** Destinatari degli avvisi (email, Telegram): servono account esterni. |
| INT-01 | P0 | Backup e restore provato dell'istanza attuale | Fatto | Vedi OPS-01. |
| INT-03 | P0 | Decisione local-only oppure hosting HTTPS | Parziale | Deciso il 21/11: solo questo PC ora, online in HTTPS più avanti. **Manca (hosting HTTPS):** Dominio e hosting. |
| INT-15 | P1 | Privacy e lifecycle dei dati cliente e chat | Da fare | **Manca (legale):** Regole di conservazione e cancellazione. |
<!-- backlog: fine -->

### Criteri di accettazione

| ID | Priorità | Risultato e prova di accettazione |
|---|---|---|
| OPS-01 | P0 | **Backup completo con ripristino provato** — Dump DB, foto e configurazioni necessarie salvati separatamente con protezione dei segreti; ripristino in istanza di prova e confronto quantità/foto. |
| OPS-02 | P0 | **Piano di recupero dei dati browser demo** — Esportare o conservare in modo controllato preferenze e dati locali prima delle migrazioni; il reset browser non viene scambiato per reset DB. |
| OPS-03 | P1 | **Operazioni atomiche e gestione dei conflitti** — Un errore tra aggiornamento prezzo, scorta e scheda non lascia un salvataggio parziale; modifiche concorrenti non si perdono. |
| OPS-04 | P1 | **Accesso remoto progettato separatamente** — Prima di qualunque esposizione: TLS, utenti/sessioni, permessi minimi, protezione richieste e upload; nessuna esposizione del ponte proprietario locale. |
| OPS-05 | P1 | **Registro azioni e diagnosi leggibile** — Collegare il registro backend alle azioni reali e mostrare esito, autore e riferimento senza credenziali; errori recuperabili dall'utente. |
| OPS-06 | P1 | **Privacy e conservazione dati** — Definire dati necessari, tempi, esportazione/cancellazione e ruoli per gli account reali; controllare i requisiti applicabili prima dell'attivazione. |
| OPS-07 | P1 | **Aggiornamenti riproducibili e inventario componenti** — Versioni e immagini fissate, licenze e dipendenze inventariate; aggiornamento prima in prova e rollback documentato. |
| OPS-08 | P1 | **Avvio a freddo, arresto e diagnostica** — Test dopo riavvio Windows e Docker spento; verifica di identità prima di fermare servizi, messaggi chiari su prerequisiti e spazio disco. |
| OPS-09 | P2 | **Backup automatici scelti e verificati** — Politica concordata di frequenza/retention e copia separata; avvisi di fallimento e prova periodica di recupero, senza creare ora automazioni. |
| OPS-10 | P2 | **Monitoraggio code, disponibilita e risorse** — Salute API, DB, storage, code e spazio visibili con dati reali; soglie e destinatari configurati dall'utente. |

## Dipendenze e regole

Prima stabilità dei dati, fonti autorevoli e confine DEMO/reale; poi collegamento al pannello e prova completa. Se esiste già una funzione backend, valutarla e riutilizzarla prima di riscriverla. Conservare i componenti del primo frontend, i dati e le attribuzioni; niente azzeramenti per semplificare una migrazione.

Ogni intervento si chiude con dati di test, verifica della persistenza, gestione di errore e riavvio, aggiornamento di PROJECT.md/CHANGELOG.md e della riga del [[Backlog completo]]. I criteri descrivono la proposta, non controlli già eseguiti.

Collegamenti: [[Stato delle funzioni]] · [[Roadmap per fasi]] · [[Decisioni e criteri di consegna]] · [[Sicurezza Cloudflare]].

## Stato audit verificato il 12 novembre 2026

Il tentativo di audit Standard dell'8 novembre non è iniziato: il plugin ha fallito prima di restituire il contesto della scansione. La precedente indicazione «attivo» in PROJECT.md/CHANGELOG.md era inesatta. Nota conservata in verifiche/audit-sicurezza-2026-11-08/STATO.md nella radice del progetto.

Non sono stati prodotti rilievi o conclusioni da quel tentativo e non si dichiarano nuove correzioni. Ripresa: risolvere l'apertura del plugin e ottenere una scansione valida prima dell'analisi. Il repository GitHub conserva codice e documentazione; OPS-01 resta aperto perché DB, foto e configurazioni private richiedono un backup separato e una prova di ripristino.
