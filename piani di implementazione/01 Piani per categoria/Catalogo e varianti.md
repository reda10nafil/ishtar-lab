---
title: "Catalogo e varianti"
updated: 2026-12-23
type: documentazione-progetto
tags: [ishtar-lab, piano, cat]
---

# Catalogo e varianti

## Punto di partenza (7 novembre 2026, superato dalla tabella sotto)

Catalogo e inventario sono collegati al DB: 82 articoli DEMO, otto categorie, creazione/modifica, stato, prezzi, scorte e 14 campi. La scheda espone una variante per articolo; la base Medusa può gestirne di più, ma l'adattatore corrente legge la prima.

Evidenze: frontend/ishtar-lab/catalogo/catalogo.js; API admin/ishtar/catalogo; PIANO-INVENTARIO.md.

## Interventi proposti

La tabella con stato e prova è generata dal backlog; più sotto restano i criteri di accettazione. La priorità non equivale a un'autorizzazione a pubblicare, inviare messaggi, acquistare servizi o cambiare il design.

<!-- backlog: inizio, scritto da tools/backlog.py -->
10 voci: 5 fatte, 2 parziali, 3 da fare. Delle 5 aperte dipendono da: questo PC 5.

| ID | Priorità | Intervento | Stato | Prova e cosa manca |
|---|---|---|---|---|
| CAT-01 | P1 | Varianti taglia × colore nella stessa scheda | Da fare | Il server ha già le rotte delle varianti (`admin/catalogo/prodotti/[id]/varianti`); la soglia si scrive su tutte le voci del prodotto (T24). **Manca (questo PC):** La scheda del pannello mostra una sola variante. |
| CAT-02 | P1 | Campi specifici per categoria moda | Fatto | Otto modelli di campi, uno per categoria con i completi (`modelli.ts`): marchio, codice a barre (EAN), composizione, cura, stagione e condizione per tutte, più vestibilità e misure in cm con limiti per categoria. In Prodotti › Personalizza campi si aggiungono con un pulsante, senza doppioni (stesso id o stessa etichetta, anche «Brand» per «Marchio») e senza toccare i campi già salvati; genere e materiale restano i campi della scheda. Prove: `verifiche/catalogo-campi.test.mjs`, `prova-resi.mjs dimostrativi`, `prova-dimostrativi.js`. |
| CAT-03 | P1 | Controlli tipizzati completi per i campi | Fatto | Il server controlla per tipo ogni valore nuovo o cambiato (`campi.ts` in `controllaCampi`): date vere AAAA-MM-GG, numeri con unità, minimo e massimo, colore #rrggbb, scelte, sì/no, composizione al 100%, oltre agli obbligatori; un minimo sopra il massimo non si salva. Il pannello fa gli stessi controlli nella scheda e nell'importazione CSV, con le stesse frasi in italiano e in inglese. Prove: test del backend, `prova-resi.mjs dimostrativi` (nove casi sulla copia del database), `catalogo-campi.test.mjs`, `prova-dimostrativi.js`. |
| CAT-04 | P1 | Gestione di categorie e sottocategorie dall'app | Da fare | **Manca (questo PC):** Le otto categorie sono fisse nel pannello. |
| CAT-05 | P1 | Modifica massiva con anteprima e storico | Fatto | Nel catalogo, vista a elenco, si scelgono i prodotti con le spunte (anche tutti i mostrati); la barra dei prodotti scelti cambia stato, prezzo (valore, aumento o sconto in percentuale, ai centesimi) o un attributo, anche personalizzato, e conferma in blocco i prezzi dimostrativi. Prima di applicare si vede l'anteprima di ogni prodotto (prima, dopo, chi resta com'è e perché); il server scrive un prodotto alla volta solo se il valore è ancora quello di partenza. Ogni modifica è un lotto (`ishtar/lotti`, origine «blocco») con l'esito di ogni prodotto e i valori di prima: lo storico in «Importa ed esporta» la annulla tornando ai valori di prima solo dove nessuno ha cambiato dopo. Prove: `prova-resi.mjs blocco`, `regole.unit.spec.ts` dei lotti, `catalogo-blocco.test.mjs`, prove a schermo `blocco` e `blocco-reale`. |
| CAT-06 | P1 | Distinzione DEMO, da verificare e reale | Fatto | Il server rifiuta di pubblicare un prodotto dimostrativo finché il prezzo non è confermato: dal pannello (scheda, creazione, CSV), dalle azioni in blocco (saltato e indicato) e dalle rotte della console e del portale aziende (creazione, modifica, lotto, approvazione). Dal ticket 05 anche l'import CSV della console Medusa (nuovo a pezzi e vecchio) si ferma alla conferma se creerebbe o pubblicherebbe un dimostrativo non verificato; la guardia risponde anche sul server vero (id inesistente → 400). Il segno «dati dimostrativi» resta come origine; la conferma porta chi e quando e decade se il prezzo cambia. Il prodotto dimostrativo già pubblicato dal titolare non è stato toccato. Prove: `prova-resi.mjs dimostrativi` e `importa-console`, `dimostrativi.unit.spec.ts`, `prova-dimostrativi.js`. |
| CAT-07 | P2 | Composizione, misure e informazioni moda complete | Fatto | Campi strutturati nei modelli per categoria: vestibilità, misure in cm con limiti, composizione in percentuale (materiali diversi, somma 100), cura, stagione, condizione, marchio e codice a barre (EAN). Tutti facoltativi e vuoti finché una persona o un file li compilano: niente si deduce dalle foto. Prove come CAT-02 e CAT-03. |
| CAT-08 | P2 | Collezioni e outfit persistenti | Parziale | Collezioni nel database con prodotti e visibilità; il server ha un modulo per gli outfit. **Manca (questo PC):** Outfit e completi nel pannello. |
| CAT-09 | P2 | Ricerca, ordinamento e filtri salvati | Parziale | Ricerca, categorie e ordinamento nel catalogo (T17). **Manca (questo PC):** Ricerca a pagine sul server e viste salvate. |
| CAT-10 | P2 | Anagrafica fornitori e identificativi commerciali | Da fare | **Manca (questo PC):** Fornitori, codici interni ed EAN. |
<!-- backlog: fine -->

