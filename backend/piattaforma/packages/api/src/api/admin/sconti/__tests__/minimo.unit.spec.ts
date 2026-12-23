import { cambiaMinimo, minimoDi, nuovaRegola, valoreArticoli, VALORE_ARTICOLI, type Regola } from "../minimo"
import { controllaCodice, DatiCodice, scheda, statoDi, type Promozione } from "../promozioni"

const regola = (valore: string, altro: Partial<Regola> = {}): Regola => ({ id: "r1", attribute: VALORE_ARTICOLI, operator: "gte", values: [{ value: valore }], ...altro })
const promozione = (altro: Partial<Promozione> = {}): Promozione => ({
  id: "promo_1", code: "PROVA10", status: "active", limit: null, used: 0, metadata: null, created_at: "2026-12-01T00:00:00.000Z",
  application_method: { type: "percentage", target_type: "order", value: 10, description: null }, ...altro,
})

describe("minimo d'ordine dei codici sconto", () => {
  it("valore degli articoli: prezzo × quantità, senza sconti né spedizione", () => {
    expect(valoreArticoli([{ unit_price: 19.99, quantity: 3 }, { unit_price: "5", quantity: 1 }])).toBe(64.97)
    expect(valoreArticoli([{ unit_price: 10, detail: { quantity: 2 } }])).toBe(20)
    expect(valoreArticoli([{ unit_price: 10, quantity: 2, adjustments: [{ amount: 15 }] } as never])).toBe(20)
    expect(valoreArticoli(undefined)).toBe(0)
  })
  it("si legge solo dalla sua regola", () => {
    expect(minimoDi([regola("30")])).toBe(30)
    expect(minimoDi([regola("30.5")])).toBe(30.5)
    expect(minimoDi([regola("30", { attribute: "region.id" })])).toBeNull()
    expect(minimoDi([regola("0")])).toBeNull()
    expect(minimoDi(undefined)).toBeNull()
  })
  it("assente lascia com'è, null toglie, un valore nuovo sostituisce la sua regola e basta", () => {
    const regole = [regola("30"), regola("reg_1", { id: "altra", attribute: "region.id", operator: "in" })]
    expect(cambiaMinimo(regole, undefined)).toBeNull()
    expect(cambiaMinimo(regole, 30)).toBeNull()
    expect(cambiaMinimo([], null)).toBeNull()
    expect(cambiaMinimo(regole, null)).toEqual({ create: [], delete: ["r1"] })
    expect(cambiaMinimo(regole, 45)).toEqual({ create: [nuovaRegola(45)], delete: ["r1"] })
    expect(cambiaMinimo(null, 20)).toEqual({ create: [{ attribute: VALORE_ARTICOLI, operator: "gte", values: ["20"] }], delete: [] })
  })
  it("scheda: minimo e nota; la nota dei metadati vince sulla descrizione di Medusa", () => {
    expect(scheda(promozione({ rules: [regola("35")], metadata: { nota: "Newsletter" } }))).toMatchObject({ minimo: 35, descrizione: "Newsletter", stato: "attivo" })
    expect(scheda(promozione())).toMatchObject({ minimo: null, descrizione: null })
  })
  it("dati: minimo positivo, facoltativo o nullo", () => {
    const base = { codice: "prova10", tipo: "percentuale", valore: 10 }
    expect(DatiCodice.parse(base).minimo).toBeUndefined()
    expect(DatiCodice.parse({ ...base, minimo: null }).minimo).toBeNull()
    expect(DatiCodice.parse({ ...base, minimo: 30 }).minimo).toBe(30)
    expect(DatiCodice.safeParse({ ...base, minimo: 0 }).success).toBe(false)
    expect(DatiCodice.safeParse({ ...base, minimo: -5 }).success).toBe(false)
    expect(() => controllaCodice(DatiCodice.parse({ ...base, valore: 150 }))).toThrow(/100/)
  })
  it("stato: finito vince su pausa, programmato solo se acceso", () => {
    const ora = Date.parse("2026-12-23T12:00:00Z")
    const campagna = (starts_at: string | null, ends_at: string | null) => ({ campaign: { id: "c", campaign_identifier: "x", starts_at, ends_at } })
    expect(statoDi(promozione(campagna("2026-12-30T00:00:00Z", null)), ora)).toBe("programmato")
    expect(statoDi(promozione({ ...campagna("2026-12-30T00:00:00Z", null), status: "inactive" }), ora)).toBe("in_pausa")
    expect(statoDi(promozione({ ...campagna(null, "2026-12-01T00:00:00Z"), status: "inactive" }), ora)).toBe("terminato")
    expect(statoDi(promozione({ limit: 5, used: 5 }), ora)).toBe("terminato")
  })
})
