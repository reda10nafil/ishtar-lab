import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { chiE } from "../../lib/movimenti"
import { rilasciaScadute } from "../../lib/riserve"

/** Rilascia adesso le riserve manuali scadute, senza aspettare il giro orario. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { rilasciate, rimaste } = await rilasciaScadute(req.scope, await chiE(req))
  res.json({ rilasciate: rilasciate.length, unita: rilasciate.reduce((totale, r) => totale + Number(r.quantity), 0), rimaste })
}
