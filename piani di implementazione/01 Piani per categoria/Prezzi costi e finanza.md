---
title: "Prezzi costi e finanza"
updated: 2026-12-23
type: documentazione-progetto
tags: [ishtar-lab, piano, fin]
---

# Prezzi costi e finanza

## Punto di partenza (7 novembre 2026, superato dalla tabella sotto)

Prezzo e costo articolo persistono nel catalogo; non sono una contabilità certificata. Molti importi del catalogo sono stati inventati per la DEMO e non rappresentano acquisti, margini o valori fiscali reali.

Evidenze: API admin/ishtar/catalogo e catalogo/comune/offerte; provenienza-demo.json.

## Interventi proposti

La tabella con stato e prova è generata dal backlog; più sotto restano i criteri di accettazione. La priorità non equivale a un'autorizzazione a pubblicare, inviare messaggi, acquistare servizi o cambiare il design.

<!-- backlog: inizio, scritto da tools/backlog.py -->
7 voci: 1 fatte, 2 parziali, 4 da fare. Delle 6 aperte dipendono da: questo PC 3, titolare 2, account esterno 1.

| ID | Priorità | Intervento | Stato | Prova e cosa manca |
|---|---|---|---|---|
| FIN-01 | P1 | Separare valori demo e prezzi confermati | Fatto | Prezzo e costo di un prodotto dimostrativo contano solo se confermati, con chi e quando (nei metadati dell'offerta, nascosti a negozio e aziende). Finché non sono confermati restano fuori da pubblicazione (CAT-06), margini delle analisi e degli outfit, valore del magazzino, riquadro «Valore al costo» dell'Inventario in «Dati reali» (dice quanti sono da confermare) e costo del venduto in Finanze («—» se nessun costo è noto). Un costo vuoto non resta da confermare. Prove: `prova-resi.mjs dimostrativi`, `moduli-prodotti.test.mjs`, `moduli-finanza.test.mjs`, `prova-dimostrativi.js`. |
| FIN-02 | P1 | Valute, imposte e arrotondamenti | Parziale | Euro, regione Italia con IVA 22%, sconti giusti con e senza IVA (T23). **Manca (titolare):** Aliquota e regola dell’ordine minimo, da confermare. |
| FIN-03 | P2 | Margine completo per ordine e prodotto | Parziale | Margine per prodotto; costo del venduto informativo nelle Finanze. **Manca (questo PC):** Trasporto, commissioni e resi nel margine; costo per ordine. |
| FIN-04 | P2 | Listini e storico prezzi | Da fare | **Manca (questo PC):** Listini e storico dei prezzi. |
| FIN-05 | P2 | Riconciliazione incassi e documenti | Da fare | **Manca (account esterno):** Dati di un fornitore di pagamenti. |
| FIN-06 | P2 | Esportazione o integrazione contabile | Da fare | Estratto delle Finanze in CSV. **Manca (titolare):** Gestionale da scegliere col commercialista. |
| FIN-07 | P3 | Budget e scenari decisionali | Da fare | **Manca (questo PC):** Scenari separati dai conti veri. |
<!-- backlog: fine -->

### Criteri di accettazione

| ID | Priorità | Risultato e prova di accettazione |
|---|---|---|
| FIN-01 | P1 | **Separare valori demo e prezzi confermati** — Importi sintetici esclusi da pubblicazione e analisi economiche reali finché verificati; registro di chi ha confermato ogni campo. |
| FIN-02 | P1 | **Valute, imposte e arrotondamenti** — Valuta esplicita e regole IVA per il mercato scelto, prezzi inclusi/esclusi e conversioni datate; calcoli in unità minori. |
| FIN-03 | P2 | **Margine completo per ordine e prodotto** — Costo acquisto, trasporto, commissioni, resi e sconti distinti; margine lordo e netto definito senza deduzioni fiscali automatiche. |
| FIN-04 | P2 | **Listini e storico prezzi** — Listini per canale/cliente, intervalli di validità e simulazione dell'effetto; prezzi precedenti conservati. |
| FIN-05 | P2 | **Riconciliazione incassi e documenti** — Pagamento, commissione, versamento e rimborso confrontati con i documenti del provider; scarti visibili. |
| FIN-06 | P2 | **Esportazione o integrazione contabile** — Scegliere col consulente il gestionale e i campi necessari; il connettore presente non è prova di fatturazione elettronica conforme. |
| FIN-07 | P3 | **Budget e scenari decisionali** — Scenario ricavi/costi separato dai consuntivi e con ipotesi modificabili; nessuna previsione presentata come garanzia. |

## Dipendenze e regole

Prima stabilità dei dati, fonti autorevoli e confine DEMO/reale; poi collegamento al pannello e prova completa. Se esiste già una funzione backend, valutarla e riutilizzarla prima di riscriverla. Conservare i componenti del primo frontend, i dati e le attribuzioni; niente azzeramenti per semplificare una migrazione.

Ogni intervento si chiude con dati di test, verifica della persistenza, gestione di errore e riavvio, aggiornamento di PROJECT.md/CHANGELOG.md e della riga del [[Backlog completo]]. I criteri descrivono la proposta, non controlli già eseguiti.

Collegamenti: [[Stato delle funzioni]] · [[Roadmap per fasi]] · [[Decisioni e criteri di consegna]].
