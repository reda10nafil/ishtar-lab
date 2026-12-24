import { model } from "@medusajs/framework/utils"

/**
 * Foto caricata dal pannello attraverso il server (IMP-06): il file come è arrivato, con impronta, peso, tipo letto dai
 * primi byte e dimensioni in pixel. Solo i file di questo registro possono finire fra quelli «senza prodotto»; si tolgono
 * dall'archivio solo su richiesta, dopo un nuovo controllo.
 */
export const FotoCaricata = model
  .define("foto_caricata", {
    id: model.id({ prefix: "fcar" }).primaryKey(),
    file_id: model.text(),
    url: model.text(),
    impronta: model.text(),
    peso: model.number(),
    tipo: model.text(),
    larghezza: model.number(),
    altezza: model.number(),
    creato_da: model.text().nullable(),
    rimossa_il: model.dateTime().nullable(),
    rimossa_da: model.text().nullable(),
  })
  .indexes([{ on: ["impronta"] }, { on: ["url"] }])
