import { richiestaHttpsPubblica, type Lettore } from "../../connectors/rete-pubblica"
import type { ClienteEsterno, Letti, OrdineEsterno, ProdottoEsterno, Sorgente, TipoImport, VarianteEsterna } from "../tipi"
import { ErroreSorgente } from "../tipi"
import { email, erroreHttp, foto, json, numero, scorte, testo, testoDaHtml } from "./comune"

const NOME = "Il sito"

export const AUTENTICAZIONI = ["nessuna", "header", "bearer", "basic", "oauth2"] as const
export const PAGINAZIONI = ["nessuna", "pagina", "offset", "cursore"] as const

export type ValoriPersonalizzata = Record<string, string | undefined>

/** Percorsi dei campi da leggere: si prova ogni nome dell'elenco finché uno ha un valore. */
const PREDEFINITI = {
  prodotti: {
    id: ["id", "_id", "uuid", "code"],
    titolo: ["name", "title", "nome", "titolo"],
    descrizione: ["description", "descrizione", "body_html", "body"],
    stato: ["status", "stato", "state"],
    categoria: ["category.name", "category", "categoria", "product_type", "type"],
    foto: ["images", "photos", "foto", "immagini", "image"],
    varianti: ["variants", "variations", "varianti"],
    prezzo: ["price", "prezzo", "regular_price", "price.amount"],
    sku: ["sku", "codice", "code"],
    scorte: ["stock", "stock_quantity", "quantity", "inventory_quantity", "qty", "scorte", "giacenza"],
    opzioni: ["options", "attributes", "opzioni", "selected_options"],
  },
  clienti: {
    id: ["id", "_id", "uuid"],
    email: ["email", "email_address", "mail"],
    nome: ["first_name", "firstName", "nome", "name"],
    cognome: ["last_name", "lastName", "cognome", "surname"],
    telefono: ["phone", "telefono", "phone_number", "billing.phone"],
    newsletter: ["newsletter", "accepts_marketing", "marketing"],
  },
  ordini: {
    id: ["id", "_id", "uuid"],
    numero: ["number", "order_number", "numero", "name", "id"],
    data: ["created_at", "date_created", "createdAt", "date", "data"],
    stato: ["status", "stato", "financial_status"],
    valuta: ["currency", "valuta", "currency_code"],
    totale: ["total", "total_price", "totale", "amount", "total.amount"],
    email: ["email", "customer.email", "billing.email"],
    cliente_id: ["customer_id", "customer.id", "cliente_id"],
    righe: ["line_items", "items", "righe", "lines"],
    riga_sku: ["sku", "codice"],
    riga_titolo: ["name", "title", "titolo", "nome"],
    riga_quantita: ["quantity", "qty", "quantita"],
    riga_prezzo: ["price", "unit_price", "prezzo"],
  },
} as const

type Mappa = { [T in TipoImport]: Record<string, readonly string[]> }

/** Nomi inglesi frequenti dell'elenco nella risposta. */
const INGLESE: Record<TipoImport, string[]> = { prodotti: ["products"], clienti: ["customers", "users"], ordini: ["orders", "carts"] }

/** Primo campo della risposta che è un elenco (per API che lo chiamano in modo proprio). */
function primoElenco(dati: unknown): unknown[] | undefined {
  if (!dati || typeof dati !== "object" || Array.isArray(dati)) return undefined
  return Object.values(dati as Record<string, unknown>).find(Array.isArray) as unknown[] | undefined
}

const PERCORSO_CAMPO = /^[A-Za-z0-9_-]{1,80}(\.[A-Za-z0-9_-]{1,80}){0,5}$/

