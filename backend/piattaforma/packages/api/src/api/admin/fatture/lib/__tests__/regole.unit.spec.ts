import { valida } from "../../../../utili"
import {
  CambioStato,
  ModificaFattura,
  NuovaFattura,
  copiaRivenditore,
  giornoNegozio,
  numeroVisibile,
  prossimoNumero,
  righeDatabase,
  scadenza,
  schedaFattura,
  totaleCentesimi,
  transizione,
  type FatturaSalvata,
} from "../regole"

const riga = { descrizione: "Gonne in lino, taglia M", quantita: 3, prezzo: 42.5 }

describe("fatture ai rivenditori: dati in ingresso", () => {
  it("accetta una bozza e mette i valori predefiniti", () => {
    const d = valida(NuovaFattura, { rivenditore_id: "riv_1", righe: [{ ...riga, descrizione: "  Gonne  " }] })
    expect(d).toEqual({ rivenditore_id: "riv_1", giorni_pagamento: 14, righe: [{ descrizione: "Gonne", quantita: 3, prezzo: 42.5 }] })
  })

  it("rifiuta righe mancanti, vuote o sbagliate", () => {
    expect(() => valida(NuovaFattura, { rivenditore_id: "riv_1", righe: [] })).toThrow("Add at least one line")
    expect(() => valida(NuovaFattura, { rivenditore_id: "riv_1", righe: [{ ...riga, descrizione: " " }] })).toThrow("Describe each line")
    expect(() => valida(NuovaFattura, { rivenditore_id: "riv_1", righe: [{ ...riga, quantita: 0 }] })).toThrow("at least 1")
    expect(() => valida(NuovaFattura, { rivenditore_id: "riv_1", righe: [{ ...riga, quantita: 1.5 }] })).toThrow("whole number")
    expect(() => valida(NuovaFattura, { rivenditore_id: "riv_1", righe: [{ ...riga, prezzo: -1 }] })).toThrow("negative")
    expect(() => valida(NuovaFattura, { rivenditore_id: "riv_1", righe: [{ ...riga, prezzo: 1.234 }] })).toThrow("two decimals")
    expect(() => valida(NuovaFattura, { rivenditore_id: "riv_1", righe: Array.from({ length: 51 }, () => riga) })).toThrow("50 lines")
    expect(() => valida(NuovaFattura, { righe: [riga] })).toThrow("Choose the stockist")
  })

  it("rifiuta un totale a zero e termini di pagamento fuori misura", () => {
    expect(() => valida(NuovaFattura, { rivenditore_id: "riv_1", righe: [{ ...riga, prezzo: 0 }] })).toThrow("more than zero")
    expect(() => valida(NuovaFattura, { rivenditore_id: "riv_1", righe: [riga], giorni_pagamento: 400 })).toThrow("365")
    expect(() => valida(NuovaFattura, { rivenditore_id: "riv_1", righe: [riga], giorni_pagamento: 2.5 })).toThrow("whole number")
  })

  it("la modifica di una bozza chiede almeno un campo", () => {
    expect(() => valida(ModificaFattura, {})).toThrow("Nothing to change")
    expect(valida(ModificaFattura, { nota: "Consegna a gennaio" })).toEqual({ nota: "Consegna a gennaio" })
    expect(() => valida(ModificaFattura, { righe: [{ ...riga, prezzo: 0 }] })).toThrow("more than zero")
  })

  it("il cambio di stato accetta solo stati noti e giorni veri", () => {
    expect(valida(CambioStato, { stato: "inviata" })).toEqual({ stato: "inviata" })
    expect(() => valida(CambioStato, { stato: "scaduta" })).toThrow("Unknown status")
    expect(() => valida(CambioStato, { stato: "pagata", data: "2026-02-30" })).toThrow("That day does not exist")
  })
})

