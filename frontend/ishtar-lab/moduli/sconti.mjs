// Codici sconto (stato.discounts) ↔ API /admin/sconti/codici e carte regalo (stato.giftcards) ↔ API /admin/carte-regalo.
// Forme del pannello:
//   discounts: {id, code, kind:"percent"|"amount"|"shipping", value, uses, limit?, starts, ends?, active, note, min?}
//   giftcards: {id, last4, initial, balance, customer?, issued, active}
// Il codice di una carta regalo vale come denaro: nel pannello arrivano soltanto le ultime quattro cifre (last4), anche
// quando l'API restituisce il codice completo. Le proposte di sconto delle aziende non passano da qui.
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-dati.mjs. Restano in italiano il
// motivo dell'annullamento e la nota della rettifica (vanno al database) e la nota automatica «Created just now».
import { ms, campiCambiati, NonSupportato } from './motore.mjs';
import { t } from '../lingua/lingua.mjs';

const PAGINA = 100; // le API elencano al massimo 100 righe per richiesta

// Legge un elenco paginato fino al conteggio dichiarato dall'API.
export async function leggiTutte(api, percorso, campo) {
  const righe = [];
  for (let salto = 0; ; salto += PAGINA) {
    const d = await api(`${percorso}?limit=${PAGINA}&offset=${salto}`);
    const pagina = d[campo] || [];
    righe.push(...pagina);
    if (!pagina.length || righe.length >= (Number(d.conteggio) || 0)) return righe;
  }
}

const iso = v => (v === null || v === undefined || v === '' ? null : new Date(v).toISOString());
const centesimi = v => Math.round(Number(v) * 100) / 100;
const intero = v => { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : null; };
const minimo = v => (Number(v) > 0 ? centesimi(v) : null);
const percorsoId = id => encodeURIComponent(String(id));

// ─── Codici sconto ─────────────────────────────────────────────────────────────────────────────────────────────────

const TIPI = { percentuale: 'percent', importo: 'amount', spedizione: 'shipping' };
const TIPI_API = { percent: 'percentuale', amount: 'importo', shipping: 'spedizione' };
// Nota che la finestra «New discount code» mette da sola quando il campo resta vuoto: non è scritta dall'utente.
const NOTA_AUTOMATICA = 'Created just now';
// La finestra del pannello data «starts» con il suo orologio dimostrativo (parte dal 30 ottobre 2026 all'apertura
// della pagina e scorre da lì, quindi resta indietro rispetto alla data vera): un inizio si
// invia all'API solo quando cade davvero nel futuro, altrimenti il codice vale da subito.
const MARGINE_INIZIO = 60_000;

const notaVera = nota => { const n = String(nota ?? '').trim(); return n && n !== NOTA_AUTOMATICA ? n : null; };
// Minimo d'ordine e nota si salvano dal ticket 19 (23/12/2026): regola della promozione e metadati, vedi
// backend/…/api/admin/sconti/minimo.ts.

export function scontoDaServer(c) {
  const x = {
    id: c.id,
    code: c.codice,
    kind: TIPI[c.tipo] || 'percent',
    value: c.tipo === 'spedizione' ? 0 : Number(c.valore) || 0,
    uses: Number(c.usi) || 0,
    starts: ms(c.inizio) ?? ms(c.creato_il),
    // «programmato» è attivo sul server e partirà da solo: l'interruttore del pannello resta acceso.
    active: c.stato === 'attivo' || c.stato === 'programmato',
    note: c.descrizione || '', // la pagina cerca dentro la nota: sempre una stringa
    state: c.stato, // lo decide il server (date e limite): qui si legge soltanto
  };
  if (c.minimo) x.min = Number(c.minimo);
  if (c.limite_usi) x.limit = c.limite_usi;
  const fine = ms(c.fine);
  if (fine) x.ends = fine;
  return x;
}

// Corpo di POST /sconti/codici per un codice nuovo creato dal pannello.
export function nuovoSconto(x, ora = Date.now()) {
  const tipo = TIPI_API[x.kind];
  if (!tipo) throw new NonSupportato(t('Questo tipo di sconto non si può salvare nei dati reali.'));
  return {
    codice: String(x.code ?? '').trim().toUpperCase(),
    descrizione: notaVera(x.note),
    tipo,
    valore: tipo === 'spedizione' ? null : Number(x.value),
    minimo: minimo(x.min),
    limite_usi: intero(x.limit),
    inizio: x.starts && x.starts > ora + MARGINE_INIZIO ? iso(x.starts) : null,
    // Durata scelta nella finestra: vale da adesso, non dall'orologio della pagina.
    fine: !x.ends ? null : iso(x.starts && x.ends > x.starts && x.starts <= ora + MARGINE_INIZIO ? ora + (x.ends - x.starts) : x.ends),
    attivo: x.active !== false,
  };
}

