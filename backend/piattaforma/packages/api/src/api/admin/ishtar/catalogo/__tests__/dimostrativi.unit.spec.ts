import { confermeDi, costoNeiConti, DA_VERIFICARE, importiVeri, motivoBlocco, nuoveConferme, valeConferma } from "../../../catalogo/comune/conferme"
import { daControllare, letturaInAttesa, righeDelPezzo, segnoNellaModifica } from "../../../../rotte/pubblicazione"
import { controllaValore, dataValida, leggiComposizione } from "../campi"
import { MODELLI } from "../modelli"
import { controllaCampi, DEMO_RESTA, preparaModifica, stessiCampi } from "../salvataggio"
import { Body, Field } from "../schema"
import { vistaProdotto } from "../vista"

// Piani, ticket 04: dati dimostrativi (CAT-06), importi confermati (FIN-01), controlli per tipo (CAT-03), modelli di
// campi per categoria (CAT-02) e informazioni moda (CAT-07).

const conferma = (valore: number, da = "user_1", quando = "2026-12-24T10:00:00.000Z") => ({ valore, da, quando })
const conConferme = (c: Record<string, unknown>) => ({ conferme_importi: c })

describe("conferme degli importi", () => {
  it("valgono solo per il valore confermato, al centesimo", () => {
    expect(valeConferma(conferma(120), 120)).toBe(true)
    expect(valeConferma(conferma(120), 120.004)).toBe(true)
    expect(valeConferma(conferma(120), 125)).toBe(false)
    expect(valeConferma(conferma(0), null)).toBe(false)
    expect(valeConferma(undefined, 120)).toBe(false)
  })
  it("una conferma malformata vale come assente", () => {
    expect(confermeDi(conConferme({ prezzo: { valore: "120", da: "u", quando: "q" }, costo: conferma(60) }))).toEqual({ costo: conferma(60) })
    expect(confermeDi({ conferme_importi: [1, 2] })).toEqual({})
    expect(confermeDi(null)).toEqual({})
  })
  it("prodotto vero: tutti gli importi contano; dimostrativo: solo quelli confermati", () => {
    const offerta = { prezzo: 120, prezzo_cessione: 60, metadata: conConferme({ prezzo: conferma(120), costo: conferma(55) }) }
    expect(importiVeri(false, { prezzo: 1, prezzo_cessione: 1, metadata: {} })).toEqual({ prezzo: true, costo: true })
    expect(importiVeri(true, offerta)).toEqual({ prezzo: true, costo: false })
    expect(importiVeri(true, undefined)).toEqual({ prezzo: false, costo: false })
  })
  it("costo nei conti (margini degli outfit): il dimostrativo non confermato manca, il resto resta", () => {
    const demo = { ishtar_v1: { demo: true } }
    const confermato = { conferme_importi: { costo: { valore: 80, da: "user_1", quando: "2026-12-24T10:00:00Z" } } }
    expect(costoNeiConti(80, demo, {})).toBeNull()
    expect(costoNeiConti(80, demo, confermato)).toBe(80)
    expect(costoNeiConti(90, demo, confermato)).toBeNull()
    expect(costoNeiConti(80, { ishtar_v1: { demo: false } }, {})).toBe(80)
    expect(costoNeiConti(null, demo, confermato)).toBeNull()
  })

  it("le conferme nuove portano chi e quando e lasciano senza conferma un costo assente", () => {
    expect(nuoveConferme({ costo: conferma(50, "user_0") }, { prezzo: 99, costo: null }, "user_2", "ora")).toEqual({ prezzo: conferma(99, "user_2", "ora"), costo: conferma(50, "user_0") })
  })
})

