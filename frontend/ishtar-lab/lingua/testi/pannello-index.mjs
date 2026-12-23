// Testi dell'area «pannello-index» (lingue, fase 2). Formato in lingua/LEGGIMI.md:
// EN: frase italiana (chiave di t()) → inglese. IT: frase inglese (chiave di tr()) → italiano.
// REGOLE: [espressione ancorata senza flag g, sostituzione] per frasi inglesi con numeri o nomi dentro.
//
// Bundle: assets/index-Bjs79DLG.js (guscio del pannello: menu, testata, briciole, ricerca rapida ⌘K, finestre di nuovo
// ordine/prodotto/cliente/codice/campagna, scheda dell'ordine, resi, notifiche, scorciatoie, accesso, grafici).
// Non si traducono i dati che il bundle scrive nello stato (tipi di prodotto, «Brighton», «Created just now»,
// «Notes to come», etichetta «New»): sono campi protetti dalla guardia di strato.js.
export const EN = {
};

export const IT = {
  // Menu laterale: gruppi e pagine (Dt, IshtarFondo, kt, gt)
  'Store': 'Negozio',
  'Money': 'Conti',
  'Sell on': 'Vendi su',
  'Conversations': 'Conversazioni',
  'Overview': 'Panoramica',
  'Orders': 'Ordini',
  'Products': 'Prodotti',
  'Customers': 'Clienti',
  'Chats': 'Chat',
  'Analytics': 'Analisi',
  'Marketing': 'Marketing',
  'Finances': 'Finanze',
  'Invoices': 'Fatture',
  'Discounts': 'Sconti',
  'Online shop': 'Negozio online',
  'Shop till': 'Cassa',
  'Wholesale': 'Ingrosso',
  'Apps': 'App',
  'Sales channels': 'Canali di vendita',
  'Settings': 'Impostazioni',
  'Help': 'Aiuto',
  'Sidebar': 'Barra laterale',
  'Main': 'Principale',
  'Settings and help': 'Impostazioni e aiuto',
  'Expand sidebar': 'Espandi la barra laterale',
  'Collapse sidebar': 'Riduci la barra laterale',
  'Expand  [': 'Espandi  [',
  'Collapse  [': 'Riduci  [',
  // Obiettivo del giorno nel piede del menu: «320 € oggi / su 500 € di obiettivo»
  ' today': ' oggi',
  'of a ': 'su ',
  ' goal': ' di obiettivo',
  'No daily goal set': 'Nessun obiettivo del giorno',

  // Testata
  'Open menu': 'Apri il menu',
  'Breadcrumb': 'Percorso',
  'Search': 'Cerca',
  'Search orders, products…': 'Cerca ordini, prodotti…',
  ' on the shop': ' online',
  'Switch to light': 'Passa al tema chiaro',
  'Switch to dark': 'Passa al tema scuro',
  'Light': 'Chiaro',
  'Dark': 'Scuro',
  'Notifications': 'Notifiche',
  'New ': 'Nuovo ',

  // Menu dell'account
  'Light  ✓': 'Chiaro  ✓',
  'Dark  ✓': 'Scuro  ✓',
  'Match system': 'Come il sistema',
  'Match system  ✓': 'Come il sistema  ✓',
  'Store settings': 'Impostazioni del negozio',
  'Team': 'Team',
  'Help & support': 'Aiuto e assistenza',
  'Keyboard shortcuts': 'Scorciatoie da tastiera',
  'Sign out': 'Esci',
  'Account': 'Account',

  // Scorciatoie da tastiera
  'Search everything': 'Cerca ovunque',
  'New…': 'Nuovo…',
  'G then O': 'G poi O',
  'G then R': 'G poi R',
  'G then P': 'G poi P',
  'G then C': 'G poi C',
  'G then A': 'G poi A',
  'G then M': 'G poi M',
  'G then T': 'G poi T',
  'Collapse the sidebar': 'Riduci la barra laterale',
  'Close': 'Chiudi',
  'This list': 'Questo elenco',

  // Notifiche
  'Mark all read': 'Segna tutte come lette',
  'All quiet': 'Tutto tranquillo',
  'New orders, returns and stock alerts land here.': 'Qui arrivano nuovi ordini, resi e avvisi sulle scorte.',

  // Menu «Nuovo» e pagina «Altro» (mobile)
  'Create': 'Crea',
  'Order': 'Ordine',
  'Product': 'Prodotto',
  'Customer': 'Cliente',
  'Discount code': 'Codice sconto',
  'Invoice': 'Fattura',
  'Campaign': 'Campagna',
  'Open the shop till': 'Apri la cassa',
  'order': 'ordine',
  'product': 'prodotto',
  'customer': 'cliente',
  'Home': 'Home',
  'More': 'Altro',
  'Quick': 'Accesso rapido',

  // Ricerca rapida ⌘K
  'Search orders, products, customers, codes…': 'Cerca ordini, prodotti, clienti, codici…',
  'Nothing for “': 'Nessun risultato per “',
  'Try an order number like 4790, a scent like Fig, or a code like AUTUMN15.': 'Prova un numero d’ordine come 4790, una fragranza come Fig o un codice come AUTUMN15.',
  ' move': ' sposta',
  ' open': ' apri',
  ' pack or ship an order': ' prepara o spedisci un ordine',
  'Go to': 'Vai a',
  'Page': 'Pagina',
  'Actions': 'Azioni',
  'Action': 'Azione',
  'Walk-in': 'Cliente al banco',
  'New order': 'Nuovo ordine',
  'New product': 'Nuovo prodotto',
  'New customer': 'Nuovo cliente',
  'New discount code': 'Nuovo codice sconto',

  // Scheda dell'ordine
  'Items': 'Articoli',
  ' each': ' cad.',
  'Subtotal': 'Subtotale',
  'Discount · ': 'Sconto · ',
  'Postage': 'Spedizione',
  'Free': 'Gratis',
  'Refunded (': 'Rimborsato (',
  'Total': 'Totale',
  'Walk-in at the shop': 'Cliente al banco',
  'No customer given': 'Cliente non indicato',
  'This order is no longer in the list.': 'Questo ordine non è più nell’elenco.',
  'Refunded': 'Rimborsato',
  'Left after refunds': 'Resta dopo i rimborsi',
  'Paid by': 'Pagato con',
  'Delivery': 'Consegna',
  'Timeline': 'Cronologia',
  'Packing slip': 'Distinta',
  'Mark paid': 'Segna pagato',
  'Mark packed': 'Segna preparato',
  'Mark shipped': 'Segna spedito',
  'Done': 'Fatto',
  // Eventi della cronologia scritti dal bundle
  'Packed by Reda': 'Preparato da Reda',
  'Created by Reda in Ishtar Lab': 'Creato da Reda in Ishtar Lab',
  // Metodi di consegna (scritti anche nell'ordine)
  'Collect from the shop': 'Ritiro in negozio',
  'Standard delivery': 'Consegna standard',
  'Standard delivery · ': 'Consegna standard · ',
  'Express delivery': 'Consegna rapida',
  'Express delivery · ': 'Consegna rapida · ',
  'Pallet delivery': 'Consegna su bancale',
  'Collect from the shop · free': 'Ritiro in negozio · gratis',
  'free': 'gratis',

  // Nuovo ordine
  'Phone, email or market orders — it joins the packing queue.': 'Ordini per telefono, email o al mercato — entrano nella coda di preparazione.',
  'Check the items and the customer: creating the order removes the draft.': 'Controlla articoli e cliente: creando l’ordine la bozza sparisce.',
  'Choose a customer…': 'Scegli un cliente…',
  'Product to add': 'Prodotto da aggiungere',
  'Add a product…': 'Aggiungi un prodotto…',
  ' · sold out': ' · esaurito',
  'Add': 'Aggiungi',
  'item': 'articolo',
  'Add at least one product.': 'Aggiungi almeno un prodotto.',
  'Cancel': 'Annulla',
  'Create order': 'Crea ordine',

  // Nuovo prodotto
  'Name': 'Nome',
  'e.g. Pear & Smoked Tea': 'es. Pear & Smoked Tea',
  'Give it a name.': 'Dagli un nome.',
  'Type': 'Tipo',
  'Price (€)': 'Prezzo (€)',
  'Opening stock': 'Scorta iniziale',
  'Tile colour': 'Colore del riquadro',
  'Scent notes': 'Note olfattive',
  'Top, heart and base': 'Testa, cuore e fondo',
  'Save draft': 'Salva bozza',

  // Nuovo cliente
  'Full name': 'Nome e cognome',
  'Email': 'Email',
  'That email doesn’t look right.': 'Questa email non sembra corretta.',
  'Town': 'Città',
  'Newsletter': 'Newsletter',
  'Subscribed': 'Iscritto',
  'Not subscribed': 'Non iscritto',
  'Add customer': 'Aggiungi cliente',

  // Nuovo codice sconto
  'Code': 'Codice',
  'Generate': 'Genera',
  'At least four letters or numbers.': 'Almeno quattro lettere o cifre.',
  ' already exists.': ' esiste già.',
  'Percentage off': 'Sconto percentuale',
  'Amount off': 'Sconto fisso',
  'Free postage': 'Spedizione gratuita',
  'Amount (€)': 'Importo (€)',
  'Percent': 'Percentuale',
  'Value': 'Valore',
  'Use limit (optional)': 'Limite di utilizzi (facoltativo)',
  'No limit': 'Nessun limite',
  'Create code': 'Crea codice',

  // Nuova campagna
  'New campaign': 'Nuova campagna',
  'Winter Spice launch': 'Lancio Winter Spice',
  'Channel': 'Canale',
  'Send': 'Invia',
  'Tomorrow, 8am': 'Domani alle 8',
  'In 3 days': 'Tra 3 giorni',
  'Next week': 'Settimana prossima',
  'Subject line': 'Oggetto',
  'Something warm is here': 'È arrivato qualcosa di caldo',
  'Schedule': 'Programma',

  // Accesso
  'Sign in to Ishtar Lab': 'Accedi a Ishtar Lab',
  ' · In this demo the password is ': ' · In questa demo la password è ',
  'Work email': 'Email di lavoro',
  'Password': 'Password',
  'That password isn’t right.': 'Password errata.',
  'Sign in': 'Accedi',

  // Registro delle attività (in home dopo il nome: «Reda ha …»)
  'signed in': 'ha effettuato l’accesso',
  'signed out': 'ha chiuso la sessione',

  // Grafici (aria-label senza valueLabel)
  'Values': 'Valori',
};

