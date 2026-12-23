// Vendite del pannello (Analytics › Sales e mappa degli acquisti di Analytics › Traffic, ticket 13 passaggio A; Dashboard e
// Products › Collections, passaggi B e C, 23/12/2026): funzioni pure sullo stato, senza rete. Le usano moduli/analisi.js,
// moduli/cruscotto.js, moduli/quota-collezioni.js e moduli/prodotti.js; test in verifiche/moduli-vendite.test.mjs.
//
// Regole:
// - Ricavo di un ordine = quanto resta al negozio, tolti i rimborsi: lo stesso conto di «trattenuti» nella pagina Orders
//   (ordini-elenco.mjs, `trattenuto`) per gli ordini senza `money` (demo: righe − sconto + spedizione). Coi soldi del
//   database vale il totale del database come in finanza.mjs (il più alto fra totale corrente e incassato), mai le righe:
//   i prezzi online delle righe sono senza IVA. Gli ordini annullati non sono nello stato e non contano.
// - Conta solo ciò che è successo fino a `ora` (l'orologio del pannello): nella demo ci sono ordini all'ingrosso datati
//   dopo l'orologio simulato.
// - Mesi, settimane e giorni si calcolano da `ora`, nel calendario locale del negozio (niente mesi scritti a mano).
// - Nei dati reali (`reale: true`) la tabella mensile fissa della demo non si legge mai. Nella demo gli ordini esistono solo
//   per il mese dell'orologio; i mesi prima hanno soltanto un totale per canale (tabella `et` del kit). Per avere 90 giorni
//   e 12 mesi coerenti, `storicoDemo` spalma ogni mese della tabella sui suoi giorni (peso fisso per giorno della settimana,
//   somma esatta al centesimo) e stima ordini e pezzi con lo scontrino medio degli ordini veri della demo. La pagina lo dice.
// - Periodo prima: gli stessi secchi spostati indietro (oggi → una settimana prima; giorni e settimane → tanti giorni quanti
//   ne ha la finestra; mesi → tanti mesi), e l'ultimo, in corso, tagliato allo stesso punto. È uno solo per tutte le pagine,
//   così Analytics e la Dashboard danno la stessa variazione.
// - Ogni importo si somma in centesimi interi e torna in euro solo alla fine.
import { t, data, lingua } from '../lingua/lingua.mjs';
import { totaleOrdine, variazione } from './finanza.mjs';
import { rimborsatoDi } from './ordini-elenco.mjs';
import { mensileDi } from './obiettivo.mjs';

export { variazione };

export const CANALI = ['online', 'shop', 'wholesale'];
const GIORNO = 864e5;
const cent = v => Math.round((Number(v) || 0) * 100);
const euro = c => Math.round(c) / 100;

/** Valore venduto di un ordine, in euro: dal database se c'è `money`, altrimenti dalle righe (come la pagina Orders). */
export function valoreOrdine(o) {
  if (o?.money) {
    const incassato = (o.money.paid || []).reduce((s, x) => s + cent(x.amount), 0);
    return euro(Math.max(cent(o.money.total), incassato));
  }
  return euro(totaleOrdine(o));
}

/** Ricavo trattenuto di un ordine, in euro: valore venduto meno il rimborsato (mai sotto zero). */
export const ricavoOrdine = (o, resi = []) => euro(Math.max(0, cent(valoreOrdine(o)) - cent(rimborsatoDi(o, resi, valoreOrdine))));

/** Ricavi di oggi fino a `ora`, in euro: l'anello del giorno nel menu deve dire lo stesso numero di «Oggi» nella Dashboard. */
export const ricaviOggi = (stato = {}, ora) => euro((stato.orders || [])
  .filter(o => o?.t >= inizioGiorno(ora) && o.t <= ora).reduce((s, o) => s + cent(ricavoOrdine(o, stato.returns || [])), 0));

const pezziOrdine = o => (o?.lines || []).reduce((s, r) => s + (Number(r.qty) || 0), 0);
const inizioGiorno = ms => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const piuGiorni = (ms, n) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime(); };
const piuMesi = (ms, n) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth() + n, 1).getTime(); };
const lunedi = ms => { const d = new Date(ms); return piuGiorni(inizioGiorno(ms), -((d.getDay() + 6) % 7)); };
const senzaPunto = s => String(s).replace('.', '');

// ─── Intervalli del selettore ───────────────────────────────────────────────────────────────────────────────────────
export const INTERVALLI = [
  { id: '30', grana: 'giorno', secchi: 30 },
  { id: '90', grana: 'settimana', secchi: 13 },
  { id: '12m', grana: 'mese', secchi: 12 },
];
export const INTERVALLO_PREDEFINITO = '90';
// Selettore della Dashboard: elenco a parte, quello di Sales resta com'è.
export const INTERVALLI_CRUSCOTTO = [
  { id: 'oggi', grana: 'ora', secchi: 12 },
  { id: '7', grana: 'giorno', secchi: 7 },
  { id: '30', grana: 'giorno', secchi: 30 },
  { id: '6m', grana: 'mese', secchi: 6 },
  { id: '12m', grana: 'mese', secchi: 12 },
];
const ORE_DI_NEGOZIO = [7, 19]; // ore disegnate per «oggi», allargate se ci sono ordini prima o dopo

/**
 * Finestra di un intervallo che finisce a `ora`: {id, grana, da, a, secchi:[{da, a, etichetta}]}.
 * 30 giorni = un secchio per giorno; 90 giorni = 13 settimane da lunedì (l'ultima in corso); 12 mesi = mesi del
 * calendario (l'ultimo in corso); oggi = un secchio per ora fra `ore[0]` e `ore[1]`. `a` è `ora`: gli ordini dopo
 * l'orologio restano fuori.
 */