// POST /sconti/codici/[id] sostituisce tutto: un campo omesso (date, limite, descrizione) verrebbe cancellato e un
// inizio inviato a un codice senza date creerebbe una campagna. Si parte quindi dalla scheda attuale del server e si
// sovrappongono solo i campi cambiati nel pannello.
export function corpoSconto(attuale, prima, dopo) {
  const cambiati = campiCambiati(prima, dopo);
  const corpo = {
    codice: attuale.codice,
    descrizione: attuale.descrizione ?? null,
    tipo: attuale.tipo,
    valore: attuale.tipo === 'spedizione' ? null : attuale.valore,
    limite_usi: attuale.limite_usi ?? null,
    inizio: attuale.inizio ?? null,
    fine: attuale.fine ?? null,
  };
  if (cambiati.includes('code')) corpo.codice = String(dopo.code ?? '').trim().toUpperCase();
  if (cambiati.includes('kind')) {
    corpo.tipo = TIPI_API[dopo.kind];
    if (!corpo.tipo) throw new NonSupportato(t('Questo tipo di sconto non si può salvare nei dati reali.'));
  }
  if (cambiati.includes('kind') || cambiati.includes('value')) corpo.valore = corpo.tipo === 'spedizione' ? null : Number(dopo.value);
  // Un minimo omesso resta com'è sul server; null lo toglie.
  if (cambiati.includes('min')) corpo.minimo = minimo(dopo.min);
  if (cambiati.includes('note')) corpo.descrizione = notaVera(dopo.note);
  if (cambiati.includes('limit')) corpo.limite_usi = intero(dopo.limit);
  if (cambiati.includes('starts')) corpo.inizio = iso(dopo.starts);
  if (cambiati.includes('ends')) corpo.fine = iso(dopo.ends);
  return corpo;
}

const SCONTO_SALVABILI = ['code', 'kind', 'value', 'limit', 'starts', 'ends', 'min', 'note'];
// Gli usi li conta il server (la cassa del pannello fa uses++ da sola): una loro variazione non si invia.
const SCONTO_DERIVATI = ['uses', 'state'];

export const sconti = {
  chiave: 'discounts',
  gruppo: 'sconti',
  etichetta: t('codici sconto'),
  derivati: SCONTO_DERIVATI,
  async carica(api) {
    return (await leggiTutte(api, '/api/m/sconti/codici', 'codici')).map(scontoDaServer);
  },
  // Un elemento nuovo con «duplicaDi» (id di un codice esistente) diventa una copia fatta dal server: nasce in pausa
  // con il codice «…-COPY». La pagina originale non ha questo comando: serve a eventuali strumenti aggiunti.
  async crea(x, { api }) {
    if (x.duplicaDi) return (await api(`/api/m/sconti/codici/${percorsoId(x.duplicaDi)}/duplica`, 'POST', {})).codice.id;
    return (await api('/api/m/sconti/codici', 'POST', nuovoSconto(x))).codice.id;
  },
  async aggiorna(prima, dopo, { api }) {
    const cambiati = campiCambiati(prima, dopo);
    const id = percorsoId(prima.id);
    const nonSalvabili = cambiati.filter(k => !SCONTO_SALVABILI.includes(k) && !SCONTO_DERIVATI.includes(k) && k !== 'active');
    // Prima i dati, poi lo stato: così un codice terminato si può prolungare e riaccendere insieme.
    if (cambiati.some(k => SCONTO_SALVABILI.includes(k))) {
      const { codice: attuale } = await api(`/api/m/sconti/codici/${id}`);
      await api(`/api/m/sconti/codici/${id}`, 'POST', corpoSconto(attuale, prima, dopo));
    }
    if (cambiati.includes('active')) await api(`/api/m/sconti/codici/${id}/stato`, 'POST', { attivo: !!dopo.active });
    if (nonSalvabili.length) throw new NonSupportato(t('Questa modifica del codice sconto non si può salvare nei dati reali.'));
  },
  async elimina(x, { api }) {
    await api(`/api/m/sconti/codici/${percorsoId(x.id)}`, 'DELETE');
  },
};

// ─── Carte regalo ──────────────────────────────────────────────────────────────────────────────────────────────────

const MOTIVO_ANNULLAMENTO = 'Disattivata dal pannello Ishtar Lab';
const NOTA_RETTIFICA = 'Saldo corretto dal pannello Ishtar Lab';

// Costruita campo per campo: del codice resta solo last4, nient'altro della scheda arriva al pannello.
export function cartaDaServer(c, clientiPerEmail = new Map()) {
  const x = {
    id: c.id,
    last4: String(c.codice ?? '').slice(-4),
    initial: Number(c.importo_iniziale) || 0,
    balance: Number(c.saldo) || 0,
  };
  const email = String(c.destinatario_email ?? '').trim().toLowerCase();
  const cliente = email ? clientiPerEmail.get(email) : undefined;
  if (cliente) x.customer = cliente;
  x.issued = ms(c.creata_il);
  // Esaurita resta attiva (la pagina la mostra «Used up»); annullata e scaduta sono spente.
  x.active = c.stato === 'attiva' || c.stato === 'esaurita';
  return x;
}

