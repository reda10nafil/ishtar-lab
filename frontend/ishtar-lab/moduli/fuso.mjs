// Calendario del negozio (piani, ticket 07, voce UX-06, 26/12/2026). Il giorno, la settimana e il mese dei conti iniziano
// nel fuso scritto in Impostazioni › Negozio, come sul server dei dati del negozio (backend, analisi/lib/periodi.ts:
// partiNelFuso e istante, stesso algoritmo e stessa tabella di casi in
// backend/piattaforma/packages/api/src/api/admin/analisi/lib/__tests__/fuso-casi.json). Prima il pannello contava nel
// fuso del computer: con il computer altrove i due conti non coincidevano.
//
// Nessun import: lo importano il kit (tools/bundle-p07.mjs), lingua/lingua.mjs e i moduli. Il fuso di ogni funzione è
// l'ultimo argomento; se manca vale quello della visita (`fusoAttivo`): globalThis.__ilFuso, che lo script del primo
// disegno di index.html legge dal browser prima di ogni modulo, per la modalità di dati attiva, e che resta fisso per
// tutta la visita (come la lingua). Se il negozio ne ha un altro, moduli.js lo salva e ricarica la pagina.
//
// I mesi vanno da 1 a 12, come sul server (non da 0 come `Date.getMonth`).

export const FUSO_PREDEFINITO = 'Europe/Rome'; // lo stesso del server (impostazioni/lettura.ts)

const validi = new Map();
/** Vero se il motore conosce il fuso IANA («Europe/Rome»). */
export function fusoValido(fuso) {
  if (typeof fuso !== 'string' || !fuso.trim()) return false;
  if (!validi.has(fuso)) {
    let ok = true;
    try { new Intl.DateTimeFormat('en-GB', { timeZone: fuso }); } catch { ok = false; }
    validi.set(fuso, ok);
  }
  return validi.get(fuso);
}

/** Fuso della visita: quello letto al primo disegno, oppure quello predefinito del negozio. */
export const fusoAttivo = () => (fusoValido(globalThis.__ilFuso) ? globalThis.__ilFuso : FUSO_PREDEFINITO);

