import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { interroga, rifiutato } from "../../../../utili"
import { assente } from "../../lib/assente"
import { chiE } from "../../lib/movimenti"
import { rilasciaUna } from "../../lib/riserve"

/** Le riserve degli ordini seguono l'ordine: da qui si tolgono solo quelle manuali. */
export async function DELETE(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { id } = req.params
  const { data } = await interroga(req).graph({ entity: "reservation", fields: ["id", "inventory_item_id", "line_item_id"], filters: { id } })
  const riserva = data[0] as { id: string; inventory_item_id: string; line_item_id: string | null } | undefined
  if (!riserva) throw assente("Reservation")
  if (riserva.line_item_id) throw rifiutato("This reservation belongs to an order: release it from the order")
  if (!(await rilasciaUna(req.scope, riserva, await chiE(req)))) throw assente("Reservation")
  res.json({ id, eliminata: true })
}
