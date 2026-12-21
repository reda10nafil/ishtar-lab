import { ModificaCollezione, NuovaCollezione, indirizzoUnico, metadataUnito, pianoProdotti, type ProdottoNoto } from "../regole"

const prodotti = (...voci: [string, string, string | null, string | null][]) =>
  new Map<string, ProdottoNoto>(voci.map(([id, nome, collezione_id, collezione]) => [id, { nome, collezione_id, collezione }]))

describe("dati di una collezione", () => {
  it("nuova collezione: titolo ripulito, descrizione e visibilità facoltative", () => {
    expect(NuovaCollezione.parse({ titolo: "  Estate  " })).toEqual({ titolo: "Estate" })
    expect(NuovaCollezione.parse({ titolo: "Estate", descrizione: "Lino", visibile: false, prodotti: ["prod_1"] }))
      .toEqual({ titolo: "Estate", descrizione: "Lino", visibile: false, prodotti: ["prod_1"] })
  })
  it("titolo vuoto o troppo lungo: rifiutato con un messaggio leggibile", () => {
    expect(NuovaCollezione.safeParse({ titolo: "   " }).error?.issues[0].message).toBe("Give the collection a name")
    expect(NuovaCollezione.safeParse({ titolo: "x".repeat(121) }).success).toBe(false)
  })
  it("modifica: almeno un campo, mai campi sconosciuti", () => {
    expect(ModificaCollezione.safeParse({}).success).toBe(false)
    expect(ModificaCollezione.safeParse({ indirizzo: "x" }).success).toBe(false)
    expect(ModificaCollezione.parse({ visibile: true })).toEqual({ visibile: true })
  })
})

describe("indirizzo della collezione", () => {
  it("dal titolo, senza accenti né simboli", () => {
    expect(indirizzoUnico("Saldi d'Inverno · Donna", new Set())).toBe("saldi-d-inverno-donna")
  })
  it("già usato: numero progressivo", () => {
    expect(indirizzoUnico("New collection", new Set(["new-collection", "new-collection-2"]))).toBe("new-collection-3")
  })
  it("titolo senza lettere: indirizzo generico", () => {
    expect(indirizzoUnico("★★", new Set())).toBe("collezione")
  })
})

describe("prodotti della collezione", () => {
  const noti = prodotti(["prod_1", "Borsa", null, null], ["prod_2", "Scarpa", "pcol_a", "Estate"], ["prod_3", "Gonna", "pcol_b", "Inverno"])

  it("aggiunte e tolte rispetto a ora", () => {
    expect(pianoProdotti("pcol_a", ["prod_2"], ["prod_1"], noti)).toEqual({ aggiungi: ["prod_1"], togli: ["prod_2"] })
  })
  it("doppioni ignorati", () => {
    expect(pianoProdotti("pcol_a", [], ["prod_1", "prod_1"], noti)).toEqual({ aggiungi: ["prod_1"], togli: [] })
  })
  it("prodotto già in un'altra collezione: rifiutato, il database ne tiene una sola", () => {
    expect(() => pianoProdotti("pcol_a", ["prod_2"], ["prod_2", "prod_3"], noti)).toThrow(/«Gonna» is already in «Inverno»/)
  })
  it("collezione nuova: anche lì un prodotto di un'altra collezione è rifiutato", () => {
    expect(() => pianoProdotti(null, [], ["prod_2"], noti)).toThrow(/already in «Estate»/)
  })
  it("prodotto che non esiste più: rifiutato", () => {
    expect(() => pianoProdotti("pcol_a", [], ["prod_9"], noti)).toThrow(/no longer exists/)
  })
})

describe("metadati della collezione", () => {
  it("si uniscono a quelli presenti, senza perdere le altre chiavi", () => {
    expect(metadataUnito({ altro: 1, visibile: true }, { descrizione: "Lino", visibile: false }))
      .toEqual({ altro: 1, visibile: false, descrizione: "Lino" })
  })
  it("campi non inviati: restano come sono", () => {
    expect(metadataUnito({ descrizione: "Lino" }, {})).toEqual({ descrizione: "Lino" })
    expect(metadataUnito(null, { visibile: true })).toEqual({ visibile: true })
  })
})
