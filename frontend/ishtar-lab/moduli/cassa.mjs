// Conto della cassa del pannello (piani, ticket 01, 23/12/2026), senza DOM né rete: verifiche/moduli-cassa.test.mjs.
// Lo usa il bundle `channels` (tools/bundle-p01.mjs). Il conto vero lo rifà il server (cassa/lib/conto.ts) e rifiuta la
// vendita se il totale è diverso anche di un centesimo: qui si arrotonda nello stesso modo.
const alCentesimo = n => Math.round(n * 100 + 1e-7) / 100;

/** Sconto non arrotondato di un codice (`percent` o `amount`) su un subtotale. */
const scontoDi = (subtotale, codice) => (codice?.kind === 'percent' ? subtotale * codice.value / 100 : codice?.kind === 'amount' ? Math.min(subtotale, codice.value) : 0);

/** Totale da pagare: si arrotonda una volta sola, dopo lo sconto. Lo sconto mostrato è la differenza dal subtotale. */
export const totaleCassa = (subtotale, codice) => alCentesimo(Math.max(0, subtotale - scontoDi(subtotale, codice)));

/**
 * IVA compresa nel totale, con l'aliquota di ogni prodotto: lo sconto pesa sulle righe in proporzione. null se di un prodotto
 * l'aliquota non si conosce: meglio niente che un numero inventato.
 */
export function ivaCassa(righe = [], totale, aliquote = new Map()) {
  const pieno = righe.reduce((s, r) => s + r.qty * r.price, 0);
  if (!righe.length || righe.some(r => !Number.isFinite(aliquote.get(r.pid)))) return null;
  const parte = pieno > 0 ? totale / pieno : 0;
  return alCentesimo(righe.reduce((s, r) => { const a = aliquote.get(r.pid); return s + r.qty * r.price * parte * a / (100 + a); }, 0));
}
