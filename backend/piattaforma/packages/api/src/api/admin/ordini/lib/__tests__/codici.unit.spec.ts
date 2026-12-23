import { codiciDi } from "../codici"

describe("codici sconto di un ordine", () => {
  it("somma i ritocchi di righe e spedizione per codice, su tutti gli ordini del gruppo", () => {
    const ordini = [
      { items: [{ adjustments: [{ code: "PROVA10", amount: 1.1 }, { code: "ALTRO", amount: 2 }] }, { adjustments: [{ code: "PROVA10", amount: 2.2 }] }], shipping_methods: [{ adjustments: [{ code: "POSTA", amount: 4.5 }] }] },
      { items: [{ adjustments: [{ code: "PROVA10", amount: 1 }] }], shipping_methods: null },
    ]
    expect(codiciDi(ordini as never)).toEqual([{ codice: "PROVA10", importo: 4.3 }, { codice: "ALTRO", importo: 2 }, { codice: "POSTA", importo: 4.5 }])
  })
  it("uno sconto senza codice non diventa un codice", () => {
    expect(codiciDi([{ items: [{ adjustments: [{ code: null, amount: 3 }] }, {}], shipping_methods: [] }] as never)).toEqual([])
  })
})
