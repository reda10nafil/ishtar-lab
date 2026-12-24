import type { MedusaNextFunction, MedusaRequest, MedusaResponse, MiddlewareFunction } from "@medusajs/framework/http"
import { bloccatiDaPubblicare, DA_VERIFICARE } from "../admin/catalogo/comune/dimostrativi"
import { invalido } from "../utili"
import type { RottaProtetta } from "./permesso"
import { daControllare, type Richiesta } from "./pubblicazione"

/*
 * Pubblicazione dalle rotte native (piani, ticket 04: CAT-06). Le rotte di Ishtar Lab controllano da sole (catalogo del
 * pannello e azioni in blocco); la console usa quelle di Medusa e Mercur, che non sanno dei dati dimostrativi. I loro
 * ganci arrivano dopo il salvataggio e senza lo stato di prima: bloccherebbero anche una semplice modifica del prodotto
 * dimostrativo già pubblicato, che invece resta com'è. Per questo il controllo sta qui, prima della rotta, e guarda solo
 * il passaggio a «published». Il corpo è già letto: Medusa applica il body parser prima di ogni middleware.
 * Resta fuori l'importazione CSV della console (le righe si leggono dentro il workflow): la riguarda il ticket 05.
 */

/** Middleware: rifiuta (400) il passaggio a pubblicato di un prodotto dimostrativo senza prezzo confermato. */
export const guardiaPubblicazione = (tipo: Richiesta["tipo"]): MiddlewareFunction =>
  async (req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) => {
    try {
      if (req.method !== "POST") return next()
      const { ids, nuovoDimostrativo } = daControllare({ tipo, corpo: req.body, id: req.params?.id })
      if (nuovoDimostrativo) return next(invalido(DA_VERIFICARE))
      const bloccati = await bloccatiDaPubblicare(req.scope, ids)
      return bloccati.size ? next(invalido(DA_VERIFICARE)) : next()
    } catch (errore) {
      return next(errore)
    }
  }

const guardia = (matcher: string, tipo: Richiesta["tipo"]): RottaProtetta => ({ matcher, method: ["POST"], middlewares: [guardiaPubblicazione(tipo)] })

export const rotteDimostrativi: RottaProtetta[] = [
  guardia("/admin/products", "creazione"),
  guardia("/admin/products/batch", "lotto"),
  guardia("/admin/products/:id", "per-id"),
  guardia("/admin/products/:id/confirm", "conferma"),
  guardia("/vendor/products", "creazione"),
  guardia("/vendor/products/:id", "per-id"),
]
