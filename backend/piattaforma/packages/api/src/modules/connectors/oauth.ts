import crypto from "node:crypto"
import type { Servizio, Token, Valori } from "./catalogo"

const ATTESA_MS = 15_000
const SHOPIFY = /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/

/** PKCE S256. TikTok desktop vuole la challenge in esadecimale invece che base64url. */
export function creaPkce(esadecimale = false): { verifier: string; challenge: string } {
  const verifier = crypto.randomBytes(48).toString("base64url")
  const challenge = crypto.createHash("sha256").update(verifier).digest(esadecimale ? "hex" : "base64url")
  return { verifier, challenge }
}

export function creaStato(): string {
  return crypto.randomBytes(32).toString("base64url")
}

/** Lo stato si conserva solo come impronta: chi legge il database non può riusarlo. */
export function improntaStato(stato: string): string {
  return crypto.createHash("sha256").update(stato).digest("hex")
}

/** Indirizzo del servizio con il dominio del negozio al posto di {shop} (solo domini Shopify validi). */
export function indirizzoServizio(modello: string, valori: Valori = {}): string {
  if (!modello.includes("{shop}")) return modello
  if (!SHOPIFY.test(valori.shop ?? "")) throw new Error("Dominio del negozio non valido")
  return modello.replace("{shop}", valori.shop)
}

type DatiAutorizzazione = { clientId: string; redirectUri: string; state: string; challenge: string; valori?: Valori }

export function urlAutorizzazione(servizio: Servizio, dati: DatiAutorizzazione): string {
  const oauth = servizio.oauth
  if (!oauth) throw new Error(`${servizio.id} does not use sign-in`)
  const url = new URL(indirizzoServizio(oauth.autorizzazione, dati.valori))
  url.searchParams.set(oauth.parametroClient ?? "client_id", dati.clientId)
  url.searchParams.set("redirect_uri", dati.redirectUri)
  url.searchParams.set("response_type", "code")
  url.searchParams.set("state", dati.state)
  url.searchParams.set("scope", oauth.ambiti.join(oauth.separatoreAmbiti ?? " "))
  if (oauth.pkce) {
    url.searchParams.set("code_challenge", dati.challenge)
    url.searchParams.set("code_challenge_method", "S256")
  }
  for (const [k, v] of Object.entries(oauth.extra ?? {})) url.searchParams.set(k, v)
  return url.toString()
}

/**
 * Controllo del ritorno dal login di Shopify: firma HMAC-SHA256 dei parametri con il client secret, confrontata in tempo
 * costante, e dominio uguale a quello inserito. Restituisce il motivo del rifiuto o null.
 */
export function controllaRitornoShopify(parametri: Record<string, unknown>, clientSecret: string, shopAtteso: string): string | null {
  const firma = typeof parametri.hmac === "string" ? parametri.hmac : ""
  if (!/^[a-f0-9]{64}$/i.test(firma)) return "firma mancante"
  if (parametri.shop !== shopAtteso || !SHOPIFY.test(shopAtteso)) return "negozio diverso"
  const messaggio = Object.keys(parametri)
    .filter((k) => k !== "hmac" && k !== "signature")
    .sort()
    .map((k) => `${k}=${Array.isArray(parametri[k]) ? (parametri[k] as unknown[]).join(",") : String(parametri[k])}`)
    .join("&")
  const attesa = crypto.createHmac("sha256", clientSecret).update(messaggio).digest()
  const ricevuta = Buffer.from(firma, "hex")
  return ricevuta.length === attesa.length && crypto.timingSafeEqual(ricevuta, attesa) ? null : "firma non valida"
}

