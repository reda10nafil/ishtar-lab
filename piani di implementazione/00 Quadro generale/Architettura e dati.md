---
title: "Architettura e dati"
updated: 2026-12-25
type: documentazione-progetto
tags: [ishtar-lab]
---

# Architettura e dati

## Componenti attuali

Stato al 25 dicembre 2026, verificato nel codice e sui servizi accesi. Mappa visiva: [[Mappa architettura.canvas|Mappa dei componenti]].

~~~mermaid
flowchart TD
    U["Titolare - Avvia Ishtar Lab.bat"] --> F["Pannello nel browser - 127.0.0.1:4273/ishtar-lab/"]
    F --> L[("Memoria del browser - Dati demo, lingua, tema")]
    F --> B["Server del pannello e ponte - stesso processo Python, 4273"]
    B --> K[("backup/browser - una copia al giorno")]
    B -->|solo rotte ammesse| A["Server dei dati del negozio - API Medusa/Mercur, 9273"]
    A --> D[("PostgreSQL 17 - 55730")]
    A --> R[("Redis - 56730")]
    A --> S[("Archivio RustFS compatibile S3 - 59730")]
    A --> M[("Mailpit - 58730, SMTP 51730")]
    F -.->|legge le foto| S
    A -.->|solo in uscita, nessun account collegato| E["21 connettori - Telegram, email, chat del sito, negozi, Meta, Google, Stripe e altri"]
~~~

Il ponte gira nello stesso processo Python del server del pannello e inoltra solo rotte ammesse: catalogo, foto, Chat, connettori e 25 gruppi `/api/m/…` (116 rotte; la 116ª, dal 25/12 pomeriggio, è lo stato del server `impostazioni/salute`), ricavati dai `route.ts` del backend una volta per processo (una rotta nuova chiede il riavvio del pannello). Non è un proxy generico: accetta solo la stessa origine con l'intestazione `X-Ishtar-Local: 1`. Entra nel server dei dati come proprietario, con un accesso tenuto lato server: credenziali e token non arrivano al browser. La scelta fra «Dati reali» e «Dati demo» si fa nel browser e il ponte non la conosce. La modalità è locale e a singolo proprietario; non esporre il ponte fuori dal computer. Per callback OAuth/webhook usare un'architettura HTTPS pubblica separata e protetta.

## Cartelle e ruolo

| Percorso relativo alla radice redx | Contenuto |
|---|---|
| frontend/ishtar-lab/assets | Bundle originali compilati e recuperati, senza sorgente: pagine e stile da conservare; si ritoccano solo con tools/modifica-bundle.mjs |
| frontend/ishtar-lab/moduli, catalogo, chat, connettori, lingua | Moduli aggiunti senza build, coerenti con la UI: adattatori dei dati reali, catalogo e strumenti, Chat, App, italiano e inglese |
| brand e frontend/brand | Monogramma e asset Ishtar, più riferimenti separati |
| backend/piattaforma/packages/api | Server dei dati del negozio: rotte, moduli, workflow e lavori pianificati |
| backend/piattaforma/apps | Admin e vendor Mercur (non compilati) e console di supporto (5283, spenta): non la UI scelta |
| backend/infra | Avvio (runtime.mjs), contenitori (compose.yaml), controllo dell'isolamento e prove su copia del database (prova-resi.mjs) |
| chat-sito | Chat del sito su un progetto Supabase dedicato: progettata, non collegata |
| tools | Backup e ripristino, modifiche ai bundle, prove a schermo (tools/prove-schermo) |
| dati/sorgenti | Copia immutata del CSV fornito |
| outputs/ishtar-catalogo-20261106 | CSV DEMO e registro delle integrazioni fittizie |
| verifiche | Test del pannello e del ponte, rapporti delle prove e copie di file; non sono un backup del database |
| backup | Backup completi (database, archivio, configurazione privata, memoria del browser): solo su questo PC, mai su GitHub |
| Recupero-pannello-2026-11-06/originale | Salvataggio storico intoccabile, non da eseguire o distribuire |
| piani di implementazione | Questo vault; note, priorità, fonti e decisioni |

## Dove si trovano i dati

