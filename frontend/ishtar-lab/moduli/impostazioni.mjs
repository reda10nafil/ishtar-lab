// Impostazioni (ticket 21, 23/12/2026): regole e testi delle parti aggiunte alla pagina originale. Nessun DOM: i componenti
// sono in moduli/impostazioni.js, il disegno della pagina resta nel bundle `settings` (tools/bundle-t21.mjs).
//
// Nello stato del pannello: settings.legalName = ragione sociale, settings.timeZone = fuso IANA («Europe/Rome»). Una demo
// salvata prima non li ha: chi legge passa da `testoRagione` e `fusoDi`, così un campo non nasce mai senza valore.
import { t } from '../lingua/lingua.mjs';

// ─── Fuso orario ───
export const FUSO_PREDEFINITO = 'Europe/Rome'; // lo stesso del server (impostazioni/lettura.ts)
/** Città proposte: Italia e i mercati vicini. Il server accetta ogni fuso IANA: quello salvato si aggiunge da solo. */
const CITTA = [
  ['Europe/Rome', t('Roma')], ['Europe/London', t('Londra')], ['Europe/Lisbon', t('Lisbona')], ['Europe/Madrid', t('Madrid')],
  ['Europe/Paris', t('Parigi')], ['Europe/Berlin', t('Berlino')], ['Europe/Zurich', t('Zurigo')], ['Europe/Athens', t('Atene')],
  ['Africa/Casablanca', t('Casablanca')], ['Asia/Dubai', t('Dubai')], ['America/New_York', t('New York')], ['America/Los_Angeles', t('Los Angeles')],
];

/** Distanza da UTC in quel momento («UTC+1»), stringa vuota se il fuso non esiste. */
export function scartoUtc(fuso, ora) {
  try {
    const nome = new Intl.DateTimeFormat('en-GB', { timeZone: fuso, timeZoneName: 'longOffset' }).formatToParts(new Date(ora)).find(p => p.type === 'timeZoneName')?.value ?? '';
    const m = /^GMT(?:([+-])0?(\d{1,2}):(\d{2}))?$/.exec(nome);
    if (!m) return '';
    if (!m[1] || (m[2] === '0' && m[3] === '00')) return 'UTC'; // Londra d'inverno: secondo il motore «GMT» o «GMT+00:00»
    return `UTC${m[1] === '-' ? '−' : '+'}${m[2]}${m[3] === '00' ? '' : `:${m[3]}`}`;
  } catch { return ''; }
}

export const fusoDi = settings => String(settings?.timeZone ?? '').trim() || FUSO_PREDEFINITO;

/** Valori salvati che il modulo di Settings › Store mostra (ticket 07, 26/12/2026). Il modulo li copia quando si apre e poi
 * tiene i suoi: quando questi cambiano da fuori (salvataggio rifiutato e valore del database rimesso dal motore, o riletto
 * dopo una modifica fatta altrove) il modulo li riprende, invece di mostrare un valore che il database non ha. */
export const salvatiNegozio = settings => JSON.stringify(['store', 'email', 'phone', 'address', 'vatNo', 'legalName', 'timeZone', 'goal', 'goalMonth']
  .map(k => settings?.[k] ?? null));

/** Voci del menu: [{id, nome}]. Un fuso salvato altrove (dal server) resta in cima, così salvare non lo cambia. */
export function opzioniFuso(attuale, ora) {
  const elenco = CITTA.some(([id]) => id === attuale) || !scartoUtc(attuale, ora)
    ? CITTA : [[attuale, attuale.split('/').pop().replace(/_/g, ' ')], ...CITTA];
  return elenco.map(([id, citta]) => ({ id, nome: `${citta} (${scartoUtc(id, ora)})` }));
}

// ─── Negozio ───
export const testoRagione = settings => String(settings?.legalName ?? '');
/** Riga dell'intestazione di una fattura: la ragione sociale solo se dice qualcosa in più del nome del negozio. */
export const ragioneDaStampare = settings => {
  const r = testoRagione(settings).trim();
  return r && r.toLowerCase() !== String(settings?.store ?? '').trim().toLowerCase() ? r : '';
};

