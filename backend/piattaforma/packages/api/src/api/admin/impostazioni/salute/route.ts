import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { updateStoresWorkflow } from "@medusajs/medusa/core-flows"
import { valida } from "../../../utili"
import { leggiStore } from "../lettura"
import { LIMITI_SOGLIE, metadatiConSoglie } from "./lib/controlli"
import { dimenticaSalute, saluteDi } from "./lib/strumenti"

/** Stato di database, archivio, code e spazio su disco (OPS-10). Risponde sempre: ogni servizio porta il proprio stato. */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.json(await saluteDi(req.scope))
}

const Soglie = z.object({
  spazio_gb: z
    .number({ error: "Enter the minimum free space in GB" })
    .min(LIMITI_SOGLIE.spazio_gb[0], "The minimum free space must be at least 0.5 GB")
    .max(LIMITI_SOGLIE.spazio_gb[1], "The minimum free space is too high"),
  coda: z
    .number({ error: "Enter how many waiting jobs are too many" })
    .int("Use a whole number of jobs")
    .min(LIMITI_SOGLIE.coda[0], "Use at least 1 waiting job")
    .max(LIMITI_SOGLIE.coda[1], "Too many waiting jobs"),
})

/** Soglie degli avvisi sullo stato dei servizi, scelte in Impostazioni › Dati. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const soglie = valida(Soglie, req.body)
  const store = await leggiStore(req.scope)
  await updateStoresWorkflow(req.scope).run({
    input: { selector: { id: store.id }, update: { metadata: metadatiConSoglie(store.metadata, soglie) } },
  })
  dimenticaSalute()
  res.json({ soglie })
}