describe("pubblicazione di un prodotto dimostrativo", () => {
  const demo = { metadata: { ishtar_v1: { demo: true } } }
  const offertaConfermata = { prezzo: 120, prezzo_cessione: 60, metadata: conConferme({ prezzo: conferma(120) }) }
  it("bloccata senza prezzo confermato, libera con il prezzo confermato su una sua offerta", () => {
    expect(motivoBlocco({ status: "draft", ...demo }, [{ prezzo: 120, prezzo_cessione: 60, metadata: {} }])).toBe(DA_VERIFICARE)
    expect(motivoBlocco({ status: "draft", ...demo }, [offertaConfermata])).toBeNull()
  })
  it("un prezzo cambiato dopo la conferma torna da confermare", () => {
    expect(motivoBlocco({ status: "draft", ...demo }, [{ ...offertaConfermata, prezzo: 99 }])).toBe(DA_VERIFICARE)
  })
  it("il prodotto già pubblicato non si tocca; un prodotto vero passa sempre", () => {
    expect(motivoBlocco({ status: "published", ...demo }, [])).toBeNull()
    expect(motivoBlocco({ status: "draft", metadata: { ishtar_v1: { demo: false } } }, [])).toBeNull()
    expect(motivoBlocco({ status: "draft", metadata: null }, [])).toBeNull()
  })
})

describe("rotte native: che cosa controllare", () => {
  it("modifica e conferma di un prodotto: solo il passaggio a published", () => {
    expect(daControllare({ tipo: "per-id", id: "prod_1", corpo: { status: "published" } })).toEqual({ ids: ["prod_1"], nuovoDimostrativo: false, diventaDemo: [], toglieDemo: [] })
    expect(daControllare({ tipo: "per-id", id: "prod_1", corpo: { title: "Nuovo nome" } })).toEqual({ ids: [], nuovoDimostrativo: false, diventaDemo: [], toglieDemo: [] })
    expect(daControllare({ tipo: "conferma", id: "prod_1", corpo: {} })).toEqual({ ids: ["prod_1"], nuovoDimostrativo: false, diventaDemo: [], toglieDemo: [] })
  })
  it("creazione già pubblicata di un dimostrativo e lotti", () => {
    expect(daControllare({ tipo: "creazione", corpo: { status: "published", metadata: { ishtar_v1: { demo: true } } } }).nuovoDimostrativo).toBe(true)
    expect(daControllare({ tipo: "creazione", corpo: { status: "draft", metadata: { ishtar_v1: { demo: true } } } }).nuovoDimostrativo).toBe(false)
    expect(daControllare({ tipo: "lotto", corpo: { update: [{ id: "a", status: "published" }, { id: "b", title: "x" }, "rotto"], create: [{ status: "published" }] } }))
      .toEqual({ ids: ["a"], nuovoDimostrativo: false, diventaDemo: [], toglieDemo: [] })
    expect(daControllare({ tipo: "lotto", corpo: null })).toEqual({ ids: [], nuovoDimostrativo: false, diventaDemo: [], toglieDemo: [] })
  })
  it("metadati: Medusa unisce per chiave, quindi ishtar_v1 riscritto senza demo toglie il segno (ticket 05)", () => {
    expect(segnoNellaModifica({ ishtar_v1: "" })).toBe("toglie")
    expect(segnoNellaModifica({ ishtar_v1: { demo: false } })).toBe("toglie")
    expect(segnoNellaModifica({ ishtar_v1: { categoria: "Borse" } })).toBe("toglie")
    expect(segnoNellaModifica({ ishtar_v1: { demo: true } })).toBe("mette")
    expect(segnoNellaModifica({ altro: 1 })).toBeNull()
    expect(segnoNellaModifica(undefined)).toBeNull()
    expect(daControllare({ tipo: "per-id", id: "p", corpo: { metadata: { ishtar_v1: "" } } })).toEqual({ ids: [], nuovoDimostrativo: false, diventaDemo: [], toglieDemo: ["p"] })
    expect(daControllare({ tipo: "lotto", corpo: { update: [{ id: "a", status: "published", metadata: { ishtar_v1: { demo: true } } }, { id: "b", metadata: { ishtar_v1: {} } }] } }))
      .toEqual({ ids: ["a"], nuovoDimostrativo: false, diventaDemo: ["a"], toglieDemo: ["b"] })
  })
})

