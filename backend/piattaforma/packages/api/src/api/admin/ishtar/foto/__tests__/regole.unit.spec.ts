import { deflateSync } from "node:zlib"
import { createHash } from "node:crypto"
import { dimensioni, leggiFoto, LATO_MINIMO, MASSIMO_FOTO, NON_LEGGIBILE, oltreGrazia, SOLO_FOTO, tipoFoto, TROPPO_GRANDE } from "../regole"

/** PNG vero (scala di grigi, un byte per pixel) di larghezza × altezza. */
function png(larghezza: number, altezza: number) {
  const crc = (b: Buffer) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)) } return ~c >>> 0 }
  const pezzo = (tipo: string, dati: Buffer) => { const t = Buffer.from(tipo, "latin1"), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(dati.length); c.writeUInt32BE(crc(Buffer.concat([t, dati]))); return Buffer.concat([l, t, dati, c]) }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(larghezza, 0); ihdr.writeUInt32BE(altezza, 4); ihdr[8] = 8; ihdr[9] = 0
  const righe = Buffer.alloc((larghezza + 1) * altezza, 0x80); for (let y = 0; y < altezza; y++) righe[y * (larghezza + 1)] = 0
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), pezzo("IHDR", ihdr), pezzo("IDAT", deflateSync(righe)), pezzo("IEND", Buffer.alloc(0))])
}

/** Intestazione JPEG: APP0, poi SOF0 con le misure (basta per leggerle, come fa la rotta). */
const jpeg = (larghezza: number, altezza: number, sof = 0xc0) => {
  const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00])
  const sofB = Buffer.from([0xff, sof, 0x00, 0x11, 0x08, altezza >> 8, altezza & 255, larghezza >> 8, larghezza & 255, 0x03, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1])
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sofB, Buffer.from([0xff, 0xd9])])
}
const webp = (pezzo: "VP8 " | "VP8L" | "VP8X", larghezza: number, altezza: number) => {
  const b = Buffer.alloc(40); b.write("RIFF", 0, "latin1"); b.writeUInt32LE(32, 4); b.write("WEBP", 8, "latin1"); b.write(pezzo, 12, "latin1")
  if (pezzo === "VP8 ") { b[23] = 0x9d; b[24] = 0x01; b[25] = 0x2a; b.writeUInt16LE(larghezza, 26); b.writeUInt16LE(altezza, 28) }
  if (pezzo === "VP8L") { b[20] = 0x2f; b.writeUInt32LE(((larghezza - 1) & 0x3fff) | (((altezza - 1) & 0x3fff) << 14), 21) }
  if (pezzo === "VP8X") { b.writeUIntLE(larghezza - 1, 24, 3); b.writeUIntLE(altezza - 1, 27, 3) }
  return b
}
const dati = (b: Buffer, nome = "foto.png") => ({ nome, contenuto: b.toString("base64") })

describe("foto dei prodotti: tipo dai byte, misure dall'intestazione (IMP-06)", () => {
  it("riconosce PNG, JPEG e WebP dai primi byte, non dal nome", () => {
    expect(tipoFoto(png(120, 130))?.tipo).toBe("image/png")
    expect(tipoFoto(jpeg(800, 600))?.tipo).toBe("image/jpeg")
    expect(tipoFoto(webp("VP8 ", 300, 200))?.tipo).toBe("image/webp")
    expect(tipoFoto(Buffer.from("%PDF-1.7 finto"))).toBeNull()
    expect(tipoFoto(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>"))).toBeNull()
  })
  it("legge larghezza e altezza da PNG, JPEG (anche progressivo) e dai tre WebP", () => {
    expect(dimensioni(png(120, 130), "image/png")).toEqual({ larghezza: 120, altezza: 130 })
    expect(dimensioni(jpeg(1600, 1200), "image/jpeg")).toEqual({ larghezza: 1600, altezza: 1200 })
    expect(dimensioni(jpeg(640, 480, 0xc2), "image/jpeg")).toEqual({ larghezza: 640, altezza: 480 })
    expect(dimensioni(webp("VP8 ", 300, 200), "image/webp")).toEqual({ larghezza: 300, altezza: 200 })
    expect(dimensioni(webp("VP8L", 1024, 768), "image/webp")).toEqual({ larghezza: 1024, altezza: 768 })
    expect(dimensioni(webp("VP8X", 4000, 3000), "image/webp")).toEqual({ larghezza: 4000, altezza: 3000 })
    expect(dimensioni(Buffer.from([0xff, 0xd8, 0xff, 0xda, 0, 2]), "image/jpeg")).toBeNull()
  })
  it("accetta una foto vera: byte intatti, impronta, nome dell'archivio scelto dal server", () => {
    const b = png(120, 130), f = leggiFoto(dati(b, "../../C:/segreti/borsa rossa.PNG"))
    expect(f).toMatchObject({ tipo: "image/png", estensione: "png", larghezza: 120, altezza: 130, peso: b.length })
    expect(Buffer.from(f.base64, "base64").equals(b)).toBe(true)
    expect(f.impronta).toBe(createHash("sha256").update(b).digest("hex"))
    expect(f.nomeArchivio).toBe(`foto-${f.impronta.slice(0, 16)}.png`)
    expect(f.nomeArchivio).not.toMatch(/segreti|borsa|\.\./)
  })
  it("rifiuta tipi sbagliati, file illeggibili, troppo pesanti, troppo piccoli o troppo grandi", () => {
    expect(() => leggiFoto(dati(Buffer.from("%PDF-1.7 finto")))).toThrow(SOLO_FOTO)
    expect(() => leggiFoto({ nome: "x.png", contenuto: "non-base64!!" })).toThrow(NON_LEGGIBILE)
    expect(() => leggiFoto({ nome: "x.png", contenuto: "A".repeat(Math.ceil(MASSIMO_FOTO / 3) * 4 + 4) })).toThrow(TROPPO_GRANDE)
    expect(() => leggiFoto(dati(png(LATO_MINIMO - 1, 300)))).toThrow(/troppo piccola: almeno 100 × 100 pixel \(questa è 99 × 300\)/)
    expect(() => leggiFoto(dati(webp("VP8X", 12000, 500)))).toThrow(/troppo grande: al massimo 10000 pixel per lato/)
    expect(() => leggiFoto(dati(webp("VP8X", 9000, 9000)))).toThrow(/50 milioni/)
    expect(() => leggiFoto(dati(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...Buffer.alloc(20)])))).toThrow(NON_LEGGIBILE)
  })
  it("periodo di grazia: una foto appena caricata non è mai candidata alla pulizia", () => {
    const adesso = Date.parse("2026-12-24T12:00:00Z")
    expect(oltreGrazia("2026-12-24T11:00:00Z", adesso)).toBe(false)
    expect(oltreGrazia("2026-12-23T11:59:00Z", adesso)).toBe(true)
  })
})
