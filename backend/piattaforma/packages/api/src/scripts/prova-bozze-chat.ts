import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import type { ExecArgs } from "@medusajs/framework/types"
import type { AuthenticatedMedusaRequest } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { contestoCassa } from "../api/admin/cassa/lib/contesto"
import { leggiOfferteInVendita } from "../api/admin/cassa/lib/in-vendita"
import { rigaConversazione } from "../api/admin/conversazioni/lib/elenco"
import { servizioIngrosso } from "../api/admin/ingrosso/comune"
import { creaBozza, elencoBozze, eliminaBozza } from "../api/admin/ordini/lib/bozze"
import { leggiScorte } from "../api/admin/magazzino/lib/scorte"
import { CONVERSAZIONI_MODULE } from "../modules/conversazioni"
import type ConversazioniModuleService from "../modules/conversazioni/service"
import { DB_PROVA } from "./prova-resi"

/**
 * Prova dal vivo del ticket 24: una bozza eliminata sparisce per sempre senza toccare ordini e scorte, un ordine vero non si
 * elimina, e di ogni chat si sa di chi è l'ultimo messaggio. Gira SOLO sulla copia temporanea: `infra/prova-resi.mjs bozze-chat`.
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
  const messaggio = async (azione: () => Promise<unknown>) => {
    try {
      await azione()
      return ""
    } catch (errore) {
      return (errore as Error).message
    }
  }

  try {
    const [utente] = await container.resolve(Modules.USER).listUsers({}, { take: 1 })
    const req = { scope: container, auth_context: { actor_id: utente.id, actor_type: "user" }, query: {}, params: {} } as unknown as AuthenticatedMedusaRequest
    const contesto = await contestoCassa(container)
    const [offerta] = (await leggiOfferteInVendita(container, {}, contesto.valuta)).filter((o) => o.prezzo > 0)
    if (!offerta) throw Error("nessuna offerta in vendita nella copia")
    const conta = async (tabella: string) => Number((await pg.raw(`select count(*) as n from "${tabella}"`)).rows[0].n)
    const righeDi = async (id: string) => {
      const n: Record<string, number> = {}
      for (const t of ["order_item", "order_summary", "order_shipping"]) n[t] = Number((await pg.raw(`select count(*) as n from "${t}" where order_id = ? and deleted_at is null`, [id])).rows[0].n)
      return n
    }
    const scorte = async () => JSON.stringify((await leggiScorte(req)).righe.map((r) => [r.articolo_id, r.giacenza, r.disponibili]))
    const bozza = (conferma = false) =>
      creaBozza(req, {
        email: "prova-bozze@example.com", righe: [{ offerta_id: offerta.id, quantita: 1 }], conferma, nota: "Prova ticket 24",
        indirizzo: { nome: "Prova Bozze", via: "Via di prova 1", citta: "Torino", cap: "10100", paese: "it" }, consegna: { nome: "Prova", importo: 5 },
      })

    // Copia usa e getta: per entrare in un ordine il prodotto va pubblicato.
    await container.resolve(Modules.PRODUCT).updateProducts(offerta.prodotto_id, { status: "published" })

    // 1. Bozza eliminata.
    const ordiniPrima = await conta("order")
    const scortePrima = await scorte()
    const uno = await bozza()
    const altra = await bozza()
    const iniziali = (await elencoBozze(req)).bozze.map((b) => b.id)
    controlla("due bozze in elenco", iniziali.includes(uno.id) && iniziali.includes(altra.id), iniziali)
    const esito = await eliminaBozza(req, uno.id)
    controlla("bozza eliminata", esito.eliminata && esito.numero === uno.numero, esito)
    const elenco = (await elencoBozze(req)).bozze.map((b) => b.id)
    controlla("sparisce solo lei", !elenco.includes(uno.id) && elenco.includes(altra.id), elenco)
    controlla("nel database non resta l'ordine", (await conta("order")) === ordiniPrima + 1, await conta("order"))
    const resti = await righeDi(uno.id)
    controlla("né righe, totali o consegne sue", Object.values(resti).every((n) => n === 0), resti)
    controlla("scorte invariate", (await scorte()) === scortePrima)
    const due = await messaggio(() => eliminaBozza(req, uno.id))
    controlla("una seconda volta: non trovata", due === "Draft not found", due)

    // 2. Un ordine vero non si elimina da qui.
    const { data } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({ entity: "offer", fields: ["id", "seller_id", "inventory_item_link.inventory_item.id"], filters: { id: offerta.id } })
    const legame = data[0] as unknown as { seller_id: string; inventory_item_link: { inventory_item: { id: string } }[] }
    const voce = (await leggiScorte(req)).righe.find((r) => r.articolo_id === legame.inventory_item_link[0].inventory_item.id && r.azienda_id === legame.seller_id)!
    await container.resolve(Modules.INVENTORY).adjustInventory(voce.articolo_id, voce.deposito_id, 5)
    const vero = await bozza(true)
    const rifiuto = await messaggio(() => eliminaBozza(req, vero.id))
    controlla("bozza già diventata ordine: rifiuto, l'ordine resta", rifiuto === "Draft not found" && Object.values(await righeDi(vero.id)).some((n) => n > 0), rifiuto)

    // 3. Bozza di una trattativa all'ingrosso: la trattativa resta e può crearne un'altra.
    const ingrosso = servizioIngrosso(req)
    const rivenditore = await ingrosso.createRivenditores({ nome: "Prova rivenditore" } as never) as unknown as { id: string }
    const trattativa = await ingrosso.createTrattativas({ titolo: "Prova", rivenditore_id: rivenditore.id, ordine_id: altra.id } as never) as unknown as { id: string }
    await container.resolve(Modules.ORDER).updateOrders([{ id: altra.id, metadata: { ingrosso_trattativa_id: trattativa.id } }] as never)
    await eliminaBozza(req, altra.id)
    const dopo = await ingrosso.retrieveTrattativa(trattativa.id)
    controlla("trattativa rimasta, senza la bozza eliminata", dopo.ordine_id === null, dopo.ordine_id)

    // 4. Chat: di chi è l'ultimo messaggio, in qualunque stato.
    const chat = container.resolve<ConversazioniModuleService>(CONVERSAZIONI_MODULE)
    const arriva = (id_messaggio: string, testo: string, quando: Date) =>
      chat.registraInArrivo({ canale: "telegram", account: "prova", id_contatto: "c24", nome: "Prova", recapito: "@prova", id_messaggio, testo, quando } as never)
    const rispondi = (id_client: string, ultimo_visto: string) => chat.preparaUscita(conv, { testo: "Risposta", id_client, autore: { id: utente.id, nome: "Prova" }, ultimo_visto })
    const vista = async () => { const c = await chat.retrieveConversazione(conv); return [c.stato, rigaConversazione(c as never).ultima_direzione, c.ultimo_estratto] }
    const ora = Date.now()
    const { conversazione_id: conv, messaggio_id: m1 } = await arriva("1", "Ciao", new Date(ora - 60_000))
    controlla("messaggio del cliente: entrata", JSON.stringify(await vista()) === JSON.stringify(["aperta", "entrata", "Ciao"]), await vista())
    const { messaggio: r1 } = await rispondi("prova24-a", m1)
    controlla("risposta del negozio: uscita", JSON.stringify(await vista()) === JSON.stringify(["in_attesa", "uscita", "Risposta"]), await vista())
    await chat.esitoUscita(r1.id, { stato: "fallito", errore: "prova" })
    controlla("invio fallito: la chat torna al team, l'ultimo messaggio resta del negozio", JSON.stringify(await vista()) === JSON.stringify(["aperta", "uscita", "Risposta"]), await vista())
    await chat.updateConversaziones({ id: conv, stato: "chiusa" })
    controlla("chat conclusa: uscita", (await vista())[1] === "uscita", await vista())
    await arriva("0", "Vecchio", new Date(ora - 3_600_000))
    controlla("messaggio arrivato in ritardo: l'anteprima resta quella del negozio", (await vista())[1] === "uscita" && (await vista())[2] === "Risposta", await vista())
    await arriva("2", "Grazie", new Date(ora + 1000))
    controlla("nuovo messaggio del cliente: entrata", (await vista())[1] === "entrata", await vista())

    // 5. La migrazione riempie le chat già aperte: stesso comando, su una chat riportata a «non si sa».
    const cartella = path.join(__dirname, "..", "modules", "conversazioni", "migrations")
    const file = readdirSync(cartella).map((f) => readFileSync(path.join(cartella, f), "utf8")).find((t) => t.includes('set "ultima_direzione"'))
    const riempi = /addSql\(`(update "conversazione_cliente"[^`]+)`\)/.exec(file ?? "")?.[1]
    if (!riempi) throw Error("comando della migrazione non trovato")
    await pg.raw('update "conversazione_cliente" set "ultima_direzione" = null where id = ?', [conv])
    await pg.raw(riempi)
    controlla("migrazione: la direzione si ricava dai messaggi", (await vista())[1] === "entrata", await vista())
  } catch (errore) {
    falliti += 1
    console.log(`NO  prova interrotta → ${(errore as Error).message}\n${(errore as Error).stack?.split("\n").slice(1, 5).join("\n")}`)
  }
  console.log(falliti ? `ESITO: ${falliti} controlli falliti` : "ESITO: tutti i controlli passati")
  if (falliti) process.exitCode = 1
}
