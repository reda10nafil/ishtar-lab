// Prodotti scelti nel Catalogo per le modifiche in blocco (ticket 06 dei piani, CAT-05): un solo insieme per la pagina,
// letto dalle spunte e dalla barra (moduli/prodotti.js) e dalla finestra in blocco (catalogo/blocco.js), che lo svuota a
// lavoro finito. Si tengono solo gli id: quelli dei prodotti non più presenti (tolti, o passando fra dati demo e reali)
// non contano (presenti). Ogni cambio crea un insieme nuovo, così chi lo confronta vede la differenza.
let scelti = new Set();
const ascolta = new Set();

export const selezionati = () => scelti;

export function cambiaSelezione(cambia) {
  const nuovi = new Set(scelti);
  cambia(nuovi);
  scelti = nuovi;
  for (const f of ascolta) f();
}

export const svuotaSelezione = () => cambiaSelezione(s => s.clear());

/** Avvisa f a ogni cambio; restituisce la funzione che smette (da usare come pulizia di un effetto). */
export function ascoltaSelezione(f) {
  ascolta.add(f);
  return () => { ascolta.delete(f); };
}

/** Gli id scelti che corrispondono a un prodotto dell'elenco, nell'ordine dell'elenco. */
export function presenti(prodotti) {
  return new Set(prodotti.filter(p => scelti.has(p.id)).map(p => p.id));
}
