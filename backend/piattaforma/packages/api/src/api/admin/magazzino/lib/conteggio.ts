import { randomBytes } from "node:crypto"
import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { invalido, valida } from "../../../utili"
import { chiE, conArchivio } from "./movimenti"
import { conflittoInConteggio, idMovimentoConteggio, messaggioConteggio, pianoConteggio, righeVerbale } from "./operazioni"
import { leggiScorte } from "./scorte"
import { ConflittoHttp, eseguiScorte, rispondiConflitto } from "./scrittura"

const Conteggio = z.object({
  // Il pannello lo sceglie quando si comincia a contare: un invio ripetuto dopo una risposta persa resta lo stesso conteggio.
  id: z.string().regex(/^cnt-\d{8}-[0-9a-f]{6}$/, "Invalid data").optional(),
  righe: z
    .array(
      z.object({
        articolo_id: z.string().min(1),
        deposito_id: z.string().min(1),
        contata: z.number({ message: "Enter the counted quantity" }).int("Counted quantities must be whole numbers").min(0, "A counted quantity cannot be negative"),
        // Giacenza mostrata quando si è iniziato a contare.
        prima: z.number().int().optional(),
      })
    )
    .min(1, "Count at least one item")
    .max(1000, "Record no more than 1,000 items at a time"),
  nota: z.string().trim().max(300).optional(),
})

const nuovoConteggio = () => `cnt-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${randomBytes(3).toString("hex")}`

/**
 * Conteggio fisico, per l'amministratore (tutte le aziende) e per un'azienda (solo le sue righe). Si tocca solo ciò che è
 * stato contato. Tutto o niente: basta una riga altrui, doppia o con una giacenza cambiata da quando si è iniziato a contare
 * (412 con le righe e i valori attuali) e non si scrive nulla. Le righe si scrivono in un solo workflow, sotto il lucchetto
 * di ogni voce. La risposta è il verbale: di ogni riga la quantità del sistema e quella contata, con chi e quando.
 */
export async function registraConteggio(req: AuthenticatedMedusaRequest, res: MedusaResponse, aziendaId?: string) {
  const corpo = valida(Conteggio, req.body)
  const chiavi = corpo.righe.map((r) => `${r.articolo_id}@${r.deposito_id}`)
  if (new Set(chiavi).size !== chiavi.length) throw invalido("The same item appears twice in this count")
  const { righe } = await leggiScorte(req, aziendaId)
  const id = corpo.id ?? nuovoConteggio()
  const piano = pianoConteggio(corpo, righe, (r) => idMovimentoConteggio(id, r))
  if (piano.conflitti.length) return rispondiConflitto(res, new ConflittoHttp(messaggioConteggio(piano.conflitti), piano.conflitti))
  try {
    const [chi, quando] = [await chiE(req), new Date().toISOString()]
    const esiti = await eseguiScorte(req, piano.operazioni, chi, quando)
    const contate = new Set(chiavi)
    const verbale = righeVerbale(id, corpo.righe, esiti, await conArchivio(req, righe.filter((r) => contate.has(r.id))))
    const cambiate = verbale.filter((r) => r.contata !== r.prima)
    res.json({ id, chi, quando, contati: verbale.length, cambiati: cambiate.length, differenza: cambiate.reduce((totale, r) => totale + r.contata - r.prima, 0), righe: verbale })
  } catch (errore) {
    if (errore instanceof ConflittoHttp) {
      // Giacenza cambiata fra la lettura e il lucchetto della voce: come i conflitti del piano, con la riga, così la console
      // la segna da ricontare (la pagina non va ricaricata: si perderebbero i numeri contati).
      const riga = conflittoInConteggio(errore.conflitti[0] as { attuale?: unknown; articolo_id?: string; deposito_id?: string }, corpo, righe)
      return rispondiConflitto(res, riga
        ? new ConflittoHttp(messaggioConteggio([riga]), [riga])
        : new ConflittoHttp("Count not recorded: stock changed while saving. Check the items and record the count again.", errore.conflitti))
    }
    throw errore
  }
}
