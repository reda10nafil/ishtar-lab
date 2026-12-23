# Gruppo 8 - Customers › Reviews (riferimento Cirrel) e confronto con Ishtar Lab

Data di osservazione: 21 dicembre 2026. Solo lettura: nessuna risposta inviata, nessuna azione di moderazione eseguita. Il pannello di riferimento è un dimostrativo di terzi con dati fittizi; le cifre degli indicatori cambiavano tra un caricamento e l'altro, quindi vanno prese come forma e non come dato.

## Riferimento

Percorso: menu a sinistra › Customers › Reviews (terza voce dopo People e Segments). La sezione Reviews è nella stessa pagina Customers, con sotto-schede People / Segments / Reviews; il contatore accanto a Reviews indica le recensioni in attesa.

### Indicatori in testa (tre schede)
- Average rating: media delle stelle con cinque stelle grafiche sotto il numero.
- Waiting for you: numero di recensioni in attesa, con la dicitura «to approve».
- Spread: istogramma orizzontale 5★ → 1★, con barra e conteggio per ogni livello.

### Filtri e stati
- Chip di stato con conteggio: All, Pending, Published, Hidden.
- Stati osservati: in attesa (Pending), pubblicata (Published), nascosta (Hidden). Non osservato uno stato «segnalata».
- Non verificati: ricerca, ordinamento, filtro per stelle o per prodotto nella sezione Reviews.

### Elenco recensioni (righe)
Ogni riga contiene: iniziali in un cerchio, nome del cliente, data relativa (ad es. «Yesterday, 9:00 PM»), badge di stato, testo della recensione, nome e prezzo del prodotto, azioni.
- Azioni sulla riga: Publish, Hide, Reply.
- Su una recensione pubblicata con risposta compare il testo «Kiln & Leaf replied» (il negozio) sotto la recensione, con la sola azione Hide.
- Azione Reply: si apre un riquadro inline sotto la recensione con due pulsanti, Cancel e Post reply. Non è stata inviata alcuna risposta.

