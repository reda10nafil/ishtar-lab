# Prodotti: Catalog, Stock, Collections (confronto con Ishtar Lab)

Data della verifica: 21 dicembre 2026 (sessione di sola lettura, una scheda del browser).
Riferimento: https://demo.codeandchill.store/cirrel/#/products/catalog (tema dimostrativo "Cirrel", negozio di tè fittizio, dati demo).
Nostro pannello: http://127.0.0.1:4273/ishtar-lab/#/products/catalogue (modalità «Dati reali»).

Nota: i numeri del riferimento sono dati dimostrativi. Non sono prove di funzionamento reale. Nessun pulsante di salvataggio è stato premuto; sul nostro pannello è stato solo letto.

## Riferimento

### Catalog (Products › Catalog)
- Intestazione: titolo con sottotitolo e conteggio «23 products on sale». Pulsante «Add product» in alto a destra.
- Tre schede: Catalog, Stock (con badge di conteggio, 5), Collections.
- Barra filtri: ricerca per nome, segmento Active / Drafts / Archived, ordinamento (es. Best selling, Price high to low, Name), passaggio vista a griglia/lista.
- Chip di categoria: All, Green tea, Black tea, Oolong, Herbal, Teapots, Cups & bowls, Gifts & kits, con icona.
- Schede prodotto: badge di giacenza («210 in stock», «Low stock», «Out of stock», «Draft»), tipo e peso, nome, prezzo, unità vendute negli ultimi 30 giorni.
- Dettaglio prodotto (pannello laterale): immagine, prezzo, varietà, citazione di marketing, tre riquadri (in stock, vendute in 30 giorni, margine), sezione Stock con «About 54 days left at current pace · reorder at 60», totali di sempre (unità, ricavo, costo unitario), recensioni con stelle. Pulsanti Close, modifica, azione principale.

