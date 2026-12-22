import { model } from "@medusajs/framework/utils"

/**
 * Una recensione di un prodotto. Il testo del cliente non cambia; la risposta del negozio sta nella stessa riga.
 * Stati: `in_attesa` (appena arrivata), `pubblicata` (visibile a chi compra), `nascosta`.
 * Un cliente recensisce un prodotto una volta sola; le recensioni senza cliente (ospiti, import) non hanno il limite.
 */
export const Recensione = model
  .define("recensione", {
    id: model.id({ prefix: "rcn" }).primaryKey(),
    prodotto_id: model.text(),
    cliente_id: model.text().nullable(),
    ordine_id: model.text().nullable(),
    nome: model.text(),
    voto: model.number(),
    titolo: model.text().nullable(),
    testo: model.text(),
    stato: model.enum(["in_attesa", "pubblicata", "nascosta"]).default("in_attesa"),
    fonte: model.text().default("altro"),
    acquisto_verificato: model.boolean().default(false),
    risposta: model.text().nullable(),
    risposta_autore: model.text().nullable(),
    risposta_il: model.dateTime().nullable(),
    pubblicata_il: model.dateTime().nullable(),
  })
  .indexes([
    { on: ["prodotto_id"] },
    { on: ["stato"] },
    { on: ["cliente_id", "prodotto_id"], unique: true, where: { cliente_id: { $ne: null } } },
  ])
