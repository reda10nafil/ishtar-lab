import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { valida } from "../../utili"
import { chi, servizioSpese } from "./lib/comune"
import { centesimi, NuovaSpesa, schedaSpesa, type SpesaSalvata } from "./lib/regole"

const MASSIMO = 5000

/** Tutte le spese, dalla più recente: periodi, categorie e totali li calcola il pannello. */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const spese = (await servizioSpese(req).listSpesas({}, { order: { data: "DESC", created_at: "DESC" }, take: MASSIMO })) as unknown as SpesaSalvata[]
  res.json({ spese: spese.map(schedaSpesa) })
}

export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const dati = valida(NuovaSpesa, req.body)
  const spesa = await servizioSpese(req).createSpesas({
    data: dati.data,
    fornitore: dati.fornitore,
    categoria: dati.categoria,
    importo_centesimi: centesimi(dati.importo),
    iva_centesimi: dati.iva == null ? null : centesimi(dati.iva),
    ricevuta: dati.ricevuta,
    nota: dati.nota || null,
    autore: await chi(req),
  })
  res.status(201).json({ spesa: schedaSpesa(spesa as unknown as SpesaSalvata) })
}
