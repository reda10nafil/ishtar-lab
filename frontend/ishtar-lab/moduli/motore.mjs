// Regole del collegamento fra i moduli del pannello e il database, senza DOM né rete (verifiche/moduli.test.mjs).
//
// Il pannello originale tiene tutti i dati in un unico stato (lumelle:data). In modalità «dati reali» ogni adattatore
// sostituisce una parte di quello stato con i record del database, tradotti nella forma che le pagine originali già
// sanno mostrare. Le azioni delle pagine cambiano lo stato come prima: qui si confronta lo stato con l'ultima copia
// letta dal server e si ricavano creazioni, modifiche ed eliminazioni da inviare alle API. Il server resta la fonte:
// dopo ogni invio si rilegge, e una modifica rifiutata torna al valore salvato.
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-dati.mjs.
import { t } from '../lingua/lingua.mjs';

export { MODALITA } from './modalita.mjs';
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

// Rilettura di un elenco che la pagina ha cambiato mentre si leggeva (S02 dei salvataggi, consulente 27/12/2026). Prima la
// pagina teneva le sue righe intere: con la rilettura chiesta da un'altra finestra il giro dopo avrebbe riscritto i record
// appena salvati di là coi valori vecchi, e una creazione rifiutata ripartiva a ogni giro. Ora: le righe del database con
// sopra le sole modifiche della pagina fatte dopo la base (ciò che il giro ha inviato, o l'ultima copia del server), campo
// per campo; sullo stesso campo vince la pagina. Una riga creata altrove resta; una tolta dalla pagina resta tolta (parte
// l'eliminazione); una creata dalla pagina e non ancora inviata resta al suo posto; una che il database non ha e che era
// nella base (tolta altrove, o creazione non riuscita) cade senza ripartire. `caduti`: righe cadute che la pagina aveva
// cambiato: le loro modifiche restano fra quelle in attesa (attese.mjs).
// Un campo a voci (`aVoci`: attese.mjs) si rifonde voce per voce. Della pagina restano quelle diverse da ciò che è partito (b) o da
// com'erano nel database prima (`prima`: anche un passo non riuscito); una cambiata altrove resta com'è lì.
const aMappa = v => (Array.isArray(v) ? new Map(v.map(x => [String(x), x])) : v && typeof v === 'object' ? new Map(Object.entries(v)) : null);
function rifondi(riga, b, p, v) {
  const r = aMappa(riga), da = aMappa(b), a = aMappa(p), era = aMappa(v) ?? da;
  if (!r || !da || !a) return undefined;
  for (const x of new Set([...da.keys(), ...a.keys(), ...era.keys()])) {
    if (uguali(da.get(x), a.get(x)) && uguali(era.get(x), a.get(x))) continue;
    if (a.has(x)) r.set(x, a.get(x)); else r.delete(x);
  }
  return copia(Array.isArray(riga) ? [...r.values()] : Object.fromEntries(r));
}
export function ribasa(letti, base, attuale, { tipo, aVoci = [], prima } = {}) {
  const sopra = (riga, b, p, v) => {
    for (const c of new Set([...Object.keys(b || {}), ...Object.keys(p || {})])) {
      if (uguali(p?.[c], b?.[c])) continue;
      const fuso = aVoci.includes(c) ? rifondi(riga[c], b?.[c], p?.[c], v?.[c]) : undefined;
      if (fuso !== undefined) riga[c] = fuso;
      else if (p?.[c] === undefined) delete riga[c];
      else riga[c] = copia(p[c]);
    }
    return riga;
  };
  if (tipo === 'oggetto') {
    if (!attuale || typeof attuale !== 'object') return { valore: copia(letti), caduti: [] };
    return { valore: sopra(copia(letti ?? {}), base, attuale, prima), caduti: [] };
  }
  const id = x => String(x?.id);
  const nelDb = new Set((letti || []).map(id)), inBase = new Map((base || []).map(x => [id(x), x])), inPagina = new Map((attuale || []).map(x => [id(x), x]));
  const valore = [], caduti = [];
  for (const x of letti || []) {
    const k = id(x), b = inBase.get(k), p = inPagina.get(k);
    if (b && !p) continue;
    if (!p) valore.push(copia(x));
    else if (!b) valore.push(copia(p));
    else valore.push(sopra(copia(x), b, p, (Array.isArray(prima) ? prima : []).find(y => id(y) === k)));
  }
  (attuale || []).forEach((x, i) => {
    const k = id(x);
    if (nelDb.has(k)) return;
    const b = inBase.get(k);
    if (!b) valore.splice(Math.min(i, valore.length), 0, copia(x));
    else if (!uguali(b, x)) caduti.push(k);
  });
  return { valore, caduti };
}

