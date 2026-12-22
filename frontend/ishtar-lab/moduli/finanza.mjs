// Conto economico del pannello (Analytics › Finance): funzioni pure sullo stato, senza rete.
// Legge stato.orders (ordini vivi: gli annullati non ci sono), stato.returns e stato.expenses (moduli/spese.mjs).
// Regole (test in verifiche/moduli-finanza.test.mjs):
// - ogni importo si somma in centesimi interi e torna in euro solo alla fine;
// - un ordine letto dal database ha `money` (ordini.mjs): valgono i suoi incassi e rimborsi veri, nel giorno in cui
//   sono avvenuti; il valore venduto è il più alto fra totale corrente e incassato (il totale scende dopo un reso);
//   «da incassare» = totale − incassato. Righe e resi di quell'ordine non si contano: i prezzi online delle righe
//   sono senza IVA e il rimborso del reso è già fra i rimborsi del pagamento;
// - senza `money` (demo): totale = righe − sconto + spedizione; «incassato» = ordini pagati, compresi quelli poi
//   rimborsati, nel giorno dell'ordine; «da incassare» = gli altri, fuori dal saldo; i rimborsi contano nel mese in cui
//   sono stati fatti (refundT, altrimenti il giorno del reso) e un ordine rimborsato senza reso rimborsato vale come
//   rimborso dell'intero totale, nel giorno dell'ordine;
// - le spese contano nel giorno scritto sulla spesa, nel calendario del negozio;
// - «saldo» = incassato − rimborsi − spese: un saldo di cassa, non un utile netto. Il costo d'acquisto dei prodotti
//   in catalogo non si sottrae: la merce comprata entra fra le spese quando la si registra.
// Il nome breve del mese (etichetta della serie) viene da data() di lingua/lingua.mjs, nella lingua del pannello.
import { data } from '../lingua/lingua.mjs';

const cent = v => Math.round((Number(v) || 0) * 100);
const euro = c => Math.round(c) / 100;

export const totaleOrdine = o =>
  (o?.lines || []).reduce((s, r) => s + cent(r.price) * (Number(r.qty) || 0), 0) - cent(o?.discount) + cent(o?.shipping);

/** Giorno di una spesa ("AAAA-MM-GG") come mezzanotte locale: il conto ragiona per giorni del negozio. */
export function giornoSpesa(testo) {
  const [a, m, g] = String(testo || '').split('-').map(Number);
  return a && m && g ? new Date(a, m - 1, g).getTime() : NaN;
}

const DURATE = { mese: 1, '3mesi': 3, '12mesi': 12 };

/** Periodo del calendario che finisce con il mese di `ora`: {tipo, da, a (escluso), mesi}. */
export function periodo(tipo, ora) {
  const t = tipo in DURATE ? tipo : 'mese';
  const mesi = DURATE[t];
  const oggi = new Date(ora);
  return {
    tipo: t,
    da: new Date(oggi.getFullYear(), oggi.getMonth() - (mesi - 1), 1).getTime(),
    a: new Date(oggi.getFullYear(), oggi.getMonth() + 1, 1).getTime(),
    mesi,
  };
}

/** Lo stesso numero di mesi subito prima, per il confronto. */
export function precedente(p) {
  const inizio = new Date(p.da);
  return {
    ...p,
    da: new Date(inizio.getFullYear(), inizio.getMonth() - p.mesi, 1).getTime(),
    a: p.da,
  };
}

const dentro = (t, p) => Number.isFinite(t) && t >= p.da && t < p.a;
const incassato = o => o.pay === 'paid' || o.pay === 'refunded';
const conSoldi = o => Boolean(o.money);
const somma = (elenco, f) => elenco.reduce((s, x) => s + f(x), 0);
const incassatoDb = o => somma(o.money.paid, x => cent(x.amount));
/** Valore venduto, in centesimi: dal database il più alto fra totale corrente e incassato, altrimenti dalle righe. */
const valore = o => (conSoldi(o) ? Math.max(cent(o.money.total), incassatoDb(o)) : totaleOrdine(o));
const daIncassare = o => (conSoldi(o) ? Math.max(0, cent(o.money.total) - incassatoDb(o)) : incassato(o) ? 0 : totaleOrdine(o));

/** Incassi con il loro giorno: pagamenti del database, oppure (demo) ordini pagati nel giorno dell'ordine. */
function incassi(stato) {
  return (stato.orders || []).flatMap(o => (conSoldi(o)
    ? o.money.paid.map(x => ({ id: o.id, t: x.t, c: cent(x.amount) }))
    : incassato(o) ? [{ id: o.id, t: o.t, c: totaleOrdine(o) }] : []));
}

