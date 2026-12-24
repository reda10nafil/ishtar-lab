import { model } from "@medusajs/framework/utils"

/**
 * Associazione delle colonne salvata per un fornitore (IMP-03). Ogni salvataggio è una versione nuova: le precedenti
 * restano. `colonne`: intestazione normalizzata → destinazione, campo personalizzato e convenzione dei numeri.
 */
export const ProfiloCsv = model
  .define("profilo_csv", {
    id: model.id({ prefix: "pcsv" }).primaryKey(),
    fornitore: model.text(),
    chiave: model.text(),
    versione: model.number(),
    colonne: model.json(),
    /** Separatore imposto (",", ";", "\t") oppure null per riconoscerlo dal file. */
    separatore: model.text().nullable(),
    aggiorna: model.boolean().default(false),
    creato_da: model.text().nullable(),
  })
  .indexes([{ on: ["chiave", "versione"], unique: true }])
