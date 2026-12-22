import { acquistato, acquistiVerificati, CambioStato, nomeVisibile, NuovaRecensione, NuovaRisposta, passoAmmesso, riepilogo, schedaRecensione } from "../regole"

describe("recensioni: dati in ingresso", () => {
  it("una recensione nuova ha prodotto, voto intero da 1 a 5 e testo", () => {
    const ok = NuovaRecensione.parse({ prodotto_id: "prod_1", voto: 4, testo: "  Bella borsa  " })
    expect(ok).toEqual({ prodotto_id: "prod_1", voto: 4, testo: "Bella borsa", fonte: "altro" })
    for (const voto of [0, 6, 3.5, "5"]) expect(NuovaRecensione.safeParse({ prodotto_id: "prod_1", voto, testo: "x" }).success).toBe(false)
    expect(NuovaRecensione.safeParse({ prodotto_id: "prod_1", voto: 5, testo: "   " }).success).toBe(false)
    expect(NuovaRecensione.safeParse({ prodotto_id: "", voto: 5, testo: "x" }).success).toBe(false)
    expect(NuovaRecensione.safeParse({ prodotto_id: "prod_1", voto: 5, testo: "x".repeat(4001) }).success).toBe(false)
    expect(NuovaRecensione.safeParse({ prodotto_id: "prod_1", voto: 5, testo: "x", fonte: "piccione" }).success).toBe(false)
  })

  it("lo stato si porta solo a pubblicata o nascosta; la risposta vuota toglie quella esistente", () => {
    expect(CambioStato.parse({ stato: "pubblicata" })).toEqual({ stato: "pubblicata" })
    expect(CambioStato.safeParse({ stato: "in_attesa" }).success).toBe(false)
    expect(NuovaRisposta.parse({ testo: "  Grazie!  " })).toEqual({ testo: "Grazie!" })
    expect(NuovaRisposta.parse({ testo: "" })).toEqual({ testo: "" })
    expect(NuovaRisposta.safeParse({ testo: "x".repeat(2001) }).success).toBe(false)
  })
})

describe("recensioni: passi di moderazione", () => {
  it("in attesa, pubblicata e nascosta vanno verso pubblicata o nascosta; nessuna torna in attesa", () => {
    expect(passoAmmesso("in_attesa", "pubblicata")).toEqual({ ok: true, cambia: true })
    expect(passoAmmesso("in_attesa", "nascosta")).toEqual({ ok: true, cambia: true })
    expect(passoAmmesso("pubblicata", "nascosta")).toEqual({ ok: true, cambia: true })
    expect(passoAmmesso("nascosta", "pubblicata")).toEqual({ ok: true, cambia: true })
    expect(passoAmmesso("pubblicata", "pubblicata")).toEqual({ ok: true, cambia: false })
    expect(passoAmmesso("pubblicata", "in_attesa").ok).toBe(false)
  })
})

