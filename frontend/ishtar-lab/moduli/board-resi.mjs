// Board dei resi, dal cliente al magazzino, senza DOM né rete (verifiche/moduli-board-resi.test.mjs).
//
// Le colonne sono le fasi dei resi del pannello (stato.returns[].step, 0–3), le stesse della pagina Resi e delle rotte
// /admin/ordini/resi: richiesto, approvato (pacco in viaggio; mai per una vendita della cassa, che nasce ricevuta), ricevuto, rimborsato. Un reso va solo
// avanti, un passo per volta; il passo lo fa la funzione originale della pagina Resi (scorte al ricevimento, conferma
// dell'importo al rimborso, ordine segnato rimborsato), che nei dati reali salva l'adattatore dei resi (ordini.mjs).
// Annullare (fase «annullato» del database) si può solo prima che il pacco arrivi.
import { inizialiDi, tintaDi, etaBreve } from './board-ordini.mjs';
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-board.mjs.
import { t } from '../lingua/lingua.mjs';

export const COLONNE_RESI = [
  { id: 'richiesto', titolo: t('Richiesti'), vuota: t('Nessuna richiesta da approvare'), icona: 'receipt' },
  { id: 'approvato', titolo: t('In viaggio'), vuota: t('Nessun pacco in arrivo'), icona: 'truck' },
  { id: 'ricevuto', titolo: t('Ricevuti'), vuota: t('Nessun reso da rimborsare'), icona: 'box' },
  { id: 'rimborsato', titolo: t('Rimborsati'), vuota: t('Nessun rimborso recente'), icona: 'cash' },
];
const SCALA = COLONNE_RESI.map(c => c.id);
const AZIONE = [t('Approva'), t('Segna ricevuto'), t('Rimborsa'), ''];

const soldi = v => Math.round((Number(v) || 0) * 100) / 100 || 0;
export const faseDi = step => SCALA[step] ?? null;
const passoDi = r => (Number.isInteger(r?.step) ? r.step : -1);

export function colonneResi(resi = [], { ora = Date.now(), giorniRimborsati = 30, maxRimborsati = 12, ordini = [], clienti = [], prodotti = [] } = {}) {
  const limite = ora - giorniRimborsati * 864e5;
  return COLONNE_RESI.map((col, step) => {
    let dentro = resi.filter(r => passoDi(r) === step);
    if (col.id === 'rimborsato') dentro = dentro.filter(r => (Number(r.t) || 0) >= limite);
    // Chi aspetta da più tempo in cima; tra i rimborsati il più recente.
    dentro = [...dentro].sort((a, b) => col.id === 'rimborsato' ? (b.t - a.t) : (a.t - b.t));
    const visibili = col.id === 'rimborsato' ? dentro.slice(0, maxRimborsati) : dentro;
    return {
      ...col,
      conteggio: dentro.length,
      valore: soldi(dentro.reduce((s, r) => s + (Number(r.refund) || 0), 0)),
      nascosti: dentro.length - visibili.length,
      schede: visibili.map(r => schedaReso(r, { ora, ordini, clienti, prodotti })),
    };
  });
}

export function mossaReso(r, verso) {
  const i = passoDi(r), j = SCALA.indexOf(verso);
  if (i < 0 || i > 3) return { ok: false, motivo: t('Reso sconosciuto.') };
  if (j < 0) return { ok: false, motivo: t('Colonna sconosciuta.') };
  if (i === j) return { ok: false, motivo: '' };
  if (j === i + 1) return { ok: true, conferma: verso === 'rimborsato' };
  if (j > i) return { ok: false, motivo: t('Un passo alla volta: prima la colonna successiva.') };
  return { ok: false, motivo: t('Un reso non torna alla fase precedente.') };
}

export const annullabile = r => passoDi(r) === 0 || passoDi(r) === 1;

export function schedaReso(r, { ora = Date.now(), ordini = [], clienti = [], prodotti = [] } = {}) {
  const o = ordini.find(x => String(x.id) === String(r.order));
  const c = o ? clienti.find(x => String(x.id) === String(o.customer)) : null;
  const step = passoDi(r);
  return {
    id: r.id,
    colonna: faseDi(step),
    numero: String(r.id),
    ordine: o ? `#${o.n || o.id}` : '',
    cliente: c?.name || t('Cliente senza nome'),
    iniziali: inizialiDi(c?.name),
    tinta: tintaDi(o?.customer ?? r.order),
    prodotto: prodotti.find(p => String(p.id) === String(r.pid))?.name || t('Prodotto'),
    quantita: Number(r.qty) || 0,
    motivo: String(r.reason ?? '').trim(),
    importo: soldi(r.refund),
    azione: AZIONE[step] ?? '',
    eta: etaBreve(r.t, ora),
  };
}