### Stock (Products › Catalog › scheda Stock)
- Quattro riquadri: Units on shelves (totale pezzi e numero di prodotti), Stock at cost (costo e valore al prezzo di vendita), Running low (quanti sono al punto di riordino o sotto), Sold out (quanti esauriti, con i nomi).
- Tabella «Stock levels», ordinata per urgenza («cover at the last 30 days' pace»). Filtri All / Low / Out con conteggio.
- Colonne: prodotto con categoria, barra di livello, quantità in stock, punto di riordino, copertura in giorni, correzione (meno / più), pulsante Restock.
- Copertura in giorni per ogni riga (es. 3, 7, 54, 169 giorni).
- Non visti in questa sessione: storico movimenti, avvisi automatici fuori dalla tabella, grafici sulle scorte.

### Collections (Products › Catalog › scheda Collections)
- Le collezioni sono raggruppamenti per categoria di prodotto: Green tea, Black tea, Oolong, Herbal, Teapots, Cups & bowls, Gifts & kits.
- Ogni collezione è una scheda con nome, numero di prodotti e unità, ricavo, quota di vendite (barra di avanzamento), unità vendute nel mese.
- Sotto le schede: grafico a barre «Units sold by collection», ultimi 30 giorni.
- Creazione di una collezione, regole e immagini: non verificate (nessun pulsante di creazione osservato nella sessione).

## Ishtar Lab oggi

### Catalogue (Products › Catalogue)
- Intestazione «Prodotti», sottotitolo «82 articoli · catalogo Ishtar Lab». Pulsanti: Personalizza campi, Importa CSV, Nuovo prodotto.
- Tre schede: Catalogue, Inventory (badge 1), Collections.
- Ricerca per nome, nota o SKU. Segmento Attivi / Bozze / Archiviati. Vista griglia/lista.
- Chip per categoria moda: Everything 81, Pellicce 22, Abiti 0, Parte sopra 2, Parte sotto 0, Completi 0, Borse 51, Scarpe 1, Accessori 5. Il totale 81 non coincide con 82 articoli: da verificare.
- Schede prodotto con iniziali, categoria e taglia, prezzo in euro e badge di giacenza («24 in stock», «Sold out»). Nessun dato di vendita sulla scheda.
- Dettaglio (pannello laterale, verificato su Sneaker Urban): prezzo, margine 50%, vendite 30 giorni 0, costo di produzione 45 euro, giacenza 24 con riordino a 5, descrizione, materiale, taglia, collezioni «—», pulsante «Modifica dettagli, foto e campi».
- Incoerenza di stato: il dettaglio mostra «Attivi» ma sotto dice «Draft — only you can see it».
- Nell'intestazione il contatore «N on the shop» è cambiato durante la sessione (23, 20, 22) senza modifiche: da controllare che sia un dato reale.

### Inventory (Products › Inventory)
- Tre riquadri: Valore del magazzino al costo (€117.154 nell'ultima lettura, era €87.342 in una precedente: il valore cambia), Pezzi disponibili (80), Quantità in arrivo (0).
- Tabella «Scorte», ordinata dal livello più basso al punto di riordino. Filtri Everything / Needs attention.
- Colonne: prodotto, barra di livello, vendite 30 giorni, giorni di copertura, contatore +/- con conteggio, pulsante «Ordina» per l'ordine in arrivo.
- Problema: tutte le righe mostrano «Draft · reorder at 5» (anche quelli attivi). Il punto di riordino è 5 per tutti, quindi non rappresenta il ritmo di vendita. Con vendite a zero, i giorni di copertura risultano «—» per quasi tutti.
- Mancano: colonne di copertura calcolate, storico movimenti, azione di rifornimento, avvisi in testa alla pagina.

### Collections (Products › Collections)
- Titolo «Prodotti» con sottotitolo «How the online shop is browsed».
- Nessuna collezione presente: solo la scheda vuota «New collection / Group products for the online shop».
- Il dettaglio prodotto indica «Collections —».
- In più: la copia Ishtar è sul database (adattatore collezioni registrato il 20 dicembre). Il vuoto va verificato contro i dati reali.

## Manca o è peggio da noi

### Priorità alta
1. Collezioni vuote e senza conteggi: il riferimento le usa come raggruppamento con numero di prodotti, unità, ricavo e quota di vendite. Noi abbiamo solo la scheda vuota.
2. Vendite e copertura: il riferimento calcola i giorni di copertura per ogni prodotto. Da noi le vendite a 30 giorni sono zero e la copertura è «—» quasi ovunque, quindi la tabella Scorte non aiuta a decidere.
3. Punto di riordino uguale per tutti (5): il riferimento lo imposta per prodotto (es. 40, 60, 20). Qui serve un campo per prodotto nel dettaglio.
4. Stato incoerente: tutte le scorte mostrano «Draft» anche per i prodotti attivi; il dettaglio dice «Attivi» e «Draft» insieme. È un difetto di dati o di etichette.

### Priorità media
5. Riquadri del riferimento in Stock: pezzi sugli scaffali, valore al costo e a prezzo di vendita, numero in esaurimento, numero esauriti con i nomi. Da noi ci sono solo tre riquadri nella scheda Inventory, senza valore al prezzo di vendita e senza esauriti con nomi.
6. Filtri di urgenza: il riferimento ha All / Low / Out con conteggio. Il nostro ha Everything / Needs attention senza conteggi.
7. Dettaglio prodotto: il riferimento mostra margine, vendite totali, ricavo, costo unitario, recensioni. Il nostro mostra margine e vendite 30 giorni, ma non vendite totali, ricavo né recensioni.
8. Ordinamento della griglia prodotti: il riferimento ha «Best selling» e «Price high to low». Non abbiamo verificato un ordinamento visibile in Ishtar.
9. Azioni di giacenza: il riferimento ha correzione con meno/più e Restock per riga. Noi abbiamo +/- e «Ordina»; manca un'azione di rifornimento esplicita e lo storico.
10. Contatore «on the shop» instabile durante la sessione: da controllare prima di mostrarlo al titolare.

### Priorità bassa
11. Vista lista con colonne ricche: il riferimento mostra le colonne di vendita nella lista. Da noi la lista è da verificare.
12. Badge di giacenza sulle schede: il riferimento mostra «Low stock» e «Out of stock» già sulla scheda. Da noi c'è solo il numero di pezzi e «Sold out».
13. Chip categoria: il totale 81 non coincide con 82 articoli. Da verificare.

## Grafici mancanti

Grafici presenti nel riferimento e assenti da noi (verificati sulla sessione):
1. Barra orizzontale di quota di vendite per collezione (Collections) con progress bar.
2. Grafico a barre «Units sold by collection», ultimi 30 giorni (Collections).
3. Barre di livello per riga con copertura (Stock): da noi esistono barre di livello in Inventory, ma sono quasi vuote per le vendite a zero.
4. Mini-grafico per prodotto «LAST 14 DAYS» nel dettaglio: da noi l'etichetta esiste ma il contenuto va verificato (con vendite zero è probabilmente vuoto).
5. Sparkline o grafico di copertura nel riepilogo Stock: assente.

Fuori gruppo ma presente nel riferimento: grafico «Sales studio» nella dashboard e grafico di canali di vendita («Where sales came from»). Non fa parte di questo gruppo, da passare al gruppo dashboard.

## Limiti della verifica
- Una sola sessione, un solo giorno. Non è stato possibile verificare creazione di collezioni o regole, né lo storico movimenti del riferimento.
- Il riferimento usa dati dimostrativi. Il nostro pannello usa dati reali: i conteggi cambiano durante la sessione.
- Il dettaglio di Stock nel riferimento risultava in caricamento nello screenshot. I valori sono stati letti dal testo della pagina.
- Nessun dato personale o credenziale è stato raccolto o copiato.
