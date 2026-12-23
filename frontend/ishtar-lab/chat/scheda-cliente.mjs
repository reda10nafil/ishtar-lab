// Scheda del cliente accanto alla chat: come si lega al resto del pannello (ticket 20, 23/12/2026). Senza DOM, provata in
// verifiche/moduli-chat-cliente.test.mjs.
//
// La scheda arriva dal server; gruppo, stato degli ordini e collegamenti devono però dire le stesse cose di Clienti e Ordini:
// - gruppo: lo stesso di People quando il cliente è nello stato del pannello; altrimenti la stessa regola sui dati del server.
//   Le voci abituale/nuovo del server seguono un'altra regola (due ordini, senza VIP né a rischio) e qui non si usano;
// - ordini: il server manda lo stato di Medusa, che resta «pending» anche a consegna fatta (nessuno completa l'ordine).
//   Vale l'evasione dell'ordine nel pannello; se l'ordine non c'è, «pending» non si mostra perché non dice nulla;
// - collegamenti: solo a clienti e ordini che il pannello ha davvero. In «Dati demo» la chat legge lo stesso il database, e
//   un id del database aprirebbe una scheda che lì non esiste.
import { classifica, SEGMENTO } from '../moduli/clienti-valore.mjs';

const ms = v => { const n = v == null ? NaN : new Date(v).getTime(); return Number.isFinite(n) ? n : null; };

/** Voce del pannello con questo id del database; una creata in questa visita ha ancora l'id del browser (idServer li lega). */
export const nelPannello = (voci, id, idServer = x => x) =>
  (id ? (voci ?? []).find(v => v && (v.id === id || idServer(v.id) === id)) : null) ?? null;

/** Gruppo dai soli dati del server, con la regola di Clienti (moduli/clienti-valore.mjs). */
export const gruppoDaServer = (cliente, ora, soglie) => SEGMENTO[classifica({
  rivenditore: Boolean(cliente.rivenditore),
  speso: Number(cliente.speso) || 0,
  ordini: Number(cliente.ordini) || 0,
  dal: ms(cliente.creato_il),
  ultimo: ms(cliente.ultimo_ordine),
}, ora, soglie)];

/** Ordini della scheda: `evasione` (dal pannello) o `stato` (dal server), mai tutti e due; `href` solo se si può aprire. */
export function ordiniScheda(ordini, delPannello, idServer, massimo = 5) {
  return (ordini ?? []).slice(0, massimo).map(o => {
    const suo = nelPannello(delPannello, o.id, idServer);
    return {
      id: o.id, numero: o.numero, creato_il: o.creato_il, totale: o.totale, valuta: o.valuta,
      href: suo ? `#/orders/all/${encodeURIComponent(suo.id)}` : null,
      evasione: suo?.fulfil ?? null,
      stato: suo ? null : o.bozza ? 'draft' : o.stato === 'pending' ? null : o.stato ?? null,
    };
  });
}

/** Indirizzo della scheda in Clienti, o null se il pannello non ha questo cliente. */
export const profilo = (clienti, id, idServer) => {
  const suo = nelPannello(clienti, id, idServer);
  return suo ? `#/customers/people/${encodeURIComponent(suo.id)}` : null;
};
