describe("nomi dei metodi del servizio importazioni", () => {
  it("il plurale di Medusa all'avvio coincide con quello usato nel codice", () => {
    const { pluralize } = jest.requireActual("@medusajs/framework/utils")
    expect(["Legame", "OrdineImport", "LottoImportazione", "LottoCsv", "RigaCsv", "ProfiloCsv", "FotoCaricata"].map(pluralize))
      .toEqual(["Legames", "OrdineImports", "LottoImportaziones", "LottoCsvs", "RigaCsvs", "ProfiloCsvs", "FotoCaricatas"])
  })
})
