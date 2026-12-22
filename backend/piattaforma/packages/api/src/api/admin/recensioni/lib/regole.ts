import { z } from "@medusajs/framework/zod"

/**
 * Recensioni dei clienti: regole senza database (test in __tests__/regole.unit.spec.ts).
 * Una recensione entra «in attesa»; lo staff la pubblica o la nasconde, e può tornare sui suoi passi tra queste due.
 * Il testo del cliente non si modifica mai; la risposta del negozio si scrive, si cambia o si toglie.
 */
export const STATI_RECENSIONE = ["in_attesa", "pubblicata", "nascosta"] as const
export type StatoRecensione = (typeof STATI_RECENSIONE)[number]
export const FONTI_RECENSIONE = ["sito", "email", "negozio", "social", "import", "altro"] as const
export const MASSIMO_TESTO = 4000
export const MASSIMO_RISPOSTA = 2000

const testoFacoltativo = (massimo: number, messaggio: string) => z.string().trim().max(massimo, messaggio).nullable().optional()

export const NuovaRecensione = z.object({
  prodotto_id: z.string({ error: "Choose the product" }).trim().min(1, "Choose the product"),
  cliente_id: z.string().trim().min(1).nullable().optional(),
  ordine_id: z.string().trim().min(1).nullable().optional(),
  nome: z.string().trim().max(80, "That name is too long").optional(),
  voto: z.number({ error: "Give a rating from 1 to 5" }).int("Give a rating from 1 to 5").min(1, "Give a rating from 1 to 5").max(5, "Give a rating from 1 to 5"),
  titolo: testoFacoltativo(120, "That title is too long"),
  testo: z.string({ error: "Write the review" }).trim().min(1, "Write the review").max(MASSIMO_TESTO, `Maximum ${MASSIMO_TESTO} characters`),
  fonte: z.enum(FONTI_RECENSIONE, { error: "Unknown source" }).default("altro"),
})
export type DatiNuovaRecensione = z.infer<typeof NuovaRecensione>

export const CambioStato = z.object({ stato: z.enum(["pubblicata", "nascosta"], { error: "A review can only be published or hidden" }) })
export const NuovaRisposta = z.object({ testo: z.string({ error: "Write the reply" }).trim().max(MASSIMO_RISPOSTA, `Maximum ${MASSIMO_RISPOSTA} characters`) })

export function passoAmmesso(da: StatoRecensione, verso: StatoRecensione): { ok: true; cambia: boolean } | { ok: false; motivo: string } {
  if (verso === "in_attesa") return { ok: false, motivo: "A review can't go back to waiting" }
  return { ok: true, cambia: da !== verso }
}

/** «Anna P.»: nome e iniziale del cognome. L'email non diventa mai il nome pubblico. */
export function nomeVisibile(nome?: string | null, cognome?: string | null): string {
  const n = (nome ?? "").trim()
  const iniziale = (cognome ?? "").trim().charAt(0).toUpperCase()
  const visibile = [n, iniziale ? `${iniziale}.` : ""].filter(Boolean).join(" ")
  return visibile || "Cliente"
}

type OrdinePerAcquisto = { status?: string | null; payment_status?: string | null; items?: { product_id?: string | null }[] | null }

/**
 * Stati del pagamento di Medusa (ricalcolati da Mercur in `leggiOrdini`) che contano come «pagato e non rimborsato per
 * intero» (Decisione 8 del 21/12/2026). Un rimborso parziale lascia l'acquisto verificato; un rimborso totale, un
 * pagamento solo autorizzato, parziale o mancante no.
 */
export const PAGATO_NON_RIMBORSATO: readonly string[] = ["captured", "partially_refunded"]

/** Acquisto verificato: almeno un ordine del cliente non annullato, pagato e non rimborsato per intero contiene il prodotto. */
export const acquistato = (ordini: OrdinePerAcquisto[], prodottoId: string) =>
  ordini.some(
    (o) =>
      o.status !== "canceled" &&
      PAGATO_NON_RIMBORSATO.includes(o.payment_status ?? "") &&
      (o.items ?? []).some((riga) => riga?.product_id === prodottoId)
  )

/**
 * Acquisto verificato calcolato adesso, recensione per recensione, sugli ordini dei loro clienti: un rimborso arrivato
 * dopo la recensione toglie la spunta. Le recensioni senza cliente (ospiti, import) restano non verificate.
 */
export function acquistiVerificati(
  recensioni: { id: string; cliente_id: string | null; prodotto_id: string }[],
  ordini: (OrdinePerAcquisto & { customer_id?: string | null })[]
): Map<string, boolean> {
  const perCliente = new Map<string, OrdinePerAcquisto[]>()
  for (const o of ordini) {
    if (!o.customer_id) continue
    perCliente.set(o.customer_id, [...(perCliente.get(o.customer_id) ?? []), o])
  }
  return new Map(recensioni.map((r) => [r.id, r.cliente_id ? acquistato(perCliente.get(r.cliente_id) ?? [], r.prodotto_id) : false]))
}

type PerRiepilogo = { voto: number; stato: string; risposta?: string | null }

/** Media e distribuzione contano solo le pubblicate: sono quelle che vede chi compra. */
export function riepilogo(recensioni: PerRiepilogo[]) {
  const per_stato = { in_attesa: 0, pubblicata: 0, nascosta: 0 }
  const distribuzione: Record<1 | 2 | 3 | 4 | 5, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  let somma = 0
  for (const r of recensioni) {
    if (r.stato in per_stato) per_stato[r.stato as StatoRecensione] += 1
    if (r.stato === "pubblicata" && r.voto >= 1 && r.voto <= 5) {
      distribuzione[r.voto as 1 | 2 | 3 | 4 | 5] += 1
      somma += r.voto
    }
  }
  const pubblicate = Object.values(distribuzione).reduce((a, b) => a + b, 0)
  return {
    totale: recensioni.length,
    per_stato,
    media: pubblicate ? Math.round((somma / pubblicate) * 10) / 10 : null,
    distribuzione,
    con_risposta: recensioni.filter((r) => Boolean(r.risposta)).length,
  }
}

export type RecensioneSalvata = {
  id: string
  prodotto_id: string
  cliente_id: string | null
  ordine_id: string | null
  nome: string
  voto: number
  titolo: string | null
  testo: string
  stato: string
  fonte: string
  acquisto_verificato: boolean
  risposta: string | null
  risposta_il: Date | string | null
  pubblicata_il: Date | string | null
  created_at: Date | string
}

const iso = (d: Date | string | null) => (d == null ? null : new Date(d).toISOString())

export const schedaRecensione = (r: RecensioneSalvata) => ({
  id: r.id,
  prodotto_id: r.prodotto_id,
  cliente_id: r.cliente_id,
  ordine_id: r.ordine_id,
  nome: r.nome,
  voto: r.voto,
  titolo: r.titolo,
  testo: r.testo,
  stato: r.stato,
  fonte: r.fonte,
  acquisto_verificato: r.acquisto_verificato,
  risposta: r.risposta,
  risposta_il: iso(r.risposta_il),
  pubblicata_il: iso(r.pubblicata_il),
  creata_il: iso(r.created_at),
})
