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
10 voci: 7 fatte, 2 parziali, 1 da fare. Delle 3 aperte dipendono da: questo PC 2, titolare 1.

| ID | Priorità | Intervento | Stato | Prova e cosa manca |
|---|---|---|---|---|
| IMP-01 | P0 | Provare il trascinamento reale da Esplora file | Parziale | Pulsante e trascinamento usano la stessa lettura (`catalogo.js`, `readFile`); i file non CSV sono rifiutati con un messaggio. **Manca (titolare):** Un trascinamento vero da Esplora file: dal browser di prova non si può fare. |
| IMP-02 | P1 | Importazioni per lotto recuperabili e annullabili | Fatto | Ogni importazione CSV del pannello è un lotto sul server (`ishtar/lotti`) con il file d'origine, l'esito di ogni riga e i valori scritti. Lo stesso file ripreso dopo un'interruzione salta le righe già scritte, senza doppioni; l'annullamento riporta ai valori di prima solo ciò che nessuno ha cambiato dopo e toglie i prodotti creati rimasti intatti, senza vendite né riserve. Prove: `prova-resi.mjs lotti`, `regole.unit.spec.ts` dei lotti, prova a schermo `catalogo`. |
| IMP-03 | P1 | Profili di mapping salvati e versionati | Fatto | Profili per fornitore salvati sul server (`ishtar/profili`) con una versione per ogni salvataggio: associazioni, campi personalizzati, convenzione dei numeri per colonna, separatore e «Aggiorna». Un secondo file dello stesso fornitore riceve il profilo da solo; una colonna che il profilo non conosce resta «da assegnare» e ferma l'importazione. Prove: `prova-resi.mjs lotti` (versioni 1 e 2), `catalogo-profili.test.mjs`, prova a schermo `catalogo`. |
| IMP-04 | P1 | Resoconto per riga e conflitti controllabili | Fatto | Anteprima con le differenze, conteggi di creati, aggiornati, invariati, ignorati ed errori con il motivo; un valore cambiato altrove non viene sovrascritto (412). Resoconto del lotto scaricabile in CSV (riga, SKU, esito, motivo, valori prima → dopo, annullamento), senza dati personali. «Non disponibile» è diverso da vuoto e da zero: un prodotto esistente tiene il valore salvato, uno nuovo lo chiede nel file. Prove: `catalogo-lotti.test.mjs`, `importa.test.mjs`, `prova-resi.mjs lotti`, prova a schermo `catalogo`. |
| IMP-05 | P1 | Associazione assistita delle immagini locali | Fatto | «Foto dal computer» nella finestra «Importa ed esporta»: candidati per SKU (parola intera: AB-1 non è AB-10), per nome del prodotto e per impronta (foto già in una scheda). Si spunta da sola solo la foto con un solo SKU esatto; le ambigue e quelle trovate dal nome si scelgono. Le foto si caricano così come sono: l'impronta del file nell'archivio è quella dell'originale. Prove: `catalogo-foto.test.mjs`, `prova-resi.mjs foto` (abbinamento alla scheda e originale intatto), prova a schermo `catalogo`. |
| IMP-06 | P1 | Validazione server e pulizia dei caricamenti | Fatto | Rotta `ishtar/foto`: una foto per richiesta, tipo e misure letti dai byte (PNG, JPG, WebP; al massimo 10 MB; da 100 a 10.000 pixel per lato e 50 milioni in tutto), nome nell'archivio scelto dal server, nessun doppione della stessa foto, registro delle foto caricate. Foto senza prodotto: solo quelle del registro, caricate da più di un giorno e non usate da nessuna scheda (righe cancellate e metadati compresi); si tolgono solo su richiesta, dopo un nuovo controllo; i file fuori dal registro non compaiono mai. Prove: `regole.unit.spec.ts` delle foto, `prova-resi.mjs foto` (archivio ripulito alla fine), `test_ponte_moduli.py`, prova a schermo `catalogo`. |
| IMP-07 | P2 | Copia controllata delle foto remote | Da fare | Si salva l’indirizzo della foto. **Manca (questo PC):** Copia locale con limiti e protezioni di rete. |
| IMP-08 | P2 | Galleria per variante e ottimizzazione | Parziale | Più foto per prodotto, copertina e ordine. **Manca (questo PC):** Miniature, testo alternativo e foto per variante. |
| IMP-09 | P2 | Esportazione del catalogo completo e XLSX | Fatto | Esportazione del catalogo dalla finestra «Importa ed esporta», in CSV e XLSX, dai valori letti al momento dal database (rotta `ishtar/catalogo/esporta`, POST per restare nel Registro): campi personalizzati, una riga per variante, costi solo con i permessi sui margini. Andata e ritorno: il CSV reimportato non cambia nulla e, riletto senza la scheda di partenza, ridà ogni valore pieno (sugli 82 prodotti veri: 0 nuovi, 0 campi nuovi, 0 con modifiche; 246 valori personalizzati e 83 foto tornati uguali) e una cella cambiata cambia solo quel campo; l'XLSX si apre in Excel. In «Dati demo» la finestra non si apre, quindi nessun file demo passa per esportazione del catalogo. Prove: `catalogo-esporta.test.mjs`, `catalogo-xlsx.test.mjs`, `righe.unit.spec.ts`, `prova-resi.mjs esporta`, prove a schermo `catalogo` e `importa-esporta-reale`. |
| IMP-10 | P2 | Versioni dei file e import differenziale | Fatto | Ogni lotto tiene impronta SHA-256, nome, peso, codifica e separatore del file e chi lo ha importato; l'intero file si controlla nell'anteprima prima di scrivere (una riga sbagliata ferma tutto); l'anteprima dice quante schede cambierebbero, mostra prima le righe nuove o cambiate e per ognuna i soli campi diversi (le prime otto righe e i nomi dei campi: i valori prima e dopo stanno nel resoconto del lotto); il resoconto non ha email né percorsi. Prove: `prova-resi.mjs lotti`, `catalogo-lotti.test.mjs`, prove a schermo `catalogo` e `importa-esporta-reale`. |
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
