import type { AuthenticatedMedusaRequest } from "@medusajs/framework/http"
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { inFila } from "../../carte-regalo/comune"
import { ATTESA_LUCCHETTO } from "../catalogo/aggiornamento"
import { servizio } from "../lotti/lib"
import { leggiFoto, oltreGrazia } from "./regole"

/*
 * Registro delle foto caricate dal pannello e pulizia di quelle rimaste senza prodotto (piani, ticket 05: IMP-06).
 * Candidate alla pulizia sono solo le foto di questo registro, mai altri file dell'archivio; prima di toglierne una si
 * ricontrolla, sotto lo stesso lucchetto del caricamento, che nessuna tabella la usi ancora e che sia oltre la grazia.
 */

export type Foto = { id: string; file_id: string; url: string; impronta: string; peso: number; tipo: string; larghezza: number; altezza: number; created_at: Date | string; rimossa_il: Date | null }
const pubblica = ({ id, url, impronta, peso, tipo, larghezza, altezza, created_at }: Foto) => ({ id, url, impronta, peso, tipo, larghezza, altezza, created_at })

/** Colonne che possono contenere l'indirizzo di una foto, e tabelle con metadati che possono citarlo. */
const COLONNE = [["image", "url"], ["media_image", "url"], ["order_claim_item_image", "url"], ["product", "thumbnail"], ["product_variant", "thumbnail"],
  ["inventory_item", "thumbnail"], ["order_line_item", "thumbnail"], ["cart_line_item", "thumbnail"], ["seller", "logo"], ["seller", "banner"]] as const
const METADATI = ["product", "product_variant", "product_collection", "product_category", "image", "media_image", "store", "seller"] as const

/**
 * Indirizzi fra quelli dati che qualcosa usa ancora, anche in righe cancellate (un prodotto si può ripristinare) e nei
 * metadati. Solo le tabelle e le colonne che esistono davvero in questo database.
 */
export async function usate(scope: MedusaContainer, urls: string[]): Promise<Set<string>> {
  if (!urls.length) return new Set()
  const pg = scope.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const { rows: presenti } = await pg.raw(
    "select table_name, column_name from information_schema.columns where table_schema = current_schema() and column_name in ('url', 'thumbnail', 'logo', 'banner', 'metadata')")
  const c = new Set((presenti as { table_name: string; column_name: string }[]).map((r) => `${r.table_name}.${r.column_name}`))
  // L'elenco viaggia come JSON: knex trasformerebbe un array in una lista di parametri.
  const elenco = JSON.stringify(urls), parti: string[] = [], valori: string[] = []
  for (const [tabella, colonna] of COLONNE) if (c.has(`${tabella}.${colonna}`)) {
    parti.push(`select "${colonna}" as url from "${tabella}" where "${colonna}" in (select jsonb_array_elements_text(?::jsonb))`); valori.push(elenco)
  }
  for (const tabella of METADATI) if (c.has(`${tabella}.metadata`)) {
    parti.push(`select u as url from jsonb_array_elements_text(?::jsonb) as u where exists (select 1 from "${tabella}" where position(u in metadata::text) > 0)`); valori.push(elenco)
  }
  const { rows } = await pg.raw(parti.join(" union "), valori)
  return new Set((rows as { url: string }[]).map((r) => r.url))
}

/**
 * Carica una foto (un file per richiesta). La stessa foto già nel registro e non tolta torna com'è, senza un secondo
 * file: lo stesso lucchetto della pulizia impedisce di ridare un indirizzo che si sta togliendo.
 */
export async function caricaFoto(req: AuthenticatedMedusaRequest, dati: { nome: string; contenuto: string }) {
  const foto = leggiFoto(dati)
  return inFila(req, `ishtar-foto:${foto.impronta}`, async () => {
    const s = servizio(req.scope)
    const [gia] = (await s.listFotoCaricatas({ impronta: foto.impronta, rimossa_il: null }, { take: 1 })) as unknown as Foto[]
    if (gia) return { foto: pubblica(gia), gia: true }
    const archivio = req.scope.resolve(Modules.FILE)
    const [salvato] = await archivio.createFiles([{ filename: foto.nomeArchivio, mimeType: foto.tipo, content: foto.base64, access: "public" }])
    try {
      const [registrata] = (await s.createFotoCaricatas([{ file_id: salvato.id, url: salvato.url, impronta: foto.impronta, peso: foto.peso, tipo: foto.tipo,
        larghezza: foto.larghezza, altezza: foto.altezza, creato_da: req.auth_context.actor_id }])) as unknown as Foto[]
      return { foto: pubblica(registrata), gia: false }
    } catch (errore) {
      await archivio.deleteFiles([salvato.id])
      throw errore
    }
  }, ATTESA_LUCCHETTO)
}

/** Foto del registro senza prodotto né altro uso, oltre la grazia: si propongono, non si tolgono. */
export async function orfane(scope: MedusaContainer, adesso = Date.now()) {
  const tutte = ((await servizio(scope).listFotoCaricatas({ rimossa_il: null }, { take: 2000, order: { created_at: "ASC" } })) as unknown as Foto[])
    .filter((f) => oltreGrazia(f.created_at, adesso))
  const inUso = await usate(scope, tutte.map((f) => f.url))
  return tutte.filter((f) => !inUso.has(f.url)).map(pubblica)
}

export type Lasciata = { id: string; motivo: "assente" | "gia-tolta" | "recente" | "usata" }

/** Toglie le foto chieste, una alla volta e ricontrollata al momento; le altre restano con il motivo. */
export async function togliOrfane(req: AuthenticatedMedusaRequest, ids: string[], adesso = Date.now()) {
  const s = servizio(req.scope), tolte: string[] = [], lasciate: Lasciata[] = []
  for (const id of ids) {
    const [f] = (await s.listFotoCaricatas({ id }, { take: 1 })) as unknown as Foto[]
    if (!f) { lasciate.push({ id, motivo: "assente" }); continue }
    const esito = await inFila(req, `ishtar-foto:${f.impronta}`, async (): Promise<Lasciata["motivo"] | null> => {
      const [ora] = (await s.listFotoCaricatas({ id }, { take: 1 })) as unknown as Foto[]
      if (!ora || ora.rimossa_il) return "gia-tolta"
      if (!oltreGrazia(ora.created_at, adesso)) return "recente"
      if ((await usate(req.scope, [ora.url])).size) return "usata"
      await s.updateFotoCaricatas({ id, rimossa_il: new Date(), rimossa_da: req.auth_context.actor_id })
      await req.scope.resolve(Modules.FILE).deleteFiles([ora.file_id])
      return null
    }, ATTESA_LUCCHETTO)
    if (esito) lasciate.push({ id, motivo: esito })
    else tolte.push(id)
  }
  return { tolte, lasciate }
}
