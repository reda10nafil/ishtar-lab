import { z } from "@medusajs/framework/zod"

/*
 * Profili di associazione dei CSV dei fornitori (piani, ticket 05: IMP-03). Un profilo dice, per ogni intestazione del
 * file, dove va la colonna, in quale campo personalizzato e con quale convenzione dei numeri, più il separatore. Ogni
 * salvataggio è una versione nuova dello stesso fornitore: le precedenti restano come erano.
 */

export const DESTINAZIONI = ["skip", "sku", "name", "description", "category", "gender", "size", "color", "material", "price", "cost", "stock", "photos", "demo", "status", "custom"] as const

export const Colonna = z.object({
  intestazione: z.string().trim().min(1).max(200),
  destinazione: z.enum(DESTINAZIONI),
  campo: z.string().max(80).nullable().default(null),
  convenzione: z.enum(["punto", "virgola"]).nullable().default(null),
})

export const SalvaProfilo = z.object({
  fornitore: z.string().trim().min(1, "Manca il nome del fornitore").max(80),
  colonne: z.array(Colonna).min(1).max(200)
    .refine((c) => new Set(c.map((x) => chiave(x.intestazione))).size === c.length, "Intestazioni ripetute nel profilo"),
  separatore: z.enum([",", ";", "\t"]).nullable(),
  aggiorna: z.boolean(),
})
export type SalvaProfilo = z.infer<typeof SalvaProfilo>

/** Chiave del fornitore (e delle intestazioni): minuscole, senza accenti, solo lettere e cifre separate da trattini. */
export function chiave(testo: string) {
  return testo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}
