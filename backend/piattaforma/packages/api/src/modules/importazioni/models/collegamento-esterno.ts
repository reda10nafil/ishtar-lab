import { model } from "@medusajs/framework/utils"

/**
 * Legame tra un record di un negozio esterno e quello di Ishtar Lab: evita doppioni a ogni import e conserva la
 * provenienza. `fonte` distingue negozi diversi dello stesso servizio (es. «shopify:negozio.myshopify.com»).
 */
export const CollegamentoEsterno = model
  .define("collegamento_esterno", {
    id: model.id({ prefix: "cext" }).primaryKey(),
    fonte: model.text(),
    tipo: model.enum(["variante", "cliente", "ordine"]),
    id_esterno: model.text(),
    id_ishtar: model.text(),
    ultimo_sync: model.dateTime(),
  })
  .indexes([{ on: ["fonte", "tipo", "id_esterno"], unique: true }, { on: ["id_ishtar"] }])
