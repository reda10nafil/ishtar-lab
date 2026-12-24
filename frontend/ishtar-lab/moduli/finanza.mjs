// Conto economico del pannello (Analytics › Finance): funzioni pure sullo stato, senza rete.
// Legge stato.orders (ordini vivi: gli annullati non ci sono), stato.returns e stato.expenses (moduli/spese.mjs);
// coi dati reali anche stato.cancelledMoney (ordini annullati con denaro mosso, ordini.mjs › annullati, T12 D14), solo
// per incassi e rimborsi: non entrano in venduto, numero di ordini, da incassare né costo del venduto.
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
// Dal 22/12/2026 (T12, Finances come nel riferimento) anche: variazione sul periodo prima, costo del venduto stimato
// dal catalogo (solo informativo), righe dell'estratto e loro CSV, scala del grafico «Entrate e uscite».
// Le righe dell'estratto (tabella e CSV) hanno i testi di t() e il nome delle categorie di spese.mjs.
import { data, t } from '../lingua/lingua.mjs';
import { nomeCategoria } from './spese.mjs';

const cent = v => Math.round((Number(v) || 0) * 100);
const euro = c => Math.round(c) / 100;

/** Dalle righe, in centesimi. Si arrotonda la riga, non il prezzo: con l'IVA un pezzo può valere 8,0667 (contoOrdine). */
export const totaleOrdine = o =>
  (o?.lines || []).reduce((s, r) => s + cent((Number(r.price) || 0) * (Number(r.qty) || 0)), 0) - cent(o?.discount) + cent(o?.shipping);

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

/** Ordini annullati letti dal database: valgono solo i loro pagamenti e rimborsi. */
const annullati = stato => (Array.isArray(stato.cancelledMoney) ? stato.cancelledMoney : []).filter(conSoldi);

