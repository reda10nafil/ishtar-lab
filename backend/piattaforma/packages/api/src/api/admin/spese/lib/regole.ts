import { z } from "@medusajs/framework/zod"

/**
 * Registro delle spese del negozio: regole senza database (test in __tests__/regole.unit.spec.ts).
 * La data è un giorno del calendario del negozio (AAAA-MM-GG), non un istante: una mezzanotte salvata in UTC
 * cadrebbe nel giorno, e a volte nel mese, prima. Gli importi si salvano in centesimi interi; il pannello parla in euro.
 * `ricevuta` è il segno «c'è / non c'è»; il file si allega e si toglie con la sua rotta (ricevute.ts).
 */
export const CATEGORIE_SPESA = [
  "merce", // acquisto di capi e accessori da rivendere
  "affitto",
  "personale",
  "spedizioni",
  "imballaggi",
  "pubblicita",
  "software",
  "commissioni", // banca e pagamenti
  "utenze",
  "consulenze", // commercialista, legale
  "altro",
] as const
export type CategoriaSpesa = (typeof CATEGORIE_SPESA)[number]

export const MASSIMO_IMPORTO = 10_000_000
export const MASSIMO_NOTA = 500

/** Da euro a centesimi interi: 0.1 + 0.2 diventa 30, non 30.000000000000004. */
export const centesimi = (valore: number) => Math.round(valore * 100)
export const euro = (valore: number | null | undefined) => (valore === null || valore === undefined ? null : valore / 100)

const DUE_DECIMALI = (v: number) => Math.abs(Math.round(v * 100) - v * 100) < 1e-6

const giornoVero = (testo: string) => {
  const [a, m, g] = testo.split("-").map(Number)
  const data = new Date(Date.UTC(a, m - 1, g))
  return data.getUTCFullYear() === a && data.getUTCMonth() === m - 1 && data.getUTCDate() === g
}

const Data = z
  .string({ error: "Choose the date" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Write the date as YYYY-MM-DD")
  .refine(giornoVero, "That day does not exist")

const Importo = z
  .number({ error: "Write the amount" })
  .positive("The amount must be more than zero")
  .max(MASSIMO_IMPORTO, "That amount is too large")
  .refine(DUE_DECIMALI, "Use at most two decimals")

const Iva = z.number().min(0, "VAT can't be negative").refine(DUE_DECIMALI, "Use at most two decimals").nullable()

const campi = {
  data: Data,
  fornitore: z.string({ error: "Write the supplier" }).trim().min(1, "Write the supplier").max(120, "That name is too long"),
  categoria: z.enum(CATEGORIE_SPESA, { error: "Unknown category" }),
  importo: Importo,
  iva: Iva.optional(),
  ricevuta: z.boolean(),
  nota: z.string().trim().max(MASSIMO_NOTA, `Maximum ${MASSIMO_NOTA} characters`).nullable().optional(),
}

const ivaEntroImporto = (d: { importo?: number; iva?: number | null }) => d.iva == null || d.importo === undefined || d.iva <= d.importo

export const NuovaSpesa = z
  .object({ ...campi, ricevuta: campi.ricevuta.default(false) })
  .refine(ivaEntroImporto, { message: "VAT can't be more than the amount", path: ["iva"] })
export type DatiNuovaSpesa = z.infer<typeof NuovaSpesa>

export const ModificaSpesa = z
  .object({
    data: campi.data.optional(),
    fornitore: campi.fornitore.optional(),
    categoria: campi.categoria.optional(),
    importo: campi.importo.optional(),
    iva: campi.iva,
    ricevuta: campi.ricevuta.optional(),
    nota: campi.nota,
  })
  .refine((d) => Object.keys(d).length > 0, "Nothing to change")
  .refine(ivaEntroImporto, { message: "VAT can't be more than the amount", path: ["iva"] })
export type DatiModificaSpesa = z.infer<typeof ModificaSpesa>

export type SpesaSalvata = {
  id: string
  data: string
  fornitore: string
  categoria: string
  importo_centesimi: number
  iva_centesimi: number | null
  ricevuta: boolean
  ricevuta_chiave?: string | null
  ricevuta_nome?: string | null
  ricevuta_tipo?: string | null
  ricevuta_byte?: number | null
  nota: string | null
  autore: string | null
  created_at: Date | string
}

/** Scheda per il pannello: importi in euro, senza l'autore (resta nel registro attività) e senza la chiave del file. */
export const schedaSpesa = (s: SpesaSalvata) => ({
  id: s.id,
  data: s.data,
  fornitore: s.fornitore,
  categoria: s.categoria,
  importo: euro(s.importo_centesimi),
  iva: euro(s.iva_centesimi),
  ricevuta: Boolean(s.ricevuta),
  file: s.ricevuta_chiave ? { nome: s.ricevuta_nome ?? "", tipo: s.ricevuta_tipo ?? "", byte: Number(s.ricevuta_byte) || 0 } : null,
  nota: s.nota ?? null,
  creata_il: new Date(s.created_at).toISOString(),
})

/** Campi della modifica nella forma del database: solo quelli presenti, con gli importi in centesimi. */
export function campiDatabase(d: DatiModificaSpesa) {
  return {
    ...(d.data !== undefined ? { data: d.data } : {}),
    ...(d.fornitore !== undefined ? { fornitore: d.fornitore } : {}),
    ...(d.categoria !== undefined ? { categoria: d.categoria } : {}),
    ...(d.importo !== undefined ? { importo_centesimi: centesimi(d.importo) } : {}),
    ...(d.iva !== undefined ? { iva_centesimi: d.iva === null ? null : centesimi(d.iva) } : {}),
    ...(d.ricevuta !== undefined ? { ricevuta: d.ricevuta } : {}),
    ...(d.nota !== undefined ? { nota: d.nota || null } : {}),
  }
}
