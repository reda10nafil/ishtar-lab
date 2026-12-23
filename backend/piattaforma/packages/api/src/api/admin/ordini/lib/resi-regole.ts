import { alCentesimo } from "../../../utili"
import type { Metadati, Riga } from "./lettura"

// Regole dei resi senza Medusa: fasi, destinazione dei pezzi, importo di un pezzo.

export type FaseReso = "richiesto" | "approvato" | "ricevuto" | "rimborsato" | "annullato"

/** Dove vanno i pezzi rientrati: di nuovo in vendita, o fuori dal magazzino perché non vendibili. */
export const DESTINAZIONI = ["rimetti", "scarta"] as const
export type Destinazione = (typeof DESTINAZIONI)[number]

type VoceGrezza = { id: string; item_id: string; quantity: number; note?: string | null; reason?: { id: string; label: string } | null }

export type ResoGrezzo = {
  id: string
  display_id: number
  status: string
  order_id: string
  location_id: string | null
  created_at: string
  requested_at: string | null
  received_at: string | null
  canceled_at: string | null
  metadata: Metadati
  items?: VoceGrezza[] | null
}

export type Rimborso = { importo: number; quando: string; chi: string; nota?: string | null }

export const rimborsoDi = (r: ResoGrezzo) => (r.metadata?.rimborso ?? null) as Rimborso | null

export function faseDi(r: ResoGrezzo): FaseReso {
  if (r.status === "canceled" || r.canceled_at) return "annullato"
  if (rimborsoDi(r)) return "rimborsato"
  if (r.status === "received" || r.status === "partially_received") return "ricevuto"
  return r.status === "requested" ? "approvato" : "richiesto"
}

/** Solo dopo l'arrivo. I resi ricevuti prima di questa scelta sono tornati tutti in vendita. */
export function destinazioneDi(r: ResoGrezzo): Destinazione | null {
  if (!["ricevuto", "rimborsato"].includes(faseDi(r))) return null
  return r.metadata?.destinazione === "scarta" ? "scarta" : "rimetti"
}

/** Quanto è stato pagato un pezzo. Il totale della riga perde i pezzi rientrati, la sua quantità no: si divide per i rimasti. */
export const unitario = (riga: Pick<Riga, "total" | "quantity" | "unit_price" | "detail">) => {
  const rimasti = Number(riga.quantity) - Number(riga.detail?.return_received_quantity ?? 0) - Number(riga.detail?.return_dismissed_quantity ?? 0)
  return rimasti > 0 ? Number(riga.total) / rimasti : Number(riga.unit_price)
}

/**
 * Quanto si può rimborsare di un reso ricevuto. Il dovuto di Medusa non è arrotondato e l'incasso sì: un centesimo di
 * differenza non è un rimborso più basso, e il cliente riceve l'importo del reso. Mai più di quanto resta incassato.
 */
export function rimborsabileDi(importo: number, dovuto: number, incassato: number) {
  if (!(dovuto > 0)) return 0
  const tondo = alCentesimo(dovuto)
  return Math.max(0, Math.min(alCentesimo(incassato), Math.abs(tondo - importo) < 0.015 ? importo : tondo))
}

/**
 * Importo da passare a Medusa. Un ordine nato da un carrello incassa il totale con tutti i decimali (24,3878): renderlo per
 * intero come 24,39 verrebbe rifiutato, quindi se il centesimo è lo stesso si rende ciò che resta.
 */
export const daRimborsare = (importo: number, resto: number) => (importo > resto && alCentesimo(resto) === importo ? resto : importo)