// Una pagina non toglie mai più record insieme: se succede è un errore, e annullare o eliminare record veri non si
// può disfare.
export function unoAllaVolta(ctx, chiave, cosa) {
  const rimasti = new Set((ctx.stato?.[chiave] || []).map(x => String(x.id)));
  const tolti = (ctx.server?.get?.(chiave) || []).filter(x => !rimasti.has(String(x.id)));
  if (tolti.length > 1) throw new NonSupportato(t('Più {cosa} spariti insieme dal pannello: nessuno è stato eliminato o annullato.', { cosa }));
}

// Tipo di un errore di salvataggio o di lettura (ticket 07). «rete»: il server del pannello o quello dei dati non
// risponde (0 = richiesta non partita, 502-504 = il ponte non arriva al server dei dati); «conflitto»: il server dice che
// il dato è cambiato altrove (409, 412; oggi lo fanno catalogo, magazzino e chat, gli altri elenchi tengono l'ultima
// scrittura); «non-supportato»: il pannello non sa fare quella modifica nei dati reali; «rifiuto»: il server ha detto
// di no, col suo messaggio.
export function tipoErrore(e) {
  if (e instanceof NonSupportato) return 'non-supportato';
  const stato = Number(e?.stato);
  if (stato === 0 || (stato >= 502 && stato <= 504)) return 'rete';
  if (stato === 409 || stato === 412) return 'conflitto';
  return 'rifiuto';
}

// I campi di primo livello che un passo fallito aveva cambiato tornano com'erano, se la pagina non li ha cambiati di
// nuovo nel frattempo: quelli cambiati dopo sono una modifica nuova e partono col salvataggio successivo.
function disfaCampi(attuale, prima, dopo) {
  if (!attuale || typeof attuale !== 'object' || Array.isArray(attuale)) return copia(prima);
  const r = copia(attuale);
  for (const k of campiCambiati(prima, dopo)) {
    if (!uguali(r[k], dopo?.[k])) continue;
    if (prima?.[k] === undefined) delete r[k]; else r[k] = copia(prima[k]);
  }
  return r;
}

// Dopo un salvataggio con passi non riusciti e senza rilettura (server spento), il pannello torna a ciò che il database
// ha davvero: dal valore attuale, che può avere modifiche fatte intanto, si disfano soltanto i passi falliti. Una
// creazione fallita sparisce, una modifica fallita rimette i campi di prima, un'eliminazione fallita rimette il record
// dov'era. Nessuna scrittura fallita riparte da sola: una vendita o un rimborso arrivati al server ma rimasti senza
// risposta si doppierebbero (ticket 07). `riusciti[i]` dice se il passo i è arrivato.
export function disfaFalliti(attuale, passi, riusciti, { tipo, prima } = {}) {
  if (tipo === 'oggetto') return passi.reduce((v, p, i) => (riusciti[i] ? v : disfaCampi(v, p.prima, p.dopo)), copia(attuale));
  const id = x => String(x?.id);
  let elenco = copia(attuale || []);
  // Un eliminato torna dopo il suo vicino di prima ancora presente (o prima di quello che lo seguiva): l'indice di prima
  // non basta, perché nel frattempo l'elenco può avere elementi nuovi in testa.
  const rimetti = voce => {
    const ordine = (prima || []).map(id), k = ordine.indexOf(id(voce)), dove = j => elenco.findIndex(x => id(x) === ordine[j]);
    for (let j = k - 1; k >= 0 && j >= 0; j--) if (dove(j) >= 0) return elenco.splice(dove(j) + 1, 0, copia(voce));
    for (let j = k + 1; k >= 0 && j < ordine.length; j++) if (dove(j) >= 0) return elenco.splice(dove(j), 0, copia(voce));
    return k < 0 ? elenco.push(copia(voce)) : elenco.splice(Math.min(k, elenco.length), 0, copia(voce));
  };
  passi.forEach((p, i) => {
    if (riusciti[i]) return;
    if (p.tipo === 'crea') elenco = elenco.filter(x => id(x) !== id(p.dopo));
    else if (p.tipo === 'aggiorna') elenco = elenco.map(x => (id(x) === id(p.dopo) ? disfaCampi(x, p.prima, p.dopo) : x));
    else if (p.tipo === 'elimina' && !elenco.some(x => id(x) === id(p.prima))) rimetti(p.prima);
  });
  return elenco;
}

