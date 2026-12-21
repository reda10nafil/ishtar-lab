import { ErroreSorgente } from "../tipi"

/** Numero da un valore del negozio («12.50», 12.5, "1,234.00"); null se assente o non valido. */
export function numero(valore: unknown): number | null {
  if (typeof valore === "number") return Number.isFinite(valore) ? valore : null
  if (typeof valore !== "string" || !valore.trim()) return null
  const pulito = valore.trim().replace(/[^\d.,-]/g, "")
  if (!/\d/.test(pulito)) return null
  // Formato delle API («12.50»): letto così com'è.
  if (/^-?\d+(\.\d+)?$/.test(pulito)) return Number(pulito)
  // «1.234,50» (europeo) oppure «1,234.50» (inglese): conta l'ultimo separatore come decimale.
  const ultimo = Math.max(pulito.lastIndexOf("."), pulito.lastIndexOf(","))
  const normale = ultimo < 0 ? pulito : pulito.slice(0, ultimo).replace(/[.,]/g, "") + "." + pulito.slice(ultimo + 1)
  const n = Number(normale)
  return Number.isFinite(n) ? n : null
}

/** Intero non negativo per le scorte; null se assente. Le scorte negative del negozio diventano 0. */
export function scorte(valore: unknown): number | null {
  const n = numero(valore)
  if (n === null) return null
  return Math.max(0, Math.trunc(n))
}

/** Testo semplice, accorciato: i negozi possono mandare valori lunghissimi o non stringhe. */
export function testo(valore: unknown, massimo = 200): string {
  if (valore === null || valore === undefined) return ""
  const s = typeof valore === "string" ? valore : typeof valore === "number" || typeof valore === "boolean" ? String(valore) : ""
  return s.trim().slice(0, massimo)
}

/** Testo da HTML: tag tolti, entità di base tradotte. Non serve a rendere sicuro l'HTML, il pannello lo mostra come testo. */
export function testoDaHtml(valore: unknown, massimo = 20000): string {
  const s = testo(valore, massimo * 2)
  return s
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, massimo)
}

/** Email in minuscolo se ha una forma valida; null altrimenti (non si collega un cliente con un'email incerta). */
export function email(valore: unknown): string | null {
  const s = testo(valore, 320).toLowerCase()
  return /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z0-9-]{2,}$/i.test(s) ? s : null
}

/** Solo indirizzi foto http(s) senza credenziali. */
export function foto(valori: unknown[]): string[] {
  const elenco: string[] = []
  for (const v of valori) {
    if (typeof v !== "string") continue
    try {
      const u = new URL(v)
      if ((u.protocol === "https:" || u.protocol === "http:") && !u.username && !u.password && v.length <= 2048) elenco.push(v)
    } catch {
      /* indirizzo non valido: si ignora */
    }
    if (elenco.length >= 30) break
  }
  return elenco
}

/** Messaggio fisso per uno stato HTTP del negozio: mai il testo della risposta, che può contenere dati riservati. */
export function erroreHttp(status: number, nome: string): ErroreSorgente {
  if (status === 401 || status === 403) return new ErroreSorgente(`${nome} ha rifiutato l'accesso: controlla le chiavi e i permessi di lettura`)
  if (status === 404) return new ErroreSorgente(`${nome}: indirizzo dell'API non trovato`)
  if (status === 429) return new ErroreSorgente(`${nome}: troppe richieste, riprova tra qualche minuto`)
  return new ErroreSorgente(`${nome} ha risposto con errore ${status}`)
}

/** JSON di una risposta, o errore fisso se il corpo non è JSON. */
export async function json(risposta: Response, nome: string): Promise<unknown> {
  try {
    return await risposta.json()
  } catch {
    throw new ErroreSorgente(`${nome} ha risposto con dati non leggibili`)
  }
}
