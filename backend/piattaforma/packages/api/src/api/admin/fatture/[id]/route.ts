import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { valida } from "../../../utili"
import { destinatarioDi, fatturaEsistente, servizioFatture, soloBozza } from "../lib/comune"
import { comeJson, ModificaFattura, righeDatabase, schedaFattura, totaleCentesimi, type FatturaSalvata } from "../lib/regole"

/** Modifica di una bozza: righe, rivenditore (con una nuova copia dei suoi dati), termini, nota. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const dati = valida(ModificaFattura, req.body)
  const prima = await fatturaEsistente(req, req.params.id)
  soloBozza(prima)
  const righe = dati.righe ? righeDatabase(dati.righe) : undefined
  const fattura = await servizioFatture(req).updateFatturas({
    id: prima.id,
    ...(dati.rivenditore_id ? { rivenditore_id: dati.rivenditore_id, destinatario: comeJson(await destinatarioDi(req, dati.rivenditore_id)) } : {}),
    ...(dati.giorni_pagamento !== undefined ? { giorni_pagamento: dati.giorni_pagamento } : {}),
    ...(righe ? { righe: comeJson(righe), totale_centesimi: totaleCentesimi(righe) } : {}),
    ...(dati.nota !== undefined ? { nota: dati.nota || null } : {}),
  })
  res.json({ fattura: schedaFattura(fattura as unknown as FatturaSalvata) })
}

/** Solo una bozza si cancella (non ha numero); la riga resta nel database come cancellata. */
export async function DELETE(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const fattura = await fatturaEsistente(req, req.params.id)
  soloBozza(fattura)
  await servizioFatture(req).softDeleteFatturas([fattura.id])
  res.json({ id: fattura.id, eliminata: true })
}
