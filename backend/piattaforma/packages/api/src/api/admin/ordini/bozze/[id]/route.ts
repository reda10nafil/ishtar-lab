import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { eliminaBozza } from "../../lib/bozze"

export async function DELETE(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.json(await eliminaBozza(req, req.params.id))
}
