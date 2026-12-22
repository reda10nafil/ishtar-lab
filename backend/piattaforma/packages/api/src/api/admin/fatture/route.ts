import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { valida } from "../../utili"
import { chi, destinatarioDi, servizioFatture } from "./lib/comune"
import { comeJson, NuovaFattura, righeDatabase, schedaFattura, totaleCentesimi, type FatturaSalvata } from "./lib/regole"

const MASSIMO = 5000

/** Tutte le fatture, dalla più recente: scadute, saldi e indicatori li calcola il pannello. */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const fatture = (await servizioFatture(req).listFatturas({}, { order: { created_at: "DESC" }, take: MASSIMO })) as unknown as FatturaSalvata[]
  res.json({ fatture: fatture.map(schedaFattura) })
}

/** Una fattura nasce sempre bozza, senza numero. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const dati = valida(NuovaFattura, req.body)
  const righe = righeDatabase(dati.righe)
  const fattura = await servizioFatture(req).createFatturas({
    stato: "bozza",
    rivenditore_id: dati.rivenditore_id,
    destinatario: comeJson(await destinatarioDi(req, dati.rivenditore_id)),
    giorni_pagamento: dati.giorni_pagamento,
    righe: comeJson(righe),
    totale_centesimi: totaleCentesimi(righe),
    nota: dati.nota || null,
    autore: await chi(req),
  })
  res.status(201).json({ fattura: schedaFattura(fattura as unknown as FatturaSalvata) })
}
