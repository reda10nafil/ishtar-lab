import { model } from "@medusajs/framework/utils"

/**
 * Esito di una riga di un lotto CSV (IMP-04): creata, aggiornata, invariata, saltata, in errore o in conflitto, con il
 * motivo e i valori scritti (prima → dopo), che servono all'annullamento. `riga` è il numero della riga nel file.
 */
export const RigaCsv = model
  .define("riga_csv", {
    id: model.id({ prefix: "rcsv" }).primaryKey(),
    lotto_id: model.text(),
    riga: model.number(),
    sku: model.text(),
    esito: model.enum(["creato", "aggiornato", "invariato", "saltato", "errore", "conflitto"]),
    motivo: model.text().nullable(),
    prodotto_id: model.text().nullable(),
    /** Aggiornato: `{campo: {prima, dopo}}` e `scorte`; creato: la scheda come il server l'ha salvata. */
    valori: model.json().nullable(),
    /** Esito dell'annullamento di questa riga (ripristinata, lasciata e perché). */
    annullamento: model.text().nullable(),
  })
  .indexes([{ on: ["lotto_id", "riga"], unique: true }])
