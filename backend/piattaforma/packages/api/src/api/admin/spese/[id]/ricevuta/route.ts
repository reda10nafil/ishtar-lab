import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { nonTrovato, valida } from "../../../../utili"
import { inFila } from "../../../carte-regalo/comune"
import { servizioSpese, spesaEsistente } from "../../lib/comune"
import { schedaSpesa, type SpesaSalvata } from "../../lib/regole"
import { CARTELLA_RICEVUTE, DatiRicevuta, intestazioniRicevuta, leggiRicevuta } from "../../lib/ricevute"

/** Il file si legge solo da qui, con il permesso sulle spese: l'indirizzo nell'archivio non esce mai dal server. */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const spesa = await spesaEsistente(req, req.params.id)
  if (!spesa.ricevuta_chiave) throw nonTrovato("Receipt")
  const contenuto = await req.scope.resolve(Modules.FILE).getAsBuffer(spesa.ricevuta_chiave)
  res.set(intestazioniRicevuta({ nome: spesa.ricevuta_nome ?? "receipt", tipo: spesa.ricevuta_tipo ?? "application/octet-stream" }))
  res.send(contenuto)
}

/** Allega o sostituisce: prima il file nuovo, poi la riga, per ultimo si toglie il vecchio. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const file = leggiRicevuta(valida(DatiRicevuta, req.body))
  const spesa = await inFila(req, `ricevuta:${req.params.id}`, async () => {
    const prima = await spesaEsistente(req, req.params.id)
    const archivio = req.scope.resolve(Modules.FILE)
    const [salvato] = await archivio.createFiles([
      { filename: `${CARTELLA_RICEVUTE}/${prima.id}.${file.estensione}`, mimeType: file.tipo, content: file.base64, access: "private" },
    ])
    try {
      const dopo = await servizioSpese(req).updateSpesas({
        id: prima.id, ricevuta: true, ricevuta_chiave: salvato.id, ricevuta_nome: file.nome, ricevuta_tipo: file.tipo, ricevuta_byte: file.byte,
      })
      if (prima.ricevuta_chiave) await archivio.deleteFiles([prima.ricevuta_chiave])
      return dopo
    } catch (errore) {
      await archivio.deleteFiles([salvato.id])
      throw errore
    }
  })
  res.json({ spesa: schedaSpesa(spesa as unknown as SpesaSalvata) })
}

/** Toglie il file dall'archivio; la spesa resta e torna fra quelle senza ricevuta. */
export async function DELETE(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const spesa = await inFila(req, `ricevuta:${req.params.id}`, async () => {
    const prima = await spesaEsistente(req, req.params.id)
    if (!prima.ricevuta_chiave) throw nonTrovato("Receipt")
    const dopo = await servizioSpese(req).updateSpesas({
      id: prima.id, ricevuta: false, ricevuta_chiave: null, ricevuta_nome: null, ricevuta_tipo: null, ricevuta_byte: null,
    })
    await req.scope.resolve(Modules.FILE).deleteFiles([prima.ricevuta_chiave])
    return dopo
  })
  res.json({ spesa: schedaSpesa(spesa as unknown as SpesaSalvata) })
}