describe("import CSV della console: righe in attesa (ticket 05)", () => {
  const esecuzione = (passo: string, output: unknown) => ({ context: { data: { invoke: { [passo]: { output: { output, compensateInput: output } } } } } })
  it("flusso vecchio: le righe sono nell'uscita del passo di lettura", () => {
    const righe = { create: [], update: [{ id: "prod_1", status: "published" }] }
    expect(letturaInAttesa(esecuzione("normalize-product-csv", righe), "vecchio")).toEqual({ righe })
    expect(letturaInAttesa(esecuzione("normalize-product-csv", righe), "pezzi")).toBeNull()
  })
  it("flusso a pezzi: gli id dei pezzi, poi il loro contenuto", () => {
    expect(letturaInAttesa(esecuzione("normalize-product-csv-to-chunks", { chunks: [{ id: "f-1.json", toCreate: 0, toUpdate: 1 }] }), "pezzi")).toEqual({ pezzi: ["f-1.json"] })
    expect(letturaInAttesa(esecuzione("normalize-product-csv-to-chunks", { chunks: [{ toCreate: 0 }] }), "pezzi")).toBeNull()
    expect(righeDelPezzo('{"create":[],"update":[{"id":"p"}]}')).toEqual({ create: [], update: [{ id: "p" }] })
    expect(righeDelPezzo("non è json")).toBeNull()
    expect(righeDelPezzo('{"create":[]}')).toBeNull()
  })
  it("esecuzione assente o di forma diversa: null, e la conferma si rifiuta", () => {
    expect(letturaInAttesa(undefined, "vecchio")).toBeNull()
    expect(letturaInAttesa({ context: {} }, "pezzi")).toBeNull()
    expect(letturaInAttesa(esecuzione("normalize-product-csv", { create: "x", update: [] }), "vecchio")).toBeNull()
  })
})

describe("modifiche dal pannello di un prodotto dimostrativo", () => {
  const config = { categories: [{ id: "pcat_1", name: "Borse" }], fields: [] }
  const attuale = { name: "Borsa", category: "Borse", status: "draft", demo: true, price: 120, cost: 60, custom: {} }
  const offerta = { prezzo: 120, prezzo_cessione: 60, metadata: {} }
  const confermata = { ...offerta, metadata: conConferme({ prezzo: conferma(120) }) }
  it("il segno «dati dimostrativi» non si toglie dal pannello né da un CSV", () => {
    expect(() => preparaModifica(attuale, { demo: { prima: [true], dopo: false } }, config, offerta, "prod_1")).toThrow(DEMO_RESTA)
    expect(preparaModifica({ ...attuale, demo: false }, { demo: { prima: [false], dopo: true } }, config, offerta, "prod_1").conflitti).toEqual([])
  })
  it("passa ad attivo solo con il prezzo confermato, e con il prezzo che avrà dopo", () => {
    expect(() => preparaModifica(attuale, { status: { prima: ["draft"], dopo: "active" } }, config, offerta, "prod_1")).toThrow(DA_VERIFICARE)
    expect(preparaModifica(attuale, { status: { prima: ["draft"], dopo: "active" } }, config, confermata, "prod_1").prodotto).toMatchObject({ status: "published" })
    expect(() => preparaModifica(attuale, { status: { prima: ["draft"], dopo: "active" }, price: { prima: [120], dopo: 99 } }, config, confermata, "prod_1")).toThrow(DA_VERIFICARE)
  })
  it("un dimostrativo già attivo si modifica come prima (anche il prezzo)", () => {
    expect(preparaModifica({ ...attuale, status: "active" }, { price: { prima: [120], dopo: 99 } }, config, offerta, "prod_1").offerta).toEqual({ prezzo: 99 })
  })
})

