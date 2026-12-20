import { z } from "@medusajs/framework/zod"
import { invalido } from "../../../../utili"

/**
 * Regole delle collezioni del primo pannello, senza database (test in __tests__/regole.unit.spec.ts).
 * Descrizione e visibilità non hanno un campo nella collezione di Medusa: stanno nei metadati, come le legge il GET.
 */

const titolo = z.string({ error: "Give the collection a name" }).trim().min(1, "Give the collection a name").max(120, "The name is too long")
const descrizione = z.string().trim().max(500, "The description is too long").nullable()
const prodotti = z.array(z.string().min(1).max(80), { error: "The product list is not valid" }).max(1000, "Too many products in one collection")

export const NuovaCollezione = z.object({
  titolo,
  descrizione: descrizione.optional(),
  visibile: z.boolean().optional(),
  prodotti: prodotti.optional(),
}).strict()

export const ModificaCollezione = z.object({
  titolo: titolo.optional(),
  descrizione: descrizione.optional(),
  visibile: z.boolean().optional(),
  prodotti: prodotti.optional(),
}).strict().refine((dati) => Object.keys(dati).length > 0, { message: "Nothing to change" })

const MASSIMO_INDIRIZZO = 60

/** Indirizzo (handle) per il negozio online, unico fra quelli già presi: «new-collection», «new-collection-2»… */
export function indirizzoUnico(nome: string, presi: Set<string>): string {
  const base =
    nome
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, MASSIMO_INDIRIZZO)
      .replace(/-+$/g, "") || "collezione"
  if (!presi.has(base)) return base
  for (let n = 2; ; n++) {
    const candidato = `${base}-${n}`
    if (!presi.has(candidato)) return candidato
  }
}

export type ProdottoNoto = { nome: string; collezione_id: string | null; collezione: string | null }

/**
 * Prodotti da aggiungere e da togliere. In Medusa un prodotto appartiene a una sola collezione: spuntarlo in un'altra
 * lo sposterebbe in silenzio, quindi si rifiuta e si dice dove si trova. Si controlla tutto prima di scrivere.
 */
export function pianoProdotti(collezioneId: string | null, attuali: string[], voluti: string[], noti: Map<string, ProdottoNoto>) {
  const unici = [...new Set(voluti)]
  const assente = unici.find((id) => !noti.has(id))
  if (assente) throw invalido("A product in this collection no longer exists: reload the page and try again")
  for (const id of unici) {
    const p = noti.get(id) as ProdottoNoto
    if (p.collezione_id && p.collezione_id !== collezioneId) {
      throw invalido(`«${p.nome}» is already in «${p.collezione ?? "another collection"}»: a product can be in one collection only. Untick it there first.`)
    }
  }
  return { aggiungi: unici.filter((id) => !attuali.includes(id)), togli: attuali.filter((id) => !unici.includes(id)) }
}

type Metadati = Record<string, unknown> | null | undefined

/** Metadati nuovi uniti ai presenti: le chiavi non inviate (e quelle di altri strumenti) restano. */
export function metadataUnito(attuali: Metadati, cambi: { descrizione?: string | null; visibile?: boolean; indirizzo_automatico?: boolean }) {
  const definiti = Object.fromEntries(Object.entries(cambi).filter(([, valore]) => valore !== undefined))
  return { ...(attuali ?? {}), ...definiti }
}
