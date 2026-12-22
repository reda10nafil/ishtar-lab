describe("nomi dei metodi del servizio fatture", () => {
  it("il plurale di Medusa all'avvio coincide con quello usato nel codice", () => {
    const { pluralize } = jest.requireActual("@medusajs/framework/utils")
    expect(pluralize("Fattura")).toBe("Fatturas")
  })
})
