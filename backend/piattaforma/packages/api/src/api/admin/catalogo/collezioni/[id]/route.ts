import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { valida } from "../../../../utili"
import { ModificaCollezione } from "../lib/regole"
import { eliminaCollezione, modificaCollezione } from "../lib/scrittura"

/** Nome, descrizione, visibilità e prodotti, solo i campi inviati. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const dati = valida(ModificaCollezione, req.body)
  res.json({ collezione: await modificaCollezione(req, req.params.id, dati) })
}

export async function DELETE(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.json(await eliminaCollezione(req, req.params.id))
}
