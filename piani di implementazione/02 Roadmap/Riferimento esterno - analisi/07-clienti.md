# 07 - Clienti: People e Segments (riferimento vs Ishtar Lab)

Data della verifica: 21 dicembre 2026. Metodo: sola lettura nel browser integrato (due schede dedicate). Nessun campo compilato, nessun pulsante di salvataggio o invio premuto, nessun dato personale annotato. Il riferimento è un pannello dimostrativo di terzi: i suoi dati sono di esempio.

## Riferimento (demo Cirrel)

### People
- Intestazione: 124 clienti, descritti come bevitori di tè, acquirenti regalo e quattro caffè.
- Azione in alto: Aggiungi cliente. Tre schede: People, Segments, Reviews (con contatore).
- Chip di filtro con conteggio: Everyone 124, VIP 25, Regular 59, New 9, At risk 27, Wholesale 4. I gruppi sommano 124: ogni cliente sta in un solo segmento.
- Ordinamento a tendina: Most spent, Most orders, Latest order (più Name nella lista). Ricerca per nome, email o città.
- Colonne tabella: Customer (nome, email), City, Segment (etichetta colorata), Orders, Spent, Last order (data relativa: "1 h ago", "Yesterday", data assoluta).
- Riga cliente: avatar con iniziali, nome, email. Indica il segmento con un'etichetta e un punto colorato per i VIP.
- Dettaglio cliente (drawer laterale che si apre dal nome, non una pagina): intestazione con città e "customer since", email, telefono, etichette (VIP, Subscriber), tre numeri (Orders, Spent, Avg. order), elenco "Recent orders" con numero ordine, data, numero articoli, stato (Shipped, Packed, Delivered) e importo. Campo Note libero. Pulsanti Email (link mailto) e New order.
- Nessun grafico osservato in People.

### Segments
- Cinque schede, ognuna con: nome, soglia in parole, numero clienti, quota di spesa del gruppo.
  - VIP: "Spent $900 or more", 25 persone, 38% della spesa.
  - Regular: "Ordered in the last 45 days", 59 persone, 37% della spesa.
  - New: "Joined in the last 30 days", 9 persone, 1% della spesa.
  - At risk: "No order for 45 days or more", 27 persone, 7% della spesa.
  - Wholesale: "Café and shop accounts", 4 persone, 16% della spesa.
- I numeri delle schede si animano (contatore che sale): i valori finali sono quelli dei chip di People (25, 59, 9, 27, 4). Le quote di spesa sono stabili.
- Sotto le schede: la lista del segmento selezionato (qui VIP) con "VIP · 25 people", la soglia, il pulsante "Email this group" e righe con ordini, ultimo ordine e spesa.
- Nessun pulsante per creare un segmento personalizzato, né per esportare, osservato nella pagina. "Email this group" è l'unica azione sul gruppo (non provata).

### Criteri del rischio di abbandono (riferimento)
- Definizione: "At risk" = nessun ordine da 45 giorni o più.
- Il "Regular" è chi ha ordinato negli ultimi 45 giorni: il confine tra attivo e a rischio è 45 giorni.
- Il segmento a rischio mostra la quota della spesa persa in gioco (7% in questo esempio), non solo il numero di persone.
- Non ho visto una soglia configurabile, né un punteggio RFM, nella parte visibile della pagina. Non verificato: la scheda Reviews e altri possibili pannelli nascosti.

## Ishtar Lab oggi

### People (/customers/people)
- Intestazione: "Customers", sottotitolo "0 shoppers and 0 stockists." Pulsante Add customer. Le due schede sono People e Segments.
- Chip: Everyone 0, Regulars 0, New 0, Subscribed 0, Stockists 0. Ordinamento: Most spent, Most orders, Latest order, Name. Ricerca per nome, email o città.
- Stato vuoto: "Nobody matches" con "Try another name or group." e pulsante Clear. Con zero clienti il messaggio è fuorviante (vedi punto priorità alta).
- Non verificabili, perché la lista è vuota: colonne, riga cliente, dettaglio cliente e note. Non ho aperto né creato nessun cliente.
- Nella barra in alto compaiono "19/17/21 people on the online shop now": un contatore in tempo reale, separato dai clienti salvati. Va chiarito all'utente, altrimenti sembra un conflitto con "0 shoppers".

### Segments (/customers/segments)
- Il sorgente costruito (`assets/customers-*.js`) definisce sei gruppi, con regole fisse nel codice:
  - Regulars: 4 o più ordini.
  - Big spenders: spesa di €200 o più.
  - First-timers: primo ordine nel mese corrente.
  - Newsletter: iscritti alle email.
  - Locals: città fisse Brighton, Hove e Lewes.
  - Gone quiet: nessun ordine da 30 giorni.
