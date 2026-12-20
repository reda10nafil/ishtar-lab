// Il catalogo e i clienti veri passano da workflow Medusa: qui li sostituiscono funzioni che registrano le chiamate.
const creati: any[] = []
jest.mock("../../catalogo/comune/creazione", () => ({
  creaProdotto: jest.fn(async (_scope: unknown, nuovo: any) => {
    creati.push(nuovo)
    return `prod_n${creati.length}`
  }),
}))
const clientiCreati: any[] = []
jest.mock("@medusajs/medusa/core-flows", () => ({
  createCustomersWorkflow: () => ({
    run: async ({ input }: any) => {
      clientiCreati.push(input.customersData[0])
      return { result: [{ id: `cus_n${clientiCreati.length}` }] }
    },
  }),
}))
jest.mock("../../catalogo/comune/offerte", () => ({
  leggiOfferte: async () => [
    { prodotto_id: "prod_1", prezzo: 45, scorte: 2, livelli: [] },
    ...creati.map((c, i) => ({ prodotto_id: `prod_n${i + 1}`, prezzo: c.prezzoVendita, scorte: c.varianti[0].quantita, livelli: [] })),
  ],
}))

// La rotta del catalogo porta con sé i workflow di salvataggio: al test serve solo l'elenco dei campi letti.
jest.mock("../../ishtar/catalogo/aggiornamento", () => ({ CAMPI_PRODOTTO: ["id"] }))

import { anteprima, applica } from "../lib/importa"
import type { Sorgente } from "../../../../modules/importazioni/tipi"

/** Contenitore finto: query del catalogo e dei clienti, servizio importazioni in memoria. */
function contenitore() {
  const tabelle: Record<string, any[]> = { collegamenti: [], lotti: [], ordini: [] }
  let n = 0
  const filtra = (righe: any[], f: any = {}) =>
    righe.filter((r) =>
      Object.entries(f).every(([k, v]) => {
        if (Array.isArray(v)) return v.includes(r[k])
        if (v && typeof v === "object" && "$lt" in (v as any)) return new Date(r[k]) < (v as any).$lt
        return r[k] === v
      })
    )
  const crud = (nome: string, prefisso: string) => ({
    [`list${nome}`]: async (f: any) => filtra(tabelle[prefisso], f),
    [`create${nome}`]: async (d: any) => {
      const r = { id: `${prefisso}_${++n}`, ...d }
      tabelle[prefisso].push(r)
      return r
    },
    [`update${nome}`]: async (d: any) => Object.assign(tabelle[prefisso].find((r) => r.id === d.id), d),
  })
  const importazioni = { ...crud("Legames", "collegamenti"), ...crud("LottoImportaziones", "lotti"), ...crud("OrdineImports", "ordini") }
  const clienti = [{ id: "cus_1", email: "anna@example.com" }]
  const query = {
    graph: async ({ entity, filters }: any) => {
      if (entity === "store") return { data: [{ id: "store_1", metadata: { ishtar_catalog: { seller_id: "sel_1", categories: [{ id: "cat_1", name: "Camicie" }] } } }] }
      if (entity === "product") {
        const tutti = [
          { id: "prod_1", title: "Camicia lino · S", variants: [{ sku: "CAM-S" }], metadata: { ishtar_v1: { category: "Camicie" } } },
          ...creati.map((c, i) => ({ id: `prod_n${i + 1}`, title: c.scheda.titolo, variants: [{ sku: c.varianti[0].sku }], metadata: c.metadatiExtra })),
        ]
        return { data: filters?.id ? tutti.filter((p) => p.id === filters.id) : tutti }
      }
      if (entity === "customer") {
        const tutti = [...clienti, ...clientiCreati.map((c, i) => ({ id: `cus_n${i + 1}`, email: c.email }))]
        return { data: tutti.filter((c) => (!filters?.email || c.email === filters.email) && (!filters?.id || c.id === filters.id)) }
      }
      return { data: [] }
    },
  }
  const scope: any = { resolve: (chiave: string) => ({ query, importazioni, connectors: {} } as any)[chiave] }
  return { scope, tabelle }
}

const sorgente: Sorgente = {
  fonte: "shopify:ishtar.myshopify.com",
  prodotti: async () => ({
    elementi: [
      {
        id: "100",
        titolo: "Camicia lino",
        descrizione: "Lino",
        stato: "attivo",
        categoria: "Camicie",
        foto: ["https://cdn.shopify.com/a.jpg"],
        varianti: [
          { id: "1", sku: "CAM-S", opzioni: { Taglia: "S" }, prezzo: 49, scorte: 4 },
          { id: "2", sku: "CAM-M", opzioni: { Taglia: "M" }, prezzo: 49, scorte: 1 },
        ],
      },
      { id: "200", titolo: "Pochette", descrizione: "", stato: "attivo", categoria: "Accessori", foto: [], varianti: [{ id: "3", sku: "POC-1", opzioni: {}, prezzo: 30, scorte: 2 }] },
    ],
    troncato: false,
    avvisi: [],
  }),
  clienti: async () => ({
    elementi: [
      { id: "c1", email: "anna@example.com", nome: "Anna", cognome: "R", telefono: "+39 1", newsletter: true },
      { id: "c2", email: "bea@example.com", nome: "Bea", cognome: "N", telefono: null, newsletter: true },
    ],
    troncato: false,
    avvisi: [],
  }),
  ordini: async () => ({
    elementi: [{ id: "9", numero: "#1009", data: "2026-11-01T10:00:00Z", stato: "paid", valuta: "EUR", totale: 98, email: "bea@example.com", cliente_id: "c2", righe: [{ sku: "CAM-M", titolo: "Camicia", quantita: 2, prezzo: 49 }] }],
    troncato: false,
    avvisi: [],
  }),
}

