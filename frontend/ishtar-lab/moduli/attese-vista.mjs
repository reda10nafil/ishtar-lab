// Che cosa si legge di una modifica in attesa in «Origine dei dati» (S02 dei salvataggi, UX-10, 27/12/2026): titolo, campi,
// valori, stato e comandi di ogni riga, con le parole delle pagine. Il titolare decide da qui se inviarla o scartarla, quindi
// la riga deve bastare: niente id né numeri provvisori (il numero di un ordine non salvato può essere già di un altro), i
// campi principali di ciò che nasce o si elimina, importi in euro, nomi al posto dei codici. Regole in attese.mjs, finestra in
// attese-elenco.js. Senza DOM (verifiche/moduli-attese-vista.test.mjs).
import { famiglia, nomeRiga, campiDi, cambiatiAltrove, volutoSu } from './attese.mjs';
import { uguali } from './motore.mjs';
import { t, tr, data, ora, giorno, numero, soldi } from '../lingua/lingua.mjs';
import { nomeStato } from '../catalogo/blocco.mjs';
import { nomeCategoria } from './spese.mjs';
import { FONTI, FINALITA, REVOCHE } from './consensi.mjs';

/* ───────────── Nomi dei campi e parole ───────────── */

// Le pagine del pannello tengono campi e stati con parole interne in inglese: qui si leggono come nel resto del pannello. Un
// campo o una parola che manca si mostra com'è.
export const CAMPI = {
  name: 'nome', title: 'titolo', email: 'email', phone: 'telefono', city: 'città', town: 'città', address: 'indirizzo', contact: 'contatto',
  note: 'nota', tags: 'etichette', consent: 'newsletter', consentFrom: 'dove ha detto sì', consentFor: 'che cosa vuole ricevere',
  consentOver: 'riacceso dopo la disiscrizione del', customer: 'cliente', lines: 'articoli', discount: 'sconto', shipping: 'spedizione',
  pay: 'pagamento', fulfil: 'evasione', method: 'modalità', channel: 'canale', step: 'fase', stage: 'fase', reason: 'motivo', refund: 'rimborso',
  qty: 'quantità', units: 'pezzi', value: 'valore', code: 'codice', kind: 'tipo', uses: 'utilizzi', starts: 'inizio', ends: 'scadenza',
  limit: 'limite', min: 'minimo', active: 'attivo', on: 'attiva', status: 'stato', balance: 'saldo', initial: 'importo', terms: 'condizioni', date: 'data',
  audience: 'pubblico', subject: 'oggetto', body: 'testo', topic: 'argomento', read: 'letto', role: 'ruolo', access: 'accesso', budget: 'budget',
  installed: 'installata', desc: 'descrizione', products: 'prodotti', live: 'visibile', path: 'indirizzo della pagina', store: 'nome del negozio',
  currency: 'valuta', vat: 'IVA', vatNo: 'partita IVA', legalName: 'ragione sociale', timeZone: 'fuso orario', goal: 'obiettivo', goalMonth: 'obiettivo del mese',
  alerts: 'avvisi', amount: 'importo', vendor: 'fornitore', category: 'categoria', due: 'scadenza del pagamento', issued: 'emessa', paidOn: 'pagata il',
  cancelledOn: 'annullata il', termsDays: 'giorni per pagare', to: 'destinatario', total: 'totale', totale: 'totale', supplier: 'fornitore', receipt: 'ricevuta',
  stockist: 'rivenditore', events: 'cronologia', announcement: 'annuncio', order: 'ordine', pid: 'articolo', dest: 'destinazione', rating: 'voto', reply: 'risposta',
  orders: 'ordini', stock: 'scorte', chats: 'conversazioni', returns: 'resi', reviews: 'recensioni', health: 'stato del server', digest: 'riepilogo',
  freeShip: 'spedizione gratuita oltre', flat: 'consegna standard', express: 'consegna rapida',
};
export const PAROLE = {
  paid: 'pagato', pending: 'in sospeso', refunded: 'rimborsato', unfulfilled: 'da preparare', packed: 'preparato', shipped: 'spedito',
  delivered: 'consegnato', collected: 'ritirato', draft: 'bozza', scheduled: 'in programma', sent: 'inviata', live: 'pubblicata', hidden: 'nascosta',
  published: 'pubblicata', open: 'aperta', answered: 'con risposta', closed: 'chiusa', percent: 'percentuale', amount: 'importo fisso',
  shipping: 'spedizione gratuita', online: 'online', shop: 'cassa', wholesale: 'ingrosso', Wholesale: 'ingrosso', rimetti: 'di nuovo in vendita', scarta: 'da scartare',
  ...FONTI, ...FINALITA, ...REVOCHE, non_indicata: 'fonte non registrata',
};
// La stessa parola vuol dire altro in un altro elenco: una campagna «live» si sta inviando, una recensione «pending» aspetta un sì.
export const PAROLE_DI = { campaigns: { live: 'in invio' }, reviews: { pending: 'da approvare' } };
const CON_PAROLE = new Set(['pay', 'fulfil', 'status', 'kind', 'tags', 'channel', 'dest', 'consentFrom', 'consentFor']);
// Parole che le pagine mostrano già tradotte (lingua/testi/pannello-*.mjs): modalità, ruoli, argomenti.
const DEL_KIT = new Set(['method', 'access', 'role', 'topic']);
const FASI = { returns: ['richiesto', 'in viaggio', 'ricevuto', 'rimborsato'], deals: ['richiesta', 'campioni inviati', 'ordinato', 'spedito'] };
export const TUTTE_LE_PAROLE = [...Object.values(CAMPI), ...Object.values(PAROLE), ...Object.values(PAROLE_DI).flatMap(Object.values), ...Object.values(FASI).flat()];
const EURO = new Set(['amount', 'refund', 'balance', 'initial', 'total', 'totale', 'shipping', 'discount', 'budget', 'min', 'goal', 'goalMonth', 'freeShip', 'flat', 'express']);
// Campi che citano un altro record: si legge il suo nome.
const CITANO = { customer: 'customers', order: 'orders', stockist: 'stockists', product: 'products', pid: 'products' };

