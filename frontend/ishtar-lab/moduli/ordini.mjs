// Ordini (stato.orders), bozze (stato.drafts) e resi (stato.returns) del pannello ↔ API /admin/ordini e /admin/cassa.
// Forme del pannello:
//   orders:  {id, n, t, customer?, channel:"online"|"shop"|"wholesale", lines:[{pid,qty,price,paid?}], discount, shipping,
//             pay:"paid"|"pending"|"refunded", fulfil:"unfulfilled"|"packed"|"shipped"|"delivered"|"collected",
//             method, events:[{t,what}] (dal più vecchio), note?,
//             money?: {total, paid:[{amount,t}], refunds:[{amount,t}]} (denaro del database, per finanza.mjs)}
//   drafts:  {id:"D-<numero>", ref:<id database>, t, customer?, lines:[{pid,qty,price,rid:<id riga>}], note, by:null}
//   returns: {id:"R-<numero>", ref:<id database>, order, t, reason, pid, qty, step:0..3, refund, refundT?}
// Le righe delle API non portano l'id del prodotto: si risale al catalogo per SKU, poi per nome se è unico. Una riga
// che non corrisponde a un prodotto del catalogo resta con pid null: un pid testuale sconosciuto verrebbe sostituito
// dal pannello (IshtarRepairRefs) con un prodotto qualsiasi. Ordini e resi annullati non entrano: il pannello non ha
// quello stato e li conterebbe come incassi o resi aperti.
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-dati.mjs. Restano in inglese, come
// dati dello stato confrontati dalla logica o dai test, method («Cash»…), gli eventi («Order created», «Converted from
// draft …») e il resto in contanti letto dagli eventi.
import { ms, unitoNome, campiCambiati, NonSupportato, unoAllaVolta, tipoErrore } from './motore.mjs';
import { t } from '../lingua/lingua.mjs';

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

// Elenco completo (tutte=1), letto una volta per gli ordini vivi e per gli annullati.
const elencoOrdini = api => ricorda(api, 'elenco-ordini', () => api('/api/m/ordini?tutte=1'));

