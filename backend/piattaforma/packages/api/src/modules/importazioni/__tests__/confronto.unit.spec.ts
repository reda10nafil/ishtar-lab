import { categoriaSuggerita, chiaveCollegamento, preparaVoci, riepiloga, skuGenerato, type StatoIshtar, type VoceProdotto } from "../confronto"
import type { ProdottoEsterno } from "../tipi"

const FONTE = "shopify:ishtar.myshopify.com"

const stato = (parziale: Partial<StatoIshtar> = {}): StatoIshtar => ({
  collegamenti: new Map(),
  prodotti: [{ id: "prod_1", sku: "CAM-S", nome: "Camicia lino · S", prezzo: 45, scorte: 2 }],
  clienti: [{ id: "cus_1", email: "anna@example.com" }],
  categorie: ["Camicie", "Borse", "Maglieria"],
  ...parziale,
})

const camicia: ProdottoEsterno = {
  id: "100",
  titolo: "Camicia lino",
  descrizione: "",
  stato: "attivo",
  categoria: "camicie",
  foto: [],
  varianti: [
    { id: "1", sku: "CAM-S", opzioni: { Taglia: "S", Colore: "Bianco" }, prezzo: 49, scorte: 4 },
    { id: "2", sku: "CAM-M", opzioni: { Taglia: "M", Colore: "Bianco" }, prezzo: 49, scorte: 1 },
    { id: "3", sku: null, opzioni: { Taglia: "L", Colore: "Bianco" }, prezzo: 49, scorte: 0 },
  ],
}

describe("confronto con Ishtar Lab (Ishtar prevale)", () => {
  it("collega per SKU senza sovrascrivere e mostra le differenze", () => {
    const [s, m, l] = preparaVoci({ prodotti: [camicia] }, FONTE, stato()) as VoceProdotto[]
    expect(s).toMatchObject({ azione: "collega", id_ishtar: "prod_1", taglia: "S", colore: "Bianco" })
    expect(s.differenze).toEqual([
      { campo: "prezzo", ishtar: 45, negozio: 49 },
      { campo: "scorte", ishtar: 2, negozio: 4 },
      { campo: "nome", ishtar: "Camicia lino · S", negozio: "Camicia lino · S · Bianco" },
    ])
    expect(m).toMatchObject({ azione: "nuovo", nome: "Camicia lino · M · Bianco", categoria: "Camicie" })
    expect(l).toMatchObject({ azione: "nuovo", sku: "SHOPIFY-3", sku_generato: true })
  })

  it("un legame già salvato vale più dello SKU", () => {
    const collegamenti = new Map([[chiaveCollegamento("variante", "2"), "prod_1"]])
    const voci = preparaVoci({ prodotti: [camicia] }, FONTE, stato({ collegamenti })) as VoceProdotto[]
    expect(voci[1]).toMatchObject({ azione: "collegato", id_ishtar: "prod_1" })
  })

  it("SKU ripetuto nel negozio e prodotti archiviati restano fuori", () => {
    const doppio: ProdottoEsterno = { ...camicia, id: "200", varianti: [{ id: "9", sku: "cam-m", opzioni: {}, prezzo: 1, scorte: 1 }] }
    const archiviato: ProdottoEsterno = { ...camicia, id: "300", stato: "archiviato", varianti: [{ id: "8", sku: "VEC-1", opzioni: {}, prezzo: 1, scorte: 0 }] }
    const voci = preparaVoci({ prodotti: [camicia, doppio, archiviato] }, FONTE, stato()) as VoceProdotto[]
    expect(voci[3]).toMatchObject({ azione: "scarta", motivo: "SKU ripetuto nel negozio" })
    expect(voci[4]).toMatchObject({ azione: "scarta", motivo: "Archiviato nel negozio" })
  })

  it("prodotto con una sola variante: nome senza dettagli", () => {
    const unico: ProdottoEsterno = { ...camicia, id: "400", varianti: [{ id: "40", sku: "BOR-1", opzioni: { Colore: "Nero" }, prezzo: 80, scorte: 3 }] }
    expect(preparaVoci({ prodotti: [unico] }, FONTE, stato())[0]).toMatchObject({ nome: "Camicia lino", colore: "Nero" })
  })

  it("clienti: collega per email, scarta senza email o ripetuti", () => {
    const voci = preparaVoci(
      {
        clienti: [
          { id: "c1", email: "anna@example.com", nome: "Anna", cognome: "", telefono: null, newsletter: true },
          { id: "c2", email: null, nome: "Senza", cognome: "", telefono: null, newsletter: null },
          { id: "c3", email: "bea@example.com", nome: "Bea", cognome: "", telefono: null, newsletter: null },
          { id: "c4", email: "bea@example.com", nome: "Bea doppia", cognome: "", telefono: null, newsletter: null },
        ],
      },
      FONTE,
      stato()
    )
    expect(voci.map((v) => v.azione)).toEqual(["collega", "scarta", "nuovo", "scarta"])
    expect(voci[0]).toMatchObject({ id_ishtar: "cus_1" })
  })

  it("ordini già importati non si ripetono", () => {
    const ordine = { id: "9", numero: "#9", data: null, stato: "paid", valuta: "EUR", totale: 10, email: null, cliente_id: null, righe: [] }
    const collegamenti = new Map([[chiaveCollegamento("ordine", "9"), "oext_1"]])
    expect(preparaVoci({ ordini: [ordine] }, FONTE, stato({ collegamenti }))[0]).toMatchObject({ azione: "collegato" })
    expect(preparaVoci({ ordini: [ordine] }, FONTE, stato())[0]).toMatchObject({ azione: "nuovo" })
  })

  it("riepilogo con conteggi, categorie mancanti e SKU generati", () => {
    const senzaCategoria: ProdottoEsterno = { ...camicia, id: "500", categoria: "Gioielli", varianti: [{ id: "50", sku: null, opzioni: {}, prezzo: 5, scorte: 1 }] }
    const voci = preparaVoci({ prodotti: [camicia, senzaCategoria] }, FONTE, stato())
    const r = riepiloga(voci, ["prodotti"], ["avviso"], ["prodotti"])
    expect(r.tipi.prodotti).toEqual({ totale: 4, nuovo: 3, collega: 1, collegato: 0, scarta: 0, con_differenze: 1 })
    expect(r.senza_categoria).toBe(1)
    expect(r.sku_generati).toBe(2)
    expect(r.troncati).toEqual(["prodotti"])
  })

  it("suggerisce la categoria senza badare a maiuscole e accenti", () => {
    expect(categoriaSuggerita("CAMICIE", ["Camicie"])).toBe("Camicie")
    expect(categoriaSuggerita("Maglieria donna", ["Maglieria"])).toBe("Maglieria")
    expect(categoriaSuggerita(null, ["Camicie"])).toBeNull()
    expect(skuGenerato("woocommerce:x", "12/3")).toBe("WOO-123")
  })
})

describe("nomi dei metodi del servizio importazioni", () => {
  it("il plurale di Medusa all'avvio coincide con quello usato nel codice", () => {
    const { pluralize } = jest.requireActual("@medusajs/framework/utils")
    expect([pluralize("Legame"), pluralize("OrdineImport"), pluralize("LottoImportazione")]).toEqual(["Legames", "OrdineImports", "LottoImportaziones"])
  })
})
