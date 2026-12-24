import { dimostrativo } from "../admin/catalogo/comune/conferme"

// Quali prodotti controllare in una richiesta di pubblicazione dalle rotte native (piani, ticket 04) e nelle righe di un
// import CSV della console (ticket 05). Regole pure, senza letture: le usano i middleware di dimostrativi.ts e le provano
// i test senza caricare Medusa.

type Corpo = Record<string, unknown>
const oggetto = (v: unknown): v is Corpo => Boolean(v) && typeof v === "object" && !Array.isArray(v)
const pubblicato = (v: unknown) => v === "published"

export type Richiesta = { tipo: "per-id" | "conferma" | "creazione" | "lotto"; corpo: unknown; id?: string }
export type DaControllare = {
  /** Prodotti esistenti che passerebbero a pubblicato. */
  ids: string[]
  /** Si crea già pubblicato un prodotto dimostrativo (non ha ancora un'offerta, quindi nemmeno un prezzo confermato). */
  nuovoDimostrativo: boolean
  /** Fra `ids`, quelli che la stessa richiesta segna come dimostrativi: dopo il salvataggio lo saranno. */
  diventaDemo: string[]
  /** Prodotti a cui la richiesta toglierebbe il segno «dati dimostrativi». */
  toglieDemo: string[]
}

/**
 * Che cosa fa la richiesta al segno «dati dimostrativi». Medusa unisce i metadati per chiave (`mergeMetadata`): una chiave
 * assente resta com'era, una chiave scritta sostituisce il valore intero, la stringa vuota la cancella. Quindi
 * `ishtar_v1` scritto senza `demo: true` (o cancellato) toglie il segno, scritto con `demo: true` lo mette.
 */
export function segnoNellaModifica(metadata: unknown): "toglie" | "mette" | null {
  if (!oggetto(metadata) || !Object.prototype.hasOwnProperty.call(metadata, "ishtar_v1")) return null
  return dimostrativo(metadata) ? "mette" : "toglie"
}

function modifica(id: string, u: Corpo, out: DaControllare) {
  const segno = segnoNellaModifica(u.metadata)
  if (segno === "toglie") out.toglieDemo.push(id)
  if (!pubblicato(u.status)) return
  out.ids.push(id)
  if (segno === "mette") out.diventaDemo.push(id)
}

/** Che cosa controllare in una richiesta delle rotte native o nelle righe in attesa di un import CSV (`tipo: "lotto"`). */
export function daControllare({ tipo, corpo, id }: Richiesta): DaControllare {
  const c = oggetto(corpo) ? corpo : {}
  const out: DaControllare = { ids: [], nuovoDimostrativo: false, diventaDemo: [], toglieDemo: [] }
  const creaDimostrativo = (p: unknown) => oggetto(p) && pubblicato(p.status) && dimostrativo(p.metadata as Corpo)
  if (tipo === "conferma") {
    if (id) out.ids.push(id)
    return out
  }
  if (tipo === "per-id") {
    if (id) modifica(id, c, out)
    return out
  }
  if (tipo === "creazione") {
    out.nuovoDimostrativo = creaDimostrativo(c)
    return out
  }
  for (const u of Array.isArray(c.update) ? c.update : []) if (oggetto(u) && typeof u.id === "string") modifica(u.id, u, out)
  out.nuovoDimostrativo = (Array.isArray(c.create) ? c.create : []).some(creaDimostrativo)
  return out
}

/*
 * Import CSV della console (ticket 05). Le righe lette dal file aspettano la conferma dentro il workflow di Medusa: quello
 * vecchio le tiene nell'uscita del passo di lettura, quello a pezzi scrive i pezzi nell'archivio e ne tiene gli id. Il
 * motore dei workflow salva il contesto dei passi nel database (`workflow_execution`), e da lì si leggono prima di
 * confermare: è esattamente ciò che verrebbe scritto.
 */
export type FlussoImport = "pezzi" | "vecchio"
export const PASSO_LETTURA: Record<FlussoImport, string> = { vecchio: "normalize-product-csv", pezzi: "normalize-product-csv-to-chunks" }
export type RigheInAttesa = { create: unknown[]; update: unknown[] }

/**
 * Uscita del passo di lettura nel contesto salvato di un'esecuzione: righe (flusso vecchio) o id dei pezzi (flusso a pezzi).
 * null se non c'è: esecuzione assente, già finita o di forma diversa. Chi chiama rifiuta, non indovina.
 */
export function letturaInAttesa(esecuzione: unknown, flusso: FlussoImport): { righe: RigheInAttesa } | { pezzi: string[] } | null {
  const contesto = oggetto(esecuzione) && oggetto(esecuzione.context) && oggetto(esecuzione.context.data) ? esecuzione.context.data : null
  const passo = oggetto(contesto?.invoke) ? contesto.invoke[PASSO_LETTURA[flusso]] : null
  const uscita = oggetto(passo) && oggetto(passo.output) ? passo.output.output : null
  if (!oggetto(uscita)) return null
  if (flusso === "vecchio") return Array.isArray(uscita.create) && Array.isArray(uscita.update) ? { righe: { create: uscita.create, update: uscita.update } } : null
  if (!Array.isArray(uscita.chunks)) return null
  const pezzi = uscita.chunks.map((p) => (oggetto(p) && typeof p.id === "string" ? p.id : null))
  return pezzi.every((p): p is string => p !== null) ? { pezzi } : null
}

/** Righe di un pezzo scritto da Medusa nell'archivio (JSON `{create, update}`); null se il contenuto non è quello. */
export function righeDelPezzo(testo: string): RigheInAttesa | null {
  try {
    const dati = JSON.parse(testo)
    return oggetto(dati) && Array.isArray(dati.create) && Array.isArray(dati.update) ? { create: dati.create, update: dati.update } : null
  } catch {
    return null
  }
}
