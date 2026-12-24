import type { ExecArgs } from "@medusajs/framework/types"
import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { aggiornaProdotto } from "../api/admin/ishtar/catalogo/aggiornamento"
import { GET as leggiCatalogo } from "../api/admin/ishtar/catalogo/route"
import { calcolaConto } from "../api/admin/cassa/lib/conto"
import { contestoCassa } from "../api/admin/cassa/lib/contesto"
import { leggiOfferteInVendita } from "../api/admin/cassa/lib/in-vendita"
import { registraVendita } from "../api/admin/cassa/lib/vendita"
import { leggiScorte } from "../api/admin/magazzino/lib/scorte"
import { POST as mettiDaParte } from "../api/admin/magazzino/riserve/route"
import { confermaBozza, creaBozza } from "../api/admin/ordini/lib/bozze"
import { annulla } from "../api/admin/ordini/lib/pagamento"
import { aggiornaProdottoCatalogoWorkflow, esegui } from "../workflows/catalogo/salvataggio-prodotto"
import { DB_PROVA } from "./prova-resi"

/**
 * Concorrenza (piani, ticket 01 e 03): l'ultimo pezzo venduto due volte nello stesso istante, due salvataggi dello stesso
 * prodotto insieme, un salvataggio che si interrompe a metà. Gira SOLO sulla copia temporanea del database.
 */
