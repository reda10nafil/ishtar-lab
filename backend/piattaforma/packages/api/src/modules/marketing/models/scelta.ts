import { model } from "@medusajs/framework/utils"

/**
 * Una scelta di un cliente sulle email del negozio: la prova di chi ha detto sì o basta, quando, da dove e per che cosa.
 * Si aggiunge soltanto. Resta anche se il cliente viene eliminato: qui c'è il suo codice interno, non il nome né l'indirizzo.
 */
export const Scelta = model
  .define("scelta_contatto", {
    id: model.id({ prefix: "scel" }).primaryKey(),
    cliente_id: model.text(),
    azione: model.enum(["dato", "modificato", "tolto"]),
    finalita: model.array(),
    fonte: model.text(),
    // Il consenso riacceso dopo una revoca dice quale: chi l'ha fatto l'aveva davanti e ha confermato.
    dopo_revoca_del: model.dateTime().nullable(),
    // Chi l'ha scritto nel pannello; vuoto se l'ha fatto il cliente dal link nell'email.
    chi: model.text().nullable(),
    quando: model.dateTime(),
  })
  .indexes([{ on: ["cliente_id"] }])