/** Rimborsi con il loro giorno: dal database per gli ordini con `money`, altrimenti resi rimborsati e ordini rimborsati senza reso. */
function rimborsi(stato) {
  const ordini = stato.orders || [];
  const dalDb = new Set(ordini.filter(conSoldi).map(o => o.id));
  const resi = (stato.returns || []).filter(r => r.step === 3 && !dalDb.has(r.order));
  const conReso = new Set((stato.returns || []).filter(r => r.step === 3).map(r => r.order));
  return [
    ...ordini.filter(conSoldi).flatMap(o => o.money.refunds.map(x => ({ t: x.t, c: cent(x.amount) }))),
    ...resi.map(r => ({ t: r.refundT ?? r.t, c: cent(r.refund) })),
    ...ordini.filter(o => !conSoldi(o) && o.pay === 'refunded' && !conReso.has(o.id)).map(o => ({ t: o.t, c: totaleOrdine(o) })),
  ];
}

function sommaSpese(stato, p) {
  const nel = (stato.expenses || []).filter(s => dentro(giornoSpesa(s.date), p));
  const gruppi = new Map();
  for (const s of nel) {
    const g = gruppi.get(s.category) || { id: s.category, c: 0, numero: 0 };
    g.c += cent(s.amount);
    g.numero += 1;
    gruppi.set(s.category, g);
  }
  const totale = nel.reduce((x, s) => x + cent(s.amount), 0);
  return {
    c: totale,
    totale: euro(totale),
    numero: nel.length,
    iva: euro(nel.reduce((x, s) => x + cent(s.vat), 0)),
    senzaRicevuta: nel.filter(s => !s.receipt).length,
    perCategoria: [...gruppi.values()]
      .sort((a, b) => b.c - a.c || a.id.localeCompare(b.id))
      .map(g => ({ id: g.id, totale: euro(g.c), numero: g.numero, quota: totale ? g.c / totale : 0 })),
  };
}

function calcola(stato, p) {
  const ordini = (stato.orders || []).filter(o => dentro(o.t, p));
  const attesi = ordini.filter(o => daIncassare(o) > 0);
  const entrate = incassi(stato).filter(x => dentro(x.t, p));
  const resi = rimborsi(stato).filter(r => dentro(r.t, p));
  const cIncassato = somma(entrate, x => x.c);
  const cRimborsi = somma(resi, r => r.c);
  const spese = sommaSpese(stato, p);
  const cTrattenute = cIncassato - cRimborsi;
  const cSaldo = cTrattenute - spese.c;
  return {
    cTrattenute, cSaldo,
    vendite: {
      lordo: euro(somma(ordini, valore)), ordini: ordini.length,
      incassato: euro(cIncassato), ordiniIncassati: new Set(entrate.map(x => x.id)).size,
      daIncassare: euro(somma(attesi, daIncassare)), ordiniDaIncassare: attesi.length,
    },
    rimborsi: { totale: euro(cRimborsi), numero: resi.length },
    spese,
  };
}

/** Conto economico di un periodo. Il margine si mostra solo con incassi trattenuti e saldo positivi. */
export function contoEconomico(stato = {}, p) {
  const { cTrattenute, cSaldo, vendite, rimborsi: r, spese } = calcola(stato || {}, p);
  const { c, ...speseVisibili } = spese;
  return {
    periodo: p,
    vendite,
    rimborsi: r,
    trattenute: euro(cTrattenute),
    spese: speseVisibili,
    saldo: euro(cSaldo),
    margine: cTrattenute > 0 && cSaldo > 0 ? cSaldo / cTrattenute : null,
  };
}

/** Ultimi `n` mesi fino a quello di `ora`, dal più vecchio: entrate trattenute, uscite, saldo. Serve anche ai grafici. */
export function serieMensile(stato = {}, ora, n = 12) {
  const oggi = new Date(ora);
  return Array.from({ length: n }, (_, i) => {
    const inizio = new Date(oggi.getFullYear(), oggi.getMonth() - (n - 1 - i), 1);
    const p = { tipo: 'mese', da: inizio.getTime(), a: new Date(inizio.getFullYear(), inizio.getMonth() + 1, 1).getTime(), mesi: 1 };
    const { cTrattenute, cSaldo, spese } = calcola(stato || {}, p);
    return {
      chiave: `${inizio.getFullYear()}-${String(inizio.getMonth() + 1).padStart(2, '0')}`,
      etichetta: data(inizio, { month: 'short' }).replace('.', ''),
      entrate: euro(cTrattenute),
      uscite: spese.totale,
      saldo: euro(cSaldo),
    };
  });
}
