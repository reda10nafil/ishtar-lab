# Dashboard: riferimento (Cirrel) confrontato con la Home di Ishtar Lab

Data della rilevazione: 21 dicembre 2026 (lettura sola in vista; nessun modulo inviato, nessun pulsante di salvataggio premuto).
Il riferimento mostra dati dimostrativi: la data in intestazione è «domenica 1 novembre», il nome è «Noor».
Nostra Home: 127.0.0.1:4273, con dati reali. Il database è quasi vuoto (0 ordini oggi, 0 ordini negli ultimi 7 giorni, 0 € di incasso).

## Riferimento

Struttura generale: barra laterale verticale estesa con icone e puntini di notifica; intestazione con saluto personalizzato, data, pulsante ricerca, campanella con contatore, pulsante «Crea» in evidenza. Sfondo con sfere colorate sfocate, effetto vetro. Griglia a fascia singola in alto (riquadro largo) e poi due colonne.

1. **Riepilogo a tre numeri** (in cima al riquadro grande)
   - «Oggi finora»: incasso del giorno, confronto con la stessa domenica della settimana precedente (variazione percentuale in verde).
   - «Ultimi 7 giorni»: incasso della settimana, confronto con la settimana precedente.
   - «Ordini oggi»: conteggio, confronto con la domenica precedente, con una piccola sparkline in angolo.
   - Forma: testo grande, etichetta piccola sopra, variazione in pillola colorata sotto.

2. **Sales studio** (grafico principale)
   - Grafico ad area/linea con curva morbida. Asse X: mesi (12M, 6M), giorni (30D) oppure giorni della settimana con nomi (7D, Lun-Dom). Asse Y in euro/dollari con etichette in migliaia.
   - Intervalli: 12M, 6M, 30D, 7D (pulsanti a segmenti). Testata: totale del periodo e variazione rispetto allo stesso intervallo precedente.
   - Pulsante a sinistra «Last year» che diventa «Previous» dopo il clic: attiva/disattiva la linea di confronto tratteggiata con il periodo precedente.
   - Tooltip al passaggio del mouse: giorno, valore (es. «Fri, $1.232») e valore del periodo precedente («Before»). La linea di confronto è tratteggiata.
   - Verificato con clic su 7D: l'intervallo cambia e il grafico si ridisegna con animazione.

