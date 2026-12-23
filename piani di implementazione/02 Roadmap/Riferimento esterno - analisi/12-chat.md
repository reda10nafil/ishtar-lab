# Chat: confronto con il riferimento (CHATS)

Stato: riferimento letto il 22 dicembre 2026 a 1440 px, in sola lettura (scheda «Closed» aperta, nessun messaggio inviato, nessuna chat chiusa). Il nostro pannello letto in «Dati demo» e codice di `frontend/ishtar-lab/chat/`. Catture: `outputs/riferimento-elenco/riferimento/chats*`; `outputs/riferimento-elenco/nostro/chats*`.

## Riferimento

Percorso: menu, voce Chats con il contatore dei non letti; `#/chats/<id>` apre una conversazione.

- Testata con sottotitolo (chat del sito, Instagram e SMS in un solo posto).
- Tre colonne: elenco, conversazione, cliente.
- **Elenco:** schede Open / Closed con contatori; ricerca; per chat iniziali, nome, ultimo messaggio (o «You: …» se l'ultima è nostra), ora relativa, numero dei non letti.
- **Conversazione:** nome e canale in testa («Site chat · usually replies in minutes»), pulsante Close; messaggi con orario; risposte rapide come pulsanti sopra il campo; campo messaggio e Send.
- **Cliente:** iniziali, nome, città, segmento (VIP), tre numeri (ordini, speso, ultimo ordine), ultimi tre ordini con numero, stato e importo (ognuno apre l'ordine), «Open profile» che apre la scheda in Customers.

## Ishtar Lab oggi

Percorso: `#/chats` (gruppo Store), `#/chats/open`, `#/chats/closed`. Collegata alle API CRM dal 21/11; nessun canale collegato e nessuna chat né nel database né nella demo, quindi a schermo si vedono solo gli stati vuoti.

- A schermo: testata con sottotitolo, «Risposte rapide», schede In corso / Concluse, ricerca, filtro per canale (Telegram, Email, Chat del sito, WhatsApp, Instagram, Messenger: in più), stati vuoti delle tre colonne («Nessuna chat in corso», «Scegli una chat», «Cliente»).
- Nel codice (`chat/chat.js`), non visto con dati: non letti, conversazione con «Rispondi a…» e invio (Ctrl+Invio), chiudi e riapri la chat con conferma, risposte rapide da gestire (aggiungi, modifica, elimina), collegamento della chat a un cliente del negozio, scheda del cliente con ultimo ordine e ultimi ordini, nota, newsletter, contatore sul menu (`ishtar:chat-badge`).

## Differenze da portare

1. Provare a schermo con chat finte (come `prova-recensioni-reali.js` per le recensioni) tutte le voci che oggi stanno solo nel codice, e confrontarle con il riferimento.
2. Contatori sulle schede In corso / Concluse.
3. Risposte rapide come pulsanti sopra il campo, non solo dietro un pulsante.
4. Barra in basso del telefono: Chats al posto di Analytics (riga della sezione 0).
5. Canali veri: bloccati dagli account (Telegram, Meta, email) del titolare.

## Aggiornamento del 23 dicembre 2026 (ticket 20)

Punti 1-4 chiusi: voci provate a schermo con chat finte, contatori e risposte rapide già presenti, Chat nella barra del telefono dal ticket 18. In più la scheda del cliente usa il segmento di Clienti e lo stato di preparazione di Ordini, con i collegamenti. Resta il punto 5: i canali veri aspettano gli account del titolare. Dettagli nel ticket 20.
