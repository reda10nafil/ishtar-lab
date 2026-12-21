import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { valida } from "../../../../../utili"
import { applica } from "../../../lib/importa"

const Corpo = z.object({ categoria: z.string().trim().max(150).nullish() })

/** Applica un pezzo dell'anteprima: il pannello richiama finché `restanti` è 0. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const corpo = valida(Corpo, req.body ?? {})
  res.json(await applica({ scope: req.scope, autore: req.auth_context.actor_id }, req.params.id, req.params.lotto, corpo.categoria || null))
}
