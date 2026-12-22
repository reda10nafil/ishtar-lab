import { richiestaHttpsPubblica, type Lettore } from "../../connectors/rete-pubblica"
import type { ClienteEsterno, Letti, OrdineEsterno, ProdottoEsterno, Sorgente, VarianteEsterna } from "../tipi"
import { ErroreSorgente } from "../tipi"
import { email, erroreHttp, foto, json, numero, scorte, testo, testoDaHtml } from "./comune"

const NOME = "WooCommerce"
const PER_PAGINA = 100
/** Varianti lette per prodotto variabile: oltre si avvisa. */
const MAX_VARIANTI = 100

type Valori = { site: string; consumer_key: string; consumer_secret: string }

const STATI: Record<string, ProdottoEsterno["stato"]> = { publish: "attivo", draft: "bozza", pending: "bozza", private: "bozza", trash: "archiviato" }

/**
 * Lettura in sola lettura dall'API REST v3 di WooCommerce. Ogni chiamata passa da `richiestaHttpsPubblica` (sito
 * pubblico in HTTPS, IP verificato, nessun redirect); nei test si inietta un lettore finto con la stessa forma.
 */
export function sorgenteWooCommerce(valori: Valori, lettore: Lettore = richiestaHttpsPubblica): Sorgente {
  const base = new URL(valori.site)
  const radice = `${base.pathname.replace(/\/+$/, "")}/wp-json/wc/v3`
  const autorizzazione = `Basic ${Buffer.from(`${valori.consumer_key}:${valori.consumer_secret}`).toString("base64")}`

  async function pagina(percorso: string, numeroPagina: number): Promise<{ righe: any[]; totalePagine: number | null }> {
    const url = new URL(base.origin)
    url.pathname = `${radice}${percorso}`
    let risposta: Response
    try {
      risposta = await lettore(url.toString(), {
        headers: { authorization: autorizzazione, accept: "application/json" },
        parametri: { per_page: PER_PAGINA, page: numeroPagina },
        limite: 8 * 1024 * 1024,
      })
    } catch {
      throw new ErroreSorgente(`${NOME} non raggiungibile: controlla l'indirizzo del sito`)
    }
    if (!risposta.ok) throw erroreHttp(risposta.status, NOME)
    const dati = await json(risposta, NOME)
    if (!Array.isArray(dati)) throw new ErroreSorgente(`${NOME} ha risposto con dati non previsti`)
    const totale = Number(risposta.headers.get("x-wp-totalpages"))
    return { righe: dati, totalePagine: Number.isFinite(totale) && totale > 0 ? totale : null }
  }

  /** Legge le pagine finché il negozio ne ha o fino al limite; `troncato` se ne restano. */
  async function elenco(percorso: string, limite: number): Promise<{ righe: any[]; troncato: boolean }> {
    const righe: any[] = []
    for (let n = 1; ; n++) {
      const { righe: nuove, totalePagine } = await pagina(percorso, n)
      righe.push(...nuove)
      const finite = nuove.length < PER_PAGINA || (totalePagine !== null && n >= totalePagine)
      if (righe.length >= limite) return { righe: righe.slice(0, limite), troncato: !finite || righe.length > limite }
      if (finite || n >= 1000) return { righe, troncato: false }
    }
  }

  const variante = (v: any, prodotto: any): VarianteEsterna => ({
    id: String(v.id),
    sku: testo(v.sku, 80) || null,
    opzioni: Object.fromEntries(
      (Array.isArray(v.attributes) ? v.attributes : [])
        .map((a: any) => [testo(a?.name, 80), testo(a?.option, 100)])
        .filter(([nome, valore]: string[]) => nome && valore)
    ),
    prezzo: numero(v.price ?? v.regular_price),
    scorte: (v.manage_stock ?? prodotto?.manage_stock) ? scorte(v.stock_quantity) : null,
  })

  return {
    fonte: `woocommerce:${base.host}`,

    async prodotti(limite) {
      const { righe, troncato } = await elenco("/products", limite)
      const avvisi: string[] = []
      const elementi: ProdottoEsterno[] = []
      for (const p of righe) {
        let varianti: VarianteEsterna[]
        if (p?.type === "variable") {
          const lette = await elenco(`/products/${encodeURIComponent(String(p.id))}/variations`, MAX_VARIANTI)
          if (lette.troncato) avvisi.push(`«${testo(p.name)}»: lette solo le prime ${MAX_VARIANTI} varianti`)
          varianti = lette.righe.map((v) => variante(v, p))
        } else {
          varianti = [variante({ ...p, attributes: [] }, p)]
        }
        if (!varianti.length) varianti = [variante({ ...p, attributes: [] }, p)]
        elementi.push({
          id: String(p.id),
          titolo: testo(p.name) || `Prodotto ${p.id}`,
          descrizione: testoDaHtml(p.description || p.short_description),
          stato: STATI[p.status] ?? "bozza",
          categoria: testo(p.categories?.[0]?.name, 150) || null,
          foto: foto((Array.isArray(p.images) ? p.images : []).map((i: any) => i?.src)),
          varianti,
        })
      }
      return { elementi, troncato, avvisi } satisfies Letti<ProdottoEsterno>
    },

    async clienti(limite) {
      const { righe, troncato } = await elenco("/customers", limite)
      const elementi: ClienteEsterno[] = righe.map((c) => ({
        id: String(c.id),
        email: email(c.email ?? c.billing?.email),
        nome: testo(c.first_name ?? c.billing?.first_name, 100),
        cognome: testo(c.last_name ?? c.billing?.last_name, 100),
        telefono: testo(c.billing?.phone, 40) || null,
        newsletter: null,
      }))
      return { elementi, troncato, avvisi: [] }
    },

    async ordini(limite) {
      const { righe, troncato } = await elenco("/orders", limite)
      const elementi: OrdineEsterno[] = righe.map((o) => ({
        id: String(o.id),
        numero: testo(o.number, 40) || String(o.id),
        data: testo(o.date_created_gmt ? `${o.date_created_gmt}Z` : o.date_created, 40) || null,
        stato: testo(o.status, 40) || "sconosciuto",
        valuta: testo(o.currency, 3).toUpperCase() || "EUR",
        totale: numero(o.total) ?? 0,
        email: email(o.billing?.email),
        cliente_id: o.customer_id ? String(o.customer_id) : null,
        righe: (Array.isArray(o.line_items) ? o.line_items : []).slice(0, 200).map((r: any) => ({
          sku: testo(r.sku, 80) || null,
          titolo: testo(r.name) || "Articolo",
          quantita: Math.max(0, Math.trunc(numero(r.quantity) ?? 0)),
          prezzo: numero(r.price) ?? 0,
        })),
      }))
      return { elementi, troncato, avvisi: [] }
    },
  }
}
