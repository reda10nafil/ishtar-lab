import { righeEsportazione } from "../righe"

describe("esportazione del catalogo: una riga per variante (IMP-09)", () => {
  const grezzi = [
    { id: "p1", variants: [{ sku: "AB-1", title: "Default", variant_rank: 0 }] },
    { id: "p2", variants: [{ sku: "CD-2-L", title: "L", variant_rank: 2 }, { sku: "CD-2", title: "M", variant_rank: 0 }, { sku: "CD-2-S", title: "S", variant_rank: 1 }, { sku: null, title: "Senza codice" }] },
    { id: "p3", variants: [] },
  ]
  const schede = [
    { id: "p1", sku: "AB-1", name: "Borsa", price: 89.9 },
    { id: "p2", sku: "CD-2", name: "Gonna", price: 45 },
  ]

  it("la scheda resta com'è, le altre varianti in ordine con il proprio SKU", () => {
    const righe = righeEsportazione(grezzi, schede)
    expect(righe.map((r) => [r.sku, r.variante_di, r.variante])).toEqual([
      ["AB-1", null, null],
      ["CD-2", null, null],
      ["CD-2-S", "CD-2", "S"],
      ["CD-2-L", "CD-2", "L"],
    ])
    expect(righe[0]).toEqual({ ...schede[0], variante_di: null, variante: null })
    expect(righe[2]).toMatchObject({ id: "p2", name: "Gonna", price: 45 })
  })

  it("solo i prodotti della vista: un prodotto senza scheda non esce", () => {
    expect(righeEsportazione(grezzi, []).length).toBe(0)
    expect(righeEsportazione([], schede).map((r) => r.sku)).toEqual(["AB-1", "CD-2"])
  })
})
