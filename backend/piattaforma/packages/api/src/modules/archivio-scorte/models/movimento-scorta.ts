import { model } from "@medusajs/framework/utils"

/**
 * Movimento di scorte uscito dallo storico del livello, che tiene solo gli ultimi 100 (workflows/catalogo/movimenti.ts):
 * prima si perdeva, qui resta. `voce` è la voce dello storico com'era, con prima, dopo, motivo, data e autore.
 */
export const MovimentoScorta = model
  .define("movimento_scorta", {
    id: model.id({ prefix: "movs" }).primaryKey(),
    articolo_id: model.text(),
    deposito_id: model.text(),
    movimento_id: model.text(),
    voce: model.json(),
  })
  .indexes([{ on: ["articolo_id", "deposito_id", "movimento_id"], unique: true }])
