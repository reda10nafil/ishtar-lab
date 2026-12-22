// Packing board degli ordini, senza DOM né rete (verifiche/moduli-board-ordini.test.mjs).
//
// Le colonne sono gli stati di evasione del pannello (stato.orders[].fulfil). Spostare una scheda cambia solo `fulfil`
// nello stato del pannello: nei dati reali lo salva l'adattatore degli ordini (ordini.mjs, «Move on» = /avanza, ritorno
// da preparato = /riapri), con le stesse regole qui sotto. Le vendite della cassa (ritirate al banco) restano fuori.
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-board.mjs. I valori di `events`
// (EVENTO) sono dati dello stato e restano in inglese come quelli del pannello.
import { t } from '../lingua/lingua.mjs';

export const COLONNE_ORDINI = [
  { id: 'unfulfilled', titolo: t('Da preparare'), vuota: t('Nessun ordine da preparare'), icona: 'box' },
  { id: 'packed', titolo: t('Preparati'), vuota: t('Trascina qui gli ordini pronti'), icona: 'bag' },
  { id: 'shipped', titolo: t('Spediti'), vuota: t('Nessun ordine in viaggio'), icona: 'truck' },
  { id: 'delivered', titolo: t('Consegnati'), vuota: t('Nessuna consegna recente'), icona: 'check' },
];
const SCALA = COLONNE_ORDINI.map(c => c.id);
const EVENTO = { packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', unfulfilled: 'Back to packing' };
const CANALE = { online: t('Online'), wholesale: t('Ingrosso'), shop: t('Cassa') };

const soldi = v => Math.round((Number(v) || 0) * 100) / 100 || 0;
export const totaleDi = o => soldi((o.lines || []).reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.price) || 0), 0) - (Number(o.discount) || 0) + (Number(o.shipping) || 0));
const ultimoMovimento = o => Math.max(Number(o.t) || 0, ...(o.events || []).map(e => Number(e?.t) || 0));

export const inBoard = o => Boolean(o) && o.channel !== 'shop' && SCALA.includes(o.fulfil);

// Colonne pronte da disegnare. «Da preparare» e «Preparati» mettono in cima il più vecchio (si prepara in ordine
// d'arrivo); «Spediti» e «Consegnati» il movimento più recente. I consegnati sono solo quelli degli ultimi giorni.
export function colonneOrdini(ordini = [], { ora = Date.now(), giorniConsegnati = 14, maxConsegnati = 12, clienti = [] } = {}) {
  const limite = ora - giorniConsegnati * 864e5;
  return COLONNE_ORDINI.map(col => {
    let dentro = ordini.filter(o => inBoard(o) && o.fulfil === col.id);
    if (col.id === 'delivered') dentro = dentro.filter(o => ultimoMovimento(o) >= limite);
    const vecchiPrima = col.id === 'unfulfilled' || col.id === 'packed';
    dentro.sort((a, b) => vecchiPrima ? (a.t - b.t) : (ultimoMovimento(b) - ultimoMovimento(a)));
    const visibili = col.id === 'delivered' ? dentro.slice(0, maxConsegnati) : dentro;
    return {
      ...col,
      conteggio: dentro.length,
      valore: soldi(dentro.reduce((s, o) => s + totaleDi(o), 0)),
      nascosti: dentro.length - visibili.length,
      schede: visibili.map(o => schedaOrdine(o, { clienti, ora })),
    };
  });
}

// Uno spostamento è ammesso se fa un passo avanti, oppure riporta un ordine preparato tra quelli da preparare (colli
// disfatti). Spedire non si annulla dal pannello: chiede conferma.
export function mossaOrdine(o, verso) {
  if (!inBoard(o)) return { ok: false, motivo: t('Questo ordine non passa dalla preparazione.') };
  const i = SCALA.indexOf(o.fulfil), j = SCALA.indexOf(verso);
  if (j < 0) return { ok: false, motivo: t('Colonna sconosciuta.') };
  if (i === j) return { ok: false, motivo: '' };
  if (j === i + 1) return { ok: true, conferma: verso === 'shipped' };
  if (o.fulfil === 'packed' && verso === 'unfulfilled') return { ok: true, conferma: false };
  if (j > i) return { ok: false, motivo: t('Un passo alla volta: prima la colonna successiva.') };
  return { ok: false, motivo: SCALA.indexOf('shipped') <= i ? t('Un ordine già spedito non torna indietro.') : t('Questo spostamento non è possibile.') };
}

// Elenco nuovo con l'ordine spostato; mossa non ammessa → lo stesso elenco.
export function conPasso(ordini = [], id, verso, ora = Date.now()) {
  const o = ordini.find(x => String(x?.id) === String(id));
  if (!o || !mossaOrdine(o, verso).ok) return ordini;
  const nuovo = { ...o, fulfil: verso, events: [...(o.events || []), { t: ora, what: EVENTO[verso] }] };
  return ordini.map(x => (x === o ? nuovo : x));
}

export function inizialiDi(nome) {
  const parti = String(nome ?? '').trim().split(/[\s&]+/).filter(Boolean);
  return parti.length ? parti.slice(0, 2).map(p => p[0].toUpperCase()).join('') : '?';
}

// Tinta 1–6 del pannello (--t1…--t6), stabile per lo stesso cliente.
export function tintaDi(chiave) {
  let h = 0;
  for (const c of String(chiave ?? '')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (h % 6) + 1;
}

export function etaBreve(ts, ora = Date.now()) {
  const s = Math.max(0, (ora - (Number(ts) || 0)) / 1000);
  if (s < 60) return t('ora');
  if (s < 3600) return t('{n} min fa', { n: Math.floor(s / 60) });
  if (s < 86400) return t('{n} h fa', { n: Math.floor(s / 3600) });
  return t('{n} g fa', { n: Math.floor(s / 86400) });
}

export function schedaOrdine(o, { clienti = [], ora = Date.now() } = {}) {
  const c = clienti.find(x => String(x.id) === String(o.customer));
  const cliente = c?.name || t('Cliente senza nome');
  return {
    id: o.id,
    colonna: o.fulfil,
    numero: `#${o.n || o.id}`,
    cliente,
    luogo: c?.city || '',
    iniziali: inizialiDi(c?.name),
    tinta: tintaDi(o.customer ?? o.id),
    articoli: (o.lines || []).reduce((s, l) => s + (Number(l.qty) || 0), 0),
    totale: totaleDi(o),
    canale: CANALE[o.channel] ?? CANALE.online,
    nonPagato: o.pay === 'pending',
    eta: etaBreve(o.t, ora),
  };
}
