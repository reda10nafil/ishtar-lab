import { z } from "@medusajs/framework/zod"

/**
 * Fatture ai rivenditori dell'ingrosso: regole senza database (test in __tests__/regole.unit.spec.ts).
 * È un registro dei crediti, come nel riferimento: righe con descrizione, quantità e prezzo, un totale da incassare,
 * termini di pagamento in giorni. Non è un documento fiscale: niente ripartizione IVA, niente invio allo SdI, niente
 * note di credito. Il numero (anno/progressivo) si assegna quando la bozza diventa «inviata» e non si riusa mai:
 * una fattura inviata non si cancella, si annulla tenendo il suo numero. «Scaduta» non si salva: la calcola il pannello
 * dalla scadenza. Le date sono giorni del calendario del negozio (AAAA-MM-GG); gli importi si salvano in centesimi.
 */
export const STATI_FATTURA = ["bozza", "inviata", "pagata", "annullata"] as const
export type StatoFattura = (typeof STATI_FATTURA)[number]

export const MASSIMO_RIGHE = 50
export const MASSIMO_PREZZO = 1_000_000
export const MASSIMA_QUANTITA = 100_000
export const MASSIMA_NOTA = 500

export const centesimi = (valore: number) => Math.round(valore * 100)
export const euro = (valore: number) => valore / 100

const DUE_DECIMALI = (v: number) => Math.abs(Math.round(v * 100) - v * 100) < 1e-6

const giornoVero = (testo: string) => {
  const [a, m, g] = testo.split("-").map(Number)
  const data = new Date(Date.UTC(a, m - 1, g))
  return data.getUTCFullYear() === a && data.getUTCMonth() === m - 1 && data.getUTCDate() === g
}

