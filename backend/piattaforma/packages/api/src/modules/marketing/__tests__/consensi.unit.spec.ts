import { CONSENSO_TOLTO, cercaEsclusione, improntaDi, leggiConsenso, metadatiDi, nuovoSale, passoDi, puoScrivere, type Consenso } from "../consensi"

const IERI = "2026-12-30T10:00:00.000Z"
const OGGI = new Date("2026-12-31T09:00:00.000Z")
const riga = (email: string, sale = "s1", quando = IERI) => ({ impronta: improntaDi(email, sale), sale, fonte: "link_email", quando })
const mai = leggiConsenso(null, null)
const attivo = (altro: object = {}): Consenso => leggiConsenso({ newsletter: true, newsletter_data: IERI, newsletter_fonte: "negozio", newsletter_finalita: ["campagne"], ...altro }, null)
const tolto = leggiConsenso({ newsletter: false, newsletter_data: IERI, newsletter_fonte: "pannello" }, null)

describe("impronte ed esclusioni", () => {
  it("la stessa email si riconosce anche scritta diversa, un'altra no, e l'indirizzo non resta scritto", () => {
    const righe = [riga("Anna@Example.com ")]
    const cerca = cercaEsclusione(righe)
    expect(cerca("anna@example.com")).toBe(righe[0])
    expect(cerca("anna@example.org")).toBeNull()
    expect(cerca(null)).toBeNull()
    expect(JSON.stringify(righe)).not.toMatch(/anna/i)
  })
  it("due sali diversi valgono insieme", () => {
    const cerca = cercaEsclusione([riga("a@example.com", nuovoSale()), riga("b@example.com", nuovoSale())])
    expect([cerca("a@example.com"), cerca("b@example.com")].every(Boolean)).toBe(true)
    expect(nuovoSale()).not.toBe(nuovoSale())
  })
})

describe("leggiConsenso", () => {
  it("chi era iscritto prima: attivo, fonte non registrata, tutte le finalità", () => {
    expect(leggiConsenso({ newsletter: true, newsletter_data: IERI }, null)).toEqual({ stato: "attivo", dal: IERI, fonte: null, finalita: ["campagne", "automatici"], revocato_il: null, dopo_revoca: null })
    expect(leggiConsenso({ newsletter: true }, null)).toMatchObject({ stato: "attivo", dal: null })
  })
  it("mai iscritto e tolto si distinguono dalla data", () => {
    expect(mai).toMatchObject({ stato: "mai", revocato_il: null, finalita: [] })
    expect(leggiConsenso({ newsletter: false, newsletter_data: null }, null).stato).toBe("mai")
    expect(tolto).toMatchObject({ stato: "tolto", revocato_il: IERI, fonte: "pannello" })
  })
  it("l'esclusione vince su un sì scritto nella scheda", () => {
    expect(leggiConsenso({ newsletter: true, newsletter_data: OGGI.toISOString() }, riga("a@example.com"))).toMatchObject({ stato: "tolto", revocato_il: IERI, fonte: "link_email", finalita: [] })
    expect(leggiConsenso({}, riga("a@example.com")).stato).toBe("tolto")
  })
  it("valori rovinati non fanno passare niente di più", () => {
    expect(leggiConsenso({ newsletter: "true", newsletter_data: "ieri" }, null).stato).toBe("mai")
    expect(leggiConsenso({ newsletter: true, newsletter_data: "ieri", newsletter_finalita: ["sms", "campagne"] }, null)).toMatchObject({ dal: null, finalita: ["campagne"] })
  })
})

describe("puoScrivere", () => {
  it("serve l'indirizzo, il consenso e la finalità giusta", () => {
    expect(puoScrivere({ email: "a@example.com", consenso: attivo() }, "campagne")).toBe(true)
    expect(puoScrivere({ email: "a@example.com", consenso: attivo() }, "automatici")).toBe(false)
    expect(puoScrivere({ email: null, consenso: attivo() }, "campagne")).toBe(false)
    for (const consenso of [mai, tolto]) expect(puoScrivere({ email: "a@example.com", consenso }, "campagne")).toBe(false)
  })
})

