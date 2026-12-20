import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { valida } from "../../../../utili"
import { TIPI_IMPORT } from "../../../../../modules/importazioni/tipi"
import { anteprima, LIMITE_MASSIMO, LIMITE_PREDEFINITO, storico } from "../../lib/importa"

const Corpo = z.object({
  tipi: z.array(z.enum(TIPI_IMPORT as [string, ...string[]])).min(1).max(3),
  limite: z.number().int().min(1).max(LIMITE_MASSIMO).default(LIMITE_PREDEFINITO),
})

/** Ultimi import completati del connettore. */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.json(await storico(req.scope, req.params.id))
}

/** Anteprima dell'import in sola lettura: legge dal negozio e confronta, senza scrivere nei dati di Ishtar Lab. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const corpo = valida(Corpo, req.body ?? {})
  res.json(await anteprima(req.scope, req.params.id, corpo.tipi as any, corpo.limite))
}
