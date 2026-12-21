// Ordini (stato.orders), bozze (stato.drafts) e resi (stato.returns) del pannello ↔ API /admin/ordini e /admin/cassa.
// Forme del pannello:
//   orders:  {id, n, t, customer?, channel:"online"|"shop"|"wholesale", lines:[{pid,qty,price}], discount, shipping,
//             pay:"paid"|"pending"|"refunded", fulfil:"unfulfilled"|"packed"|"shipped"|"delivered"|"collected",
//             method, events:[{t,what}] (dal più vecchio), note?}
//   drafts:  {id:"D-<numero>", ref:<id database>, t, customer?, lines:[{pid,qty,price,rid:<id riga>}], note, by:null}
//   returns: {id:"R-<numero>", ref:<id database>, order, t, reason, pid, qty, step:0..3, refund}
// Le righe delle API non portano l'id del prodotto: si risale al catalogo per SKU, poi per nome se è unico. Una riga
// che non corrisponde a un prodotto del catalogo resta con pid null: un pid testuale sconosciuto verrebbe sostituito
// dal pannello (IshtarRepairRefs) con un prodotto qualsiasi. Ordini e resi annullati non entrano: il pannello non ha
// quello stato e li conterebbe come incassi o resi aperti.
import { ms, unitoNome, campiCambiati, NonSupportato, unoAllaVolta } from './motore.mjs';

const enc = id => encodeURIComponent(String(id));
const soldi = v => Math.round((Number(v) || 0) * 100) / 100 || 0;
const testo = v => String(v ?? '').trim();
const norma = v => testo(v).toLowerCase();
const subtotaleDi = o => soldi((o.lines || []).reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.price) || 0), 0));

// ─── Letture condivise ─────────────────────────────────────────────────────────────────────────────────────────────
// Ordini e resi si leggono in parallelo e usano gli stessi dettagli: per pochi secondi la lettura è una sola.
// Ogni scrittura la scarta, così la rilettura che segue vede il risultato.
const VALIDITA = 3000;
let generazione = 0;
const memorie = new WeakMap();
export const scorda = () => { generazione++; };
function ricorda(api, chiave, lavoro) {
  let m = memorie.get(api);
  if (!m) memorie.set(api, (m = new Map()));
  const v = m.get(chiave);
  if (v && v.generazione === generazione && Date.now() - v.quando < VALIDITA) return v.promessa;
  const voce = { generazione, quando: Date.now(), promessa: lavoro() };
  m.set(chiave, voce);
  voce.promessa.catch(() => { if (m.get(chiave) === voce) m.delete(chiave); });
  return voce.promessa;
}

async function aGruppi(elenco, quanti, lavoro) {
  const esiti = new Array(elenco.length);
  let prossimo = 0;
  const operaio = async () => { while (prossimo < elenco.length) { const i = prossimo++; esiti[i] = await lavoro(elenco[i]); } };
  await Promise.all(Array.from({ length: Math.min(quanti, elenco.length) }, operaio));
  return esiti;
}

// Prodotti del catalogo (gli stessi di stato.products): dal controller del catalogo se è pronto, altrimenti dal ponte.
async function prodottiCatalogo(api) {
  const c = globalThis.IshtarCatalog;
  if (c?.ready && Array.isArray(c.data?.products)) return c.data.products;
  return (await api('/api/catalogo')).products || [];
}
const catalogo = api => ricorda(api, 'catalogo', () => prodottiCatalogo(api));

// Riga delle API → id prodotto del catalogo: SKU, poi nome se un solo prodotto lo porta, altrimenti null.
export function risolutore(prodotti = []) {
  const perSku = new Map(), perNome = new Map();
  for (const p of prodotti) {
    if (!p?.id) continue;
    if (norma(p.sku)) perSku.set(norma(p.sku), p.id);
    const n = norma(p.name);
    if (n) perNome.set(n, perNome.has(n) ? null : p.id);
  }
  return ({ sku, titolo } = {}) => perSku.get(norma(sku)) ?? perNome.get(norma(titolo)) ?? null;
}

