import type { MedusaContainer } from "@medusajs/framework/types"
import type { MedusaNextFunction, MedusaRequest, MedusaResponse, MiddlewareFunction } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { bloccatiDaPubblicare, DA_VERIFICARE, DEMO_RESTA, prodottiDimostrativi } from "../admin/catalogo/comune/dimostrativi"
import { invalido } from "../utili"
import type { RottaProtetta } from "./permesso"
import { daControllare, letturaInAttesa, righeDelPezzo, type FlussoImport, type Richiesta, type RigheInAttesa } from "./pubblicazione"

/*
 * Pubblicazione dalle rotte native (piani, ticket 04: CAT-06). Le rotte di Ishtar Lab controllano da sole (catalogo del
 * pannello e azioni in blocco); la console usa quelle di Medusa e Mercur, che non sanno dei dati dimostrativi. I loro
 * ganci arrivano dopo il salvataggio e senza lo stato di prima: bloccherebbero anche una semplice modifica del prodotto
 * dimostrativo già pubblicato, che invece resta com'è. Per questo il controllo sta qui, prima della rotta, e guarda solo
 * il passaggio a «published». Il corpo è già letto: Medusa applica il body parser prima di ogni middleware.
 * Ticket 05: anche l'importazione CSV della console (le righe si controllano alla conferma, quando sono già lette e prima
 * che il workflow le scriva) e i metadati che toglierebbero il segno «dati dimostrativi».
 */

/** Motivo per cui la richiesta non può passare, o null. Stesse regole per rotte native e righe di un import. */
async function motivoRifiuto(scope: MedusaContainer, richiesta: Richiesta): Promise<string | null> {
  const { ids, nuovoDimostrativo, diventaDemo, toglieDemo } = daControllare(richiesta)
  if (nuovoDimostrativo) return DA_VERIFICARE
  if ((await prodottiDimostrativi(scope, toglieDemo)).size) return DEMO_RESTA
  const bloccati = await bloccatiDaPubblicare(scope, ids, new Set(diventaDemo))
  return bloccati.size ? DA_VERIFICARE : null
}

/** Middleware: rifiuta (400) il passaggio a pubblicato di un prodotto dimostrativo senza prezzo confermato. */
export const guardiaPubblicazione = (tipo: Richiesta["tipo"]): MiddlewareFunction =>
  async (req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) => {
    try {
      if (req.method !== "POST") return next()
      const motivo = await motivoRifiuto(req.scope, { tipo, corpo: req.body, id: req.params?.id })
      return motivo ? next(invalido(motivo)) : next()
    } catch (errore) {
      return next(errore)
    }
  }

const WORKFLOW_IMPORT: Record<FlussoImport, string> = { vecchio: "import-products", pezzi: "import-products-as-chunks" }

/**
 * Righe di un import CSV della console in attesa di conferma, lette dal contesto salvato del workflow (e, per il flusso a
 * pezzi, dai pezzi nell'archivio). null se non si trovano: la conferma allora si rifiuta, non si lascia passare alla cieca.
 */
export async function righeImportInAttesa(scope: MedusaContainer, flusso: FlussoImport, transazione: string | undefined): Promise<RigheInAttesa | null> {
  if (!transazione) return null
  const motore = scope.resolve(Modules.WORKFLOW_ENGINE)
  const esecuzioni = await motore.listWorkflowExecutions({ workflow_id: WORKFLOW_IMPORT[flusso], transaction_id: transazione } as never)
  const lettura = letturaInAttesa(esecuzioni[0], flusso)
  if (!lettura) return null
  if ("righe" in lettura) return lettura.righe
  const archivio = scope.resolve(Modules.FILE)
  const tutte: RigheInAttesa = { create: [], update: [] }
  for (const id of lettura.pezzi) {
    const righe = righeDelPezzo((await archivio.getAsBuffer(id)).toString("utf-8"))
    if (!righe) return null
    tutte.create.push(...righe.create)
    tutte.update.push(...righe.update)
  }
  return tutte
}

/**
 * Middleware sulla conferma di un import CSV della console: le righe in attesa passano dalle stesse regole di un lotto.
 * Una conferma rifiutata lascia l'import in attesa, come uno mai confermato: nessun prodotto cambia.
 */
export const guardiaImportConsole = (flusso: FlussoImport): MiddlewareFunction =>
  async (req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) => {
    try {
      const righe = await righeImportInAttesa(req.scope, flusso, req.params?.transaction_id)
      if (!righe) return next(invalido("Importazione non verificabile: righe in attesa non trovate. Caricare di nuovo il file"))
      const motivo = await motivoRifiuto(req.scope, { tipo: "lotto", corpo: righe })
      return motivo ? next(invalido(motivo)) : next()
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
  { matcher: "/admin/products/imports/:transaction_id/confirm", method: ["POST"], middlewares: [guardiaImportConsole("pezzi")] },
  { matcher: "/admin/products/import/:transaction_id/confirm", method: ["POST"], middlewares: [guardiaImportConsole("vecchio")] },
]