export function finestra(id, ora, ore = ORE_DI_NEGOZIO) {
  const def = INTERVALLI.find(x => x.id === id) ?? INTERVALLI_CRUSCOTTO.find(x => x.id === id)
    ?? INTERVALLI.find(x => x.id === INTERVALLO_PREDEFINITO);
  const secchi = [];
  if (def.grana === 'ora') {
    const d = new Date(ora);
    const alle = h => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h).getTime();
    for (let h = ore[0]; h < ore[1]; h++) secchi.push({ da: alle(h), a: alle(h + 1), etichetta: etichettaOra(h) });
  } else if (def.grana === 'giorno') {
    const primo = piuGiorni(inizioGiorno(ora), -(def.secchi - 1));
    for (let i = 0; i < def.secchi; i++) {
      const da = piuGiorni(primo, i);
      secchi.push({ da, a: piuGiorni(primo, i + 1), etichetta: senzaPunto(data(da, def.secchi > 7 ? { day: 'numeric', month: 'short' } : { weekday: 'short', day: 'numeric' })) });
    }
  } else if (def.grana === 'settimana') {
    const primo = piuGiorni(lunedi(ora), -7 * (def.secchi - 1));
    for (let i = 0; i < def.secchi; i++) {
      const da = piuGiorni(primo, 7 * i);
      secchi.push({ da, a: piuGiorni(primo, 7 * (i + 1)), etichetta: senzaPunto(data(da, { day: 'numeric', month: 'short' })) });
    }
  } else {
    const d = new Date(ora);
    const primo = new Date(d.getFullYear(), d.getMonth() - (def.secchi - 1), 1).getTime();
    for (let i = 0; i < def.secchi; i++) {
      const da = piuMesi(primo, i);
      secchi.push({ da, a: piuMesi(primo, i + 1), etichetta: senzaPunto(data(da, { month: 'short' })) });
    }
  }
  return { id: def.id, grana: def.grana, da: secchi[0].da, a: ora, secchi };
}

/** Porta un istante della finestra al suo corrispondente nel periodo prima (calendario locale, l'ora resta uguale). */
function indietro(f) {
  const n = f.secchi.length;
  const giorni = { ora: 7, giorno: n, settimana: 7 * n }[f.grana];
  return ms => {
    const d = new Date(ms);
    const resto = [d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds()];
    if (giorni) return new Date(d.getFullYear(), d.getMonth(), d.getDate() - giorni, ...resto).getTime();
    const fineMese = new Date(d.getFullYear(), d.getMonth() - n + 1, 1).getTime();
    // Il 31 in un mese di 30 giorni non esiste: quel mese si prende tutto.
    return Math.min(fineMese, new Date(d.getFullYear(), d.getMonth() - n, d.getDate(), ...resto).getTime());
  };
}

// ─── Storico della demo ─────────────────────────────────────────────────────────────────────────────────────────────
// Peso dei giorni (lunedì → domenica): più vendite nel fine settimana. Serve solo a non disegnare scalini piatti.
const PESI = [0.9, 0.85, 0.9, 0.95, 1.1, 1.25, 1.05];

/** Scontrino medio e pezzi per ordine di un canale negli ordini veri (fino a `ora`, poi tutti, poi tutti i canali). */
function medie(ordini, resi, ora) {
  const di = elenco => {
    const n = elenco.length;
    return n ? { ricavo: elenco.reduce((s, o) => s + cent(ricavoOrdine(o, resi)), 0) / n, pezzi: elenco.reduce((s, o) => s + pezziOrdine(o), 0) / n } : null;
  };
  const tutti = di(ordini.filter(o => o.t <= ora)) ?? di(ordini) ?? { ricavo: 5000, pezzi: 1 };
  return Object.fromEntries(CANALI.map(c => [c,
    di(ordini.filter(o => o.channel === c && o.t <= ora)) ?? di(ordini.filter(o => o.channel === c)) ?? tutti]));
}

/**
 * Giorni finti della demo dai totali mensili della tabella (12 valori per canale, l'ultimo è il mese di `ora`).
 * Si usano solo i mesi finiti prima del primo giorno con ordini veri, così nulla si conta due volte.
 * Restituisce [{t (mezzogiorno), da, a (il giorno), canale, c (centesimi), ordini, pezzi, finto: true}] con somme mensili esatte al centesimo.
 */
export function storicoDemo(tabella, stato = {}, ora) {
  if (!tabella || typeof tabella !== 'object') return [];
  const ordini = (stato.orders || []).filter(o => Number.isFinite(o?.t));
  const resi = stato.returns || [];
  const primo = ordini.length ? inizioGiorno(Math.min(...ordini.map(o => o.t))) : piuMesi(ora, 1);
  const m = medie(ordini, resi, ora);
  const d0 = new Date(ora);
  const giorni = [];
  for (const canale of CANALI) {
    const valori = Array.isArray(tabella[canale]) ? tabella[canale] : [];
    valori.forEach((v, i) => {
      const da = new Date(d0.getFullYear(), d0.getMonth() - (valori.length - 1 - i), 1).getTime();
      const a = piuMesi(da, 1);
      const c = cent(v);
      if (a > primo || c <= 0) return;
      const lista = [];
      for (let g = da; g < a; g = piuGiorni(g, 1)) lista.push(g);
      const pesi = lista.map(g => PESI[(new Date(g).getDay() + 6) % 7]);
      const somma = pesi.reduce((s, p) => s + p, 0);
      let resto = c;
      lista.forEach((g, k) => {
        const quota = k === lista.length - 1 ? resto : Math.round(c * pesi[k] / somma);
        resto -= quota;
        const ordiniGiorno = quota / (m[canale].ricavo || 1);
        giorni.push({ t: g + GIORNO / 2, da: g, a: piuGiorni(g, 1), canale, c: quota, ordini: ordiniGiorno, pezzi: ordiniGiorno * m[canale].pezzi, finto: true });
      });
    });
  }
  return giorni;
}

// ─── Movimenti: ordini veri (e, nella demo, giorni dello storico) nella stessa forma ─────────────────────────────────
function movimenti(stato = {}, ora, { reale = false, tabella = null } = {}) {
  const resi = stato.returns || [];
  const veri = (stato.orders || [])
    .filter(o => Number.isFinite(o?.t) && o.t <= ora)
    .map(o => ({ t: o.t, canale: CANALI.includes(o.channel) ? o.channel : 'online', c: cent(ricavoOrdine(o, resi)), ordini: 1, pezzi: pezziOrdine(o) }));
  return reale ? veri : [...storicoDemo(tabella, stato, ora), ...veri];
}