// Elenco completo (tutte=1) e scheda di ogni ordine vivo: solo la scheda ha righe, spedizione, consegna e cronologia.
function commercio(api) {
  return ricorda(api, 'ordini', async () => {
    const [elenco, prodotti] = await Promise.all([api('/api/m/ordini?tutte=1'), catalogo(api)]);
    const vivi = (elenco.ordini || []).filter(o => !o.annullato);
    const dettagli = (await aGruppi(vivi, 4, async o => (await api(`/api/m/ordini/${enc(o.id)}`)).ordine)).filter(Boolean);
    const risolvi = risolutore(prodotti);
    // Un ordine diviso fra aziende ha l'id del gruppo (og_…); un reso punta all'ordine di una sola azienda.
    const ordineDi = new Map(), pidRiga = new Map();
    for (const d of dettagli) {
      ordineDi.set(d.id, d.id);
      for (const c of d.ordini || []) ordineDi.set(c.id, d.id);
      for (const r of d.righe || []) pidRiga.set(r.id, risolvi({ sku: r.sku, titolo: r.titolo }));
    }
    return { dettagli, risolvi, ordineDi, pidRiga };
  });
}

// ─── Traduzioni ────────────────────────────────────────────────────────────────────────────────────────────────────
const CANALI = { online: 'online', cassa: 'shop', ingrosso: 'wholesale' };
const RIMBORSATI = ['refunded', 'partially_refunded'];
const EVASIONI = {
  not_fulfilled: 'unfulfilled', partially_fulfilled: 'unfulfilled', fulfilled: 'packed', partially_shipped: 'packed',
  shipped: 'shipped', partially_delivered: 'shipped', delivered: 'delivered', collected: 'collected',
};
export const pagamentoDa = s => RIMBORSATI.includes(s) ? 'refunded' : s === 'captured' ? 'paid' : 'pending';
export const evasioneDa = s => EVASIONI[s] ?? 'unfulfilled';

export function metodoDa(o) {
  if (o.canale === 'cassa') return o.pagato_con === 'contanti' ? 'Cash' : o.pagato_con === 'carta' ? 'Card on the till' : 'Shop till';
  return testo(o.consegna?.[0]?.nome);
}

// Cronologia del server (dalla più recente) → eventi del pannello, dal più vecchio.
export function eventiDa(o) {
  const voci = [...(o.cronologia || [])].reverse()
    .map(v => ({ t: ms(v.quando) ?? 0, what: v.dettaglio ? `${testo(v.titolo)} · ${testo(v.dettaglio)}` : testo(v.titolo) }))
    .sort((a, b) => a.t - b.t);
  return voci.length ? voci : [{ t: ms(o.creato_il) ?? 0, what: 'Order created' }];
}

// Righe della scheda → righe del pannello; stesso prodotto e prezzo (per esempio in due aziende) in una riga sola.
export function righeOrdine(righe = [], risolvi = () => null) {
  const out = [];
  for (const r of righe) {
    const pid = risolvi({ sku: r.sku, titolo: r.titolo });
    const qty = Number(r.quantita) || 0, price = soldi(r.prezzo);
    const uguale = pid && out.find(l => l.pid === pid && l.price === price);
    if (uguale) uguale.qty += qty; else out.push({ pid, qty, price });
  }
  return out;
}

export function ordineDaServer(o, risolvi) {
  const lines = righeOrdine(o.righe, risolvi);
  const shipping = soldi(o.importi?.spedizione);
  return {
    id: o.id,
    n: Number.isFinite(Number(o.numero)) ? Number(o.numero) : 0,
    t: ms(o.creato_il) ?? 0,
    ...(o.cliente?.id ? { customer: o.cliente.id } : {}),
    channel: CANALI[o.canale] ?? 'online',
    lines,
    // Il pannello calcola il totale come righe − sconto + spedizione (prezzi con IVA inclusa) e toglie da sé il
    // rimborso dei resi: il totale corrente del database, già ridotto dai resi ricevuti, non serve.
    discount: soldi(o.importi?.sconti),
    shipping,
    pay: pagamentoDa(o.pagamento),
    fulfil: evasioneDa(o.evasione),
    method: metodoDa(o),
    events: eventiDa(o),
    ...(o.nota ? { note: testo(o.nota) } : {}),
  };
}

