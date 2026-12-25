import { model } from "@medusajs/framework/utils"

/**
 * Importazione di un CSV dal pannello (IMP-02, IMP-10): impronta e origine del file, associazione delle colonne usata e
 * chi l'ha avviata. Resta «aperto» finché non si conclude: lo stesso file (stessa impronta) riprende lo stesso lotto senza
 * rifare le righe già registrate. Le righe stanno in `riga_csv`; l'annullamento le ripercorre al contrario.
 * Dal ticket 06 (CAT-05) anche una modifica in blocco del catalogo è un lotto, con `origine = "blocco"`: al posto del
 * file c'è l'id dell'operazione (`impronta`) e l'azione scelta (`mappatura.azione`); righe e annullamento sono gli stessi.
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
    /** «csv» per un file importato, «blocco» per una modifica in blocco del catalogo (ticket 06). */
    origine: model.enum(["csv", "blocco"]).default("csv"),
    stato: model.enum(["aperto", "concluso", "annullato"]).default("aperto"),
    creato_da: model.text().nullable(),
    concluso_il: model.dateTime().nullable(),
    annullato_il: model.dateTime().nullable(),
    annullato_da: model.text().nullable(),
  })
  .indexes([{ on: ["impronta"] }, { on: ["stato"] }, { on: ["origine"] }])