### Criteri di accettazione

| ID | Priorità | Risultato e prova di accettazione |
|---|---|---|
| CAT-01 | P1 | **Varianti taglia × colore nella stessa scheda** — Un prodotto con due taglie e due colori genera quattro SKU con prezzi, foto e quantità indipendenti; modifica e riapertura conservano tutte le varianti. |
| CAT-02 | P1 | **Campi specifici per categoria moda** — Pellicce, abiti, parti sopra/sotto, completi, borse, scarpe e accessori hanno modelli distinti; genere e materiale restano campi separati. |
| CAT-03 | P1 | **Controlli tipizzati completi per i campi** — Date reali, numeri con unità/intervalli, colore, opzioni e obbligatorietà sono verificati anche sul server; un valore non valido non viene salvato. |
| CAT-04 | P1 | **Gestione di categorie e sottocategorie dall'app** — L'utente può aggiungere/riordinare categorie con anteprima dell'impatto; un cambio non rende orfani i prodotti esistenti. |
| CAT-05 | P1 | **Modifica massiva con anteprima e storico** — Una selezione può aggiornare stato, prezzo o attributi; prima della conferma si vedono gli articoli interessati e dopo si può recuperare la versione precedente. |
| CAT-06 | P1 | **Distinzione DEMO, da verificare e reale** — Ogni dato sintetico conserva origine e revisione; nessun prodotto DEMO è esportabile/pubblicabile su un canale reale senza verifica esplicita. |
| CAT-07 | P2 | **Composizione, misure e informazioni moda complete** — Campi strutturati per vestibilità, misure, composizione percentuale, cura, stagione, condizione, marchio e identificativi; nessuna deduzione certa da foto. |
| CAT-08 | P2 | **Collezioni e outfit persistenti** — Collezioni, abbinamenti e componenti di un completo sono salvati nel DB e rimangono coerenti dopo importazioni o archiviazioni. |
| CAT-09 | P2 | **Ricerca, ordinamento e filtri salvati** — Ricerca server paginata per SKU e attributi, viste salvate e accessibilità dei filtri; nessun caricamento integrale di cataloghi grandi. |
| CAT-10 | P2 | **Anagrafica fornitori e identificativi commerciali** — Fornitore, codice interno, EAN/GTIN autentico e codice del fornitore sono distinti; non si inventano identificativi ufficiali. |

## Dipendenze e regole

Prima stabilità dei dati, fonti autorevoli e confine DEMO/reale; poi collegamento al pannello e prova completa. Se esiste già una funzione backend, valutarla e riutilizzarla prima di riscriverla. Conservare i componenti del primo frontend, i dati e le attribuzioni; niente azzeramenti per semplificare una migrazione.

Ogni intervento si chiude con dati di test, verifica della persistenza, gestione di errore e riavvio, aggiornamento di PROJECT.md/CHANGELOG.md e della riga del [[Backlog completo]]. I criteri descrivono la proposta, non controlli già eseguiti.

Collegamenti: [[Stato delle funzioni]] · [[Roadmap per fasi]] · [[Decisioni e criteri di consegna]].
