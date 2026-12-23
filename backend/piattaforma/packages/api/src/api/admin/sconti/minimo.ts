/**
 * Minimo d'ordine di un codice sconto. È una regola della promozione di Medusa, non un controllo della sola cassa: un
 * codice che non raggiunge il minimo non si applica da nessuna parte.
 *
 * I totali già pronti di Medusa non vanno bene: quelli dopo lo sconto farebbero cadere il codice da solo al ricalcolo, e
 * carrello, bozza e ordine non hanno gli stessi campi. La regola guarda quindi un valore calcolato qui, uguale ovunque:
 * prezzo × quantità delle righe, prima di sconti e spedizione. Lo passano i ganci in `workflows/hooks/minimo-sconto.ts`
 * e la cassa.
 */
export const VALORE_ARTICOLI = "valore_articoli"

type RigaConPrezzo = { unit_price?: unknown; quantity?: unknown; detail?: { quantity?: unknown } | null } | null

const arrotonda = (valore: number) => Math.round(valore * 100) / 100

export const valoreArticoli = (righe: readonly RigaConPrezzo[] | null | undefined) =>
  arrotonda((righe ?? []).reduce((totale, r) => totale + (Number(r?.unit_price) || 0) * (Number(r?.quantity ?? r?.detail?.quantity) || 0), 0))

export type Regola = { id: string; attribute: string; operator: string; values: { value?: string }[] }

const regolaMinimo = (regole: readonly Regola[] | null | undefined) => regole?.find((r) => r.attribute === VALORE_ARTICOLI && r.operator === "gte")

/** Minimo in euro scritto nelle regole di una promozione; null se il codice vale su qualunque importo. */
export function minimoDi(regole: readonly Regola[] | null | undefined): number | null {
  const valore = Number(regolaMinimo(regole)?.values?.[0]?.value)
  return Number.isFinite(valore) && valore > 0 ? valore : null
}

export const nuovaRegola = (minimo: number) => ({ attribute: VALORE_ARTICOLI, operator: "gte" as const, values: [String(minimo)] })

/**
 * Cosa cambiare nelle regole per arrivare a `minimo`: null lo toglie, undefined lascia tutto com'è. Le altre regole della
 * promozione non si toccano mai.
 */
export function cambiaMinimo(regole: readonly Regola[] | null | undefined, minimo: number | null | undefined) {
  if (minimo === undefined || minimo === minimoDi(regole)) return null
  const attuali = (regole ?? []).filter((r) => r.attribute === VALORE_ARTICOLI).map((r) => r.id)
  return { create: minimo === null ? [] : [nuovaRegola(minimo)], delete: attuali }
}
