import { model } from "@medusajs/framework/utils"

/**
 * Import preparato con un'anteprima e applicato a pagine. Le voci (che contengono anche dati dei clienti) si tolgono a
 * import concluso o scaduto: resta solo il riepilogo.
 */
export const LottoImportazione = model
  .define("lotto_importazione", {
    id: model.id({ prefix: "limp" }).primaryKey(),
    provider: model.text(),
    fonte: model.text(),
    stato: model.enum(["anteprima", "in_corso", "completato", "scaduto"]).default("anteprima"),
    voci: model.json(),
    riepilogo: model.json(),
    posizione: model.number().default(0),
    scade_il: model.dateTime(),
    completato_il: model.dateTime().nullable(),
  })
  .indexes([{ on: ["provider"] }, { on: ["stato"] }])
