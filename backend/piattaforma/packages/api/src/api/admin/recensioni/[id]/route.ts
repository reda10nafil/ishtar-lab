import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { servizioRecensioni } from "../lib/comune"

/**
 * Cancellazione definitiva (Decisione 7): la riga sparisce dal database con testo, nome e risposta del negozio.
 * Nel registro attività restano chi, quando e l'identificativo; mai il testo o il nome.
 */
export async function DELETE(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const servizio = servizioRecensioni(req)
  const { id } = await servizio.retrieveRecensione(req.params.id)
  await servizio.deleteRecensiones([id])
  res.json({ id, eliminata: true })
}
