import { esitoInverse, intatto, inverse, perVista, ridotta, stabile, valoriAggiornamento } from "../regole"
import { ApriLotto, AzioneLotto, RifLotto } from "../schema"

const scheda = {
  id: "prod_1", name: "Borsa", sku: "BOR-1", description: "", category: "Borse", gender: "Donna", size: "", color: "Nero", material: "Pelle",
  price: 120, cost: 40, stock: 3, incoming: 0, reorder: 5, status: "draft", demo: false, photos: [], custom: { b: 1, a: "x" },
  stock_locked: false, verifica: { prezzo: { vero: true, da: "chi@example.com", quando: "2026-12-24T10:00:00Z" }, costo: { vero: true, da: null, quando: null } },
}

describe("valori conservati per l'annullamento", () => {
  it("prima dal pannello, dopo dalla scheda salvata (anche per i campi personalizzati e le scorte)", () => {
    const v = valoriAggiornamento(
      { campi: { price: { prima: [100], dopo: 120 }, "custom.a": { prima: [null], dopo: "x " } }, conteggio: { id: "c-12345678", prima: [5], dopo: 3 } },
      scheda
    )
    expect(v).toEqual({ campi: { price: { prima: 100, dopo: 120 }, "custom.a": { prima: null, dopo: "x" } }, scorte: { prima: 5, dopo: 3 } })
  })

  it("senza scheda restano i valori inviati", () => {
    expect(valoriAggiornamento({ campi: { name: { prima: ["A"], dopo: "B" } } }, null)).toEqual({ campi: { name: { prima: "A", dopo: "B" } } })
  })
})

describe("inverse campo per campo", () => {
  it("ogni campo torna al valore di prima solo se ha ancora quello scritto; scorte come conteggio", () => {
    const { passi, senza } = inverse({ campi: { price: { prima: 100, dopo: 120 }, "custom.a": { prima: null, dopo: "x" }, description: { prima: null, dopo: "Nuova" } }, scorte: { prima: 5, dopo: 3 } })
    expect(passi).toEqual([
      { campo: "price", campi: { price: { prima: [120], dopo: 100 } } },
      { campo: "custom.a", campi: { "custom.a": { prima: ["x"], dopo: "" } } },
      { campo: "stock", conteggio: { prima: 3, dopo: 5 } },
    ])
    expect(senza).toEqual(["description"])
  })

  it("esito: ripristinata, in parte o lasciata", () => {
    expect(esitoInverse(["price"], []).esito).toBe("ripristinata")
    expect(esitoInverse(["price"], [{ campo: "stock", motivo: "cambiato" }]).esito).toBe("in parte")
    expect(esitoInverse([], [{ campo: "stock", motivo: "cambiato" }]).esito).toBe("lasciata")
  })
})

describe("prodotto creato dal lotto", () => {
  it("la scheda ridotta non porta chi ha confermato né quando", () => {
    const r = ridotta(scheda)
    expect(r.conferme).toEqual({ prezzo: true, costo: true })
    expect(JSON.stringify(r)).not.toMatch(/example\.com|2026-12-24/)
    expect(r).not.toHaveProperty("id")
    expect(r).not.toHaveProperty("stock_locked")
  })

  it("intatto con le chiavi in un altro ordine; una vendita (scorte) o un prezzo confermato dopo non lo sono", () => {
    const salvata = ridotta(scheda)
    expect(intatto(salvata, { ...scheda, custom: { a: "x", b: 1 } })).toBe(true)
    expect(intatto(salvata, { ...scheda, stock: 2 })).toBe(false)
    expect(intatto(ridotta({ ...scheda, demo: true, verifica: { prezzo: { vero: false } } }), { ...scheda, demo: true })).toBe(false)
    expect(stabile({ b: [1, { d: 1, c: 2 }], a: null })).toBe('{"a":null,"b":[1,{"c":2,"d":1}]}')
  })
})

describe("resoconto senza segreti", () => {
  it("il costo non esce verso chi non vede i margini, né negli aggiornamenti né nei prodotti creati", () => {
    const aggiornata = { riga: 2, valori: { campi: { cost: { prima: 30, dopo: 40 }, price: { prima: 100, dopo: 120 } } } }
    expect(perVista(aggiornata, false).valori).toEqual({ campi: { price: { prima: 100, dopo: 120 } } })
    expect(aggiornata.valori.campi.cost).toEqual({ prima: 30, dopo: 40 })
    expect(perVista({ riga: 3, valori: ridotta(scheda) }, false).valori).not.toHaveProperty("cost")
    expect(perVista(aggiornata, true)).toBe(aggiornata)
  })
})

describe("corpi delle rotte", () => {
  const apri = {
    nome_file: "listino.csv", peso: 1200, impronta: "a".repeat(64), codifica: "UTF-8", separatore: ";", righe_totali: 3,
    mappatura: { intestazioni: ["SKU"], destinazioni: ["sku"], aggiorna: true },
  }
  it("il nome del file non porta cartelle, l'impronta è una SHA-256", () => {
    expect(ApriLotto.safeParse(apri).success).toBe(true)
    expect(ApriLotto.safeParse({ ...apri, nome_file: "C:\\Utenti\\listino.csv" }).success).toBe(false)
    expect(ApriLotto.safeParse({ ...apri, nome_file: "/home/x/listino.csv" }).success).toBe(false)
    expect(ApriLotto.safeParse({ ...apri, impronta: "abc" }).success).toBe(false)
  })
  it("il pannello registra da sé solo righe senza scrittura o fallite", () => {
    expect(AzioneLotto.safeParse({ righe: [{ riga: 2, sku: "A", esito: "saltato" }] }).success).toBe(true)
    expect(AzioneLotto.safeParse({ righe: [{ riga: 2, sku: "A", esito: "creato" }] }).success).toBe(false)
    expect(RifLotto.safeParse({ id: "lcsv_01ABC", riga: 1 }).success).toBe(false)
  })
})
