import { DatiRicevuta, intestazioniRicevuta, leggiRicevuta, MASSIMO_RICEVUTA, nomeRicevuta } from "../ricevute"

const b64 = (...byte: number[]) => Buffer.from([...byte, 1, 2, 3, 4, 5, 6, 7, 8, 9]).toString("base64")
const PDF = Buffer.from("%PDF-1.7\nprova").toString("base64")

describe("file della ricevuta", () => {
  it("riconosce il tipo dal contenuto, non dal nome", () => {
    expect(leggiRicevuta({ nome: "fattura.exe", contenuto: PDF })).toMatchObject({ nome: "fattura.pdf", tipo: "application/pdf", estensione: "pdf", byte: 14 })
    expect(leggiRicevuta({ nome: "a.png", contenuto: b64(0xff, 0xd8, 0xff, 0xe0) })).toMatchObject({ tipo: "image/jpeg", nome: "a.jpg" })
    expect(leggiRicevuta({ nome: "a", contenuto: b64(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a) }).tipo).toBe("image/png")
    expect(leggiRicevuta({ nome: "a", contenuto: Buffer.from("RIFF\0\0\0\0WEBPVP8 ").toString("base64") }).tipo).toBe("image/webp")
  })

  it("rifiuta tutto il resto, i file vuoti, rovinati o troppo grandi", () => {
    const testo = (s: string) => Buffer.from(s).toString("base64")
    for (const contenuto of [testo("<svg onload=alert(1)>"), testo("<html>%PDF-"), testo("RIFF____WAVE"), testo("GIF89a")]) {
      expect(() => leggiRicevuta({ nome: "x.pdf", contenuto })).toThrow("Only PDF")
    }
    expect(() => leggiRicevuta({ nome: "x.pdf", contenuto: "non è base64!" })).toThrow("could not be read")
    const pieno = Buffer.alloc(MASSIMO_RICEVUTA)
    pieno.write("%PDF-1.7")
    expect(leggiRicevuta({ nome: "x.pdf", contenuto: pieno.toString("base64") }).byte).toBe(MASSIMO_RICEVUTA)
    const grande = Buffer.alloc(MASSIMO_RICEVUTA + 1)
    grande.write("%PDF-1.7")
    expect(() => leggiRicevuta({ nome: "x.pdf", contenuto: grande.toString("base64") })).toThrow("too large")
    expect(DatiRicevuta.safeParse({ nome: " ", contenuto: PDF }).success).toBe(false)
    expect(DatiRicevuta.safeParse({ nome: "x" }).success).toBe(false)
  })

  it("il nome perde percorsi e caratteri pericolosi", () => {
    expect(nomeRicevuta("C:\\Documenti\\../fattura dicembre.PDF", "pdf")).toBe("fattura dicembre.pdf")
    expect(nomeRicevuta('a"\r\nb<c>.png', "png")).toBe("abc.png")
    expect(nomeRicevuta("../..", "jpg")).toBe("receipt.jpg")
    expect(nomeRicevuta("x".repeat(300), "pdf")).toHaveLength(104)
  })

  it("si apre senza restare in cache e senza indovinare il tipo", () => {
    expect(intestazioniRicevuta({ nome: "perché.pdf", tipo: "application/pdf" })).toEqual({
      "Content-Type": "application/pdf",
      "Content-Disposition": "inline; filename*=UTF-8''perch%C3%A9.pdf",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    })
  })
})