### Legami
- Dalla scheda cliente nella lista People non si è riusciti a verificare un collegamento alle recensioni (la prova è inconcludente: la pagina ha mostrato ancora l'elenco recensioni).
- Non verificato: richiesta di recensione dopo l'acquisto, legame con la scheda prodotto.

## Ishtar Lab oggi

Verificato nel pannello locale (http://127.0.0.1:4273/ishtar-lab/#/home):
- Menu principale: Overview, Orders, Products, Customers, Chats, Analytics, Marketing, Discounts, poi i canali (Online shop, Shop till, Wholesale), Apps, Settings, Help.
- Sezione «More» (apre le app): Esplora, Social, Messaggi, Spedizioni, Pagamenti, Contabilità, Email, Negozi online, IA, Analisi. Nessuna voce su recensioni o valutazioni.
- Customers: sotto-schede People e Segments. Nessuna voce recensioni.
- Overview: nessun indicatore o riquadro su recensioni o valutazioni.
- Ricerca testuale nella pagina Overview e nella pagina Customers: nessuna occorrenza di «recensione», «review», «valutazione», «stelle», «rating».

Conclusione: oggi non esiste nulla di simile alle recensioni. L'unico punto di contatto è la chat clienti (Chats), che non gestisce valutazioni.

Nota tecnica: nella prova la pagina Customers del pannello non è stata letta per intero (la schermata era sovrapposta alla Overview durante il test); la conclusione si basa su menu, sotto-schede e ricerca testuale nel DOM.

## Da costruire

### Modello dati proposto
Entità Review:
- id, product_id (obbligatorio), customer_id (facoltativo, per ospiti), order_id (facoltativo, collega all'acquisto)
- rating: intero 1-5, obbligatorio
- title (facoltativo), body (testo, con limite di lunghezza), locale/lingua
- photos: lista di riferimenti a immagini (facoltativo, max N)
- verified_purchase: booleano, calcolato dal legame con un ordine pagato o consegnato
- status: pending | published | hidden | flagged (segnalata)
- source: sito | richiesta email | import
- created_at, published_at, moderated_by, moderated_at
- reply: { body, author, created_at, updated_at } (facoltativo, una sola risposta per recensione)
- internal_note (facoltativo, solo staff)

Entità ReviewRequest (fase 2):
- order_id, channel (email), sent_at, status (inviata | aperta | recensione lasciata | annullata), reminder_count

Regole:
- Una recensione per cliente e prodotto (o per ordine e prodotto).
- Solo le recensioni pubblicate compaiono in vetrina; la risposta del negozio compare solo se la recensione è pubblicata.
- Cambio stato registrato nel registro (Settings › Registro esistente) con autore e data.
- Dati personali: il nome visibile è configurabile (nome e iniziale), l'email non viene mai mostrata.

### Stati e transizioni
- pending → published (approva), pending → hidden (rifiuta), published → hidden, hidden → published, qualsiasi stato → flagged (segnalazione), flagged → published o hidden.
- Riga con risposta: si può modificare o cancellare la risposta, mai la recensione del cliente.

### Azioni
Priorità alta:
1. Pubblica (singola e in blocco su selezione).
2. Nascondi (singola e in blocco), con motivo facoltativo nel registro.
3. Rispondi / modifica risposta (salvataggio e annullamento, come nel riferimento: il riquadro si apre senza inviare subito).
4. Filtri per stato, per stelle, per prodotto, con risposta / senza risposta.
5. Apri il prodotto e il cliente da ogni riga.

Priorità media:
6. Ricerca su testo, nome prodotto, cliente.
7. Ordinamento: più recenti, meno stelle prima (per trovare i problemi), prodotto.
8. Segnala (flag) con motivo.
9. Cancella recensione: solo con conferma e registro; è azione definitiva e richiede il consenso esplicito del titolare.

Priorità bassa:
10. Richiesta di recensione dopo la consegna (email automatica, con promemoria dopo N giorni), da collegare al modulo Email e Marketing.
11. Esportazione CSV (con anteprima e senza dati personali).

### Schermata proposta (dentro Customers, senza pagine nuove)
Seguire lo schema già usato da Clienti: scheda Reviews accanto a People e Segments; in testa tre indicatori (media stelle, da approvare, distribuzione) con lo stile vetro del pannello; sotto i chip di stato; elenco a righe; dialog di moderazione con lo stile già in uso.

## Grafici mancanti

1. Distribuzione stelle 5-1 (istogramma orizzontale, con conteggio e percentuale): priorità alta. Fonte: Review.rating, solo recensioni pubblicate, con una riga per stato sul totale.
2. Media stelle nel tempo (linea mensile, con numero di recensioni sovrapposto): priorità media.
3. Recensioni per giorno (barre, ultimi 30 giorni, separate per stato): priorità media.
4. Tasso di risposta del negozio (percentuale di recensioni con risposta): priorità bassa.
5. Coda di moderazione (quante in attesa più vecchie di 48 ore): priorità alta, come badge nella scheda.
6. Per prodotto: media e numero di recensioni (tabella ordinabile, con barra media): priorità media.

Vincoli: nessun testo, codice, CSS o immagine copiati dal sito di riferimento. Le forme descritte sono quelle osservate a parole; la grafica va disegnata con i token originali di Ishtar Lab.

## Limiti della verifica
- Non verificato: ricerca, ordinamento e filtri per stelle o prodotto nella sezione Reviews del riferimento; scheda prodotto del riferimento; richieste di recensione.
- Non verificato nel pannello locale: nulla da verificare oltre alla assenza di moduli (ricerca nel DOM e menu).
- Gli indicatori del riferimento cambiavano tra caricamenti (media da 0,57 a 2,85): non usare le cifre come riferimento numerico.

## Aggiornamento del 23/12/2026 (ticket 23): avviso ed eliminazione

- **Avviso.** Una recensione da approvare compare nella campanella («Nuova recensione da 4 stelle di …») e porta a Clienti › Recensioni. Resta finché non si pubblica o si nasconde. Si spegne in Impostazioni › Avvisi. Solo dentro il pannello: nessuna email.
- **Eliminazione definitiva.** Cestino sulla scheda; la conferma parte da «Torna indietro», Esc non elimina. Rotta `DELETE /admin/recensioni/:id`; nel registro restano chi, quando e l'identificativo, mai il testo né il nome del cliente.
- **Al titolare resta la parte legale:** quando una richiesta di un cliente obbliga a eliminare.
- **Prove:** `backend/infra/prova-recensioni-ricevute.mjs` dal vivo su record creati ed eliminati dalla prova; `tools/prove-schermo/prova-recensioni-ricevute.js` in demo e «Dati reali».
