// Frasi di successo vere (S01b dei salvataggi, voce UX-03; forma decisa dal consulente su delega del titolare, 27/12/2026).
// Le pagine compilate dicevano «Store details saved», «… is now …», «… is live» appena cliccato, anche con i dati reali e
// prima che il server dei dati del negozio rispondesse: la frase restava anche quando il salvataggio poi non riusciva.
// Ora la chiamata all'avviso del kit passa da qui, con coppie di tools/bundle-s01b.mjs: nel bundle delle Impostazioni la
// chiamata dell'avviso `t` con «Store details saved» diventa IlEs.poi(`settings`,t,…): stesso avviso, stessi argomenti
// (calcolati al clic, come prima), stesso «Annulla».
// - «Dati demo»: l'avviso parte subito, nello stesso istante di prima.
// - «Dati reali», elenchi del motore (moduli.js): mai se l'elenco non è reale (mai letto dal database); altrimenti dopo
//   salvaOra(), e solo se il primo giro partito dopo il clic che ha toccato l'elenco è «pulito»: ogni passo arrivato,
//   almeno una scrittura partita, nessun errore in nessun elenco del giro. Altrimenti resta l'avviso «Non salvato» del motore.
// - «Dati reali», prodotti (catalogo.js): solo se la modifica di questo momento entra nella coda del catalogo e il server
//   la conferma; niente frase quando la modifica non si scrive (catalogo non collegato, azione dimostrativa, coda sospesa).
// Senza dipendenze dal motore o dal kit: legge window.IshtarModuli e window.IshtarCatalog quando serve.
import { modalitaDati } from './modalita.mjs';

// Promessa dell'esito (true: confermato dal server) per l'elenco `chiave`. Va chiamata subito dopo la modifica della pagina,
// nello stesso giro del ciclo degli eventi: il catalogo ricorda solo le decisioni di quel momento (scrittiOra).
export function conferma({ chiave, moduli, catalogo }) {
  try {
    if (chiave === 'products') {
      const ids = catalogo?.scrittiOra?.() || [];
      return ids.length && typeof catalogo.confermato === 'function' ? Promise.resolve(catalogo.confermato(ids)) : Promise.resolve(false);
    }
    if (!moduli?.reali?.has?.(chiave) || typeof moduli.confermato !== 'function') return Promise.resolve(false);
    return Promise.resolve(moduli.confermato(chiave));
  } catch { return Promise.resolve(false); }
}

export function esegui({ modalita, moduli, catalogo }, chiave, avviso, argomenti = []) {
  if (modalita !== 'reale') return avviso(...argomenti);
  return conferma({ chiave, moduli, catalogo })
    .then(ok => { if (ok === true) avviso(...argomenti); return ok === true; }, () => false)
    .catch(() => false);
}

export const poi = (chiave, avviso, ...argomenti) =>
  esegui({ modalita: modalitaDati(), moduli: globalThis.IshtarModuli, catalogo: globalThis.IshtarCatalog }, chiave, avviso, argomenti);
