/**
 * Riferimento di una voce del registro (piani, ticket 07, voce OPS-05): l'oggetto che la richiesta ha toccato, detto come
 * lo conosce chi usa il pannello (numero d'ordine, SKU, codice sconto, nome), mai con l'id del server. Il registro salva
 * solo il percorso: l'oggetto si ricava da lì e il testo si legge quando si apre il registro, anche per gli oggetti
 * eliminati. Il codice di una carta regalo si spende come denaro: se ne mostrano solo le ultime quattro cifre.
 */
export type TipoOggetto = "ordine" | "reso" | "prodotto" | "collezione" | "codice" | "cliente" | "carta"
export type Oggetto = { tipo: TipoOggetto; id: string }

const ID = "([^/]+)"
// Prima i percorsi più lunghi: /admin/ordini/resi/… non è l'ordine «resi».
const PERCORSI: [RegExp, TipoOggetto][] = [
  [new RegExp(`^/admin/ordini/resi/${ID}`), "reso"],
  [new RegExp(`^/admin/ordini/bozze/${ID}`), "ordine"],
  [new RegExp(`^/admin/ordini/(?!(?:resi|bozze)(?:/|$))${ID}`), "ordine"],
  [new RegExp(`^/admin/cassa/vendite/${ID}`), "ordine"],
  [new RegExp(`^/admin/evasioni/${ID}`), "ordine"],
  [new RegExp(`^/admin/(?:catalogo/prodotti|products)/${ID}`), "prodotto"],
  [new RegExp(`^/vendor/products/${ID}`), "prodotto"],
  [new RegExp(`^/admin/catalogo/collezioni/${ID}`), "collezione"],
  [new RegExp(`^/admin/sconti/codici/${ID}`), "codice"],
  [new RegExp(`^/admin/clienti/${ID}`), "cliente"],
  [new RegExp(`^/admin/carte-regalo/${ID}`), "carta"],
]

/** Oggetto toccato da una richiesta, dal suo percorso; null se il percorso non ne nomina uno (creazioni, impostazioni…). */
export function oggettoDi(percorso: string): Oggetto | null {
  for (const [regola, tipo] of PERCORSI) {
    const id = regola.exec(percorso)?.[1]
    if (id) return { tipo, id: decodeURIComponent(id) }
  }
  return null
}

type Riga = Record<string, any>
const testo = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : typeof v === "number" ? String(v) : null)
const numero = (r: Riga) => (r.display_id != null ? `#${r.display_id}` : null)

/** Come si legge ogni tipo: entità del server, campi, testo mostrato. */
export const LETTURE: Record<TipoOggetto, { entity: string; fields: string[]; testo: (r: Riga) => string | null }> = {
  ordine: { entity: "order", fields: ["id", "display_id"], testo: numero },
  reso: { entity: "return", fields: ["id", "display_id"], testo: numero },
  prodotto: {
    entity: "product",
    fields: ["id", "title", "metadata", "variants.sku"],
    testo: (p) => testo(p.metadata?.sku) ?? testo(p.variants?.find((v: Riga) => testo(v?.sku))?.sku) ?? testo(p.title),
  },
  collezione: { entity: "product_collection", fields: ["id", "title"], testo: (c) => testo(c.title) },
  codice: { entity: "promotion", fields: ["id", "code"], testo: (p) => testo(p.code) },
  cliente: {
    entity: "customer",
    fields: ["id", "first_name", "last_name", "email"],
    testo: (c) => testo([c.first_name, c.last_name].map(testo).filter(Boolean).join(" ")) ?? testo(c.email),
  },
  carta: { entity: "carta_regalo", fields: ["id", "codice"], testo: (c) => (testo(c.codice) ? `…${String(c.codice).trim().slice(-4)}` : null) },
}

type Interroga = (richiesta: { entity: string; fields: string[]; filters: { id: string[] }; withDeleted: boolean }) => Promise<{ data: Riga[] }>

/**
 * Testi dei riferimenti per un elenco di percorsi: Map percorso → testo. Un tipo che non si riesce a leggere resta senza
 * riferimento: il registro si apre lo stesso.
 */
export async function riferimentiDi(percorsi: string[], graph: Interroga): Promise<Map<string, string>> {
  const oggetti = new Map(percorsi.map((p) => [p, oggettoDi(p)] as const))
  const perTipo = new Map<TipoOggetto, Set<string>>()
  for (const o of oggetti.values()) if (o) perTipo.set(o.tipo, (perTipo.get(o.tipo) ?? new Set()).add(o.id))
  const letti = new Map<string, string>()
  await Promise.all(
    [...perTipo].map(async ([tipo, ids]) => {
      const l = LETTURE[tipo]
      try {
        const { data } = await graph({ entity: l.entity, fields: l.fields, filters: { id: [...ids] }, withDeleted: true })
        for (const r of data ?? []) {
          const t = l.testo(r)
          if (t && r?.id) letti.set(`${tipo}:${r.id}`, t)
        }
      } catch {
        // tipo non leggibile (modulo assente o cambiato): nessun riferimento per quel tipo
      }
    }),
  )
  const fuori = new Map<string, string>()
  for (const [p, o] of oggetti) {
    const t = o && letti.get(`${o.tipo}:${o.id}`)
    if (t) fuori.set(p, t)
  }
  return fuori
}
