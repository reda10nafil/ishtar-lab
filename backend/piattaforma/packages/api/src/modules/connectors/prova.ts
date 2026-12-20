import type { Servizio, Token, Valori } from "./catalogo"
import { leggiHttpsPubblico } from './rete-pubblica'

export type EsitoProva = { ok: true; account?: string } | { ok: false; errore: string }

const ATTESA_MS = 10_000

/**
 * Prova un collegamento con una lettura reale sul servizio.
 * I messaggi sono fissi: testo e URL delle risposte non vengono mai riportati, perché possono contenere segreti.
 */
export async function eseguiProva(
  servizio: Servizio,
  valori: Valori,
  token?: Token,
  fetchFn: typeof fetch = fetch
): Promise<EsitoProva> {
  if (servizio.provaPersonalizzata) {
    try {
      return await servizio.provaPersonalizzata(valori)
    } catch {
      return { ok: false, errore: "Service unreachable" }
    }
  }
  if (!servizio.prova) return { ok: false, errore: "This service has no connection test" }
  let richiesta: ReturnType<NonNullable<Servizio['prova']>>

  let risposta: Response
  try {
    richiesta = servizio.prova(valori, token)
    const corpo = richiesta.json !== undefined ? JSON.stringify(richiesta.json) : richiesta.corpo
    risposta = servizio.id === 'woocommerce' ? await leggiHttpsPubblico(richiesta.url, richiesta.headers) : await fetchFn(richiesta.url, {
      method: corpo !== undefined ? "POST" : "GET",
      headers: richiesta.json !== undefined ? { "content-type": "application/json", ...richiesta.headers } : richiesta.headers,
      body: corpo,
      signal: AbortSignal.timeout(ATTESA_MS),
      redirect: "error",
    })
  } catch {
    return { ok: false, errore: "Service unreachable" }
  }

  if (richiesta.interpreta) {
    let dati: unknown
    try {
      dati = await risposta.clone().json()
    } catch {
      dati = undefined
    }
    const speciale = richiesta.interpreta(risposta.status, dati)
    if (speciale) return speciale
  }
  if (risposta.status === 401 || risposta.status === 403) return { ok: false, errore: "Credentials rejected by the service" }
  if (risposta.status === 429) return { ok: false, errore: "Too many requests: try again shortly" }
  if (!risposta.ok) return { ok: false, errore: `The service responded with error ${risposta.status}` }

  let dati: unknown
  try {
    dati = await risposta.json()
  } catch {
    dati = undefined
  }
  let account: string | undefined
  try {
    account = richiesta.account?.(dati)
  } catch {
    account = undefined
  }
  return account ? { ok: true, account } : { ok: true }
}
