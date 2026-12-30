// Testi dell'area «moduli-clienti» (lingue, fase 2). Formato in lingua/LEGGIMI.md:
// EN: frase italiana (chiave di t()) → inglese. IT: frase inglese (chiave di tr()) → italiano.
// REGOLE: [espressione ancorata senza flag g, sostituzione] per frasi inglesi con numeri o nomi dentro.
// File: moduli/clienti-valore.js, clienti-valore.mjs (Customers › Segments), recensioni.js, recensioni.mjs
// (Customers › Reviews), clienti.mjs. Segmenti come nel riferimento (fase 4): VIP · Regular · New · At risk · Wholesale,
// con le regole del riferimento («Spent $900 or more», «No order for 45 days or more»).
export const EN = {
  // ── Comuni ──
  'Annulla': 'Cancel',
  'Modifica': 'Edit',
  'Tutte': 'All',
  'Mostra tutte': 'Show all',
  'Cliente': 'Customer',
  '{n} ordine': '{n} order',
  '{n} ordini': '{n} orders',
  'clienti': 'customers',
  'recensioni': 'reviews',
  'Recensioni': 'Reviews',

  // ── Segments: gruppi e regole (clienti-valore.mjs), come nel riferimento ──
  'VIP': 'VIP',
  'Abituali': 'Regular',
  'Nuovi': 'New',
  'A rischio': 'At risk',
  'Abituale': 'Regular',
  'Nuovo': 'New',
  'Ingrosso': 'Wholesale',
  'Tutti': 'Everyone',
  'Spesa da {soglia} in su': 'Spent {soglia} or more',
  'Ordine negli ultimi {giorni} giorni': 'Ordered in the last {giorni} days',
  'Cliente da {giorni} giorni o meno, o senza ordini': 'Joined in the last {giorni} days, or no orders yet',
  'Nessun ordine da {giorni} giorni o più': 'No order for {giorni} days or more',
  'Rivenditori e conti dei negozi': 'Stockists and shop accounts',
  'Fino a 30 g': 'Up to 30 days',
  '31–60 g': '31–60 days',
  '61–90 g': '61–90 days',
  'Oltre 90 g': 'Over 90 days',
  'Data non registrata': 'Date not recorded',
  'Cliente senza nome': 'Unnamed customer',
  'Mostrati {caricati} clienti su {totale}: i gruppi e i conteggi contano solo questi.':
    'Showing {caricati} of {totale} customers: groups and counts include only these.',

  // ── Segments: soglie, schede e gruppo scelto (clienti-valore.js) ──
  'Gruppi di clienti': 'Customer groups',
  'Ogni cliente in un gruppo solo; contano tutti gli ordini registrati, anche non pagati o rimborsati.':
    'Each customer in one group only; every recorded order counts, even unpaid or refunded ones.',
  'VIP da': 'VIP from',
  'A rischio dopo': 'At risk after',
  '{n} g': '{n} d',
  '{percento} della spesa': '{percento} of spend',
  '{n} persona': '{n} person',
  '{n} persone': '{n} people',
  'ultimo {quando}': 'last {quando}',
  'ultimo ordine non registrato': 'last order not recorded',
  'nessun ordine ancora': 'no orders yet',
  '{n} di {totale}': '{n} of {totale}',
  'Mostra altri {n}': 'Show {n} more',
  'Nessun cliente in questo gruppo.': 'No customers in this group.',
  'Nessun cliente ancora: i gruppi si riempiono con i primi clienti e i primi ordini.': 'No customers yet: the groups fill up with your first customers and orders.',
  'Giorni dall’ultimo ordine': 'Days since last order',
  'Clienti per giorni dall’ultimo ordine': 'Customers by days since last order',
  'Clienti che hanno ordinato, senza i rivenditori. A rischio: {n} ({importo}, {percento} della spesa).':
    'Customers who have ordered, stockists excluded. At risk: {n} ({importo}, {percento} of spend).',

  // ── Segments: «Scrivi al gruppo», bozza nel programma di posta, nessun invio (clienti-valore.js) ──
  'Scrivi al gruppo': 'Email this group',
  'Scrivi a {gruppo}': 'Email {gruppo}',
  '{n} con il consenso alle email': '{n} agreed to emails',
  '{n} esclusi (senza consenso o senza email)': '{n} left out (no consent or no email)',
  'Nessuno in questo gruppo ha dato il consenso alle email.': 'Nobody in this group has agreed to emails.',
  'Ishtar Lab non invia email: la bozza si apre nel tuo programma di posta, con gli indirizzi in copia nascosta.':
    'Ishtar Lab doesn’t send email: the draft opens in your mail app, with the addresses in Bcc.',
  'Oggetto': 'Subject',
  'Messaggio': 'Message',
  'Copia indirizzi': 'Copy addresses',
  'Apri la bozza': 'Open the draft',
  'Troppi indirizzi per una sola bozza: copiali e incollali in copia nascosta.':
    'Too many addresses for one draft: copy them and paste them into Bcc.',
  '{n} indirizzi copiati.': '{n} addresses copied.',
  'Non riesco a copiare: il browser non lo permette.': 'Can’t copy: the browser doesn’t allow it.',

  // ── Reviews: stati, filtri e indicatori ──
  'In attesa': 'Pending',
  'Pubblicata': 'Published',
  'Nascosta': 'Hidden',
  'Pubblicate': 'Published',
  'Nascoste': 'Hidden',
  '{n} stella su 5': '{n} star out of 5',
  '{n} stelle su 5': '{n} stars out of 5',
  'Voto medio': 'Average rating',
  'nessuna recensione pubblicata': 'no published reviews',
  '{n} pubblicata': '{n} published',
  '{n} pubblicate': '{n} published',
  'Da approvare': 'To approve',
  'in attesa di pubblicazione': 'awaiting publication',
  'nessuna in attesa': 'none pending',
  '{n} con risposta': '{n} with a reply',
  'Voti delle pubblicate': 'Ratings of published reviews',
  'Filtra per stelle': 'Filter by stars',
  '{voto} stella: {n} pubblicate. Mostra solo le recensioni da {voto} stella': '{voto} star: {n} published. Show only {voto}-star reviews',
  '{voto} stelle: {n} pubblicate. Mostra solo le recensioni da {voto} stelle': '{voto} stars: {n} published. Show only {voto}-star reviews',
  'Stato delle recensioni': 'Review status',
  'Togli il filtro delle {n} stelle': 'Remove the {n}-star filter',

  // ── Reviews: elenco, risposta e azioni ──
  'Risposta del negozio': 'Reply from the shop',
  'Ringrazia, rispondi a una domanda, proponi una soluzione': 'Say thanks, answer a question, offer a fix',
  '{negozio} ha risposto': '{negozio} replied',
  'Il negozio ha risposto': 'The shop replied',
  'Oggi, {ora}': 'Today, {ora}',
  'Ieri, {ora}': 'Yesterday, {ora}',
  'Salva risposta': 'Save reply',
  'Togli': 'Remove',
  'Pubblica': 'Publish',
  'Nascondi': 'Hide',
  'Rispondi': 'Reply',
  'Recensione di {nome}, {n} stella': 'Review by {nome}, {n} star',
  'Recensione di {nome}, {n} stelle': 'Review by {nome}, {n} stars',
  'Acquisto verificato': 'Verified purchase',
  'Prodotto non più nel catalogo': 'Product no longer in the catalogue',
  'Nessuna recensione ancora': 'No reviews yet',
  'Arriveranno dal negozio online quando sarà attivo, oppure da un’importazione. Qui le pubblichi, le nascondi e rispondi.':
    'They’ll come from the online shop once it’s live, or from an import. Here you publish them, hide them and reply.',
  'Nessuna recensione con questo filtro': 'No reviews match this filter',
  'Prova un altro stato o togli il filtro delle stelle.': 'Try another status or remove the star filter.',
  'Le recensioni non sono ancora state lette dal database: nulla è stato salvato. Riprova fra poco.':
    'Reviews haven’t been read from the database yet: nothing was saved. Try again shortly.',
  'Recensione pubblicata.': 'Review published.',
  'Recensione nascosta.': 'Review hidden.',
  'Risposta tolta.': 'Reply removed.',
  'Risposta salvata.': 'Reply saved.',
  'Elimina per sempre': 'Delete for good',
  'Eliminare la recensione di {nome}?': 'Delete {nome}’s review?',
  'Spariscono per sempre il voto e il testo del cliente.': 'The customer’s rating and text are gone for good.',
  'Spariscono per sempre il voto, il testo del cliente e la risposta del negozio.': 'The customer’s rating and text and the shop’s reply are gone for good.',
  'Non si può annullare. Nel registro attività resta chi l’ha eliminata e quando, senza il testo. Se vuoi solo toglierla dal negozio, basta nasconderla.':
    'This can’t be undone. The activity log keeps who deleted it and when, not the text. If you only want it out of the shop, hide it.',
  'Non si può annullare. Se vuoi solo toglierla dal negozio, basta nasconderla.': 'This can’t be undone. If you only want it out of the shop, hide it.',
  'Recensione eliminata.': 'Review deleted.',
  'Recensioni dei clienti': 'Customer reviews',
  'Quello che i clienti scrivono dei prodotti: pubblica, nascondi e rispondi.': 'What customers write about your products: publish, hide and reply.',

  // ── Reviews e clienti: messaggi dell'adattatore ──
  'Le recensioni arrivano dai clienti: dal pannello si pubblicano, si nascondono e si risponde.':
    'Reviews come from customers: in the panel you publish them, hide them and reply.',
  'Il testo e il voto di una recensione restano quelli del cliente.': 'A review’s text and rating stay as the customer wrote them.',
  'Una recensione si pubblica o si nasconde: non torna in attesa.': 'A review is published or hidden: it can’t go back to pending.',
  'Una recensione si elimina solo dal suo pulsante, dopo la conferma.': 'A review can only be deleted from its own button, after you confirm.',
  'La città si salva aggiungendo un indirizzo al cliente: non è stata modificata.': 'The town is saved by adding an address to the customer: it wasn’t changed.',
  'Cliente aggiunto senza la città: nel database si salva con un indirizzo completo.': 'Customer added without the town: the database saves it with a full address.',
  'Le etichette non si cambiano da qui: il database tiene quella dei rivenditori e i gruppi del cliente.': 'Tags can’t be changed from here: the database keeps the stockist tag and the customer’s groups.',
  'Questa modifica del cliente non si può salvare nei dati reali.': 'This change to the customer can’t be saved in live data.',
};

export const IT = {
};

export const REGOLE = [
];