const vuoti = () => ({ c: 0, ordini: 0, pezzi: 0, perCanale: Object.fromEntries(CANALI.map(c => [c, 0])) });
function aggiungi(acc, m) { acc.c += m.c; acc.ordini += m.ordini; acc.pezzi += m.pezzi; acc.perCanale[m.canale] += m.c; return acc; }
function totali(acc) {
  const ordini = Math.round(acc.ordini);
  return { ricavi: euro(acc.c), ordini, medio: ordini ? euro(acc.c / ordini) : 0, pezzi: Math.round(acc.pezzi) };
}
// Un giorno dello storico della demo non ha ore: se il periodo ne prende solo una parte conta quella parte (altrimenti il
// periodo prima, tagliato alle 10, perderebbe l'ultimo giorno intero). Gli ordini veri contano per il loro istante.
const parteDi = (m, da, a) => {
  if (!m.finto) return m.t >= da && m.t < a ? m : null;
  const quota = (Math.min(a, m.a) - Math.max(da, m.da)) / (m.a - m.da);
  if (quota <= 0) return null;
  return quota >= 1 ? m : { ...m, c: m.c * quota, ordini: m.ordini * quota, pezzi: m.pezzi * quota };
};
const somma = (mov, da, a) => mov.reduce((acc, m) => { const x = parteDi(m, da, a); return x ? aggiungi(acc, x) : acc; }, vuoti());
// Un periodo si confronta solo se i dati lo coprono tutto: il giorno del primo movimento (ordine vero o giorno dello
// storico della demo) non viene dopo il suo inizio. Un database che comincia a metà del periodo prima darebbe crescite
// finte (+275% sui 12 mesi con dati da ottobre); senza copertura si scrive «niente da confrontare prima».
const inizioDati = mov => (mov.length ? inizioGiorno(Math.min(...mov.map(m => m.t))) : Infinity);

/**
 * Tutto quello che serve a Sales per un intervallo:
 * {finestra, etichette, ultimo (indice del secchio in corso), perCanale:{online:[€]…}, primaPerCanale:{…} (stessi secchi nel
 *  periodo prima), ordiniPerSecchio, totali:{ricavi, ordini, medio, pezzi}, prima:{…}, variazioni:{…},
 *  quote:[{canale, valore, quota}], picco:{indice, etichetta, valore}|null, vuota, storico (true se ci sono giorni finti)}.
 * Periodo prima: vedi `indietro` (stessi secchi, l'ultimo tagliato allo stesso punto); le variazioni sono null se i dati non
 * lo coprono tutto (`confrontabile` false).
 */
export function vendite(stato = {}, id, ora, opzioni = {}) {
  const mov = movimenti(stato, ora, opzioni);
  const fine = ora + 1; // l'ordine delle `ora` esatte resta dentro
  const f = finestra(id, ora, id === 'oggi' ? oreDiOggi(mov, ora) : undefined);
  const perSecchio = f.secchi.map(s => somma(mov, s.da, Math.min(s.a, fine)));
  const qui = somma(mov, f.da, fine);
  const sposta = indietro(f);
  const daPrima = sposta(f.da), finePrima = sposta(fine);
  const secchiPrima = f.secchi.map(s => somma(mov, sposta(s.da), Math.min(sposta(s.a), finePrima)));
  const prima = somma(mov, daPrima, finePrima);
  const tq = totali(qui), tp = totali(prima);
  const confrontabile = inizioDati(mov) <= daPrima;
  const varia = (a, b) => (confrontabile ? variazione(a, b) : null);
  const serie = perSecchio.map(s => euro(s.c));
  const max = Math.max(0, ...serie);
  return {
    finestra: f,
    etichette: f.secchi.map(s => s.etichetta),
    ultimo: f.secchi.reduce((k, s, i) => (s.da <= ora ? i : k), 0),
    perCanale: Object.fromEntries(CANALI.map(c => [c, perSecchio.map(s => euro(s.perCanale[c]))])),
    primaPerCanale: Object.fromEntries(CANALI.map(c => [c, secchiPrima.map(s => euro(s.perCanale[c]))])),
    ordiniPerSecchio: perSecchio.map(s => Math.round(s.ordini)),
    totali: tq,
    prima: tp,
    confrontabile,
    variazioni: {
      ricavi: varia(tq.ricavi, tp.ricavi), ordini: varia(tq.ordini, tp.ordini),
      medio: tp.ordini && tq.ordini ? varia(tq.medio, tp.medio) : null, pezzi: varia(tq.pezzi, tp.pezzi),
    },
    quote: CANALI.map(c => ({ canale: c, valore: euro(qui.perCanale[c]), quota: qui.c ? qui.perCanale[c] / qui.c : 0 })),
    picco: max > 0 ? { indice: serie.indexOf(max), etichetta: f.secchi[serie.indexOf(max)].etichetta, valore: max } : null,
    vuota: qui.c === 0 && qui.ordini === 0,
    storico: mov.some(m => m.finto && m.t >= daPrima && m.t < fine),
  };
}

/** Ore da disegnare per «oggi»: quelle del negozio, allargate agli ordini di oggi e dello stesso giorno una settimana prima. */
function oreDiOggi(mov, ora) {
  const oggi = inizioGiorno(ora), prima = piuGiorni(oggi, -7);
  const ore = mov.filter(m => !m.finto && ((m.t >= oggi && m.t <= ora) || (m.t >= prima && m.t < piuGiorni(prima, 1)))).map(m => new Date(m.t).getHours());
  return [Math.min(ORE_DI_NEGOZIO[0], ...ore), Math.max(ORE_DI_NEGOZIO[1], new Date(ora).getHours() + 1, ...ore.map(h => h + 1))];
}

/**
 * Somma di `vendite()` sui soli canali accesi (Dashboard): {totale, prima, variazione (null se non confrontabile), linea
 * (periodo prima per secchio, fino a quello in corso; null se non confrontabile), quote:[{canale, valore, quota|null}]}.
 * La quota è sul totale dei canali accesi; quella di un canale spento è null.
 */
