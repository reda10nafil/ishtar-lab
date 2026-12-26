// Aiuti puri della pagina Chats: nessun DOM e nessuna richiesta (provati in verifiche/chat-casella.test.mjs).
// Gli orari usano l'orologio vero: gli aiuti del kit per le date seguono l'orologio dimostrativo, fermo al 30/10/2026.
// Testi scritti in inglese con tr() (fase 2, lingue): l'italiano sta in lingua/testi/chat.mjs.
import {tr, lingua, locale} from '../lingua/lingua.mjs';
import {fusoAttivo, inizioGiorno, partiNelFuso} from '../moduli/fuso.mjs';

/** Riempie i {segnaposto} di un testo già tradotto con tr() (tr non li sostituisce). Un valore non viene riletto. */
export const riempi = (testo, valori = {}) => String(testo).replace(/\{(\w+)\}/g, (m, k) => (k in valori ? String(valori[k]) : m));
// Testo inglese che in italiano ha già un'altra traduzione (schede, segmenti): in italiano si usa la voce con il contesto
// fra parentesi, come data-il-chiave nei bundle; in inglese resta il testo di sempre.
export const conContesto = (italiano, inglese) => (lingua() === 'it' ? italiano : inglese);

const CANALI = {telegram: 'Telegram', email: 'Email', sito: tr('Site chat'), whatsapp: 'WhatsApp', instagram: 'Instagram', messenger: 'Messenger'};
const STATI = {aperta: tr('Open'), in_attesa: tr('Waiting for customer'), chiusa: conContesto(tr('Closed (chat)'), 'Closed')};

export const etichettaCanale = canale => CANALI[canale] ?? String(canale ?? '');
export const etichettaStato = stato => STATI[stato] ?? String(stato ?? '');
/**
 * Mai vuoto: l'avatar del kit ricava le iniziali dal nome. Un visitatore della chat del sito senza nome è «Visitor» con
 * le ultime 4 lettere della sua identità (`identita_id` nelle righe dell'elenco, `id` nell'identità): lo stesso nome
 * nell'elenco e nella conversazione aperta.
 */
export const nomeContatto = contatto => contatto?.nome?.trim() || contatto?.recapito?.trim()
  || (contatto?.canale === 'sito' ? visitatore(contatto) : tr('Customer'));
const visitatore = contatto => {
  const id = String(contatto?.identita_id ?? contatto?.id ?? '');
  return id ? riempi(tr('Visitor {id}'), {id: id.slice(-4).toUpperCase()}) : tr('Visitor');
};

/** Nome ed email della chat del sito li scrive il visitatore: si dice in chiaro che nessuno li ha verificati. */
export function notaSito(identita) {
  if (identita?.canale !== 'sito') return null;
  const nome = Boolean(identita.nome?.trim()), email = Boolean(identita.recapito?.trim());
  if (!nome && !email) return null;
  return nome && email ? tr('Name and email typed by the visitor, not verified.')
    : nome ? tr('Name typed by the visitor, not verified.') : tr('Email typed by the visitor, not verified.');
}

/** Pagina da cui il visitatore ha scritto, come testo (mai un collegamento): dominio e percorso, al massimo 80 caratteri. */
export function testoPagina(pagina) {
  let url;
  try { url = new URL(String(pagina ?? '')); } catch { return null; }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  let percorso = url.pathname;
  try { percorso = decodeURI(percorso); } catch { /* percorso lasciato codificato */ }
  const caratteri = [...riempi(tr('From {pagina}'), {pagina: `${url.host}${percorso === '/' ? '' : percorso}`})];
  return caratteri.length > 80 ? `${caratteri.slice(0, 79).join('')}…` : caratteri.join('');
}

/** Messaggi del visitatore sotto cui mostrare la pagina: il primo con una pagina e poi solo quando cambia. */
export function pagineDaMostrare(messaggi) {
  const mostra = new Set();
  let ultima = null;
  for (const m of messaggi ?? []) {
    const pagina = m?.direzione === 'entrata' ? m.sito?.pagina ?? null : null;
    if (!pagina) continue;
    if (pagina !== ultima) mostra.add(m.id);
    ultima = pagina;
  }
  return mostra;
}

// Lingua e fuso del negozio (ticket 07, UX-06) restano gli stessi per tutta la visita: i formati si creano una volta sola.
const FUSO = fusoAttivo();
const ORA = new Intl.DateTimeFormat(locale(), {timeZone: FUSO, hour: '2-digit', minute: '2-digit'});
const SETTIMANA = new Intl.DateTimeFormat(locale(), {timeZone: FUSO, weekday: 'short'});
const GIORNO = new Intl.DateTimeFormat(locale(), {timeZone: FUSO, day: 'numeric', month: 'short'});
const GIORNO_ANNO = new Intl.DateTimeFormat(locale(), {timeZone: FUSO, day: 'numeric', month: 'short', year: 'numeric'});