export const bozzaDaServer = (b, risolvi = () => null) => ({
  id: `D-${b.numero}`,
  ref: b.id,
  t: ms(b.creata_il) ?? 0,
  ...(b.cliente_id ? { customer: b.cliente_id } : {}),
  lines: (b.righe || []).map(r => ({ pid: risolvi({ titolo: r.titolo }), qty: Number(r.quantita) || 0, price: soldi(r.prezzo), rid: r.id })),
  note: testo(b.nota),
  by: null, // l'autore è un nome, non una persona del team del pannello
});

const FASI = { richiesto: 0, approvato: 1, ricevuto: 2, rimborsato: 3 };
// Il pannello mostra un prodotto per reso: vale la prima voce; l'importo è quello di tutto il reso.
export function resoDaServer(r, { ordineDi = new Map(), pidRiga = new Map(), risolvi = () => null } = {}) {
  const [voce] = r.voci || [];
  return {
    id: `R-${r.numero}`,
    ref: r.id,
    order: ordineDi.get(r.ordine_id) ?? r.ordine_id,
    t: ms(r.creato_il) ?? 0,
    reason: testo(voce?.motivo || voce?.nota),
    pid: (voce ? pidRiga.get(voce.id) ?? risolvi({ titolo: voce.titolo }) : null) ?? null,
    qty: Number(voce?.quantita) || 0,
    step: FASI[r.fase] ?? 0,
    // Ricevuto il reso, Medusa dice quanto è dovuto al cliente (rimborsabile): il rimborso non lo supera.
    refund: soldi(r.rimborso?.importo ?? (r.fase === 'ricevuto' && Number(r.rimborsabile) > 0 ? Math.min(Number(r.importo) || 0, Number(r.rimborsabile)) : r.importo)),
  };
}

// ─── Scritture: aiuti ──────────────────────────────────────────────────────────────────────────────────────────────
const nomeProdotto = (ctx, pid) => ctx.stato?.products?.find(p => p.id === pid)?.name || 'Un prodotto';