export const Giorno = z
  .string({ error: "Choose the date" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Write the date as YYYY-MM-DD")
  .refine(giornoVero, "That day does not exist")

const Riga = z.object({
  descrizione: z.string({ error: "Describe each line" }).trim().min(1, "Describe each line").max(200, "A line description is too long"),
  quantita: z
    .number({ error: "Write the quantity" })
    .int("The quantity must be a whole number")
    .min(1, "The quantity must be at least 1")
    .max(MASSIMA_QUANTITA, "That quantity is too large"),
  prezzo: z
    .number({ error: "Write the unit price" })
    .min(0, "A price can't be negative")
    .max(MASSIMO_PREZZO, "That price is too large")
    .refine(DUE_DECIMALI, "Use at most two decimals"),
})
export type RigaIngresso = z.infer<typeof Riga>

const Righe = z
  .array(Riga, { error: "Add at least one line" })
  .min(1, "Add at least one line")
  .max(MASSIMO_RIGHE, `An invoice can have at most ${MASSIMO_RIGHE} lines`)
  .refine((righe) => righe.reduce((s, r) => s + r.quantita * centesimi(r.prezzo), 0) > 0, "The invoice total must be more than zero")

const GiorniPagamento = z
  .number({ error: "Write the payment terms in days" })
  .int("Payment terms must be a whole number of days")
  .min(0, "Payment terms can't be negative")
  .max(365, "Payment terms can be at most 365 days")

const Nota = z.string().trim().max(MASSIMA_NOTA, `Maximum ${MASSIMA_NOTA} characters`).nullable().optional()

const Rivenditore = z.string({ error: "Choose the stockist" }).trim().min(1, "Choose the stockist")

export const NuovaFattura = z.object({
  rivenditore_id: Rivenditore,
  giorni_pagamento: GiorniPagamento.default(14),
  righe: Righe,
  nota: Nota,
})
export type DatiNuovaFattura = z.infer<typeof NuovaFattura>

export const ModificaFattura = z
  .object({ rivenditore_id: Rivenditore.optional(), giorni_pagamento: GiorniPagamento.optional(), righe: Righe.optional(), nota: Nota })
  .refine((d) => Object.keys(d).length > 0, "Nothing to change")
export type DatiModificaFattura = z.infer<typeof ModificaFattura>

/** «scaduta» non è uno stato: chi lo chiede riceve «Unknown status». */
export const CambioStato = z.object({
  stato: z.enum(["inviata", "pagata", "annullata"], { error: "Unknown status" }),
  data: Giorno.optional(),
})

/** Passaggi ammessi: bozza → inviata → pagata; pagata → inviata (correzione); inviata → annullata. Null = ammesso. */
export function transizione(da: StatoFattura, a: StatoFattura): string | null {
  if (da === a) return `The invoice is already ${a === "inviata" ? "sent" : a === "pagata" ? "paid" : a === "annullata" ? "cancelled" : "a draft"}`
  if (da === "annullata") return "A cancelled invoice can't change"
  if (a === "bozza") return "A sent invoice can't go back to draft"
  if (da === "bozza") return a === "inviata" ? null : "Mark the invoice as sent first"
  if (da === "inviata") return null
  // da pagata
  return a === "inviata" ? null : "Mark the invoice as unpaid before cancelling it"
}

export type RigaSalvata = { descrizione: string; quantita: number; prezzo_centesimi: number }

export const righeDatabase = (righe: RigaIngresso[]): RigaSalvata[] =>
  righe.map((r) => ({ descrizione: r.descrizione, quantita: r.quantita, prezzo_centesimi: centesimi(r.prezzo) }))

/** Il campo JSON di Medusa è tipizzato come oggetto: un elenco di righe va dichiarato così. */
export const comeJson = (valore: unknown) => valore as Record<string, unknown>

export const totaleCentesimi = (righe: RigaSalvata[]) => righe.reduce((s, r) => s + r.quantita * r.prezzo_centesimi, 0)

export const prossimoNumero = (numeri: number[]) => (numeri.length ? Math.max(...numeri) : 0) + 1

export const numeroVisibile = (f: { anno: number | null; numero: number | null }) =>
  f.anno && f.numero ? `${f.anno}/${String(f.numero).padStart(4, "0")}` : null

/** Giorno + n giorni di calendario, in AAAA-MM-GG. */
export function scadenza(giorno: string, giorni: number): string {
  const [a, m, g] = giorno.split("-").map(Number)
  return new Date(Date.UTC(a, m - 1, g + giorni)).toISOString().slice(0, 10)
}

/** Il giorno di oggi nel fuso del negozio: alle 00:30 di Roma è già il giorno dopo rispetto a UTC. */
export function giornoNegozio(adesso: Date, fuso: string): string {
  const parti = new Intl.DateTimeFormat("en-CA", { timeZone: fuso, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(adesso)
  const v = (t: string) => parti.find((p) => p.type === t)?.value
  return `${v("year")}-${v("month")}-${v("day")}`
}

export type Destinatario = {
  nome: string
  referente: string | null
  email: string | null
  partita_iva: string | null
  indirizzo: string | null
  citta: string | null
  cap: string | null
  paese: string | null
}

const pieno = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null)

/** I dati del rivenditore si copiano sulla fattura: cambiarli dopo non cambia il documento. */
export const copiaRivenditore = (r: Record<string, unknown>): Destinatario => ({
  nome: String(r.nome ?? ""),
  referente: pieno(r.referente),
  email: pieno(r.email),
  partita_iva: pieno(r.partita_iva),
  indirizzo: pieno(r.indirizzo),
  citta: pieno(r.citta),
  cap: pieno(r.cap),
  paese: pieno(r.paese),
})

export type FatturaSalvata = {
  id: string
  anno: number | null
  numero: number | null
  stato: StatoFattura
  rivenditore_id: string
  destinatario: Destinatario
  giorni_pagamento: number
  data_emissione: string | null
  scadenza: string | null
  pagata_il: string | null
  annullata_il: string | null
  righe: RigaSalvata[]
  totale_centesimi: number
  nota: string | null
  autore: string | null
  created_at: Date | string
}

/** Come la vede il pannello: euro, numero leggibile, importo di ogni riga; l'autore resta nel database. */
export const schedaFattura = (f: FatturaSalvata) => ({
  id: f.id,
  numero: numeroVisibile(f),
  stato: f.stato,
  rivenditore_id: f.rivenditore_id,
  destinatario: f.destinatario,
  giorni_pagamento: f.giorni_pagamento,
  data_emissione: f.data_emissione,
  scadenza: f.scadenza,
  pagata_il: f.pagata_il,
  annullata_il: f.annullata_il,
  righe: f.righe.map((r) => ({ descrizione: r.descrizione, quantita: r.quantita, prezzo: euro(r.prezzo_centesimi), importo: euro(r.quantita * r.prezzo_centesimi) })),
  totale: euro(f.totale_centesimi),
  nota: f.nota,
  creata_il: new Date(f.created_at).toISOString(),
})