// Copia del server con sopra un passo appena confermato (S02 dei salvataggi): finché la rilettura non arriva, il diario
// confronta la pagina con questa. Altrimenti ciò che il server ha già tornerebbe «mai partito», e dopo un crash si invierebbe
// due volte (una spesa: il suo id nel database il pannello non lo conosce).
export function conPasso(valore, p, { tipo } = {}) {
  const fondi = x => {
    const r = copia(x) ?? {};
    for (const k of campiCambiati(p.prima ?? {}, p.dopo ?? {})) { if (p.dopo?.[k] === undefined) delete r[k]; else r[k] = copia(p.dopo[k]); }
    return r;
  };
  if (tipo === 'oggetto') return fondi(valore);
  const id = x => String(x?.id), elenco = Array.isArray(valore) ? valore : [];
  if (p.tipo === 'crea') return [...elenco.filter(x => id(x) !== id(p.dopo)), copia(p.dopo)];
  if (p.tipo === 'elimina') return elenco.filter(x => id(x) !== id(p.prima));
  return elenco.map(x => (id(x) === id(p.dopo) ? fondi(x) : x));
}

// Avviso dopo un salvataggio non riuscito del tutto (ticket 07): quante modifiche sono arrivate, perché le altre no e che
// cosa mostra adesso il pannello. «Valori del database» solo se la rilettura è riuscita davvero; senza rilettura il
// pannello mostra gli ultimi valori letti, con le modifiche arrivate, e li aggiorna quando il server torna.
// S02 dei salvataggi: `resta` = modifiche di questo salvataggio rimaste davvero fra quelle in attesa dopo la rilettura
// (attese.mjs): l'avviso lo dice. Con la risposta persa il database ha già il valore, la modifica esce e la frase non c'è.
export const fraseAttese = n => (n === 1 ? t('La modifica resta fra quelle in attesa, in «Origine dei dati».') : t('Le {n} modifiche restano fra quelle in attesa, in «Origine dei dati».', { n }));

export function testoSalvataggio({ elenco, totale, errori, riletto, resta = 0 }) {
  const e = errori[0], tipo = tipoErrore(e), fatti = totale - errori.length;
  const motivo = tipo === 'rete' ? t('il server non risponde') : tipo === 'conflitto' ? t('nel frattempo è stato cambiato altrove')
    : String(e?.message || t('errore sconosciuto')).trim().replace(/\.$/, '');
  const testa = fatti === 1 ? t('Salvata 1 modifica su {totale} ({elenco}); le altre no: {motivo}.', { totale, elenco, motivo })
    : fatti > 1 ? t('Salvate {fatti} modifiche su {totale} ({elenco}); le altre no: {motivo}.', { fatti, totale, elenco, motivo })
      : tipo === 'non-supportato' ? `${motivo}.` : t('Non salvato ({elenco}): {motivo}.', { elenco, motivo });
  const coda = !riletto ? t('Il pannello mostra di nuovo gli ultimi valori letti dal database e li aggiorna quando il server risponde.')
    : tipo === 'conflitto' ? t('Il pannello mostra la versione del database: rifai la modifica.') : t('Il pannello mostra i valori del database.');
  return `${testa} ${coda}${resta > 0 ? ` ${fraseAttese(resta)}` : ''}`;
}

// Frasi di successo (S01b dei salvataggi, UX-03, consulente 27/12/2026). Una scrittura è una richiesta non GET.
export const eScrittura = metodo => String(metodo || 'GET').toUpperCase() !== 'GET';

// Esito di un elenco in un giro di salvataggio: pulito se tutti i suoi passi sono arrivati (né rimandati né falliti) e almeno
// una scrittura è partita. Un passo «arrivato» senza scritture (registro delle attività, campi solo del browser) non basta:
// nel database non c'è niente che lo confermi.
export const elencoPulito = (esiti, scritture) => esiti.length > 0 && esiti.every(x => x === true) && scritture > 0;

// Esito, per un elenco, del primo giro di salvataggio partito dopo il giro numero `dopo` che lo ha toccato (moduli.js,
// esitiGiri: { n, toccati, elenchi, errori, finito }). «pulito»: elenco pulito e nessun errore in tutto il giro; «errore»
// altrimenti; «attesa» se quel giro non è finito; «niente» se nessun giro partito dopo ha toccato l'elenco.
export function esitoDopo(giri = [], dopo = 0, chiave) {
  for (const g of giri) {
    if (!(g.n > dopo) || !g.toccati?.has(chiave)) continue;
    if (!g.finito) return 'attesa';
    return g.elenchi?.get(chiave)?.pulito && !g.errori ? 'pulito' : 'errore';
  }
  return 'niente';
}