/** Incassi con il loro giorno: pagamenti del database (anche degli annullati), oppure (demo) ordini pagati nel giorno dell'ordine. */
function incassi(stato) {
  return [...(stato.orders || []), ...annullati(stato)].flatMap(o => (conSoldi(o)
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
    ...[...ordini.filter(conSoldi), ...annullati(stato)].flatMap(o => o.money.refunds.map(x => ({ t: x.t, c: cent(x.amount) }))),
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

/** Variazione sul periodo prima (0,12 = +12%); null se prima non c'era nulla da confrontare (zero o negativo). */
export const variazione = (ora, prima) => (Number(prima) > 0 ? (Number(ora) - Number(prima)) / Number(prima) : null);

/**
 * Costo dei prodotti venduti nel periodo, stimato dal costo d'acquisto scritto nel catalogo (stato.products[].cost).
 * Solo informativo: il saldo è di cassa e la merce comprata è già fra le spese. Le unità dei resi rimborsati si tolgono;
 * un costo 0 (il valore dei prodotti nuovi), un costo dimostrativo non confermato (ticket 04, verifica dal server) o un
 * prodotto sconosciuto vale come mancante: {totale, articoli, conCosto}.
 */
export function costoVenduto(stato = {}, p) {
  const costi = new Map((stato?.products || []).map(x => [String(x.id), x.verifica?.costo?.vero === false ? 0 : cent(x.cost)]));
  const ordini = (stato?.orders || []).filter(o => dentro(o.t, p));
  const unita = new Map(); // "ordine|prodotto" → unità vendute
  for (const o of ordini) {
    for (const r of o.lines || []) {
      const k = `${o.id}|${r.pid ?? ''}`;
      unita.set(k, (unita.get(k) || 0) + Math.max(0, Number(r.qty) || 0));
    }
  }
  for (const r of stato?.returns || []) {
    const k = `${r.order}|${r.pid ?? ''}`;
    if (r.step === 3 && unita.has(k)) unita.set(k, Math.max(0, unita.get(k) - (Number(r.qty) || 0)));
  }
  let articoli = 0, conCosto = 0, c = 0;
  for (const [k, n] of unita) {
    const costo = costi.get(k.slice(k.indexOf('|') + 1)) || 0;
    articoli += n;
    if (costo > 0) { conCosto += n; c += costo * n; }
  }
  return { totale: euro(c), articoli, conCosto };
}

const quanti = (n, uno, molti) => (n === 1 ? uno : molti);

/**
 * Righe dell'estratto del periodo, le stesse nella tabella e nel CSV: {voce, nota, importo (con segno), tipo, chiave?}.
 * tipo: 'riga', 'categoria' (una spesa per categoria), 'totale' o 'info' (il costo del venduto, fuori dal saldo).
 */
export function righeEstratto(c, costo = null) {
  const ordini = c.vendite.ordini, rimborsi = c.rimborsi.numero;
  const nSpese = n => quanti(n, t('{n} spesa', { n }), t('{n} spese', { n }));
  return [
    { voce: t('Vendite del periodo'), nota: quanti(ordini, t('{n} ordine', { n: ordini }), t('{n} ordini', { n: ordini })), importo: c.vendite.lordo, tipo: 'riga' },
    { voce: t('Non ancora pagate'), nota: t('fuori dal saldo'), importo: -c.vendite.daIncassare, tipo: 'riga' },
    { voce: t('Incassato'), nota: '', importo: c.vendite.incassato, tipo: 'totale', chiave: 'incassato' },
    { voce: t('Rimborsi'), nota: quanti(rimborsi, t('{n} rimborso fatto nel periodo', { n: rimborsi }), t('{n} rimborsi fatti nel periodo', { n: rimborsi })), importo: -c.rimborsi.totale, tipo: 'riga' },
    { voce: t('Incassi trattenuti'), nota: '', importo: c.trattenute, tipo: 'totale', chiave: 'trattenuti' },
    ...c.spese.perCategoria.map(g => ({ voce: nomeCategoria(g.id), nota: nSpese(g.numero), importo: -g.totale, tipo: 'categoria', categoria: g.id })),
    { voce: t('Spese'), nota: nSpese(c.spese.numero), importo: -c.spese.totale, tipo: 'totale', chiave: 'spese' },
    { voce: t('Saldo (entrate − uscite)'), nota: '', importo: c.saldo, tipo: 'totale', chiave: 'saldo' },
    ...(costo ? [{
      voce: t('Costo dei prodotti venduti (stima dal catalogo, fuori dal saldo)'),
      nota: costo.articoli ? t('costo noto per {n} articoli su {totale}', { n: costo.conCosto, totale: costo.articoli }) : t('nessun articolo venduto'),
      // Nessun costo noto (per esempio tutti dimostrativi da confermare): «—», non uno 0 che sembra un costo.
      importo: costo.totale, tipo: 'info', chiave: 'costo', ...(costo.articoli && !costo.conCosto ? { ignoto: true } : {}),
    }] : []),
  ];
}

/**
 * CSV dell'estratto, con BOM per i fogli di calcolo. Separatore e decimale li sceglie chi chiama secondo la lingua: in
 * italiano «;» e la virgola, in inglese «,» e il punto (come li apre un foglio di calcolo in quella lingua).
 */
export function csvEstratto(righe, { titolo = '', intestazione = ['', '', ''], separatore = ';', decimale = ',' } = {}) {
  const cellaCsv = v => (/["\n\r]/.test(String(v)) || String(v).includes(separatore) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const importo = v => (Math.round((Number(v) || 0) * 100) / 100).toFixed(2).replace('.', decimale);
  const linee = [
    ...(titolo ? [[titolo]] : []),
    intestazione,
    ...righe.map(r => [r.voce, r.nota, r.ignoto ? '' : importo(r.importo)]),
  ];
  return `﻿${linee.map(l => l.map(cellaCsv).join(separatore)).join('\r\n')}\r\n`;
}

/** Valore "tondo" che contiene v (1, 2, 2,5 o 5 per una potenza di dieci), per l'asse dei grafici. */
export function tondo(v) {
  const x = Math.abs(Number(v) || 0);
  if (!x) return 0;
  const p = 10 ** Math.floor(Math.log10(x));
  return [1, 2, 2.5, 5, 10].map(m => m * p).find(m => m >= x - 1e-9);
}

/**
 * Scala del grafico «Entrate e uscite»: entrate sopra lo zero, spese sotto, saldo in mezzo.
 * {alto, basso, zero (0-1 dall'alto), tacche: [{valore, pos (0-1 dall'alto)}], vuota}.
 */
export function scalaEntrateUscite(serie = []) {
  const alto = tondo(Math.max(0, ...serie.flatMap(m => [m.entrate, m.saldo])));
  const basso = tondo(Math.max(0, ...serie.flatMap(m => [m.uscite, -m.saldo, -m.entrate])));
  const totale = alto + basso;
  if (!totale) return { alto: 0, basso: 0, zero: 1, tacche: [{ valore: 0, pos: 1 }], vuota: true };
  const pos = v => (alto - v) / totale;
  // La tacca di metà solo se quella parte ha spazio (almeno il 30% dell'altezza): altrimenti le etichette si toccano.
  const meta = parte => parte / totale >= 0.3;
  const valori = [...(alto ? [alto] : []), ...(meta(alto) ? [alto / 2] : []), 0, ...(meta(basso) ? [-basso / 2] : []), ...(basso ? [-basso] : [])];
  return { alto, basso, zero: pos(0), tacche: valori.map(valore => ({ valore, pos: pos(valore) })), vuota: false };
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
