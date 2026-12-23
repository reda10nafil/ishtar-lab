import { chatInAvviso } from "../chat"

const base = { id: "conv_1", canale: "telegram", ultimo_estratto: "Ciao", non_letti: 1, ultimo_messaggio_il: "2026-12-23T10:00:00.000Z", identita: { nome: "Anna", recapito: "@anna" } }

describe("avviso di una chat da leggere", () => {
  it("dice chi ha scritto, cosa e dove si legge", () => {
    expect(chatInAvviso(base)).toEqual({
      chiave: `chat:conv_1:${Date.parse(base.ultimo_messaggio_il)}`,
      titolo: "New message from Anna",
      dettaglio: "Ciao",
      a: "/conversazioni/conv_1",
      quando: "2026-12-23T10:00:00.000Z",
      gravita: "attesa",
    })
  })

  it("più messaggi, senza nome o senza recapito", () => {
    expect(chatInAvviso({ ...base, non_letti: 3, identita: { nome: "  ", recapito: "anna@example.test" } }).titolo).toBe("3 new messages from anna@example.test")
    expect(chatInAvviso({ ...base, canale: "sito", identita: { nome: null, recapito: null } }).titolo).toBe("New message from a site visitor")
    expect(chatInAvviso({ ...base, identita: null, ultimo_estratto: "" })).toMatchObject({ titolo: "New message from a site visitor", dettaglio: null })
  })

  it("un messaggio nuovo cambia la chiave: l'avviso torna da leggere", () => {
    expect(chatInAvviso({ ...base, ultimo_messaggio_il: new Date("2026-12-23T10:05:00Z") }).chiave).not.toBe(chatInAvviso(base).chiave)
  })
})