describe("recensioni: nomi, acquisti, riepilogo", () => {
  it("il nome visibile è nome e iniziale del cognome; mai l'email", () => {
    expect(nomeVisibile("Anna", "Prova")).toBe("Anna P.")
    expect(nomeVisibile("  anna ", "")).toBe("anna")
    expect(nomeVisibile(null, "Rossi")).toBe("R.")
    expect(nomeVisibile(null, null)).toBe("Cliente")
  })

  it("acquisto verificato (Decisione 8): ordine non annullato, pagato e non rimborsato per intero, con quel prodotto", () => {
    const riga = [{ product_id: "prod_1" }, { product_id: null }]
    expect(acquistato([{ status: "completed", payment_status: "captured", items: riga }], "prod_1")).toBe(true)
    expect(acquistato([{ status: "pending", payment_status: "partially_refunded", items: riga }], "prod_1")).toBe(true)
    // Rimborso totale, pagamento mancante, solo autorizzato, in parte, in attesa o sconosciuto: non verificato.
    for (const payment_status of ["refunded", "not_paid", "authorized", "partially_authorized", "partially_captured", "awaiting", "requires_action", "canceled", null, undefined])
      expect(acquistato([{ status: "completed", payment_status, items: riga }], "prod_1")).toBe(false)
    expect(acquistato([{ status: "canceled", payment_status: "captured", items: riga }], "prod_1")).toBe(false)
    expect(acquistato([{ status: "completed", payment_status: "captured", items: riga }], "prod_2")).toBe(false)
    expect(acquistato([{ status: "pending", payment_status: "captured", items: null }], "prod_1")).toBe(false)
    // Basta un ordine buono fra tanti.
    expect(acquistato([
      { status: "completed", payment_status: "refunded", items: riga },
      { status: "completed", payment_status: "captured", items: riga },
    ], "prod_1")).toBe(true)
    expect(acquistato([], "prod_1")).toBe(false)
  })

  it("acquisti verificati ricalcolati per recensione sugli ordini del suo cliente; senza cliente mai", () => {
    const recensioni = [
      { id: "rcn_1", cliente_id: "cus_a", prodotto_id: "prod_1" },
      { id: "rcn_2", cliente_id: "cus_b", prodotto_id: "prod_1" },
      { id: "rcn_3", cliente_id: null, prodotto_id: "prod_1" },
      { id: "rcn_4", cliente_id: "cus_c", prodotto_id: "prod_1" },
    ]
    const ordini = [
      { customer_id: "cus_a", status: "completed", payment_status: "captured", items: [{ product_id: "prod_1" }] },
      // Pagato e poi rimborsato per intero dopo la recensione: la spunta cade.
      { customer_id: "cus_b", status: "completed", payment_status: "refunded", items: [{ product_id: "prod_1" }] },
      // L'ordine pagato di un altro cliente non vale per cus_c.
      { customer_id: null, status: "completed", payment_status: "captured", items: [{ product_id: "prod_1" }] },
    ]
    const esito = acquistiVerificati(recensioni, ordini)
    expect(Object.fromEntries(esito)).toEqual({ rcn_1: true, rcn_2: false, rcn_3: false, rcn_4: false })
  })

  it("riepilogo: conteggi per stato, media e distribuzione delle sole pubblicate, risposte", () => {
    const r = riepilogo([
      { voto: 5, stato: "pubblicata", risposta: "Grazie" },
      { voto: 4, stato: "pubblicata", risposta: null },
      { voto: 2, stato: "pubblicata", risposta: null },
      { voto: 1, stato: "in_attesa", risposta: null },
      { voto: 3, stato: "nascosta", risposta: "Ci dispiace" },
    ])
    expect(r).toEqual({
      totale: 5,
      per_stato: { in_attesa: 1, pubblicata: 3, nascosta: 1 },
      media: 3.7,
      distribuzione: { 5: 1, 4: 1, 3: 0, 2: 1, 1: 0 },
      con_risposta: 2,
    })
    expect(riepilogo([]).media).toBeNull()
  })

  it("la scheda della recensione non porta dati del cliente oltre id e nome visibile", () => {
    const creata = new Date("2026-12-20T10:00:00.000Z")
    const s = schedaRecensione({
      id: "rcn_1", prodotto_id: "prod_1", cliente_id: "cus_1", ordine_id: null, nome: "Anna P.", voto: 5, titolo: null,
      testo: "Ottima", stato: "pubblicata", fonte: "email", acquisto_verificato: true, risposta: "Grazie", risposta_il: creata,
      pubblicata_il: creata, created_at: creata,
    })
    expect(s).toEqual({
      id: "rcn_1", prodotto_id: "prod_1", cliente_id: "cus_1", ordine_id: null, nome: "Anna P.", voto: 5, titolo: null, testo: "Ottima",
      stato: "pubblicata", fonte: "email", acquisto_verificato: true, risposta: "Grazie", risposta_il: creata.toISOString(),
      pubblicata_il: creata.toISOString(), creata_il: creata.toISOString(),
    })
  })
})
