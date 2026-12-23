import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { invalido, valida } from "../../../utili"
import { servizioSpese, spesaEsistente } from "../lib/comune"
import { campiDatabase, euro, ModificaSpesa, schedaSpesa, type SpesaSalvata } from "../lib/regole"

/** Modifica: l'IVA resta entro l'importo anche quando cambia uno solo dei due. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const dati = valida(ModificaSpesa, req.body)
  const prima = await spesaEsistente(req, req.params.id)
  const importo = dati.importo ?? euro(prima.importo_centesimi) ?? 0
  const iva = dati.iva !== undefined ? dati.iva : euro(prima.iva_centesimi)
  if (iva != null && iva > importo) throw invalido("VAT can't be more than the amount")
  if (dati.ricevuta === false && prima.ricevuta_chiave) throw invalido("Remove the receipt file first")
  const spesa = await servizioSpese(req).updateSpesas({ id: prima.id, ...campiDatabase(dati) })
  res.json({ spesa: schedaSpesa(spesa as unknown as SpesaSalvata) })
}

/** Una spesa eliminata sparisce dal pannello; la riga resta nel database come cancellata (recuperabile), con il suo file. */
export async function DELETE(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const spesa = await spesaEsistente(req, req.params.id)
  await servizioSpese(req).softDeleteSpesas([spesa.id])
  res.json({ id: spesa.id, eliminata: true })
}
