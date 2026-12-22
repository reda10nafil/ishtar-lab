import { MedusaError, MedusaService } from "@medusajs/framework/utils"
import { Recensione } from "./models/recensione"

export type StatoModerazione = "pubblicata" | "nascosta"

type NuovaRecensione = {
  prodotto_id: string
  cliente_id: string | null
  ordine_id: string | null
  nome: string
  voto: number
  titolo: string | null
  testo: string
  fonte: string
  acquisto_verificato: boolean
}

const ERRORE_UNICITA = /unique|duplicate|already exists/i

// «Recensione» → «Recensiones» sia per TypeScript sia per Medusa (test in __tests__/nomi.unit.spec.ts).
export default class RecensioniModuleService extends MedusaService({ Recensione }) {
  /** Una recensione nuova entra sempre in attesa: la pubblica lo staff. */
  async ricevi(dati: NuovaRecensione) {
    try {
      return await this.createRecensiones({ ...dati, stato: "in_attesa" })
    } catch (errore) {
      if (ERRORE_UNICITA.test((errore as Error).message)) {
        throw new MedusaError(MedusaError.Types.DUPLICATE_ERROR, "This customer has already reviewed this product")
      }
      throw errore
    }
  }

  /** La prima pubblicazione resta datata anche se poi la recensione viene nascosta e ripubblicata. */
  async modera(id: string, stato: StatoModerazione) {
    const recensione = await this.retrieveRecensione(id)
    if (recensione.stato === stato) return recensione
    return this.updateRecensiones({
      id,
      stato,
      ...(stato === "pubblicata" && !recensione.pubblicata_il ? { pubblicata_il: new Date() } : {}),
    })
  }

  /** Testo vuoto: la risposta si toglie. */
  async rispondi(id: string, testo: string, autore: string) {
    await this.retrieveRecensione(id)
    return this.updateRecensiones(
      testo ? { id, risposta: testo, risposta_autore: autore, risposta_il: new Date() } : { id, risposta: null, risposta_autore: null, risposta_il: null }
    )
  }
}
