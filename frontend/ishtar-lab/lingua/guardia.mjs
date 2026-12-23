// Guardia dei dati (lingue, fase 2): l'insieme dei testi scritti da persone nello stato del pannello, che lo strato
// (strato.js) non traduce mai, anche se coincidono con una voce del dizionario (un cliente «All», una città «Store»).
// Modulo puro, provato in verifiche/lingua.test.mjs.

// Campi dello stato del pannello scritti da persone: mai tradotti.
export const CAMPI_DATI = {
  products: ['name', 'sku', 'size', 'notes', 'family', 'kind', 'color'],
  collections: ['name', 'desc'],
  customers: ['name', 'email', 'phone', 'city', 'tags', 'note', 'notes'],
  orders: ['note', 'code'],
  drafts: ['note'],
  returns: ['reason'],
  discounts: ['code', 'note'],
  giftcards: ['last4', 'note'],
  campaigns: ['name', 'subject'],
  stockists: ['name', 'town', 'contact'],
  deals: ['title'],
  pages: ['title', 'path'],
  tickets: ['subject', 'body'],
  reviews: ['name', 'title', 'body', 'reply'],
  staff: ['name'],
  expenses: ['supplier', 'note'],
  invoices: ['number', 'note', 'notes'],
};
export const IMPOSTAZIONI_DATI = ['store', 'legalName', 'address', 'announcement', 'vatNo'];
// Valori che il pannello scrive da solo in alcuni campi (prodotto nuovo → famiglia «New» e nota «Notes to come»,
// cliente nuovo → tag «New», clienti all'ingrosso → tag «Wholesale», codice nuovo → nota «Created just now»,
// collezione nuova → nome e descrizione predefiniti): sono testi dell'interfaccia, quindi si traducono. L'eccezione vale
// solo per quel campo: un cliente, un prodotto o una collezione che una persona chiama «New» resta protetto.
export const VALORI_DI_SISTEMA = {
  'products.family': ['New'], 'products.notes': ['Notes to come'],
  'customers.tags': ['New', 'Wholesale'],
  'discounts.note': ['Created just now'],
  'collections.name': ['New collection'], 'collections.desc': ['Describe what ties these together'],
};

/** Testi da non tradurre presi dallo stato (prodotti, clienti, ordini, impostazioni…). */
export function costruisciGuardia(stato) {
  const g = new Set();
  const aggiungi = (v, sistema = []) => {
    if (typeof v === 'string') { if (v.trim() && !sistema.includes(v.trim())) g.add(v); }
    else if (Array.isArray(v)) v.forEach(x => aggiungi(x, sistema));
  };
  for (const [chiave, campi] of Object.entries(CAMPI_DATI)) {
    for (const r of stato?.[chiave] || []) for (const c of campi) aggiungi(r?.[c], VALORI_DI_SISTEMA[`${chiave}.${c}`]);
  }
  // Avviso di un messaggio da leggere: sotto il titolo c'è quello che ha scritto il cliente.
  for (const n of stato?.notices || []) if (String(n?.id).startsWith('chat:')) aggiungi(n.body);
  for (const c of IMPOSTAZIONI_DATI) aggiungi(stato?.settings?.[c]);
  return g;
}
