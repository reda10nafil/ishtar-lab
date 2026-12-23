// Pulsanti «Annulla ordine» e «Crea reso» della scheda ordine, senza DOM né rete (verifiche/moduli-azioni-ordine.test.mjs).
//
// Il pannello originale non annulla ordini e non crea resi: i pulsanti li aggiunge azioni-ordine.js nel piè della scheda.
// Quando compaiono lo decide la scheda letta ora dal server (/api/m/ordini/:id), non lo stato del pannello: un ordine
// preparato in parte nel pannello risulta «unfulfilled», ma il server non lo annulla più. Le azioni passano cambiando lo
// stato del pannello: togliere l'ordine lo annulla e aggiungere un reso lo crea (adattatori in ordini.mjs).
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-board.mjs.
import { t } from '../lingua/lingua.mjs';

// Resi che impediscono di aprirne un altro sullo stesso ordine (resi.ts, `aperto`); il pannello ne mostra uno per ordine.
const FASI_APERTE = ['richiesto', 'approvato', 'ricevuto'];
const intero = v => Number(v) || 0;
const soldi = v => Math.round((Number(v) || 0) * 100) / 100 || 0;

// Quanto ha pagato il cliente per un pezzo (sconto tolto, IVA compresa): è ciò che il server rimborsa. Non arrotondato: si
// arrotonda il totale del reso.
const pagatoAPezzo = r => (Number.isFinite(r.pagato) && intero(r.quantita) > 0 ? r.pagato / intero(r.quantita) : soldi(r.prezzo));

// Righe che si possono rendere: quanti pezzi lo dice il server (`rendibili`: spediti, o usciti dal banco per una vendita
// della cassa, meno quelli già in reso o rientrati), e collegate a un prodotto del catalogo (l'adattatore dei resi lo richiede).
export function righeRendibili(scheda, risolvi = () => null) {
  const out = [];
  for (const r of scheda?.righe || []) {
    const max = intero(r.rendibili);
    const pid = risolvi({ sku: r.sku, titolo: r.titolo });
    if (max > 0 && pid) out.push({ rid: r.id, pid, titolo: String(r.titolo ?? ''), max, prezzo: pagatoAPezzo(r) });
  }
  return out;
}

// Pulsanti da mostrare. La vendita della cassa ha il suo annullo (rimette le scorte) e il server lo accetta finché non è
// già annullata e non ha resi: la sua `azioni.annulla` è falsa perché la merce è già uscita dal banco.
export function azioniOrdine({ scheda, ordine, risolvi } = {}) {
  if (!scheda || scheda.annullato) return { annulla: false, reso: [], resoAperto: false };
  const cassa = scheda.canale === 'cassa' || ordine?.channel === 'shop';
  const resoAperto = (scheda.resi || []).some(r => FASI_APERTE.includes(r.fase));
  return {
    annulla: cassa ? !(scheda.resi || []).some(r => r.fase !== 'annullato') : Boolean(scheda.azioni?.annulla),
    reso: resoAperto ? [] : righeRendibili(scheda, risolvi),
    resoAperto,
  };
}

// Elenco degli ordini senza quello annullato: un elenco nuovo, l'originale non cambia.
export const senzaOrdine = (ordini = [], id) => ordini.filter(o => String(o?.id) !== String(id));

// Dove va il pezzo rientrato (campo `dest` del reso, `destinazione` sul server): di nuovo in vendita, o scartato. Un pezzo
// difettoso parte da «scarta», gli altri da «rimetti»; sceglie sempre la persona.
export const DESTINAZIONI = [
  { id: 'rimetti', etichetta: t('Rimetti in vendita') },
  { id: 'scarta', etichetta: t('Scarta') },
];
export const destinazioneProposta = motivo => (motivo === 'difetto' ? 'scarta' : 'rimetti');

