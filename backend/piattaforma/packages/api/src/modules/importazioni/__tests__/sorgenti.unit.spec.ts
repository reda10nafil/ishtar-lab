import http from "node:http"
import type { AddressInfo } from "node:net"
import type { Lettore } from "../../connectors/rete-pubblica"
import { sorgenteWooCommerce } from "../sorgenti/woocommerce"
import { sorgentePersonalizzata, percorsoSicuro, leggiMappatura } from "../sorgenti/personalizzata"
import { sorgenteShopify } from "../sorgenti/shopify"
import { numero, testoDaHtml } from "../sorgenti/comune"
import { ErroreSorgente } from "../tipi"

/**
 * Server finto vero (HTTP su 127.0.0.1) e un lettore di prova che vi porta le richieste destinate a un dominio
 * pubblico finto. In produzione il lettore è `richiestaHttpsPubblica`, che questi indirizzi locali li blocca.
 */
type Gestore = (req: http.IncomingMessage, url: URL, corpo: string) => { status?: number; headers?: Record<string, string>; body: unknown }
async function serverFinto(gestore: Gestore) {
  const richieste: Array<{ metodo: string; url: URL; headers: http.IncomingHttpHeaders; corpo: string }> = []
  const server = http.createServer((req, res) => {
    let corpo = ""
    req.on("data", (d) => (corpo += d))
    req.on("end", () => {
      const url = new URL(req.url ?? "/", "http://finto")
      richieste.push({ metodo: req.method ?? "GET", url, headers: req.headers, corpo })
      const r = gestore(req, url, corpo)
      res.writeHead(r.status ?? 200, { "content-type": "application/json", ...(r.headers ?? {}) })
      res.end(JSON.stringify(r.body))
    })
  })
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok))
  const porta = (server.address() as AddressInfo).port
  const lettore: Lettore = async (indirizzo, opzioni = {}) => {
    const u = new URL(indirizzo)
    expect(u.search).toBe("")
    expect(u.protocol).toBe("https:")
    for (const [k, v] of Object.entries(opzioni.parametri ?? {})) u.searchParams.set(k, String(v))
    const r = await fetch(`http://127.0.0.1:${porta}${u.pathname}${u.search}`, {
      method: opzioni.metodo ?? "GET",
      headers: { ...(opzioni.headers ?? {}), "x-host-originale": u.host },
      body: opzioni.corpo,
    })
    return new Response(await r.text(), { status: r.status, headers: r.headers })
  }
  return { lettore, richieste, chiudi: () => new Promise<void>((ok) => server.close(() => ok())) }
}

describe("utilità di lettura", () => {
  it("legge numeri in formato API, europeo e inglese", () => {
    expect(numero("12.50")).toBe(12.5)
    expect(numero("1.234,50")).toBe(1234.5)
    expect(numero("1,234.50")).toBe(1234.5)
    expect(numero(7)).toBe(7)
    expect(numero("")).toBeNull()
    expect(numero("abc")).toBeNull()
  })
  it("trasforma l'HTML in testo semplice", () => {
    expect(testoDaHtml("<p>Ciao <b>mondo</b></p><p>2&nbsp;righe &amp; più</p>")).toBe("Ciao mondo\n2 righe & più")
  })
})

