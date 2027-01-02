import { model } from "@medusajs/framework/utils"

/**
 * Un indirizzo a cui non si scrive più. Non segue la scheda del cliente ma l'indirizzo, di cui si tiene solo l'impronta (`consensi.ts`).
 * Un import non la tocca; la toglie solo chi riaccende il consenso sapendo della revoca (`tolta_il`). La riga resta, e serve di nuovo se il cliente si toglie ancora.
 */
export const Esclusione = model.define("esclusione_contatto", {
  id: model.id({ prefix: "escl" }).primaryKey(),
  impronta: model.text().unique(),
  sale: model.text(),
  fonte: model.text(),
  cliente_id: model.text().nullable(),
  quando: model.dateTime(),
  tolta_il: model.dateTime().nullable(),
})