/** Mappatura scritta dall'utente (JSON) unita a quella predefinita. Errore con il motivo se non è valida. */
export function leggiMappatura(testoJson: string | undefined): Mappa {
  const mappa: Mappa = JSON.parse(JSON.stringify(PREDEFINITI))
  if (!testoJson?.trim()) return mappa
  let dati: unknown
  try {
    dati = JSON.parse(testoJson)
  } catch {
    throw new ErroreSorgente("Mappatura dei campi: il testo non è JSON valido")
  }
  if (!dati || typeof dati !== "object" || Array.isArray(dati)) throw new ErroreSorgente("Mappatura dei campi: serve un oggetto JSON")
  for (const [tipo, campi] of Object.entries(dati as Record<string, unknown>)) {
    if (!(tipo in mappa)) throw new ErroreSorgente(`Mappatura dei campi: «${tipo}» non è prodotti, clienti o ordini`)
    if (!campi || typeof campi !== "object" || Array.isArray(campi)) throw new ErroreSorgente(`Mappatura di ${tipo}: serve un oggetto`)
    const noti = mappa[tipo as TipoImport]
    for (const [campo, percorso] of Object.entries(campi as Record<string, unknown>)) {
      if (!(campo in noti)) throw new ErroreSorgente(`Mappatura di ${tipo}: campo «${campo}» sconosciuto`)
      if (typeof percorso !== "string" || !PERCORSO_CAMPO.test(percorso)) {
        throw new ErroreSorgente(`Mappatura di ${tipo}.${campo}: scrivi il nome del campo, per esempio «name» o «price.amount»`)
      }
      noti[campo] = [percorso]
    }
  }
  return mappa
}

function valoreA(oggetto: unknown, percorso: string): unknown {
  let corrente: any = oggetto
  for (const parte of percorso.split(".")) {
    if (corrente === null || typeof corrente !== "object") return undefined
    corrente = corrente[parte]
  }
  return corrente
}

function primo(oggetto: unknown, percorsi: readonly string[]): unknown {
  for (const p of percorsi) {
    const v = valoreA(oggetto, p)
    if (v !== undefined && v !== null && v !== "") return v
  }
  return undefined
}

/** Nomi dei campi del primo elemento (fino a due livelli), per aiutare a scrivere la mappatura. Solo nomi, nessun valore. */
export function campiTrovati(elemento: unknown): string[] {
  const nomi: string[] = []
  const visita = (valore: unknown, prefisso: string, livello: number) => {
    if (!valore || typeof valore !== "object" || Array.isArray(valore)) return
    for (const [k, v] of Object.entries(valore as Record<string, unknown>).slice(0, 80)) {
      const nome = prefisso ? `${prefisso}.${k}` : k
      nomi.push(Array.isArray(v) ? `${nome}[]` : nome)
      if (livello < 1) visita(v, nome, livello + 1)
    }
  }
  visita(elemento, "", 0)
  return nomi.slice(0, 150)
}

/** Percorso relativo all'indirizzo base: niente schema, host, «..» o doppie barre. */
export function percorsoSicuro(percorso: string | undefined): { percorso: string; parametri: Record<string, string> } | null {
  const s = (percorso ?? "").trim()
  if (!s) return null
  if (!/^\/[A-Za-z0-9_\-./]*(\?[A-Za-z0-9_\-.=&%]*)?$/.test(s) || s.includes("//") || s.split(/[/?]/).includes("..")) {
    throw new ErroreSorgente("I percorsi iniziano con «/» e restano sul sito, per esempio /products")
  }
  const [solo, query = ""] = s.split("?")
  return { percorso: solo, parametri: Object.fromEntries(new URLSearchParams(query)) }
}

const HEADER_VIETATI = new Set(["host", "content-length", "connection", "transfer-encoding", "cookie", "origin", "referer"])

