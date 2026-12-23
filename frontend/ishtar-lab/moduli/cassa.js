// IVA alla cassa (piani, ticket 01, 23/12/2026). Il pannello originale scriveva un sesto del totale (il 20%): nella demo resta
// così, con «Dati reali» vale l'aliquota che il server applica a ogni prodotto. Conti in cassa.mjs.
import { api } from './moduli.js';
import { ivaCassa } from './cassa.mjs';

/** Da chiamare dentro la cassa (L = React): l'IVA compresa nel totale, o null se non si conosce (la riga non si mostra). */
export function usaIva(L, righe, totale) {
  const reale = globalThis.IshtarModuli?.modalita === 'reale';
  const [aliquote, imposta] = L.useState(null);
  L.useEffect(() => {
    if (!reale) return undefined;
    let vivo = true;
    api('/api/m/cassa').then(c => { if (vivo) imposta(new Map((c.prodotti || []).map(p => [p.id, p.aliquota]))); }, () => {});
    return () => { vivo = false; };
  }, [reale]);
  return reale ? ivaCassa(righe, totale, aliquote ?? new Map()) : totale / 6;
}