// Reso nella forma del pannello (ordini.mjs, «returns»), più la riga scelta (rid) per l'adattatore. Controlla la quantità
// prima di toccare lo stato. Al banco il pezzo è già in negozio: il reso nasce ricevuto, con la sua destinazione.
export function nuovoReso({ ordine, riga, quantita, motivo, ora, id, dest = 'rimetti' }) {
  if (!riga?.rid || !riga.pid) throw new Error(t('Scegli il prodotto da rendere.'));
  const qty = Number(quantita);
  if (!Number.isInteger(qty) || qty < 1 || qty > riga.max) throw new Error(t('Indica una quantità da 1 a {max}.', { max: riga.max }));
  return {
    id, order: ordine.id, t: ora, reason: String(motivo ?? '').trim().slice(0, 500),
    pid: riga.pid, qty, step: ordine.channel === 'shop' ? 2 : 0, refund: soldi(qty * riga.prezzo), rid: riga.rid,
    ...(ordine.channel === 'shop' ? { dest } : {}),
  };
}

// Totale come lo mostra la scheda del pannello: righe − sconto + spedizione, con l'IVA (contoOrdine di ordini.mjs).
export const totaleOrdine = (o = {}) =>
  soldi((o.lines || []).reduce((s, l) => s + intero(l.qty) * (Number(l.price) || 0), 0) - (Number(o.discount) || 0) + (Number(o.shipping) || 0));

// Titolo della scheda ordine del pannello («Order #<id>», in italiano «Ordine #<id>» dallo strato delle lingue) → id
// dell'ordine nello stato.
export function idOrdineDaTitolo(titolo) {
  const m = /^(?:Order|Ordine) #(.+)$/.exec(String(titolo ?? '').trim());
  return m ? m[1].trim() : null;
}

// Firma della copia del server di un ordine e dei suoi resi: quando cambia (salvataggio e rilettura conclusi) i
// pulsanti si ricalcolano dalla scheda del server. Le modifiche del pannello non ancora salvate non la cambiano.
export function firmaOrdine(server, id) {
  const ordine = (server?.get?.('orders') || []).find(o => String(o?.id) === String(id)) ?? null;
  const suoiResi = (server?.get?.('returns') || []).filter(r => String(r?.order) === String(id));
  return JSON.stringify([ordine, suoiResi]);
}

// «Avvia un reso» dalla pagina Resi (ticket 11, passaggio C): ordini da cui si può partire, dal più recente. Ordini già
// spediti o consegnati e vendite della cassa (ticket 23), senza un reso ancora aperto e con almeno un pezzo non ancora reso. Nei dati reali decide poi la scheda del server (righeRendibili).
const SPEDITI = ['shipped', 'delivered', 'collected'];
const giaResi = (resi, ordine, pid) => resi
  .filter(r => String(r?.order) === String(ordine) && String(r?.pid) === String(pid))
  .reduce((s, r) => s + intero(r.qty), 0);

export function ordiniRendibili(ordini = [], resi = []) {
  return ordini
    .filter(o => o && SPEDITI.includes(o.fulfil))
    .filter(o => !resi.some(r => String(r?.order) === String(o.id) && intero(r.step) < 3))
    .filter(o => (o.lines || []).some(l => intero(l.qty) - giaResi(resi, o.id, l.pid) > 0))
    .sort((a, b) => intero(b.t) - intero(a.t));
}

// Ordine scritto nel campo: «#4321», «4321» o l'id. Solo tra quelli che si possono rendere.
export function cercaOrdine(ordini = [], testo = '') {
  const q = String(testo ?? '').trim().replace(/^#/, '').trim().toLowerCase();
  if (!q) return null;
  return ordini.find(o => String(o.n ?? '').toLowerCase() === q || String(o.id).toLowerCase() === q) ?? null;
}

// Righe da rendere con i dati della demo (niente server): quantità dell'ordine meno quella già in un reso.
export function righeDemo(ordine, resi = [], nome = () => '') {
  return (ordine?.lines || [])
    .map(l => ({ rid: String(l.pid), pid: l.pid, titolo: String(nome(l.pid) || l.pid), max: intero(l.qty) - giaResi(resi, ordine.id, l.pid), prezzo: soldi(l.price) }))
    .filter(r => r.max > 0);
}

// Numero del reso nuovo nella demo: dopo il più alto «R-n».
export function prossimoIdReso(resi = []) {
  const numeri = resi.map(r => Number(/^R-(\d+)$/.exec(String(r?.id ?? ''))?.[1])).filter(Number.isFinite);
  return `R-${Math.max(0, ...numeri) + 1}`;
}
