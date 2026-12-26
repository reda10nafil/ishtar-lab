// Stato e ora dei dati di un riquadro (piani, ticket 07, voce ANA-05), senza DOM: verifiche/moduli-letture.test.mjs.
// Ogni riquadro dice da dove vengono i suoi numeri e di quando sono: «Dati demo del browser», «Aggiornato alle 10:42»
// (l'ultima lettura riuscita dal database di tutti gli elenchi che usa), «Non aggiornato: ultima lettura alle 10:40»
// (l'ultima lettura non è riuscita: i numeri sono quelli di prima e l'ora non avanza), «Lettura dal database…» (pagina
// appena aperta, prima lettura in corso), «Non letto dal database» (la prima lettura non è riuscita: dati salvati nel
// browser) o «Visite non misurate». Il motore (moduli.js) annota le letture e manda
// l'evento ishtar:letture; i riquadri si ridisegnano con quello.
// Testi con t(): italiano qui, inglese in lingua/testi/moduli-dati.mjs.
import { t, ora } from '../lingua/lingua.mjs';

/**
 * chiavi: elenchi dello stato che il riquadro usa (es. ['orders']); vuoto = dati che il pannello non misura (visite).
 * m: { modalita, reali (Set), lettoAlle (Map chiave → ms), nonAggiornati (Set), ombre (Map: mai letti, lettura fallita) }.
 * → { stato: 'demo' | 'non-misurato' | 'in-lettura' | 'mai-letto' | 'vecchio' | 'aggiornato', alle? (ms, la più vecchia) }
 */
export function letturaDi(chiavi, m = {}) {
  if (m.modalita !== 'reale') return { stato: 'demo' };
  if (!chiavi.length) return { stato: 'non-misurato' };
  const reali = m.reali ?? new Set(), lette = m.lettoAlle ?? new Map(), vecchi = m.nonAggiornati ?? new Set();
  const mai = chiavi.filter(k => !reali.has(k) || !lette.has(k));
  if (mai.length) return { stato: mai.some(k => m.ombre?.has(k)) ? 'mai-letto' : 'in-lettura' };
  const alle = Math.min(...chiavi.map(k => lette.get(k)));
  return { stato: chiavi.some(k => vecchi.has(k)) ? 'vecchio' : 'aggiornato', alle };
}

export function testoLettura(l, oraDi = ora) {
  switch (l.stato) {
    case 'demo': return t('Dati demo del browser');
    case 'non-misurato': return t('Visite non misurate');
    case 'in-lettura': return t('Lettura dal database…');
    case 'mai-letto': return t('Non letto dal database: dati salvati nel browser');
    case 'vecchio': return t('Non aggiornato: ultima lettura alle {ora}', { ora: oraDi(l.alle) });
    default: return t('Aggiornato alle {ora}', { ora: oraDi(l.alle) });
  }
}

/** Le stesse due cose lette dal motore della pagina (window.IshtarModuli). */
export const letturaAttuale = chiavi => letturaDi(chiavi, globalThis.IshtarModuli ?? {});
