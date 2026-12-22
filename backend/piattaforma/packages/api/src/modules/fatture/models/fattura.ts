import { model } from "@medusajs/framework/utils"

/**
 * Fattura a un rivenditore dell'ingrosso (registro dei crediti, non documento fiscale).
 * Stati salvati: bozza, inviata, pagata, annullata; «scaduta» si calcola dalla scadenza.
 * Anno e numero restano vuoti nelle bozze e si assegnano all'invio: l'indice unico impedisce due fatture con lo stesso
 * numero nello stesso anno, e una fattura numerata non si cancella (si annulla tenendo il numero).
 * `destinatario` è la copia dei dati del rivenditore; `righe` = [{descrizione, quantita, prezzo_centesimi}].
 */
export const Fattura = model
  .define("fattura", {
    id: model.id({ prefix: "fat" }).primaryKey(),
    anno: model.number().nullable(),
    numero: model.number().nullable(),
    stato: model.enum(["bozza", "inviata", "pagata", "annullata"]).default("bozza"),
    rivenditore_id: model.text(),
    destinatario: model.json(),
    giorni_pagamento: model.number().default(14),
    data_emissione: model.text().nullable(),
    scadenza: model.text().nullable(),
    pagata_il: model.text().nullable(),
    annullata_il: model.text().nullable(),
    righe: model.json(),
    totale_centesimi: model.number(),
    nota: model.text().nullable(),
    autore: model.text().nullable(),
  })
  .indexes([
    { on: ["stato"] },
    { on: ["rivenditore_id"] },
    { on: ["anno", "numero"], unique: true, where: { numero: { $ne: null } } },
  ])