// Importi: «€1,234.50» in inglese, «1234,50 €» in italiano (spazio non separabile prima di €), anche compatti.
const N = String.raw`[\d.,]+(?:\s?(?:k|K|M|Mln|mln|Mrd))?`;
const SOLDI = String.raw`[−-]?(?:€\s?${N}|${N}\s?€)`;
const re = s => new RegExp(`^${s}$`);

const STATO_ORDINE = { packed: 'preparato', shipped: 'spedito', delivered: 'consegnato', paid: 'pagato' };
const STATO_RESO = { Requested: 'richiesto', Approved: 'approvato', Received: 'ricevuto', Refunded: 'rimborsato' };

export const REGOLE = [
  // Titolo della scheda e avvisi sugli ordini
  [/^Order #(\S+)$/, 'Ordine #$1'],
  [/^Order #(\S+) for (.+)$/, 'Ordine #$1 per $2'],
  [/^Convert (\S+) to an order$/, 'Converti $1 in ordine'],
  [/^#(\S+) packed$/, '#$1 preparato'],
  [/^#(\S+) shipped$/, '#$1 spedito'],
  [/^#(\S+) delivered$/, '#$1 consegnato'],
  [/^#(\S+) marked paid$/, '#$1 segnato come pagato'],
  [/^ · served by (.+)$/, ' · servito da $1'],
  // Eventi della cronologia dell'ordine
  [re(`Payment of (${SOLDI}) received`), 'Pagamento di $1 ricevuto'],
  [/^Converted from draft (\S+)$/, 'Convertito dalla bozza $1'],
  [re(`Refunded (${SOLDI}) for (\\S+)`), 'Rimborsati $1 per $2'],
  [/^Shipped · (.+)$/, (m, tr) => `Spedito · ${tr(m[1])}`],
  // Singolare per l'evento della cronologia: vale solo se nessun'area ha la voce esatta «Delivered»
  [/^Delivered$/, 'Consegnato'],
  // Bottone «New» della testata: vale solo se nessun'area ha la voce esatta «New» (il glossario dà «Nuovi»)
  [/^New$/, 'Nuovo'],
  // Resi: conferma del rimborso e avvisi
  [re(`Refund (${SOLDI})\\?`), 'Rimborsare $1?'],
  [re(`Refund (${SOLDI})`), 'Rimborsa $1'],
  [/^The money goes back to the payment used on #(\S+)\. This can’t be undone\.$/, 'I soldi tornano sul pagamento usato per #$1. Non si può annullare.'],
  [/^Hand the cash back from the till for sale #(\S+)\. This can’t be undone\.$/, 'Ridai i contanti dalla cassa per la vendita #$1. Non si può annullare.'],
  [/^Give the money back from the till for sale #(\S+), the way the customer paid\. This can’t be undone\.$/, 'Ridai i soldi dalla cassa per la vendita #$1, nel modo in cui ha pagato il cliente. Non si può annullare.'],
  [/^Refund the card on the till card reader for sale #(\S+), then confirm here\. This can’t be undone\.$/, 'Rimborsa la carta dal lettore della cassa per la vendita #$1, poi conferma qui. Non si può annullare.'],
  [re(`(${SOLDI}) refunded`), '$1 rimborsati'],
  [/^(\S+) approved — waiting for the parcel$/, '$1 approvato — in attesa del pacco'],
  [/^(\S+) received — back on sale$/, '$1 ricevuto — di nuovo in vendita'],
  [/^(\S+) received — discarded$/, '$1 ricevuto — scartato'],
  // Ricerca rapida
  [/^1 in stock$/, '1 disponibile'],
  [/^([\d.,]+) in stock$/, '$1 disponibili'],
  [/^used ([\d.,]+)×$/, 'usato $1×'],
  // Nuovo prodotto
  [/^Colour (\d+)$/, 'Colore $1'],
  // Testata e menu
  [/^Today (.+?) of (.+)$/, 'Oggi $1 su $2'],
  [/^Today's sales (.+?) of a (.+) goal$/, 'Vendite di oggi: $1 su un obiettivo di $2'],
  [/^([\d.,]+) people on the online shop now$/, '$1 persone ora sul negozio online'],
  [/^Notifications, ([\d.,]+) unread$/, 'Notifiche, $1 da leggere'],
  // Grafici (aria-label): le etichette arrivano già tradotte quando passano dalle proprietà
  [/^Values: (.*)$/, 'Valori: $1'],
  [/^(.+?) from (.+?) to (.+?), peaking at (.+)$/, (m, tr) => `${tr(m[1])} da ${tr(m[2])} a ${tr(m[3])}, picco di ${m[4]}`],
  [/^Sales by channel from (.+?) to (.+?): (.+) in all$/, (m, tr) => `Vendite per canale da ${tr(m[1])} a ${tr(m[2])}: ${m[3]} in tutto`],
  // Registro delle attività (in home dopo il nome della persona)
  [/^marked #(\S+) (packed|shipped|delivered|paid)$/, (m) => `ha segnato #${m[1]} come ${STATO_ORDINE[m[2]]}`],
  [/^created order #(\S+) for (.+)$/, 'ha creato l’ordine #$1 per $2'],
  [/^added the product (.+)$/, 'ha aggiunto il prodotto $1'],
  [/^added (.+) as a customer$/, 'ha aggiunto $1 ai clienti'],
  [/^created the code (.+)$/, 'ha creato il codice $1'],
  [/^scheduled the campaign (.+)$/, 'ha programmato la campagna $1'],
  [/^ended (.+) early$/, 'ha terminato in anticipo $1'],
  [/^moved return (\S+) to (Requested|Approved|Received|Refunded)$/, (m) => `ha segnato il reso ${m[1]} come ${STATO_RESO[m[2]]}`],
  // Avvisi che cominciano con un nome scritto dall'utente: tenute in fondo perché più larghe; il nome passa così com'è
  // (forme neutre, perché la stessa frase può arrivare da altre aree con un soggetto diverso)
  [/^Welcome back, (.+)$/, 'Bentornato, $1'],
  [/^(.+) saved as a draft$/, 'Bozza salvata: $1'],
  [/^(.+) is live at checkout$/, '$1 è attivo al checkout'],
  [/^(.+) scheduled for (.+)$/, '$1 in programma per $2'],
  [/^(.+) added$/, 'Hai aggiunto $1'],
];