async function richiediToken(servizio: Servizio, clientId: string, clientSecret: string, campi: Record<string, string>, fetchFn: typeof fetch, valori?: Valori): Promise<Token> {
  const oauth = servizio.oauth!
  const dati: Record<string, string> = { ...campi }
  const headers: Record<string, string> = { accept: "application/json" }
  if (oauth.autenticazioneBasic) {
    headers.authorization = `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`
    if (!dati.client_id && oauth.parametroClient) dati[oauth.parametroClient] = clientId
  } else {
    dati[oauth.parametroClient ?? "client_id"] = clientId
    dati.client_secret = clientSecret
  }
  headers["content-type"] = oauth.corpoJson ? "application/json" : "application/x-www-form-urlencoded"
  const corpo = oauth.corpoJson ? JSON.stringify(dati) : new URLSearchParams(dati)
  const risposta = await fetchFn(indirizzoServizio(oauth.token, valori), {
    method: "POST",
    headers,
    body: corpo,
    redirect: "error",
    signal: AbortSignal.timeout(ATTESA_MS),
  })
  // Il corpo non si riporta mai nell'errore: può contenere dati riservati.
  if (!risposta.ok) throw new Error(`Token exchange refused (HTTP ${risposta.status})`)
  const letti = (await risposta.json()) as Record<string, unknown>
  // Instagram restituisce i dati anche dentro data[]: si legge anche quella forma.
  const piatti = (Array.isArray(letti.data) && letti.data[0] && typeof letti.data[0] === "object" ? letti.data[0] : letti) as Record<string, unknown>
  const accesso = piatti.access_token as string | undefined
  if (!accesso) throw new Error("The service did not return a token")
  const durata = Number(piatti.expires_in)
  return {
    access_token: accesso,
    refresh_token: piatti.refresh_token as string | undefined,
    scope: typeof piatti.scope === "string" ? piatti.scope : undefined,
    expires_at: Number.isFinite(durata) && durata > 0 ? Date.now() + durata * 1000 : undefined,
  }
}

type DatiScambio = { clientId: string; clientSecret: string; code: string; redirectUri: string; verifier?: string; valori?: Valori }

export async function scambiaCodice(servizio: Servizio, dati: DatiScambio, fetchFn: typeof fetch = fetch): Promise<Token> {
  const campi: Record<string, string> = { grant_type: "authorization_code", code: dati.code, redirect_uri: dati.redirectUri, ...(servizio.oauth?.extraToken ?? {}) }
  if (servizio.oauth?.pkce && dati.verifier) campi.code_verifier = dati.verifier
  const token = await richiediToken(servizio, dati.clientId, dati.clientSecret, campi, fetchFn, dati.valori)
  if (servizio.oauth?.scambioLungaDurata !== "instagram") return token

  // Il token Instagram iniziale dura un'ora: si converte subito in quello a lunga durata.
  const url = new URL("https://graph.instagram.com/access_token")
  url.searchParams.set("grant_type", "ig_exchange_token")
  url.searchParams.set("client_secret", dati.clientSecret)
  url.searchParams.set("access_token", token.access_token)
  const risposta = await fetchFn(url, { signal: AbortSignal.timeout(ATTESA_MS) })
  if (!risposta.ok) throw new Error(`Token conversion refused (HTTP ${risposta.status})`)
  const lungo = (await risposta.json()) as { access_token: string; expires_in?: number }
  return {
    ...token,
    access_token: lungo.access_token,
    expires_at: lungo.expires_in ? Date.now() + lungo.expires_in * 1000 : undefined,
  }
}

export async function rinnovaToken(servizio: Servizio, clientId: string, clientSecret: string, token: Token, fetchFn: typeof fetch = fetch, valori?: Valori): Promise<Token> {
  if (servizio.oauth?.scambioLungaDurata === "instagram") {
    const url = new URL("https://graph.instagram.com/refresh_access_token")
    url.searchParams.set("grant_type", "ig_refresh_token")
    url.searchParams.set("access_token", token.access_token)
    const risposta = await fetchFn(url, { signal: AbortSignal.timeout(ATTESA_MS) })
    if (!risposta.ok) throw new Error(`Renewal refused (HTTP ${risposta.status})`)
    const nuovo = (await risposta.json()) as { access_token: string; expires_in?: number }
    return { ...token, access_token: nuovo.access_token, expires_at: nuovo.expires_in ? Date.now() + nuovo.expires_in * 1000 : undefined }
  }
  if (!token.refresh_token) throw new Error("No refresh token available")
  const nuovo = await richiediToken(servizio, clientId, clientSecret, { grant_type: "refresh_token", refresh_token: token.refresh_token }, fetchFn, valori)
  return { ...nuovo, refresh_token: nuovo.refresh_token ?? token.refresh_token }
}
