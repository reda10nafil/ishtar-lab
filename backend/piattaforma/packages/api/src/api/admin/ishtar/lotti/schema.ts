import { z } from "@medusajs/framework/zod"

/*
 * Corpi delle rotte dei lotti CSV del pannello (IMP-02, IMP-04, IMP-10). Il file non arriva al server: arrivano la sua
 * impronta SHA-256 calcolata nel browser, il nome (senza cartelle), il peso, la codifica, il separatore e l'associazione
 * delle colonne usata. Le righe scritte le registra il salvataggio del catalogo (`lotto` nel corpo di /admin/ishtar/catalogo).
 */

const NomeFile = z.string().trim().min(1).max(255).refine((s) => !/[\\/]/.test(s), "Nome del file non valido")

export const Mappatura = z.object({
  intestazioni: z.array(z.string().max(200)).min(1).max(500),
  destinazioni: z.array(z.string().max(90)).min(1).max(500),
  /** Colonna → campo personalizzato. */
  campi: z.record(z.string().max(5), z.string().max(80)).default({}),
  convenzioni: z.record(z.string().max(5), z.enum(["punto", "virgola"]).nullable()).default({}),
  aggiorna: z.boolean(),
  profilo: z.object({ id: z.string().max(100), versione: z.number().int().min(1) }).nullable().default(null),
})

export const ApriLotto = z.object({
  nome_file: NomeFile,
  peso: z.number().int().min(0).max(100_000_000),
  impronta: z.string().regex(/^[0-9a-f]{64}$/, "Impronta del file non valida"),
  codifica: z.enum(["UTF-8", "Windows-1252"]),
  separatore: z.enum([",", ";", "\t"]),
  righe_totali: z.number().int().min(1).max(10000),
  mappatura: Mappatura,
})
export type ApriLotto = z.infer<typeof ApriLotto>

/**
 * Modifica in blocco del catalogo (ticket 06, CAT-05): l'azione scelta nel pannello, conservata con il lotto per lo
 * storico. Ogni prodotto passa poi da /admin/ishtar/catalogo con `lotto`, con i suoi controlli (valore di partenza, campi,
 * dimostrativi): qui c'è solo la descrizione di ciò che si è chiesto.
 */
export const AzioneBlocco = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("stato"), valore: z.enum(["draft", "active", "archived"]) }),
  z.object({ tipo: z.literal("prezzo"), modo: z.enum(["imposta", "aumenta", "diminuisci"]), valore: z.number().finite().min(0).max(1_000_000) }),
  z.object({ tipo: z.literal("attributo"), campo: z.string().max(90), valore: z.union([z.string().max(20000), z.number().finite(), z.boolean()]) }),
  z.object({ tipo: z.literal("conferma") }),
])

/** Apertura del lotto di una modifica in blocco: l'id dell'operazione (scelto dal pannello) prende il posto dell'impronta. */
export const ApriBlocco = z.object({
  tipo: z.literal("blocco"),
  operazione: z.string().regex(/^[0-9a-f]{64}$/, "Operazione non valida"),
  righe_totali: z.number().int().min(1).max(1000),
  azione: AzioneBlocco,
})
export type ApriBlocco = z.infer<typeof ApriBlocco>

/** Righe che il pannello registra da sé: senza scrittura (invariate, saltate) o fallite prima di arrivare al server. */
export const RigaDalPannello = z.object({
  riga: z.number().int().min(2).max(10001),
  sku: z.string().trim().min(1).max(80),
  esito: z.enum(["invariato", "saltato", "errore"]),
  motivo: z.string().max(2000).optional(),
})

export const AzioneLotto = z.union([
  z.object({ righe: z.array(RigaDalPannello).min(1).max(500) }),
  z.object({ concludi: z.literal(true) }),
  z.object({ annulla: z.literal(true) }),
])

/** Riferimento al lotto nel salvataggio di una riga: numero della riga nel file e note dell'anteprima. */
export const RifLotto = z.object({
  id: z.string().regex(/^lcsv_[A-Za-z0-9]{1,60}$/, "Importazione non valida"),
  riga: z.number().int().min(2).max(10001),
  nota: z.string().max(2000).optional(),
})
export type RifLotto = z.infer<typeof RifLotto>
