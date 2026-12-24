import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { registraConteggio } from "../lib/conteggio"

/** Conteggio fisico dal pannello, sulle scorte di tutte le aziende. */
export const POST = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  await registraConteggio(req, res)
}
