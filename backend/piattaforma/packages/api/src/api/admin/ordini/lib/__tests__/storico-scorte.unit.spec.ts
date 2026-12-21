import { movimentiEvasione } from "../storico-scorte"

describe("storico di magazzino di evasioni e resi degli ordini", () => {
  it("riga senza riserva: Medusa non ha toccato la giacenza, la sposta il movimento", () => {
    expect(movimentiEvasione(10, 10, -2)).toEqual([{ differenza: -2, gia_applicato: false }])
  })
  it("riga con riserva: Medusa ha già scalato la giacenza, il movimento va solo nello storico (niente doppio scarico)", () => {
    expect(movimentiEvasione(10, 8, -2)).toEqual([{ differenza: -2, gia_applicato: true }])
  })
  it("reso o ritorno in magazzino già fatto da Medusa: solo storico", () => {
    expect(movimentiEvasione(8, 10, 2)).toEqual([{ differenza: 2, gia_applicato: true }])
  })
  it("quantità zero: nessun movimento", () => {
    expect(movimentiEvasione(10, 10, 0)).toEqual([])
  })
  it("stesso articolo su una riga riservata e una no: la parte già scalata va nello storico, il resto si scala davvero", () => {
    expect(movimentiEvasione(10, 9, -3)).toEqual([
      { differenza: -1, gia_applicato: true },
      { differenza: -2, gia_applicato: false },
    ])
  })
  it("riapertura mista: rientra davvero solo ciò che Medusa non ha rimesso", () => {
    expect(movimentiEvasione(5, 6, 3)).toEqual([
      { differenza: 1, gia_applicato: true },
      { differenza: 2, gia_applicato: false },
    ])
  })
  it("giacenza scesa più dello spostamento (un'altra vendita nel frattempo): solo storico, senza scalare di nuovo", () => {
    expect(movimentiEvasione(10, 7, -2)).toEqual([{ differenza: -2, gia_applicato: true }])
  })
  it("giacenza mossa nel verso opposto (un altro movimento nel frattempo): Medusa non ha scalato, si scala tutto", () => {
    expect(movimentiEvasione(10, 11, -2)).toEqual([{ differenza: -2, gia_applicato: false }])
  })
})
