import { obiettivoDelGiorno } from "../periodi"

const ROMA = "Europe/Rome"

describe("obiettivo del giorno", () => {
  it("divide quello del mese per i giorni del mese, nel fuso del negozio", () => {
    const dati = { obiettivo_giornaliero: null, obiettivo_mensile: 31000 }
    expect(obiettivoDelGiorno(dati, new Date("2026-12-23T10:00:00Z"), ROMA)).toBe(1000)
    expect(obiettivoDelGiorno(dati, new Date("2027-02-10T10:00:00Z"), ROMA)).toBe(1107.14)
    expect(obiettivoDelGiorno(dati, new Date("2028-02-10T10:00:00Z"), ROMA)).toBe(1068.97)
    // Le 23:30 UTC del 31 gennaio a Roma sono già febbraio.
    expect(obiettivoDelGiorno(dati, new Date("2027-01-31T23:30:00Z"), ROMA)).toBe(1107.14)
  })

  it("il mese vince su quello del giorno; senza mese vale quello del giorno, o nessuno", () => {
    const adesso = new Date("2026-12-23T10:00:00Z")
    expect(obiettivoDelGiorno({ obiettivo_giornaliero: 50, obiettivo_mensile: 3100 }, adesso, ROMA)).toBe(100)
    expect(obiettivoDelGiorno({ obiettivo_giornaliero: 50, obiettivo_mensile: null }, adesso, ROMA)).toBe(50)
    expect(obiettivoDelGiorno({ obiettivo_giornaliero: null, obiettivo_mensile: null }, adesso, ROMA)).toBeNull()
    expect(obiettivoDelGiorno({ obiettivo_giornaliero: null, obiettivo_mensile: 0 }, adesso, ROMA)).toBeNull()
  })
})
