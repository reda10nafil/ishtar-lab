import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { invalido, valida } from "../../../../utili"
import { vedeMargini } from "../../../catalogo/comune/permessi"
import { annullaLotto, concludi, dettaglioLotto, registraDalPannello } from "../lib"
import { AzioneLotto } from "../schema"

/** Un lotto con l'esito di ogni riga, per il resoconto da scaricare; senza costi per chi non vede i margini. */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.json(await dettaglioLotto(req.scope, req.params.id, vedeMargini(req)))
}

/** Righe senza scrittura registrate dal pannello, conclusione o annullamento (a pezzi: ripetere finché `restano` è zero). */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const azione = valida(AzioneLotto, req.body)
  if ("righe" in azione) {
    await registraDalPannello(req.scope, req.params.id, azione.righe)
    res.json({ ok: true })
    return
  }
  if ("concludi" in azione) {
    await concludi(req.scope, req.params.id)
    res.json({ ok: true })
    return
  }
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "store", fields: ["metadata"], pagination: { take: 1 } })
  const config = (data[0] as { metadata?: Record<string, any> } | undefined)?.metadata?.ishtar_catalog
  if (!config?.seller_id) throw invalido("Inizializzare il catalogo Ishtar Lab prima dell’uso")
  res.json(await annullaLotto(req, config, req.params.id))
}