- Nella verifica il riquadro Segments alternava due viste: la lista People vuota con i chip, e in un caso le card dei gruppi con la dicitura "Groups you can send to, counted live from the order book" e "0 shoppers". Da verificare con clienti reali se la vista è stabile.
- I gruppi si sovrappongono (un cliente può stare in più gruppi): non è un segmento esclusivo.
- Nessuna azione sul gruppo (email, esporta) osservata.

### Dati nel codice (`moduli/clienti.mjs`)
- Il caricamento legge `/api/m/clienti?tutte=1&limit=200&ordina=nome`: al massimo 200 clienti. Con più di 200 clienti la lista è tagliata senza avviso.
- Ordini e spesa del pannello sono calcolati dagli ordini reali; i campi `priorOrders` e `priorSpent` restano 0 per scelta del codice.
- Etichette: "Stockist" da campo rivenditore, e i gruppi di Medusa come tag.
- Città e nome: la città viene dall'indirizzo (non modificabile dal pannello, come dice l'avviso di salvataggio).

## Manca o è peggio da noi

Priorità alta
1. Lista vuota con messaggio sbagliato: con zero clienti il testo "Nobody matches / Try another name or group" dice di cambiare ricerca. Serve uno stato "Nessun cliente ancora" con azione Add customer. Verificare anche se il caricamento di 200 clienti è completo.
2. Rischio di abbandono debole: "Gone quiet" usa solo 30 giorni, senza numero di ordini, senza spesa e senza quota di fatturato. Il riferimento usa 45 giorni e mostra la quota di spesa. Proposta: soglia configurabile (es. 30/45/60/90 giorni), con conteggio, spesa e quota.
3. Segmento di spesa fisso: "Big spenders" è sopra €200 in modo fisso. Il riferimento usa una soglia spiegata in cima e una quota della spesa. Proposta: soglia modificabile dal pannello.
4. Città fisse nel codice: "Locals" è legato a Brighton, Hove e Lewes. Non è configurabile e può non corrispondere al negozio. Serve un campo città di riferimento o un segmento costruito dall'utente.
5. Dettaglio cliente non verificabile: con la lista vuota non possiamo confrontare dettaglio, storico ordini e note. Il riferimento mostra nel drawer orders, spesa, valore medio, ultimi ordini e nota libera: da controllare sui dati reali appena ci sono clienti.

Priorità media
6. Segmenti sovrapposti: i nostri gruppi non sono esclusivi, il riferimento invece sì (somma 124). Serve decidere se il segmento è una categoria unica (VIP, abituale, nuovo, a rischio, rivenditore) o un filtro combinabile.
7. Colonna segmento e città nella lista: il riferimento mostra segmento e città per riga. Da noi il segmento non è visibile in tabella (non verificato con dati reali).
8. Indicatori in testa al segmento: il riferimento mostra per ogni gruppo numero, soglia in parole e quota di spesa. Da noi sono solo i conteggi dei chip. Proposta: card con soglia e quota.
9. Azione dal gruppo: il riferimento ha "Email this group". Da noi non c'è azione dal gruppo. Non proporre invio senza conferma: l'azione va al modulo Marketing con anteprima.
10. Contatore "people on the online shop now" accanto a "0 shoppers": ambiguo. Chiarire la dicitura.
11. Limite di 200 clienti senza avviso: aggiungere paginazione o avviso quando la lista è tagliata.

Priorità bassa
12. Ricerca per città nella barra: già presente da noi (utile tenerla).
13. Etichette sulle righe (VIP, Subscriber): da noi solo "Stockist" e nomi di gruppo. Valutare etichette di segmento sulla riga.
14. Ordinamento Most spent / Most orders / Latest order: già presente da noi. Nessun problema.

Non ci sono errori di codice osservati in questa pagina. I punti sopra riguardano contenuto, soglie e stato vuoto.

## Grafici mancanti

Nel riferimento non ho visto grafici nelle pagine People e Segments: solo tabelle, card e barre di quota. Quindi questa sezione è una proposta, non un confronto. Possibili grafici utili per il titolare:
- Andamento del numero di clienti per segmento nel tempo (linea mensile): mostra se i clienti "a rischio" crescono.
- Quota della spesa per segmento (barra orizzontale): ripete la logica del riferimento (VIP 38%, a rischio 7%).
- Distribuzione della spesa dei clienti (istogramma per fasce di spesa): aiuta a scegliere la soglia VIP.
- Recency: quanti clienti per fascia di giorni dall'ultimo ordine (0-30, 31-45, 46-90, oltre 90): aiuta a scegliere la soglia di abbandono.
- Stato vuoto del grafico: con zero clienti mostrare "Nessun dato ancora" e non un grafico vuoto.

## Note di verifica
- Nessun cliente è stato aperto, modificato o inviato. Nessun dato personale è copiato in questo file.
- Dati del riferimento: di esempio; i valori si riferiscono al momento della lettura.
- Non provati: azioni "Email this group", "Add customer" e "Reviews" del riferimento.
- Il sorgente costruito è letto come stato del pannello in questa copia; non è stato eseguito nessun test.
