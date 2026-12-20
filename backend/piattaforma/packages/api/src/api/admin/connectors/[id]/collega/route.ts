import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CONNECTORS_MODULE } from "../../../../../modules/connectors"
import type ConnectorsModuleService from "../../../../../modules/connectors/service"

/** Collega senza login nel browser (Shopify con client credentials): il server ottiene e verifica il token. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const corpo = (req.body ?? {}) as { valori?: unknown }
  const valori = corpo.valori && typeof corpo.valori === "object" && !Array.isArray(corpo.valori) ? (corpo.valori as Record<string, unknown>) : {}
  const connettori = req.scope.resolve<ConnectorsModuleService>(CONNECTORS_MODULE)
  res.json({ esito: await connettori.collegaAutomatico(req.params.id, valori) })
}