/** Controlli dei valori prima di salvare il connettore. Restituisce il primo problema o null. */
export function validaPersonalizzata(v: ValoriPersonalizzata): string | null {
  const aut = v.autenticazione || "header"
  if (!(AUTENTICAZIONI as readonly string[]).includes(aut)) return "Scegli un tipo di autenticazione valido"
  if (v.paginazione && !(PAGINAZIONI as readonly string[]).includes(v.paginazione)) return "Scegli un tipo di paginazione valido"
  if (aut === "header" && v.nome_header && (!/^[A-Za-z0-9-]{1,60}$/.test(v.nome_header) || HEADER_VIETATI.has(v.nome_header.toLowerCase()))) {
    return "Nome dell'intestazione non valido, per esempio X-API-Key"
  }
  if (["header", "bearer", "basic"].includes(aut) && !v.chiave) return "Inserisci la chiave o la password dell'API"
  if (aut === "basic" && !v.utente) return "Inserisci il nome utente dell'API"
  if (aut === "oauth2" && (!v.token_url || !v.client_id || !v.client_secret)) return "Per OAuth2 servono indirizzo del token, client id e client secret"
  if (v.dimensione_pagina && !/^\d{1,3}$/.test(v.dimensione_pagina)) return "Elementi per pagina: un numero da 1 a 250"
  try {
    for (const p of [v.percorso_prodotti, v.percorso_clienti, v.percorso_ordini]) percorsoSicuro(p)
    if (![v.percorso_prodotti, v.percorso_clienti, v.percorso_ordini].some((p) => p?.trim())) return "Indica almeno un percorso: prodotti, clienti o ordini"
    leggiMappatura(v.mappatura)
  } catch (errore) {
    return errore instanceof ErroreSorgente ? errore.message : "Configurazione non valida"
  }
  return null
}

/**
 * Lettura in sola lettura dalle API REST di un e-commerce privato, configurata dall'utente: indirizzo base, tipo di
 * autenticazione, percorsi, paginazione e mappatura dei campi. Tutte le chiamate passano da `richiestaHttpsPubblica`;
 * i link «pagina successiva» si seguono solo se restano sullo stesso sito e sotto lo stesso percorso base.
 */
