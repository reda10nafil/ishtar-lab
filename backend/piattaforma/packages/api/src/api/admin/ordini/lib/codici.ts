import type { OrdineGrezzo } from "./lettura"

/**
 * Codici sconto usati, con quanto ha tolto ognuno. Medusa segna il codice su ogni ritocco di riga o di spedizione; gli
 * sconti senza codice (scritti a mano) restano soltanto nel totale.
 */
export function codiciDi(ordini: Pick<OrdineGrezzo, "items" | "shipping_methods">[]) {
  const perCodice = new Map<string, number>()
  for (const o of ordini) {
    for (const voce of [...(o.items ?? []), ...(o.shipping_methods ?? [])]) {
      for (const r of voce.adjustments ?? []) if (r?.code) perCodice.set(r.code, (perCodice.get(r.code) ?? 0) + (Number(r.amount) || 0))
    }
  }
  return [...perCodice].map(([codice, importo]) => ({ codice, importo: Math.round(importo * 100) / 100 }))
}