const nomeCampo = k => (Object.hasOwn(CAMPI, k) ? t(CAMPI[k]) : k);
const vuoto = v => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);
const oggetto = v => !!v && typeof v === 'object' && !Array.isArray(v);
const quante = v => (v.length === 1 ? t('1 voce') : t('{n} voci', { n: v.length }));

/* ───────────── Valori ───────────── */

// `elenco` e `riga`: di che record è il campo; `nomi(elenco, id)`: nome di un record citato (null se non si trova).
export function mostraValore(v, campo = '', { elenco = '', riga = null, nomi = () => null, max = 80 } = {}) {
  if (vuoto(v)) return t('(vuoto)');
  if (typeof v === 'boolean') return v ? t('sì') : t('no');
  const taglia = s => (s.length > max ? `${s.slice(0, max - 1)}…` : s);
  if (FASI[elenco] && (campo === 'step' || campo === 'stage')) return FASI[elenco][v] ? t(FASI[elenco][v]) : String(v);
  if (CITANO[campo]) return taglia(nomi(CITANO[campo], v) ?? String(v));
  if (elenco === 'expenses' && campo === 'category') return nomeCategoria(v);
  if (campo === 'to' && oggetto(v)) return taglia(v.nome || t('(vuoto)'));
  if (typeof v === 'number') {
    // Un numero così grande non è una quantità né un importo: è un momento in millisecondi, come le pagine tengono le date.
    if (v > 1e11) return `${data(v)}, ${ora(v)}`;
    if (campo === 'value' && elenco === 'discounts') return riga?.kind === 'percent' ? `${numero(v)}%` : riga?.kind === 'amount' ? soldi(v) : numero(v);
    return EURO.has(campo) || (campo === 'value' && elenco === 'deals') ? soldi(v) : numero(v);
  }
  if (typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v)) return giorno(v);
  const parola = x => {
    if (typeof x !== 'string') return String(x);
    if (DEL_KIT.has(campo)) return tr(x);
    const p = CON_PAROLE.has(campo) && (PAROLE_DI[elenco]?.[x] ?? (Object.hasOwn(PAROLE, x) ? PAROLE[x] : null));
    return p ? t(p) : x;
  };
  if (Array.isArray(v)) {
    // Righe di un ordine o di una fattura, prodotti di una collezione: coi nomi se si trovano tutti, altrimenti basta dire quante.
    const voci = campo === 'lines' ? v.map(l => { const n = l?.desc || nomi('products', l?.pid); return n && `${numero(l.qty)} × ${n}`; })
      : campo === 'products' ? v.map(id => nomi('products', id)) : v.some(oggetto) ? [null] : v.map(parola);
    return voci.every(Boolean) ? taglia(voci.join(', ')) : quante(v);
  }
  if (oggetto(v)) return taglia(Object.entries(v).map(([k, x]) => `${nomeCampo(k)}: ${mostraValore(x)}`).join(', '));
  return taglia(parola(String(v)));
}

