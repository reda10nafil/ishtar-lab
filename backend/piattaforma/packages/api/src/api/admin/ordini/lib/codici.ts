import { alCentesimo } from "../../../utili"
import type { OrdineGrezzo } from "./lettura"
import { conIva } from "./richieste"

/**
 * Codici sconto usati, con quanto ha tolto ognuno. Medusa segna il codice su ogni ritocco di riga o di spedizione; gli
 * sconti senza codice (scritti a mano) restano soltanto nel totale. Gli importi sono con l'IVA, come il resto della scheda.
 */
export function codiciDi(ordini: Pick<OrdineGrezzo, "items" | "shipping_methods">[]) {
  const perCodice = new Map<string, number>()
  for (const o of ordini) {
    for (const voce of [...(o.items ?? []), ...(o.shipping_methods ?? [])]) {
      const lordo = conIva(voce)
      for (const r of voce.adjustments ?? []) if (r?.code) perCodice.set(r.code, (perCodice.get(r.code) ?? 0) + lordo(Number(r.amount) || 0, r.is_tax_inclusive))
    }
  }
  return [...perCodice].map(([codice, importo]) => ({ codice, importo: alCentesimo(importo) }))
}
