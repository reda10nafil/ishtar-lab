import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules, OrderStatus } from "@medusajs/framework/utils"
import {
  addDraftOrderItemsWorkflow,
  beginDraftOrderEditWorkflow,
  cancelDraftOrderEditWorkflow,
  createCartWorkflow,
  createOrderWorkflow,
  deleteDraftOrdersWorkflow,
} from "@medusajs/medusa/core-flows"
import { calcolaConto } from "../api/admin/cassa/lib/conto"
import { contestoCassa } from "../api/admin/cassa/lib/contesto"
import { leggiOfferteInVendita } from "../api/admin/cassa/lib/in-vendita"
import { codiciDi } from "../api/admin/ordini/lib/codici"
import { aggiornaPromozione, creaPromozione, DatiCodice, eliminaPromozione, leggiPromozione, scheda } from "../api/admin/sconti/promozioni"

/**
 * Prova dal vivo del minimo d'ordine: cassa, bozza, modifica di una bozza e carrello. Da rifare dopo ogni aggiornamento
 * di Medusa, perché i ganci in `workflows/hooks/minimo-sconto.ts` dipendono dai suoi flussi.
 * Uso, da `packages/api`: `node ../../../infra/prova-minimo-sconto.mjs`. Crea un codice, due bozze e due carrelli di
 * prova e alla fine cancella quelli, e solo quelli.
 */
