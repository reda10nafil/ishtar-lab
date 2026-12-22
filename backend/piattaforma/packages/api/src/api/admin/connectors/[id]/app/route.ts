import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { CONNECTORS_MODULE } from "../../../../../modules/connectors"
import type ConnectorsModuleService from "../../../../../modules/connectors/service"

/** Salva una volta le credenziali dell'app sviluppatore del servizio (restano anche scollegando l'account). */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const corpo = req.body as { valori?: unknown }
  if (!corpo?.valori || typeof corpo.valori !== "object" || Array.isArray(corpo.valori)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Dati mancanti")
  }
  const connettori = req.scope.resolve<ConnectorsModuleService>(CONNECTORS_MODULE)
  res.json({ esito: await connettori.salvaApp(req.params.id, corpo.valori as Record<string, unknown>) })
}

/** Toglie l'app sviluppatore e l'account collegato. */
export async function DELETE(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const connettori = req.scope.resolve<ConnectorsModuleService>(CONNECTORS_MODULE)
  await connettori.dimenticaApp(req.params.id)
  res.json({ id: req.params.id, rimossa: true })
}