export const CAMPI_CATALOGO = { price: 'prezzo', cost: 'costo', status: 'stato', reorder: 'punto di riordino', stock: 'scorte', incoming: 'in arrivo' };
// Stato e importi come nelle modifiche in blocco del catalogo.
const valoreCatalogo = (k, v) => (vuoto(v) ? t('(vuoto)') : k === 'status' ? nomeStato(v) : k === 'price' || k === 'cost' ? soldi(v) : mostraValore(v));
const conSegno = n => (n > 0 ? `+${numero(n)}` : numero(n));

// Due valori diversi che si leggono uguali: di un testo lungo si mostra il punto in cui cambia, degli articoli anche il prezzo, di un
// elenco lungo (i prodotti di una collezione) quante voci e quali ci sono da una parte sola. Senza, la riga chiedeva di confrontare due
// colonne identiche (riverifica del 30/12/2026).
function distingui(a, b, campo, mostra) {
  if (typeof a === 'string' && typeof b === 'string') {
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    const da = Math.max(0, i - 24), pezzo = s => `${da ? '…' : ''}${s.slice(da, da + 78)}${s.length > da + 78 ? '…' : ''}`;
    return { tuo: pezzo(a), database: pezzo(b) };
  }
  if (!Array.isArray(a) || !Array.isArray(b)) return {};
  if (campo !== 'lines') {
    const dice = (x, y) => { const sole = x.filter(v => !y.some(w => uguali(v, w))); return sole.length ? t('{voci}; solo qui: {nomi}', { voci: quante(x), nomi: mostra(sole) }) : quante(x); };
    const tuo = dice(a, b), database = dice(b, a);
    return { tuo: a.length === b.length && a.every(v => b.some(w => uguali(v, w))) ? t('{voci}, in un altro ordine', { voci: tuo }) : tuo, database };
  }
  const conPrezzo = v => v.map(l => `${mostra([l])} (${soldi(l?.price)})`).join(', ');
  return { tuo: conPrezzo(a), database: conPrezzo(b) };
}

/* ───────────── Che record è ───────────── */

// Totale di un ordine come nel pannello: righe − sconto + spedizione.
const totaleDi = o => (o.lines || []).reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.price) || 0), 0) - (Number(o.discount) || 0) + (Number(o.shipping) || 0);

// I campi che bastano a riconoscere ciò che nasce o si elimina, nell'ordine in cui si leggono. Un campo vuoto si salta.
const PRINCIPALI = {
  customers: ['name', 'email', 'phone', 'city', 'consentFrom', 'note'],
  orders: ['channel', 'customer', 'lines', 'totale', 'pay', 'method'],
  drafts: ['customer', 'lines', 'totale'],
  returns: ['order', 'pid', 'qty', 'reason', 'refund'],
  giftcards: ['initial', 'customer', 'balance'],
  discounts: ['code', 'kind', 'value', 'min', 'limit', 'ends'],
  stockists: ['name', 'town', 'contact', 'terms'],
  deals: ['title', 'stockist', 'value', 'stage'],
  campaigns: ['name', 'subject', 'status', 'code', 'ends'],
  pages: ['title', 'path', 'status'],
  staff: ['email', 'access'],
  tickets: ['subject', 'topic', 'body'],
  collections: ['name', 'desc', 'products', 'live'],
  reviews: ['name', 'rating', 'title', 'body'],
  expenses: ['supplier', 'amount', 'category', 'date', 'note'],
  invoices: ['to', 'stockist', 'lines', 'total', 'due'],
};
const principali = (elenco, riga) => (PRINCIPALI[elenco] ?? Object.keys(riga || {}).filter(k => Object.hasOwn(CAMPI, k)).slice(0, 6))
  .map(k => [k, k === 'totale' ? totaleDi(riga) : k === 'to' && !riga?.to?.nome ? null : riga?.[k]])
  // Il rivenditore di una fattura è già il destinatario.
  .filter(([k, v]) => !vuoto(v) && !(k === 'stockist' && elenco === 'invoices' && riga?.to?.nome));