export default async function ({ container }: ExecArgs) {
  if (process.env.ISHTAR_INSTANCE_ID !== "ishtar-lab-redx") throw Error("Istanza non autorizzata")
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const ordini = container.resolve(Modules.ORDER)
  const carrelli = container.resolve(Modules.CART)
  const codice = `PROVA-MIN-${Date.now()}`
  const fatte = { bozze: [] as string[], carrelli: [] as string[], promozione: "" }
  let falliti = 0
  const controlla = (nome: string, ok: boolean, detto: unknown = "") => {
    if (!ok) falliti += 1
    console.log(`${ok ? "OK " : "NO "} ${nome}${ok ? "" : ` → ${JSON.stringify(detto)}`}`)
  }
  const sconto = (righe: { adjustments?: { code?: string | null; amount?: unknown }[] | null }[] | null | undefined) =>
    (righe ?? []).flatMap((r) => r.adjustments ?? []).filter((a) => a.code === codice).reduce((s, a) => s + Number(a.amount), 0)
  const messaggio = async (azione: () => Promise<unknown>) => azione().then(() => "", (e: Error) => e.message)

  try {
    const contesto = await contestoCassa(container)
    const [offerta] = (await leggiOfferteInVendita(container, {}, contesto.valuta)).filter((o) => o.prezzo > 0)
    const minimo = 30
    fatte.promozione = await creaPromozione(container, { codice, tipo: "percentuale", valore: 10, descrizione: "Nota di prova", minimo, attivo: true })
    const leggi = async () => scheda(await leggiPromozione(container, fatte.promozione))
    const cambia = async (dati: Record<string, unknown>) =>
      aggiornaPromozione(container, await leggiPromozione(container, fatte.promozione), DatiCodice.parse({ codice, descrizione: "Nota di prova", tipo: "percentuale", valore: 10, ...dati }))

    let s = await leggi()
    controlla("codice creato con minimo e nota", s.minimo === minimo && s.descrizione === "Nota di prova" && s.stato === "attivo", s)
    await cambia({ valore: 20 })
    s = await leggi()
    controlla("cambiando il valore il minimo resta", s.minimo === minimo && s.valore === 20 && s.descrizione === "Nota di prova", s)
    await cambia({ minimo: null, descrizione: "" })
    s = await leggi()
    controlla("null toglie il minimo, nota vuota toglie la nota", s.minimo === null && !s.descrizione, s)
    await cambia({ minimo: 45 })
    await cambia({ minimo })
    s = await leggi()
    controlla("il minimo si rimette e si cambia (una sola regola)", s.minimo === minimo && (await leggiPromozione(container, fatte.promozione)).rules?.length === 1, s)

    // Cassa: solo il conto, nessuna vendita.
    if (offerta) {
      await cambia({ minimo: Math.round(offerta.prezzo * 1.5 * 100) / 100 })
      const conto = (quantita: number) => calcolaConto(container, contesto, [{ offerta_id: offerta.id, quantita }], codice)
      const rifiuto = await messaggio(() => conto(1))
      controlla("cassa sotto il minimo: rifiuto con il motivo", /needs a basket of at least/.test(rifiuto), rifiuto)
      const sopra = await conto(2)
      controlla("cassa sopra il minimo: sconto del 10%", Math.abs(sopra.sconto - Math.round(offerta.prezzo * 2 * 10) / 100) < 0.02, { sconto: sopra.sconto, prezzo: offerta.prezzo })
      await cambia({ minimo })
    } else console.log("--  cassa: nessuna offerta in vendita, conto non provato")

    // Bozza: lo stesso flusso della vendita alla cassa e dell'ordine confermato.
    const bozza = async (quantity: number) => {
      const { result } = await createOrderWorkflow(container).run({
        input: {
          status: OrderStatus.DRAFT, is_draft_order: true, no_notification: true, region_id: contesto.regione?.id, currency_code: contesto.valuta,
          sales_channel_id: contesto.canaleId, promo_codes: [codice], items: [{ title: "Prova minimo", quantity, unit_price: 20, is_tax_inclusive: true, requires_shipping: false }],
        } as never,
      })
      const id = (result as { id: string }).id
      fatte.bozze.push(id)
      return id
    }
    const codiciBozza = async (id: string) => {
      const { data } = await query.graph({ entity: "order", fields: ["id", "items.*", "items.adjustments.*"], filters: { id } })
      return codiciDi(data as unknown as Parameters<typeof codiciDi>[0])
    }
    const sotto = await bozza(1)
    const senza = await codiciBozza(sotto)
    controlla("bozza da 20 €: nessuno sconto", senza.length === 0, senza)
    const con = await codiciBozza(await bozza(2))
    controlla("bozza da 40 €: 4 € di sconto con il suo codice", JSON.stringify(con) === JSON.stringify([{ codice, importo: 4 }]), con)

    // Modifica di una bozza: superando il minimo il codice si applica.
    await beginDraftOrderEditWorkflow(container).run({ input: { order_id: sotto } })
    await addDraftOrderItemsWorkflow(container).run({ input: { order_id: sotto, items: [{ title: "Prova minimo 2", quantity: 1, unit_price: 25, is_tax_inclusive: true, requires_shipping: false }] as never } })
    const anteprima = (await ordini.previewOrderChange(sotto)) as unknown as { items: Parameters<typeof sconto>[0] }
    controlla("bozza portata a 45 €: 4,50 € di sconto in anteprima", Math.abs(sconto(anteprima.items) - 4.5) < 0.01, sconto(anteprima.items))
    await cancelDraftOrderEditWorkflow(container).run({ input: { order_id: sotto } })

    // Carrello: servirà al negozio online.
    const carrello = async (quantity: number) => {
      const { result } = await createCartWorkflow(container).run({
        input: { region_id: contesto.regione?.id, currency_code: contesto.valuta, sales_channel_id: contesto.canaleId ?? undefined, promo_codes: [codice], items: [{ title: "Prova minimo", quantity, unit_price: 20, is_tax_inclusive: true, requires_shipping: false }] } as never,
      })
      fatte.carrelli.push(result.id)
      const { data } = await query.graph({ entity: "cart", fields: ["id", "items.id", "items.adjustments.*"], filters: { id: result.id } })
      return sconto((data[0] as unknown as { items: Parameters<typeof sconto>[0] }).items)
    }
    const c1 = await carrello(1)
    controlla("carrello da 20 €: nessuno sconto", c1 === 0, c1)
    const c2 = await carrello(2)
    controlla("carrello da 40 €: 4 € di sconto", Math.abs(c2 - 4) < 0.01, c2)

    // IVA: il 10% si toglie da quello che paga il cliente, con prezzi che la comprendono (cassa) e che non la comprendono
    // (offerte online di oggi). Il minimo guarda il prezzo delle righe. Limite di Medusa 2.22.3: un ordine creato con un
    // codice riceve lo sconto prima delle tasse, quindi con prezzi senza IVA lo sconto è del 10% del prezzo senza IVA. Da
    // noi non succede: i codici si usano alla cassa (prezzi con IVA) e nel carrello, mai nelle bozze.
    const paese = contesto.regione?.id ? ((await query.graph({ entity: "region", fields: ["countries.iso_2"], filters: { id: contesto.regione.id } })).data[0] as unknown as { countries: { iso_2: string }[] }).countries[0]?.iso_2 : undefined
    const indirizzo = { first_name: "Prova", last_name: "Sconto", address_1: "Via di prova 1", city: "Prova", postal_code: "00000", country_code: paese }
    const campi = ["id", "total", "original_total", "discount_total", "tax_total", "items.*", "items.tax_lines.*", "items.adjustments.*"]
    for (const conIva of [true, false]) {
      const items = [{ title: "Prova IVA", quantity: 2, unit_price: 20, is_tax_inclusive: conIva, requires_shipping: false }]
      const comuni = { region_id: contesto.regione?.id, currency_code: contesto.valuta, sales_channel_id: contesto.canaleId ?? undefined, promo_codes: [codice], items, shipping_address: indirizzo }
      const ordine = (await createOrderWorkflow(container).run({ input: { ...comuni, status: OrderStatus.DRAFT, is_draft_order: true, no_notification: true } as never })).result as { id: string }
      fatte.bozze.push(ordine.id)
      const cart = (await createCartWorkflow(container).run({ input: comuni as never })).result
      fatte.carrelli.push(cart.id)
      for (const [dove, entity, id] of [["bozza", "order", ordine.id], ["carrello", "cart", cart.id]] as const) {
        const { data } = await query.graph({ entity, fields: campi, filters: { id } })
        const d = data[0] as unknown as { total: number; original_total: number; tax_total: number }
        const [totale, pieno] = [Number(d.total), Number(d.original_total)]
        const atteso = conIva ? 40 : 48.8
        if (dove === "bozza" && !conIva) {
          console.log(`--  bozza con prezzi senza IVA: limite noto, il cliente paga ${totale} € su ${pieno} €`)
          continue
        }
        controlla(`${dove}, prezzo ${conIva ? "con" : "senza"} IVA: da ${atteso} € il cliente paga il 10% in meno`, Math.abs(pieno - atteso) < 0.01 && Math.abs(totale - atteso * 0.9) < 0.01, { pieno, totale, iva: Number(d.tax_total) })
      }
    }
  } catch (errore) {
    falliti += 1
    console.log(`NO  prova interrotta → ${(errore as Error).message}`)
  } finally {
    if (fatte.bozze.length) await deleteDraftOrdersWorkflow(container).run({ input: { order_ids: fatte.bozze } })
    if (fatte.carrelli.length) await carrelli.deleteCarts(fatte.carrelli)
    if (fatte.promozione) await eliminaPromozione(container, await leggiPromozione(container, fatte.promozione))
    const { data: bozze } = await query.graph({ entity: "order", fields: ["id"], filters: { id: fatte.bozze.length ? fatte.bozze : ["nessuna"] } })
    const { data: promozioni } = await query.graph({ entity: "promotion", fields: ["id"], filters: { code: codice } })
    controlla("pulizia: niente di prova rimasto", bozze.length === 0 && promozioni.length === 0, { bozze: bozze.length, promozioni: promozioni.length })
  }
  console.log(falliti ? `ESITO: ${falliti} controlli falliti` : "ESITO: tutti i controlli passati")
  if (falliti) process.exitCode = 1
}
