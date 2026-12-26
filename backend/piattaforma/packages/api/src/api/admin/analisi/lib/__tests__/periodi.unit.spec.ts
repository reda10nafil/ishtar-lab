import { readFileSync } from "fs"
import path from "path"
import { inizioGiornoNelFuso, inizioMeseNelFuso, istante, obiettivoDelGiorno, partiNelFuso } from "../periodi"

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

// Stessa tabella di verifiche/fuso.test.mjs (pannello): se il server e il pannello contano il giorno in modo diverso, uno dei due fallisce.
type Casi = {
  parti: { fuso: string; istante: string; atteso: string; settimana: number }[]
  istanti: { fuso: string; data: string; atteso: string }[]
}
const CASI: Casi = JSON.parse(readFileSync(path.join(__dirname, "fuso-casi.json"), "utf8"))
const due = (n: number) => String(n).padStart(2, "0")

describe("calendario nel fuso del negozio, casi comuni con il pannello", () => {
  it.each(CASI.parti)("$istante a $fuso è $atteso", ({ fuso, istante: quando, atteso, settimana }) => {
    const p = partiNelFuso(new Date(quando), fuso)
    expect(`${p.anno}-${due(p.mese)}-${due(p.giorno)} ${due(p.ora)}:${due(p.minuto)}`).toBe(atteso)
    expect(new Date(Date.UTC(p.anno, p.mese - 1, p.giorno)).getUTCDay()).toBe(settimana)
  })

  it.each(CASI.istanti)("$data a $fuso è $atteso", ({ fuso, data, atteso }) => {
    const [giorno, ora] = data.split(" ")
    const [anno, mese, g] = giorno.split("-").map(Number)
    const [h, minuto] = ora.split(":").map(Number)
    expect(istante(anno, mese, g, h, fuso, minuto).toISOString()).toBe(atteso)
  })
})

describe("inizio del giorno e del mese nel fuso del negozio", () => {
  it("le 23:30 e le 00:30 attorno al primo del mese cadono nel giorno e nel mese giusti", () => {
    // 30 novembre 23:30 a Roma: giorno 30, mese di novembre.
    expect(inizioGiornoNelFuso(new Date("2026-11-30T22:30:00Z"), ROMA).toISOString()).toBe("2026-11-29T23:00:00.000Z")
    expect(inizioMeseNelFuso(new Date("2026-11-30T22:30:00Z"), ROMA).toISOString()).toBe("2026-10-31T23:00:00.000Z")
    // 1 dicembre 00:30 a Roma: già dicembre, anche se in UTC è ancora il 30.
    expect(inizioGiornoNelFuso(new Date("2026-11-30T23:30:00Z"), ROMA).toISOString()).toBe("2026-11-30T23:00:00.000Z")
    expect(inizioMeseNelFuso(new Date("2026-11-30T23:30:00Z"), ROMA).toISOString()).toBe("2026-11-30T23:00:00.000Z")
    // Lo stesso istante a New York è ancora il 30 novembre, alle 18:30.
    expect(inizioGiornoNelFuso(new Date("2026-11-30T23:30:00Z"), "America/New_York").toISOString()).toBe("2026-11-30T05:00:00.000Z")
    expect(inizioMeseNelFuso(new Date("2026-11-30T23:30:00Z"), "America/New_York").toISOString()).toBe("2026-11-01T04:00:00.000Z")
  })

  it("il giorno del cambio dell'ora comincia a mezzanotte anche dove la mezzanotte salta", () => {
    // A Santiago il 6 settembre 2026 le 00:00 non esistono: il giorno comincia all'01:00 locale (04:00 UTC).
    expect(inizioGiornoNelFuso(new Date("2026-09-06T15:00:00Z"), "America/Santiago").toISOString()).toBe("2026-09-06T04:00:00.000Z")
    // A Roma il 28 marzo 2027 dura 23 ore.
    const inizio = inizioGiornoNelFuso(new Date("2027-03-28T12:00:00Z"), ROMA).getTime()
    const dopo = inizioGiornoNelFuso(new Date("2027-03-29T12:00:00Z"), ROMA).getTime()
    expect((dopo - inizio) / 3_600_000).toBe(23)
  })
})