describe("passoDi", () => {
  const codice = (lavoro: () => unknown) => {
    try {
      lavoro()
    } catch (e) {
      return (e as { code?: string }).code ?? "senza codice"
    }
    return null
  }
  it("una richiesta che non parla di email non tocca niente", () => {
    for (const c of [mai, tolto, attivo()]) expect(passoDi(c, {})).toBeNull()
  })
  it("il primo sì prende fonte e finalità; senza, la fonte resta non indicata", () => {
    expect(passoDi(mai, { newsletter: true, consenso: { fonte: "modulo", finalita: ["campagne"] } })).toEqual({ azione: "dato", fonte: "modulo", finalita: ["campagne"], dopo_revoca: null })
    expect(passoDi(mai, { newsletter: true })).toMatchObject({ azione: "dato", fonte: "non_indicata", finalita: ["campagne", "automatici"] })
  })
  it("la stessa richiesta due volte non scrive due volte", () => {
    expect(passoDi(attivo(), { newsletter: true, consenso: { fonte: "negozio", finalita: ["campagne"] } })).toBeNull()
    expect(passoDi(attivo(), { newsletter: true })).toBeNull()
    for (const c of [mai, tolto]) expect(passoDi(c, { newsletter: false })).toBeNull()
  })
  it("cambiare fonte o finalità è una modifica, non un consenso nuovo", () => {
    expect(passoDi(attivo(), { consenso: { finalita: ["campagne", "automatici"] } })).toMatchObject({ azione: "modificato", fonte: "negozio", finalita: ["campagne", "automatici"] })
    expect(passoDi(leggiConsenso({ newsletter: true }, null), { consenso: { fonte: "telefono" } })).toMatchObject({ azione: "modificato", fonte: "telefono" })
  })
  it("chi si è tolto non rientra senza la conferma sulla revoca giusta", () => {
    const si = { newsletter: true, consenso: { fonte: "negozio" as const } }
    expect(codice(() => passoDi(tolto, si))).toBe(CONSENSO_TOLTO)
    expect(codice(() => passoDi(tolto, { ...si, consenso: { ...si.consenso, riattiva_dopo: "2026-01-01T00:00:00.000Z" } }))).toBe(CONSENSO_TOLTO)
    expect(codice(() => passoDi(tolto, { ...si, consenso: { ...si.consenso, riattiva_dopo: "non una data" } }))).toBe(CONSENSO_TOLTO)
    expect(passoDi(tolto, { ...si, consenso: { ...si.consenso, riattiva_dopo: IERI } })).toMatchObject({ azione: "dato", dopo_revoca: IERI })
  })
  it("cambiare solo le finalità di chi si è tolto non lo riaccende", () => {
    expect(codice(() => passoDi(tolto, { consenso: { finalita: ["campagne"] } }))).toBe("senza codice")
  })
  it("spegnere tiene quali finalità si perdono", () => {
    expect(passoDi(attivo(), { newsletter: false })).toEqual({ azione: "tolto", fonte: "pannello", finalita: ["campagne"], dopo_revoca: null })
  })
})

describe("metadatiDi", () => {
  it("quello che si scrive si rilegge uguale", () => {
    const dato = passoDi(tolto, { newsletter: true, consenso: { fonte: "sito", finalita: ["automatici"], riattiva_dopo: IERI } })!
    const dopo = leggiConsenso(metadatiDi(dato, OGGI), null)
    expect(dopo).toEqual({ stato: "attivo", dal: OGGI.toISOString(), fonte: "sito", finalita: ["automatici"], revocato_il: null, dopo_revoca: IERI })
    const spento = metadatiDi(passoDi(dopo, { newsletter: false })!, OGGI)
    expect(leggiConsenso({ ...metadatiDi(dato, OGGI), ...spento }, null)).toMatchObject({ stato: "tolto", revocato_il: OGGI.toISOString(), fonte: "pannello" })
  })
  it("una modifica non sposta la data del consenso", () => {
    expect(metadatiDi(passoDi(attivo(), { consenso: { fonte: "sito" } })!, OGGI)).toEqual({ newsletter_fonte: "sito", newsletter_finalita: ["campagne"] })
  })
})

describe("nomi dei metodi del servizio marketing", () => {
  it("il plurale di Medusa all'avvio coincide con quello usato nel codice", () => {
    const { pluralize } = jest.requireActual("@medusajs/framework/utils")
    expect(["Scelta", "Esclusione"].map(pluralize)).toEqual(["Sceltas", "Esclusiones"])
  })
})
