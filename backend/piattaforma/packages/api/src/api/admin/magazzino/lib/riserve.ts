import type { AuthenticatedMedusaRequest } from "@medusajs/framework/http"
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { conLucchettoVoci } from "../../../utili"
import type { RigaInterna } from "./scorte"

/** Perché una riserva manuale non c'è più: è scaduta, o qualcuno l'ha tolta. Resta scritto nella riserva, che non si cancella. */
export type Rilascio = { quando: string; chi: string; motivo: "scaduta" | "a_mano" }

export type Riserva = {
  id: string
  inventory_item_id: string
  location_id: string
  quantity: unknown
  line_item_id?: string | null
  description?: string | null
  created_at: string | Date
  metadata?: Record<string, unknown> | null
}

type Magazzino = {
  listReservationItems: (filtri: object, opzioni?: object) => Promise<Riserva[]>
  updateReservationItems: (dati: { id: string; metadata: Record<string, unknown> }[]) => Promise<unknown>
  softDeleteReservationItems: (ids: string[]) => Promise<unknown>
}
const magazzino = (scope: MedusaContainer) => scope.resolve(Modules.INVENTORY) as unknown as Magazzino

export const ParametriRiserve = z.object({
  q: z.string().trim().max(120).optional(),
  azienda: z.string().optional(),
  deposito: z.string().optional(),
  stato: z.enum(["attive", "rilasciate"], { message: "Unknown reservation status" }).default("attive"),
  limit: z.coerce.number().int().min(1).max(200).default(25),
  offset: z.coerce.number().int().min(0).default(0),
})

const scadenzaDi = (r: Pick<Riserva, "metadata">) => (typeof r.metadata?.scade_il === "string" ? r.metadata.scade_il : null)

/**
 * Scaduta solo se è manuale e chi l'ha creata ha scritto una data, ormai passata. Le riserve di un ordine seguono l'ordine:
 * non scadono mai, qualunque cosa ci sia scritto.
 */
export function scaduta(r: Pick<Riserva, "line_item_id" | "metadata">, ora: number): boolean {
  const scade = scadenzaDi(r)
  return !r.line_item_id && scade !== null && Date.parse(scade) <= ora
}

/** Numero dell'ordine di ogni riga che tiene una riserva. */
async function ordiniDelleRighe(scope: MedusaContainer, righe: string[]) {
  if (!righe.length) return new Map<string, number>()
  const ordini = scope.resolve(Modules.ORDER) as unknown as {
    listOrderItems: (f: object, o: object) => Promise<{ item_id: string; order_id: string }[]>
    listOrders: (f: object, o: object) => Promise<{ id: string; display_id: number }[]>
  }
  const legami = await ordini.listOrderItems({ item_id: righe }, { select: ["item_id", "order_id"], take: null })
  const letti = await ordini.listOrders({ id: [...new Set(legami.map((l) => l.order_id))] }, { select: ["id", "display_id"], take: null })
  const numeri = new Map(letti.map((o) => [o.id, o.display_id]))
  return new Map(legami.flatMap((l) => (numeri.has(l.order_id) ? [[l.item_id, numeri.get(l.order_id)!] as const] : [])))
}

/** Una riserva appartiene a chi possiede l'articolo in quel deposito: le altre non escono da qui. */
export async function leggiRiserve(req: AuthenticatedMedusaRequest, righe: RigaInterna[], stato: "attive" | "rilasciate" = "attive") {
  if (!righe.length) return []
  const perChiave = new Map(righe.map((r) => [`${r.articolo_id}@${r.deposito_id}`, r]))
  const depositi = { location_id: [...new Set(righe.map((r) => r.deposito_id))] }
  // Le rilasciate sono quelle tolte da qui (hanno scritto chi e quando): le riserve di ordini evasi o annullati no.
  const lette = stato === "attive"
    ? await magazzino(req.scope).listReservationItems(depositi, { take: null })
    : (await magazzino(req.scope).listReservationItems({ ...depositi, deleted_at: { $ne: null } }, { take: null, withDeleted: true })).filter((r) => r.metadata?.rilascio)
  const numeri = await ordiniDelleRighe(req.scope, lette.flatMap((r) => (r.line_item_id ? [r.line_item_id] : [])))
  const ora = Date.now()
  return lette.flatMap((riserva) => {
    const riga = perChiave.get(`${riserva.inventory_item_id}@${riserva.location_id}`)
    if (!riga) return []
    return [
      {
        id: riserva.id,
        articolo_id: riga.articolo_id,
        sku: riga.sku,
        prodotto: riga.prodotto,
        variante: riga.variante,
        azienda_id: riga.azienda_id,
        azienda: riga.azienda,
        deposito_id: riga.deposito_id,
        deposito: riga.deposito,
        quantita: Number(riserva.quantity),
        origine: riserva.line_item_id ? ("ordine" as const) : ("manuale" as const),
        ordine: riserva.line_item_id ? numeri.get(riserva.line_item_id) ?? null : null,
        descrizione: riserva.description ?? null,
        creata_il: riserva.created_at,
        creata_da: typeof riserva.metadata?.creata_da === "string" ? riserva.metadata.creata_da : null,
        scade_il: riserva.line_item_id ? null : scadenzaDi(riserva),
        scaduta: stato === "attive" && scaduta(riserva, ora),
        rilascio: stato === "rilasciate" ? (riserva.metadata!.rilascio as Rilascio) : null,
      },
    ]
  })
}

