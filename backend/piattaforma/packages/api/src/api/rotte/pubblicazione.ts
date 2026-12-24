import { dimostrativo } from "../admin/catalogo/comune/conferme"

// Quali prodotti controllare in una richiesta di pubblicazione dalle rotte native (piani, ticket 04). Regola pura, senza
// letture: la usa il middleware di dimostrativi.ts e la provano i test senza caricare Medusa.

type Corpo = Record<string, unknown>
const oggetto = (v: unknown): v is Corpo => Boolean(v) && typeof v === "object" && !Array.isArray(v)
const pubblicato = (v: unknown) => v === "published"

export type Richiesta = { tipo: "per-id" | "conferma" | "creazione" | "lotto"; corpo: unknown; id?: string }

/**
 * Che cosa controllare in una richiesta: gli id dei prodotti esistenti che passerebbero a pubblicato e se si crea già
 * pubblicato un prodotto dimostrativo (che non ha ancora un'offerta, quindi nemmeno un prezzo confermato).
 */
export function daControllare({ tipo, corpo, id }: Richiesta): { ids: string[]; nuovoDimostrativo: boolean } {
  const c = oggetto(corpo) ? corpo : {}
  const creaDimostrativo = (p: unknown) => oggetto(p) && pubblicato(p.status) && dimostrativo(p.metadata as Corpo)
  if (tipo === "conferma") return { ids: id ? [id] : [], nuovoDimostrativo: false }
  if (tipo === "per-id") return { ids: id && pubblicato(c.status) ? [id] : [], nuovoDimostrativo: false }
  if (tipo === "creazione") return { ids: [], nuovoDimostrativo: creaDimostrativo(c) }
  const aggiorna = Array.isArray(c.update) ? c.update : []
  const crea = Array.isArray(c.create) ? c.create : []
  return {
    ids: aggiorna.flatMap((u) => (oggetto(u) && typeof u.id === "string" && pubblicato(u.status) ? [u.id] : [])),
    nuovoDimostrativo: crea.some(creaDimostrativo),
  }
}
