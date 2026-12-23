import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { interroga } from "../../utili"
import { leggiImpostazioni } from "../impostazioni/lettura"
import { aliquote } from "./lib/conto"
import { contestoCassa } from "./lib/contesto"
import { prodottiInVendita } from "./lib/in-vendita"
import { CANALE_CASSA } from "./lib/vendita"

const MASSIMO_ORDINI = 2000

type OrdineDelGiorno = { total: unknown; status: string; metadata: Record<string, unknown> | null }

const mezzanotte = () => {
  const oggi = new Date()
  oggi.setHours(0, 0, 0, 0)
  return oggi
}

async function incassoDiOggi(req: AuthenticatedMedusaRequest) {
  const { data } = await interroga(req).graph({
    entity: "order",
    fields: ["total", "status", "metadata"],
    filters: { created_at: { $gte: mezzanotte() }, is_draft_order: false },
    pagination: { take: MASSIMO_ORDINI },
  })
  const vendite = (data as unknown as OrdineDelGiorno[]).filter((o) => o.metadata?.canale === CANALE_CASSA && o.status !== "canceled")
  return { vendite: vendite.length, incassato: vendite.reduce((totale, o) => totale + Number(o.total), 0) }
}

/** Quello che serve per aprire la cassa, compreso ciò che manca per vendere. */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const contesto = await contestoCassa(req.scope)
  const [prodotti, oggi, impostazioni] = await Promise.all([prodottiInVendita(req.scope, contesto.valuta), incassoDiOggi(req), leggiImpostazioni(req.scope)])
  const perProdotto = contesto.paese && prodotti.length
    ? await aliquote(req.scope, prodotti.map((p) => ({ id: p.id, prodotto_id: p.id, quantita: 1, prezzo: p.prezzo_min })), contesto.paese, contesto.valuta)
    : new Map<string, number>()
  // `aliquota` null: l'IVA non è configurata, e la cassa non la mostra.
  res.json({ mancanti: contesto.mancanti, prodotti: prodotti.map((p) => ({ ...p, aliquota: perProdotto.get(p.id) ?? null })), oggi, indirizzo: impostazioni.negozio.indirizzo })
}