- Prodotti, varianti, offerte, prezzi e scorte: strutture native Medusa/Mercur nel database. Il prezzo è quello in EUR dell'offerta; costo e conferme dei prezzi (`conferme_importi`) stanno nei metadati dell'offerta.
- Attributi aggiuntivi dell'articolo: metadati prodotto ishtar_v1, compreso il segno «dimostrativo» (`demo: true`). È un dato del database e non c'entra con la modalità «Dati demo» del browser.
- Definizioni dei campi e categorie: configurazione nei metadati dello store (`ishtar_catalog`).
- Ordini, bozze, resi, cassa, clienti, sconti, carte regalo, ingrosso, marketing, negozio online, spese, fatture, impostazioni, team, avvisi, assistenza e Registro: nel database, nelle tabelle Medusa/Mercur e dei 14 moduli propri. Con «Dati reali» il pannello li legge e li scrive tramite il ponte.
- Importazioni CSV e modifiche in blocco: lotti (`lotto_csv`, origine `csv` o `blocco`) con le righe (`riga_csv`); profili dei fornitori in `profilo_csv`; registro delle foto in `foto_caricata`.
- Foto caricate: bucket ishtar-lab-assets sull'archivio RustFS (59730), lette direttamente dal browser; un URL esterno resta esterno (al 25/12, 52 foto su 83). Ricevute delle spese in `ricevute/`.
- Chat: conversazioni nel database; nessun canale reale collegato.
- «Dati demo»: copia dimostrativa nella memoria del browser, che non scrive mai nel database. Una copia al giorno della memoria del browser va in `backup/browser/` (ultime 30).
- Eventi, workflow, lucchetti e cache: Redis. Email locali: Mailpit, non consegna commerciale esterna.

## Identità e porte

Istanza ishtar-lab-redx; volumi ishtar_lab_redx_postgres, ishtar_lab_redx_redis e ishtar_lab_redx_storage; rete ishtar_lab_redx_private. Immagini (25/12): Redis 7.4.11, Mailpit v1.31.6 e RustFS 1.0.5 fissati per impronta in `backend/infra/compose.yaml`; Postgres 17.12 (`postgres:17.12-alpine3.24`) fissato per impronta il 26/12, dopo una prova sui dati veri ripristinati: prima era la 17.11 sull'etichetta `17-alpine`, un'immagine non più nel registro. Elenco completo dei componenti in `INVENTARIO-COMPONENTI.md`, procedura per cambiarli in `backend/infra/AGGIORNARE-I-SERVIZI.md`. Pannello e ponte 4273, API 9273, DB 55730, Redis 56730, archivio S3 (RustFS) 59730 e console 59731, Mailpit 58730/SMTP 51730. Spenti: console di supporto 5283 e servizio di prova dei connettori 59732. Tutte le pubblicazioni configurate sono su 127.0.0.1, e a ogni avvio `backend/infra/istanza.mjs` controlla che l'API punti a questi servizi. Sullo stesso server Postgres c'è anche `ishtar_lab_redx_prima_ripristino`, la copia lasciata da `tools/ripristina_sicuro.py`. La «versione 2», con i contenitori accesi su 558xx/568xx/598xx, è un'istanza separata.

Nessun segreto viene copiato nel vault. La cartella originale fuori da redx e i suoi servizi devono restare intatti. Modificare uno SKU identificativo non è attualmente un flusso supportato dall'editor: serve una migrazione controllata, non una sostituzione silenziosa.

## Punti da migliorare

L'adattatore prende la prima variante; la lettura completa ha un limite di 10.000 prodotti e non è una ricerca paginata. I conflitti sono gestiti: ogni salvataggio confronta il valore di partenza sotto un lucchetto per prodotto e, se è cambiato, risponde 412 senza scrivere; l'atomicità fra offerta, prodotto e scorte resta da verificare. Dal codice, il ponte non rinnova l'accesso quando il server dei dati risponde 401 e, con più di 8 parametri nella query, chiude la connessione senza risposta invece di rispondere 400 (non provato). I sorgenti della UI originale non sono stati recuperati come progetto ricompilabile. Vedere [[Catalogo e varianti]], [[Sicurezza backup e continuita]] e [[Interfaccia e qualita]].

La copia attuale è locale: `127.0.0.1:4273` e `:9273` non sono raggiungibili da Google/Meta o dal sito. La pagina App elenca 21 connettori del server dei dati, nessuno collegato al 25/12: tre canali con il flusso pronto (Telegram, casella email, chat del sito), tre negozi in importazione di sola lettura (Shopify, WooCommerce, API personalizzata) e gli altri con la sola verifica dell'accesso; questo non implementa automaticamente sincronizzazioni o pubblicazioni. Il CRM via Telegram/IMAP e la casella Supabase sono progettati per polling, ma richiedono i relativi account. Webhook/callback live richiedono hosting HTTPS, rotazione credenziali e registrazione degli endpoint. Vedi [[Piano collegamento end-to-end]].
