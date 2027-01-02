// Consenso alle email del negozio, senza DOM (piani, ticket 10a: CRM-02; verifiche/moduli-consensi.test.mjs).
//
// Il server tiene stato, storia ed esclusioni (backend, modules/marketing/consensi.ts); qui ci sono le parole con cui si leggono e i
// campi che il pannello cambia. Nel cliente del pannello (stato.customers):
//   consent      riceve qualcosa: vero solo se l'indirizzo non è fra gli esclusi
//   consentFrom  dove ha detto sì (FONTI); dopo una revoca, da dove è arrivata; '' = non registrato
//   consentFor   che cosa riceve (FINALITA); vuoto con consent acceso = tutto (dimostrativi e clienti di prima)
//   consentOver  la revoca superata da chi ha riacceso le email: il server la confronta con l'ultima che conosce
//   consentAt, consentOff  da quando sì, da quando no (le decide il server: `derivati` in clienti.mjs)
// Testi con t(): inglese in lingua/testi/moduli-clienti.mjs.
import { t, data } from '../lingua/lingua.mjs';

// Le parole seguono una virgola («Iscritto dal 3 nov 2026, al telefono»); nelle scelte la prima lettera diventa maiuscola.
export const FONTI = { negozio: 'in negozio', modulo: 'con un modulo firmato', telefono: 'al telefono', messaggio: 'per messaggio', sito: 'dal sito', altro: 'in un altro modo' };
export const FINALITA = { campagne: 'campagne e novità', automatici: 'messaggi automatici' };
export const REVOCHE = { pannello: 'dal pannello', link_email: 'dal link nelle email' };
export const TUTTE_LE_FINALITA = Object.keys(FINALITA);

const maiuscola = s => s.charAt(0).toUpperCase() + s.slice(1);
export const scelteFonte = () => Object.entries(FONTI).map(([id, testo]) => ({ id, testo: maiuscola(t(testo)) }));
export const scelteFinalita = () => Object.entries(FINALITA).map(([id, testo]) => ({ id, testo: maiuscola(t(testo)) }));
// Finestra «Nuovo cliente» (bundle principale): la domanda sulla newsletter e quella sulla fonte sono una sola.
export const scelteNuovo = () => [['n', t('Non iscritto')], ...Object.entries(FONTI).map(([id, testo]) => [id, t('Iscritto, {fonte}', { fonte: t(testo) })])];

export const finalitaDi = c => {
  const scritte = TUTTE_LE_FINALITA.filter(f => c?.consentFor?.includes?.(f));
  return !c?.consent ? [] : scritte.length ? scritte : TUTTE_LE_FINALITA;
};
// Chi riceverebbe una campagna o un messaggio al suo gruppo: la stessa regola del server (puoScrivere).
export const riceveCampagne = c => finalitaDi(c).includes('campagne');

const elenca = finalita => finalita.map(f => t(FINALITA[f] ?? f)).join(', ');

// La riga sotto «Newsletter» nella scheda del cliente.
export function rigaConsenso(c) {
  if (c?.consent) {
    const fonte = FONTI[c.consentFrom] ? t(FONTI[c.consentFrom]) : t('fonte non registrata');
    const inizio = c.consentAt ? t('Iscritto dal {giorno}, {fonte}', { giorno: data(c.consentAt), fonte }) : t('Iscritto, {fonte}', { fonte });
    const riceve = finalitaDi(c);
    return riceve.length < TUTTE_LE_FINALITA.length ? `${inizio} · ${t('solo {finalita}', { finalita: elenca(riceve) })}` : inizio;
  }
  if (!c?.consentOff) return t('Non iscritto');
  const giorno = data(c.consentOff), da = REVOCHE[c.consentFrom];
  return da ? t('Disiscritto il {giorno}, {da}', { giorno, da: t(da) }) : t('Disiscritto il {giorno}', { giorno });
}

// Una riga della storia: che cosa è successo, da dove e chi l'ha scritto. La data la mette chi disegna.
export function voceStoria(r) {
  const fonte = FONTI[r.fonte] ?? REVOCHE[r.fonte], dove = fonte ? `, ${t(fonte)}` : '';
  const titolo = r.azione === 'tolto' ? t('Disiscritto') : r.azione === 'modificato' ? t('Preferenze cambiate') : r.dopo_revoca_del ? t('Iscritto di nuovo') : t('Iscritto');
  return {
    titolo: `${titolo}${dove}`,
    dettagli: [r.azione === 'tolto' ? '' : elenca(r.finalita ?? []), r.chi || (r.fonte === 'link_email' ? t('dal cliente') : '')].filter(Boolean).join(' · '),
  };
}

// I campi che cambiano dicendo sì: chi si era tolto rientra solo sulla revoca che si è appena letta.
export const conSi = (c, { fonte, finalita, ora }) => ({
  consent: true, consentFrom: fonte, consentFor: TUTTE_LE_FINALITA.filter(f => finalita.includes(f)),
  consentOver: c?.consent ? c.consentOver ?? null : c?.consentOff ?? null, consentAt: c?.consent ? c.consentAt ?? null : ora, consentOff: null,
});
// Spegnendo cambia solo `consent`: fonte e finalità della revoca le scrive il server.
export const conNo = ora => ({ consent: false, consentAt: null, consentOff: ora });
export const nuovoCliente = (scelta, ora) => (FONTI[scelta] ? conSi(null, { fonte: scelta, finalita: TUTTE_LE_FINALITA, ora }) : { consent: false });

// Per il server: una fonte che il pannello non fa scegliere (scritta dal server, o mancante) non si rimanda indietro.
export function consensoVerso(c) {
  const quando = Number(c?.consentOver);
  return {
    ...(FONTI[c?.consentFrom] ? { fonte: c.consentFrom } : {}),
    finalita: finalitaDi(c),
    ...(quando > 0 ? { riattiva_dopo: new Date(quando).toISOString() } : {}),
  };
}

export const PAROLE_CONSENSO = [...Object.values(FONTI), ...Object.values(FINALITA), ...Object.values(REVOCHE)];