const istante = quando => new Date(quando).getTime();
const mezzanotte = t => inizioGiorno(t, FUSO);
// Giorni di calendario fra le due date (nel fuso del negozio); l'arrotondamento assorbe i giorni di 23 o 25 ore.
const giorniFa = (t, adesso) => Math.round((mezzanotte(adesso) - mezzanotte(t)) / 864e5);
const giorno = (t, adesso) => (partiNelFuso(t, FUSO).anno === partiNelFuso(adesso, FUSO).anno ? GIORNO : GIORNO_ANNO).format(t);

/** Orario dell'ultimo messaggio nell'elenco: «now», «5 min», «09:05», «Yesterday», «Tue», «6 Nov», «25 Dec 2025». */
export function quandoElenco(quando, adesso = Date.now()) {
  const t = istante(quando);
  if (!Number.isFinite(t)) return '';
  const trascorso = adesso - t;
  if (trascorso < 60e3) return tr('now');
  if (trascorso < 3600e3) return `${Math.floor(trascorso / 60e3)} min`;
  const giorni = giorniFa(t, adesso);
  if (giorni <= 0) return ORA.format(t);
  if (giorni === 1) return tr('Yesterday');
  if (giorni <= 6) return SETTIMANA.format(t);
  return giorno(t, adesso);
}

/** Orario sotto un messaggio: «09:05», «Yesterday, 23:59», «10 Nov, 14:00», «25 Dec 2025, 14:00». */
export function quandoMessaggio(quando, adesso = Date.now()) {
  const t = istante(quando);
  if (!Number.isFinite(t)) return '';
  const giorni = giorniFa(t, adesso), ora = ORA.format(t);
  if (giorni <= 0) return ora;
  if (giorni === 1) return riempi(tr('Yesterday, {ora}'), {ora});
  return `${giorno(t, adesso)}, ${ora}`;
}

/** Importo nella valuta dell'ordine (gli importi di Medusa sono già in unità intere, per esempio 37.5). */
export function soldi(importo, valuta = 'eur') {
  const numero = Number(importo) || 0, codice = String(valuta || 'eur').toUpperCase();
  try {
    return new Intl.NumberFormat(locale(), {style: 'currency', currency: codice, useGrouping: 'always'}).format(numero);
  } catch {
    return `${numero.toFixed(2)} ${codice}`;
  }
}

const ORDINI = {
  completed: [tr('Completed'), 'good'], canceled: [tr('Cancelled'), 'bad'], pending: [tr('Pending'), 'warn'],
  requires_action: [tr('Needs action'), 'warn'], archived: [conContesto(tr('Archived (order)'), 'Archived'), 'plain'], draft: [tr('Draft'), 'plain'],
};

/** Stato di un ordine con il tono dei `pill` del kit (good, bad, warn, plain). */
export function statoOrdine(stato) {
  const noto = ORDINI[stato];
  if (noto) return {testo: noto[0], tono: noto[1]};
  const testo = String(stato ?? '').replace(/_/g, ' ');
  return {testo: testo.charAt(0).toUpperCase() + testo.slice(1), tono: 'plain'};
}

/** Indirizzo dell'elenco nel ponte: stato e numero di righe sempre, canale e ricerca solo se presenti. */
export function percorsoElenco({stato = 'aperte', canale = '', q = '', quante = 50} = {}) {
  const parametri = new URLSearchParams({stato, limit: String(quante)});
  if (canale) parametri.set('canale', canale);
  if (q?.trim()) parametri.set('q', q.trim());
  return `/api/conversazioni?${parametri}`;
}

/**
 * Messaggi da mostrare: quelli del server nell'ordine ricevuto, poi le risposte ancora in attesa di quella conversazione.
 * Una risposta che il server ha già (stesso `id_client`) compare una volta sola, come riga del server, con l'esito
 * dell'ultimo tentativo fatto da qui: `inviando` (in corso: «Sending…» e nessun pulsante) oppure `tentativo` (non riuscito:
 * il motivo). `rimandate`: id delle risposte incerte già rimandate come risposte nuove.
 */
