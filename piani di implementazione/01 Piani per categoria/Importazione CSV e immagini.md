---
title: "Importazione CSV e immagini"
updated: 2026-12-23
type: documentazione-progetto
tags: [ishtar-lab, piano, imp]
---

# Importazione CSV e immagini

## Punto di partenza (7 novembre 2026, superato dalla tabella sotto)

CSV con anteprima, mapping, creazione di campi e gestione duplicati SKU verificato dal selettore file. Handler drag and drop implementato, trascinamento fisico non provato. Upload foto locale provato nel bucket; URL esterni conservati come link.

Evidenze: catalogo/csv.mjs; catalogo/catalogo.js; verifiche/csv.test.mjs; verifiche/qa-catalogo-operativo.json.

## Interventi proposti

La tabella con stato e prova è generata dal backlog; più sotto restano i criteri di accettazione. La priorità non equivale a un'autorizzazione a pubblicare, inviare messaggi, acquistare servizi o cambiare il design.

<!-- backlog: inizio, scritto da tools/backlog.py -->
10 voci: 0 fatte, 5 parziali, 5 da fare. Delle 10 aperte dipendono da: questo PC 9, titolare 1.

| ID | Priorità | Intervento | Stato | Prova e cosa manca |
|---|---|---|---|---|
| IMP-01 | P0 | Provare il trascinamento reale da Esplora file | Parziale | Pulsante e trascinamento usano la stessa lettura (`catalogo.js`, `readFile`); i file non CSV sono rifiutati con un messaggio. **Manca (titolare):** Un trascinamento vero da Esplora file: dal browser di prova non si può fare. |
| IMP-02 | P1 | Importazioni per lotto recuperabili e annullabili | Da fare | Un import interrotto si può rilanciare: gli SKU già presenti non si duplicano. **Manca (questo PC):** Lotti registrati e annullabili. |
| IMP-03 | P1 | Profili di mapping salvati e versionati | Da fare | **Manca (questo PC):** Associazioni salvate per fornitore. |
| IMP-04 | P1 | Resoconto per riga e conflitti controllabili | Parziale | Anteprima con le differenze, conteggi di creati, aggiornati, invariati, ignorati ed errori con il motivo; un valore cambiato altrove non viene sovrascritto. **Manca (questo PC):** Esito riga per riga da scaricare. |
| IMP-05 | P1 | Associazione assistita delle immagini locali | Da fare | **Manca (questo PC):** Abbinamento delle foto locali agli SKU. |
| IMP-06 | P1 | Validazione server e pulizia dei caricamenti | Parziale | Tipo e peso controllati alla scelta del file; limite anche nel ponte. **Manca (questo PC):** Contenuto controllato dal server (le ricevute lo fanno già) e pulizia delle foto rimaste senza prodotto. |
| IMP-07 | P2 | Copia controllata delle foto remote | Da fare | Si salva l’indirizzo della foto. **Manca (questo PC):** Copia locale con limiti e protezioni di rete. |
| IMP-08 | P2 | Galleria per variante e ottimizzazione | Parziale | Più foto per prodotto, copertina e ordine. **Manca (questo PC):** Miniature, testo alternativo e foto per variante. |
| IMP-09 | P2 | Esportazione del catalogo completo e XLSX | Da fare | Il server prepara già la tabella dei prodotti (`impostazioni/esporta/prodotti`), senza campi personalizzati. **Manca (questo PC):** Campi del catalogo, pulsante nel pannello, prova di andata e ritorno, XLSX. |
| IMP-10 | P2 | Versioni dei file e import differenziale | Parziale | Anteprima delle sole differenze per ogni SKU. **Manca (questo PC):** Impronta e origine dei file. |
<!-- backlog: fine -->

### Criteri di accettazione

| ID | Priorità | Risultato e prova di accettazione |
|---|---|---|
| IMP-01 | P0 | **Provare il trascinamento reale da Esplora file** — Trascinando un CSV nella pagina prodotti si apre la stessa anteprima del pulsante; altri file vengono respinti con messaggio leggibile. |
| IMP-02 | P1 | **Importazioni per lotto recuperabili e annullabili** — Un'interruzione a metà import consente ripresa senza duplicati; l'annullamento ripristina soltanto i record del lotto e non gli aggiornamenti successivi. |
| IMP-03 | P1 | **Profili di mapping salvati e versionati** — Un secondo CSV dello stesso fornitore riutilizza associazioni, formato numeri e separatore; campi sconosciuti richiedono revisione. |
| IMP-04 | P1 | **Resoconto per riga e conflitti controllabili** — Record creati, aggiornati, saltati o errati sono scaricabili; zero, vuoto e non disponibile sono distinti e i conflitti non sovrascrivono silenziosamente. |
| IMP-05 | P1 | **Associazione assistita delle immagini locali** — Anteprima dei candidati per SKU/hash/nome; ogni abbinamento ambiguo viene confermato e gli originali non vengono modificati. |
| IMP-06 | P1 | **Validazione server e pulizia dei caricamenti** — Verifica di contenuto e dimensioni, limiti per immagine, nomi sicuri e gestione degli oggetti rimasti senza prodotto; nessuna cancellazione di file condivisi. |
| IMP-07 | P2 | **Copia controllata delle foto remote** — Download con limiti, timeout, DNS/IP sicuri e controllo contenuto; URL non disponibile segnalato, provenienza conservata e nessun accesso a reti private. |
| IMP-08 | P2 | **Galleria per variante e ottimizzazione** — Miniature, ordine, immagine principale, testo alternativo e associazione variante; originali conservati e caricamento veloce. |
| IMP-09 | P2 | **Esportazione del catalogo completo e XLSX** — Export degli effettivi dati DB con campi e varianti; round trip di un campione verificato. Il CSV demo scaricabile non viene chiamato export del catalogo. |
| IMP-10 | P2 | **Versioni dei file e import differenziale** — Hash e origine dei file, validazione dell'intero lotto e anteprima delle sole differenze; report privo di segreti. |

## Dipendenze e regole

Prima stabilità dei dati, fonti autorevoli e confine DEMO/reale; poi collegamento al pannello e prova completa. Se esiste già una funzione backend, valutarla e riutilizzarla prima di riscriverla. Conservare i componenti del primo frontend, i dati e le attribuzioni; niente azzeramenti per semplificare una migrazione.

Ogni intervento si chiude con dati di test, verifica della persistenza, gestione di errore e riavvio, aggiornamento di PROJECT.md/CHANGELOG.md e della riga del [[Backlog completo]]. I criteri descrivono la proposta, non controlli già eseguiti.

Collegamenti: [[Stato delle funzioni]] · [[Roadmap per fasi]] · [[Decisioni e criteri di consegna]].
