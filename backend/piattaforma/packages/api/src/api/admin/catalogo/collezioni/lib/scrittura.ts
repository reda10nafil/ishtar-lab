import type { AuthenticatedMedusaRequest } from "@medusajs/framework/http"
import type { z } from "@medusajs/framework/zod"
import {
  batchLinkProductsToCollectionWorkflow,
  createCollectionsWorkflow,
  deleteCollectionsWorkflow,
  updateCollectionsWorkflow,
} from "@medusajs/medusa/core-flows"
import { interroga, nonTrovato } from "../../../../utili"
import { inFila } from "../../../carte-regalo/comune"
import { indirizzoUnico, metadataUnito, pianoProdotti, type ModificaCollezione, type NuovaCollezione, type ProdottoNoto } from "./regole"

/**
 * Scritture delle collezioni, una alla volta (lucchetto «collezioni»): l'indirizzo unico e il controllo «un prodotto in
 * una sola collezione» valgono solo se nessun'altra scrittura li cambia nel frattempo.
 */
const LUCCHETTO = "collezioni"

type Collezione = { id: string; title: string; handle: string; metadata: Record<string, unknown> | null; products?: ({ id: string } | null)[] }

async function leggiCollezione(req: AuthenticatedMedusaRequest, id: string): Promise<Collezione> {
  const { data } = await interroga(req).graph({ entity: "product_collection", fields: ["id", "title", "handle", "metadata", "products.id"], filters: { id } })
  const trovata = data[0] as unknown as Collezione | undefined
  if (!trovata) throw nonTrovato("Collection")
  return trovata
}

async function indirizziPresi(req: AuthenticatedMedusaRequest, tranne?: string): Promise<Set<string>> {
  const { data } = await interroga(req).graph({ entity: "product_collection", fields: ["id", "handle"] })
  return new Set((data as { id: string; handle: string }[]).filter((c) => c.id !== tranne).map((c) => c.handle))
}

async function prodottiNoti(req: AuthenticatedMedusaRequest, ids: string[]): Promise<Map<string, ProdottoNoto>> {
  if (!ids.length) return new Map()
  const { data } = await interroga(req).graph({ entity: "product", fields: ["id", "title", "collection_id", "collection.id", "collection.title"], filters: { id: [...new Set(ids)] } })
  // Una collezione eliminata prima di questa correzione può aver lasciato il suo id nel prodotto: senza collezione
  // letta, il prodotto è libero.
  return new Map(
    (data as { id: string; title: string; collection_id: string | null; collection?: { id?: string; title?: string } | null }[]).map((p) => [
      p.id,
      { nome: p.title, collezione_id: p.collection?.id ? p.collection_id ?? null : null, collezione: p.collection?.title ?? null },
    ])
  )
}

const idProdotti = (c: Collezione) => (c.products ?? []).flatMap((p) => (p ? [p.id] : []))

async function collegaProdotti(req: AuthenticatedMedusaRequest, id: string, piano: { aggiungi: string[]; togli: string[] }) {
  if (!piano.aggiungi.length && !piano.togli.length) return
  await batchLinkProductsToCollectionWorkflow(req.scope).run({ input: { id, add: piano.aggiungi, remove: piano.togli } })
}

type DatiNuovi = z.infer<typeof NuovaCollezione>
type DatiModifica = z.infer<typeof ModificaCollezione>

/** Nuova collezione: indirizzo dal titolo (poi segue il titolo finché nessuno lo cambia altrove) e prodotti spuntati. */
export const creaCollezione = (req: AuthenticatedMedusaRequest, dati: DatiNuovi) =>
  inFila(req, LUCCHETTO, async () => {
    const piano = pianoProdotti(null, [], dati.prodotti ?? [], await prodottiNoti(req, dati.prodotti ?? []))
    const handle = indirizzoUnico(dati.titolo, await indirizziPresi(req))
    const { result } = await createCollectionsWorkflow(req.scope).run({
      input: {
        collections: [{
          title: dati.titolo,
          handle,
          metadata: metadataUnito(null, { descrizione: dati.descrizione ?? null, visibile: dati.visibile ?? false, indirizzo_automatico: true }),
        }],
      },
    })
    const creata = result[0]
    try {
      await collegaProdotti(req, creata.id, piano)
    } catch (errore) {
      // Senza i suoi prodotti la collezione non è quella chiesta: si toglie, e l'errore arriva al pannello.
      await deleteCollectionsWorkflow(req.scope).run({ input: { ids: [creata.id] } })
      throw errore
    }
    return { id: creata.id, titolo: creata.title, indirizzo: creata.handle }
  })

/** Modifica: tutto controllato prima di scrivere, così un prodotto rifiutato non lascia il titolo cambiato a metà. */
export const modificaCollezione = (req: AuthenticatedMedusaRequest, id: string, dati: DatiModifica) =>
  inFila(req, LUCCHETTO, async () => {
    const attuale = await leggiCollezione(req, id)
    const piano = dati.prodotti ? pianoProdotti(id, idProdotti(attuale), dati.prodotti, await prodottiNoti(req, dati.prodotti)) : null
    const update: { title?: string; handle?: string; metadata?: Record<string, unknown> } = {}
    if (dati.titolo !== undefined && dati.titolo !== attuale.title) {
      update.title = dati.titolo
      if (attuale.metadata?.indirizzo_automatico === true) update.handle = indirizzoUnico(dati.titolo, await indirizziPresi(req, id))
    }
    if (dati.descrizione !== undefined || dati.visibile !== undefined) {
      update.metadata = metadataUnito(attuale.metadata, { descrizione: dati.descrizione, visibile: dati.visibile })
    }
    if (Object.keys(update).length) await updateCollectionsWorkflow(req.scope).run({ input: { selector: { id }, update } })
    if (piano) await collegaProdotti(req, id, piano)
    return { id, ...(update.title ? { titolo: update.title } : {}), ...(update.handle ? { indirizzo: update.handle } : {}) }
  })

/**
 * I prodotti restano nel catalogo e perdono solo la collezione. Medusa elimina la collezione senza staccarli (il loro
 * collection_id resterebbe su una collezione cancellata), quindi si staccano prima.
 */
export const eliminaCollezione = (req: AuthenticatedMedusaRequest, id: string) =>
  inFila(req, LUCCHETTO, async () => {
    const attuale = await leggiCollezione(req, id)
    await collegaProdotti(req, id, { aggiungi: [], togli: idProdotti(attuale) })
    await deleteCollectionsWorkflow(req.scope).run({ input: { ids: [id] } })
    return { id, eliminata: true }
  })