// Elenco completo e scheda di ogni ordine vivo: solo la scheda ha righe, spedizione, consegna e cronologia.
function commercio(api) {
  return ricorda(api, 'ordini', async () => {
    const [elenco, prodotti] = await Promise.all([elencoOrdini(api), catalogo(api)]);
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

// Righe della scheda → righe del pannello; stesso prodotto e prezzo (per esempio in due aziende) in una riga sola. Una
// riga che non corrisponde a nessun prodotto del catalogo porta con sé il titolo del database: il pannello mostra quello.
const senzaProdotto = (pid, titolo) => (!pid && testo(titolo) ? { titolo: testo(titolo) } : {});
// Righe del server raggruppate come le vuole il pannello, ognuna col suo valore pieno (IVA compresa, prima dello sconto).
function raggruppa(righe = [], risolvi = () => null) {
  const out = [];
  for (const r of righe) {
    const pid = risolvi({ sku: r.sku, titolo: r.titolo });
    const qty = Number(r.quantita) || 0, price = soldi(r.prezzo);
    const pieno = Number.isFinite(r.pieno) ? r.pieno : (Number(r.prezzo) || 0) * qty;
    // `paid`: quanto ha pagato il cliente per tutta la riga (sconti tolti, IVA compresa). Serve ai ricavi per prodotto
    // (vendite.mjs) e ai resi: il prezzo online del database è senza IVA e quello della cassa è prima dello sconto.
    const paid = Number.isFinite(r.pagato) ? r.pagato : null;
    const uguale = pid && out.find(x => x.riga.pid === pid && x.riga.price === price);
    if (uguale) {
      uguale.riga.qty += qty; uguale.pieno += pieno;
      if (paid != null) uguale.riga.paid = (uguale.riga.paid ?? 0) + paid;
    } else out.push({ pieno, riga: { pid, qty, price, ...(paid != null ? { paid } : {}), ...senzaProdotto(pid, r.titolo) } });
  }
  return out;
}
export const righeOrdine = (righe, risolvi) => raggruppa(righe, risolvi).map(x => x.riga);

const cent = v => Math.round((Number(v) || 0) * 100 + 1e-7);

/**
 * Conto dell'ordine come lo ha pagato il cliente: righe − sconto + spedizione = totale, in centesimi interi e sommando ciò
 * che si legge. Parte dalle righe del server con l'IVA, prima (`pieno`) e dopo (`pagato`) lo sconto: i totali di Medusa
 * calano dopo un reso, e il prezzo online è senza IVA. L'arrotondamento finisce nello sconto, se c'è, altrimenti nelle
 * righe, un centesimo alla volta dal resto più alto. Restituisce {lines, discount, shipping}; ogni riga ha il suo prezzo.
 */
export function contoOrdine(righe = [], importi = {}, risolvi = () => null) {
  const gruppi = raggruppa(righe, risolvi), lines = gruppi.map(x => x.riga), pieni = gruppi.map(x => x.pieno);
  const pieno = pieni.reduce((s, x) => s + x, 0);
  const pagato = lines.reduce((s, l, i) => s + (Number.isFinite(l.paid) ? l.paid : pieni[i]), 0);
  const netta = Number(importi.spedizione) || 0, piena = Number.isFinite(importi.spedizione_piena) ? importi.spedizione_piena : netta;
  const totale = cent(pagato + netta), spedizione = cent(piena);
  const sconto = pieno - pagato + piena - netta > 1e-6 ? Math.max(0, cent(pieno) + spedizione - totale) : 0;
  const centesimi = pieni.map(x => Math.floor(x * 100 + 1e-7));
  let resto = totale + sconto - spedizione - centesimi.reduce((s, x) => s + x, 0);
  const ordine = pieni.map((x, i) => [x * 100 - centesimi[i], i]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  for (let k = 0; ordine.length && resto !== 0; k++) { const passo = Math.sign(resto); centesimi[ordine[k % ordine.length]] += passo; resto -= passo; }
  lines.forEach((l, i) => {
    if (!l.qty) return;
    const tondo = soldi(centesimi[i] / 100 / l.qty);
    l.price = cent(tondo * l.qty) === centesimi[i] ? tondo : centesimi[i] / 100 / l.qty;
  });
  return { lines, discount: sconto / 100, shipping: spedizione / 100 };
}

// Denaro del database: pagamenti incassati e rimborsi, con la loro data, e totale corrente dell'ordine. Il conto
// economico (finanza.mjs) lo preferisce alle righe: sono i soldi entrati e usciti davvero.
// Il pannello originale non lo usa.
export const denaroDa = o => ({
  total: soldi(o.importi?.totale ?? o.totale),
  paid: o.pagamenti.filter(p => ms(p.incassato_il)).map(p => ({ amount: soldi(p.importo), t: ms(p.incassato_il) })),
  refunds: o.pagamenti.flatMap(p => (p.rimborsi || []).filter(r => ms(r.quando)).map(r => ({ amount: soldi(r.importo), t: ms(r.quando) }))),
});

// Dove va il pacco, per la distinta (distinta.mjs): il pannello originale non mostra l'indirizzo.
const spedizioneDa = a => (!a?.indirizzo ? {} : {
  ...(testo(a.nome) ? { shipTo: testo(a.nome) } : {}),
  address: [a.azienda, a.indirizzo, a.indirizzo_2, [a.cap, a.citta, a.provincia && `(${testo(a.provincia)})`].filter(Boolean).join(' '), testo(a.paese).toUpperCase(), a.telefono].map(testo).filter(Boolean),
});

// Codice sconto usato (il pannello originale ne prevede uno); con più codici anche quanto ha tolto ognuno.
const codiciDa = o => {
  const codici = (o.codici || []).filter(c => c?.codice);
  return !codici.length ? {} : { code: codici[0].codice, ...(codici.length > 1 ? { codes: codici.map(c => ({ code: c.codice, amount: soldi(c.importo) })) } : {}) };
};

export function ordineDaServer(o, risolvi) {
  const { lines, discount, shipping } = contoOrdine(o.righe, o.importi, risolvi);
  return {
    id: o.id,
    n: Number.isFinite(Number(o.numero)) ? Number(o.numero) : 0,
    t: ms(o.creato_il) ?? 0,
    ...(o.cliente?.id ? { customer: o.cliente.id } : {}),
    channel: CANALI[o.canale] ?? 'online',
    lines,
    // Il pannello calcola il totale come righe − sconto + spedizione (prezzi con IVA inclusa) e toglie da sé il
    // rimborso dei resi: il totale corrente del database, già ridotto dai resi ricevuti, non serve.
    discount,
    ...codiciDa(o),
    shipping,
    pay: pagamentoDa(o.pagamento),
    fulfil: evasioneDa(o.evasione),
    method: metodoDa(o),
    events: eventiDa(o),
    ...(o.nota ? { note: testo(o.nota) } : {}),
    ...(Array.isArray(o.pagamenti) ? { money: denaroDa(o) } : {}),
    ...spedizioneDa(o.indirizzo),
  };
}

export const bozzaDaServer = (b, risolvi = () => null) => ({
  id: `D-${b.numero}`,
  ref: b.id,
  t: ms(b.creata_il) ?? 0,
  ...(b.cliente_id ? { customer: b.cliente_id } : {}),
  lines: (b.righe || []).map(r => {
    const pid = risolvi({ titolo: r.titolo });
    return { pid, qty: Number(r.quantita) || 0, price: soldi(r.prezzo), rid: r.id, ...senzaProdotto(pid, r.titolo) };
  }),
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
    // Dopo l'arrivo: rimessa in vendita o scartata.
    ...(r.destinazione ? { dest: r.destinazione } : {}),
    // Ricevuto il reso, Medusa dice quanto è dovuto al cliente (rimborsabile): il rimborso non lo supera.
    refund: soldi(r.rimborso?.importo ?? (r.fase === 'ricevuto' && Number(r.rimborsabile) > 0 ? Math.min(Number(r.importo) || 0, Number(r.rimborsabile)) : r.importo)),
    // Giorno del rimborso, per il conto economico (moduli/finanza.mjs). Il pannello originale non lo usa e lo lascia com'è.
    ...(ms(r.rimborso?.quando) ? { refundT: ms(r.rimborso.quando) } : {}),
  };
}

// ─── Scritture: aiuti ──────────────────────────────────────────────────────────────────────────────────────────────
const nomeProdotto = (ctx, pid) => ctx.stato?.products?.find(p => p.id === pid)?.name || t('Un prodotto');

// Offerta in vendita per un prodotto del pannello (GET /admin/cassa, solo prodotti pubblicati): stesso prezzo, poi con
// scorte, poi la più economica.
export function offertaPer(prodotti, pid, prezzo) {
  const offerte = ((prodotti || []).find(p => p.id === pid)?.taglie || []).flatMap(tg => tg.offerte || []);
  const voto = o => [Math.abs(Number(o.prezzo) - Number(prezzo)) < 0.005 ? 0 : 1, Number(o.disponibili) > 0 ? 0 : 1, Number(o.prezzo)];
  const confronta = (a, b) => { const x = voto(a), y = voto(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };
  return [...offerte].sort(confronta)[0] ?? null;
}

function offerteRighe(ctx, lines, prodotti, conScorte) {
  return (lines || []).map(l => {
    if (!l.pid) throw new NonSupportato(t('Una riga non è collegata a un prodotto del catalogo.'));
    const offerta = offertaPer(prodotti, l.pid, l.price), nome = nomeProdotto(ctx, l.pid);
    if (!offerta) throw new NonSupportato(t('«{nome}» non è in vendita: pubblicalo nel catalogo con un prezzo, poi riprova.', { nome }));
    if (conScorte && Number(offerta.disponibili) < l.qty) throw new NonSupportato(t('Di «{nome}» restano {n} pezzi disponibili.', { nome, n: Number(offerta.disponibili) || 0 }));
    return { offerta_id: offerta.id, quantita: l.qty };
  });
}

// «€2.50», «2,50 €», «1.234,50» → numero.
export function importoDa(s) {
  let c = /-?\d[\d.,]*/.exec(String(s ?? ''))?.[0] ?? '';
  if (c.includes(',') && c.includes('.')) c = c.lastIndexOf(',') > c.lastIndexOf('.') ? c.replace(/\./g, '').replace(',', '.') : c.replace(/,/g, '');
  else if (c.includes(',')) c = /,\d{1,2}$/.test(c) ? c.replace(',', '.') : c.replace(/,/g, '');
  return Number(c) || 0;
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
  if (!scheda.cliente?.email) throw new NonSupportato(t('Il cliente non ha un’email: aggiungila nella sua scheda, poi crea l’ordine.'));
  return scheda;
}
const senzaIndirizzo = () => new NonSupportato(t('Il cliente non ha un indirizzo di consegna completo: aggiungilo nella sua scheda, poi crea l’ordine.'));

// Nuova vendita della cassa (canale shop) → POST /admin/cassa/vendite.
async function venditaCassa(o, ctx) {
  const cassa = await ctx.api('/api/m/cassa');
  if (cassa.mancanti?.length) throw new NonSupportato(t('La cassa non può ancora vendere: {motivi}', { motivi: cassa.mancanti.join(' ') }));
  const { vendita } = await ctx.api('/api/m/cassa/vendite', 'POST', corpoVendita(o, offerteRighe(ctx, o.lines, cassa.prodotti, true)));
  return vendita.id;
}

// Nuovo ordine (telefono, email, mercato) → bozza e conferma: diventa un ordine vero, da evadere e da incassare.
// Il pannello lo segna già pagato, ma la finestra non chiede il pagamento: nel database resta da incassare.
async function nuovoOrdine(o, ctx) {
  if (!o.customer) throw new NonSupportato(t('Scegli un cliente: nei dati reali un ordine nuovo ne ha bisogno.'));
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
    // L'errore può arrivare a cose fatte: il server collega l'azienda dopo aver trasformato la bozza in ordine, o la risposta si perde.
    // Questa rotta non vede le bozze: se risponde, l'ordine c'è, e un «Invia» ne farebbe un secondo. Solo un 404 dice che non c'è: ogni
    // altro errore lascia il dubbio (null), e allora non si dice che è rimasta la bozza (controllo del 30/12/2026).
    const nato = await ctx.api(`/api/m/ordini/${enc(bozza.id)}`).then(r => !!r?.ordine, x => (x?.stato === 404 ? false : null));
    if (nato) {
      ctx.avviso(t('L’ordine è nel database, ma il server non ha confermato l’ultimo passo: controllalo in Ordini.'));
      return bozza.id;
    }
    // Rifiutata: l'ordine resta fra le modifiche in attesa, quindi la bozza appena creata si toglie. Altrimenti ogni «Invia» ne creava
    // un'altra, e confermandola da Orders › Drafts gli ordini diventavano due. Senza risposta no: l'ordine può esserci già.
    if (tipoErrore(e) === 'rifiuto' && await ctx.api(`/api/m/ordini/bozze/${enc(bozza.id)}`, 'DELETE').then(() => true, () => false)) throw e;
    ctx.avviso(nato === null ? t('Non si sa se l’ordine è nato dalla bozza D-{numero}: controlla in Ordini e in Orders › Drafts.', { numero: bozza.numero })
      : t('L’ordine è rimasto come bozza D-{numero} (Orders › Drafts): {errore}', { numero: bozza.numero, errore: e.message }));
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
  if (!b) throw new NonSupportato(t('La bozza {id} non è più nel database.', { id: idBozza }));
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
    if (!chi) throw new NonSupportato(t('Scegli un cliente prima di trasformare la bozza in ordine.'));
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
  if (i < 0 || j < 0) throw new NonSupportato(t('Una vendita della cassa è già consegnata: la sua evasione non cambia.'));
  if (j > i) return { avanti: j - i };
  if (da === 'packed' && a === 'unfulfilled') return { avanti: 0, riapri: true };
  throw new NonSupportato(t('Un ordine già spedito non torna indietro dal pannello.'));
}

// «Move on» fa un passo da dove l'ordine è davvero (un'azienda può averlo già preparato): il pannello chiede uno stato
// d'arrivo, quindi i passi si contano dallo stato letto ora nel database. Già arrivato o oltre: nessuna chiamata.
export function passiVerso(attuale, voluto, indietro) {
  const i = SCALA.indexOf(attuale), j = SCALA.indexOf(voluto);
  if (indietro) {
    if (attuale === 'unfulfilled') return { avanti: 0 };
    if (attuale !== 'packed') throw new NonSupportato(t('L’ordine è già partito: i colli non si possono più disfare.'));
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
const ORDINE_DERIVATI = ['events', 'lines', 'code', 'codes'];

export const ordini = {
  chiave: 'orders',
  gruppo: 'commercio',
  etichetta: t('ordini'),
  scorte: true,
  derivati: ORDINE_DERIVATI,
  // Un ordine nuovo nasce da preparare: se intanto è stato portato avanti, i passi partono dopo. Il pagamento no: incasserebbe da solo.
  nasce: o => (o.channel === 'online' && o.fulfil !== 'unfulfilled' ? { fulfil: 'unfulfilled' } : {}),
  rileggi: ['customers', 'drafts', 'returns', 'discounts', 'cancelledMoney'],
  async carica(api) {
    const { dettagli, risolvi } = await commercio(api);
    // Il server dà gli ordini dal più recente; il pannello originale li tiene dal più vecchio (aggiunge in fondo e
    // prende l'ultimo come «ultimo ordine» del cliente).
    return dettagli.map(o => ordineDaServer(o, risolvi)).sort((a, b) => a.t - b.t);
  },
  async crea(o, ctx) {
    const esistente = await giaCreato(o, ctx);
    if (esistente) return esistente;
    const bozza = bozzaConvertita(o);
    return scrivendo(() => {
      if (bozza) return convertiBozza(o, bozza, ctx);
      if (o.channel === 'shop') return venditaCassa(o, ctx);
      if (o.channel === 'online') return nuovoOrdine(o, ctx);
      throw new NonSupportato(t('Gli ordini all’ingrosso nascono dalle trattative, non da qui.'));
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
      else if (!daReso) throw new NonSupportato(t('Un pagamento già registrato non si cambia dal pannello.'));
    }
    if (cambiati.includes('fulfil')) evasione = passiEvasione(prima.fulfil, dopo.fulfil);
    if (cambiati.some(k => !['pay', 'fulfil', ...ORDINE_DERIVATI].includes(k))) throw new NonSupportato(t('Questa modifica dell’ordine non si può salvare nei dati reali.'));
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
    unoAllaVolta(ctx, 'orders', t('ordini'));
    await scrivendo(() => ctx.api(o.channel === 'shop' ? `/api/m/cassa/vendite/${enc(o.id)}/annulla` : `/api/m/ordini/${enc(o.id)}/annulla`, 'POST', {}));
  },
};

// Ordini annullati con denaro mosso (T12, D14). Medusa, annullando, rimborsa i pagamenti incassati: l'incasso e il
// rimborso restano veri e contano nel conto economico (finanza.mjs), nel loro giorno. Non sono ordini del pannello:
// stanno in una chiave a parte (mai in stato.orders, che le pagine contano come vendite), si leggono e basta (nessuna
// creazione, modifica o eliminazione) e non hanno una copia demo (moduli.js › imposta li toglie tornando alla demo).
// Si apre la scheda solo degli annullati il cui elenco dice che del denaro è passato.
const CON_DENARO = ['captured', 'partially_captured', ...RIMBORSATI];
export const annullati = {
  chiave: 'cancelledMoney',
  etichetta: t('ordini annullati'),
  soloReale: true,
  async carica(api) {
    const elenco = await elencoOrdini(api);
    const scelti = (elenco.ordini || []).filter(o => o.annullato && CON_DENARO.includes(o.pagamento));
    const dettagli = (await aGruppi(scelti, 4, async o => (await api(`/api/m/ordini/${enc(o.id)}`)).ordine)).filter(Boolean);
    return dettagli.filter(o => Array.isArray(o.pagamenti)).map(o => ({ id: o.id, money: denaroDa(o) }));
  },
};

export const bozze = {
  chiave: 'drafts',
  gruppo: 'commercio',
  etichetta: t('bozze'),
  rileggi: ['orders'],
  async carica(api) {
    const [{ bozze: elenco = [] }, prodotti] = await Promise.all([api('/api/m/ordini/bozze'), catalogo(api)]);
    const risolvi = risolutore(prodotti);
    return elenco.map(b => bozzaDaServer(b, risolvi));
  },
  async aggiorna(prima, dopo) {
    if (campiCambiati(prima, dopo).some(k => k !== 'lines')) throw new NonSupportato(t('Le bozze si modificano trasformandole in ordine.'));
  },
  // Una bozza trasformata in ordine sparisce dal pannello: la conferma la fa l'adattatore degli ordini. È una conseguenza
  // dell'ordine, non una decisione a sé: fra le modifiche in attesa c'è solo l'ordine (con due righe, inviare prima quella
  // della bozza la eliminava e l'ordine non si poteva più fare). Ogni altra bozza tolta si elimina dal database; il server
  // rifiuta ciò che nel frattempo è già diventato un ordine.
  conseguenza: (x, stato) => (stato?.orders || []).some(o => bozzaConvertita(o) === x.id),
  async elimina(x, ctx) {
    if (bozze.conseguenza(x, ctx.stato)) return;
    await scrivendo(() => ctx.api(`/api/m/ordini/bozze/${enc(x.ref)}`, 'DELETE'));
  },
};

const AZIONI_RESO = ['approva', 'ricevi', 'rimborsa'];

export const resi = {
  chiave: 'returns',
  gruppo: 'commercio',
  etichetta: t('resi'),
  scorte: true,
  rileggi: ['orders'],
  async carica(api) {
    const [{ resi: elenco = [] }, mappe] = await Promise.all([api('/api/m/ordini/resi?vista=tutti'), commercio(api)]);
    return elenco.filter(r => r.fase !== 'annullato').map(r => resoDaServer(r, mappe));
  },
  // Un reso nuovo (pulsante «Crea reso» della scheda ordine, azioni-ordine.js) si apre sull'ordine e sulla riga scelta
  // (rid); senza riga indicata, sulla prima riga del prodotto. Per una vendita della cassa (`dest`) nasce già ricevuto.
  async crea(x, ctx) {
    if (!x.order || !x.pid) throw new NonSupportato(t('Scegli l’ordine e il prodotto del reso.'));
    const [{ ordine }, prodotti] = await Promise.all([ctx.api(`/api/m/ordini/${enc(x.order)}`), prodottiCatalogo(ctx.api)]);
    const risolvi = risolutore(prodotti);
    const riga = x.rid
      ? (ordine.righe || []).find(r => r.id === x.rid)
      : (ordine.righe || []).find(r => risolvi({ sku: r.sku, titolo: r.titolo }) === x.pid);
    if (!riga) throw new NonSupportato(t('Questo prodotto non è nell’ordine.'));
    const parte = (ordine.richieste || []).find(q => (q.righe || []).some(r => r.id === riga.id))?.ordine_id ?? ordine.ordini?.[0]?.id ?? ordine.id;
    const corpo = { ordine_id: parte, righe: [{ id: riga.id, quantita: Math.max(1, Number(x.qty) || 1) }], ...(testo(x.reason) ? { nota: testo(x.reason).slice(0, 500) } : {}), ...(x.dest ? { destinazione: x.dest } : {}) };
    return (await scrivendo(() => ctx.api('/api/m/ordini/resi', 'POST', corpo))).id;
  },
  // Approve, Mark received, Refund: un passo per volta; all'arrivo parte la destinazione scelta, al rimborso l'importo
  // confermato nella finestra.
  async aggiorna(prima, dopo, ctx) {
    const cambiati = campiCambiati(prima, dopo);
    if (cambiati.some(k => !['step', 'pid', 'dest'].includes(k)) || (cambiati.includes('dest') && !(prima.step < 2 && dopo.step >= 2))) throw new NonSupportato(t('Questa modifica del reso non si può salvare nei dati reali.'));
    if (!cambiati.includes('step')) return;
    if (!(dopo.step > prima.step) || dopo.step > 3) throw new NonSupportato(t('Un reso non torna alla fase precedente.'));
    await scrivendo(async () => {
      for (let s = prima.step; s < dopo.step; s++) {
        const azione = AZIONI_RESO[s];
        await ctx.api(`/api/m/ordini/resi/${enc(prima.ref)}/${azione}`, 'POST', azione === 'rimborsa' ? { importo: soldi(dopo.refund) } : azione === 'ricevi' ? { destinazione: dopo.dest === 'scarta' ? 'scarta' : 'rimetti' } : {});
      }
    });
  },
  // Nessuna pagina toglie resi: uno che sparisce si annulla (solo se non è ancora ricevuto), uno alla volta.
  async elimina(x, ctx) {
    unoAllaVolta(ctx, 'returns', t('resi'));
    await scrivendo(() => ctx.api(`/api/m/ordini/resi/${enc(x.ref)}/annulla`, 'POST', {}));
  },
};