async function applicaTutto(scope: any, lotto: string, categoria: string | null) {
  let esito: any
  for (let i = 0; i < 20; i++) {
    esito = await applica({ scope, autore: "user_1" }, "shopify", lotto, categoria)
    if (esito.restanti === 0) break
  }
  return esito
}

describe("import con anteprima", () => {
  beforeEach(() => {
    creati.length = 0
    clientiCreati.length = 0
  })

  it("l'anteprima non scrive nulla nel catalogo né nei clienti", async () => {
    const { scope, tabelle } = contenitore()
    const r = await anteprima(scope, "shopify", ["prodotti", "clienti", "ordini"], 250, sorgente)
    expect(r.riepilogo.tipi.prodotti).toMatchObject({ totale: 3, nuovo: 2, collega: 1 })
    expect(r.riepilogo.tipi.clienti).toMatchObject({ nuovo: 1, collega: 1 })
    expect(r.riepilogo.senza_categoria).toBe(1)
    expect((r.esempi.clienti as any[])[0]).not.toHaveProperty("telefono")
    expect(creati).toHaveLength(0)
    expect(clientiCreati).toHaveLength(0)
    expect(tabelle.collegamenti).toHaveLength(0)
    expect(tabelle.lotti[0].stato).toBe("anteprima")
  })

  it("applica senza sovrascrivere Ishtar e una seconda volta non crea nulla", async () => {
    const { scope, tabelle } = contenitore()
    const prima = await anteprima(scope, "shopify", ["prodotti", "clienti", "ordini"], 250, sorgente)
    const esito = await applicaTutto(scope, prima.lotto, "Camicie")
    expect(esito.riepilogo.esiti).toMatchObject({ creati: 4, collegati: 2, errori: [] })
    // Prodotti nuovi in bozza, con provenienza; quello già presente (CAM-S) solo collegato, senza nuovi prezzi o scorte.
    expect(creati.map((c) => c.varianti[0].sku)).toEqual(["CAM-M", "POC-1"])
    expect(creati[0]).toMatchObject({ stato: "draft", prezzoVendita: 49, aziendaId: "sel_1", metadatiExtra: { origine_esterna: { fonte: "shopify:ishtar.myshopify.com", id_variante: "2" } } })
    expect(creati[1].scheda.categoria_id).toBe("cat_1")
    // Clienti: newsletter spenta anche se il negozio dice iscritto, così niente email di benvenuto.
    expect(clientiCreati).toHaveLength(1)
    expect(clientiCreati[0]).toMatchObject({ email: "bea@example.com", metadata: { newsletter: false, origine_esterna: { newsletter_fonte: true } } })
    expect(tabelle.ordini).toHaveLength(1)
    expect(tabelle.ordini[0]).toMatchObject({ numero: "#1009", cliente_id: "cus_n1", totale: 98 })
    expect(tabelle.collegamenti.map((c) => `${c.tipo}:${c.id_esterno}`).sort()).toEqual(["cliente:c1", "cliente:c2", "ordine:9", "variante:1", "variante:2", "variante:3"])
    expect(tabelle.lotti[0]).toMatchObject({ stato: "completato", voci: { elenco: [] } })

    // Stesso lotto di nuovo: niente da fare.
    await applica({ scope, autore: "user_1" }, "shopify", prima.lotto, "Camicie")
    // Nuova anteprima: tutto risulta già collegato e nulla viene creato.
    const seconda = await anteprima(scope, "shopify", ["prodotti", "clienti", "ordini"], 250, sorgente)
    expect(seconda.riepilogo.tipi.prodotti).toMatchObject({ collegato: 3, nuovo: 0 })
    expect(seconda.riepilogo.tipi.clienti).toMatchObject({ collegato: 2, nuovo: 0 })
    await applicaTutto(scope, seconda.lotto, "Camicie")
    expect(creati).toHaveLength(2)
    expect(clientiCreati).toHaveLength(1)
    expect(tabelle.ordini).toHaveLength(1)
  })

  it("senza categoria predefinita i prodotti senza categoria restano fuori, con il motivo", async () => {
    const { scope } = contenitore()
    const r = await anteprima(scope, "shopify", ["prodotti"], 250, sorgente)
    const esito = await applicaTutto(scope, r.lotto, null)
    expect(creati.map((c) => c.varianti[0].sku)).toEqual(["CAM-M"])
    expect(esito.riepilogo.esiti.errori[0]).toMatch(/Pochette.*categoria/)
  })

  it("un'anteprima scaduta non si applica e una categoria inventata è rifiutata", async () => {
    const { scope, tabelle } = contenitore()
    const r = await anteprima(scope, "shopify", ["prodotti"], 250, sorgente)
    await expect(applica({ scope, autore: "u" }, "shopify", r.lotto, "Inventata")).rejects.toThrow(/Categoria/)
    tabelle.lotti[0].scade_il = new Date(Date.now() - 1000)
    await expect(applica({ scope, autore: "u" }, "shopify", r.lotto, null)).rejects.toThrow(/scaduta/)
    expect(tabelle.lotti[0]).toMatchObject({ stato: "scaduto", voci: { elenco: [] } })
    await expect(applica({ scope, autore: "u" }, "telegram", r.lotto, null)).rejects.toThrow(/non importa/)
  })
})
