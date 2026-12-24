import { createHash } from "node:crypto"
import { z } from "@medusajs/framework/zod"
import { invalido } from "../../../utili"

/*
 * Foto dei prodotti caricate dal pannello (piani, ticket 05: IMP-06), senza database né archivio: test in
 * __tests__/regole.unit.spec.ts. Un file per richiesta. Il tipo si legge dai primi byte, larghezza e altezza
 * dall'intestazione dell'immagine; il nome nell'archivio lo decide il server. I byte si salvano come arrivano.
 */

export const MASSIMO_FOTO = 10 * 1024 * 1024
/** Lo stesso limite nel JSON: base64 occupa quattro byte ogni tre, più il nome e le virgolette. */
export const LIMITE_RICHIESTA = "15mb"
export const LATO_MINIMO = 100
export const LATO_MASSIMO = 10_000
export const PIXEL_MASSIMI = 50_000_000
/** Una foto caricata e mai usata diventa «senza prodotto» solo dopo questo tempo: chi la sta usando ha tempo di salvare. */
export const GRAZIA_ORE = 24

export const TROPPO_GRANDE = "Foto troppo grande: al massimo 10 MB"
export const NON_LEGGIBILE = "Il file non si legge come immagine"
export const SOLO_FOTO = "Sono ammesse solo foto PNG, JPG e WebP"

export const DatiFoto = z.object({
  nome: z.string().trim().min(1).max(255),
  contenuto: z.string().min(1),
})

type Tipo = { tipo: "image/png" | "image/jpeg" | "image/webp"; estensione: "png" | "jpg" | "webp" }

export function tipoFoto(b: Buffer): Tipo | null {
  if (b.length >= 24 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { tipo: "image/png", estensione: "png" }
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { tipo: "image/jpeg", estensione: "jpg" }
  if (b.length >= 30 && b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return { tipo: "image/webp", estensione: "webp" }
  return null
}

const SOF = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf])

/** Larghezza e altezza dall'intestazione: PNG (IHDR), JPEG (primo SOF), WebP (VP8, VP8L, VP8X). */
export function dimensioni(b: Buffer, tipo: Tipo["tipo"]): { larghezza: number; altezza: number } | null {
  try {
    if (tipo === "image/png") {
      if (b.subarray(12, 16).toString("latin1") !== "IHDR") return null
      return { larghezza: b.readUInt32BE(16), altezza: b.readUInt32BE(20) }
    }
    if (tipo === "image/jpeg") {
      let i = 2
      while (i + 3 < b.length) {
        if (b[i] !== 0xff) return null
        const m = b[i + 1]
        if (m === 0xff) { i += 1; continue }
        if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue }
        if (m === 0xd9 || m === 0xda) return null
        const lunghezza = b.readUInt16BE(i + 2)
        if (SOF.has(m)) return i + 9 <= b.length ? { altezza: b.readUInt16BE(i + 5), larghezza: b.readUInt16BE(i + 7) } : null
        i += 2 + lunghezza
      }
      return null
    }
    const pezzo = b.subarray(12, 16).toString("latin1")
    if (pezzo === "VP8 ") return b[23] === 0x9d && b[24] === 0x01 && b[25] === 0x2a ? { larghezza: b.readUInt16LE(26) & 0x3fff, altezza: b.readUInt16LE(28) & 0x3fff } : null
    if (pezzo === "VP8L") {
      if (b[20] !== 0x2f) return null
      const bit = b.readUInt32LE(21)
      return { larghezza: (bit & 0x3fff) + 1, altezza: ((bit >>> 14) & 0x3fff) + 1 }
    }
    if (pezzo === "VP8X") return { larghezza: b.readUIntLE(24, 3) + 1, altezza: b.readUIntLE(27, 3) + 1 }
    return null
  } catch {
    return null
  }
}

/** Controlla la foto e la prepara per l'archivio: tipo, peso, misure, impronta e nome scelto dal server. */
export function leggiFoto(dati: z.infer<typeof DatiFoto>) {
  if (dati.contenuto.length > Math.ceil(MASSIMO_FOTO / 3) * 4) throw invalido(TROPPO_GRANDE)
  const byte = Buffer.from(dati.contenuto, "base64")
  if (!byte.length || byte.toString("base64") !== dati.contenuto) throw invalido(NON_LEGGIBILE)
  if (byte.length > MASSIMO_FOTO) throw invalido(TROPPO_GRANDE)
  const tipo = tipoFoto(byte)
  if (!tipo) throw invalido(SOLO_FOTO)
  const misure = dimensioni(byte, tipo.tipo)
  if (!misure || !misure.larghezza || !misure.altezza) throw invalido(NON_LEGGIBILE)
  if (misure.larghezza < LATO_MINIMO || misure.altezza < LATO_MINIMO) throw invalido(`Foto troppo piccola: almeno ${LATO_MINIMO} × ${LATO_MINIMO} pixel (questa è ${misure.larghezza} × ${misure.altezza})`)
  if (misure.larghezza > LATO_MASSIMO || misure.altezza > LATO_MASSIMO || misure.larghezza * misure.altezza > PIXEL_MASSIMI) throw invalido(`Foto troppo grande: al massimo ${LATO_MASSIMO} pixel per lato e 50 milioni in tutto (questa è ${misure.larghezza} × ${misure.altezza})`)
  const impronta = createHash("sha256").update(byte).digest("hex")
  return { ...tipo, ...misure, peso: byte.length, impronta, base64: dati.contenuto, nomeArchivio: `foto-${impronta.slice(0, 16)}.${tipo.estensione}` }
}

/** Una foto del registro si può proporre per la pulizia solo dopo il periodo di grazia. */
export const oltreGrazia = (creata: Date | string, adesso = Date.now()) => adesso - new Date(creata).getTime() > GRAZIA_ORE * 3_600_000
