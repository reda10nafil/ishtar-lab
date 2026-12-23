// Regole del collegamento fra i moduli del pannello e il database, senza DOM né rete (verifiche/moduli.test.mjs).
//
// Il pannello originale tiene tutti i dati in un unico stato (lumelle:data). In modalità «dati reali» ogni adattatore
// sostituisce una parte di quello stato con i record del database, tradotti nella forma che le pagine originali già
// sanno mostrare. Le azioni delle pagine cambiano lo stato come prima: qui si confronta lo stato con l'ultima copia
// letta dal server e si ricavano creazioni, modifiche ed eliminazioni da inviare alle API. Il server resta la fonte:
// dopo ogni invio si rilegge, e una modifica rifiutata torna al valore salvato.
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-dati.mjs.
import { t } from '../lingua/lingua.mjs';

export const MODALITA = 'ishtar:modalita-dati';
export const FOTO_DEMO = 'ishtar:snapshot-demo';

// Copia profonda e confronto stabile: le pagine cambiano gli oggetti sul posto.
export const copia = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
export const uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Differenze fra l'ultima copia del server e lo stato attuale di un elenco, per id.
export function differenzeElenco(prima = [], dopo = []) {
  const vecchi = new Map(prima.map(x => [String(x.id), x]));
  const nuovi = [], cambiati = [], rimossi = [];
  const visti = new Set();
  for (const x of dopo || []) {
    const id = String(x?.id);
    visti.add(id);
    const v = vecchi.get(id);
    if (!v) nuovi.push(x);
    else if (!uguali(v, x)) cambiati.push({ prima: v, dopo: x });
  }
  for (const [id, v] of vecchi) if (!visti.has(id)) rimossi.push(v);
  return { nuovi, cambiati, rimossi };
}

// Campi cambiati fra due versioni di un record (primo livello).
export const campiCambiati = (prima = {}, dopo = {}) =>
  [...new Set([...Object.keys(prima), ...Object.keys(dopo)])].filter(k => !uguali(prima[k], dopo[k]));

// Nome unico del pannello → nome e cognome delle API (la prima parola è il nome).
export function divisoNome(nome) {
  const parti = String(nome ?? '').trim().split(/\s+/).filter(Boolean);
  return { nome: parti[0] || '', cognome: parti.slice(1).join(' ') };
}
export const unitoNome = (nome, cognome) => [nome, cognome].map(s => String(s ?? '').trim()).filter(Boolean).join(' ');

// Data ISO o millisecondi → millisecondi (le pagine originali lavorano con Date.now()).
export const ms = v => v === null || v === undefined || v === '' ? null : typeof v === 'number' ? v : Date.parse(v) || null;

// Un errore che dice all'utente che quella modifica non si può salvare nei dati reali: il valore torna com'era.
export class NonSupportato extends Error {
  constructor(messaggio) { super(messaggio); this.name = 'NonSupportato'; }
}

// Ordine in cui applicare i passi: prima le eliminazioni (liberano codici ed email), poi modifiche, poi creazioni.
export function piano(diff) {
  return [
    ...diff.rimossi.map(x => ({ tipo: 'elimina', prima: x })),
    ...diff.cambiati.map(c => ({ tipo: 'aggiorna', prima: c.prima, dopo: c.dopo })),
    ...diff.nuovi.map(x => ({ tipo: 'crea', dopo: x })),
  ];
}

// Gruppi che passano insieme ai dati reali: gli ordini rimandano a clienti e prodotti, i resi agli ordini, le trattative
// ai rivenditori. Un gruppo diventa reale solo se tutti i suoi elenchi hanno un adattatore e sono stati letti.
export function chiaviPronte(adattatori, letti) {
  const gruppi = new Map();
  for (const a of adattatori) {
    const g = a.gruppo || a.chiave;
    if (!gruppi.has(g)) gruppi.set(g, []);
    gruppi.get(g).push(a.chiave);
  }
  const pronte = new Set();
  for (const chiavi of gruppi.values()) if (chiavi.every(k => letti.has(k))) chiavi.forEach(k => pronte.add(k));
  return pronte;
}

// Tornando alla demo: quali elenchi della copia salvata rimettere nello stato. Arrivando dai dati reali si rimettono tutti,
// anche quelli non letti in questa sessione (server spento o ancora in attesa): lo stato conserva i dati reali dell'ultima
// volta e la demo li mostrerebbe come suoi. Già in demo si toccano solo quelli diventati reali, così le modifiche restano.
export function valoriDemo(foto, reali, soloReali, daReale) {
  const chiavi = daReale ? Object.keys(foto) : [...reali].filter(k => foto[k] !== undefined);
  return Object.fromEntries(chiavi.filter(k => !soloReali.includes(k)).map(k => [k, foto[k]]));
}

// Un adattatore che non può ancora salvare (per esempio un nome svuotato mentre si scrive) restituisce RIMANDA: niente
// rilettura, il valore della pagina resta e si riprova alla modifica successiva.
export const RIMANDA = 'ishtar:rimanda';

// Elenchi cambiati dalla pagina mentre il salvataggio era in corso: la rilettura non li copre, si salvano di nuovo.
export function cambiateIntanto(chiavi, inviati, stato) {
  return new Set((inviati ? chiavi : []).filter(k => inviati.has(k) && !uguali(stato?.[k], inviati.get(k))));
}

// Una pagina non toglie mai più record insieme: se succede è un errore, e annullare o eliminare record veri non si
// può disfare.
export function unoAllaVolta(ctx, chiave, cosa) {
  const rimasti = new Set((ctx.stato?.[chiave] || []).map(x => String(x.id)));
  const tolti = (ctx.server?.get?.(chiave) || []).filter(x => !rimasti.has(String(x.id)));
  if (tolti.length > 1) throw new NonSupportato(t('Più {cosa} spariti insieme dal pannello: nessuno è stato eliminato o annullato.', { cosa }));
}