describe("controlli per tipo dei campi (CAT-03)", () => {
  it("date vere AAAA-MM-GG", () => {
    expect(dataValida("2026-02-28")).toBe(true)
    expect(dataValida("2028-02-29")).toBe(true)
    expect(dataValida("2026-02-31")).toBe(false)
    expect(dataValida("24/12/2026")).toBe(false)
  })
  it("colori #rrggbb, numeri nell'intervallo con l'unità nel messaggio", () => {
    const colore = { id: "c", label: "Tinta", type: "color" }
    expect(controllaValore(colore, "#1A2b3c")).toBeNull()
    expect(controllaValore(colore, "nero")).toBe("Tinta: colore non valido (#rrggbb)")
    const misura = { id: "m", label: "Spalle (cm)", type: "number", unit: "cm", min: 20, max: 80 }
    expect(controllaValore(misura, 40.5)).toBeNull()
    expect(controllaValore(misura, 10)).toBe("Spalle (cm): almeno 20 cm")
    expect(controllaValore(misura, 80.5)).toBe("Spalle (cm): al massimo 80 cm")
    expect(controllaValore(misura, "40")).toBe("Spalle (cm): indicare un numero")
  })
  it("testi e date di tipo sbagliato rifiutati", () => {
    expect(controllaValore({ id: "t", label: "Note", type: "text" }, 5)).toBe("Note: indicare un testo")
    expect(controllaValore({ id: "d", label: "Arrivo", type: "date" }, "2026-13-01")).toBe("Arrivo: data non valida (AAAA-MM-GG)")
  })
  it("composizione: somma 100, materiali diversi, forma «80% Lana»", () => {
    expect(leggiComposizione("80% Lana, 20% Cashmere")).toEqual({ parti: [{ percentuale: 80, materiale: "Lana" }, { percentuale: 20, materiale: "Cashmere" }] })
    expect(leggiComposizione("100% Visone")).toEqual({ parti: [{ percentuale: 100, materiale: "Visone" }] })
    expect(leggiComposizione("33,33% A; 33,33% B; 33,34% C")).toHaveProperty("parti")
    expect(leggiComposizione("50,5% Lana, 49,5% Seta")).toEqual({ parti: [{ percentuale: 50.5, materiale: "Lana" }, { percentuale: 49.5, materiale: "Seta" }] })
    expect(leggiComposizione("80% Lana,20% Cashmere")).toHaveProperty("parti")
    expect(leggiComposizione("80% Lana, 10% Seta")).toEqual({ errore: "le percentuali fanno 90%, non 100%" })
    expect(leggiComposizione("50% Lana, 50% lana")).toEqual({ errore: "lana è ripetuto" })
    expect(leggiComposizione("Lana")).toEqual({ errore: "«Lana» non è nella forma «80% Lana»" })
    expect(controllaValore({ id: "x", label: "Composizione (%)", type: "composition" }, "70% Cotone")).toBe("Composizione (%): le percentuali fanno 70%, non 100%")
  })
  it("controllaCampi: solo i valori nuovi o cambiati, così un valore vecchio non blocca la scheda", () => {
    const campi = [{ id: "arrivo", label: "Arrivo", type: "date" }]
    expect(controllaCampi({ campi, categoria: "Borse", custom: { arrivo: "31/12" }, precedente: { categoria: "Borse", custom: { arrivo: "31/12" } } })).toBeNull()
    expect(controllaCampi({ campi, categoria: "Borse", custom: { arrivo: "2026-02-30" }, precedente: { categoria: "Borse", custom: {} } })).toBe("Arrivo: data non valida (AAAA-MM-GG)")
  })
  it("un cambio del solo intervallo non risulta «già salvato»", () => {
    const campo = { id: "m", label: "M", type: "number", options: [], category: "", required: false }
    expect(stessiCampi([campo], [{ ...campo }])).toBe(true)
    expect(stessiCampi([campo], [{ ...campo, max: 80 }])).toBe(false)
    expect(stessiCampi([{ ...campo, unit: "cm" }], [{ ...campo, unit: "cm" }])).toBe(true)
  })
  it("lo schema tiene unità e limiti e rifiuta un minimo sopra il massimo", () => {
    expect(Field.parse({ id: "m", label: "M", type: "number", unit: "cm", min: 1, max: 5 })).toMatchObject({ unit: "cm", min: 1, max: 5 })
    expect(Field.safeParse({ id: "m", label: "M", type: "number", min: 6, max: 5 }).success).toBe(false)
    expect(Body.safeParse({ conferma: { id: "prod_1", sku: "S", prezzo: 120, costo: 60 } }).success).toBe(true)
  })
})