export function sorgentePersonalizzata(valori: ValoriPersonalizzata, lettore: Lettore = richiestaHttpsPubblica): Sorgente & {
  campione(tipo: TipoImport): Promise<string[]>
} {
  const base = new URL(valori.base ?? "")
  const radice = base.pathname.replace(/\/+$/, "")
  const mappa = leggiMappatura(valori.mappatura)
  const aut = valori.autenticazione || "header"
  const paginazione = valori.paginazione || "nessuna"
  const dimensione = Math.min(250, Math.max(1, Number(valori.dimensione_pagina) || 100))
  let tokenOAuth: string | null = null

  async function intestazioni(): Promise<Record<string, string>> {
    const h: Record<string, string> = { accept: "application/json" }
    if (aut === "header") h[valori.nome_header || "X-API-Key"] = valori.chiave ?? ""
    if (aut === "bearer") h.authorization = `Bearer ${valori.chiave ?? ""}`
    if (aut === "basic") h.authorization = `Basic ${Buffer.from(`${valori.utente ?? ""}:${valori.chiave ?? ""}`).toString("base64")}`
    if (aut === "oauth2") h.authorization = `Bearer ${await token()}`
    return h
  }

  async function token(): Promise<string> {
    if (tokenOAuth) return tokenOAuth
    const corpo = new URLSearchParams({ grant_type: "client_credentials", client_id: valori.client_id ?? "", client_secret: valori.client_secret ?? "" })
    if (valori.ambiti) corpo.set("scope", valori.ambiti)
    let risposta: Response
    try {
      risposta = await lettore(valori.token_url ?? "", {
        metodo: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
        corpo: corpo.toString(),
      })
    } catch {
      throw new ErroreSorgente("Indirizzo del token non raggiungibile: serve un indirizzo HTTPS pubblico")
    }
    if (!risposta.ok) throw new ErroreSorgente(`Token OAuth rifiutato (errore ${risposta.status}): controlla client id, secret e ambiti`)
    const dati = (await json(risposta, NOME)) as { access_token?: unknown }
    if (typeof dati?.access_token !== "string" || !dati.access_token) throw new ErroreSorgente("Il sito non ha restituito un token OAuth")
    tokenOAuth = dati.access_token
    return tokenOAuth
  }

  function indirizzo(percorso: string): string {
    const url = new URL(base.origin)
    url.pathname = `${radice}${percorso}`
    return url.toString()
  }

  /** Link «successivo» accettato solo sullo stesso sito e sotto il percorso base. */
  function successivoSicuro(valore: unknown): { url: string; parametri: Record<string, string> } | null {
    if (typeof valore !== "string" || !valore) return null
    let u: URL
    try {
      u = new URL(valore, base)
    } catch {
      return null
    }
    if (u.origin !== base.origin || !u.pathname.startsWith(radice || "/") || u.username || u.password) return null
    const parametri = Object.fromEntries(u.searchParams)
    u.search = ""
    u.hash = ""
    return { url: u.toString(), parametri }
  }

  function linkSuccessivo(intestazione: string | null): string | null {
    for (const parte of (intestazione ?? "").split(",")) {
      const m = parte.match(/<([^>]+)>\s*;\s*rel="?next"?/i)
      if (m) return m[1]
    }
    return null
  }

  async function elenco(tipo: TipoImport, limite: number): Promise<{ righe: unknown[]; troncato: boolean; avvisi: string[] }> {
    const chiave = `percorso_${tipo}` as const
    const sicuro = percorsoSicuro(valori[chiave])
    if (!sicuro) return { righe: [], troncato: false, avvisi: [] }
    const avvisi: string[] = []
    const righe: unknown[] = []
    let url = indirizzo(sicuro.percorso)
    let parametriFissi: Record<string, string> = sicuro.parametri
    for (let n = 0; n < 1000; n++) {
      const parametri: Record<string, string | number> = { ...parametriFissi }
      if (paginazione === "pagina") Object.assign(parametri, { [valori.parametro_pagina || "page"]: n + 1, [valori.parametro_dimensione || "per_page"]: dimensione })
      if (paginazione === "offset") Object.assign(parametri, { [valori.parametro_pagina || "offset"]: n * dimensione, [valori.parametro_dimensione || "limit"]: dimensione })
      let risposta: Response
      try {
        risposta = await lettore(url, { headers: await intestazioni(), parametri, limite: 8 * 1024 * 1024 })
      } catch (errore) {
        if (errore instanceof ErroreSorgente) throw errore
        throw new ErroreSorgente(`${NOME} non è raggiungibile: serve un indirizzo HTTPS pubblico`)
      }
      if (!risposta.ok) throw erroreHttp(risposta.status, NOME)
      const dati = await json(risposta, NOME)
      const lista = valori.elenco?.trim() ? valoreA(dati, valori.elenco.trim()) : Array.isArray(dati) ? dati : (primo(dati, ["data", "items", "results", tipo, ...INGLESE[tipo]]) ?? primoElenco(dati))
      if (!Array.isArray(lista)) throw new ErroreSorgente(`${NOME}: nella risposta di ${tipo} non trovo l'elenco; indica il campo in «Campo con l'elenco»`)
      righe.push(...lista)
      if (righe.length >= limite) return { righe: righe.slice(0, limite), troncato: true, avvisi }
      if (paginazione === "nessuna" || !lista.length) break
      if (paginazione === "cursore") {
        const prossimo = primo(dati, valori.percorso_successivo ? [valori.percorso_successivo] : ["next", "links.next", "meta.next", "next_page_url", "pagination.next"]) ?? linkSuccessivo(risposta.headers.get("link"))
        if (!prossimo) break
        const sicuroProssimo = successivoSicuro(prossimo)
        if (!sicuroProssimo) {
          avvisi.push(`${tipo}: il link alla pagina successiva porta fuori dal sito ed è stato ignorato`)
          break
        }
        url = sicuroProssimo.url
        parametriFissi = sicuroProssimo.parametri
        continue
      }
      if (lista.length < dimensione) break
    }
    return { righe, troncato: false, avvisi }
  }

  const m = mappa
  function opzioni(valore: unknown): Record<string, string> {
    if (Array.isArray(valore)) {
      return Object.fromEntries(
        valore.map((o: any) => [testo(o?.name ?? o?.nome, 80), testo(o?.value ?? o?.option ?? o?.valore, 100)]).filter(([a, b]) => a && b)
      )
    }
    if (valore && typeof valore === "object") {
      return Object.fromEntries(Object.entries(valore as Record<string, unknown>).map(([k, v]) => [testo(k, 80), testo(v, 100)]).filter(([a, b]) => a && b))
    }
    return {}
  }
  const elencoFoto = (valore: unknown) =>
    foto((Array.isArray(valore) ? valore : valore ? [valore] : []).map((f: any) => (typeof f === "string" ? f : f?.url ?? f?.src)))

  function variante(v: unknown, prodotto: unknown, indice: number): VarianteEsterna {
    return {
      id: testo(primo(v, m.prodotti.id), 120) || `${testo(primo(prodotto, m.prodotti.id), 120)}-${indice + 1}`,
      sku: testo(primo(v, m.prodotti.sku), 80) || null,
      opzioni: opzioni(primo(v, m.prodotti.opzioni)),
      prezzo: numero(primo(v, m.prodotti.prezzo) ?? primo(prodotto, m.prodotti.prezzo)),
      scorte: scorte(primo(v, m.prodotti.scorte)),
    }
  }

  return {
    fonte: `api_personalizzata:${base.host}`,

    async campione(tipo) {
      const { righe } = await elenco(tipo, 1)
      return campiTrovati(righe[0])
    },

    async prodotti(limite) {
      const { righe, troncato, avvisi } = await elenco("prodotti", limite)
      const elementi = righe.map((p, i): ProdottoEsterno => {
        const id = testo(primo(p, m.prodotti.id), 120) || `riga-${i + 1}`
        const grezze = primo(p, m.prodotti.varianti)
        const varianti = Array.isArray(grezze) && grezze.length ? grezze.slice(0, 100).map((v, j) => variante(v, p, j)) : [variante(p, p, 0)]
        const stato = testo(primo(p, m.prodotti.stato), 40).toLowerCase()
        return {
          id,
          titolo: testo(primo(p, m.prodotti.titolo)) || `Prodotto ${id}`,
          descrizione: testoDaHtml(primo(p, m.prodotti.descrizione)),
          stato: /archiv|delet|trash/.test(stato) ? "archiviato" : /draft|bozza|hidden|inactive|disabled|pending/.test(stato) ? "bozza" : "attivo",
          categoria: testo(primo(p, m.prodotti.categoria), 150) || null,
          foto: elencoFoto(primo(p, m.prodotti.foto)),
          varianti,
        }
      })
      return { elementi, troncato, avvisi } satisfies Letti<ProdottoEsterno>
    },

    async clienti(limite) {
      const { righe, troncato, avvisi } = await elenco("clienti", limite)
      const elementi = righe.map((c, i): ClienteEsterno => {
        const consenso = primo(c, m.clienti.newsletter)
        return {
          id: testo(primo(c, m.clienti.id), 120) || `riga-${i + 1}`,
          email: email(primo(c, m.clienti.email)),
          nome: testo(primo(c, m.clienti.nome), 100),
          cognome: testo(primo(c, m.clienti.cognome), 100),
          telefono: testo(primo(c, m.clienti.telefono), 40) || null,
          newsletter: typeof consenso === "boolean" ? consenso : null,
        }
      })
      return { elementi, troncato, avvisi }
    },

    async ordini(limite) {
      const { righe, troncato, avvisi } = await elenco("ordini", limite)
      const elementi = righe.map((o, i): OrdineEsterno => {
        const id = testo(primo(o, m.ordini.id), 120) || `riga-${i + 1}`
        const righeOrdine = primo(o, m.ordini.righe)
        return {
          id,
          numero: testo(primo(o, m.ordini.numero), 40) || id,
          data: testo(primo(o, m.ordini.data), 40) || null,
          stato: testo(primo(o, m.ordini.stato), 40) || "sconosciuto",
          valuta: testo(primo(o, m.ordini.valuta), 3).toUpperCase() || "EUR",
          totale: numero(primo(o, m.ordini.totale)) ?? 0,
          email: email(primo(o, m.ordini.email)),
          cliente_id: testo(primo(o, m.ordini.cliente_id), 120) || null,
          righe: (Array.isArray(righeOrdine) ? righeOrdine : []).slice(0, 200).map((r) => ({
            sku: testo(primo(r, m.ordini.riga_sku), 80) || null,
            titolo: testo(primo(r, m.ordini.riga_titolo)) || "Articolo",
            quantita: Math.max(0, Math.trunc(numero(primo(r, m.ordini.riga_quantita)) ?? 0)),
            prezzo: numero(primo(r, m.ordini.riga_prezzo)) ?? 0,
          })),
        }
      })
      return { elementi, troncato, avvisi }
    },
  }
}
