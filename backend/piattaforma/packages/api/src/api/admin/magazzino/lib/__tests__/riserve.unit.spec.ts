import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { elencoRiserve, ParametriRiserve, rilasciaScadute, rilasciaUna, scaduta, type Riserva } from "../riserve"

const ora = Date.now()
const ieri = new Date(ora - 86_400_000).toISOString()
const domani = new Date(ora + 86_400_000).toISOString()

/** Riserve in memoria. `vista`: cosa risponde la rilettura sotto il lucchetto, per simulare una riserva cambiata nel frattempo. */
function ambiente(iniziali: Partial<Riserva>[], { bloccata, alLucchetto }: { bloccata?: string; alLucchetto?: (r: Riserva[]) => void } = {}) {
  const riserve = iniziali.map((r, i) => ({ id: `res_${i + 1}`, inventory_item_id: "iitem_1", location_id: "sloc_1", quantity: 1, line_item_id: null, metadata: null, created_at: ieri, ...r })) as Riserva[]
  const tolte: string[] = []
  const log: string[] = []
  const vive = (f: any) => riserve.filter((r) => !tolte.includes(r.id) && (!f.id || f.id.includes(r.id)) && (!("line_item_id" in f) || (r.line_item_id ?? null) === f.line_item_id))
  const moduli: Record<string, unknown> = {
    [Modules.INVENTORY]: {
      listReservationItems: async (f: object) => structuredClone(vive(f)),
      updateReservationItems: async (dati: { id: string; metadata: Record<string, unknown> }[]) => { for (const d of dati) riserve.find((r) => r.id === d.id)!.metadata = d.metadata },
      softDeleteReservationItems: async (ids: string[]) => { tolte.push(...ids) },
    },
    [Modules.LOCKING]: { execute: async (chiavi: string[], lavoro: () => Promise<unknown>) => {
      if (chiavi.includes(bloccata ?? "")) throw new Error("Timed-out acquiring lock.")
      alLucchetto?.(riserve)
      return lavoro()
    } },
    [ContainerRegistrationKeys.LOGGER]: { warn: (m: string) => log.push(m) },
  }
  return { scope: { resolve: (k: string) => moduli[k] } as never, riserve, tolte, log }
}

describe("riserve scadute", () => {
  it("scade solo una riserva manuale con una data scritta e passata", () => {
    expect(scaduta({ line_item_id: null, metadata: { scade_il: ieri } }, ora)).toBe(true)
    expect(scaduta({ line_item_id: null, metadata: { scade_il: domani } }, ora)).toBe(false)
    expect(scaduta({ line_item_id: null, metadata: null }, ora)).toBe(false)
    expect(scaduta({ line_item_id: null, metadata: { scade_il: "non è una data" } }, ora)).toBe(false)
    expect(scaduta({ line_item_id: "ordli_1", metadata: { scade_il: ieri } }, ora)).toBe(false)
  })
  it("il rilascio toglie solo quelle, e scrive nella riserva chi, quando e perché", async () => {
    const amb = ambiente([{ metadata: { scade_il: ieri, creata_da: "a@prova.it" } }, { metadata: { scade_il: domani } }, {}, { line_item_id: "ordli_1", metadata: { scade_il: ieri } }])
    const { rilasciate, rimaste } = await rilasciaScadute(amb.scope, "Automatic")
    expect([rilasciate.map((r) => r.id), rimaste, amb.tolte]).toEqual([["res_1"], 0, ["res_1"]])
    expect(amb.riserve[0].metadata).toMatchObject({ creata_da: "a@prova.it", scade_il: ieri, rilascio: { chi: "Automatic", motivo: "scaduta" } })
  })
  it("un secondo giro non trova più niente", async () => {
    const amb = ambiente([{ metadata: { scade_il: ieri } }])
    await rilasciaScadute(amb.scope, "Automatic")
    expect((await rilasciaScadute(amb.scope, "Automatic")).rilasciate).toEqual([])
    expect(amb.tolte).toEqual(["res_1"])
  })
  it("scadenza allungata mentre si aspettava il lucchetto: non si tocca", async () => {
    const amb = ambiente([{ metadata: { scade_il: ieri } }], { alLucchetto: (r) => { r[0].metadata = { scade_il: domani } } })
    expect((await rilasciaScadute(amb.scope, "Automatic")).rilasciate).toEqual([])
    expect(amb.tolte).toEqual([])
  })
  it("una voce che non si riesce a bloccare non ferma le altre, e resta nel conto", async () => {
    const amb = ambiente([{ inventory_item_id: "iitem_1", metadata: { scade_il: ieri } }, { inventory_item_id: "iitem_2", metadata: { scade_il: ieri } }], { bloccata: "iitem_1" })
    const esito = await rilasciaScadute(amb.scope, "Automatic")
    expect([esito.rilasciate.map((r) => r.id), esito.rimaste, amb.tolte]).toEqual([["res_2"], 1, ["res_2"]])
    expect(amb.log.join()).toMatch(/iitem_1 non rilasciate: Timed-out/)
  })
  it("a mano: motivo diverso; una riserva diventata di un ordine non si toglie", async () => {
    const amb = ambiente([{}, { line_item_id: "ordli_1" }])
    expect(await rilasciaUna(amb.scope, amb.riserve[0], "io@prova.it")).toBe(true)
    expect(amb.riserve[0].metadata).toMatchObject({ rilascio: { chi: "io@prova.it", motivo: "a_mano" } })
    expect(await rilasciaUna(amb.scope, amb.riserve[1], "io@prova.it")).toBe(false)
    expect(amb.tolte).toEqual(["res_1"])
  })
})

describe("elenco delle riserve", () => {
  const riserva = (id: string, dati: object) => ({ id, articolo_id: "a", sku: "SKU-1", prodotto: "Borsa", variante: null, azienda_id: "s", azienda: "S", deposito_id: "d", deposito: "D", quantita: 2, origine: "manuale" as const,
    ordine: null, descrizione: null, creata_il: ieri, creata_da: null, scade_il: null, scaduta: false, rilascio: null, ...dati })
  it("prima le scadute, poi le più recenti; si cerca anche per numero d'ordine", () => {
    const righe = [riserva("vecchia", { creata_il: "2026-01-01T00:00:00.000Z" }), riserva("nuova", { origine: "ordine", ordine: 41 }), riserva("scaduta", { creata_il: "2025-01-01T00:00:00.000Z", scaduta: true })] as never
    const esito = elencoRiserve(righe, ParametriRiserve.parse({}))
    expect([esito.riserve.map((r) => r.id), esito.unita, esito.scadute]).toEqual([["scaduta", "nuova", "vecchia"], 6, 1])
    expect(elencoRiserve(righe, ParametriRiserve.parse({ q: "#41" })).riserve.map((r) => r.id)).toEqual(["nuova"])
  })
})
