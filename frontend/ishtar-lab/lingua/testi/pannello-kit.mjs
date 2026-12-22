// Testi dell'area «pannello-kit» (lingue, fase 2). Formato in lingua/LEGGIMI.md:
// EN: frase italiana (chiave di t()) → inglese. IT: frase inglese (chiave di tr()) → italiano.
// REGOLE: [espressione ancorata senza flag g, sostituzione] per frasi inglesi con numeri o nomi dentro.
//
// Kit assets/kit-BLRx7j0_.js: componenti condivisi (testate, schede delle pagine, finestre, avvisi, pillole di stato,
// date relative) e testi di sistema dello stato dimostrativo. I dati dello stato (nomi di prodotti, clienti,
// collezioni, rivenditori, campagne, note, motivi dei resi, titoli delle trattative) non sono qui: non si traducono.
// Stati di ordini e resi al singolare: nel kit sono pillole e passaggi di un solo ordine o reso.
export const EN = {
};

export const IT = {
  // Schede delle pagine (var wo)
  'All orders': 'Tutti gli ordini',
  'Packing board': 'Preparazione',
  'Drafts': 'Bozze',
  'Returns': 'Resi',
  'Catalogue': 'Catalogo',
  'Inventory': 'Inventario',
  'Collections': 'Collezioni',
  'People': 'Persone',
  'Segments': 'Segmenti',
  'Open': 'In corso',
  'Closed': 'Concluse',
  'Profit & loss': 'Conto economico',
  'Payouts': 'Accrediti',
  'Expenses': 'Spese',
  'Sales': 'Vendite',
  'Traffic': 'Visite',
  'Report builder': 'Crea report',
  'Campaigns': 'Campagne',
  'Automations': 'Automazioni',
  'Codes': 'Codici',
  'Gift cards': 'Carte regalo',
  // Unica voce anche per il distintivo «✓ Installed» sulle schede delle app (pagina App).
  'Installed': 'Installate',
  'Browse': 'Esplora',
  'Online shop': 'Negozio online',
  'Shop till': 'Cassa',
  'Wholesale': 'Ingrosso',
  'Store': 'Negozio',
  'Team': 'Team',
  'Shipping': 'Spedizioni',
  'Alerts': 'Avvisi',
  'Appearance': 'Aspetto',
  'Data': 'Dati',

  // Canali (nome breve nelle etichette)
  'Online': 'Online',
  'Shop': 'Negozio',

  // Pillole di pagamento e di preparazione
  'Paid': 'Pagato',
  'Awaiting payment': 'In attesa di pagamento',
  'Refunded': 'Rimborsato',
  'To pack': 'Da preparare',
  'Packed': 'Preparato',
  'Shipped': 'Spedito',
  'Delivered': 'Consegnato',
  'Collected': 'Ritirato',

  // Passaggi di un reso
  'Requested': 'Richiesto',
  'Approved': 'Approvato',
  'Received': 'Ricevuto',

  // Fasi delle trattative con i rivenditori
  'Enquiry': 'Richiesta',
  'Samples sent': 'Campioni inviati',
  'Ordered': 'Ordinato',

  // Mesi scritti a mano nel kit (grafico dei 12 mesi), come li scrive toLocaleDateString
  'Jan': 'gen',
  'Feb': 'feb',
  'Mar': 'mar',
  'Apr': 'apr',
  'May': 'mag',
  'Jun': 'giu',
  'Jul': 'lug',
  'Aug': 'ago',
  'Sep': 'set',
  'Oct': 'ott',
  'Nov': 'nov',
  'Dec': 'dic',

  // Componenti: finestre, menu, avvisi, schede
  'Menu': 'Menu',
  'Cancel': 'Annulla',
  'Undo': 'Annulla',
  'Details': 'Dettagli',
  'Close': 'Chiudi',
  'Dialog': 'Finestra',
  'Sections': 'Sezioni',
  'just now': 'adesso',

  // Ruoli del team dimostrativo
  'Founder & owner': 'Fondatore e titolare',
  'Workshop & fulfilment': 'Laboratorio e spedizioni',
  'Marketing & social': 'Marketing e social',
  'Shop floor lead': 'Responsabile del negozio',
  'Wholesale accounts': 'Clienti all’ingrosso',
  'Customer care (Sat)': 'Assistenza clienti (sab)',

  // Condizioni di pagamento dei rivenditori (Net 30 e Net 14 nelle REGOLE)
  'Prepaid': 'Anticipato',

  // Metodi di pagamento e di spedizione degli ordini (i pezzi dopo « · » si traducono da soli)
  'Card on the till': 'Carta alla cassa',
  'Cash': 'Contanti',
  'free': 'gratis',
  'awaiting bank transfer': 'in attesa di bonifico',
  'pallet': 'bancale',

  // Cronologia degli ordini
  'Sold on the shop till': 'Venduto alla cassa',
  'Order placed on the online shop': 'Ordine ricevuto dal negozio online',
  'Packed on two pallets': 'Preparato su due bancali',

  // Tipi di campagna
  'Email': 'Email',
  'SMS': 'SMS',
  'Instagram': 'Instagram',

  // Automazioni: nome e innesco
  'Abandoned basket': 'Carrello abbandonato',
  'Basket left for 2 hours': 'Carrello lasciato da 2 ore',
  'Welcome series': 'Serie di benvenuto',
  'Joins the newsletter': 'Si iscrive alla newsletter',
  'Time for a refill': 'È ora di rifornirsi',
  '40 days after a 220g candle': '40 giorni dopo una candela da 220g',
  'Review request': 'Richiesta di recensione',
  '7 days after delivery': '7 giorni dopo la consegna',
  'Win-back': 'Riconquista',
  'No order in 120 days': 'Nessun ordine da 120 giorni',

  // App: descrizione, categoria, prezzo (nomi e produttori restano)
  'Buy tracked labels and print them straight from an order': 'Compra etichette tracciate e stampale direttamente dall’ordine',
  'Photo reviews after delivery, stars on every product page': 'Recensioni con foto dopo la consegna, stelle su ogni pagina prodotto',
  'Sends every sale, refund and fee to your accounts': 'Manda ogni vendita, rimborso e commissione alla tua contabilità',
  'Paid gift wrap and handwritten notes at checkout': 'Confezione regalo a pagamento e biglietti scritti a mano all’acquisto',
  'Subscriptions: a candle every month or every season': 'Abbonamenti: una candela ogni mese o ogni stagione',
  'Tag products in Instagram posts and sell from the grid': 'Tagga i prodotti nei post di Instagram e vendi dalla griglia',
  'Plan pours from your wax, wick and fragrance stock': 'Pianifica le colate in base alle scorte di cera, stoppini e fragranze',
  'Charges VAT and duty up front for EU orders': 'Addebita subito IVA e dazi sugli ordini UE',
  'Marketing': 'Marketing',
  'Finance': 'Finanza',
  'Checkout': 'Pagamento',
  'Free': 'Gratis',

  // Notifiche dimostrative
  'Sea Fennel travel tins are almost gone': 'Le latte da viaggio Sea Fennel stanno finendo',
  '7 left — they sell about 4 a day.': 'Ne restano 7: se ne vendono circa 4 al giorno.',
  'Return requested on a recent order': 'Reso richiesto per un ordine recente',
  '84 units on two pallets, collection at 2pm.': '84 pezzi su due bancali, ritiro alle 14.',
  '62% opened the teaser. Launch is set for 9 Nov.': 'Il 62% ha aperto l’anteprima. Il lancio è fissato al 9 nov.',

  // Registro attività dimostrativo (a schermo dopo il nome di chi l'ha fatto)
  'opened the shop till for the day': 'ha aperto la cassa per la giornata',
  'scheduled the Hearth Box gift guide': 'ha programmato la campagna Hearth Box gift guide',
  'saved a draft order for 3 Hearth Boxes': 'ha salvato una bozza d’ordine per 3 Hearth Boxes',
};