export function canaliAccesi(v, accesi = CANALI) {
  const c = o => CANALI.filter(x => accesi.includes(x)).map(x => o[x].map(cent));
  const tutto = serie => serie.flat().reduce((s, x) => s + x, 0);
  const qui = tutto(c(v.perCanale)), righe = c(v.primaPerCanale), prima = tutto(righe);
  return {
    totale: euro(qui),
    prima: euro(prima),
    variazione: v.confrontabile ? variazione(euro(qui), euro(prima)) : null,
    linea: v.confrontabile ? v.etichette.slice(0, v.ultimo + 1).map((_, i) => euro(righe.reduce((s, r) => s + r[i], 0))) : null,
    quote: v.quote.map(q => ({ canale: q.canale, valore: q.valore, quota: accesi.includes(q.canale) && qui > 0 ? cent(q.valore) / qui : null })),
  };
}

/**
 * Obiettivo del mese (`impostazioni` = settings dello stato, vedi obiettivo.mjs): {obiettivo, incassato, quota, raggiunto, giorni,
 * mancano (giorni dopo oggi), ritmo (quanto serve in ogni giorno che resta, oggi compreso; 0 se raggiunto), mese (inizio),
 * mesePrima:{da, ricavi|null (null se i dati non lo coprono tutto)}, oggi:{ricavi, ordini}}. Obiettivo 0 = non impostato.
 */
export function obiettivoMese(stato = {}, ora, impostazioni, opzioni = {}) {
  const mov = movimenti(stato, ora, opzioni);
  const d = new Date(ora);
  const mese = new Date(d.getFullYear(), d.getMonth(), 1).getTime(), primaDa = piuMesi(mese, -1);
  const giorni = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), mancano = giorni - d.getDate();
  const obiettivo = cent(mensileDi(impostazioni, ora)), qui = somma(mov, mese, ora + 1), oggi = totali(somma(mov, inizioGiorno(ora), ora + 1));
  const manca = Math.max(0, obiettivo - qui.c);
  return {
    obiettivo: euro(obiettivo),
    incassato: euro(qui.c),
    quota: obiettivo ? qui.c / obiettivo : 0,
    raggiunto: obiettivo > 0 && qui.c >= obiettivo,
    giorni,
    mancano,
    ritmo: euro(manca / (mancano + 1)),
    mese,
    mesePrima: { da: primaDa, ricavi: inizioDati(mov) <= primaDa ? euro(somma(mov, primaDa, mese).c) : null },
    oggi: { ricavi: oggi.ricavi, ordini: oggi.ordini },
  };
}

/**
 * I tre numeri in cima alla Dashboard: incasso di oggi finora e ordini di oggi contro una settimana prima alla stessa ora,
 * incasso degli ultimi 7 giorni contro i 7 prima. {oggi, sette, ordini: {valore, variazione (null se non confrontabile)}},
 * più ordini.serie = ordini al giorno negli ultimi 14 giorni.
 */
export function numeriInCima(stato = {}, ora, opzioni = {}) {
  const oggi = vendite(stato, 'oggi', ora, opzioni), sette = vendite(stato, '7', ora, opzioni);
  return {
    oggi: { valore: oggi.totali.ricavi, variazione: oggi.variazioni.ricavi },
    sette: { valore: sette.totali.ricavi, variazione: sette.variazioni.ricavi },
    ordini: { valore: oggi.totali.ordini, variazione: oggi.variazioni.ordini, serie: vendite(stato, '30', ora, opzioni).ordiniPerSecchio.slice(-14) },
  };
}

/** Ordini online sulle visite (un valore di `visite` per giorno, l'ultimo è oggi): lo stesso conto di Analytics › Traffic. */
export function conversioneGiorni(stato = {}, ora, visite = []) {
  const da = piuGiorni(inizioGiorno(ora), -(visite.length - 1)), totale = visite.reduce((s, x) => s + x, 0);
  return totale ? (stato.orders || []).filter(o => o.channel === 'online' && o.t >= da && o.t <= ora).length / totale : 0;
}

/** Ultimi ordini già arrivati, dal più recente. */
export const ultimiOrdini = (stato = {}, ora, quanti = 6) => (stato.orders || [])
  .filter(o => Number.isFinite(o?.t) && o.t <= ora).sort((a, b) => b.t - a.t).slice(0, quanti);

/**
 * Coda di preparazione da un elenco di ordini in lavorazione: {righe, daPreparare (pagati, da imballare), pronti (imballati
 * e pagati), attesa (non pagati, qualunque sia il passo)}. Righe: prima quelli da preparare, poi i pronti, poi chi deve
 * ancora pagare; dentro ogni gruppo dal più recente.
 */
export function codaPreparazione(ordini = []) {
  const gruppo = o => (o.pay === 'pending' ? 2 : o.fulfil === 'unfulfilled' ? 0 : 1);
  const righe = [...ordini].sort((a, b) => gruppo(a) - gruppo(b) || b.t - a.t);
  const conta = g => righe.filter(o => gruppo(o) === g).length;
  return { righe, daPreparare: conta(0), pronti: conta(1), attesa: conta(2) };
}

/** Ordini online sulle visite degli ultimi 7 giorni, da `visite` (14 valori, dal più vecchio): {valore, variazione, serie}. */
export function conversioneSette(stato = {}, ora, visite = []) {
  const da = piuGiorni(inizioGiorno(ora), -13);
  const conta = Array.from({ length: 14 }, (_, i) => (stato.orders || [])
    .filter(o => o.channel === 'online' && o.t >= piuGiorni(da, i) && o.t < piuGiorni(da, i + 1) && o.t <= ora).length);
  const su = (i, j) => { const n = visite.slice(i, j).reduce((s, x) => s + x, 0); return n ? conta.slice(i, j).reduce((s, x) => s + x, 0) / n : 0; };
  return { valore: su(7, 14), variazione: variazione(su(7, 14), su(0, 7)), serie: conta.slice(7).map((n, i) => (visite[7 + i] ? n / visite[7 + i] : 0)) };
}

