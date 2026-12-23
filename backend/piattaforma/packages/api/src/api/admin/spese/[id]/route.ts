import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { invalido, valida } from "../../../utili"
import { inFila } from "../../carte-regalo/comune"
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

/**
 * Una spesa eliminata sparisce dal pannello. La riga resta nel database come cancellata; il file della ricevuta no, perché dal
 * pannello nessuno potrebbe più aprirlo né toglierlo (ticket 24). Se l'archivio non risponde la spesa torna com'era e si riprova.
 */
export async function DELETE(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  // La stessa fila di chi allega o toglie il file: una ricevuta arrivata nel frattempo non resta orfana.
  await inFila(req, `ricevuta:${req.params.id}`, async () => {
    const { id, ricevuta_chiave: chiave } = await spesaEsistente(req, req.params.id)
    await servizioSpese(req).softDeleteSpesas([id])
    if (!chiave) return
    try {
      await req.scope.resolve(Modules.FILE).deleteFiles([chiave])
    } catch (errore) {
      await servizioSpese(req).restoreSpesas([id])
      throw errore
    }
  })
  res.json({ id: req.params.id, eliminata: true })
}