export const REGOLE = [
  // Date relative (Js e Ys del kit); l'ora arriva già nella lingua scelta
  [/^in (\d+) days$/, m => (m[1] === '1' ? 'tra 1 giorno' : `tra ${m[1]} giorni`)],
  [/^(\d+) min ago$/, '$1 min fa'],
  [/^(\d+) h ago$/, '$1 h fa'],
  // Solo l'ora: «Today, 9:15 · Online shop» si divide ai separatori e il canale si traduce a parte.
  [/^Yesterday, ([^·›—–]+)$/, 'Ieri, $1'],
  [/^Today, ([^·›—–]+)$/, 'Oggi, $1'],
  // Ore del grafico di oggi («7am», «1pm») → 24 ore
  [/^(\d{1,2})(am|pm)$/, m => { const h = Number(m[1]); return `${m[2] === 'pm' && h < 12 ? h + 12 : m[2] === 'am' && h === 12 ? 0 : h}:00`; }],
  // Contatore +/− (Hc): l'etichetta può essere una parola dell'interfaccia o un nome di prodotto (protetto)
  [/^One fewer (.+)$/, (m, tr) => `Uno in meno: ${tr(m[1])}`],
  [/^One more (.+)$/, (m, tr) => `Uno in più: ${tr(m[1])}`],
  // Cronologia degli ordini
  [/^Packed by (.+)$/, 'Preparato da $1'],
  [/^Wholesale order confirmed by (.+)$/, 'Ordine all’ingrosso confermato da $1'],
  [/^Collected by (.+)$/, 'Ritirato da $1'],
  [/^Refunded ([\d.,]+) for a return$/, 'Rimborsati $1 per un reso'],
  // Condizioni di pagamento dei rivenditori
  [/^Net (\d+)$/, '$1 giorni'],
  // Prezzo mensile delle app
  [/^€([\d.,]+)\/mo$/, '€$1/mese'],
  // Notifiche dimostrative con nomi dentro
  [/^(.+)\. Approve or reply\.$/, '$1. Approva o rispondi.'],
  [/^(.+) order is packed$/, 'Ordine di $1 preparato'],
  [/^(.+) waitlist passed (\S+)$/, 'La lista d’attesa di $1 ha superato $2'],
  [/^New (\d)-star review$/, m => (m[1] === '1' ? 'Nuova recensione a 1 stella' : `Nuova recensione a ${m[1]} stelle`)],
  // Registro attività (dopo il nome di chi l'ha fatto)
  // («started a pour of N …» è in pannello-pagine-a, che rende «pour» come riordino)
  [/^packed (\d+) online orders$/, 'ha preparato $1 ordini online'],
  [/^moved (?!return )(.+) to (Enquiry|Samples sent|Ordered|Shipped)$/, (m, tr) => `ha spostato ${m[1]} in ${tr(m[2])}`],
];
