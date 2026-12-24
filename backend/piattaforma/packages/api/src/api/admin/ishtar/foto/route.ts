import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { valida } from "../../../utili"
import { caricaFoto } from "./lib"
import { DatiFoto } from "./regole"

/** Una foto per richiesta, controllata e registrata (IMP-06). `gia`: la stessa foto c'era già e non si è ricaricata. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const esito = await caricaFoto(req, valida(DatiFoto, req.body))
  res.status(esito.gia ? 200 : 201).json(esito)
}
