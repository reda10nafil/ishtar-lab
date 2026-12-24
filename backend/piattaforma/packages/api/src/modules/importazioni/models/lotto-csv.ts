import { model } from "@medusajs/framework/utils"

/**
 * Importazione di un CSV dal pannello (IMP-02, IMP-10): impronta e origine del file, associazione delle colonne usata e
 * chi l'ha avviata. Resta «aperto» finché non si conclude: lo stesso file (stessa impronta) riprende lo stesso lotto senza
 * rifare le righe già registrate. Le righe stanno in `riga_csv`; l'annullamento le ripercorre al contrario.
 */
export const LottoCsv = model
  .define("lotto_csv", {
    id: model.id({ prefix: "lcsv" }).primaryKey(),
    nome_file: model.text(),
    peso: model.number(),
    /** SHA-256 del file, calcolata nel browser prima dell'invio delle righe. */
    impronta: model.text(),
    codifica: model.text(),
    separatore: model.text(),
    /** Intestazioni, destinazioni, campi nuovi, convenzioni dei numeri, «aggiorna» e profilo usato. */
    mappatura: model.json(),
    righe_totali: model.number(),
    stato: model.enum(["aperto", "concluso", "annullato"]).default("aperto"),
    creato_da: model.text().nullable(),
    concluso_il: model.dateTime().nullable(),
    annullato_il: model.dateTime().nullable(),
    annullato_da: model.text().nullable(),
  })
  .indexes([{ on: ["impronta"] }, { on: ["stato"] }])
