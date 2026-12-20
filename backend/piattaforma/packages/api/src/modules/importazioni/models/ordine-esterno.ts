import { model } from "@medusajs/framework/utils"

/**
 * Ordine letto da un negozio esterno. Resta un record a sé: non è un ordine Medusa, quindi non tocca scorte, numerazione,
 * dashboard o eventi di vendita di Ishtar Lab.
 */
export const OrdineEsterno = model
  .define("ordine_esterno", {
    id: model.id({ prefix: "oext" }).primaryKey(),
    fonte: model.text(),
    id_esterno: model.text(),
    numero: model.text(),
    data: model.dateTime().nullable(),
    stato: model.text(),
    valuta: model.text(),
    totale: model.bigNumber(),
    email: model.text().nullable(),
    cliente_id: model.text().nullable(),
    righe: model.json(),
  })
  .indexes([{ on: ["fonte", "id_esterno"], unique: true }, { on: ["cliente_id"] }])
