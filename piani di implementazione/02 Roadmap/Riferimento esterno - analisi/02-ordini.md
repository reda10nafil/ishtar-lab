# Confronto ordini: riferimento Cirrel vs Ishtar Lab

Data verifica: 21 dicembre 2026 (dati del riferimento: 1 novembre 2026, demo).
Fonti: riferimento https://demo.codeandchill.store/cirrel/#/orders/all e scheda ordine KL-49957 (e KL-49961 in stato "Awaiting payment"); nostro pannello http://127.0.0.1:4273/ishtar-lab/#/orders/all (sola lettura, 0 ordini).
Nessun modulo inviato, nessun pulsante di azione premuto. Selezioni e filtri di prova sono stati annullati.

## Riferimento

### Struttura della pagina Orders > All orders
- Intestazione: titolo "Orders" con sottotitolo; pulsanti Export e New order.
- Tre schede in alto: All orders, Packing board (con contatore, 1), Returns (con contatore, 6).
- Nessun riquadro di riepilogo sopra l'elenco. Sopra la tabella c'è solo una riga di conteggio: "437 orders · $23,514 kept" (il totale tiene conto di rimborsi e annulli, come da nota a piè di pagina della dashboard).
- Ricerca: "Search order, customer or product" (cerca per numero, cliente o prodotto).
- Filtri a tendina: canale (All channels, Web store, Instagram, Market stall, Wholesale) e periodo (Last 7 days, Last 30 days, Last 90 days, All time). Il periodo predefinito è 30 giorni.
- Chip di stato con contatore: All 437, Open 16, Awaiting payment 2, To pack 1, Shipped 53, Delivered 354, Returned 6. Il chip attivo è evidenziato in blu pieno. Il filtro si applica al clic e la riga di conteggio si aggiorna (es. "2 orders · $49 kept").