/**
 * Vendite per collezione negli ultimi `giorni` fino a `ora`, dalle righe degli ordini tolti i rimborsi (come i prodotti più redditizi):
 * {totale (€ di tutte le righe vendute), righe:[{id, nome, ricavi, pezzi, quota}]} nell'ordine delle collezioni. Un prodotto
 * scritto due volte nella stessa collezione conta una volta; se sta in più collezioni conta in ognuna, quindi le quote
 * possono superare insieme il 100%.
 */
export function perCollezione(stato = {}, ora, giorni = 30) {
  const venduti = piuRedditizi(stato, ora, giorni, Infinity);
  const per = new Map(venduti.map(x => [String(x.pid), x]));
  const totale = venduti.reduce((s, x) => s + cent(x.ricavi), 0);
  return {
    totale: euro(totale),
    righe: (stato.collections || []).map(col => {
      const suoi = [...new Set((col.products || []).map(String))].map(id => per.get(id)).filter(Boolean);
      const c = suoi.reduce((s, x) => s + cent(x.ricavi), 0);
      return { id: col.id, nome: col.name, ricavi: euro(c), pezzi: suoi.reduce((s, x) => s + x.pezzi, 0), quota: totale ? c / totale : 0 };
    }),
  };
}

/**
 * Tabella «mese per mese»: gli ultimi `n` mesi fino a quello di `ora`, dal più recente.
 * [{da, etichetta, ricavi, ordini, medio, parziale, annoPrima}] — `annoPrima` è la variazione sullo stesso mese
 * dell'anno prima (per il mese in corso sugli stessi giorni), null se un anno prima non c'era nulla o se i dati
 * cominciano dopo l'inizio di quel mese.
 */
export function meseMese(stato = {}, ora, opzioni = {}, n = 12) {
  const mov = movimenti(stato, ora, opzioni);
  const inizio = inizioDati(mov);
  const d = new Date(ora);
  const righe = [];
  for (let i = 0; i < n; i++) {
    const da = new Date(d.getFullYear(), d.getMonth() - i, 1).getTime();
    const parziale = i === 0;
    const a = parziale ? ora + 1 : piuMesi(da, 1);
    const qui = totali(somma(mov, da, a));
    const x = new Date(da);
    const daPrima = new Date(x.getFullYear() - 1, x.getMonth(), 1).getTime();
    const aPrima = parziale
      ? new Date(x.getFullYear() - 1, x.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds() + 1).getTime()
      : piuMesi(daPrima, 1);
    const prima = totali(somma(mov, daPrima, aPrima));
    righe.push({
      da, etichetta: senzaPunto(data(da, { month: 'short', year: 'numeric' })),
      ricavi: qui.ricavi, ordini: qui.ordini, medio: qui.medio, parziale,
      annoPrima: inizio <= daPrima && prima.ricavi > 0 ? variazione(qui.ricavi, prima.ricavi) : null,
    });
  }
  return righe;
}

/**
 * Quanto resta di ogni riga di un ordine dopo i rimborsi: [{pid, c (centesimi), pezzi}]. Un ordine rimborsato per intero non
 * conta; i pezzi di un reso rimborsato escono dalla riga del loro prodotto; un rimborso senza prodotto (sconto dato dopo,
 * denaro del database) toglie a tutte le righe la stessa parte e lascia i pezzi, che il cliente ha tenuto.
 * Il valore di una riga è ciò che il cliente ha pagato: dal database `paid`; senza (demo) il prezzo, meno la sua parte dello
 * sconto dell'ordine. Così i prodotti sommati danno il ricavo dell'ordine senza la spedizione (prova-quadratura).
 */
function righeTrattenute(o, resi) {
  const valore = cent(valoreOrdine(o)), resta = cent(ricavoOrdine(o, resi));
  if (valore > 0 && !resta) return [];
  const tornati = new Map();
  for (const r of resi) {
    if (r?.step === 3 && r.pid && String(r.order) === String(o.id)) tornati.set(String(r.pid), (tornati.get(String(r.pid)) || 0) + (Number(r.qty) || 0));
  }
  const parte = tornati.size || !valore ? 1 : resta / valore;
  const pieno = (o.lines || []).reduce((s, r) => s + cent((Number(r?.price) || 0) * (Number(r?.qty) || 0)), 0);
  const scontato = pieno > 0 ? Math.max(0, 1 - cent(o.discount) / pieno) : 1;
  return (o.lines || []).filter(r => r?.pid).map(r => {
    const qty = Number(r.qty) || 0, via = Math.min(qty, tornati.get(String(r.pid)) || 0);
    if (via) tornati.set(String(r.pid), tornati.get(String(r.pid)) - via);
    const perPezzo = Number.isFinite(r.paid) ? (qty ? r.paid * 100 / qty : 0) : (Number(r.price) || 0) * 100 * scontato;
    return { pid: r.pid, c: Math.round(perPezzo * (qty - via) * parte), pezzi: qty - via };
  });
}

/**
 * Pezzi e ricavi di ogni prodotto venduto negli ultimi `giorni` fino a `ora` (righe degli ordini, tolti resi e rimborsi):
 * Map pid → {pezzi, ricavi}. È il solo conto dei «venduti» per prodotto: lo usano la pagina Prodotti, la Dashboard e le
 * collezioni, così una borsa ha lo stesso numero dappertutto. Un prodotto regalato (ricavo zero) conta nei pezzi.
 */
export function vendutiPerProdotto(stato = {}, ora, giorni = 30) {
  const da = piuGiorni(inizioGiorno(ora), -(giorni - 1));
  const per = new Map();
  for (const o of stato.orders || []) {
    if (!(o?.t >= da && o.t <= ora)) continue;
    for (const r of righeTrattenute(o, stato.returns || [])) {
      const x = per.get(r.pid) || { c: 0, pezzi: 0 };
      x.c += r.c;
      x.pezzi += r.pezzi;
      per.set(r.pid, x);
    }
  }
  return new Map([...per].map(([pid, x]) => [pid, { pezzi: x.pezzi, ricavi: euro(x.c) }]));
}

