import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CONNECTORS_MODULE } from "../../../../../modules/connectors"
import type ConnectorsModuleService from "../../../../../modules/connectors/service"

/** Prepara il login: con i dati del collegamento (es. dominio Shopify) se il servizio li chiede. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const corpo = (req.body ?? {}) as { valori?: unknown }
  const valori = corpo.valori && typeof corpo.valori === "object" && !Array.isArray(corpo.valori) ? (corpo.valori as Record<string, unknown>) : {}
  const connettori = req.scope.resolve<ConnectorsModuleService>(CONNECTORS_MODULE)
  res.json({ indirizzo: await connettori.avviaLogin(req.params.id, valori) })
}
