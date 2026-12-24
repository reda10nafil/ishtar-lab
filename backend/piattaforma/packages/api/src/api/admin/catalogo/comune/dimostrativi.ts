import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { dimostrativo, motivoBlocco, type Metadati } from "./conferme"
import { leggiOfferte } from "./offerte"

// Letture dal database per le regole di conferme.ts (dati dimostrativi e importi confermati, piani ticket 04).
export * from "./conferme"

/**
 * Prodotti fra `ids` che non possono passare a pubblicato, con il motivo. Gli id che non esistono si ignorano.
 * `diventaDemo`: prodotti che la stessa richiesta segna come dimostrativi (ticket 05), giudicati come lo saranno dopo.
 */
export async function bloccatiDaPubblicare(scope: MedusaContainer, ids: string[], diventaDemo: Set<string> = new Set()): Promise<Map<string, string>> {
  const unici = [...new Set(ids.filter(Boolean))]
  if (!unici.length) return new Map()
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "product", fields: ["id", "status", "metadata"], filters: { id: unici } })
  const candidati = (data as { id: string; status: string; metadata: Metadati }[])
    .map((p) => (diventaDemo.has(p.id) ? { ...p, metadata: { ...(p.metadata ?? {}), ishtar_v1: { ...((p.metadata?.ishtar_v1 as object) ?? {}), demo: true } } } : p))
    .filter((p) => p.status !== "published" && dimostrativo(p.metadata))
  if (!candidati.length) return new Map()
  const offerte = await leggiOfferte(scope, { product_id: candidati.map((p) => p.id) })
  const bloccati = new Map<string, string>()
  for (const p of candidati) {
    const motivo = motivoBlocco(p, offerte.filter((o) => o.prodotto_id === p.id))
    if (motivo) bloccati.set(p.id, motivo)
  }
  return bloccati
}

/** Prodotti dimostrativi fra `ids` (per le analisi, che leggono le offerte e non le schede). */
export async function prodottiDimostrativi(scope: MedusaContainer, ids: string[]): Promise<Set<string>> {
  const unici = [...new Set(ids.filter(Boolean))]
  if (!unici.length) return new Set()
  const { data } = await scope.resolve(ContainerRegistrationKeys.QUERY).graph({ entity: "product", fields: ["id", "metadata"], filters: { id: unici } })
  return new Set((data as { id: string; metadata: Metadati }[]).filter((p) => dimostrativo(p.metadata)).map((p) => p.id))
}

