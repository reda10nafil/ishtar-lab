import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { alCentesimo as arrotonda, invalido } from "../../../utili"
import { minimoDi, VALORE_ARTICOLI } from "../../sconti/minimo"
import { leggiPromozioni, statoDi, tipoDi } from "../../sconti/promozioni"
import type { ContestoCassa } from "./contesto"
import { leggiOfferteInVendita, type OffertaInVendita } from "./in-vendita"

export type RigaBasket = { offerta_id: string; quantita: number }

export type RigaConto = {
  offerta: OffertaInVendita
  prodotto: string
  taglia: string
  quantita: number
  totale: number
  /** Non arrotondato: si arrotonda il totale del conto. */
  sconto: number
}

const subtotaleDi = (righe: RigaConto[]) => arrotonda(righe.reduce((totale, r) => totale + r.totale, 0))

/**
 * Sconto e totale: si arrotonda una volta sola, sul totale, come fa Medusa sull'ordine. Riga per riga (19,99 e 14,70 con il
 * 15%) il conto ballava di un centesimo rispetto all'ordine e la vendita veniva rifiutata ogni volta.
 */
export function chiudiConto(subtotale: number, sconti: number[]) {
  const totale = arrotonda(Math.max(0, subtotale - sconti.reduce((somma, s) => somma + s, 0)))
  return { totale, sconto: arrotonda(subtotale - totale) }
}

const FRASI_STATO: Record<string, (codice: string) => string> = {
  in_pausa: (c) => `${c} is paused`,
  programmato: (c) => `${c} hasn't started yet`,
  terminato: (c) => `${c} has ended`,
}

/** Medusa ignora in silenzio i codici non validi: alla cassa serve il motivo. Restituisce il minimo d'ordine del codice. */
async function controllaCodice(scope: MedusaContainer, codice: string) {
  const [promozione] = await leggiPromozioni(scope, { code: codice })
  if (!promozione) throw invalido(`${codice} isn't live`)
  const stato = statoDi(promozione)
  if (stato !== "attivo") throw invalido(FRASI_STATO[stato]?.(codice) ?? `${codice} isn't live`)
  if (tipoDi(promozione) === "spedizione") throw invalido(`${codice} only covers shipping, and the till doesn't ship`)
  return minimoDi(promozione.rules)
}

async function descrizioni(scope: MedusaContainer, varianti: string[]) {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "product_variant", fields: ["id", "title", "product.title"], filters: { id: varianti } })
  return new Map((data as unknown as { id: string; title: string; product?: { title: string } }[]).map((v) => [v.id, v]))
}

/** Sconto per riga con lo stesso calcolo che Medusa usa sulla bozza d'ordine. */
async function scontiPerRiga(scope: MedusaContainer, righe: RigaConto[], codice: string | null, valuta: string) {
  const azioni = await scope.resolve(Modules.PROMOTION).computeActions(codice ? [codice] : [], {
    currency_code: valuta,
    [VALORE_ARTICOLI]: subtotaleDi(righe),
    items: righe.map((r) => ({
      id: r.offerta.id,
      quantity: r.quantita,
      subtotal: r.totale,
      original_total: r.totale,
      is_discountable: true,
      product: { id: r.offerta.prodotto_id },
      product_id: r.offerta.prodotto_id,
    })),
  } as never)
  const perRiga = new Map<string, number>()
  for (const azione of azioni as { action: string; item_id?: string; amount?: unknown }[]) {
    if (azione.action !== "addItemAdjustment" || !azione.item_id) continue
    perRiga.set(azione.item_id, (perRiga.get(azione.item_id) ?? 0) + Number(azione.amount))
  }
  return perRiga
}

/** Aliquota di ogni riga, se è configurata. Senza aliquote il conto dice che l'IVA non è impostata. */
export async function aliquote(scope: MedusaContainer, righe: { id: string; prodotto_id: string; quantita: number; prezzo: number }[], paese: string, valuta: string) {
  try {
    const linee = await scope.resolve(Modules.TAX).getTaxLines(
      righe.map((r) => ({
        id: r.id,
        product_id: r.prodotto_id,
        quantity: r.quantita,
        unit_price: r.prezzo,
        currency_code: valuta,
      })),
      { address: { country_code: paese } }
    )
    const perRiga = new Map<string, number>()
    for (const linea of linee as { line_item_id?: string; rate?: number | null }[]) {
      if (linea.line_item_id) perRiga.set(linea.line_item_id, (perRiga.get(linea.line_item_id) ?? 0) + Number(linea.rate ?? 0))
    }
    return perRiga
  } catch {
    return new Map<string, number>()
  }
}

/** Il conto si fa sempre sul server: prezzi e scorte non arrivano mai dal browser. */
export async function calcolaConto(scope: MedusaContainer, { valuta, paese }: ContestoCassa, basket: RigaBasket[], codice: string | null) {
  const minimo = codice ? await controllaCodice(scope, codice) : null
  const ids = basket.map((r) => r.offerta_id)
  const offerte = ids.length ? await leggiOfferteInVendita(scope, { id: ids }, valuta) : []
  const perId = new Map(offerte.map((o) => [o.id, o]))
  const nomi = offerte.length ? await descrizioni(scope, offerte.map((o) => o.variante_id)) : new Map()

  const righe = basket.map((riga): RigaConto => {
    const offerta = perId.get(riga.offerta_id)
    if (!offerta) throw invalido("A product in the basket is no longer on sale: remove it to carry on")
    const nome = nomi.get(offerta.variante_id)
    return { offerta, prodotto: nome?.product?.title ?? "Product", taglia: nome?.title ?? "", quantita: riga.quantita, totale: arrotonda(offerta.prezzo * riga.quantita), sconto: 0 }
  })

  const subtotale = subtotaleDi(righe)
  if (minimo && righe.length && subtotale < minimo) throw invalido(`${codice} needs a basket of at least €${minimo.toFixed(2)}`)

  const sconti = await scontiPerRiga(scope, righe, codice, valuta)
  const conSconto = righe.map((r) => ({ ...r, sconto: sconti.get(r.offerta.id) ?? 0 }))
  const { totale, sconto } = chiudiConto(subtotale, conSconto.map((r) => r.sconto))
  if (codice && righe.length && sconto <= 0) throw invalido(`${codice} doesn't apply to these products`)

  const perAliquota = paese && righe.length ? await aliquote(scope, conSconto.map((r) => ({ id: r.offerta.id, prodotto_id: r.offerta.prodotto_id, quantita: r.quantita, prezzo: r.offerta.prezzo })), paese, valuta) : new Map<string, number>()
  const iva = perAliquota.size
    ? arrotonda(
        conSconto.reduce((totale, r) => {
          const aliquota = perAliquota.get(r.offerta.id) ?? 0
          return totale + ((r.totale - r.sconto) * aliquota) / (100 + aliquota)
        }, 0)
      )
    : null

  return { righe: conSconto, subtotale, sconto, iva, totale, codice }
}

export type Conto = Awaited<ReturnType<typeof calcolaConto>>
