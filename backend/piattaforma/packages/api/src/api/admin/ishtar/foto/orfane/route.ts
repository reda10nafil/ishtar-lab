import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { valida } from "../../../../utili"
import { orfane, togliOrfane } from "../lib"

/** Foto caricate dal pannello e rimaste senza prodotto da più di un giorno: solo l'elenco (IMP-06). */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.json({ foto: await orfane(req.scope) })
}

const Togli = z.object({ togli: z.array(z.string().regex(/^fcar_[A-Za-z0-9]{1,60}$/, "Foto non valida")).min(1).max(100) })

/** Toglie dall'archivio le foto scelte da chi guarda l'elenco, ricontrollando ciascuna al momento. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.json(await togliOrfane(req, valida(Togli, req.body).togli))
}