// Offerta in vendita per un prodotto del pannello (GET /admin/cassa, solo prodotti pubblicati): stesso prezzo, poi con
// scorte, poi la più economica.
export function offertaPer(prodotti, pid, prezzo) {
  const offerte = ((prodotti || []).find(p => p.id === pid)?.taglie || []).flatMap(t => t.offerte || []);
  const voto = o => [Math.abs(Number(o.prezzo) - Number(prezzo)) < 0.005 ? 0 : 1, Number(o.disponibili) > 0 ? 0 : 1, Number(o.prezzo)];
  const confronta = (a, b) => { const x = voto(a), y = voto(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };
  return [...offerte].sort(confronta)[0] ?? null;
}

function offerteRighe(ctx, lines, prodotti, conScorte) {
  return (lines || []).map(l => {
    if (!l.pid) throw new NonSupportato('Una riga non è collegata a un prodotto del catalogo.');
    const offerta = offertaPer(prodotti, l.pid, l.price), nome = nomeProdotto(ctx, l.pid);
    if (!offerta) throw new NonSupportato(`«${nome}» non è in vendita: pubblicalo nel catalogo con un prezzo, poi riprova.`);
    if (conScorte && Number(offerta.disponibili) < l.qty) throw new NonSupportato(`Di «${nome}» restano ${Number(offerta.disponibili) || 0} pezzi disponibili.`);
    return { offerta_id: offerta.id, quantita: l.qty };
  });
}

// «€2.50», «2,50 €», «1.234,50» → numero.
export function importoDa(s) {
  let t = /-?\d[\d.,]*/.exec(String(s ?? ''))?.[0] ?? '';
  if (t.includes(',') && t.includes('.')) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (t.includes(',')) t = /,\d{1,2}$/.test(t) ? t.replace(',', '.') : t.replace(/,/g, '');
  return Number(t) || 0;
}
// Il resto dato in cassa sta solo nell'evento «Sold on the shop till · cash, €X change».
export const restoDa = eventi => importoDa(/cash,\s*(.+?)\s+change/i.exec((eventi || []).map(e => e?.what).join(' | '))?.[1]);

export function corpoVendita(o, righe) {
  const totale = soldi(subtotaleDi(o) - (Number(o.discount) || 0));
  const contanti = /cash|contanti/i.test(o.method ?? '');
  return {
    righe,
    codice: o.code || null,
    cliente_id: o.customer || null,
    metodo: contanti ? 'contanti' : 'carta',
    ricevuto: contanti ? soldi(totale + restoDa(o.events)) : null,
    // Il conto lo rifà il server: se prezzi o sconto non coincidono la vendita viene rifiutata senza addebiti.
    totale_atteso: totale,
  };
}

// Indirizzo di consegna predefinito del cliente nella forma della bozza (nome, via, città, CAP, paese ISO a 2 lettere).
export function indirizzoConsegna({ cliente = {}, indirizzi = [] } = {}) {
  const a = indirizzi.find(x => x.predefinito_spedizione && x.indirizzo) ?? indirizzi.find(x => x.indirizzo);
  if (!a) return null;
  const x = {
    nome: unitoNome(a.nome, a.cognome) || unitoNome(cliente.nome, cliente.cognome),
    via: [a.indirizzo, a.indirizzo_2].map(testo).filter(Boolean).join(', '),
    citta: testo(a.citta), cap: testo(a.cap), paese: norma(a.paese),
    ...(testo(a.telefono) ? { telefono: testo(a.telefono) } : {}),
  };
  return x.nome.length >= 2 && x.via.length >= 3 && x.citta && x.cap.length >= 2 && x.paese.length === 2 ? x : null;
}

async function schedaCliente(ctx, id) {
  const scheda = await ctx.api(`/api/m/clienti/${enc(id)}`);
  if (!scheda.cliente?.email) throw new NonSupportato('Il cliente non ha un’email: aggiungila nella sua scheda, poi crea l’ordine.');
  return scheda;
}
const senzaIndirizzo = () => new NonSupportato('Il cliente non ha un indirizzo di consegna completo: aggiungilo nella sua scheda, poi crea l’ordine.');

// Nuova vendita della cassa (canale shop) → POST /admin/cassa/vendite.
async function venditaCassa(o, ctx) {
  const cassa = await ctx.api('/api/m/cassa');
  if (cassa.mancanti?.length) throw new NonSupportato(`La cassa non può ancora vendere: ${cassa.mancanti.join(' ')}`);
  const { vendita } = await ctx.api('/api/m/cassa/vendite', 'POST', corpoVendita(o, offerteRighe(ctx, o.lines, cassa.prodotti, true)));
  return vendita.id;
}

// Nuovo ordine (telefono, email, mercato) → bozza e conferma: diventa un ordine vero, da evadere e da incassare.
// Il pannello lo segna già pagato, ma la finestra non chiede il pagamento: nel database resta da incassare.
async function nuovoOrdine(o, ctx) {
  if (!o.customer) throw new NonSupportato('Scegli un cliente: nei dati reali un ordine nuovo ne ha bisogno.');
  const [cassa, scheda] = await Promise.all([ctx.api('/api/m/cassa'), schedaCliente(ctx, o.customer)]);
  const indirizzo = indirizzoConsegna(scheda);
  if (!indirizzo) throw senzaIndirizzo();
  const consegna = testo(String(o.method ?? '').replace(/ · .*/, ''));
  const corpo = {
    cliente_id: o.customer, email: scheda.cliente.email, indirizzo, righe: offerteRighe(ctx, o.lines, cassa.prodotti, true),
    ...(consegna ? { consegna: { nome: consegna.slice(0, 120), importo: soldi(o.shipping) } } : {}),
  };
  const bozza = await ctx.api('/api/m/ordini/bozze', 'POST', corpo);
  try {
    await ctx.api(`/api/m/ordini/bozze/${enc(bozza.id)}/conferma`, 'POST', {});
  } catch (e) {
    ctx.avviso(`L’ordine è rimasto come bozza D-${bozza.numero} (Orders › Drafts): ${e.message}`);
    throw e;
  }
  return bozza.id;
}

const CONVERTITA = 'Converted from draft ';
const bozzaConvertita = o => { const w = o?.events?.[0]?.what; return typeof w === 'string' && w.startsWith(CONVERTITA) ? w.slice(CONVERTITA.length) : null; };

// «Make it an order» → POST /admin/ordini/bozze/<id>/conferma con le quantità cambiate e i prodotti aggiunti.
// La consegna scelta nella finestra non passa: resta quella della bozza.
async function convertiBozza(o, idBozza, ctx) {
  const idServer = ctx.idServer ?? (v => v);
  const copia = ctx.server?.get?.('drafts')?.find(d => d.id === idBozza);
  const [{ bozze = [] }, cassa] = await Promise.all([ctx.api('/api/m/ordini/bozze'), ctx.api('/api/m/cassa')]);
  const b = bozze.find(x => (copia?.ref && x.id === idServer(copia.ref)) || `D-${x.numero}` === idBozza);
  if (!b) throw new NonSupportato(`La bozza ${idBozza} non è più nel database.`);
  const quantita = new Map(), aggiunte = [];
  for (const l of o.lines || []) {
    if (l.rid && (b.righe || []).some(r => r.id === l.rid)) quantita.set(l.rid, (quantita.get(l.rid) || 0) + l.qty);
    else aggiunte.push(l);
  }
  const corpo = { righe: (b.righe || []).map(r => ({ id: r.id, quantita: quantita.get(r.id) ?? 0 })) };
  if (aggiunte.length) corpo.aggiunte = offerteRighe(ctx, aggiunte, cassa.prodotti, true);
  const cliente = o.customer ? idServer(o.customer) : null;
  const cambiaCliente = Boolean(cliente && cliente !== b.cliente_id);
  if (cambiaCliente || !b.email || !b.ha_indirizzo) {
    const chi = o.customer || b.cliente_id;
    if (!chi) throw new NonSupportato('Scegli un cliente prima di trasformare la bozza in ordine.');
    const scheda = await schedaCliente(ctx, chi);
    if (cambiaCliente || !b.email) { corpo.cliente_id = chi; corpo.email = scheda.cliente.email; }
    const indirizzo = indirizzoConsegna(scheda);
    // Con un altro cliente non si spedisce all'indirizzo di quello della bozza.
    if (indirizzo) corpo.indirizzo = indirizzo; else if (!b.ha_indirizzo || cambiaCliente) throw senzaIndirizzo();
  }
  const { id } = await ctx.api(`/api/m/ordini/bozze/${enc(b.id)}/conferma`, 'POST', corpo);
  return id || b.id;
}

// Evasione: un passo avanti = «Move on» (prepara, spedisci, consegna). Indietro solo da preparato (colli disfatti).
const SCALA = ['unfulfilled', 'packed', 'shipped', 'delivered'];
export function passiEvasione(da, a) {
  if (da === a) return { avanti: 0 };
  const i = SCALA.indexOf(da), j = SCALA.indexOf(a);
  if (i < 0 || j < 0) throw new NonSupportato('Una vendita della cassa è già consegnata: la sua evasione non cambia.');
  if (j > i) return { avanti: j - i };
  if (da === 'packed' && a === 'unfulfilled') return { avanti: 0, riapri: true };
  throw new NonSupportato('Un ordine già spedito non torna indietro dal pannello.');
}

// «Move on» fa un passo da dove l'ordine è davvero (un'azienda può averlo già preparato): il pannello chiede uno stato
// d'arrivo, quindi i passi si contano dallo stato letto ora nel database. Già arrivato o oltre: nessuna chiamata.
export function passiVerso(attuale, voluto, indietro) {
  const i = SCALA.indexOf(attuale), j = SCALA.indexOf(voluto);
  if (indietro) {
    if (attuale === 'unfulfilled') return { avanti: 0 };
    if (attuale !== 'packed') throw new NonSupportato('L’ordine è già partito: i colli non si possono più disfare.');
    return { avanti: 0, riapri: true };
  }
  return { avanti: i < 0 ? 0 : Math.max(0, j - i) };
}

async function riapri(ordine, ctx) {
  for (const r of (ordine.richieste || []).filter(x => x.stato === 'preparata')) {
    await ctx.api(`/api/m/evasioni/${enc(r.ordine_id)}/${enc(r.azienda_id)}/riapri`, 'POST', {});
  }
}

// Un ordine creato ma non riletto (rilettura del gruppo fallita) torna «nuovo» al cambiamento successivo: se l'id
// provvisorio è già legato a un ordine vivo dello stesso canale, si riusa quello invece di crearne un secondo.
async function giaCreato(o, ctx) {
  const idServer = ctx.idServer ?? (v => v);
  if (idServer(o.id) === o.id) return null;
  try {
    const { ordine } = await ctx.api(`/api/m/ordini/${enc(o.id)}`);
    return ordine && !ordine.annullato && (CANALI[ordine.canale] ?? 'online') === o.channel ? ordine.id : null;
  } catch (e) {
    if (e?.stato === 404) return null;
    throw e;
  }
}


async function scrivendo(lavoro) {
  scorda();
  try { return await lavoro(); } finally { scorda(); }
}

// ─── Adattatori ────────────────────────────────────────────────────────────────────────────────────────────────────
// Campi che il pannello cambia da solo o che le pagine non modificano (pid riparati dal pannello): non si inviano.
const ORDINE_DERIVATI = ['events', 'lines'];

export const ordini = {
  chiave: 'orders',
  gruppo: 'commercio',
  etichetta: 'ordini',
  scorte: true,
  rileggi: ['customers', 'drafts', 'returns', 'discounts'],
  async carica(api) {
    const { dettagli, risolvi } = await commercio(api);
    return dettagli.map(o => ordineDaServer(o, risolvi));
  },
  async crea(o, ctx) {
    const esistente = await giaCreato(o, ctx);
    if (esistente) return esistente;
    const bozza = bozzaConvertita(o);
    return scrivendo(() => {
      if (bozza) return convertiBozza(o, bozza, ctx);
      if (o.channel === 'shop') return venditaCassa(o, ctx);
      if (o.channel === 'online') return nuovoOrdine(o, ctx);
      throw new NonSupportato('Gli ordini all’ingrosso nascono dalle trattative, non da qui.');
    });
  },
  async aggiorna(prima, dopo, ctx) {
    const cambiati = campiCambiati(prima, dopo);
    const azioni = [];
    // Decide tutto prima di scrivere: una modifica non salvabile non lascia l'ordine a metà.
    let incassa = false, evasione = null;
    if (cambiati.includes('pay')) {
      const daReso = dopo.pay === 'refunded' && (ctx.stato?.returns || []).some(r => r.order === prima.id && r.step === 3);
      if (prima.pay === 'pending' && dopo.pay === 'paid') incassa = true;
      else if (!daReso) throw new NonSupportato('Un pagamento già registrato non si cambia dal pannello.');
    }
    if (cambiati.includes('fulfil')) evasione = passiEvasione(prima.fulfil, dopo.fulfil);
    if (cambiati.some(k => !['pay', 'fulfil', ...ORDINE_DERIVATI].includes(k))) throw new NonSupportato('Questa modifica dell’ordine non si può salvare nei dati reali.');
    if (!incassa && !evasione?.avanti && !evasione?.riapri) return;
    // Stato attuale nel database: niente incasso doppio, passi contati da dove l'ordine è ora.
    const { ordine } = await ctx.api(`/api/m/ordini/${enc(prima.id)}`);
    const passi = evasione ? passiVerso(evasioneDa(ordine.evasione), dopo.fulfil, Boolean(evasione.riapri)) : { avanti: 0 };
    await scrivendo(async () => {
      if (incassa && pagamentoDa(ordine.pagamento) === 'pending') await ctx.api(`/api/m/ordini/${enc(prima.id)}/incassa`, 'POST', {});
      for (let i = 0; i < passi.avanti; i++) await ctx.api(`/api/m/ordini/${enc(prima.id)}/avanza`, 'POST', {});
      if (passi.riapri) await riapri(ordine, ctx);
    });
  },
  // Nessuna pagina del pannello annulla ordini: se uno sparisce si annulla (la cassa ha il suo annullo, che rimette le
  // scorte), uno alla volta.
  async elimina(o, ctx) {
    unoAllaVolta(ctx, 'orders', 'ordini');
    await scrivendo(() => ctx.api(o.channel === 'shop' ? `/api/m/cassa/vendite/${enc(o.id)}/annulla` : `/api/m/ordini/${enc(o.id)}/annulla`, 'POST', {}));
  },
};

export const bozze = {
  chiave: 'drafts',
  gruppo: 'commercio',
  etichetta: 'bozze',
  rileggi: ['orders'],
  async carica(api) {
    const [{ bozze: elenco = [] }, prodotti] = await Promise.all([api('/api/m/ordini/bozze'), catalogo(api)]);
    const risolvi = risolutore(prodotti);
    return elenco.map(b => bozzaDaServer(b, risolvi));
  },
  async aggiorna(prima, dopo) {
    if (campiCambiati(prima, dopo).some(k => k !== 'lines')) throw new NonSupportato('Le bozze si modificano trasformandole in ordine.');
  },
  // Una bozza trasformata in ordine sparisce dal pannello: la conferma la fa l'adattatore degli ordini.
  async elimina(x, ctx) {
    if ((ctx.stato?.orders || []).some(o => bozzaConvertita(o) === x.id)) return;
    throw new NonSupportato('Nei dati reali le bozze non si eliminano: l’API non ha questa azione.');
  },
};

const AZIONI_RESO = ['approva', 'ricevi', 'rimborsa'];

export const resi = {
  chiave: 'returns',
  gruppo: 'commercio',
  etichetta: 'resi',
  scorte: true,
  rileggi: ['orders'],
  async carica(api) {
    const [{ resi: elenco = [] }, mappe] = await Promise.all([api('/api/m/ordini/resi?vista=tutti'), commercio(api)]);
    return elenco.filter(r => r.fase !== 'annullato').map(r => resoDaServer(r, mappe));
  },
  // Un reso nuovo (pulsante «Crea reso» della scheda ordine, azioni-ordine.js) si apre sull'ordine e sulla riga scelta
  // (rid); senza riga indicata, sulla prima riga del prodotto.
  async crea(x, ctx) {
    if (!x.order || !x.pid) throw new NonSupportato('Scegli l’ordine e il prodotto del reso.');
    const [{ ordine }, prodotti] = await Promise.all([ctx.api(`/api/m/ordini/${enc(x.order)}`), prodottiCatalogo(ctx.api)]);
    const risolvi = risolutore(prodotti);
    const riga = x.rid
      ? (ordine.righe || []).find(r => r.id === x.rid)
      : (ordine.righe || []).find(r => risolvi({ sku: r.sku, titolo: r.titolo }) === x.pid);
    if (!riga) throw new NonSupportato('Questo prodotto non è nell’ordine.');
    const parte = (ordine.richieste || []).find(q => (q.righe || []).some(r => r.id === riga.id))?.ordine_id ?? ordine.ordini?.[0]?.id ?? ordine.id;
    const corpo = { ordine_id: parte, righe: [{ id: riga.id, quantita: Math.max(1, Number(x.qty) || 1) }], ...(testo(x.reason) ? { nota: testo(x.reason).slice(0, 500) } : {}) };
    return (await scrivendo(() => ctx.api('/api/m/ordini/resi', 'POST', corpo))).id;
  },
  // Approve, Mark received, Refund: un passo per volta; il rimborso è l'importo confermato nella finestra.
  async aggiorna(prima, dopo, ctx) {
    const cambiati = campiCambiati(prima, dopo);
    if (cambiati.some(k => !['step', 'pid'].includes(k))) throw new NonSupportato('Questa modifica del reso non si può salvare nei dati reali.');
    if (!cambiati.includes('step')) return;
    if (!(dopo.step > prima.step) || dopo.step > 3) throw new NonSupportato('Un reso non torna alla fase precedente.');
    await scrivendo(async () => {
      for (let s = prima.step; s < dopo.step; s++) {
        const azione = AZIONI_RESO[s];
        await ctx.api(`/api/m/ordini/resi/${enc(prima.ref)}/${azione}`, 'POST', azione === 'rimborsa' ? { importo: soldi(dopo.refund) } : {});
      }
    });
  },
  // Nessuna pagina toglie resi: uno che sparisce si annulla (solo se non è ancora ricevuto), uno alla volta.
  async elimina(x, ctx) {
    unoAllaVolta(ctx, 'returns', 'resi');
    await scrivendo(() => ctx.api(`/api/m/ordini/resi/${enc(x.ref)}/annulla`, 'POST', {}));
  },
};
