import crypto from "node:crypto"
import ConnectorsModuleService, { appDaAmbiente, indirizzoRitorno, modoAccesso } from "../service"
import { trovaServizio } from "../catalogo"
import { cifra, decifra } from "../crypto"
import { controllaRitornoShopify, creaPkce, scambiaCodice, urlAutorizzazione } from "../oauth"
import { eseguiProva } from "../prova"

const CHIAVE = "ab".repeat(32)
const servizio = (id: string) => trovaServizio(id)!

/** Il servizio vero con il database sostituito da elenchi in memoria. */
function finto() {
  const conti: any[] = []
  const app: any[] = []
  const stati: any[] = []
  let n = 0
  const io: any = Object.assign(Object.create(ConnectorsModuleService.prototype), {
    listConnectorAccounts: async (f: any) => conti.filter((c) => !f?.provider || c.provider === f.provider),
    createConnectorAccounts: async (d: any) => { const r = { id: `c${++n}`, ...d }; conti.push(r); return r },
    updateConnectorAccounts: async (d: any) => { Object.assign(conti.find((c) => c.id === d.id), d) },
    deleteConnectorAccounts: async (id: string) => { conti.splice(conti.findIndex((c) => c.id === id), 1) },
    listConnectorApps: async (f: any) => app.filter((a) => !f?.provider || a.provider === f.provider),
    createConnectorApps: async (d: any) => { const r = { id: `a${++n}`, ...d }; app.push(r); return r },
    updateConnectorApps: async (d: any) => { Object.assign(app.find((a) => a.id === d.id), d) },
    deleteConnectorApps: async (id: string) => { app.splice(app.findIndex((a) => a.id === id), 1) },
    listOauthStates: async (f: any) =>
      stati.filter((st) => (!f?.state_hash || st.state_hash === f.state_hash) && (!f?.expires_at || new Date(st.expires_at) < f.expires_at.$lt)),
    createOauthStates: async (d: any) => { const r = { id: `s${++n}`, ...d }; stati.push(r); return r },
    deleteOauthStates: async (ids: string | string[]) => { for (const id of [ids].flat()) { const i = stati.findIndex((st) => st.id === id); if (i >= 0) stati.splice(i, 1) } },
  })
  return { io, conti, app, stati }
}
const leggi = (secret: string) => JSON.parse(decifra(secret, CHIAVE))

describe("modi di accesso e indirizzo di ritorno", () => {
  const prima = { ...process.env }
  afterEach(() => { process.env = { ...prima } })

  it("su questo PC: Shopify col token automatico, Meta solo online, Google con il login", () => {
    process.env.PUBLIC_BACKEND_URL = "http://127.0.0.1:9273"
    expect(modoAccesso(servizio("shopify"))).toBe("automatico")
    expect(modoAccesso(servizio("instagram"))).toBe("solo_online")
    expect(modoAccesso(servizio("linkedin"))).toBe("solo_online")
    expect(modoAccesso(servizio("google"))).toBe("login")
    expect(modoAccesso(servizio("x"))).toBe("login")
    expect(modoAccesso(servizio("woocommerce"))).toBe("chiave")
  })

  it("online in HTTPS il login si accende anche per Shopify e Meta", () => {
    process.env.PUBLIC_BACKEND_URL = "https://ishtar.example.com"
    expect(modoAccesso(servizio("shopify"))).toBe("login")
    expect(modoAccesso(servizio("instagram"))).toBe("login")
  })

  it("registra localhost per i fornitori che in locale accettano solo quello", () => {
    process.env.PUBLIC_BACKEND_URL = "http://127.0.0.1:9273"
    expect(indirizzoRitorno(servizio("pinterest"))).toBe("http://localhost:9273/connectors/oauth/callback")
    expect(indirizzoRitorno(servizio("fatture-in-cloud"))).toBe("http://localhost:9273/connectors/oauth/callback")
    expect(indirizzoRitorno(servizio("x"))).toBe("http://127.0.0.1:9273/connectors/oauth/callback")
    process.env.PUBLIC_BACKEND_URL = "https://ishtar.example.com"
    expect(indirizzoRitorno(servizio("pinterest"))).toBe("https://ishtar.example.com/connectors/oauth/callback")
  })

  it("legge l'app dalla configurazione del server solo se completa", () => {
    expect(appDaAmbiente(servizio("shopify"), { CONNECTORS_APP_SHOPIFY_CLIENT_ID: "id" } as any)).toBeNull()
    expect(appDaAmbiente(servizio("fatture-in-cloud"), { CONNECTORS_APP_FATTURE_IN_CLOUD_CLIENT_ID: "id", CONNECTORS_APP_FATTURE_IN_CLOUD_CLIENT_SECRET: "s" } as any)).toEqual({
      client_id: "id",
      client_secret: "s",
    })
  })
})