describe("modelli di campi per categoria (CAT-02, CAT-07)", () => {
  const categorie = ["Pellicce", "Abiti", "Parte sopra", "Parte sotto", "Completi", "Borse", "Scarpe", "Accessori"]
  it("uno per ogni categoria del catalogo, completi compresi", () => {
    expect(MODELLI.map((m) => m.categoria)).toEqual(categorie)
  })
  it("campi validi per lo schema, tutti facoltativi, della categoria giusta o di tutte, id unici", () => {
    for (const m of MODELLI) {
      for (const f of m.campi) {
        expect(Field.safeParse(f).success).toBe(true)
        expect(f.required).toBe(false)
        expect(["", m.categoria]).toContain(f.category)
      }
      expect(new Set(m.campi.map((f) => f.id)).size).toBe(m.campi.length)
    }
    const tutti = new Map(MODELLI.flatMap((m) => m.campi).map((f) => [f.id, f]))
    // Con i 14 campi di oggi la configurazione resta sotto il massimo di 100.
    expect(tutti.size + 14).toBeLessThanOrEqual(100)
  })
  it("misure, composizione in percentuale, cura, stagione, condizione, vestibilità, marchio e identificativi", () => {
    const tipi = (m: (typeof MODELLI)[number]) => m.campi.map((f) => f.type)
    for (const m of MODELLI) {
      expect(m.campi.filter((f) => f.type === "number" && f.unit === "cm" && typeof f.min === "number" && typeof f.max === "number").length).toBeGreaterThan(0)
      expect(tipi(m)).toContain("composition")
      for (const id of ["cura", "stagione", "condizione", "marchio", "codice_a_barre"]) expect(m.campi.map((f) => f.id)).toContain(id)
    }
    for (const c of ["Pellicce", "Abiti", "Parte sopra", "Parte sotto", "Completi"]) expect(MODELLI.find((m) => m.categoria === c)!.campi.some((f) => f.label === "Vestibilità")).toBe(true)
  })
})

describe("vista: verifica degli importi", () => {
  const prodotto = { id: "prod_1", title: "Borsa", status: "draft", metadata: { ishtar_v1: { demo: true, category: "Borse" } }, variants: [{ sku: "S" }] }
  const offerta = { prezzo: 120, prezzo_cessione: 60, metadata: conConferme({ prezzo: conferma(120, "user_1") }) }
  it("per un dimostrativo dice chi ha confermato e quando, senza importi; il costo solo con i margini", () => {
    const vista = vistaProdotto(prodotto, offerta, true, ["Borse"], new Map([["user_1", "chi@esempio.it"]])) as any
    expect(vista.verifica).toEqual({ prezzo: { vero: true, da: "chi@esempio.it", quando: "2026-12-24T10:00:00.000Z" }, costo: { vero: false, da: null, quando: null } })
    expect((vistaProdotto(prodotto, offerta, false) as any).verifica).toEqual({ prezzo: { vero: true, da: "account rimosso", quando: "2026-12-24T10:00:00.000Z" } })
  })
  it("un prodotto vero ha gli importi veri senza firma", () => {
    const vero = { ...prodotto, metadata: { ishtar_v1: { demo: false } } }
    expect((vistaProdotto(vero, { prezzo: 10, prezzo_cessione: 5, metadata: {} }, true) as any).verifica).toEqual({ prezzo: { vero: true, da: null, quando: null }, costo: { vero: true, da: null, quando: null } })
  })
})