3. **Obiettivo del mese** (riquadro «November goal», sinistra in seconda fila)
   - Anello di avanzamento con percentuale al centro («1% of $24k»).
   - Colonne a destra: «Booked» (importo prenotato finora), «Daily pace needed» (ritmo giornaliero necessario per raggiungere l'obiettivo con i giorni restanti), «October finished» (totale del mese precedente, come confronto).
   - Conto alla rovescia in testa («29 days to go»), pulsante matita per modificare l'obiettivo.

4. **Live store** (riquadro a destra in seconda fila)
   - Numero grande di visitatori presenti, con collegamento «Visitors» verso la pagina analitica del traffico.
   - Istogramma verticale a barre sottili per l'andamento recente delle visite.
   - Tre righe con valori: carrelli aperti (8), tasso di conversione degli ultimi 30 giorni (2,5%), pagina più visitata.
   - Indicatore di stato con pillola verde «Checkout healthy» (stato del pagamento).

5. **Packing queue** (coda di imballaggio)
   - Sottotitolo che conta gli ordini pagati in attesa. Collegamento «Board» alla lavagna degli ordini da imballare.
   - Riga per ogni ordine da preparare: iniziali del cliente, nome, codice ordine e numero articoli, importo, pulsante «Packed» (segna come imballato: azione di scrittura, non provata).

6. **Running low** (scorte in esaurimento)
   - Elenco di prodotti sotto il punto di riordino. Per ciascuno: icona colorata del prodotto, quantità residua, soglia di riordino, barra di avanzamento (rossa/arancio quando è vuota), pulsante «Restock».
   - Collegamento «Stock» all'inventario. Ordinato dal più critico.

7. **Where sales came from** (provenienza delle vendite per canale)
   - Barra orizzontale divisa in segmenti proporzionali (canali a colori diversi), con legenda sotto: nome canale, percentuale, importo.
   - Periodo: ultimi 30 giorni, con totale in testata.
   - Canali presenti: sito web, Instagram, banco del mercato, ingrosso.

8. **Latest orders** (ultimi ordini)
   - Tabella con colonne: ordine, cliente (avatar con iniziali e città), articoli (icone dei prodotti, fino a tre), data relativa («36 min ago»), totale, stato a pillola colorata (in attesa di pagamento, da imballare, imballato).
   - Riga cliccabile per aprire l'ordine («Click a row to open it») e collegamento «View all».

9. **Best sellers** (più venduti)
   - Elenco numerato con miniatura, nome, totale storico in valuta, unità vendute negli ultimi 30 giorni a destra.
   - Barra di avanzamento sotto ogni prodotto, proporzionale alle unità. Ogni riga porta alla scheda prodotto.
   - Collegamento «Catalog».

10. **Pagina di chiusura e stato**
    - Nota in fondo: le cifre si aggiornano con gli ordini; i rimborsi e gli annulli non contano.
    - Barra di navigazione inferiore per mobile (Home, Ordini, Prodotti, Chat, Altro).
    - Pulsante «Buy this template» e riquadro promozionale: parte del template dimostrativo, non della funzione. Non è una funzione da copiare.

Interazioni osservate: clic sui pulsanti di intervallo; tooltip al passaggio del mouse nel grafico; attivazione/disattivazione del confronto; righe cliccabili negli ordini e nei best seller; pulsanti di azione rapida (Packed, Restock).

## Ishtar Lab oggi

Riquadro «Overview» (Home attuale, sezione dati reali):

- Intestazione: «Ishtar Lab > Overview», saluto con nome, data, sintesi testuale («0 ordini da imballare e [prodotto] in esaurimento»). Pulsanti «Full report» e «New order». Barra superiore fissa con contatore «X sul negozio», cambio tema, notifiche, pulsante «New».
- «Sales · last 7 days»: grafico a linee con filtri Today / 7 days / 30 days / 12 months. Ha il valore totale, una pillola di variazione e tre canali (Online, Shop, Wholesale). Asse Y con etichette duplicate («€2», «€2», «€1», «€1») perché l'arrotondamento a valori interi non distingue i livelli quando i valori sono piccoli: difetto da correggere.
- «Right now / On the online shop»: visitatori presenti (numero grande), barre per fase (navigazione, carrello, checkout), sparkline, obiettivo giornaliero con anello percentuale e matita per modificarlo, pulsante Live. È il corrispettivo del nostro «Live store», ma senza conversione né pagina più vista.
- «Latest sales»: titolo presente, nessun contenuto (stato vuoto non spiegato).
- Quattro riquadri numerici: Orders (ordini 7 giorni), Average order (scontrino medio), Conversion (tasso di conversione), Returning (clienti di ritorno). Ognuno con piccola sparkline.
- «Packing queue»: stato vuoto con icona e testo («Nothing to pack»), pulsante «All orders». Lo stato vuoto è chiaro.
- «Best sellers»: prodotto con miniatura, categoria, incasso, unità 7 giorni, barra. Mostra un solo prodotto.
- «Running low»: un solo prodotto esaurito con pulsante «Pour» (etichetta poco chiara: il riferimento usa «Restock», che è più comprensibile).
- «Team activity»: elenco di modifiche recenti alle collezioni con orario relativo. Le voci sono formulate male («Reda collection deleted», «Reda change»): il soggetto è il nome dell'utente, non l'oggetto.
- Riquadro «INSIGHT»: suggerimento testuale con cifra («The Autumn Edit email brought in €0») e invito «Plan a send». Il testo è in conflitto con i dati reali (campagna a 0 €), quindi appare come testo fisso e non calcolato: da correggere.
- Pulsante «Dati reali» in basso a destra: indica la modalità, utile ma non spiegato.
- Contatori con valori diversi nella stessa schermata («23», «24», «25», «27» visitatori): forse aggiornamento in corso, da verificare.

## Manca o è peggio da noi

Priorità alta
- **Riepilogo a tre numeri con confronto con lo stesso giorno della settimana precedente** («Oggi finora», «Ultimi 7 giorni», «Ordini oggi»). Da noi manca il «Oggi»: esiste solo il filtro di intervallo del grafico. Il confronto è solo «vs the week before».
- **Obiettivo del mese con ritmo giornaliero necessario.** Da noi c'è un obiettivo giornaliero (€0 di €1.600), ma non l'obiettivo mensile, né «prenotato», né «ritmo necessario», né conto alla rovescia.
- **Grafico con intervalli 7D/30D/6M/12M e tooltip con confronto.** Da noi i filtri ci sono (Today, 7 days, 30 days, 12 months) ma il tooltip non confronta con il periodo precedente e le etichette Y sono duplicate. Peggio: nessun pulsante di confronto attivabile.
- **Provenienza delle vendite per canale come barra proporzionale con percentuali e importi.** Da noi i tre canali (Online, Shop, Wholesale) sono solo in una riga di testo sopra il grafico, senza barra né percentuali. Il canale Instagram/mercato del riferimento non ha corrispettivo da noi: da valutare.
- **Coda di imballaggio con azione diretta «Packed» sulla riga.** Da noi la coda è solo uno stato vuoto con link «All orders»; non mostra gli ordini pagati con azione rapida.

Priorità media
- **Ultimi ordini in tabella con colonne (cliente con avatar e città, articoli come icone, data relativa, totale, stato a pillola).** Da noi manca del tutto il riquadro «Latest orders» nella Home. Gli ordini stanno in una pagina separata.
- **Scorte in esaurimento con barra di avanzamento e pulsante Restock.** Da noi c'è «Running low» con un solo prodotto e pulsante «Pour» (etichetta poco chiara). Manca la barra e la quantità residua con soglia.
- **Live store con istogramma di visite e tre indicatori (carrelli, conversione, pagina più vista) e stato del checkout.** Da noi c'è «Right now» con barre di fase e sparkline, ma nessun istogramma del traffico, nessuna pagina più vista e nessuno stato del checkout.
- **Più venduti con barra proporzionale, totale storico e link alla scheda.** Da noi c'è «Best sellers» con un solo prodotto e unità a zero: l'elenco è troppo breve per confrontare. Da migliorare con più righe e link alla scheda.
- **Riepilogo con indicatori di stato del tipo «Checkout healthy».** Da noi manca uno stato sintetico dei servizi di vendita.

Priorità bassa
- **Saluto personalizzato con nome e pulsante Crea in intestazione.** Da noi c'è il saluto con il nome, ma il pulsante è «New»: funzionale, non da cambiare.
- **Pulsanti Packed/Restock come azioni rapide sulle righe.** Il nostro modello è diverso: da valutare dopo l'intervento sulla coda.
- **Barra di navigazione inferiore per mobile.** Da noi è assente nella Home (si vede solo la barra laterale).
- **Riga cliccabile negli ordini e nei best seller con indicazione «Click a row to open it».** Da noi manca l'indicazione.
- **Stato vuoto della Latest sales.** Da noi il titolo esiste senza contenuto: da nascondere o spiegare.

Peggio da noi (da correggere anche senza aggiungere funzioni)
- Etichette Y duplicate nel grafico (€2 €2 €1 €1).
- Testo dell'insight fisso in conflitto con i dati (campagna a €0 presentata come risultato).
- Voci della cronologia del team con soggetto errato («Reda collection deleted»).
- Pulsante «Pour» al posto di un verbo più chiaro per il riordino.
- Contatori visitatori non coerenti tra intestazione, riquadro e stato.

## Grafici mancanti

- Grafico a barre orizzontali segmentate per provenienza delle vendite, con percentuali (riferimento: «Where sales came from»). Da noi assente.
- Anello di avanzamento dell'obiettivo mensile con colonne di ritmo e confronto con il mese precedente (riferimento: «November goal»). Da noi solo l'anello giornaliero di €0 su €1.600.
- Istogramma verticale del traffico in tempo reale (riferimento: «Live store»). Da noi assente.
- Barre orizzontali di avanzamento per le scorte in esaurimento (riferimento: «Running low»). Da noi assenti.
- Barre orizzontali per i più venduti proporzionali alle unità (riferimento: «Best sellers»). Da noi assenti.
- Sparkline nei tre numeri in alto del riferimento («Orders today» ha una sparkline a fianco). Da noi ci sono sparkline ma solo nei quattro riquadri numerici.
- Tooltip con valore del periodo precedente nel grafico principale. Da noi assente.
- Linea di confronto tratteggiata con il periodo precedente nel grafico principale. Da noi assente.

Limiti di questa rilevazione: il riferimento è un dimostrativo con dati fittizi; i nostri dati sono quasi vuoti, quindi per i riquadri a valori zero la valutazione riguarda struttura e stati vuoti, non i numeri. Non sono stati aperti altri moduli né misurati tempi di caricamento. Le azioni Packed, Restock e Buy this template non sono state eseguite.