describe("app sviluppatore salvata una volta", () => {
  const prima = { ...process.env }
  beforeEach(() => { process.env.CONNECTORS_KEY = CHIAVE; process.env.PUBLIC_BACKEND_URL = "http://127.0.0.1:9273" })
  afterEach(() => { process.env = { ...prima }; jest.restoreAllMocks() })

  it("conserva il segreto se lo si lascia vuoto e lo chiede di nuovo se cambia il Client ID", async () => {
    const { io, app } = finto()
    await io.salvaApp("google", { client_id: "id-1", client_secret: "segreto" })
    await io.salvaApp("google", { client_id: "id-1", client_secret: "" })
    expect(leggi(app[0].secret).valori).toEqual({ client_id: "id-1", client_secret: "segreto" })
    await expect(io.salvaApp("google", { client_id: "id-2" })).rejects.toThrow(/segreto/)
  })

  it("l'elenco dice se l'app è configurata senza mostrare il segreto", async () => {
    const { io } = finto()
    await io.salvaApp("x", { client_id: "id-x", client_secret: "molto-segreto" })
    const voce = (await io.elenco()).find((s: any) => s.id === "x")
    expect(voce.app).toMatchObject({ configurata: true, origine: "pannello" })
    expect(JSON.stringify(voce)).not.toContain("molto-segreto")
    expect(voce.app.campi.find((c: any) => c.chiave === "client_id").valore).toBe("id-x")
    expect(voce.modo).toBe("login")
    expect(voce.guida.app.length).toBeGreaterThan(0)
  })

  it("scollegare toglie l'account ma lascia l'app; dimenticare l'app toglie entrambi", async () => {
    const { io, conti, app } = finto()
    await io.salvaApp("x", { client_id: "id", client_secret: "s" })
    await io.avviaLogin("x")
    expect(conti).toHaveLength(1)
    await io.scollega("x")
    expect(conti).toHaveLength(0)
    expect(app).toHaveLength(1)
    await io.avviaLogin("x")
    await io.dimenticaApp("x")
    expect(conti).toHaveLength(0)
    expect(app).toHaveLength(0)
  })

  it("il login senza app chiede di configurarla e su questo PC Meta non parte", async () => {
    const { io } = finto()
    await expect(io.avviaLogin("x")).rejects.toThrow(/Configura prima l'app/)
    await io.salvaApp("instagram", { client_id: "i", client_secret: "s" })
    await expect(io.avviaLogin("instagram")).rejects.toThrow(/online in HTTPS/)
  })

  it("Shopify: collega col dominio, ottiene il token da solo e lo verifica", async () => {
    const { io, conti } = finto()
    await io.salvaApp("shopify", { client_id: "cid", client_secret: "csec" })
    const chiamate: Array<{ url: string; corpo: string }> = []
    jest.spyOn(global, "fetch").mockImplementation((async (url: any, init: any) => {
      chiamate.push({ url: String(url), corpo: String(init?.body ?? "") })
      if (String(url).endsWith("/admin/oauth/access_token")) return new Response(JSON.stringify({ access_token: "shpat_x", expires_in: 86399, scope: "read_products" }), { status: 200 })
      return new Response(JSON.stringify({ data: { shop: { name: "Ishtar Hub", myshopifyDomain: "ishtar.myshopify.com" } } }), { status: 200 })
    }) as any)
    const esito = await io.collegaAutomatico("shopify", { shop: "ishtar.myshopify.com" })
    expect(esito).toEqual({ ok: true, account: "Ishtar Hub" })
    expect(chiamate[0].url).toBe("https://ishtar.myshopify.com/admin/oauth/access_token")
    expect(new URLSearchParams(chiamate[0].corpo).get("grant_type")).toBe("client_credentials")
    expect(chiamate[1].url).toBe("https://ishtar.myshopify.com/admin/api/2026-10/graphql.json")
    expect(conti[0].status).toBe("collegato")
    expect(leggi(conti[0].secret).token.access_token).toBe("shpat_x")
    expect(conti[0].expires_at).toBeInstanceOf(Date)
  })

  it("Shopify: dominio non valido rifiutato, token negato spiegato", async () => {
    const { io, conti } = finto()
    await io.salvaApp("shopify", { client_id: "cid", client_secret: "csec" })
    await expect(io.collegaAutomatico("shopify", { shop: "evil.example.com" })).rejects.toThrow(/myshopify/)
    jest.spyOn(global, "fetch").mockImplementation((async () => new Response("{}", { status: 400 })) as any)
    const esito = await io.collegaAutomatico("shopify", { shop: "ishtar.myshopify.com" })
    expect(esito.ok).toBe(false)
    expect(esito.errore).toMatch(/stessa organizzazione/)
    expect(conti[0].status).toBe("errore")
  })
})

describe("login: dettagli dei fornitori", () => {
  it("Shopify online: autorizzazione sul dominio del negozio", () => {
    const url = new URL(urlAutorizzazione(servizio("shopify"), { clientId: "cid", redirectUri: "https://ishtar.example.com/connectors/oauth/callback", state: "s", challenge: "c", valori: { shop: "ishtar.myshopify.com" } }))
    expect(url.origin + url.pathname).toBe("https://ishtar.myshopify.com/admin/oauth/authorize")
    expect(url.searchParams.get("scope")).toBe("read_products,read_inventory,read_orders,read_customers")
    expect(() => urlAutorizzazione(servizio("shopify"), { clientId: "c", redirectUri: "r", state: "s", challenge: "c", valori: { shop: "evil.com" } })).toThrow()
  })

  it("Shopify: firma HMAC del ritorno controllata e dominio uguale", () => {
    const parametri: Record<string, string> = { code: "abc", shop: "ishtar.myshopify.com", state: "xyz", timestamp: "1700000000" }
    const messaggio = Object.keys(parametri).sort().map((k) => `${k}=${parametri[k]}`).join("&")
    const hmac = crypto.createHmac("sha256", "segreto").update(messaggio).digest("hex")
    expect(controllaRitornoShopify({ ...parametri, hmac }, "segreto", "ishtar.myshopify.com")).toBeNull()
    expect(controllaRitornoShopify({ ...parametri, code: "altro", hmac }, "segreto", "ishtar.myshopify.com")).toBe("firma non valida")
    expect(controllaRitornoShopify({ ...parametri, hmac }, "segreto", "altro.myshopify.com")).toBe("negozio diverso")
    expect(controllaRitornoShopify(parametri, "segreto", "ishtar.myshopify.com")).toBe("firma mancante")
  })

  it("TikTok desktop: challenge PKCE in esadecimale", () => {
    const { verifier, challenge } = creaPkce(true)
    expect(challenge).toMatch(/^[a-f0-9]{64}$/)
    expect(challenge).toBe(crypto.createHash("sha256").update(verifier).digest("hex"))
  })

  it("Fatture in Cloud: richiesta del token in JSON", async () => {
    const fetchFinto = jest.fn(async () => new Response(JSON.stringify({ access_token: "a", refresh_token: "r", expires_in: 86400 }), { status: 200 }))
    await scambiaCodice(servizio("fatture-in-cloud"), { clientId: "cid", clientSecret: "cs", code: "k", redirectUri: "http://localhost:9273/connectors/oauth/callback" }, fetchFinto as any)
    const [, init] = (fetchFinto.mock.calls[0] as unknown) as [string, RequestInit]
    expect((init.headers as any)["content-type"]).toBe("application/json")
    expect(JSON.parse(String(init.body))).toMatchObject({ grant_type: "authorization_code", client_id: "cid", client_secret: "cs", code: "k" })
  })

  it("X: credenziali in Basic e niente client_id nel corpo", async () => {
    const fetchFinto = jest.fn(async () => new Response(JSON.stringify({ access_token: "a" }), { status: 200 }))
    await scambiaCodice(servizio("x"), { clientId: "cid", clientSecret: "cs", code: "k", redirectUri: "r", verifier: "v" }, fetchFinto as any)
    const [, init] = (fetchFinto.mock.calls[0] as unknown) as [string, RequestInit]
    expect((init.headers as any).authorization).toBe(`Basic ${Buffer.from("cid:cs").toString("base64")}`)
    expect(new URLSearchParams(init.body as any).has("client_id")).toBe(false)
  })

  it("Instagram: legge il token anche dentro data[]", async () => {
    const fetchFinto = jest
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [{ access_token: "breve", user_id: "1" }] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: "lungo", expires_in: 5184000 }), { status: 200 }))
    const token = await scambiaCodice(servizio("instagram"), { clientId: "c", clientSecret: "s", code: "k", redirectUri: "r" }, fetchFinto as any)
    expect(token.access_token).toBe("lungo")
  })
})