export function unisci(messaggi = [], inSospeso = [], conversazione_id, rimandate = []) {
  const mie = inSospeso.filter(r => r.conversazione_id === conversazione_id);
  const perId = new Map(mie.map(r => [r.id_client, r]));
  const giaRimandate = new Set(rimandate);
  const presenti = new Set();
  const server = messaggi.map(m => {
    if (!m.id_client) return m;
    presenti.add(m.id_client);
    const voce = perId.get(m.id_client);
    let riga = m;
    if (voce?.fase === 'invio') riga = {...riga, inviando: true};
    else if (voce) riga = {...riga, tentativo: {fase: voce.fase, errore: voce.errore}};
    if (giaRimandate.has(m.id_client)) riga = {...riga, rimandata: true};
    return riga;
  });
  return [...server, ...mie.filter(r => !presenti.has(r.id_client)).map(r => ({...r, locale: true}))];
}

/** Id dell'ultimo messaggio del server mostrato dalla pagina (`ultimo_visto` delle richieste), oppure null. */
export const ultimoVisto = messaggi => (messaggi?.length ? messaggi[messaggi.length - 1].id : null);

const NON_CONFERMATO = tr('Not confirmed: the customer may have received it.');
const IN_CODA_DA = 60e3;
// La verifica della chat del sito decide in pochi minuti: oltre questo tempo non sta girando (connettore da sistemare).
const VERIFICA_SITO = 10 * 60e3;

/**
 * Riga di stato sotto una risposta del team, con l'azione possibile:
 * `riprova` (stesso id: il server non la manda due volte), `rimanda` (id nuovo, dopo conferma), `modifica` (rifiutata).
 * Nella chat del sito una risposta non confermata non si rimanda subito: Ishtar Lab la cerca nella casella e la segna
 * inviata o non inviata entro pochi minuti (poi «Retry» con lo stesso id, che la casella non duplica). Se dopo 10 minuti
 * è ancora incerta la verifica non sta girando: lo si dice e si può rimandare come nuova.
 */
export function statoRisposta(m, adesso = Date.now(), canale = null) {
  if (m?.locale) {
    if (m.fase === 'invio') return {testo: tr('Sending…'), tono: 'plain', azione: null};
    if (m.fase === 'attesa') return {testo: tr('Not sent yet'), tono: 'warn', azione: 'riprova'};
    return {testo: m.errore || tr('Not sent'), tono: 'bad', azione: 'modifica'};
  }
  if (m?.direzione !== 'uscita') return null;
  if (m.inviando) return {testo: tr('Sending…'), tono: 'plain', azione: null};
  if (m.tentativo?.fase === 'attesa') return {testo: tr('Not sent yet'), tono: 'warn', azione: 'riprova'};
  if (m.tentativo?.fase === 'rifiutato') return {testo: m.tentativo.errore || tr('Not sent'), tono: 'bad', azione: 'riprova'};
  switch (m.stato_consegna) {
    case 'inviato':
      return {testo: tr('Sent'), tono: 'good', azione: null};
    case 'in_coda':
      return adesso - istante(m.quando) < IN_CODA_DA
        ? {testo: tr('Sending…'), tono: 'plain', azione: null}
        : {testo: tr('Still sending'), tono: 'warn', azione: 'riprova'};
    case 'fallito':
      // L'errore è un testo del server (inglese): passa da tr(), che conosce i messaggi fissi dei canali; gli altri restano com'erano.
      return {testo: !m.errore ? tr('Not sent') : /^Not sent\b/.test(m.errore) ? tr(m.errore) : riempi(tr('Not sent: {motivo}'), {motivo: tr(m.errore)}), tono: 'bad', azione: 'riprova'};
    case 'incerto':
      if (m.rimandata) return {testo: tr('Not confirmed: sent again as a new message.'), tono: 'warn', azione: null};
      if (canale !== 'sito') return {testo: NON_CONFERMATO, tono: 'warn', azione: 'rimanda'};
      return adesso - istante(m.quando) < VERIFICA_SITO
        ? {testo: tr('Not confirmed yet: checking with the site chat…'), tono: 'warn', azione: null}
        : {testo: tr('Not confirmed: the site chat could not be checked. Check Site chat in Apps, or send it again.'), tono: 'warn', azione: 'rimanda'};
    default:
      return null;
  }
}

/** Messaggio per un errore delle richieste (ErroreRichiesta di api.mjs o un Error qualsiasi), nella lingua del pannello. */
const PONTE_VECCHIO = () => tr('Restart Ishtar Lab to use Chats: the panel server running now is older than this page.');

export function testoErrore(errore) {
  if (errore?.stato === 0) return tr("The panel's local server is not responding.");
  // Pagina aggiornata ma server del pannello avviato prima dell'aggiornamento: il ponte vecchio non conosce i percorsi nuovi
  // (404 con il suo messaggio) e il server vecchio non conosce DELETE (501).
  if ((errore?.stato === 404 && errore.message === 'Indirizzo del ponte non riconosciuto') || errore?.stato === 501) return PONTE_VECCHIO();
  // 503 arriva dal ponte quando l'API non risponde: il suo messaggio è in italiano, qui si spiega in inglese come la pagina.
  if (errore?.stato === 503) return tr('The Ishtar Lab server is not reachable. Start Ishtar Lab and try again.');
  if (errore?.message) return tr(errore.message);
  return errore?.stato ? riempi(tr('Something went wrong ({stato}).'), {stato: errore.stato}) : tr('Something went wrong.');
}

