import { daRimborsare, destinazioneDi, faseDi, rimborsabileDi, unitario, type ResoGrezzo } from "../resi-regole"
import { alCentesimo } from "../../../../utili"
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

describe("quanto ha pagato il cliente", () => {
  const vendita = (extra: Partial<Riga>) => riga({ return_received_quantity: 1 }, { total: 0, tax_lines: [{ rate: 22 }], ...extra })
  const pagato = (r: Riga) => rigaDiRichiesta(r).pagato
  it("alla cassa il prezzo ha già l'IVA, online no; un reso non cambia ciò che è stato pagato", () => {
    expect(pagato(vendita({ is_tax_inclusive: true }))).toBe(150)
    expect(pagato(vendita({ is_tax_inclusive: false }))).toBeCloseTo(183, 6)
  })
  it("lo sconto si toglie nello stesso regime in cui è scritto, e non si va sotto zero", () => {
    expect(pagato(vendita({ is_tax_inclusive: true, adjustments: [{ amount: 15, is_tax_inclusive: true }] }))).toBe(135)
    expect(rigaDiRichiesta(vendita({ is_tax_inclusive: false, adjustments: [{ amount: 15, is_tax_inclusive: false }] })).pieno).toBeCloseTo(183, 6)
    expect(pagato(vendita({ is_tax_inclusive: false, adjustments: [{ amount: 15, is_tax_inclusive: false }] }))).toBeCloseTo(164.7, 6)
    expect(pagato(vendita({ is_tax_inclusive: true, adjustments: [{ amount: 200, is_tax_inclusive: true }] }))).toBe(0)
  })
  it("si incassa e si rimborsa in centesimi interi", () => {
    expect([84.0946, 24.3878, 16.9895, 59.699999999999996, 1.005].map(alCentesimo)).toEqual([84.09, 24.39, 16.99, 59.7, 1.01])
  })
})

describe("resi: quanto si può rimborsare", () => {
  it("un centesimo di arrotondamento non abbassa il rimborso", () => {
    expect(rimborsabileDi(24.39, 24.3832, 84.09)).toBe(24.39)
    expect(rimborsabileDi(24.38, 24.3878, 84.09)).toBe(24.38)
  })
  it("incasso con più decimali: il rimborso intero è ciò che resta, gli altri non cambiano", () => {
    expect(daRimborsare(24.39, 24.3878)).toBe(24.3878)
    expect(daRimborsare(24.39, 84.09)).toBe(24.39)
    expect(daRimborsare(24.39, 20)).toBe(24.39)
  })
  it("mai più di quanto è dovuto davvero, né di quanto resta incassato", () => {
    expect(rimborsabileDi(50, 20, 100)).toBe(20)
    expect(rimborsabileDi(8.97, 8.96, 8.96)).toBe(8.96)
    expect(rimborsabileDi(50, 0, 100)).toBe(0)
    expect(rimborsabileDi(50, -3, 100)).toBe(0)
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