/** Pezzi venduti di un prodotto, giorno per giorno, negli ultimi `giorni` fino a oggi compreso (tolti i resi): [n, …]. */
export function pezziAlGiorno(stato = {}, ora, pid, giorni = 14) {
  const secchi = Array.from({ length: giorni }, (_, i) => piuGiorni(inizioGiorno(ora), i - giorni + 1));
  const serie = secchi.map(() => 0);
  for (const o of stato.orders || []) {
    if (!(o?.t >= secchi[0] && o.t <= ora)) continue;
    let i = giorni - 1;
    while (o.t < secchi[i]) i--;
    for (const r of righeTrattenute(o, stato.returns || [])) if (String(r.pid) === String(pid)) serie[i] += r.pezzi;
  }
  return serie;
}

/** Prodotti che hanno reso di più negli ultimi `giorni` fino a `ora` (righe degli ordini, tolti i rimborsi): [{pid, ricavi, pezzi}]. */
export function piuRedditizi(stato = {}, ora, giorni = 30, quanti = 6) {
  return [...vendutiPerProdotto(stato, ora, giorni)].map(([pid, x]) => ({ pid, ricavi: x.ricavi, pezzi: x.pezzi })).filter(x => x.ricavi > 0)
    .sort((a, b) => b.ricavi - a.ricavi || String(a.pid).localeCompare(String(b.pid))).slice(0, quanti);
}

/**
 * Prodotti più venduti, a pezzi, negli ultimi `giorni` fino a `ora` (tolti i resi), qualunque sia il loro stato nel catalogo:
 * [{pid, pezzi, ricavi (nel periodo), sempre (ricavi di tutti gli ordini fino a `ora`)}].
 */
export function piuVenduti(stato = {}, ora, giorni = 30, quanti = 5) {
  const sempre = new Map(piuRedditizi(stato, ora, 36500, Infinity).map(x => [x.pid, x.ricavi]));
  return piuRedditizi(stato, ora, giorni, Infinity).filter(x => x.pezzi > 0)
    .sort((a, b) => b.pezzi - a.pezzi || b.ricavi - a.ricavi || String(a.pid).localeCompare(String(b.pid)))
    .slice(0, quanti).map(x => ({ ...x, sempre: sempre.get(x.pid) ?? x.ricavi }));
}

// ─── Spunto della Dashboard ─────────────────────────────────────────────────────────────────────────────────────────
const SPUNTO_GIORNI = 30, SPUNTO_ORDINI = 20;
/**
 * Lo spunto, solo da dati presenti (nessuna causa dichiarata: due conti uno accanto all'altro):
 * 1. l'ultima campagna partita da almeno due giorni e da non più di 30: quello che ha registrato e gli ordini online nei
 *    due giorni dopo l'invio contro i due prima → {tipo: 'campagna', nome, ricavi, ordini, dopo, prima};
 * 2. altrimenti il giorno della settimana con più ordini degli ultimi 90 giorni, se sono almeno 20 → {tipo: 'giorno',
 *    giorno (nome), ordini, totale}; un pari merito non è uno spunto;
 * 3. altrimenti {tipo: 'nessuno'}. Le campagne datate dopo `ora` non contano.
 */
export function spunto(stato = {}, ora) {
  const due = 2 * GIORNO;
  const campagna = (stato.campaigns || [])
    .filter(c => c?.status === 'sent' && Number.isFinite(c.date) && c.date + due <= ora && c.date > ora - SPUNTO_GIORNI * GIORNO && Number(c.revenue) > 0)
    .sort((a, b) => b.date - a.date)[0];
  if (campagna) {
    const online = (da, a) => (stato.orders || []).filter(o => o?.channel === 'online' && o.t >= da && o.t < a).length;
    return {
      tipo: 'campagna', nome: campagna.name, ricavi: Number(campagna.revenue), ordini: Number(campagna.orders) || 0,
      dopo: online(campagna.date, campagna.date + due), prima: online(campagna.date - due, campagna.date),
    };
  }
  const mappa = mappaAcquisti(stato, ora);
  if (mappa.totale >= SPUNTO_ORDINI) {
    const perGiorno = mappa.valori.map(r => r.reduce((s, x) => s + x, 0));
    const max = Math.max(...perGiorno);
    if (perGiorno.filter(x => x === max).length === 1) {
      const giorno = data(new Date(2026, 0, 5 + perGiorno.indexOf(max)).getTime(), { weekday: 'long' }); // il 5 gennaio 2026 è lunedì
      return { tipo: 'giorno', giorno, ordini: max, totale: mappa.totale };
    }
  }
  return { tipo: 'nessuno' };
}

// ─── Mappa degli acquisti: ordini per giorno della settimana e fascia di tre ore ───────────────────────────────────
export const FASCE = [0, 3, 6, 9, 12, 15, 18, 21];
// Ore come sugli assi della mappa: «6a», «3p» in inglese (24 = mezzanotte, «12a»), «6:00», «24:00» in italiano.
const etichettaOra = h => (lingua() === 'en' ? `${h % 12 || 12}${h % 24 < 12 ? 'a' : 'p'}` : `${h}:00`);

/**
 * Ordini degli ultimi `giorni` (fino a `ora`) per giorno (righe, da lunedì) e fascia oraria (colonne):
 * {righe, colonne, valori[7][8], picco:[riga, colonna]|null, totale, testoPicco}. Vera in demo e nei dati reali.
 */