/** Id di una risposta: il server riconosce un invio ripetuto con lo stesso id e non lo manda due volte. */
export const nuovoId = () => crypto.randomUUID().replaceAll('-', '');

// Email ----------------------------------------------------------------------------------------------------------------

const PREFISSI = /^\s*(?:(?:re|r|rif|aw|sv|antw)\s*(?:\[\d+\])?\s*:\s*)+/i;
const minuscolo = indirizzo => String(indirizzo ?? '').trim().toLowerCase();

/**
 * Oggetto della risposta email: un solo «Re: » davanti. È la regola del server, che decide l'oggetto vero: «Your message»
 * resta in inglese anche nel pannello italiano perché è il testo che riceve il cliente.
 */
export function oggettoRisposta(oggetto) {
  const resto = String(oggetto ?? '').replace(PREFISSI, '').trim();
  return `Re: ${resto || 'Your message'}`;
}

/**
 * Ultimo messaggio del cliente, in ordine di arrivo (anche un segnaposto senza dettagli): la risposta continua il suo filo.
 * Si salta un'email che non passa DMARC (forse falsa), come fa il server.
 */
export function ultimaEmail(messaggi) {
  for (let i = (messaggi?.length ?? 0) - 1; i >= 0; i--) {
    const m = messaggi[i];
    if (m?.direzione === 'entrata' && m.email?.verifica !== 'non_verificato') return m;
  }
  return null;
}

/** Avviso nella bolla di un'email che non passa DMARC: l'indirizzo del mittente può essere falso. */
export const avvisoVerifica = m => (m?.email?.verifica === 'non_verificato'
  ? tr('This email failed the sender check (DMARC): it may not come from this address.')
  : null);

/** Verifica del contatto per la proposta del cliente: «non verificato» se una sua email non è passata, altrimenti l'ultima. */
export function verificaContatto(messaggi) {
  const dalCliente = (messaggi ?? []).filter(m => m?.direzione === 'entrata' && m.email);
  if (dalCliente.some(m => m.email.verifica === 'non_verificato')) return 'non_verificato';
  return dalCliente.length ? dalCliente[dalCliente.length - 1].email.verifica ?? null : null;
}

/** Invio con il tasto Invio: nelle chat email Invio va a capo e si invia con Ctrl o Cmd + Invio (un'email non si ritira). */
export function inviaConTasto(evento, email) {
  if (evento?.key !== 'Enter' || evento.isComposing) return false;
  return email ? Boolean(evento.ctrlKey || evento.metaKey) : !evento.shiftKey;
}

/** Avviso quando l'email chiede di rispondere a un altro indirizzo: le risposte vanno sempre a chi l'ha mandata. */
export function avvisoRispondiA(messaggio, mittente) {
  const altro = messaggio?.email?.reply_to?.trim();
  if (!altro || minuscolo(altro) === minuscolo(mittente)) return null;
  return riempi(tr("This email asks to reply to {altro}. Replies go to {mittente}, the sender's address."), {altro, mittente});
}

/** Clienti con lo stesso indirizzo email (uguale, senza maiuscole): una proposta solo se è uno solo, altrimenti l'elenco. */
export function clienteConEmail(clienti, indirizzo) {
  const cercato = minuscolo(indirizzo);
  const elenco = cercato ? (clienti ?? []).filter(c => minuscolo(c?.email) === cercato) : [];
  return {proposta: elenco.length === 1 ? elenco[0] : null, elenco};
}

/** Esito della verifica del mittente detto in chiaro: DMARC verifica il dominio, non la persona. */
export const testoVerifica = verifica => (verifica === 'verificato'
  ? tr("The sender's domain is verified (DMARC)")
  : tr("The sender's address is not verified: it can be forged"));

const misura = byte => (byte >= 1024 * 1024 ? `${(byte / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(byte / 1024))} KB`);

/** Testo intero di un'email con le citazioni, seguito dalle righe degli allegati come nel testo mostrato di solito. */
export function testoCompleto(m) {
  const completo = m?.email?.testo_completo;
  if (!completo) return m?.testo ?? '';
  const allegati = (m.email.allegati ?? []).map(a => `[Attachment: ${a.nome}, ${misura(a.byte)}]`).join('\n');
  return [completo, allegati].filter(Boolean).join('\n\n');
}
