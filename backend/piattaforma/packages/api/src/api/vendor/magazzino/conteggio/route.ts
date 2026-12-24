import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { aziendaDi } from "../../../utili"
import { registraConteggio } from "../../../admin/magazzino/lib/conteggio"

/** Conteggio fisico di un'azienda: solo le sue righe. */
export const POST = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  await registraConteggio(req, res, aziendaDi(req))
}