const formati = new Map();
const formato = fuso => {
  let f = formati.get(fuso);
  if (!f) {
    f = new Intl.DateTimeFormat('en-GB', { timeZone: fuso, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' });
    formati.set(fuso, f);
  }
  return f;
};

// Distanza fra l'ora scritta nel fuso e UTC, in millisecondi. I fusi cambiano solo ai quarti d'ora, quindi basta
// calcolarla una volta per quarto d'ora: le pagine la chiedono per ogni ordine.
const QUARTO = 9e5;
const scarti = new Map();
function scarto(t, fuso) {
  if (!Number.isFinite(t)) return 0;
  const q = Math.floor(t / QUARTO), chiave = `${fuso}|${q}`;
  let s = scarti.get(chiave);
  if (s === undefined) {
    const inizio = q * QUARTO;
    const p = {};
    for (const { type, value } of formato(fuso).formatToParts(inizio)) p[type] = Number(value);
    s = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - inizio;
    if (scarti.size > 100000) scarti.clear();
    scarti.set(chiave, s);
  }
  return s;
}

/** Parti dell'istante `t` (ms o Date) nel fuso: {anno, mese 1-12, giorno, ora, minuto, secondo, millisecondo, settimana 0 = domenica}. */
export function partiNelFuso(t, fuso = fusoAttivo()) {
  const ms = typeof t === 'string' ? Date.parse(t) : +t;
  const d = new Date(ms + scarto(ms, fuso));
  return { anno: d.getUTCFullYear(), mese: d.getUTCMonth() + 1, giorno: d.getUTCDate(), ora: d.getUTCHours(), minuto: d.getUTCMinutes(), secondo: d.getUTCSeconds(), millisecondo: d.getUTCMilliseconds(), settimana: d.getUTCDay() };
}

/**
 * Istante (ms) in cui il fuso segna quella data e ora. Valori fuori misura scorrono come in `Date.UTC` (giorno 0 = l'ultimo
 * del mese prima, mese 13 = gennaio dopo). Al cambio dell'ora legale, come `new Date(…)` sul computer: un'ora che non
 * esiste (le 2:30 dell'ultima domenica di marzo a Roma, la mezzanotte del cambio a Santiago) va avanti, un'ora che c'è due
 * volte (le 2:30 dell'ultima domenica di ottobre) è la prima. Lo stesso algoritmo sul server (analisi/lib/periodi.ts).
 */
export function istante({ anno, mese = 1, giorno = 1, ora = 0, minuto = 0, secondo = 0, millisecondo = 0 }, fuso = fusoAttivo()) {
  const scritta = Date.UTC(anno, mese - 1, giorno, ora, minuto, secondo, millisecondo);
  if (!Number.isFinite(scritta)) return NaN;
  // Gli scarti un giorno prima e un giorno dopo: se sono uguali non c'è un cambio vicino.
  const prima = scarto(scritta - 864e5, fuso), dopo = scarto(scritta + 864e5, fuso);
  const a = scritta - prima, b = scritta - dopo;
  const giusta = x => x + scarto(x, fuso) === scritta;
  if (giusta(a) && giusta(b)) return Math.min(a, b);
  if (giusta(a)) return a;
  if (giusta(b)) return b;
  return a; // ora saltata: con lo scarto di prima cade dopo il salto
}

/** Inizio del giorno di `t`. */
export function inizioGiorno(t, fuso = fusoAttivo()) {
  const { anno, mese, giorno } = partiNelFuso(t, fuso);
  return istante({ anno, mese, giorno }, fuso);
}
/** Inizio del giorno che viene `n` giorni dopo quello di `t` (n negativo: prima). */
export function piuGiorni(t, n, fuso = fusoAttivo()) {
  const { anno, mese, giorno } = partiNelFuso(t, fuso);
  return istante({ anno, mese, giorno: giorno + n }, fuso);
}
/** La stessa ora, `n` giorni dopo (negativo: prima): con il cambio dell'ora in mezzo non sono n × 24 ore. */
export function stessaOraPiuGiorni(t, n, fuso = fusoAttivo()) {
  const p = partiNelFuso(t, fuso);
  return istante({ ...p, giorno: p.giorno + n }, fuso);
}
/** Inizio del mese che viene `n` mesi dopo quello di `t` (0: il mese di `t`). */
export function inizioMese(t, n = 0, fuso = fusoAttivo()) {
  const { anno, mese } = partiNelFuso(t, fuso);
  return istante({ anno, mese: mese + n }, fuso);
}
/** Inizio del lunedì della settimana di `t`. */
export function lunedi(t, fuso = fusoAttivo()) {
  const p = partiNelFuso(t, fuso);
  return istante({ anno: p.anno, mese: p.mese, giorno: p.giorno - ((p.settimana + 6) % 7) }, fuso);
}
/** Giorni del mese di `t` (28-31). */
export function giorniDelMese(t, fuso = fusoAttivo()) {
  const { anno, mese } = partiNelFuso(t, fuso);
  return new Date(Date.UTC(anno, mese, 0)).getUTCDate();
}
const due = n => String(n).padStart(2, '0');
/** Giorno di `t` nel calendario del negozio: «AAAA-MM-GG». */
export function chiaveGiorno(t, fuso = fusoAttivo()) {
  const { anno, mese, giorno } = partiNelFuso(t, fuso);
  return `${anno}-${due(mese)}-${due(giorno)}`;
}
/** Mese di `t`: «AAAA-MM». */
export function chiaveMese(t, fuso = fusoAttivo()) {
  const { anno, mese } = partiNelFuso(t, fuso);
  return `${anno}-${due(mese)}`;
}
/** Istante di un giorno «AAAA-MM-GG» del calendario a quell'ora del negozio; NaN se il giorno non è scritto così. */
export function istanteDelGiorno(chiave, { ora = 0, minuto = 0, secondo = 0 } = {}, fuso = fusoAttivo()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(chiave ?? ''));
  return m ? istante({ anno: +m[1], mese: +m[2], giorno: +m[3], ora, minuto, secondo }, fuso) : NaN;
}
/**
 * Un giorno del calendario da scrivere (nome del giorno o del mese, «5 gen»), senza fusi: mezzogiorno UTC di quel giorno,
 * da formattare con `timeZone: 'UTC'`. Per i giorni che non sono istanti (scadenze, giorni delle fatture, nomi dei giorni).
 */
export const giornoUtc = (anno, mese, giorno) => new Date(Date.UTC(anno, mese - 1, giorno, 12));
