import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { valida } from "../../../utili"
import { apriLotto, elencoLotti } from "./lib"
import { ApriLotto } from "./schema"

/** Importazioni CSV del pannello, dalla più recente, con i conteggi per esito (IMP-02, IMP-10). */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.json({ lotti: await elencoLotti(req.scope) })
}

/** Apre un lotto, o riprende quello aperto con la stessa impronta indicando le righe già fatte. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const esito = await apriLotto(req, valida(ApriLotto, req.body))
  res.status(esito.ripreso ? 200 : 201).json(esito)
}