describe("fatture ai rivenditori: calcoli", () => {
  it("totale in centesimi interi, senza errori di virgola", () => {
    expect(totaleCentesimi(righeDatabase([riga, { descrizione: "x", quantita: 3, prezzo: 0.1 }]))).toBe(12750 + 30)
  })

  it("passaggi di stato ammessi", () => {
    expect(transizione("bozza", "inviata")).toBeNull()
    expect(transizione("inviata", "pagata")).toBeNull()
    expect(transizione("pagata", "inviata")).toBeNull()
    expect(transizione("inviata", "annullata")).toBeNull()
    expect(transizione("bozza", "pagata")).toBe("Mark the invoice as sent first")
    expect(transizione("annullata", "inviata")).toBe("A cancelled invoice can't change")
    expect(transizione("pagata", "annullata")).toBe("Mark the invoice as unpaid before cancelling it")
    expect(transizione("inviata", "inviata")).toBe("The invoice is already sent")
    expect(transizione("inviata", "bozza")).toBe("A sent invoice can't go back to draft")
  })

  it("numero progressivo per anno, mai riusato", () => {
    expect(prossimoNumero([])).toBe(1)
    expect(prossimoNumero([1, 2, 5])).toBe(6)
    expect(numeroVisibile({ anno: 2026, numero: 7 })).toBe("2026/0007")
    expect(numeroVisibile({ anno: null, numero: null })).toBeNull()
  })

  it("scadenza: giorni di calendario, anche a fine mese e anno bisestile", () => {
    expect(scadenza("2026-12-21", 14)).toBe("2027-01-04")
    expect(scadenza("2028-02-15", 14)).toBe("2028-02-29")
    expect(scadenza("2026-01-31", 0)).toBe("2026-01-31")
  })

  it("il giorno del negozio segue il fuso, non UTC", () => {
    expect(giornoNegozio(new Date("2026-12-31T23:30:00Z"), "Europe/Rome")).toBe("2027-01-01")
    expect(giornoNegozio(new Date("2026-06-30T21:59:00Z"), "Europe/Rome")).toBe("2026-06-30")
  })

  it("copia del rivenditore sulla fattura, senza campi vuoti", () => {
    expect(copiaRivenditore({ id: "riv_1", nome: "Caffè Aurora", referente: "Lia", email: "", partita_iva: "IT0123", indirizzo: "Via Roma 1", citta: "Bari", cap: "70100", paese: "it" }))
      .toEqual({ nome: "Caffè Aurora", referente: "Lia", email: null, partita_iva: "IT0123", indirizzo: "Via Roma 1", citta: "Bari", cap: "70100", paese: "it" })
  })

  it("scheda per il pannello: importi in euro, numero leggibile, niente autore", () => {
    const salvata: FatturaSalvata = {
      id: "fat_1", anno: 2026, numero: 3, stato: "inviata", rivenditore_id: "riv_1",
      destinatario: { nome: "Caffè Aurora", referente: null, email: null, partita_iva: null, indirizzo: null, citta: null, cap: null, paese: "it" },
      giorni_pagamento: 14, data_emissione: "2026-12-21", scadenza: "2027-01-04", pagata_il: null, annullata_il: null,
      righe: righeDatabase([riga]), totale_centesimi: 12750, nota: null, autore: "a@b.it",
      created_at: new Date("2026-12-21T03:00:00Z"),
    }
    expect(schedaFattura(salvata)).toEqual({
      id: "fat_1", numero: "2026/0003", stato: "inviata", rivenditore_id: "riv_1", destinatario: salvata.destinatario,
      giorni_pagamento: 14, data_emissione: "2026-12-21", scadenza: "2027-01-04", pagata_il: null, annullata_il: null,
      righe: [{ descrizione: "Gonne in lino, taglia M", quantita: 3, prezzo: 42.5, importo: 127.5 }], totale: 127.5, nota: null,
      creata_il: "2026-12-21T03:00:00.000Z",
    })
  })
})