describe("prove dei servizi a chiave aggiornate", () => {
  it("Resend: una chiave «solo invio» è valida", async () => {
    const fetchFinto = jest.fn(async () => new Response(JSON.stringify({ name: "restricted_api_key", message: "This API key is restricted to only send emails" }), { status: 401 }))
    expect(await eseguiProva(servizio("resend"), { api_key: "re_x" }, undefined, fetchFinto as any)).toEqual({ ok: true, account: "chiave solo invio" })
  })

  it("Plausible: Stats API v2 in POST JSON", async () => {
    const fetchFinto = jest.fn(async () => new Response(JSON.stringify({ results: [] }), { status: 200 }))
    expect(await eseguiProva(servizio("plausible"), { site_id: "negozio.it", api_key: "k" }, undefined, fetchFinto as any)).toEqual({ ok: true, account: "negozio.it" })
    const [url, init] = (fetchFinto.mock.calls[0] as unknown) as [string, RequestInit]
    expect(url).toBe("https://plausible.io/api/v2/query")
    expect(init.method).toBe("POST")
    expect(JSON.parse(String(init.body))).toEqual({ site_id: "negozio.it", metrics: ["visitors"], date_range: "7d" })
  })

  it("API personalizzata: indirizzi interni, percorsi fuori dal sito e autenticazione incompleta rifiutati", () => {
    const api = servizio("api_personalizzata")
    const base = { base: "https://shop.example/api", autenticazione: "bearer", chiave: "k", percorso_prodotti: "/products" }
    expect(api.valida!(base)).toBeNull()
    expect(api.valida!({ ...base, base: "https://127.0.0.1/api" })).toMatch(/public/)
    expect(api.valida!({ ...base, percorso_prodotti: "//evil.example/x" })).toMatch(/percorsi/)
    expect(api.valida!({ ...base, percorso_prodotti: "/a/../b" })).toMatch(/percorsi/)
    expect(api.valida!({ ...base, chiave: "" })).toMatch(/chiave/)
    expect(api.valida!({ ...base, autenticazione: "oauth2" })).toMatch(/OAuth2/)
    expect(api.valida!({ ...base, autenticazione: "oauth2", token_url: "https://10.0.0.1/t", client_id: "a", client_secret: "b" })).toMatch(/token/)
    expect(api.valida!({ ...base, mappatura: "{non json" })).toMatch(/JSON/)
    expect(api.valida!({ ...base, mappatura: '{"prodotti":{"inventato":"x"}}' })).toMatch(/sconosciuto/)
  })

  it("cifra anche i valori dell'app come quelli dell'account", () => {
    expect(decifra(cifra("x", CHIAVE), CHIAVE)).toBe("x")
  })
})