const VALUTE = { EUR: t('Euro'), GBP: t('Sterlina britannica'), USD: t('Dollaro statunitense') };
/** «Euro (EUR) · i prezzi comprendono l'IVA». L'aliquota non è scritta: il pannello non la conosce. */
export function valutaScritta(settings) {
  const codice = String(settings?.currency || 'EUR').toUpperCase();
  return `${VALUTE[codice] ? `${VALUTE[codice]} (${codice})` : codice} · ${settings?.vat ? t('i prezzi comprendono l’IVA') : t('i prezzi sono senza IVA')}`;
}

// ─── Team ───
export const INVITO = 'Invited'; // ruolo scritto dal pannello e da sistema.mjs per chi non ha ancora accettato
/**
 * Comandi di una riga del team: {accesso: si può scegliere il livello, attivo: si può sospendere, togli: 'persona' | 'invito' | null}.
 * Con i dati reali il server non sospende gli accessi e non cambia il livello di un invito: quei comandi non si mostrano.
 */
export function comandiPersona(persona, reale) {
  if (persona.access === 'Owner' || persona.id === 'noor') return { accesso: false, attivo: false, togli: null };
  const invito = persona.role === INVITO;
  return { accesso: !(reale && invito), attivo: !reale, togli: invito ? 'invito' : 'persona' };
}
export const senzaPersona = (staff, id) => (staff || []).filter(x => String(x.id) !== String(id));

/** Testi della conferma prima di togliere una persona o ritirare un invito. */
export const confermaTogli = (persona, cosa) => (cosa === 'invito'
  ? { title: t('Ritirare l’invito a {nome}?', { nome: persona.name }), body: t('Il collegamento ricevuto per email non funzionerà più. Puoi invitare di nuovo la stessa persona.'), ok: t('Ritira l’invito'), danger: true }
  : { title: t('Togliere {nome} dal team?', { nome: persona.name }), body: t('Non potrà più entrare nel pannello. Quello che ha fatto finora resta nell’attività del negozio.'), ok: t('Togli dal team'), danger: true });

// ─── Attività ───
export const VOCI_ATTIVITA = 8;
/** Ultime voci del registro. L'ordine è già dalla più recente, sul server e nella demo: per ora non si ordina, perché
 *  l'orologio della demo riparte a ogni ricaricamento e una voce nuova può avere un'ora più bassa di una vecchia. */
export const ultimeVoci = (log, n = VOCI_ATTIVITA) => (log || []).slice(0, n);

export const TESTI_IMPOSTAZIONI = {
  ragione: t('Ragione sociale'),
  ragioneNota: t('Facoltativa: si stampa sulle fatture sotto il nome.'),
  fuso: t('Fuso orario'),
  fusoNota: t('Decide quando cominciano giorni e mesi nei conti, nel pannello e sul server. Quando cambia, la pagina si riapre.'),
  valuta: t('Valuta'),
  ivaSi: t('Il prezzo del catalogo è quello che paga il cliente'),
  ivaNo: t('L’IVA si aggiunge al prezzo del catalogo'),
  togli: nome => t('Togli {nome} dal team', { nome }),
  ritira: nome => t('Ritira l’invito a {nome}', { nome }),
  togliBreve: t('Togli'),
  ritiraBreve: t('Ritira invito'),
  tolto: nome => t('{nome} non è più nel team', { nome }),
  ritirato: nome => t('Invito a {nome} ritirato', { nome }),
  movimento: t('Riduci movimento'),
  movimentoNota: t('Segue le impostazioni del dispositivo: se è attivo, il pannello si apre senza animazioni.'),
  attivo: t('Attivato'),
  spento: t('Disattivato'),
  avvisiReali: t('Nella campanella, per il tuo account'),
  datiReali: t('Dati del negozio'),
  datiRealiSotto: t('Stanno nel database di questo computer'),
  attivita: t('Attività recente'),
  attivitaSotto: t('Chi ha cambiato cosa nel pannello'),
  attivitaVuota: t('Ancora nessuna attività'),
  attivitaVuotaTesto: t('Le modifiche fatte dal pannello compaiono qui con chi le ha fatte e quando.'),
};
