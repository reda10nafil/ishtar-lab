import { z } from "@medusajs/framework/zod"
import { invalido } from "../../../utili"

/**
 * File della ricevuta di una spesa: regole senza database né archivio (test in __tests__/ricevute.unit.spec.ts).
 * Il tipo si legge dai primi byte, mai dal nome o da quello che dichiara il browser. Il file sta nell'archivio sotto
 * CARTELLA_RICEVUTE, che infra/prepara-archivio.mjs tiene fuori dalla lettura pubblica: si apre solo dalla rotta protetta.
 */
export const CARTELLA_RICEVUTE = "ricevute"
export const MASSIMO_RICEVUTA = 10 * 1024 * 1024
/** Lo stesso limite nel JSON: base64 occupa quattro byte ogni tre, più il nome e le virgolette. */
export const LIMITE_RICHIESTA = "15mb"

const TIPI = [
  { tipo: "application/pdf", estensione: "pdf", riconosce: (b: Buffer) => b.subarray(0, 5).toString("latin1") === "%PDF-" },
  { tipo: "image/jpeg", estensione: "jpg", riconosce: (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { tipo: "image/png", estensione: "png", riconosce: (b: Buffer) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { tipo: "image/webp", estensione: "webp", riconosce: (b: Buffer) => b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP" },
] as const

export const DatiRicevuta = z.object({
  nome: z.string({ error: "The file has no name" }).trim().min(1, "The file has no name").max(255, "That file name is too long"),
  contenuto: z.string({ error: "Choose a file" }).min(1, "Choose a file"),
})

/** Solo l'ultima parte del nome, senza caratteri di controllo; l'estensione è quella del tipo riconosciuto. */
export function nomeRicevuta(nome: string, estensione: string): string {
  const base = (nome.split(/[\\/]/).pop() ?? "")
    .replace(/[\u0000-\u001f\u007f"<>|:*?]/g, "")
    .replace(/\.[A-Za-z0-9]{1,5}$/, "")
    .replace(/^[.\s]+/, "")
    .trim()
    .slice(0, 100)
  return `${base || "receipt"}.${estensione}`
}

export function leggiRicevuta(dati: z.infer<typeof DatiRicevuta>) {
  // Prima della decodifica: quattro caratteri valgono tre byte.
  if (dati.contenuto.length > Math.ceil(MASSIMO_RICEVUTA / 3) * 4) throw invalido("The file is too large: 10 MB at most")
  const contenuto = Buffer.from(dati.contenuto, "base64")
  if (!contenuto.length || contenuto.toString("base64") !== dati.contenuto) throw invalido("The file could not be read")
  if (contenuto.length > MASSIMO_RICEVUTA) throw invalido("The file is too large: 10 MB at most")
  const trovato = TIPI.find((t) => t.riconosce(contenuto))
  if (!trovato) throw invalido("Only PDF, JPG, PNG and WebP files")
  return { nome: nomeRicevuta(dati.nome, trovato.estensione), tipo: trovato.tipo, estensione: trovato.estensione, byte: contenuto.length, base64: dati.contenuto }
}

/** Intestazioni della lettura: mai in cache, tipo salvato da noi, nome in UTF-8. */
export const intestazioniRicevuta = (file: { nome: string; tipo: string }) => ({
  "Content-Type": file.tipo,
  "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(file.nome)}`,
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
})