describe("giro completo del login", () => {
  const prima = { ...process.env }
  beforeEach(() => { process.env.CONNECTORS_KEY = CHIAVE; process.env.PUBLIC_BACKEND_URL = "http://127.0.0.1:9273" })
  afterEach(() => { process.env = { ...prima }; jest.restoreAllMocks() })

  it("Fatture in Cloud: avvio, ritorno con lo stato, token con l'app salvata e ritorno su localhost; lo stato vale una volta", async () => {
    const { io, conti } = finto()
    await io.salvaApp("fatture-in-cloud", { client_id: "cid-fic", client_secret: "sec-fic" })
    const indirizzo = new URL(await io.avviaLogin("fatture-in-cloud"))
    expect(indirizzo.searchParams.get("redirect_uri")).toBe("http://localhost:9273/connectors/oauth/callback")
    expect(indirizzo.searchParams.get("client_id")).toBe("cid-fic")
    const stato = indirizzo.searchParams.get("state")!
    const chiamate: Array<{ url: string; init: any }> = []
    jest.spyOn(global, "fetch").mockImplementation((async (url: any, init: any) => {
      chiamate.push({ url: String(url), init })
      if (String(url).endsWith("/oauth/token")) return new Response(JSON.stringify({ access_token: "tok", refresh_token: "ref", expires_in: 86400 }), { status: 200 })
      return new Response(JSON.stringify({ data: { email: "titolare@example.com" } }), { status: 200 })
    }) as any)
    await io.completaLogin(stato, "codice-1", { code: "codice-1", state: stato })
    const corpo = JSON.parse(chiamate[0].init.body)
    expect(corpo).toMatchObject({ client_id: "cid-fic", client_secret: "sec-fic", code: "codice-1", redirect_uri: "http://localhost:9273/connectors/oauth/callback" })
    expect(conti[0]).toMatchObject({ status: "collegato", account_label: "titolare@example.com" })
    expect(leggi(conti[0].secret).token).toMatchObject({ access_token: "tok", refresh_token: "ref" })
    await expect(io.completaLogin(stato, "codice-1", {})).rejects.toThrow(/already used/)
  })

  it("Shopify online: una firma HMAC sbagliata ferma il login prima dello scambio del codice", async () => {
    process.env.PUBLIC_BACKEND_URL = "https://ishtar.example.com"
    const { io } = finto()
    await io.salvaApp("shopify", { client_id: "cid", client_secret: "csec" })
    const indirizzo = new URL(await io.avviaLogin("shopify", { shop: "ishtar.myshopify.com" }))
    expect(indirizzo.host).toBe("ishtar.myshopify.com")
    const stato = indirizzo.searchParams.get("state")!
    const fetchSpia = jest.spyOn(global, "fetch")
    await expect(io.completaLogin(stato, "c", { code: "c", state: stato, shop: "ishtar.myshopify.com", hmac: "0".repeat(64) })).rejects.toThrow(/Shopify non valido/)
    expect(fetchSpia).not.toHaveBeenCalled()
  })

  it("Shopify: il rinnovo orario non tocca il token automatico e un token del login non viene sostituito", async () => {
    const { io, conti } = finto()
    await io.salvaApp("shopify", { client_id: "cid", client_secret: "csec" })
    conti.push({ id: "c-s", provider: "shopify", status: "collegato", expires_at: new Date(Date.now() + 1000), secret: cifra(JSON.stringify({ valori: { shop: "ishtar.myshopify.com" }, token: { access_token: "vecchio", expires_at: Date.now() + 1000 } }), CHIAVE) })
    const fetchSpia = jest.spyOn(global, "fetch")
    io.listConnectorAccounts = async (f: any) => conti.filter((c) => (!f?.provider || c.provider === f.provider) && (!f?.status || c.status === f.status))
    await expect(io.rinnovaScadenze()).resolves.toBe(0)
    expect(fetchSpia).not.toHaveBeenCalled()
    expect(conti[0].status).toBe("collegato")
  })
})

