import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { invalido, rifiutato, valida } from "../../../../utili"
import { fatturaEsistente, oggi, servizioFatture } from "../../lib/comune"
import { CambioStato, prossimoNumero, scadenza, schedaFattura, transizione, type FatturaSalvata } from "../../lib/regole"

const TENTATIVI = 3

/**
 * Cambio di stato. All'invio la bozza riceve anno e numero (il più alto dell'anno + 1, contando anche le righe
 * cancellate) e la scadenza; se due invii prendono lo stesso numero l'indice unico ne rifiuta uno, che riprova.
 * «Pagata» chiede una data non precedente all'emissione; tornare da pagata a inviata toglie la data.
 */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { stato, data } = valida(CambioStato, req.body)
  const prima = await fatturaEsistente(req, req.params.id)
  const errore = transizione(prima.stato, stato)
  if (errore) throw rifiutato(errore)
  const giorno = data ?? (await oggi(req))
  const servizio = servizioFatture(req)

  if (stato === "inviata" && prima.stato === "bozza") {
    const anno = Number(giorno.slice(0, 4))
    for (let tentativo = 1; ; tentativo++) {
      const stesse = (await servizio.listFatturas({ anno }, { select: ["numero"], withDeleted: true })) as unknown as FatturaSalvata[]
      const numero = prossimoNumero(stesse.map((f) => f.numero).filter((n): n is number => typeof n === "number"))
      try {
        const fattura = await servizio.updateFatturas({ id: prima.id, stato, anno, numero, data_emissione: giorno, scadenza: scadenza(giorno, prima.giorni_pagamento) })
        return res.json({ fattura: schedaFattura(fattura as unknown as FatturaSalvata) })
      } catch (e) {
        if (tentativo >= TENTATIVI || !/unique|duplicate/i.test(String((e as Error)?.message))) throw e
      }
    }
  }

  if (stato === "pagata" && prima.data_emissione && giorno < prima.data_emissione) throw invalido("The payment date can't be before the invoice date")
  const campi =
    stato === "pagata" ? { pagata_il: giorno } : stato === "annullata" ? { annullata_il: giorno } : { pagata_il: null } // pagata → inviata
  const fattura = await servizio.updateFatturas({ id: prima.id, stato, ...campi })
  res.json({ fattura: schedaFattura(fattura as unknown as FatturaSalvata) })
}
