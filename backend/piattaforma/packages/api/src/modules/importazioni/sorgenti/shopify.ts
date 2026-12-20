import type { ClienteEsterno, Letti, OrdineEsterno, ProdottoEsterno, Sorgente } from "../tipi"
import { ErroreSorgente } from "../tipi"
import { email, erroreHttp, foto, json, numero, scorte, testo, testoDaHtml } from "./comune"

const NOME = "Shopify"
/** Versione stabile dell'API Admin GraphQL usata da Ishtar Lab: da aggiornare a ogni nuova versione stabile. */
export const VERSIONE_SHOPIFY = "2026-10"
const ATTESA_MS = 20_000

/** Elementi per pagina: tenuti bassi perché il costo di una query GraphQL cresce con le liste annidate. */
const PAGINA = { prodotti: 10, varianti: 50, clienti: 50, ordini: 10, righe: 50 }

const STATI: Record<string, ProdottoEsterno["stato"]> = { ACTIVE: "attivo", DRAFT: "bozza", ARCHIVED: "archiviato", UNLISTED: "bozza" }

const Q_PRODOTTI = `query Prodotti($dopo: String) {
  products(first: ${PAGINA.prodotti}, after: $dopo) {
    pageInfo { hasNextPage endCursor }
    nodes {
      id title description status productType
      category { name }
      media(first: 10) { nodes { ... on MediaImage { image { url } } } }
      variants(first: ${PAGINA.varianti}) {
        pageInfo { hasNextPage }
        nodes { id sku price inventoryQuantity inventoryItem { tracked } selectedOptions { name value } }
      }
    }
  }
}`

const Q_CLIENTI = `query Clienti($dopo: String) {
  customers(first: ${PAGINA.clienti}, after: $dopo) {
    pageInfo { hasNextPage endCursor }
    nodes {
      id firstName lastName
      defaultEmailAddress { emailAddress marketingState }
      defaultPhoneNumber { phoneNumber }
    }
  }
}`

const Q_ORDINI = `query Ordini($dopo: String) {
  orders(first: ${PAGINA.ordini}, after: $dopo, sortKey: CREATED_AT, reverse: true) {
    pageInfo { hasNextPage endCursor }
    nodes {
      id name createdAt displayFinancialStatus currencyCode email
      totalPriceSet { shopMoney { amount } }
      customer { id }
      lineItems(first: ${PAGINA.righe}) { nodes { sku title quantity originalUnitPriceSet { shopMoney { amount } } } }
    }
  }
}`

/** Testi delle query, esportati per il controllo contro lo schema nei test. */
export const QUERY_SHOPIFY = { prodotti: Q_PRODOTTI, clienti: Q_CLIENTI, ordini: Q_ORDINI }

/** Id numerico dal GID di Shopify («gid://shopify/Product/123» → «123»). */
const idDa = (gid: unknown) => testo(gid, 200).split("/").pop() || testo(gid, 200)

type Pagina = { nodi: any[]; altre: boolean; cursore: string | null }

/** Accesso negato a un tipo (ambito mancante o dati protetti dei clienti non concessi). */
class AccessoNegato extends Error {}

/**
 * Lettura in sola lettura dall'API Admin GraphQL di Shopify. Il dominio è sempre un *.myshopify.com controllato dal
 * catalogo, quindi si usa fetch con redirect rifiutati; nei test si inietta una fetch finta.
 */
