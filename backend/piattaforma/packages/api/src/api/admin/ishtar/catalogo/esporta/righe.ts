/**
 * Righe dell'esportazione del catalogo (piani, ticket 05: IMP-09), senza rete né database. Ogni prodotto è la scheda
 * della vista (vista.ts), cioè gli stessi valori con cui l'importazione confronta il file: esportato e reimportato senza
 * modifiche, non cambia nulla. Una riga per variante: la prima è la scheda (lo SKU della vista), le altre varianti con
 * uno SKU portano il proprio e in `variante_di` quello della scheda; reimportate, il server le rifiuta perché lo SKU è
 * già usato (controllaCodici), invece di creare un prodotto. Verificato in __tests__/righe.unit.spec.ts.
 */
type Variante = { sku?: string | null; title?: string | null; variant_rank?: number | null }
type Grezzo = { id: string; variants?: Variante[] | null }
type Scheda = { id: string; sku?: string | null } & Record<string, unknown>

export function righeEsportazione<T extends Scheda>(grezzi: Grezzo[], schede: T[]) {
  const varianti = new Map(grezzi.map((p) => [p.id, p.variants ?? []]))
  return schede.flatMap((p) => {
    const altre = (varianti.get(p.id) ?? [])
      .filter((v) => v.sku && v.sku !== p.sku)
      .sort((a, b) => (a.variant_rank ?? 0) - (b.variant_rank ?? 0) || String(a.sku).localeCompare(String(b.sku)))
    return [
      { ...p, variante_di: null as string | null, variante: null as string | null },
      ...altre.map((v) => ({ ...p, sku: v.sku as string, variante_di: p.sku ?? null, variante: v.title ?? null })),
    ]
  })
}
