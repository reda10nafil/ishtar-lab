import { recensioneInAvviso } from "../recensioni"

const base = { id: "rcn_1", nome: "Anna P.", voto: 4, titolo: null, testo: "Bella borsa,\n veste bene", created_at: "2026-12-23T10:00:00.000Z" }

describe("avviso di una recensione da approvare", () => {
  it("dice voto e nome, con il titolo o l'inizio del testo", () => {
    expect(recensioneInAvviso(base)).toEqual({
      chiave: "recensione:rcn_1",
      titolo: "New 4-star review from Anna P.",
      dettaglio: "Bella borsa, veste bene",
      a: "/recensioni",
      quando: "2026-12-23T10:00:00.000Z",
      gravita: "attesa",
    })
    expect(recensioneInAvviso({ ...base, titolo: "Ottima" }).dettaglio).toBe("Ottima")
  })

  it("senza nome, testo lungo o vuoto", () => {
    expect(recensioneInAvviso({ ...base, nome: " " }).titolo).toBe("New 4-star review from a customer")
    const lungo = recensioneInAvviso({ ...base, testo: "parola ".repeat(60) }).dettaglio as string
    expect(lungo.length).toBeLessThanOrEqual(120)
    expect(lungo.endsWith("…")).toBe(true)
    expect(recensioneInAvviso({ ...base, testo: "  " }).dettaglio).toBeNull()
  })
})
