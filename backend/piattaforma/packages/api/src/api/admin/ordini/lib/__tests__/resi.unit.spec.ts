import { destinazioneDi, faseDi, unitario, type ResoGrezzo } from "../resi-regole"
import { rendibiliDi, rigaDiRichiesta } from "../richieste"
import type { DettaglioRiga, Riga } from "../lettura"

const riga = (detail: DettaglioRiga, extra: Partial<Riga> = {}) => ({ id: "ordli_1", title: "Sneaker", quantity: 3, unit_price: 50, total: 150, metadata: null, detail, ...extra }) as unknown as Riga
const reso = (extra: Partial<ResoGrezzo>) => ({ id: "return_1", status: "requested", canceled_at: null, metadata: null, ...extra }) as unknown as ResoGrezzo

describe("resi: pezzi rendibili", () => {
  it("online conta ciò che è spedito, alla cassa ciò che è uscito dal banco", () => {
    expect(rendibiliDi(riga({ fulfilled_quantity: 3, shipped_quantity: 2 }), false)).toBe(2)
    expect(rendibiliDi(riga({ fulfilled_quantity: 3, shipped_quantity: 0 }), true)).toBe(3)
    expect(rendibiliDi(riga({ fulfilled_quantity: 3, shipped_quantity: 0 }), false)).toBe(0)
  })

  it("toglie i pezzi in reso, rientrati e scartati, e non va sotto zero", () => {
    const d = { fulfilled_quantity: 3, shipped_quantity: 3, return_requested_quantity: 1, return_received_quantity: 1, return_dismissed_quantity: 1 }
    expect(rendibiliDi(riga(d), false)).toBe(0)
    expect(rendibiliDi(riga({ ...d, shipped_quantity: 1 }), false)).toBe(0)
    expect(rigaDiRichiesta(riga(d)).rese).toBe(2)
  })
})

describe("resi: importo di un pezzo", () => {
  it("il totale perde i pezzi rientrati, la quantità no: si divide per i rimasti", () => {
    expect(unitario(riga({}))).toBe(50)
    expect(unitario(riga({ return_received_quantity: 1 }, { total: 100 }))).toBe(50)
    expect(unitario(riga({ return_received_quantity: 1, return_dismissed_quantity: 1 }, { total: 45 }))).toBe(45)
    expect(unitario(riga({ return_received_quantity: 3 }, { total: 0 }))).toBe(50)
  })
  it("un pezzo regalato vale zero, non il prezzo pieno", () => {
    expect(unitario(riga({}, { total: 0 }))).toBe(0)
  })
})

describe("resi: dove vanno i pezzi", () => {
  it("la scelta c'è solo dopo l'arrivo; i resi di prima sono tornati in vendita", () => {
    expect(destinazioneDi(reso({ metadata: { destinazione: "scarta" } }))).toBeNull()
    expect(destinazioneDi(reso({ status: "received", metadata: { destinazione: "scarta" } }))).toBe("scarta")
    expect(destinazioneDi(reso({ status: "received" }))).toBe("rimetti")
    const rimborsato = reso({ status: "received", metadata: { destinazione: "scarta", rimborso: { importo: 1, quando: "2026-12-23", chi: "x" } } as never })
    expect([faseDi(rimborsato), destinazioneDi(rimborsato)]).toEqual(["rimborsato", "scarta"])
  })
})
