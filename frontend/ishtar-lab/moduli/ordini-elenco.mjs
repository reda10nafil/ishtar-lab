// Orders › All orders come nel riferimento (ticket 11, passaggio A, 22/12/2026), senza DOM né rete
// (verifiche/moduli-ordini-elenco.test.mjs). Lo usa il bundle degli ordini, riscritto con tools/bundle-t11.mjs: filtro del
// periodo (7 / 30 / 90 giorni / sempre, predefinito 30), chip di stato con «Aperti» e «Con reso», ricerca per numero,
// cliente o prodotto, ordinamento, riga «N ordini · X trattenuti», paginazione 10 / 25 / 50 con i numeri di pagina.
// Il numero dell'ordine è `n` (nei dati reali il numero del database, nella demo uguale all'id); l'id resta solo negli
// indirizzi e nelle chiamate.
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-board.mjs. Le costanti si
// calcolano all'import: la lingua resta la stessa per tutta la visita.
import { t, tr } from '../lingua/lingua.mjs';

const GIORNO = 864e5;
const soldi = v => Math.round((Number(v) || 0) * 100) / 100 || 0;

export const PERIODI = [
  { id: '7', giorni: 7, etichetta: t('Ultimi 7 giorni') },
  { id: '30', giorni: 30, etichetta: t('Ultimi 30 giorni') },
  { id: '90', giorni: 90, etichetta: t('Ultimi 90 giorni') },
  { id: 'tutti', giorni: 0, etichetta: t('Sempre') },
];
export const PERIODO_PREDEFINITO = '30';
export const PER_PAGINA = [10, 25, 50];
export const PER_PAGINA_PREDEFINITO = 25;

// Un ordine con la data dopo l'ora del pannello (ordini all'ingrosso della demo) resta dentro ogni periodo.
export function nelPeriodo(o, periodo, ora) {
  const p = PERIODI.find(x => x.id === String(periodo));
  if (!p || !p.giorni) return true;
  return (Number(o?.t) || 0) >= (Number(ora) || 0) - p.giorni * GIORNO;
}

export const numeroOrdine = o => String(o?.n || o?.id || '');

// Filtro di partenza lasciato da un'altra pagina (ticket 11, passaggio B: «e altri N» degli spediti e dei consegnati
// nella Packing board). Si legge una volta sola e si cancella; valori sconosciuti → nessun filtro.
export const CHIAVE_FILTRO = 'ishtar:ordini-filtro';
export function prendiFiltro(archivio = globalThis.sessionStorage) {
  let grezzo = null;
  try { grezzo = archivio?.getItem(CHIAVE_FILTRO); archivio?.removeItem(CHIAVE_FILTRO); } catch { return {}; }
  let v = {};
  try { v = JSON.parse(grezzo || '{}') || {}; } catch { return {}; }
  return {
    ...(CHIP.some(c => c.id === v.chip) ? { chip: v.chip } : {}),
    ...(PERIODI.some(p => p.id === String(v.periodo)) ? { periodo: String(v.periodo) } : {}),
  };
}

const SPEDITI = ['shipped', 'delivered', 'collected'];
// Chip di stato. «Aperti» come nel riferimento: ordini ancora da finire (da incassare, da preparare o preparati),
// rimborsati esclusi. «Con reso»: ordini con un reso, a qualsiasi fase.
export const CHIP = [
  { id: 'all', etichetta: tr('All'), prova: () => true },
  { id: 'open', etichetta: t('Aperti'), prova: o => o.pay !== 'refunded' && (o.pay === 'pending' || !SPEDITI.includes(o.fulfil)) },
  { id: 'topack', etichetta: t('Da preparare'), prova: o => o.fulfil === 'unfulfilled' },
  { id: 'packed', etichetta: t('Preparati'), prova: o => o.fulfil === 'packed' },
  { id: 'shipped', etichetta: t('Spediti'), prova: o => o.fulfil === 'shipped' },
  { id: 'done', etichetta: t('Consegnati'), prova: o => o.fulfil === 'delivered' || o.fulfil === 'collected' },
  { id: 'pending', etichetta: t('Non pagati'), prova: o => o.pay === 'pending' },
  { id: 'refunded', etichetta: t('Rimborsati'), prova: o => o.pay === 'refunded' },
  { id: 'returns', etichetta: t('Con reso'), prova: (o, resi) => resi.some(r => String(r?.order) === String(o.id)) },
];

