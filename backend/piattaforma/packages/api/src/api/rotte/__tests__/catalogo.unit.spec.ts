import { descriviAzione } from "../../../modules/permessi/azioni"
import "../catalogo"

describe("registro: azioni del catalogo", () => {
  it("il salvataggio dal pannello ha una frase sua, anche quando è rifiutato", () => {
    expect(descriviAzione("POST", "/admin/ishtar/catalogo", 200)).toBe("Product or stock changed")
    expect(descriviAzione("POST", "/admin/ishtar/catalogo", 412)).toBe("Failed: product or stock changed")
    expect(descriviAzione("POST", "/admin/ishtar/catalogo", 403)).toBe("Denied: product or stock changed")
    expect(descriviAzione("POST", "/admin/ishtar/altro", 200)).toBe("Change")
  })
})
