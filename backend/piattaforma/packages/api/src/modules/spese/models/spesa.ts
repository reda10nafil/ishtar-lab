import { model } from "@medusajs/framework/utils"

/**
 * Una spesa del negozio, registrata a mano. La data è il giorno del calendario (AAAA-MM-GG), non un istante.
 * Gli importi sono in centesimi interi, IVA inclusa; l'IVA, quando è nota, è scritta a parte.
 * La ricevuta è solo un segno: nessun file viene salvato. L'autore resta per il registro, non esce nel pannello.
 */
export const Spesa = model
  .define("spesa", {
    id: model.id({ prefix: "spe" }).primaryKey(),
    data: model.text(),
    fornitore: model.text(),
    categoria: model.text(),
    importo_centesimi: model.number(),
    iva_centesimi: model.number().nullable(),
    ricevuta: model.boolean().default(false),
    nota: model.text().nullable(),
    autore: model.text().nullable(),
  })
  .indexes([{ on: ["data"] }, { on: ["categoria"] }])
