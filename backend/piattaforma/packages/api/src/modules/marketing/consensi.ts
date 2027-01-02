import crypto from "node:crypto"
import { MedusaError } from "@medusajs/framework/utils"

/**
 * Consenso alle email del negozio (piani, ticket 10a: CRM-02). Regole senza database: `api/admin/clienti/lib/consensi.ts` legge e scrive.
 *
 * - Lo stato sta nei metadati del cliente (`newsletter`, `newsletter_data` e, da questo ticket, fonte e finalità). La storia sta in
 *   `scelta_contatto`, che si allunga soltanto.
 * - Chi si toglie finisce in `esclusione_contatto`, legata all'indirizzo e non alla scheda: vale anche se il cliente viene eliminato e
 *   ricreato, o se qualcuno riscrive i metadati da un'altra strada. Dell'indirizzo si tiene solo l'impronta.
 * - Nel dubbio vince il no: un'esclusione conta più di qualsiasi consenso scritto altrove.
 */

/** Per che cosa si può scrivere: solo ciò che il sistema manda oggi. */
export const FINALITA = ["campagne", "automatici"] as const
export type Finalita = (typeof FINALITA)[number]

/**
 * Dove il cliente ha detto sì, come lo sceglie chi usa il pannello. Il server ne scrive altre tre: `pannello` (spenta a mano),
 * `link_email` (il cliente dal link in fondo alle email), `non_indicata` (una richiesta che non dice da dove viene).
 */
export const FONTI = ["negozio", "modulo", "telefono", "messaggio", "sito", "altro"] as const

type Metadati = Record<string, unknown> | null | undefined
type Istante = Date | string

export type RigaEsclusione = { impronta: string; sale: string; fonte: string; quando: Istante }

export type Consenso = {
  /** `mai`: non risulta nessuna scelta. `tolto`: ha detto basta, e per riaccendere serve una conferma in più. */
  stato: "attivo" | "tolto" | "mai"
  /** Data dell'ultimo sì. Senza storia (clienti di prima di questo ticket) può mancare. */
  dal: string | null
  /** Da dove viene l'ultima scelta; `null` = non registrata. */
  fonte: string | null
  finalita: Finalita[]
  revocato_il: string | null
  /** La revoca che chi ha riacceso il consenso ha visto e superato. */
  dopo_revoca: string | null
}

export type Passo = { azione: "dato" | "modificato" | "tolto"; fonte: string; finalita: Finalita[]; dopo_revoca: string | null }

export type Richiesta = { newsletter?: boolean; consenso?: { fonte?: string; finalita?: Finalita[]; riattiva_dopo?: string | null } }

const iso = (v: Istante) => new Date(v).toISOString()
const testo = (v: unknown) => (typeof v === "string" && v ? v : null)
const data = (v: unknown) => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? iso(v) : null)

const normalizzata = (email: string) => email.trim().toLowerCase()

/**
 * Il sale sta nella riga, non nella configurazione: se un segreto dell'ambiente cambiasse, la lista smetterebbe di valere senza che
 * nessuno se ne accorga. Chi ha il database può provare un indirizzo che già conosce, non leggere la lista.
 */
export const improntaDi = (email: string, sale: string) => crypto.createHmac("sha256", sale).update(normalizzata(email)).digest("hex")

export const nuovoSale = () => crypto.randomBytes(24).toString("hex")

/** Cerca un indirizzo fra le esclusioni. Di solito il sale è uno solo; due righe nate insieme possono averne due. */
export function cercaEsclusione<R extends RigaEsclusione>(righe: R[]) {
  const sali = [...new Set(righe.map((r) => r.sale))]
  const perImpronta = new Map(righe.map((r) => [r.impronta, r]))
  return (email: string | null | undefined): R | null => {
    if (!email) return null
    for (const sale of sali) {
      const riga = perImpronta.get(improntaDi(email, sale))
      if (riga) return riga
    }
    return null
  }
}

/** Chi era iscritto prima delle finalità ha detto sì a tutto quello che si mandava: tutte. */
function finalitaDi(m: Record<string, unknown>): Finalita[] {
  const scritte = Array.isArray(m.newsletter_finalita) ? FINALITA.filter((f) => (m.newsletter_finalita as unknown[]).includes(f)) : []
  return scritte.length ? scritte : [...FINALITA]
}

