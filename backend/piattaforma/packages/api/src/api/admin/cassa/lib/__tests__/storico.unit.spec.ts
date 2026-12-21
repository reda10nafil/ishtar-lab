import { operazioniStorico, vociDaEvasioni, vociDelConto } from "../storico"

const offerta = (deposito: string | null, voci: [string, number][], azienda = "sel_1") =>
  ({ deposito_id: deposito, azienda_id: azienda, voci: voci.map(([voce_id, per_unita]) => ({ voce_id, per_unita })) })

describe("storico di magazzino delle vendite in cassa", () => {
  it("voci vendute dal conto: quantità per unità moltiplicata, stessa voce e deposito sommati", () => {
    const righe = [
      { quantita: 2, offerta: offerta("sloc_1", [["iitem_1", 1]]) },
      { quantita: 1, offerta: offerta("sloc_1", [["iitem_1", 1], ["iitem_2", 3]]) },
    ]
    expect(vociDelConto(righe)).toEqual([
      { voce: "iitem_1", deposito: "sloc_1", azienda: "sel_1", quantita: 3 },
      { voce: "iitem_2", deposito: "sloc_1", azienda: "sel_1", quantita: 3 },
    ])
  })
  it("riga senza deposito: non entra (la vendita la rifiuta prima)", () => {
    expect(vociDelConto([{ quantita: 1, offerta: offerta(null, [["iitem_1", 1]]) }])).toEqual([])
  })
  it("voci rimesse dall'annullo: dalle evasioni non annullate, con il loro deposito", () => {
    const evasioni = [
      { canceled_at: null, location_id: "sloc_1", items: [{ inventory_item_id: "iitem_1", quantity: 2 }, null, { inventory_item_id: null, quantity: 5 }] },
      { canceled_at: "2026-12-01T00:00:00Z", location_id: "sloc_1", items: [{ inventory_item_id: "iitem_1", quantity: 9 }] },
      null,
    ]
    expect(vociDaEvasioni(evasioni)).toEqual([{ voce: "iitem_1", deposito: "sloc_1", azienda: "", quantita: 2 }])
  })
  it("operazioni: movimenti già applicati con id fisso (un nuovo invio non li duplica), segno e nota", () => {
    const voci = [{ voce: "iitem_1", deposito: "sloc_1", azienda: "sel_1", quantita: 3 }]
    expect(operazioniStorico(voci, { ordine: "order_1", numero: 12, vendita: true })).toEqual([{
      voce: "iitem_1",
      deposito: "sloc_1",
      azienda: "sel_1",
      nome_deposito: "",
      movimenti: [{ id: "cassa-v-order_1-iitem_1-sloc_1", differenza: -3, in_arrivo: 0, motivo: "altro", nota: "Sale #12 on the till", gia_applicato: true }],
    }])
    expect(operazioniStorico(voci, { ordine: "order_1", numero: 12, vendita: false })[0].movimenti[0])
      .toMatchObject({ id: "cassa-a-order_1-iitem_1-sloc_1", differenza: 3, nota: "Sale #12 voided: back in stock" })
  })
  it("quantità zero: nessuna operazione", () => {
    expect(operazioniStorico([{ voce: "iitem_1", deposito: "sloc_1", azienda: "", quantita: 0 }], { ordine: "o", numero: 1, vendita: true })).toEqual([])
  })
})
