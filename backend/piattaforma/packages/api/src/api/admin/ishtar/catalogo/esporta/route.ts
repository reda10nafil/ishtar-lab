import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { invalido } from "../../../../utili"
import { leggiOfferte } from "../../../catalogo/comune/offerte"
import { vedeMargini } from "../../../catalogo/comune/permessi"
import { CAMPI_PRODOTTO, nomiConferme } from "../aggiornamento"
import { catalogoIshtar } from "../vista"
import { righeEsportazione } from "./righe"

/**
 * Esportazione del catalogo (IMP-09). È un POST, come le esportazioni delle Impostazioni, perché così resta nel Registro:
 * per chi vede i margini contiene anche i costi. Valori dalla stessa vista del GET del catalogo, letti adesso dal
 * database (non la copia del pannello, che può avere modifiche in coda); il pannello ne fa il CSV (catalogo/esporta.mjs).
 */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: negozi } = await query.graph({ entity: "store", fields: ["id", "metadata"], pagination: { take: 1 } })
  const config = (negozi[0] as { metadata?: Record<string, any> } | undefined)?.metadata?.ishtar_catalog
  if (!config?.seller_id) throw invalido("Inizializzare il catalogo Ishtar Lab prima dell’uso")
  const { data } = await query.graph({ entity: "product", fields: [...CAMPI_PRODOTTO, "variants.title", "variants.variant_rank"], pagination: { take: 10000 } })
  const offerte = await leggiOfferte(req.scope, { seller_id: config.seller_id })
  const margini = vedeMargini(req)
  const schede = catalogoIshtar(data as any[], offerte, margini, (config.categories ?? []).map((c: { name: string }) => c.name), await nomiConferme(req, offerte))
  res.json({
    righe: righeEsportazione(data as any[], schede as any[]),
    fields: config.fields ?? [],
    categories: config.categories ?? [],
    margini,
    esportato_il: new Date().toISOString(),
  })
}