export function leggiConsenso(metadata: Metadati, esclusione: RigaEsclusione | null): Consenso {
  const m = metadata ?? {}
  const scelta = data(m.newsletter_data)
  if (m.newsletter === true && !esclusione) {
    return { stato: "attivo", dal: scelta, fonte: testo(m.newsletter_fonte), finalita: finalitaDi(m), revocato_il: null, dopo_revoca: data(m.newsletter_dopo_revoca) }
  }
  // Una data con la newsletter spenta è la data in cui è stata spenta: chi non l'ha mai avuta non ha date.
  const spenta = m.newsletter === true ? null : scelta
  const revocato_il = esclusione ? iso(esclusione.quando) : spenta
  return { stato: revocato_il ? "tolto" : "mai", dal: null, fonte: esclusione ? esclusione.fonte : revocato_il ? testo(m.newsletter_fonte) : null, finalita: [], revocato_il, dopo_revoca: null }
}

/** L'unica regola che ogni invio deve chiedere: c'è un indirizzo, il consenso vale oggi e copre questo tipo di messaggio. */
export const puoScrivere = (cliente: { email: string | null; consenso: Consenso }, finalita: Finalita) =>
  Boolean(cliente.email) && cliente.consenso.stato === "attivo" && cliente.consenso.finalita.includes(finalita)

/** Nella risposta distingue questo rifiuto dagli altri: il pannello sa che manca solo la conferma. */
export const CONSENSO_TOLTO = "consenso_tolto"

const stesse = (a: Finalita[], b: Finalita[]) => FINALITA.every((f) => a.includes(f) === b.includes(f))

/**
 * Che cosa cambia davvero con questa richiesta. `null` = niente da scrivere: la stessa richiesta arrivata due volte non allunga la storia.
 * Riaccendere dopo una revoca chiede `riattiva_dopo` con la data della revoca: chi non l'ha vista (un'altra scheda aperta da ieri, una
 * modifica rimasta in attesa) non la cancella senza saperlo.
 */
export function passoDi(adesso: Consenso, { newsletter, consenso }: Richiesta): Passo | null {
  if (newsletter === false) return adesso.stato === "attivo" ? { azione: "tolto", fonte: "pannello", finalita: adesso.finalita, dopo_revoca: null } : null
  if (newsletter === undefined && !consenso) return null
  if (adesso.stato === "attivo") {
    const fonte = consenso?.fonte ?? adesso.fonte
    const finalita = consenso?.finalita ?? adesso.finalita
    if (fonte === adesso.fonte && stesse(finalita, adesso.finalita)) return null
    return { azione: "modificato", fonte: fonte ?? "non_indicata", finalita, dopo_revoca: adesso.dopo_revoca }
  }
  if (newsletter === undefined) throw new MedusaError(MedusaError.Types.INVALID_DATA, "This customer doesn't get marketing emails: turn the newsletter on first")
  if (adesso.stato === "tolto" && data(consenso?.riattiva_dopo) !== adesso.revocato_il) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "This address asked to stop marketing emails: turn them on again from the customer's page, only if they asked for it", CONSENSO_TOLTO)
  }
  return { azione: "dato", fonte: consenso?.fonte ?? "non_indicata", finalita: consenso?.finalita ?? [...FINALITA], dopo_revoca: adesso.revocato_il }
}

/** Come resta scritto nel cliente. Con la revoca le finalità se ne vanno: un sì nuovo le sceglie da capo. */
export function metadatiDi(passo: Passo, quando: Date) {
  if (passo.azione === "tolto") {
    return { newsletter: false, newsletter_data: quando.toISOString(), newsletter_fonte: passo.fonte, newsletter_finalita: null, newsletter_dopo_revoca: null }
  }
  const scelta = { newsletter_fonte: passo.fonte, newsletter_finalita: passo.finalita }
  return passo.azione === "modificato" ? scelta : { newsletter: true, newsletter_data: quando.toISOString(), ...scelta, newsletter_dopo_revoca: passo.dopo_revoca }
}