export default async function ({ container }: ExecArgs) {
  const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const { rows } = await pg.raw("select current_database() as nome")
  if (rows[0].nome !== DB_PROVA || !new URL(process.env.DATABASE_URL!).pathname.endsWith(`/${DB_PROVA}`)) throw Error("Questa prova gira solo sulla copia temporanea del database")

  let falliti = 0
  const controlla = (nome: string, ok: boolean, detto: unknown = "") => {
    if (!ok) falliti += 1
    console.log(`${ok ? "OK " : "NO "} ${nome}${ok ? "" : ` → ${JSON.stringify(detto)}`}`)
  }
  try {
    const [utente] = await container.resolve(Modules.USER).listUsers({}, { take: 1 })
    const req = { scope: container, auth_context: { actor_id: utente.id, actor_type: "user" }, permissions: { margini: "manage" }, query: {}, params: {} } as unknown as AuthenticatedMedusaRequest
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const contesto = await contestoCassa(container)
    const [offerta] = (await leggiOfferteInVendita(container, {}, contesto.valuta)).filter((o) => o.prezzo > 0)
    const { data } = await query.graph({ entity: "offer", fields: ["seller_id", "inventory_item_link.inventory_item.id"], filters: { id: offerta.id } })
    const legame = data[0] as unknown as { seller_id: string; inventory_item_link: { inventory_item: { id: string } }[] }
    const riga = async () => (await leggiScorte(req)).righe.find((r) => r.articolo_id === legame.inventory_item_link[0].inventory_item.id && r.azienda_id === legame.seller_id)!
    await container.resolve(Modules.PRODUCT).updateProducts(offerta.prodotto_id, { status: "published" })
    const lascia = async (pezzi: number) => {
      const r = await riga()
      if (r.disponibili !== pezzi) await container.resolve(Modules.INVENTORY).adjustInventory(r.articolo_id, r.deposito_id, pezzi - r.disponibili)
    }
    const vendi = async () => {
      const conto = await calcolaConto(container, contesto, [{ offerta_id: offerta.id, quantita: 1 }], null)
      return registraVendita(req, { righe: [{ offerta_id: offerta.id, quantita: 1 }], metodo: "carta", totale_atteso: conto.totale } as never)
    }
    const indirizzo = { nome: "Prova Insieme", via: "Via di prova 1", citta: "Torino", cap: "10100", paese: "it" }
    const bozza = () => creaBozza(req, { email: "prova-concorrenza@example.com", righe: [{ offerta_id: offerta.id, quantita: 1 }], indirizzo, consegna: { nome: "Standard", importo: 0 } }).then((x) => x.id)
    const insieme = async (nome: string, prove: (() => Promise<unknown>)[]) => {
      const esiti = await Promise.allSettled(prove.map((f) => f()))
      const riusciti = esiti.filter((e) => e.status === "fulfilled").length
      const r = await riga()
      const no = esiti.filter((e): e is PromiseRejectedResult => e.status === "rejected").map((e) => (e.reason as Error).message)
      controlla(`${nome}: uno solo ci riesce`, riusciti === 1, { riusciti, no })
      controlla(`${nome}: disponibili zero, mai sotto`, r.disponibili === 0 && r.giacenza >= 0, { disponibili: r.disponibili, giacenza: r.giacenza })
      controlla(`${nome}: all'altro si dice che non ce n'è più`, no.every((m) => /left|^Only \d+ units/i.test(m)), no)
    }

    await lascia(1)
    await insieme("ultimo pezzo, due casse", [vendi, vendi])
    await lascia(1)
    const [b1, b2] = [await bozza(), await bozza()]
    await insieme("ultimo pezzo, due ordini online", [() => confermaBozza(req, b1, {}), () => confermaBozza(req, b2, {})])
    await lascia(1)
    const b3 = await bozza()
    await insieme("ultimo pezzo, cassa e online insieme", [vendi, () => confermaBozza(req, b3, {})])

    // Due persone mettono da parte a mano lo stesso ultimo pezzo.
    await lascia(1)
    const daParte = async () => {
      const r = await riga()
      const res = { status: () => res, json: () => {} }
      await mettiDaParte({ ...req, body: { articolo_id: r.articolo_id, deposito_id: r.deposito_id, quantita: 1 } } as never, res as never)
    }
    await insieme("ultimo pezzo, due riserve a mano", [daParte, daParte])

    // Una prenotazione torna libera quando l'ordine si annulla.
    await lascia(3)
    const b4 = await bozza()
    await confermaBozza(req, b4, {})
    controlla("ordine confermato: un pezzo prenotato", (await riga()).disponibili === 2, await riga())
    await annulla(req, b4)
    controlla("ordine annullato: il pezzo torna disponibile", (await riga()).disponibili === 3, await riga())

    // ── Salvataggi del catalogo ──
    const { data: negozi } = await query.graph({ entity: "store", fields: ["metadata"], pagination: { take: 1 } })
    const config = (negozi[0] as unknown as { metadata: { ishtar_catalog: Parameters<typeof aggiornaProdotto>[1] } }).metadata.ishtar_catalog
    type Scheda = { id: string; sku: string; name: string; price: number; stock: number }
    const catalogo = async () => {
      let corpo: { products: Scheda[] } | null = null
      await leggiCatalogo(req, { json: (x: never) => { corpo = x } } as unknown as MedusaResponse)
      return corpo!.products
    }
    const prima = (await catalogo()).find((p) => p.id === offerta.prodotto_id)!
    const salva = (campi: Record<string, { prima: unknown[]; dopo: unknown }>) => aggiornaProdotto(req, config, { id: prima.id, sku: prima.sku, campi, movimenti: [] } as never)
    const nomi = await Promise.allSettled([salva({ name: { prima: [prima.name], dopo: "Nome uno" } }), salva({ name: { prima: [prima.name], dopo: "Nome due" } })])
    const vinto = nomi.findIndex((n) => n.status === "fulfilled")
    controlla("stesso campo da due finestre: una salva, l'altra riceve il conflitto", nomi.filter((n) => n.status === "fulfilled").length === 1 && nomi.some((n) => n.status === "rejected" && n.reason?.name === "ConflittoModifica"), nomi.map((n) => n.status))
    const dopo = (await catalogo()).find((p) => p.id === prima.id)!
    controlla("resta il nome di chi ha salvato", dopo.name === ["Nome uno", "Nome due"][vinto], dopo.name)
    const campi = await Promise.allSettled([salva({ price: { prima: [prima.price], dopo: 31.5 } }), salva({ name: { prima: [dopo.name], dopo: "Nome tre" } })])
    const due = (await catalogo()).find((p) => p.id === prima.id)!
    controlla("campi diversi da due finestre: restano tutti e due", campi.every((c) => c.status === "fulfilled") && due.price === 31.5 && due.name === "Nome tre", { price: due.price, name: due.name })

    // Nome, scorte e punto di riordino si scrivono, poi il prezzo fallisce: deve tornare tutto com'era.
    const foto = async () => {
      const r = await riga()
      const p = (await catalogo()).find((x) => x.id === prima.id)
      return JSON.stringify({ p, giacenza: r.giacenza, in_arrivo: r.in_arrivo, movimenti: r.movimenti.length, soglia: r.soglia })
    }
    const intatto = await foto()
    const { data: schedaPrima } = await query.graph({ entity: "product", fields: ["metadata"], filters: { id: prima.id } })
    const genere = (schedaPrima[0] as { metadata?: Record<string, unknown> }).metadata?.genere
    const r = await riga()
    const esito = await esegui(aggiornaProdottoCatalogoWorkflow, container, {
      id: prima.id,
      prodotto: { title: "Nome a metà", metadata: { genere: "Prova a metà" } },
      scorte: { voce: r.articolo_id, deposito: r.deposito_id, azienda: legame.seller_id, nome_deposito: "", movimenti: [{ id: "prova-a-meta-0001", differenza: 5, in_arrivo: 0, motivo: "rettifica" }], conteggio: undefined, chi: "prova", quando: new Date().toISOString() },
      offerta: { id: "offer_che_non_esiste", prices: [{ amount: 1, currency_code: contesto.valuta }] },
      soglia: { voci: [r.articolo_id], valore: 77 },
      updated_by: utente.id,
    } as never)
    controlla("il prezzo fallisce: il salvataggio risulta annullato", esito.esito === "annullato", esito.esito)
    const tornato = await foto()
    controlla("nome, scorte, storico e punto di riordino come prima", tornato === intatto, { intatto, tornato })
    const { data: genereDopo } = await query.graph({ entity: "product", fields: ["metadata"], filters: { id: prima.id } })
    controlla("il genere della scheda è tornato quello di prima", (genereDopo[0] as { metadata?: Record<string, unknown> }).metadata?.genere === genere, genereDopo[0])
  } catch (errore) {
    falliti += 1
    console.log(`NO  prova interrotta → ${(errore as Error).message}\n${(errore as Error).stack?.split("\n").slice(1, 5).join("\n")}`)
  }
  console.log(falliti ? `ESITO: ${falliti} controlli falliti` : "ESITO: tutti i controlli passati")
  if (falliti) process.exitCode = 1
}
