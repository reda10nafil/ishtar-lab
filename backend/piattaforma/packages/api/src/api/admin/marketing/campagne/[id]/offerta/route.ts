import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { valida } from "../../../../../utili"
import { DatiOfferta, campagnaDi, controllaCollegato, servizioMarketing } from "../../../lib/campagne"

/**
 * Codice collegato, budget e fine dell'offerta. A differenza di testo e oggetto si cambiano anche dopo l'invio: «termina
 * prima» è una fine messa a adesso. Non invia nulla e non tocca il codice sconto, che si mette in pausa da Sconti.
 */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { id } = await campagnaDi(req)
  const dati = valida(DatiOfferta, req.body)
  await controllaCollegato(req, dati.codice)
  res.json({ campagna: await servizioMarketing(req).updateCampagnas({ id, ...dati }) })
}
