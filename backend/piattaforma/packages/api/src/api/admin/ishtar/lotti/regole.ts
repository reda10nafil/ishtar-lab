import type { Conferme } from "../../catalogo/comune/conferme"
import type { Modifica } from "../catalogo/schema"

/*
 * Regole dei lotti CSV senza database (test in __tests__/regole.unit.spec.ts): valori da conservare per l'annullamento,
 * scheda di confronto di un prodotto creato, modifiche inverse campo per campo e resoconto senza costi per chi non vede
 * i margini.
 */

export type Esito = "creato" | "aggiornato" | "invariato" | "saltato" | "errore" | "conflitto"
/**
 * Righe già scritte: alla ripresa non si rifanno (niente duplicati). Le altre (invariate, saltate, errori, conflitti) si
 * rivalutano: non hanno scritto niente, e con «Aggiorna» spuntato alla ripresa una riga saltata si aggiorna.
 */
export const FATTE: Esito[] = ["creato", "aggiornato"]

export type ValoriAggiornamento = {
  campi: Record<string, { prima: unknown; dopo: unknown }>
  scorte?: { prima: number; dopo: number }
}
type Scheda = Record<string, any>

/** Valore di un campo nella scheda salvata: i campi personalizzati sono `custom.<id>`. */
function valoreScheda(scheda: Scheda | null, campo: string, inviato: unknown) {
  if (!scheda) return inviato
  if (campo.startsWith("custom.")) return scheda.custom?.[campo.slice(7)] ?? ""
  return campo in scheda ? scheda[campo] : inviato
}

/**
 * Cosa ha scritto una riga aggiornata: il valore da cui il pannello è partito e quello che il server ha salvato (letto
 * dalla scheda restituita, non dal file, così l'inversa confronta con il valore vero).
 */
export function valoriAggiornamento(m: Pick<Modifica, "campi" | "conteggio">, scheda: Scheda | null): ValoriAggiornamento {
  const campi = Object.fromEntries(Object.entries(m.campi ?? {}).map(([k, c]) => [k, { prima: c.prima[0] ?? null, dopo: valoreScheda(scheda, k, c.dopo) }]))
  const valori: ValoriAggiornamento = { campi }
  if (m.conteggio) valori.scorte = { prima: m.conteggio.prima[0], dopo: typeof scheda?.stock === "number" ? scheda.stock : m.conteggio.dopo }
  return valori
}

const CAMPI_SCHEDA = ["name", "sku", "description", "category", "gender", "size", "color", "material", "price", "cost", "stock", "incoming", "reorder", "status", "demo", "photos", "custom"]

/** Scheda di un prodotto creato da un lotto, ridotta ai valori che contano: senza chi ha confermato e quando. */
export function ridotta(scheda: Scheda) {
  const r: Scheda = Object.fromEntries(CAMPI_SCHEDA.map((k) => [k, scheda[k] ?? null]))
  r.conferme = { prezzo: scheda.verifica?.prezzo?.vero ?? null, costo: scheda.verifica?.costo?.vero ?? null }
  return r
}

/** JSON con le chiavi in ordine: due schede uguali danno lo stesso testo anche se le chiavi sono arrivate in ordine diverso. */
export function stabile(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stabile).join(",")}]`
  if (v && typeof v === "object") return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stabile((v as Record<string, unknown>)[k])}`).join(",")}}`
  return JSON.stringify(v ?? null)
}

/** Il prodotto creato è ancora come il lotto l'ha lasciato? Ogni differenza (anche le scorte, cioè una vendita) dice di no. */
export const intatto = (salvata: Scheda, attuale: Scheda) => stabile(salvata) === stabile(ridotta(attuale))

/**
 * Inversa di una riga aggiornata, campo per campo: una sola modifica con tutti i campi verrebbe rifiutata per intero al
 * primo valore cambiato dopo il lotto. Ogni passo riporta il campo al valore di prima solo se ha ancora quello scritto.
 */
export function inverse(valori: ValoriAggiornamento) {
  const passi: { campo: string; campi?: Modifica["campi"]; conteggio?: { prima: number; dopo: number } }[] = []
  const senza: string[] = []
  for (const [campo, { prima, dopo }] of Object.entries(valori.campi ?? {})) {
    const verso = prima ?? (campo.startsWith("custom.") ? "" : null)
    if (verso === null) senza.push(campo)
    else passi.push({ campo, campi: { [campo]: { prima: [dopo as never], dopo: verso } } })
  }
  if (valori.scorte) passi.push({ campo: "stock", conteggio: { prima: valori.scorte.dopo, dopo: valori.scorte.prima } })
  return { passi, senza }
}

/** Il costo d'acquisto non esce verso chi non vede i margini, nemmeno nel resoconto di un lotto o di una conferma in blocco. */
export function perVista<T extends { valori?: unknown }>(riga: T, conMargini: boolean): T {
  if (conMargini || !riga.valori || typeof riga.valori !== "object") return riga
  const v = structuredClone(riga.valori) as Scheda
  if (v.campi && typeof v.campi === "object") delete v.campi.cost
  if ("cost" in v) delete v.cost
  if (v.conferma && typeof v.conferma === "object") for (const k of ["prima", "dopo"]) if (v.conferma[k] && typeof v.conferma[k] === "object") delete v.conferma[k].costo
  return { ...riga, valori: v }
}

/**
 * Conferma degli importi di un dimostrativo registrata in un lotto (ticket 06): le conferme dell'offerta prima e dopo
 * (valore, chi, quando) e lo stato del prodotto in quel momento. Servono al ritiro dell'annullamento.
 */
export type ValoriConferma = { conferma: { prima: Conferme; dopo: Conferme; stato: string } }
export const diConferma = (valori: unknown): valori is ValoriConferma =>
  Boolean(valori) && typeof valori === "object" && typeof (valori as ValoriConferma).conferma?.stato === "string"

/**
 * Si può ritirare la conferma del lotto? Solo se le conferme dell'offerta sono ancora esattamente quelle scritte dal lotto
 * (stesso valore, chi e quando) e il prodotto non è stato pubblicato dopo: altrimenti il motivo per cui resta.
 */
export function motivoRitiro(attuali: Conferme, valori: ValoriConferma, statoOra: string): string | null {
  if (stabile(attuali) !== stabile(valori.conferma.dopo)) return "confermato"
  if (statoOra === "published" && valori.conferma.stato !== "published") return "pubblicato"
  return null
}

export type Annullamento = { esito: "ripristinata" | "in parte" | "lasciata" | "rimosso"; ripristinati?: string[]; lasciati?: { campo: string; motivo: string }[]; motivo?: string }

/** Riepilogo dell'annullamento di una riga aggiornata. */
export function esitoInverse(ripristinati: string[], lasciati: { campo: string; motivo: string }[]): Annullamento {
  return { esito: !lasciati.length ? "ripristinata" : ripristinati.length ? "in parte" : "lasciata", ripristinati, lasciati }
}
