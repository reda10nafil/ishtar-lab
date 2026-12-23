import { campiDatabase, CATEGORIE_SPESA, centesimi, euro, ModificaSpesa, NuovaSpesa, schedaSpesa, type SpesaSalvata } from "../regole"

const base = { data: "2026-12-03", fornitore: "  Tessuti Rossi  ", categoria: "merce", importo: 12.5 }

describe("regole delle spese", () => {
  it("accetta una spesa valida, toglie gli spazi e mette i valori predefiniti", () => {
    const d = NuovaSpesa.parse(base)
    expect(d).toEqual({ data: "2026-12-03", fornitore: "Tessuti Rossi", categoria: "merce", importo: 12.5, ricevuta: false })
  })

  it("la data è un giorno vero nella forma AAAA-MM-GG", () => {
    expect(NuovaSpesa.safeParse({ ...base, data: "2026-02-29" }).success).toBe(false)
    expect(NuovaSpesa.safeParse({ ...base, data: "2028-02-29" }).success).toBe(true)
    expect(NuovaSpesa.safeParse({ ...base, data: "3/12/2026" }).success).toBe(false)
    expect(NuovaSpesa.safeParse({ ...base, data: "2026-13-01" }).success).toBe(false)
  })

  it("importo positivo con al massimo due decimali; IVA facoltativa e non oltre l'importo", () => {
    expect(NuovaSpesa.safeParse({ ...base, importo: 0 }).success).toBe(false)
    expect(NuovaSpesa.safeParse({ ...base, importo: -3 }).success).toBe(false)
    expect(NuovaSpesa.safeParse({ ...base, importo: 1.005 }).success).toBe(false)
    expect(NuovaSpesa.safeParse({ ...base, importo: 0.01 }).success).toBe(true)
    expect(NuovaSpesa.safeParse({ ...base, importo: 10_000_001 }).success).toBe(false)
    expect(NuovaSpesa.safeParse({ ...base, iva: 2.25 }).success).toBe(true)
    expect(NuovaSpesa.safeParse({ ...base, iva: 13 }).success).toBe(false)
    expect(NuovaSpesa.safeParse({ ...base, iva: null }).success).toBe(true)
  })

  it("categoria, fornitore e nota sono controllati", () => {
    expect(CATEGORIE_SPESA).toContain("altro")
    expect(NuovaSpesa.safeParse({ ...base, categoria: "tè" }).success).toBe(false)
    expect(NuovaSpesa.safeParse({ ...base, fornitore: "   " }).success).toBe(false)
    expect(NuovaSpesa.safeParse({ ...base, fornitore: "x".repeat(121) }).success).toBe(false)
    expect(NuovaSpesa.safeParse({ ...base, nota: "x".repeat(501) }).success).toBe(false)
  })

  it("una modifica cambia almeno un campo e rispetta le stesse regole", () => {
    expect(ModificaSpesa.safeParse({}).success).toBe(false)
    expect(ModificaSpesa.parse({ ricevuta: true })).toEqual({ ricevuta: true })
    expect(ModificaSpesa.safeParse({ importo: 0 }).success).toBe(false)
    expect(ModificaSpesa.parse({ nota: null })).toEqual({ nota: null })
  })

  it("centesimi ed euro si convertono senza perdite", () => {
    expect(centesimi(12.5)).toBe(1250)
    expect(centesimi(0.01)).toBe(1)
    expect(centesimi(0.1 + 0.2)).toBe(30)
    expect(centesimi(19.99)).toBe(1999)
    expect(euro(1250)).toBe(12.5)
    expect(euro(1)).toBe(0.01)
    expect(euro(null)).toBeNull()
  })

  it("la scheda per il pannello ha gli importi in euro e non mostra l'autore", () => {
    const riga: SpesaSalvata = {
      id: "spe_1", data: "2026-12-03", fornitore: "Tessuti Rossi", categoria: "merce", importo_centesimi: 1250,
      iva_centesimi: 225, ricevuta: true, nota: null, autore: "chi@esempio.it", created_at: new Date("2026-12-03T10:00:00Z"),
    }
    expect(schedaSpesa(riga)).toEqual({
      id: "spe_1", data: "2026-12-03", fornitore: "Tessuti Rossi", categoria: "merce", importo: 12.5, iva: 2.25,
      ricevuta: true, file: null, nota: null, creata_il: "2026-12-03T10:00:00.000Z",
    })
    // Il file esce con nome, tipo e grandezza; la chiave dell'archivio mai.
    const conFile = schedaSpesa({ ...riga, ricevuta_chiave: "ricevute/spe_1-01ABC.pdf", ricevuta_nome: "fattura.pdf", ricevuta_tipo: "application/pdf", ricevuta_byte: 2048 })
    expect(conFile.file).toEqual({ nome: "fattura.pdf", tipo: "application/pdf", byte: 2048 })
    expect(JSON.stringify(conFile)).not.toContain("01ABC")
  })

  it("una modifica passa al database solo i campi presenti, con gli importi in centesimi", () => {
    expect(campiDatabase({ importo: 19.99, iva: null })).toEqual({ importo_centesimi: 1999, iva_centesimi: null })
    expect(campiDatabase({ ricevuta: false, nota: "" })).toEqual({ ricevuta: false, nota: null })
    expect(campiDatabase({ iva: 3.6 })).toEqual({ iva_centesimi: 360 })
  })
})