### Colonne della tabella
- Casella di selezione (anche "Select page" nell'intestazione).
- Order: numero (es. KL-49961) con età dell'ordine nell'attributo accessibile.
- Customer: iniziali in un cerchietto, nome e città.
- Items: piccole icone-miniatura dei prodotti sovrapposte, più il conteggio ("1 item", "2 items").
- Placed: ordinabile (freccia), con età relativa ("36 min ago", "Yesterday, 9:51 PM").
- Channel: testo semplice.
- Total: ordinabile.
- Status: pillola colorata (Awaiting payment in arancio, Packed e To pack in blu o altri colori, Shipped, Delivered).
- Paginazione in fondo: "Show 10 / 25 / 50", "1–10 of 437", pagine con numeri e frecce avanti/indietro.

### Selezione multipla
- Selezionando una riga compare una barra sopra la tabella: "1 selected", pulsante di azione di gruppo ("Mark packed" per gli ordini da preparare) e "Clear" per annullare. Non ho eseguito l'azione.

### Scheda ordine (apertura)
- Si apre cliccando una riga. Compare un pannello laterale a destra che sovrappone la pagina (l'URL cambia in #/orders/all/<numero>). Chiusura con X, con Escape o con il pulsante Close in basso.
- Intestazione: numero ordine, data e ora, canale. A destra importo totale e pillola di stato.
- Stepper orizzontale a 5 passi: Placed, Paid, Packed, Shipped, Delivered. Lo stato attuale è evidenziato con un cerchio pieno e i passi già fatti con una spunta.
- Items: elenco con miniatura, nome prodotto (link alla scheda prodotto), quantità x prezzo e totale riga. Titolo "Items · 2 items".
- Riepilogo: Subtotal, Shipping, Total.
- Customer: scheda cliente cliccabile (link alla scheda cliente), con nome, email e città.
- Payment: metodo (es. Card), canale e ora del pagamento/ordine.
- Azioni in fondo, diverse per stato:
  - To pack: Refund (rosso, a sinistra), Close, Mark packed.
  - Awaiting payment: Close, Mark as paid. Nessun rimborso, nessun "Mark packed".
- Non ho visto nel pannello sezioni per indirizzi di spedizione, note interne o cronologia degli eventi (l'albero di accessibilità non le riporta; potrebbero comparire più in basso o in altri stati, non verificato).

### Stati vuoti e animazioni
- Non ho visto uno stato vuoto sul riferimento. Con una ricerca senza risultati compare un'icona lente, il testo "No orders match", un suggerimento ("Try another status, a wider date range, or clear the search") e il pulsante "Clear filters". Il riquadro di conteggio mostra "0 orders · $0 kept".
- Lo sfondo è animato (sfere sfocate). La tabella ha un breve ritardo di comparsa al caricamento.
- Dark mode: interruttore in fondo alla barra laterale.

### Osservazioni
- Nella prima lettura della pagina Orders il testo catturato era quello della dashboard (incassi, visitatori, scorte). Dopo il caricamento completo sulla pagina Orders non c'è più: non lo considero una funzione della pagina ordini.
- Il pulsante "Export" non è stato premuto (potrebbe scaricare un file).

## Ishtar Lab oggi

Pagina http://127.0.0.1:4273/ishtar-lab/#/orders/all, con 0 ordini nel database (dati reali).
- Intestazione: breadcrumb "Ishtar Lab > Orders > All orders", titolo "Orders", riga "0 orders in the last 30 days across the online shop, the till and wholesale." Pulsanti Export e New order.
- Schede: All orders, Drafts, Returns.
- Quattro riquadri di riepilogo sopra la lista: To pack, Ready to ship, Unpaid, Returns open (con icona e contatore). È già una dashboard degli ordini, in forma diversa dal riferimento.
- Chip di stato: All, To pack, Packed, Shipped, Delivered, Unpaid, Refunded (con contatori).
- Canale: gruppo a pulsanti (All, Online, Shop, Wholesale), non tendina.
- Ricerca: "Order number, customer or scent" (cerca per numero, cliente o profumo: termine di dominio diverso).
- Stato vuoto: icona lente, "No orders here", "Try another status or channel, or clear the search.", pulsante "Clear filters". Funziona.
- Badge "Dati reali" in basso a destra.
- Non verificato: colonne della tabella, scheda ordine e azioni di gruppo, perché non ci sono ordini da aprire.

## Manca o è peggio da noi

| Priorità | Funzione | Riferimento | Ishtar Lab | Nota |
|---|---|---|---|---|
| alta | Scheda ordine a pannello laterale con cronologia di stato | Stepper a 5 passi, pannello che si apre sulla lista, URL dedicato | Non verificabile a 0 ordini | Verificare con un ordine di prova sul database (nel rispetto del backup) prima di ricostruire. |
| alta | Azioni dipendenti dallo stato | Refund/Close/Mark packed su "To pack", Close/Mark as paid su "Awaiting payment" | Non verificabile a 0 ordini | Il riferimento mostra solo le azioni valide per lo stato; da confermare sul nostro pannello. |
| alta | Selezione multipla con barra d'azione | "N selected", azione di gruppo, Clear | Non verificabile a 0 ordini | Serve per "Mark packed" in blocco. |
| media | Filtro periodo | Last 7 / 30 / 90 days / All time, predefinito 30 | Assente nella barra (presente solo il conteggio "last 30 days" nel sottotitolo) | Da aggiungere. |
| media | Riepilogo sotto la ricerca che cambia con il filtro | "437 orders · $23,514 kept" aggiornato a ogni filtro | Assente (solo i riquadri in alto) | Il totale per filtro è utile per il titolare. |
| media | Ordinamento per data e per totale | Frecce su Placed e Total | Non verificato | Da confrontare con la tabella reale. |
| media | Colonna Items con miniature | Miniature prodotto sovrapposte + conteggio | Non verificato | Migliora la lettura rapida. |
| media | Stato vuoto con suggerimento | Presente con "Clear filters" | Presente, con testo diverso | Già allineato. Nessun intervento necessario. |
| bassa | Canale come tendina con quattro voci | All channels / Web store / Instagram / Market stall / Wholesale | Gruppo a pulsanti (All, Online, Shop, Wholesale) | Il nostro gruppo è più chiaro con pochi canali. Tenerlo. |
| bassa | Sezione Items con link alla scheda prodotto | Link cliccabili su ogni riga | Non verificato | Verificare nella scheda ordine. |
| bassa | Pulsante Export | Presente | Presente | Pari. Verificare il formato. |
| bassa | Dark mode dalla barra laterale | Interruttore | Non verificato su questa pagina | Non prioritario per questo gruppo. |

Punti dove siamo già a pari o avanti: schede Drafts e Returns, riquadri di riepilogo con stato "Unpaid" e "Returns open", stato vuoto con azione di ripristino.

## Grafici mancanti

Nella pagina Orders del riferimento non ci sono grafici. Il riepilogo è una riga di testo con il conteggio e il totale. La dashboard del riferimento ha grafici di vendita e fonti di traffico, ma sono fuori da questo gruppo.