describe("WooCommerce con un server finto", () => {
  const prodotti = Array.from({ length: 130 }, (_, i) => ({
    id: i + 1,
    name: `Maglia ${i + 1}`,
    type: i === 0 ? "variable" : "simple",
    status: i === 1 ? "draft" : "publish",
    sku: i === 0 ? "" : `MAG-${i + 1}`,
    price: "19.90",
    manage_stock: true,
    stock_quantity: i,
    description: "<p>Cotone</p>",
    images: [{ src: "https://cdn.example/m.jpg" }],
    categories: [{ name: "Maglieria" }],
  }))

  it("pagina con per_page/page, legge le varianti e usa Basic su HTTPS", async () => {
    const finto = await serverFinto((_req, url) => {
      const pagina = Number(url.searchParams.get("page"))
      const dimensione = Number(url.searchParams.get("per_page"))
      if (url.pathname === "/negozio/wp-json/wc/v3/products") {
        return { headers: { "x-wp-totalpages": "2" }, body: prodotti.slice((pagina - 1) * dimensione, pagina * dimensione) }
      }
      if (url.pathname === "/negozio/wp-json/wc/v3/products/1/variations") {
        return { body: [
          { id: 11, sku: "MAG-1-S", price: "21.00", manage_stock: true, stock_quantity: 3, attributes: [{ name: "Taglia", option: "S" }, { name: "Colore", option: "Rosso" }] },
          { id: 12, sku: "MAG-1-M", price: "21.00", manage_stock: false, stock_quantity: null, attributes: [{ name: "Taglia", option: "M" }] },
        ] }
      }
      return { status: 404, body: {} }
    })
    try {
      const sorgente = sorgenteWooCommerce({ site: "https://shop.example/negozio", consumer_key: "ck_1", consumer_secret: "cs_1" }, finto.lettore)
      expect(sorgente.fonte).toBe("woocommerce:shop.example")
      const { elementi, troncato } = await sorgente.prodotti(500)
      expect(troncato).toBe(false)
      expect(elementi).toHaveLength(130)
      expect(elementi[0].varianti).toEqual([
        { id: "11", sku: "MAG-1-S", opzioni: { Taglia: "S", Colore: "Rosso" }, prezzo: 21, scorte: 3 },
        { id: "12", sku: "MAG-1-M", opzioni: { Taglia: "M" }, prezzo: 21, scorte: null },
      ])
      expect(elementi[1]).toMatchObject({ stato: "bozza", categoria: "Maglieria", descrizione: "Cotone", foto: ["https://cdn.example/m.jpg"] })
      expect(elementi[2].varianti[0]).toMatchObject({ sku: "MAG-3", prezzo: 19.9, scorte: 2 })
      const auth = finto.richieste[0].headers.authorization
      expect(auth).toBe(`Basic ${Buffer.from("ck_1:cs_1").toString("base64")}`)
      expect(finto.richieste.filter((r) => r.url.pathname.endsWith("/products")).map((r) => r.url.searchParams.get("page"))).toEqual(["1", "2"])
    } finally {
      await finto.chiudi()
    }
  })

  it("rispetta il limite e segnala che ce ne sono altri", async () => {
    const finto = await serverFinto((_req, url) => ({ headers: { "x-wp-totalpages": "2" }, body: prodotti.slice((Number(url.searchParams.get("page")) - 1) * 100, Number(url.searchParams.get("page")) * 100) }))
    try {
      const { elementi, troncato } = await sorgenteWooCommerce({ site: "https://shop.example", consumer_key: "a", consumer_secret: "b" }, finto.lettore).clienti(50)
      expect(elementi).toHaveLength(50)
      expect(troncato).toBe(true)
    } finally {
      await finto.chiudi()
    }
  })

  it("chiavi rifiutate: messaggio fisso senza il testo del negozio", async () => {
    const finto = await serverFinto(() => ({ status: 401, body: { message: "Chiave ck_SEGRETA non valida" } }))
    try {
      const errore = await sorgenteWooCommerce({ site: "https://shop.example", consumer_key: "ck_SEGRETA", consumer_secret: "b" }, finto.lettore).ordini(10).catch((e) => e)
      expect(errore).toBeInstanceOf(ErroreSorgente)
      expect(errore.message).toMatch(/rifiutato l'accesso/)
      expect(errore.message).not.toContain("SEGRETA")
    } finally {
      await finto.chiudi()
    }
  })

  it("ordini e clienti normalizzati", async () => {
    const finto = await serverFinto((_req, url) => {
      if (url.pathname.endsWith("/orders")) {
        return { body: [{ id: 501, number: "1001", date_created_gmt: "2026-11-20T10:00:00", status: "processing", currency: "eur", total: "42.00", customer_id: 7, billing: { email: "Anna@Example.com" }, line_items: [{ sku: "MAG-3", name: "Maglia 3", quantity: 2, price: 21 }] }] }
      }
      return { body: [{ id: 7, email: "anna@example.com", first_name: "Anna", last_name: "Rossi", billing: { phone: "+39 333" } }] }
    })
    try {
      const sorgente = sorgenteWooCommerce({ site: "https://shop.example", consumer_key: "a", consumer_secret: "b" }, finto.lettore)
      expect((await sorgente.ordini(10)).elementi[0]).toEqual({
        id: "501", numero: "1001", data: "2026-11-20T10:00:00Z", stato: "processing", valuta: "EUR", totale: 42, email: "anna@example.com", cliente_id: "7",
        righe: [{ sku: "MAG-3", titolo: "Maglia 3", quantita: 2, prezzo: 21 }],
      })
      expect((await sorgente.clienti(10)).elementi[0]).toEqual({ id: "7", email: "anna@example.com", nome: "Anna", cognome: "Rossi", telefono: "+39 333", newsletter: null })
    } finally {
      await finto.chiudi()
    }
  })
})

describe("API personalizzata con un server finto", () => {
  it("chiave in intestazione, paginazione a pagine e mappatura dei campi", async () => {
    const tutti = Array.from({ length: 5 }, (_, i) => ({ codice: `P${i}`, nome_prodotto: `Borsa ${i}`, prezzo: { importo: "30,00" }, giacenza: i, foto: [{ url: "https://cdn.example/b.jpg" }] }))
    const finto = await serverFinto((req, url) => {
      if (req.headers["x-chiave"] !== "segreta") return { status: 403, body: {} }
      const p = Number(url.searchParams.get("p"))
      return { body: { dati: tutti.slice((p - 1) * 2, p * 2) } }
    })
    try {
      const sorgente = sorgentePersonalizzata(
        {
          base: "https://api.example/v1",
          autenticazione: "header",
          nome_header: "X-Chiave",
          chiave: "segreta",
          percorso_prodotti: "/articoli?tipo=tutti",
          elenco: "dati",
          paginazione: "pagina",
          parametro_pagina: "p",
          dimensione_pagina: "2",
          mappatura: JSON.stringify({ prodotti: { id: "codice", sku: "codice", titolo: "nome_prodotto", prezzo: "prezzo.importo", scorte: "giacenza" } }),
        },
        finto.lettore
      )
      const { elementi } = await sorgente.prodotti(100)
      expect(elementi.map((e) => e.titolo)).toEqual(["Borsa 0", "Borsa 1", "Borsa 2", "Borsa 3", "Borsa 4"])
      expect(elementi[3]).toMatchObject({ id: "P3", foto: ["https://cdn.example/b.jpg"], varianti: [{ id: "P3", sku: "P3", prezzo: 30, scorte: 3 }] })
      expect(finto.richieste[0].url.pathname).toBe("/v1/articoli")
      expect(finto.richieste[0].url.searchParams.get("tipo")).toBe("tutti")
      expect(finto.richieste.map((r) => r.url.searchParams.get("p"))).toEqual(["1", "2", "3"])
      expect(await sorgente.campione("prodotti")).toEqual(expect.arrayContaining(["codice", "nome_prodotto", "prezzo", "prezzo.importo", "foto[]"]))
    } finally {
      await finto.chiudi()
    }
  })

  it("OAuth2 client credentials: token chiesto in POST e usato come Bearer", async () => {
    const finto = await serverFinto((req, url, corpo) => {
      if (url.pathname === "/oauth/token") {
        const dati = new URLSearchParams(corpo)
        return dati.get("grant_type") === "client_credentials" && dati.get("client_secret") === "cs" ? { body: { access_token: "tok-1" } } : { status: 401, body: {} }
      }
      return req.headers.authorization === "Bearer tok-1" ? { body: [{ id: 1, email: "x@example.com", first_name: "X" }] } : { status: 401, body: {} }
    })
    try {
      const sorgente = sorgentePersonalizzata(
        { base: "https://api.example", autenticazione: "oauth2", token_url: "https://auth.example/oauth/token", client_id: "c", client_secret: "cs", percorso_clienti: "/customers" },
        finto.lettore
      )
      const { elementi } = await sorgente.clienti(10)
      expect(elementi).toEqual([{ id: "1", email: "x@example.com", nome: "X", cognome: "", telefono: null, newsletter: null }])
      expect(finto.richieste[0]).toMatchObject({ metodo: "POST" })
    } finally {
      await finto.chiudi()
    }
  })

  it("segue il link «successivo» solo se resta sullo stesso sito e sotto il percorso base", async () => {
    const finto = await serverFinto((_req, url) => {
      if (url.searchParams.get("cursor") === "2") return { body: { items: [{ id: 2 }], next: "https://altro.example/v1/orders?cursor=3" } }
      return { body: { items: [{ id: 1 }], next: "https://api.example/v1/orders?cursor=2" } }
    })
    try {
      const sorgente = sorgentePersonalizzata({ base: "https://api.example/v1", autenticazione: "bearer", chiave: "k", percorso_ordini: "/orders", paginazione: "cursore" }, finto.lettore)
      const { elementi, avvisi } = await sorgente.ordini(10)
      expect(elementi.map((o) => o.id)).toEqual(["1", "2"])
      expect(avvisi[0]).toMatch(/fuori dal sito/)
      expect(finto.richieste.every((r) => r.headers["x-host-originale"] === "api.example")).toBe(true)
    } finally {
      await finto.chiudi()
    }
  })

  it("offset con nomi dei parametri scelti (skip e limit)", async () => {
    const tutti = Array.from({ length: 7 }, (_, i) => ({ id: i + 1, title: `Articolo ${i + 1}`, price: 10 }))
    const finto = await serverFinto((_req, url) => {
      const da = Number(url.searchParams.get("skip"))
      const quanti = Number(url.searchParams.get("limit"))
      return { body: { products: tutti.slice(da, da + quanti), total: tutti.length } }
    })
    try {
      const sorgente = sorgentePersonalizzata(
        { base: "https://api.example", autenticazione: "nessuna", percorso_prodotti: "/products", paginazione: "offset", parametro_pagina: "skip", parametro_dimensione: "limit", dimensione_pagina: "3" },
        finto.lettore
      )
      const { elementi } = await sorgente.prodotti(100)
      expect(elementi.map((e) => e.id)).toEqual(["1", "2", "3", "4", "5", "6", "7"])
      expect(finto.richieste.map((r) => r.url.searchParams.get("skip"))).toEqual(["0", "3", "6"])
    } finally {
      await finto.chiudi()
    }
  })

  it("percorsi e mappature non validi rifiutati", () => {
    expect(() => percorsoSicuro("https://evil.example/x")).toThrow(ErroreSorgente)
    expect(() => percorsoSicuro("//evil.example")).toThrow(ErroreSorgente)
    expect(() => percorsoSicuro("/a/../../b")).toThrow(ErroreSorgente)
    expect(percorsoSicuro("/products?status=all")).toEqual({ percorso: "/products", parametri: { status: "all" } })
    expect(() => leggiMappatura('{"prodotti":{"titolo":"a b"}}')).toThrow(ErroreSorgente)
  })
})

describe("Shopify con una fetch finta", () => {
  function graphql(risposte: Record<string, (vars: any) => unknown>) {
    const chiamate: any[] = []
    const fetchFinto = jest.fn(async (url: any, init: any) => {
      const corpo = JSON.parse(init.body)
      chiamate.push({ url: String(url), headers: init.headers, corpo, redirect: init.redirect })
      const radice = Object.keys(risposte).find((r) => corpo.query.includes(`${r}(`))!
      return new Response(JSON.stringify(risposte[radice](corpo.variables)), { status: 200 })
    })
    return { fetchFinto, chiamate }
  }

  it("legge prodotti con varianti e scorte, a pagine, senza seguire redirect", async () => {
    const { fetchFinto, chiamate } = graphql({
      products: (v) => ({
        data: {
          products: {
            pageInfo: { hasNextPage: !v.dopo, endCursor: v.dopo ? null : "c1" },
            nodes: [
              {
                id: v.dopo ? "gid://shopify/Product/2" : "gid://shopify/Product/1",
                title: v.dopo ? "Sciarpa" : "Camicia",
                description: "Lino",
                status: "ACTIVE",
                productType: "Camicie",
                category: null,
                media: { nodes: [{ image: { url: "https://cdn.shopify.com/a.jpg" } }] },
                variants: {
                  pageInfo: { hasNextPage: false },
                  nodes: [{ id: "gid://shopify/ProductVariant/10", sku: "CAM-S", price: "49.00", inventoryQuantity: 4, inventoryItem: { tracked: true }, selectedOptions: [{ name: "Title", value: "Default Title" }] }],
                },
              },
            ],
          },
        },
      }),
    })
    const sorgente = sorgenteShopify({ shop: "ishtar.myshopify.com", token: "shpat_1" }, fetchFinto as any)
    const { elementi } = await sorgente.prodotti(100)
    expect(elementi.map((p) => p.titolo)).toEqual(["Camicia", "Sciarpa"])
    expect(elementi[0]).toMatchObject({ id: "1", categoria: "Camicie", stato: "attivo", varianti: [{ id: "10", sku: "CAM-S", prezzo: 49, scorte: 4, opzioni: {} }] })
    expect(chiamate[0].url).toBe("https://ishtar.myshopify.com/admin/api/2026-10/graphql.json")
    expect(chiamate[0].headers["x-shopify-access-token"]).toBe("shpat_1")
    expect(chiamate[0].redirect).toBe("error")
    expect(chiamate[1].corpo.variables).toEqual({ dopo: "c1" })
  })

  it("dati protetti dei clienti non concessi: avviso e nessun errore generale", async () => {
    const { fetchFinto } = graphql({ customers: () => ({ errors: [{ message: "Access denied", extensions: { code: "ACCESS_DENIED" } }] }) })
    const esito = await sorgenteShopify({ shop: "ishtar.myshopify.com", token: "t" }, fetchFinto as any).clienti(10)
    expect(esito.elementi).toEqual([])
    expect(esito.avvisi[0]).toMatch(/non concede l'accesso a clienti/)
  })

  it("ordini con righe e consenso marketing dei clienti", async () => {
    const { fetchFinto } = graphql({
      orders: () => ({ data: { orders: { pageInfo: { hasNextPage: false }, nodes: [{ id: "gid://shopify/Order/9", name: "#1009", createdAt: "2026-11-01T10:00:00Z", displayFinancialStatus: "PAID", currencyCode: "EUR", email: "b@example.com", totalPriceSet: { shopMoney: { amount: "98.00" } }, customer: { id: "gid://shopify/Customer/5" }, lineItems: { nodes: [{ sku: "CAM-S", title: "Camicia", quantity: 2, originalUnitPriceSet: { shopMoney: { amount: "49.00" } } }] } }] } } }),
      customers: () => ({ data: { customers: { pageInfo: { hasNextPage: false }, nodes: [{ id: "gid://shopify/Customer/5", firstName: "Bea", lastName: "Neri", defaultEmailAddress: { emailAddress: "b@example.com", marketingState: "SUBSCRIBED" }, defaultPhoneNumber: null }] } } }),
    })
    const sorgente = sorgenteShopify({ shop: "ishtar.myshopify.com", token: "t" }, fetchFinto as any)
    expect((await sorgente.ordini(10)).elementi[0]).toMatchObject({ id: "9", numero: "#1009", stato: "paid", totale: 98, cliente_id: "5", righe: [{ sku: "CAM-S", quantita: 2, prezzo: 49 }] })
    expect((await sorgente.clienti(10)).elementi[0]).toEqual({ id: "5", email: "b@example.com", nome: "Bea", cognome: "Neri", telefono: null, newsletter: true })
  })

  it("rifiuta un dominio che non è *.myshopify.com", () => {
    expect(() => sorgenteShopify({ shop: "evil.example", token: "t" })).toThrow(ErroreSorgente)
  })
})
