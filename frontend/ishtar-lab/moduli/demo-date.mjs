// Date dei dati dimostrativi (ticket 24, corretto durante il 19, 23/12/2026). La demo ha l'orologio fermo al 30 ottobre
// 2026, ma il kit crea gli esempi all'avvio con l'orologio di quella pagina: se la prima apertura è sui «Dati reali»
// (di solito lo è) nascono con le date di oggi, e tornando alla demo campagne, bozze, resi, richieste e ordini
// all'ingrosso stavano mesi dopo l'orologio. Qui tornano dove li mette il kit quando parte già in demo.
//
// Misurato in un profilo nuovo: gli elenchi di CAMPI e gli ordini all'ingrosso slittano tutti degli stessi giorni interi
// (ora locale); gli ordini online e di cassa sono fissi in ottobre, con le consegne previste nelle ore dopo l'orologio.
//
// Ticket 07 (UX-06, 26/12/2026): orologio e date nel fuso del negozio, come l'orologio della demo nel kit (tools/bundle-p07.mjs).
import { istante, stessaOraPiuGiorni } from './fuso.mjs';

export const ORA_DEMO = istante({ anno: 2026, mese: 10, giorno: 30, ora: 10, minuto: 24 });
const G = 864e5;
const PRIMA_CAMPAGNA = istante({ anno: 2026, mese: 10, giorno: 21, ora: 9 });   // la campagna m1, che la demo non sposta mai
const CAMPI = {
  customers: ['since'], drafts: ['t'], returns: ['t'], giftcards: ['issued'], discounts: ['starts', 'ends'], stockists: ['since'],
  deals: ['t'], campaigns: ['date'], pages: ['updated'], notices: ['t'], log: ['t'], tickets: ['t'],
};
const sposta = (t, giorni) => stessaOraPiuGiorni(t, giorni);

/** Di quanti giorni gli esempi sono più avanti dell'orologio della demo (0 = a posto). */
export function sfasamento(valori) {
  const t = valori?.campaigns?.find?.(c => c.id === 'm1')?.date;
  return Number.isFinite(t) ? Math.max(0, Math.round((t - PRIMA_CAMPAGNA) / G)) : 0;
}

/**
 * Gli stessi elenchi con le date della demo; torna `valori` com'è se non c'è nulla da spostare. `copia` sono i dati di
 * partenza salvati (con le date sbagliate): si spostano solo le date rimaste uguali a quelle, perché ciò che chi prova ha
 * creato o cambiato dopo segue già l'orologio giusto.
 */
export function riallineaDemo(valori, copia = valori) {
  const giorni = sfasamento(copia);
  if (!giorni) return valori;
  const primi = {};
  const intatta = (k, x, campo) => {
    primi[k] ??= new Map((Array.isArray(copia[k]) ? copia[k] : []).map(y => [y.id, y]));
    return Number.isFinite(x[campo]) && primi[k].get(x.id)?.[campo] === x[campo];
  };
  const esito = { ...valori };
  for (const [k, campi] of Object.entries(CAMPI)) {
    if (!Array.isArray(valori[k])) continue;
    esito[k] = valori[k].map(x => ({ ...x, ...Object.fromEntries(campi.filter(c => intatta(k, x, c)).map(c => [c, sposta(x[c], -giorni)])) }));
  }
  if (Array.isArray(valori.orders)) {
    // Un ordine spostato porta con sé i suoi eventi alla stessa distanza. Se l'ordine resta, si sposta solo un evento nato
    // con l'orologio di oggi (un rimborso): lo si riconosce perché, tornando indietro, cade ancora dopo l'ordine.
    const evento = (o, scarto) => e => {
      const t = scarto ? e.t - scarto : e.t > ORA_DEMO ? sposta(e.t, -giorni) : e.t;
      return t === e.t || t < o.t - scarto ? e : { ...e, t };
    };
    esito.orders = valori.orders.map(o => {
      if (!intatta('orders', o, 't')) return o;
      const t = o.t > ORA_DEMO ? sposta(o.t, -giorni) : o.t;
      return { ...o, t, ...(o.events ? { events: o.events.map(evento(o, o.t - t)) } : {}) };
    });
  }
  return esito;
}
