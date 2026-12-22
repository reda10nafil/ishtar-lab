import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { valida } from "../../../../utili"
import { chi, servizioRecensioni } from "../../lib/comune"
import { NuovaRisposta, schedaRecensione, type RecensioneSalvata } from "../../lib/regole"

/** Scrive, cambia o (con testo vuoto) toglie la risposta del negozio. In vetrina compare solo sulle pubblicate. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { testo } = valida(NuovaRisposta, req.body)
  const recensione = await servizioRecensioni(req).rispondi(req.params.id, testo, testo ? await chi(req) : "")
  res.json({ recensione: schedaRecensione(recensione as unknown as RecensioneSalvata) })
}
