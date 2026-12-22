---
title: "Roadmap per fasi"
updated: 2026-11-21
type: documentazione-progetto
tags: [ishtar-lab]
---

# Roadmap per fasi

L'obiettivo è trasformare il pannello visivamente ricco in uno strumento che usa i dati reali, un flusso completo per volta. Nessuna fase richiede di cambiare il design scelto. Le connessioni reali richiederanno account, scelte di piattaforma e conferma prima di scritture/invii; questo piano non attiva account.

| Fase | Risultato concreto | Prerequisiti | Uscita verificabile |
|---|---|---|---|
| 0 — Proteggere l'istanza | Backup DB+foto con restore; avvio, aggiornamento e rollback provati; mappa demo/reale | Runtime locale attuale | Restore su istanza isolata confrontato con origine; nessuna demo nei flussi reali |
| 1 — Decidere i dati | Fonti autorevoli, identificativi, mapping e conflitti per prodotti, stock, ordini, clienti e aziende | Dati/procedure attuali del negozio | Dizionario e dry-run import approvabile; ripetizione senza duplicati |
| 2 — Operatività UI | Centro connessioni e stati di sync nel primo pannello; segreti server-side | Baseline UI e API allowlist | Collega/testa/pausa/revoca con account di prova; stato dopo riavvio |
| 3 — Primo sito, sola lettura | Catalogo, varianti, ordini e clienti dal singolo sito scelto | Piattaforma, dominio, sandbox e accessi | Conteggi/valori riconciliati, paginazione e identificativi esterni; nessuna scrittura remota |
| 4 — Clienti e commercianti | Import contatti e aziende, storico ordini, consensi e ruoli B2B | Regole deduplica e privacy | Clienti/aziende campione corretti, accessi isolati, export/correzione e audit |
| 5 — CRM live | Attivare un canale alla volta tra Telegram, email e sito; poi Meta secondo prerequisiti | Credenziali di test; hosting HTTPS per webhook Meta; Supabase/Turnstile e dominio per chat sito | Messaggio reale di prova ricevuto/risposto una volta, cliente collegato correttamente, revoca e errori provati |
| 6 — Google separato | GSC SEO, GA4 visite/conversioni e Merchant Center catalogo | Google account, proprietà GSC verificata, progetti/API abilitati, eventi sito | Ogni fonte e stato visibili; query/report letti correttamente, catalogo con diagnostica; niente scrittura senza conferma |
| 7 — Vendita end-to-end | Pagamento, ordini, scorte, spedizione, reso e contabilità | Sito scelto e dati/costi confermati | Test sandbox dall'acquisto al rimborso, stock e incasso riconciliati |
| 8 — Analisi e crescita | KPI reali, campagne, automazioni, altri canali, AI assistita | Storico affidabile, consensi e costi | KPI riconciliati; campagne con preview/test e azioni esterne approvate |

## Primo passo consigliato

Partire da [[Piano collegamento end-to-end]] e chiudere la Fase 0: backup/restore e confine demo-reale. Poi definire la fonte dei prodotti e la piattaforma del primo sito prima di spendere tempo sui connettori. Scegliere un solo flusso e iniziare in sola lettura.

Licenza, titolarità e diritti frontend possono essere chiariti in parallelo alla preparazione locale; nessuna conclusione su quei diritti viene inventata per sbloccare un rilascio. Il blocco è documentale per la distribuzione, non un blocco tecnico aggiunto al software.

## Cosa non fare

- Avviare tutti i connettori perché presenti nel catalogo.
- Collegare due siti senza decidere chi prevale su prezzi e giacenze.
- Usare i grafici DEMO come analisi delle vendite dell'attività.
- Cancellare liste o database per ripopolare dati.
- Mettere tutti i dati e i segreti nel pacchetto da condividere.

Riferimenti: [[Backlog completo]] e [[Decisioni e criteri di consegna]].