// Nome del record per il titolo. `nuovo`: ancora da salvare, quindi senza id né numeri inventati dalla pagina.
function nomeDi(elenco, riga, nuovo, nomi) {
  if (!riga) return '';
  const citato = (k, id) => (id == null || id === '' ? '' : nomi(k, id) ?? '');
  if (elenco === 'returns') { const o = citato('orders', riga.order); return o ? t('ordine {numero}', { numero: o }) : ''; }
  if (elenco === 'invoices') return [nuovo ? '' : riga.number, riga.to?.nome || citato('stockists', riga.stockist)].filter(Boolean).join(' · ');
  if (elenco === 'expenses') return riga.supplier || '';
  if (nuovo && ['orders', 'drafts', 'giftcards'].includes(elenco)) return citato('customers', riga.customer) || (riga.channel === 'shop' ? t('Cliente al banco') : '');
  const nome = nomeRiga(riga);
  return nuovo && nome === String(riga.id ?? '') ? '' : nome;
}

/* ───────────── La riga ───────────── */

// Elenchi col denaro: una modifica partita senza risposta può essere già arrivata, e ripeterla vuol dire incassare, rimborsare
// o registrare due volte.
const DENARO = new Set(['orders', 'returns', 'giftcards', 'expenses', 'invoices']);
// Ordini e resi non si cancellano mai: toglierli dalla pagina li annulla nel database.
const ANNULLO = new Set(['orders', 'returns']);
const invioCampagna = r => r.elenco === 'campaigns' && r.operazione === 'aggiorna' && r.dopo?.status === 'live' && r.prima?.status !== 'live';

// Il motivo del server chiude con un punto: dopo può venire un'altra frase.
const conPunto = s => (/[.!?…]\s*$/.test(s) ? s.trim() : `${s.trim()}.`);

