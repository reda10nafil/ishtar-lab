import { model } from "@medusajs/framework/utils"

/**
 * Una spesa del negozio, registrata a mano. La data è il giorno del calendario (AAAA-MM-GG), non un istante.
 * Gli importi sono in centesimi interi, IVA inclusa; l'IVA, quando è nota, è scritta a parte.
 * `ricevuta` dice se c'è; il file, quando è allegato, sta nell'archivio e qui restano chiave, nome, tipo e grandezza
 * (T23, 23/12/2026). La chiave non esce mai dal server. L'autore resta per il registro, non esce nel pannello.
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
    ricevuta_chiave: model.text().nullable(),
    ricevuta_nome: model.text().nullable(),
    ricevuta_tipo: model.text().nullable(),
    ricevuta_byte: model.number().nullable(),
    nota: model.text().nullable(),
    autore: model.text().nullable(),
  })
  .indexes([{ on: ["data"] }, { on: ["categoria"] }])