export function mappaAcquisti(stato = {}, ora, giorni = 90) {
  const da = piuGiorni(inizioGiorno(ora), -(giorni - 1));
  const valori = Array.from({ length: 7 }, () => FASCE.map(() => 0));
  let totale = 0;
  for (const o of stato.orders || []) {
    if (!(o?.t >= da && o.t <= ora)) continue;
    const d = new Date(o.t);
    valori[(d.getDay() + 6) % 7][Math.floor(d.getHours() / 3)] += 1;
    totale += 1;
  }
  let picco = null;
  valori.forEach((riga, r) => riga.forEach((v, c) => { if (v > 0 && (!picco || v > valori[picco[0]][picco[1]])) picco = [r, c]; }));
  const lunedi0 = new Date(2026, 0, 5); // un lunedì qualsiasi, per i nomi dei giorni nella lingua del pannello
  const nomeGiorno = (r, lungo) => senzaPunto(data(piuGiorni(lunedi0.getTime(), r), { weekday: lungo ? 'long' : 'short' }));
  return {
    // Nomi brevi come li dà la lingua: in italiano minuscoli («lun», «mar»). Con la maiuscola «Mar» lo strato delle
    // lingue lo prenderebbe per l'inglese «Mar» (marzo) e lo cambierebbe in «mar» solo in quella riga.
    righe: Array.from({ length: 7 }, (_, r) => nomeGiorno(r)),
    colonne: FASCE.map(etichettaOra),
    valori,
    picco,
    totale,
    testoPicco: picco
      ? t('più ordini {giorno} fra le {da} e le {a}', { giorno: nomeGiorno(picco[0], true), da: etichettaOra(FASCE[picco[1]]), a: etichettaOra(FASCE[picco[1]] + 3) })
      : t('nessun ordine in questo periodo'),
  };
}

// ─── Testi (t(): italiano nel codice, inglese in lingua/testi/moduli-conti.mjs) ─────────────────────────────────────
export const TESTI = {
  sottotitoloVendite: t('Ricavi, ordini e scontrino medio, divisi per canale.'),
  periodo: t('Periodo'),
  intervalli: { 30: t('30 giorni'), 90: t('90 giorni'), '12m': t('12 mesi') },
  ricavi: t('Ricavi'),
  ordini: t('Ordini'),
  medio: t('Scontrino medio'),
  pezzi: t('Pezzi venduti'),
  rispetto: { 30: t('rispetto ai 30 giorni prima'), 90: t('rispetto alle 13 settimane prima'), '12m': t('rispetto ai 12 mesi prima') },
  nienteDaConfrontare: t('niente da confrontare prima'),
  titoloGrafico: t('Ricavi per canale'),
  sottoGrafico: { giorno: t('Per giorno, ultimi 30 giorni'), settimana: t('Per settimana, ultime 13 settimane; l’ultima è in corso'), mese: t('Per mese, ultimi 12 mesi; l’ultimo è in corso') },
  perCanale: t('Per canale'),
  descrizione: (da, a, totale, picco, valorePicco) => t('Ricavi dal {da} al {a}: {totale} in tutto; il valore più alto è {valore} ({picco}).', { da, a, totale, picco, valore: valorePicco }),
  descrizioneVuota: (da, a) => t('Ricavi dal {da} al {a}: nessuna vendita.', { da, a }),
  storico: t('Demo: prima di ottobre ci sono solo i totali mensili, distribuiti sui giorni; ordini e pezzi sono stimati.'),
  vuotaTitolo: t('Nessuna vendita in questo periodo'),
  vuotaTesto: t('I ricavi compaiono qui con i primi ordini.'),
  meseTitolo: t('Mese per mese'),
  meseSotto: t('Ultimi 12 mesi · ricavi tolti rimborsi e annulli'),
  mese: t('Mese'),
  annoPrima: t("Rispetto all'anno prima"),
  finora: t('finora'),
  contaOrdini: n => (n === 1 ? t('{n} ordine', { n }) : t('{n} ordini', { n })),
  redditiziTitolo: t('I più redditizi'),
  redditiziSotto: t('Ricavi per prodotto · ultimi 30 giorni'),
  redditiziVuoti: t('Nessun prodotto venduto negli ultimi 30 giorni'),
  redditiziVuotiTesto: t('I prodotti compaiono qui dopo i primi ordini.'),
  // Visite
  visite: t('Visite'),
  ordiniVisite: t('Ordini online'),
  conversione: t('Conversione'),
  perVisita: t('Ricavo per visita'),
  perVisitaSotto: t('ricavi online per visita'),
  conversioneSotto: t('visite con acquisto'),
  ordiniVisiteSotto: t('dal negozio online'),
  ultimiGiorni: n => t('ultimi {n} giorni', { n }),
  intervalliVisite: { 7: t('7 giorni'), 30: t('30 giorni'), 90: t('90 giorni') },
  visitePrima: t('Un mese prima'),
  visiteTratteggio: t('Linea tratteggiata: gli stessi giorni un mese prima'),
  fontiTitolo: t('Da dove arrivano'),
  fontiSotto: n => t('Quota di visite · ultimi {n} giorni', { n }),
  fonti: t('Fonti'),
  fontiNomi: [t('Ricerca Google'), t('Diretto'), t('Pinterest e altri')],
  pagineTitolo: t('Pagine più viste'),
  nonMisurate: t('Le visite non sono ancora misurate: arriveranno con il negozio online o con Google Analytics. Gli ordini e la mappa degli acquisti qui sotto sono veri.'),
  nonMisurateBreve: t('non ancora misurate'),
  visiteVuote: t('Visite non ancora misurate'),
  visiteVuoteTesto: t('Il grafico si riempie quando il negozio online o Google Analytics mandano le visite.'),
  acquistiTitolo: t('Quando si compra'),
  acquistiSotto: picco => t('Ordini per giorno e fascia oraria · ultimi 90 giorni · {picco}', { picco }),
  acquistiCella: n => (n === 1 ? t('{n} ordine', { n }) : t('{n} ordini', { n })),
  pagineVuote: t('Nessuna pagina con visite misurate'),
};