// Modello di una riga dell'elenco. `riga`: il record nel database (ultima lettura); `letto`: l'elenco è stato letto; `esito`:
// confronta() se già fatto; `derivati` e `aVoci`: vedi confronta(); `nomi`: vedi mostraValore; `altrove`: la riga è di
// un'altra finestra aperta, qui si legge e basta. Azioni: «invia» e «scarta»; «forza» («Invia lo stesso») dopo un conflitto;
// solo «scarta» per una modifica sparita e per le parti rifiutate del catalogo; nessuna per ciò che parte da solo (coda del
// catalogo) o che la pagina ha ancora in mano (elenco mai letto). `conferma`: «Invia» chiede un secondo clic.
export function vistaAttesa(r, { riga, letto = false, esito = null, derivati = [], aVoci = [], nomi = () => null, altrove = false } = {}) {
  const momento = r.quando ?? r.creata, fatta = momento > 1e11 ? `${data(momento)}, ${ora(momento)}` : '';
  const vista = v => ({ chiave: r.chiave, stato: r.stato, quando: fatta, conflitto: false, sparita: false, conferma: false, ...v, ...(altrove ? { azioni: [], conferma: false } : {}) });
  const nelDatabase = (k, f) => (!letto ? null : riga == null ? t('(non c’è più)') : f(riga[k], k));
  const voluto = [t('Campo'), t('Valore voluto'), t('Nel database')];

  if (r.tipo === 'catalogo') {
    const v = r.voce || { campi: {}, movimenti: [] }, inCoda = famiglia(r) === 'coda', sparita = r.errore?.tipo === 'sparita';
    const motivo = r.errore?.messaggio || '';
    return vista({
      titolo: `${r.etichetta} · ${r.nome}`, cosa: t('Modifica rapida del catalogo'), intestazioni: voluto,
      righe: [
        ...Object.entries(v.campi || {}).map(([k, c]) => ({ campo: t(CAMPI_CATALOGO[k] ?? k), tuo: valoreCatalogo(k, c?.dopo), database: nelDatabase(k, x => valoreCatalogo(k, x)) })),
        ...(v.movimenti || []).flatMap(m => [
          ...(m.differenza ? [{ campo: t('scorte'), tuo: conSegno(m.differenza), database: null }] : []),
          ...(m.in_arrivo ? [{ campo: t('in arrivo'), tuo: conSegno(m.in_arrivo), database: null }] : []),
        ]),
      ],
      testo: inCoda ? [t('Il catalogo la invia da solo appena il server risponde.'), motivo].filter(Boolean).join(' ')
        : sparita ? t('Il prodotto non c’è più nel catalogo: la modifica si può solo scartare.')
          : r.stato === 'in-conflitto' ? t('Non salvata: nel frattempo il valore è cambiato altrove.')
            : t('Rifiutata dal server: {motivo}', { motivo: conPunto(motivo || t('errore sconosciuto')) }),
      azioni: inCoda ? [] : ['scarta'], conflitto: r.stato === 'in-conflitto', sparita,
    });
  }

  const sparita = esito === 'sparita' || (esito === null && r.errore?.tipo === 'sparita');
  const conflitto = !sparita && (esito === 'conflitto' || (esito === null && r.stato === 'in-conflitto'));
  const mostra = (v, k, x = riga) => mostraValore(v, k, { elenco: r.elenco, riga: x, nomi });
  let righe, intestazioni = voluto, cosa;
  if (r.operazione === 'aggiorna') {
    // Prima i campi cambiati altrove: sono quelli da confrontare, e se ne leggono sei.
    const altrui = k => letto && riga != null && !uguali(riga[k] ?? null, r.prima?.[k] ?? null) && !uguali(riga[k] ?? null, r.dopo?.[k] ?? null);
    const campi = campiDi(r).filter(k => !derivati.includes(k)).sort((a, b) => altrui(b) - altrui(a));
    // Ciò che il database avrebbe dopo «Invia»: di un campo a voci cambiano solo quelle della modifica.
    const tuo = k => volutoSu(r, k, letto && riga != null ? riga[k] : r.prima?.[k], aVoci);
    // Di un campo a voci (gli avvisi del negozio) si leggono solo quelle cambiate: il resto le nasconderebbe.
    const voci = (k, v) => {
      if (!oggetto(r.dopo?.[k]) || !oggetto(r.prima?.[k]) || !oggetto(v)) return v;
      const diverse = Object.keys({ ...r.prima[k], ...r.dopo[k] }).filter(c => !uguali(r.prima[k][c], r.dopo[k][c]) || (oggetto(r.inviato?.[k]) && !uguali(r.prima[k][c], r.inviato[k][c])) || (!aVoci.includes(k) && letto && oggetto(riga?.[k]) && !uguali(r.prima[k][c], riga[k][c])));
      return Object.fromEntries(diverse.map(c => [c, v[c] ?? null]));
    };
    righe = campi.slice(0, 6).map(k => ({ campo: nomeCampo(k), tuo: mostra(voci(k, tuo(k)), k, r.dopo), database: nelDatabase(k, x => mostra(voci(k, x), k)) }))
      .map((x, i) => { const k = campi[i]; return x.tuo === x.database && !uguali(tuo(k) ?? null, riga?.[k] ?? null) ? { ...x, ...distingui(tuo(k), riga?.[k], k, v => mostra(v, k)) } : x; });
    cosa = campi.length > 6 ? t('Modifica di {campi} e altri {n}', { campi: campi.slice(0, 6).map(nomeCampo).join(', '), n: campi.length - 6 }) : t('Modifica di {campi}', { campi: campi.map(nomeCampo).join(', ') });
  } else if (r.operazione === 'elimina' && conflitto && riga) {
    // Da quando l'hai tolta è cambiata: si vede che cosa.
    righe = cambiatiAltrove(r, riga, { derivati }).slice(0, 6).map(k => ({ campo: nomeCampo(k), tuo: mostra(r.prima?.[k], k, r.prima), database: mostra(riga[k], k) }));
    intestazioni = [t('Campo'), t('Com’era'), t('Nel database')];
  } else {
    const x = r.dopo ?? r.prima;
    righe = principali(r.elenco, x).map(([k, v]) => ({ campo: nomeCampo(k), tuo: mostra(v, k, x), database: null }));
    intestazioni = [t('Campo'), t('Valore')];
  }
  cosa ??= r.operazione === 'crea' ? t('Nuovo record') : ANNULLO.has(r.elenco) ? t('Annullo') : t('Eliminazione');
  const nome = nomeDi(r.elenco, r.dopo ?? r.prima, r.operazione === 'crea', nomi) || (r.operazione === 'crea' ? '' : r.nome || r.id);
  const motivo = conPunto(r.errore?.messaggio || t('errore sconosciuto'));
  const maiLetto = r.baseLetta === false, primo = r.primaDelConflitto?.errore;
  const testo = sparita ? t('Il record non c’è più nel database: la modifica si può solo scartare.')
    // Un cambio in due passi rifiutato al secondo (un ordine portato avanti di due colonne) lascia un valore a metà: il motivo del
    // server conta più della frase sul database cambiato.
    // Un conflitto detto dal server (409, 412) senza una rilettura riuscita non prova che il valore sia un altro: resta il suo motivo.
    : conflitto && !letto && r.errore?.messaggio ? t('Rifiutata dal server: {motivo}', { motivo })
    : conflitto ? [['rifiuto', 'conflitto'].includes(primo?.tipo) && primo.messaggio ? t('Rifiutata dal server: {motivo}', { motivo: conPunto(primo.messaggio) }) : '', t('Nel database c’è un valore diverso da quello da cui eri partito: confrontali prima di inviarla.')].filter(Boolean).join(' ')
      : maiLetto && famiglia(r) === 'viva' ? t('Non inviata: il database non è ancora stato letto. Quando il server risponde la puoi inviare da qui.')
        : r.stato === 'non-inviata' ? (maiLetto ? t('Non inviata: il database non era ancora stato letto.') : t('Non inviata: la finestra si è chiusa prima del salvataggio.'))
          // Anche con la rete assente (stato 0) la richiesta può essere arrivata prima di interrompersi: non si dice mai «non inviata».
          : r.stato === 'senza-risposta' ? (r.operazione === 'crea' || DENARO.has(r.elenco) || invioCampagna(r) ? t('Partita senza risposta: potrebbe esserci già, controlla in {elenco} prima di inviarla di nuovo.', { elenco: r.etichetta }) : t('Partita senza risposta dal server: forse è arrivata.'))
            // Il pannello ha controllato prima di chiamare il server (scorte finite, indirizzo che manca): il motivo è già una frase.
            : r.stato === 'rifiutata' ? (r.errore?.tipo === 'non-supportato' ? t('Non inviata: {motivo}', { motivo }) : [t('Rifiutata dal server: {motivo}', { motivo }), r.operazione === 'crea' && Number(r.errore?.stato) >= 500 ? t('Un errore interno può arrivare a cose fatte: controlla in {elenco} prima di inviarla di nuovo.', { elenco: r.etichetta }) : ''].filter(Boolean).join(' '))
              : '';
  return vista({
    titolo: nome ? `${r.etichetta} · ${nome}` : r.etichetta, cosa, righe, intestazioni, conflitto, sparita,
    testo: !sparita && !altrove && invioCampagna(r) ? `${testo} ${t('Inviandola, le email partono subito verso i destinatari.')}` : testo,
    azioni: famiglia(r) === 'viva' ? [] : sparita ? ['scarta'] : conflitto ? ['forza', 'scarta'] : ['invia', 'scarta'],
    conferma: !sparita && invioCampagna(r),
  });
}