// Indice email → id cliente, per riconoscere il destinatario della carta fra i clienti del database.
export const clientiPerEmail = clienti =>
  new Map((clienti || []).filter(c => c?.email).map(c => [String(c.email).trim().toLowerCase(), c.id]));

// Corpo di POST /carte-regalo: importo e destinatario presi dal cliente scelto nella finestra del pannello.
export function nuovaCarta(x, clienti = []) {
  const cliente = x.customer ? (clienti || []).find(c => String(c.id) === String(x.customer)) : undefined;
  return {
    importo: centesimi(x.initial ?? x.balance),
    destinatario_nome: cliente?.name || null,
    destinatario_email: cliente?.email || null,
  };
}

export const carteRegalo = {
  chiave: 'giftcards',
  gruppo: 'commercio',
  etichetta: t('carte regalo'),
  // Il server la emette attiva e col saldo pieno: spenta o corretta prima che la richiesta parta, il resto segue come modifica.
  nasce: x => ({ ...(x.balance !== x.initial ? { balance: x.initial } : {}), ...(x.active === false ? { active: true } : {}) }),
  async carica(api) {
    const [carte, clienti] = await Promise.all([
      leggiTutte(api, '/api/m/carte-regalo', 'carte'),
      api('/api/m/clienti?tutte=1&limit=200&ordina=nome').then(d => d.clienti || []),
    ]);
    const indice = clientiPerEmail(clienti);
    return carte.map(c => cartaDaServer(c, indice));
  },
  // Una carta vale denaro e il server non impedisce i doppioni: se la riga provvisoria ha già un id del database
  // (emessa, ma la rilettura successiva non è riuscita) non se ne emette un'altra.
  async crea(x, { api, stato, idServer }) {
    const gia = idServer?.(x.id);
    if (gia && String(gia) !== String(x.id)) return gia;
    // Il destinatario non si può aggiungere dopo. Un cliente che la pagina non ha (in attesa anche lui) si chiede al server: se non c'è
    // nemmeno lì la carta aspetta. Prima nasceva senza destinatario, e nessuno lo diceva (controllo del 30/12/2026).
    let clienti = stato?.customers || [];
    if (x.customer && !clienti.some(c => String(c.id) === String(x.customer))) {
      const { cliente } = await api(`/api/m/clienti/${percorsoId(x.customer)}`);
      clienti = [{ id: x.customer, name: [cliente?.nome, cliente?.cognome].filter(Boolean).join(' '), email: cliente?.email }];
    }
    return (await api('/api/m/carte-regalo', 'POST', nuovaCarta(x, clienti))).carta.id;
  },
  async aggiorna(prima, dopo, { api, avviso }) {
    const cambiati = campiCambiati(prima, dopo);
    const id = percorsoId(prima.id);
    const nonSalvabili = cambiati.filter(k => !['active', 'balance'].includes(k));
    if (cambiati.includes('active') && !dopo.active) {
      // Il server non sospende le carte: spegnerla significa annullarla, e l'annullamento azzera il saldo. È denaro del
      // cliente e non si torna indietro: si chiede conferma esplicita (nei test, senza finestre, non si annulla mai).
      const conferma = typeof globalThis.confirm === 'function' && globalThis.confirm(t('Il database non può sospendere una carta regalo: spegnerla la annulla in modo definitivo e azzera il saldo residuo ({saldo} €). Annullare la carta ••{cifre}?', { saldo: Number(prima.balance || 0).toFixed(2), cifre: prima.last4 }));
      if (!conferma) throw new NonSupportato(t('Carta regalo ••{cifre} non annullata.', { cifre: prima.last4 }));
      await api(`/api/m/carte-regalo/${id}/annulla`, 'POST', { motivo: MOTIVO_ANNULLAMENTO });
      avviso(t('Carta regalo ••{cifre} annullata nel database: è definitivo e il saldo residuo è stato azzerato.', { cifre: prima.last4 }));
    } else {
      if (cambiati.includes('active')) throw new NonSupportato(t('Una carta regalo annullata o scaduta non si può riattivare nei dati reali.'));
      const differenza = centesimi(Number(dopo.balance) - Number(prima.balance));
      if (cambiati.includes('balance') && differenza) {
        await api(`/api/m/carte-regalo/${id}/movimenti`, 'POST', { importo: differenza, nota: NOTA_RETTIFICA });
      }
    }
    if (nonSalvabili.length) {
      throw new NonSupportato(t('Della carta regalo si salvano nei dati reali solo il saldo e l\'annullamento: gli altri dati restano quelli del database.'));
    }
  },
  // Una carta valida è denaro del cliente: si elimina solo dopo l'annullamento, mai annullandola da qui.
  async elimina(x, { api }) {
    if (x.active) throw new NonSupportato(t('Annulla la carta regalo prima di eliminarla: una carta valida non si cancella.'));
    await api(`/api/m/carte-regalo/${percorsoId(x.id)}`, 'DELETE');
  },
};
