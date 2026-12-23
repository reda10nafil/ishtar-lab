---
title: "Siti e canali di vendita"
updated: 2026-12-23
type: documentazione-progetto
tags: [ishtar-lab, piano, web]
---

# Siti e canali di vendita

## Punto di partenza (21 novembre 2026, superato dalla tabella sotto)

La vetrina è una schermata/anteprima dimostrativa, non un editor o un negozio pubblicato. Il backend ha catalogo connettori, OAuth e prove di collegamento; non è accertata una sincronizzazione reale. Un test di accesso riuscito non equivale a gestione del sito. Piattaforma e dominio dell'utente non sono ancora stati indicati. L'ambiente attuale è solo locale: non riceve callback/webhook esterni.

Evidenze: assets/channels-DYxXzfFW.js; `backend/piattaforma/packages/api/src/modules/connectors/catalogo.ts` e `service.ts`; `catalog_bridge.py`. Piano operativo trasversale: [[Piano collegamento end-to-end]].

## Interventi proposti

La tabella con stato e prova è generata dal backlog; più sotto restano i criteri di accettazione. La priorità non equivale a un'autorizzazione a pubblicare, inviare messaggi, acquistare servizi o cambiare il design.

<!-- backlog: inizio, scritto da tools/backlog.py -->
14 voci: 0 fatte, 5 parziali, 9 da fare. Delle 14 aperte dipendono da: account esterno 8, titolare 4, hosting HTTPS 2.

| ID | Priorità | Intervento | Stato | Prova e cosa manca |
|---|---|---|---|---|
| WEB-01 | P1 | Scegliere e collegare il primo sito reale | Da fare | **Manca (titolare):** Piattaforma e dominio. |
| WEB-02 | P1 | Modello di sincronizzazione per ogni entità | Parziale | Prevale Ishtar Lab; identificativi esterni e SKU legati negli import. **Manca (titolare):** Regole per il sito scelto. |
| WEB-03 | P1 | Importazione iniziale e aggiornamenti incrementali | Parziale | Import con anteprima e senza doppioni da Shopify, WooCommerce e API, provato con negozi finti. **Manca (account esterno):** Aggiornamenti incrementali e un negozio vero. |
| WEB-04 | P1 | Webhook firmati e idempotenti | Da fare | **Manca (hosting HTTPS):** Webhook: serve un indirizzo pubblico. |
| WEB-05 | P1 | Pubblicazione controllata dei prodotti | Da fare | **Manca (account esterno):** Pubblicazione su un canale vero. |
| WEB-06 | P2 | Contenuti sito, SEO e pagine | Da fare | Pagine del sito visibili o nascoste. **Manca (account esterno):** Una piattaforma vera. |
| WEB-07 | P2 | Feed Merchant Center e cataloghi social | Da fare | **Manca (account esterno):** Account Merchant Center e codici veri. |
| WEB-08 | P2 | Più negozi con dati separati | Da fare | Il server isola le aziende (`prova-isolamento.mjs`). **Manca (titolare):** Un secondo negozio. |
| WEB-09 | P2 | Salute dei collegamenti e revoca | Parziale | «Verifica» e «Scollega», errori leggibili, rinnovo dei token (T21). **Manca (account esterno):** Ultima sincronizzazione e scadenza con un account vero. |
| INT-02 | P0 | Mappa dati e fonti autorevoli con confine demo/reale | Parziale | Decisione del 21/11: prevale Ishtar Lab. Demo separata dai dati veri (T24). Corrispondenze di Shopify, WooCommerce e API nei connettori. **Manca (titolare):** Dizionario dei campi approvato per il sito vero. |
| INT-06 | P1 | Primo sito in sola lettura e mapping | Parziale | Import in sola lettura con anteprima da Shopify, WooCommerce e API, provato con negozi finti. **Manca (account esterno):** Il negozio vero. |
| INT-07 | P1 | Sync incrementale e webhook del primo sito | Da fare | **Manca (hosting HTTPS):** Dipende da INT-06 e dall’hosting. |
| INT-11 | P1 | Google Search Console in sola lettura | Da fare | **Manca (account esterno):** Account Google. |
| INT-13 | P2 | Merchant Center e diagnostica catalogo | Da fare | **Manca (account esterno):** Account Google. |
<!-- backlog: fine -->

### Criteri di accettazione

| ID | Priorità | Risultato e prova di accettazione |
|---|---|---|
| WEB-01 | P1 | **Scegliere e collegare il primo sito reale** — Registrare dominio, piattaforma e ambiti minimi; ambiente di prova separato e lettura di un campione di prodotti senza pubblicare nulla. |
| WEB-02 | P1 | **Modello di sincronizzazione per ogni entità** — Definire sistema autorevole per prodotto, prezzo, stock e ordine; mappa ID esterni/SKU e precedenza dei conflitti documentate. |
| WEB-03 | P1 | **Importazione iniziale e aggiornamenti incrementali** — Dry run leggibile, cursori, limiti API e riconciliazione periodica; un riavvio non duplica dati. |
| WEB-04 | P1 | **Webhook firmati e idempotenti** — Eventi autenticati, duplicati e fuori ordine gestiti; coda degli errori con riprova manuale e nessuna perdita silenziosa. |
| WEB-05 | P1 | **Pubblicazione controllata dei prodotti** — Selezione del canale, anteprima, campi obbligatori e approvazione dell'utente; nessuna pubblicazione dei record demo. |
| WEB-06 | P2 | **Contenuti sito, SEO e pagine** — Chiarire per piattaforma ciò che è modificabile via API; bozze e revisione di descrizioni, meta, URL e pagine senza sovrascrivere il tema esistente. |
| WEB-07 | P2 | **Feed Merchant Center e cataloghi social** — Export con varianti, foto, disponibilità e identificativi veri; errori di conformità per record, senza GTIN sintetici. |
| WEB-08 | P2 | **Più negozi con dati separati** — Origine di ogni dato visibile, ruoli per negozio e listini distinti; un'azione su un sito non modifica gli altri senza scelta. |
| WEB-09 | P2 | **Salute dei collegamenti e revoca** — Ultima sincronizzazione, scadenza token, ritardi ed errori leggibili; revoca scollega l'account e interrompe le attività relative. |

## Dipendenze e regole

Prima stabilità dei dati, fonti autorevoli e confine DEMO/reale; poi collegamento al pannello e prova completa. Se esiste già una funzione backend, valutarla e riutilizzarla prima di riscriverla. Conservare i componenti del primo frontend, i dati e le attribuzioni; niente azzeramenti per semplificare una migrazione.

Ogni intervento si chiude con dati di test, verifica della persistenza, gestione di errore e riavvio, aggiornamento di PROJECT.md/CHANGELOG.md e della riga del [[Backlog completo]]. I criteri descrivono la proposta, non controlli già eseguiti.

Collegamenti: [[Stato delle funzioni]] · [[Roadmap per fasi]] · [[Decisioni e criteri di consegna]].

Le attività di dominio/hosting, webhook e Google sono raccolte senza duplicati in INT-03, INT-07, INT-11, INT-12 e INT-13 del [[Piano collegamento end-to-end]]. Search Console non è Merchant Center e non è Google Analytics: account, scope, property/data source e finalità vanno distinti. Il pulsante Google OAuth esistente non equivale a un connettore GSC pronto.