/* ───────────── Esito di «Invia» ───────────── */

// Frase da leggere dentro la finestra dopo «Invia» (moduli.js, inviaAttesa): un avviso del pannello resterebbe dietro. `note`: ciò
// che gli adattatori hanno aggiunto; se niente è andato al database bastano loro.
export const fraseEsito = ({ note = [], ...x } = {}) => [x.esito === 'solo-qui' && note.length ? '' : frase(x), ...note].filter(Boolean).join(' ');
function frase({ esito, motivo = '', tipo = '' }) {
  if (esito === 'solo-qui') return t('Il database non registra questo dato: la modifica esce dall’elenco.');
  if (esito === 'in-viaggio') return t('Una richiesta partita prima può ancora cambiare questo valore: riprova fra un minuto.');
  if (esito === 'in-modifica') return t('Stai ancora cambiando lo stesso record nella pagina: la modifica resta in attesa. Riprova fra poco.');
  if (esito === 'inviata') return t('Modifica salvata nel database.');
  if (esito === 'arrivata') return t('Il database ha già questo valore: la modifica esce dall’elenco.');
  if (esito === 'sostituita') return t('Nel frattempo hai scelto un valore più recente: vale quello, e questa modifica esce dall’elenco.');
  if (esito === 'conflitto' || tipo === 'conflitto') return t('Non inviata: nel database c’è un valore diverso da quello da cui eri partito. Confronta i due valori, poi decidi.');
  if (esito === 'sparita') return t('Il record non c’è più nel database: la modifica si può solo scartare.');
  if (esito === 'assente') return t('Questa modifica non è più in attesa.');
  if (esito === 'non-inviata' && motivo) return tipo === 'non-supportato' ? t('Non inviata: {motivo}', { motivo: conPunto(motivo) }) : tipo === 'rete' ? t('Il server non ha risposto ({motivo}): la modifica resta in attesa.', { motivo }) : t('Rifiutata dal server: {motivo}', { motivo: conPunto(motivo) });
  return t('Il database non risponde: la modifica resta in attesa. Riprova quando il server torna.');
}
