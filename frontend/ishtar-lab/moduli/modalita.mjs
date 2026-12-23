// «Dati reali» o «Dati demo»: una sola risposta per moduli, catalogo, chat e app (ticket 24, 23/12/2026).
// Regola: in «Dati demo» il pannello non scrive nel database e la Chat non lo legge. Il rifiuto sta dove parte la richiesta
// (moduli.js, catalogo.js, chat/api.mjs, connettori.js), così vale anche per un pulsante che nessuno ha previsto.
export const MODALITA = 'ishtar:modalita-dati';

export const modalitaDati = () => { try { return globalThis.localStorage?.getItem(MODALITA) === 'demo' ? 'demo' : 'reale'; } catch { return 'reale'; } };
export const inDemo = () => modalitaDati() === 'demo';

// Scritture ammesse anche in demo: la copia su disco dei dati del browser, che non tocca il database.
const AMMESSE = ['/api/backup/stato-browser'];
export const scritturaVietata = (percorso, metodo = 'GET', demo = inDemo()) =>
  demo && metodo !== 'GET' && !AMMESSE.includes(String(percorso).split('?')[0]);