/** Testi della Dashboard (moduli/cruscotto.js). */
export const TESTI_CRUSCOTTO = {
  regione: t('Vendite per canale'),
  titolo: { oggi: t('Vendite · oggi finora'), 7: t('Vendite · ultimi 7 giorni'), 30: t('Vendite · ultimi 30 giorni'), '6m': t('Vendite · ultimi 6 mesi'), '12m': t('Vendite · ultimi 12 mesi') },
  intervalli: { oggi: t('Oggi'), 7: t('7 giorni'), 30: t('30 giorni'), '6m': t('6 mesi'), '12m': t('12 mesi') },
  rispetto: {
    oggi: t('rispetto a una settimana fa, a quest’ora'), 7: t('rispetto ai 7 giorni prima'), 30: t('rispetto ai 30 giorni prima'),
    '6m': t('rispetto ai 6 mesi prima'), '12m': t('rispetto ai 12 mesi prima'),
  },
  prima: { oggi: t('Una settimana fa'), 7: t('7 giorni prima'), 30: t('30 giorni prima'), '6m': t('6 mesi prima'), '12m': t('Un anno prima') },
  primaVuoto: t('nessuna vendita nel periodo prima'),
  confronto: t('Periodo prima'),
  confrontoMostra: t('Mostra il periodo prima nel grafico'),
  canali: t('Canali'),
  obiettivoDi: mese => t('Obiettivo di {mese}', { mese }),
  mancano: n => (n === 0 ? t('ultimo giorno') : n === 1 ? t('manca 1 giorno') : t('mancano {n} giorni', { n })),
  oggi: (importo, n) => t('oggi {importo}, {ordini}', { importo, ordini: TESTI.contaOrdini(n) }),
  incassato: t('Incassato'),
  suObiettivo: (importo, obiettivo) => t('{importo} di {obiettivo}', { importo, obiettivo }),
  ritmo: t('Serve al giorno'),
  raggiunto: t('raggiunto'),
  mesePrima: mese => t('{mese} si è chiuso a', { mese }),
  cambiaObiettivo: t('Cambia l’obiettivo del mese'),
  obiettivo: t('Obiettivo del mese'),
  senzaObiettivo: t('da impostare'),
  spuntoTitolo: t('Nessuno spunto per ora'),
  spuntoTesto: t('Gli spunti arrivano quando le campagne e gli ordini danno qualcosa da confrontare.'),
  spuntoCampagna: (nome, importo) => t('{nome}: {importo} registrati dalla campagna', { nome, importo }),
  spuntoCampagnaTesto: (dopo, prima) => t('Ordini online nei due giorni dopo l’invio: {dopo}. Nei due giorni prima: {prima}.', { dopo, prima }),
  spuntoGiorno: giorno => t('Il giorno con più ordini è {giorno}', { giorno }),
  spuntoGiornoTesto: (n, totale) => t('{n} ordini su {totale} negli ultimi 90 giorni.', { n, totale }),
  // Tre numeri in cima al riquadro grande
  inCima: t('Oggi in breve'),
  oggiFinora: t('Oggi finora'),
  ultimi7: t('Ultimi 7 giorni'),
  ordiniOggi: t('Ordini di oggi'),
  suSettimana: t('su una settimana fa'),
  suSette: t('sui 7 giorni prima'),
  ordini14: t('Ordini al giorno, ultimi 14 giorni'),
  // Adesso
  adesso: t('Adesso'),
  sulNegozio: t('Sul negozio online'),
  persone: t('persone in visita'),
  navigano: t('Navigano'),
  carrelli: t('Carrelli aperti'),
  pagamento: t('Al pagamento'),
  conversione30: t('Conversione, 30 giorni'),
  traffico: t('Visite'),
  visiteVuoteTesto: t('Arrivano con il negozio online o con Google Analytics.'),
  // Testata e coda
  daPreparareTestata: n => (n === 0 ? t('nessun ordine da preparare') : n === 1 ? t('1 ordine da preparare') : t('{n} ordini da preparare', { n })),
  coda: (daPreparare, pronti, attesa) => [
    daPreparare === 1 ? t('1 ordine pagato che aspetta') : t('{n} ordini pagati che aspettano', { n: daPreparare }),
    pronti ? (pronti === 1 ? t('1 pronto da spedire') : t('{n} pronti da spedire', { n: pronti })) : '',
    attesa ? (attesa === 1 ? t('1 da pagare') : t('{n} da pagare', { n: attesa })) : '',
  ].filter(Boolean).join(' · '),
  bacheca: t('Bacheca'),
  imballato: t('Imballato'),
  articoli: n => (n === 1 ? t('{n} articolo', { n }) : t('{n} articoli', { n })),
  // Ultimi ordini
  ultimiOrdini: t('Ultimi ordini'),
  ultimiOrdiniSotto: t('Clicca una riga per aprirla'),
  vediTutti: t('Vedi tutti'),
  colonne: { ordine: t('Ordine'), cliente: t('Cliente'), articoli: t('Articoli'), arrivato: t('Arrivato'), canale: t('Canale'), totale: t('Totale'), stato: t('Stato') },
  alBanco: t('Cliente al banco'),
  senzaCliente: t('Cliente non indicato'),
  ultimiVuoti: t('Ancora nessun ordine'),
  ultimiVuotiTesto: t('I primi ordini compaiono qui appena arrivano.'),
  // Più venduti
  vendutiSotto: t('Pezzi venduti, ultimi 30 giorni'),
  diSempre: importo => t('{importo} da sempre', { importo }),
  // Quasi finiti, attività, nota in fondo
  esaurito: soglia => t('Esaurito · riordino a {soglia}', { soglia }),
  riordina: t('Riordina'),
  inArrivo: t('In arrivo'),
  nInArrivo: n => t('{n} in arrivo', { n }),
  riordinato: (n, nome) => t('Riordino di {n} {nome} segnato in arrivo', { n, nome }),
  inServizio: n => (n === 1 ? t('1 persona in servizio') : t('{n} persone in servizio', { n })),
  nota: giorno => t('Le cifre seguono gli ordini: contano quelli consegnati e in corso, non i rimborsi e gli annulli · {giorno}', { giorno }),
};

/** Testi di Products › Collections (moduli/quota-collezioni.js). */
export const TESTI_COLLEZIONI = {
  quota: (perc, pezzi) => (pezzi === 1 ? t('{perc} delle vendite · 1 pezzo in 30 giorni', { perc }) : t('{perc} delle vendite · {pezzi} pezzi in 30 giorni', { perc, pezzi })),
  titolo: t('Pezzi venduti per collezione'),
  sotto: t('Ultimi 30 giorni'),
  vuotoTitolo: t('Nessuna vendita negli ultimi 30 giorni'),
  vuotoTesto: t('Le barre compaiono con i primi ordini dei prodotti in collezione.'),
};