export function elencoRiserve(riserve: Awaited<ReturnType<typeof leggiRiserve>>, parametri: z.infer<typeof ParametriRiserve>) {
  const testo = parametri.q?.toLowerCase()
  const data = (r: (typeof riserve)[number]) => new Date(r.rilascio?.quando ?? r.creata_il).getTime()
  const trovate = riserve
    .filter((r) => !parametri.azienda || r.azienda_id === parametri.azienda)
    .filter((r) => !parametri.deposito || r.deposito_id === parametri.deposito)
    .filter((r) => !testo || [r.sku, r.prodotto, r.variante, r.descrizione, r.ordine === null ? null : `#${r.ordine}`].some((v) => v?.toLowerCase().includes(testo)))
    .sort((a, b) => Number(b.scaduta) - Number(a.scaduta) || data(b) - data(a))
  return {
    riserve: trovate.slice(parametri.offset, parametri.offset + parametri.limit),
    conteggio: trovate.length,
    unita: trovate.reduce((totale, r) => totale + r.quantita, 0),
    scadute: trovate.filter((r) => r.scaduta).length,
    limite: parametri.limit,
    posizione: parametri.offset,
  }
}

/**
 * Libera la merce tenuta da riserve manuali, una voce alla volta sotto il suo lucchetto. Dentro si rilegge: fra l'elenco e il
 * lucchetto una riserva può essere già stata tolta o cambiata, e quelle di un ordine non si toccano mai. Prima si scrive
 * nella riserva chi, quando e perché, poi la si toglie (resta nel database). Non si usa il workflow di Medusa: riprenderebbe
 * lo stesso lucchetto.
 */
async function rilascia(scope: MedusaContainer, voce: string, ids: string[], rilascio: Rilascio, vale: (r: Riserva) => boolean) {
  const servizio = magazzino(scope)
  return conLucchettoVoci({ scope }, [voce], async () => {
    const attuali = (await servizio.listReservationItems({ id: ids }, { take: null })).filter((r) => !r.line_item_id && vale(r))
    if (!attuali.length) return []
    await servizio.updateReservationItems(attuali.map((r) => ({ id: r.id, metadata: { ...(r.metadata ?? {}), rilascio } })))
    await servizio.softDeleteReservationItems(attuali.map((r) => r.id))
    return attuali
  })
}

/** Toglie una riserva manuale su richiesta. Restituisce false se intanto non c'era più. */
export const rilasciaUna = async (scope: MedusaContainer, r: Pick<Riserva, "id" | "inventory_item_id">, chi: string) =>
  (await rilascia(scope, r.inventory_item_id, [r.id], { quando: new Date().toISOString(), chi, motivo: "a_mano" }, () => true)).length > 0

/**
 * Rilascia le riserve manuali con la scadenza passata: la usano il lavoro orario (jobs/rilascia-riserve.ts) e il pulsante del
 * pannello. Una voce che non si riesce a bloccare non ferma le altre: resta scaduta e ci pensa il giro dopo.
 */
export async function rilasciaScadute(scope: MedusaContainer, chi: string) {
  const ora = Date.now()
  const quando = new Date(ora).toISOString()
  const scadute = (await magazzino(scope).listReservationItems({ line_item_id: null }, { take: null })).filter((r) => scaduta(r, ora))
  const perVoce = new Map<string, string[]>()
  for (const r of scadute) perVoce.set(r.inventory_item_id, [...(perVoce.get(r.inventory_item_id) ?? []), r.id])
  const rilasciate: Riserva[] = []
  let rimaste = 0
  for (const [voce, ids] of perVoce) {
    try {
      rilasciate.push(...(await rilascia(scope, voce, ids, { quando, chi, motivo: "scaduta" }, (r) => scaduta(r, ora))))
    } catch (errore) {
      rimaste += ids.length
      scope.resolve(ContainerRegistrationKeys.LOGGER).warn(`Riserve scadute di ${voce} non rilasciate: ${(errore as Error).message}`)
    }
  }
  return { rilasciate, rimaste }
}