export function sorgenteShopify(dati: { shop: string; token: string }, fetchFn: typeof fetch = fetch): Sorgente {
  if (!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(dati.shop)) throw new ErroreSorgente("Dominio Shopify non valido")
  const indirizzo = `https://${dati.shop}/admin/api/${VERSIONE_SHOPIFY}/graphql.json`

  async function chiama(query: string, dopo: string | null, radice: string, tentativo = 0): Promise<Pagina> {
    let risposta: Response
    try {
      risposta = await fetchFn(indirizzo, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json", "x-shopify-access-token": dati.token },
        body: JSON.stringify({ query, variables: { dopo } }),
        redirect: "error",
        signal: AbortSignal.timeout(ATTESA_MS),
      })
    } catch {
      throw new ErroreSorgente(`${NOME} non raggiungibile`)
    }
    if (risposta.status === 429 && tentativo < 3) {
      await new Promise((r) => setTimeout(r, 1500 * (tentativo + 1)))
      return chiama(query, dopo, radice, tentativo + 1)
    }
    if (!risposta.ok) throw erroreHttp(risposta.status, NOME)
    const corpo = (await json(risposta, NOME)) as { data?: any; errors?: Array<{ message?: string; extensions?: { code?: string } }> }
    const codici = (corpo.errors ?? []).map((e) => e?.extensions?.code)
    // Solo nel log del server, per capire il primo tentativo reale: codici e messaggi dello schema, mai i dati letti.
    if (corpo.errors?.length) console.warn(`[import shopify] ${radice}: ${corpo.errors.slice(0, 3).map((e) => `${e?.extensions?.code ?? "?"} ${String(e?.message ?? "").slice(0, 160)}`).join(" | ")}`)
    if (codici.includes("THROTTLED") && tentativo < 3) {
      await new Promise((r) => setTimeout(r, 1500 * (tentativo + 1)))
      return chiama(query, dopo, radice, tentativo + 1)
    }
    if (codici.includes("ACCESS_DENIED")) throw new AccessoNegato()
    const nodo = corpo.data?.[radice]
    if (corpo.errors?.length && !nodo) throw new ErroreSorgente(`${NOME} ha rifiutato la richiesta di lettura`)
    if (!nodo || !Array.isArray(nodo.nodes)) throw new ErroreSorgente(`${NOME} ha risposto con dati non previsti`)
    return { nodi: nodo.nodes, altre: Boolean(nodo.pageInfo?.hasNextPage), cursore: nodo.pageInfo?.endCursor ?? null }
  }

  async function elenco<T>(query: string, radice: string, limite: number, nomeTipo: string, traduci: (n: any, avvisi: string[]) => T): Promise<Letti<T>> {
    const elementi: T[] = []
    const avvisi: string[] = []
    let dopo: string | null = null
    try {
      for (let n = 0; n < 2000; n++) {
        const { nodi, altre, cursore } = await chiama(query, dopo, radice)
        for (const nodo of nodi) {
          if (elementi.length >= limite) return { elementi, troncato: true, avvisi }
          elementi.push(traduci(nodo, avvisi))
        }
        if (!altre || !cursore) return { elementi, troncato: false, avvisi }
        if (elementi.length >= limite) return { elementi, troncato: true, avvisi }
        dopo = cursore
      }
    } catch (errore) {
      if (!(errore instanceof AccessoNegato)) throw errore
      // Ambito non concesso o dati protetti dei clienti non approvati: si importa il resto e si spiega cosa manca.
      return { elementi: [], troncato: false, avvisi: [`${NOME} non concede l'accesso a ${nomeTipo}: aggiungi il permesso di lettura nell'app e accedi di nuovo`] }
    }
    return { elementi, troncato: true, avvisi }
  }

  return {
    fonte: `shopify:${dati.shop}`,

    prodotti: (limite) =>
      elenco(Q_PRODOTTI, "products", limite, "prodotti e scorte", (p, avvisi): ProdottoEsterno => {
        if (p.variants?.pageInfo?.hasNextPage) avvisi.push(`«${testo(p.title)}»: lette solo le prime ${PAGINA.varianti} varianti`)
        const varianti = (p.variants?.nodes ?? []).map((v: any) => ({
          id: idDa(v.id),
          sku: testo(v.sku, 80) || null,
          opzioni: Object.fromEntries(
            (v.selectedOptions ?? [])
              .map((o: any) => [testo(o?.name, 80), testo(o?.value, 100)])
              // «Default Title» è il nome che Shopify dà all'unica variante di un prodotto semplice.
              .filter(([nome, valore]: string[]) => nome && valore && !(nome === "Title" && valore === "Default Title"))
          ),
          prezzo: numero(v.price),
          scorte: v.inventoryItem?.tracked === false ? null : scorte(v.inventoryQuantity),
        }))
        return {
          id: idDa(p.id),
          titolo: testo(p.title) || "Prodotto Shopify",
          descrizione: testoDaHtml(p.description),
          stato: STATI[p.status] ?? "bozza",
          categoria: testo(p.category?.name || p.productType, 150) || null,
          foto: foto((p.media?.nodes ?? []).map((m: any) => m?.image?.url)),
          varianti,
        }
      }),

    clienti: (limite) =>
      elenco(Q_CLIENTI, "customers", limite, "clienti", (c): ClienteEsterno => ({
        id: idDa(c.id),
        email: email(c.defaultEmailAddress?.emailAddress),
        nome: testo(c.firstName, 100),
        cognome: testo(c.lastName, 100),
        telefono: testo(c.defaultPhoneNumber?.phoneNumber, 40) || null,
        newsletter: c.defaultEmailAddress?.marketingState ? c.defaultEmailAddress.marketingState === "SUBSCRIBED" : null,
      })),

    ordini: (limite) =>
      elenco(Q_ORDINI, "orders", limite, "ordini", (o): OrdineEsterno => ({
        id: idDa(o.id),
        numero: testo(o.name, 40) || idDa(o.id),
        data: testo(o.createdAt, 40) || null,
        stato: testo(o.displayFinancialStatus, 40).toLowerCase() || "sconosciuto",
        valuta: testo(o.currencyCode, 3).toUpperCase() || "EUR",
        totale: numero(o.totalPriceSet?.shopMoney?.amount) ?? 0,
        email: email(o.email),
        cliente_id: o.customer?.id ? idDa(o.customer.id) : null,
        righe: (o.lineItems?.nodes ?? []).map((r: any) => ({
          sku: testo(r.sku, 80) || null,
          titolo: testo(r.title) || "Articolo",
          quantita: Math.max(0, Math.trunc(numero(r.quantity) ?? 0)),
          prezzo: numero(r.originalUnitPriceSet?.shopMoney?.amount) ?? 0,
        })),
      })),
  }
}
