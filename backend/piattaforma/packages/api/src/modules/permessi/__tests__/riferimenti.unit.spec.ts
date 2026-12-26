import { oggettoDi, riferimentiDi } from "../riferimenti"

// Piani, ticket 07 (OPS-05): ogni voce del registro dice quale oggetto ha toccato, come lo conosce chi usa il pannello.
describe("registro: riferimento dell'oggetto toccato", () => {
  it("ricava tipo e id dal percorso, senza scambiare le creazioni per oggetti", () => {
    expect(oggettoDi("/admin/ordini/order_01ABC/avanza")).toEqual({ tipo: "ordine", id: "order_01ABC" })
    expect(oggettoDi("/admin/ordini/resi/return_01/approva")).toEqual({ tipo: "reso", id: "return_01" })
    expect(oggettoDi("/admin/ordini/bozze/order_02/conferma")).toEqual({ tipo: "ordine", id: "order_02" })
    expect(oggettoDi("/admin/ordini/resi")).toBeNull()
    expect(oggettoDi("/admin/ordini/bozze")).toBeNull()
    expect(oggettoDi("/admin/cassa/vendite/order_03/annulla")).toEqual({ tipo: "ordine", id: "order_03" })
    expect(oggettoDi("/admin/catalogo/prodotti/prod_01")).toEqual({ tipo: "prodotto", id: "prod_01" })
    expect(oggettoDi("/admin/products/prod_02/confirm")).toEqual({ tipo: "prodotto", id: "prod_02" })
    expect(oggettoDi("/admin/catalogo/collezioni/pcol_01")).toEqual({ tipo: "collezione", id: "pcol_01" })
    expect(oggettoDi("/admin/sconti/codici/promo_01/stato")).toEqual({ tipo: "codice", id: "promo_01" })
    expect(oggettoDi("/admin/clienti/cus_01")).toEqual({ tipo: "cliente", id: "cus_01" })
    expect(oggettoDi("/admin/carte-regalo/creg_01/movimenti")).toEqual({ tipo: "carta", id: "creg_01" })
    expect(oggettoDi("/admin/ishtar/catalogo")).toBeNull()
    expect(oggettoDi("/admin/impostazioni/negozio")).toBeNull()
    expect(oggettoDi("/admin/sconti/codici")).toBeNull()
  })

  it("legge numero, SKU, codice e nome, anche degli oggetti eliminati; della carta regalo solo le ultime cifre", async () => {
    const chiamate: any[] = []
    const dati: Record<string, any[]> = {
      order: [{ id: "order_1", display_id: 1001 }],
      return: [{ id: "return_1", display_id: 7 }],
      product: [
        { id: "prod_1", title: "Candela", metadata: { sku: "CAND-01" }, variants: [{ sku: "ALTRO" }] },
        { id: "prod_2", title: "Senza SKU nei dati", metadata: {}, variants: [{ sku: null }, { sku: "VAR-2" }] },
        { id: "prod_3", title: "Solo il nome", metadata: null, variants: [] },
      ],
      product_collection: [{ id: "pcol_1", title: "Estate" }],
      promotion: [{ id: "promo_1", code: "ESTATE10" }],
      customer: [
        { id: "cus_1", first_name: "Anna", last_name: "Rossi", email: "anna@example.com" },
        { id: "cus_2", first_name: null, last_name: " ", email: "b@example.com" },
      ],
      carta_regalo: [{ id: "creg_1", codice: "GIFT-ABCD-1234" }],
    }
    const graph = async (r: any) => {
      chiamate.push(r)
      return { data: dati[r.entity] ?? [] }
    }
    const percorsi = [
      "/admin/ordini/order_1/avanza", "/admin/ordini/resi/return_1/approva", "/admin/catalogo/prodotti/prod_1",
      "/admin/catalogo/prodotti/prod_2", "/admin/catalogo/prodotti/prod_3", "/admin/catalogo/collezioni/pcol_1",
      "/admin/sconti/codici/promo_1", "/admin/clienti/cus_1", "/admin/clienti/cus_2", "/admin/carte-regalo/creg_1",
      "/admin/ordini/order_inesistente/avanza", "/admin/ishtar/catalogo",
    ]
    const r = await riferimentiDi(percorsi, graph)
    expect(Object.fromEntries(r)).toEqual({
      "/admin/ordini/order_1/avanza": "#1001",
      "/admin/ordini/resi/return_1/approva": "#7",
      "/admin/catalogo/prodotti/prod_1": "CAND-01",
      "/admin/catalogo/prodotti/prod_2": "VAR-2",
      "/admin/catalogo/prodotti/prod_3": "Solo il nome",
      "/admin/catalogo/collezioni/pcol_1": "Estate",
      "/admin/sconti/codici/promo_1": "ESTATE10",
      "/admin/clienti/cus_1": "Anna Rossi",
      "/admin/clienti/cus_2": "b@example.com",
      "/admin/carte-regalo/creg_1": "…1234",
    })
    expect(chiamate.every((c) => c.withDeleted === true)).toBe(true)
    // una sola lettura per tipo, con tutti i suoi id (anche quello che non esiste più)
    expect(chiamate.filter((c) => c.entity === "order")).toHaveLength(1)
    expect([...chiamate.find((c) => c.entity === "order").filters.id].sort()).toEqual(["order_1", "order_inesistente"])
    for (const t of r.values()) expect(t).not.toMatch(/(order|return|prod|pcol|promo|cus|creg)_/)
    expect([...r.values()].join(" ")).not.toContain("GIFT-ABCD")
  })

  it("un tipo che non si riesce a leggere non ferma gli altri", async () => {
    const graph = async (r: any) => {
      if (r.entity === "order") throw new Error("modulo assente")
      return { data: r.entity === "promotion" ? [{ id: "promo_1", code: "X1" }] : [] }
    }
    const r = await riferimentiDi(["/admin/ordini/order_1", "/admin/sconti/codici/promo_1", "/admin/clienti/cus_9"], graph)
    expect(Object.fromEntries(r)).toEqual({ "/admin/sconti/codici/promo_1": "X1" })
  })
})
