import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { rifiutato, valida } from "../../../../utili"
import { servizioRecensioni } from "../../lib/comune"
import { CambioStato, passoAmmesso, schedaRecensione, type RecensioneSalvata, type StatoRecensione } from "../../lib/regole"

/** Pubblica o nasconde. Ripetere lo stesso stato non cambia nulla. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { stato } = valida(CambioStato, req.body)
  const servizio = servizioRecensioni(req)
  const attuale = await servizio.retrieveRecensione(req.params.id)
  const passo = passoAmmesso(attuale.stato as StatoRecensione, stato)
  if (!passo.ok) throw rifiutato(passo.motivo)
  const recensione = await servizio.modera(req.params.id, stato)
  res.json({ recensione: schedaRecensione(recensione as unknown as RecensioneSalvata) })
}