// Ricerca: numero (anche con «#»), nome del cliente, nome di un prodotto.
export function corrisponde(o, testo, { cliente = () => null, prodotto = () => null } = {}) {
  const q = String(testo ?? '').trim().toLowerCase().replace(/^#/, '');
  if (!q) return true;
  if (numeroOrdine(o).toLowerCase().includes(q)) return true;
  if (String(cliente(o)?.name ?? '').toLowerCase().includes(q)) return true;
  return (o.lines || []).some(l => String(prodotto(l.pid)?.name ?? '').toLowerCase().includes(q));
}

// Elenco della tabella. `base` sono gli ordini del canale e del periodo: su quelli si contano i chip (come prima il
// canale), la ricerca restringe solo le righe.
export function elencoOrdini(ordini = [], {
  chip = 'all', canale = 'all', periodo = PERIODO_PREDEFINITO, cerca = '', ordina = { k: 'date', dir: -1 },
  ora = Date.now(), resi = [], cliente = () => null, prodotto = () => null, totale = () => 0,
} = {}) {
  const base = ordini.filter(o => (canale === 'all' || o.channel === canale) && nelPeriodo(o, periodo, ora));
  const prova = (CHIP.find(c => c.id === chip) ?? CHIP[0]).prova;
  const chiave = ordina.k === 'total' ? totale : ordina.k === 'customer' ? (o => String(cliente(o)?.name ?? '￿').toLowerCase()) : (o => Number(o.t) || 0);
  const righe = base.filter(o => prova(o, resi) && corrisponde(o, cerca, { cliente, prodotto }))
    .sort((a, b) => { const x = chiave(a), y = chiave(b); return (x < y ? -1 : x > y ? 1 : 0) * (ordina.dir || -1); });
  const conteggi = Object.fromEntries(CHIP.map(c => [c.id, base.filter(o => c.prova(o, resi)).length]));
  return { base, righe, conteggi };
}

// Rimborsato su un ordine: i rimborsi del database se ci sono, altrimenti i resi rimborsati, altrimenti tutto il totale
// se l'ordine è segnato rimborsato.
export function rimborsatoDi(o, resi = [], totale = () => 0) {
  const dalDb = o?.money?.refunds;
  if (Array.isArray(dalDb) && dalDb.length) return soldi(dalDb.reduce((s, r) => s + (Number(r?.amount) || 0), 0));
  const daiResi = resi.filter(r => String(r?.order) === String(o?.id) && r.step === 3).reduce((s, r) => s + (Number(r.refund) || 0), 0);
  if (daiResi) return soldi(daiResi);
  return o?.pay === 'refunded' ? soldi(totale(o)) : 0;
}

// «Trattenuto»: quanto resta al negozio degli ordini elencati, tolti i rimborsi (gli ordini annullati non sono nel pannello).
export const trattenuto = (righe = [], resi = [], totale = () => 0) =>
  soldi(righe.reduce((s, o) => s + Math.max(0, (Number(totale(o)) || 0) - rimborsatoDi(o, resi, totale)), 0));

// Scheda dell'ordine: i rimborsi, sotto il totale, e quanto resta. Una voce per ogni reso rimborsato; con i dati reali quello
// che risulta rimborsato in più, senza un reso, è una voce senza numero.
export function rimborsiOrdine(o, resi = [], totale = 0) {
  const voci = resi.filter(r => String(r.order) === String(o.id) && r.step === 3 && r.refund > 0).map(r => ({ id: r.id, importo: soldi(r.refund) }));
  const deiResi = soldi(voci.reduce((s, v) => s + v.importo, 0));
  const inTutto = Math.max(deiResi, rimborsatoDi(o, resi, () => totale));
  if (inTutto > deiResi) voci.push({ id: null, importo: soldi(inTutto - deiResi) });
  return { voci, resta: soldi(Math.max(0, totale - inTutto)) };
}

// Pagine: la pagina chiesta riportata nei limiti; numeri con «…» dove ne mancano (1 … 4 5 6 … 44).
export function pagine(totale, perPagina = PER_PAGINA_PREDEFINITO, pagina = 1) {
  const quante = Math.max(1, Math.ceil((Number(totale) || 0) / perPagina));
  const p = Math.min(Math.max(1, Math.floor(Number(pagina) || 1)), quante);
  const da = Math.min(totale, (p - 1) * perPagina), a = Math.min(totale, da + perPagina);
  const scelti = [...new Set([1, p - 1, p, p + 1, quante])].filter(n => n >= 1 && n <= quante).sort((x, y) => x - y);
  const numeri = [];
  scelti.forEach((n, i) => { if (i && n - scelti[i - 1] > 1) numeri.push('…'); numeri.push(n); });
  return { pagina: p, quante, da, a, numeri };
}

// Testi della pagina (stessa forma nelle due lingue: numeri e importi già formattati da chi chiama).
export const contaOrdini = (n, testoN = String(n)) => (n === 1 ? t('{n} ordine', { n: testoN }) : t('{n} ordini', { n: testoN }));
export const TESTI = {
  periodo: t('Periodo'),
  trattenuti: importo => t('{importo} trattenuti', { importo }),
  esclusi: t('rimborsi e annulli esclusi'),
  intervallo: (da, a, n) => t('{da}–{a} di {n}', { da, a, n }),
  mostra: t('Mostra'),
  perPagina: t('Ordini per pagina'),
  precedente: t('Pagina precedente'),
  successiva: t('Pagina successiva'),
  vaiPagina: n => t('Pagina {n}', { n }),
  annullaSelezione: t('Annulla selezione'),
  selezionati: n => (n === 1 ? t('{n} selezionato', { n }) : t('{n} selezionati', { n })),
  stato: t('Stato'),
};
