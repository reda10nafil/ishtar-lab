import type { ExecArgs } from "@medusajs/framework/types"
import type { AuthenticatedMedusaRequest } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { calcolaConto } from "../api/admin/cassa/lib/conto"
import { contestoCassa } from "../api/admin/cassa/lib/contesto"
import { leggiOfferteInVendita } from "../api/admin/cassa/lib/in-vendita"
import { annullaVendita, registraVendita } from "../api/admin/cassa/lib/vendita"
import { creaBozza } from "../api/admin/ordini/lib/bozze"
import { eseguiAzione } from "../api/admin/ordini/lib/evasione"
import { creaReso, elencoResi, eseguiReso } from "../api/admin/ordini/lib/resi"
import { leggiOrdini } from "../api/admin/ordini/lib/lettura"
import { rendibiliDi } from "../api/admin/ordini/lib/richieste"
import { leggiScorte } from "../api/admin/magazzino/lib/scorte"
import { creaPromozione } from "../api/admin/sconti/promozioni"

export const DB_PROVA = "ishtar_resi_prova"

/**
 * Prova dal vivo dei resi: alla cassa e online, rimessi in vendita o scartati. Un reso ricevuto non si annulla e un ordine
 * non si cancella: per questo gira SOLO su una copia temporanea del database, che `infra/prova-resi.mjs` crea e poi elimina.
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
  const vicino = (a: number, b: number) => Math.abs(a - b) < 0.011

  try {
    const [utente] = await container.resolve(Modules.USER).listUsers({}, { take: 1 })
    const req = { scope: container, auth_context: { actor_id: utente.id, actor_type: "user" }, query: {}, params: {} } as unknown as AuthenticatedMedusaRequest
    const contesto = await contestoCassa(container)
    const [offerta] = (await leggiOfferteInVendita(container, {}, contesto.valuta)).filter((o) => o.prezzo > 0)
    if (!offerta) throw Error("nessuna offerta in vendita nella copia")

    const { data } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({ entity: "offer", fields: ["id", "seller_id", "product_id", "inventory_item_link.inventory_item.id"], filters: { id: offerta.id } })
    const legame = data[0] as unknown as { seller_id: string; product_id: string; inventory_item_link: { inventory_item: { id: string } }[] }
    const riga = async () => (await leggiScorte(req)).righe.find((r) => r.articolo_id === legame.inventory_item_link[0].inventory_item.id && r.azienda_id === legame.seller_id)
    const voce = await riga()
    if (!voce) throw Error("scorte dell'offerta non trovate")
    // Copia usa e getta: dieci pezzi bastano per tutte le prove, e per l'ordine online il prodotto va pubblicato.
    await container.resolve(Modules.PRODUCT).updateProducts(legame.product_id, { status: "published" })
    await container.resolve(Modules.INVENTORY).adjustInventory(voce.articolo_id, voce.deposito_id, 10)
    const giacenza = async () => (await riga())!.giacenza
    const storico = async () => (await riga())!.movimenti.length
    const ordine = async (id: string) => (await leggiOrdini(container, { id }))[0]
    const reso = async (id: string) => (await elencoResi(req, "tutti")).resi.find((r) => r.id === id)!
    const vendi = async (quantita: number) => {
      const conto = await calcolaConto(container, contesto, [{ offerta_id: offerta.id, quantita }], null)
      return registraVendita(req, { righe: [{ offerta_id: offerta.id, quantita }], metodo: "carta", totale_atteso: conto.totale } as never)
    }

    // 1. Cassa: due pezzi venduti, uno reso e rimesso in vendita.
    const inizio = await giacenza()
    const v1 = await vendi(2)
    const [r1] = (await ordine(v1.id)).items!
    controlla("vendita alla cassa: due pezzi escono", (await giacenza()) === inizio - 2, { inizio, ora: await giacenza() })
    controlla("alla cassa due pezzi rendibili, senza spedizione", rendibiliDi(r1, true) === 2 && rendibiliDi(r1, false) === 0, r1.detail)
    const troppi = await messaggio(() => creaReso(req, { ordine_id: v1.id, righe: [{ id: r1.id, quantita: 3 }] }))
    controlla("tre pezzi su due: rifiuto", /Only 2/.test(troppi), troppi)
    const strano = await messaggio(() => creaReso(req, { ordine_id: v1.id, destinazione: "boh", righe: [{ id: r1.id, quantita: 1 }] }))
    controlla("destinazione sconosciuta: rifiuto prima di creare", /goes back on sale/.test(strano) && (await elencoResi(req, "tutti")).resi.every((r) => r.ordine_id !== v1.id), strano)
    const primaStorico = await storico()
    const a = await reso(await creaReso(req, { ordine_id: v1.id, nota: "Taglia sbagliata", righe: [{ id: r1.id, quantita: 1 }], destinazione: "rimetti" }))
    controlla("reso al banco subito ricevuto, rimesso in vendita", a.fase === "ricevuto" && a.destinazione === "rimetti", a)
    controlla("il pezzo torna in giacenza una volta sola", (await giacenza()) === inizio - 1, { inizio, ora: await giacenza() })
    controlla("un movimento nello storico", (await storico()) === primaStorico + 1, { prima: primaStorico, ora: await storico() })
    controlla("importo di un pezzo su due", vicino(a.importo, offerta.prezzo) && vicino(a.rimborsabile, offerta.prezzo), { importo: a.importo, rimborsabile: a.rimborsabile, prezzo: offerta.prezzo })
    const annullo = await messaggio(() => annullaVendita(req, v1.id))
    controlla("una vendita con un reso non si annulla", /has a return/.test(annullo) && (await giacenza()) === inizio - 1, annullo)
    await eseguiReso(req, a.id, "rimborsa", { importo: offerta.prezzo })
    const a2 = await reso(a.id)
    controlla("rimborso registrato, la scelta resta", a2.fase === "rimborsato" && a2.destinazione === "rimetti" && vicino(a2.rimborso!.importo, offerta.prezzo), a2)

    // 2. Stessa vendita: il secondo pezzo scartato.
    const b = await reso(await creaReso(req, { ordine_id: v1.id, nota: "Difettoso", righe: [{ id: r1.id, quantita: 1 }], destinazione: "scarta" }))
    controlla("secondo pezzo scartato: ricevuto", b.fase === "ricevuto" && b.destinazione === "scarta", b)
    controlla("lo scarto non torna in giacenza e non scrive movimenti", (await giacenza()) === inizio - 1 && (await storico()) === primaStorico + 1, { ora: await giacenza(), storico: await storico() })
    controlla("lo scarto si rimborsa come gli altri", vicino(b.importo, offerta.prezzo) && vicino(b.rimborsabile, offerta.prezzo), { importo: b.importo, rimborsabile: b.rimborsabile, prezzo: offerta.prezzo })
    const [dopo] = (await ordine(v1.id)).items!
    controlla("non resta niente da rendere", rendibiliDi(dopo, true) === 0, dopo.detail)
    const ancora = await messaggio(() => creaReso(req, { ordine_id: v1.id, righe: [{ id: r1.id, quantita: 1 }] }))
    controlla("un terzo reso: rifiuto", /already being returned/.test(ancora), ancora)
    await eseguiReso(req, b.id, "rimborsa", { importo: offerta.prezzo })
    const finale = await ordine(v1.id)
    controlla("vendita rimborsata per intero", finale.payment_status === "refunded", { stato: finale.payment_status, riepilogo: finale.summary })

    // 3. Vendita senza resi: l'annullo funziona ancora.
    const v2 = await vendi(1)
    await annullaVendita(req, v2.id)
    controlla("annullo di una vendita senza resi: scorte come prima", (await giacenza()) === inizio - 1, await giacenza())

    // Con uno sconto si rende quello che è stato pagato, non il prezzo pieno.
    const codice = `PROVA-RESI-${Date.now()}`
    await creaPromozione(container, { codice, tipo: "percentuale", valore: 10, descrizione: "", minimo: null, attivo: true } as never)
    const scontato = await calcolaConto(container, contesto, [{ offerta_id: offerta.id, quantita: 2 }], codice)
    const v3 = await registraVendita(req, { righe: [{ offerta_id: offerta.id, quantita: 2 }], codice, metodo: "contanti", ricevuto: scontato.totale, totale_atteso: scontato.totale } as never)
    const [r3] = (await ordine(v3.id)).items!
    for (const pezzo of [1, 2]) {
      const s = await reso(await creaReso(req, { ordine_id: v3.id, righe: [{ id: r3.id, quantita: 1 }], destinazione: "scarta" }))
      controlla(`venduto con il 10% di sconto, pezzo ${pezzo}: importo pagato`, vicino(s.importo, scontato.totale / 2) && s.rimborsabile + 0.011 > s.importo, { importo: s.importo, rimborsabile: s.rimborsabile, pagato: scontato.totale })
      await eseguiReso(req, s.id, "rimborsa", { importo: Math.min(s.importo, s.rimborsabile) })
    }
    controlla("contanti: vendita scontata rimborsata per intero", (await ordine(v3.id)).payment_status === "refunded", (await ordine(v3.id)).summary)
    const base = await giacenza()

    // 4. Online: ricevuto dopo il viaggio, una volta rimesso e una volta scartato.
    const { id: online } = await creaBozza(req, {
      email: "prova-resi@example.com", righe: [{ offerta_id: offerta.id, quantita: 3 }], conferma: true,
      indirizzo: { nome: "Prova Resi", via: "Via di prova 1", citta: "Torino", cap: "10100", paese: "it" }, consegna: { nome: "Prova", importo: 0 },
    })
    const azienda = voce.azienda_id
    for (const azione of ["conferma", "prepara", "spedisci"] as const) await eseguiAzione(req, online, azienda, azione, "admin", {})
    const spedito = await giacenza()
    const [ro] = (await ordine(online)).items!
    // Prezzi online senza IVA: si rende quanto ha pagato il cliente, IVA compresa.
    const pagato = Number(ro.total) / 3
    controlla("online: tre pezzi spediti e rendibili", spedito === base - 3 && rendibiliDi(ro, false) === 3, { spedito, dettaglio: ro.detail })
    const c = await creaReso(req, { ordine_id: online, nota: "Non piace", righe: [{ id: ro.id, quantita: 1 }] })
    controlla("online il reso nasce richiesto, senza destinazione", (await reso(c)).fase === "richiesto" && (await reso(c)).destinazione === null, await reso(c))
    await eseguiReso(req, c, "approva", {})
    const sbagliata = await messaggio(() => eseguiReso(req, c, "ricevi", { destinazione: "boh" }))
    controlla("arrivo con scelta sconosciuta: rifiuto, resta approvato", /goes back on sale/.test(sbagliata) && (await reso(c)).fase === "approvato", sbagliata)
    await eseguiReso(req, c, "ricevi", { destinazione: "scarta" })
    controlla("online scartato: giacenza ferma", (await reso(c)).destinazione === "scarta" && (await giacenza()) === spedito, { ora: await giacenza() })
    const d = await creaReso(req, { ordine_id: online, nota: "Taglia", righe: [{ id: ro.id, quantita: 2 }] })
    await eseguiReso(req, d, "approva", {})
    await eseguiReso(req, d, "ricevi", undefined)
    const rd = await reso(d)
    controlla("online senza scelta: rimessi in vendita come prima", rd.destinazione === "rimetti" && (await giacenza()) === spedito + 2, { ora: await giacenza() })
    controlla("online non ancora pagato: importo dei due pezzi, niente da restituire", vicino(rd.importo, pagato * 2) && rd.rimborsabile === 0, { importo: rd.importo, rimborsabile: rd.rimborsabile, pagato })
  } catch (errore) {
    falliti += 1
    console.log(`NO  prova interrotta → ${(errore as Error).message}\n${(errore as Error).stack?.split("\n").slice(1, 5).join("\n")}`)
  }
  console.log(falliti ? `ESITO: ${falliti} controlli falliti` : "ESITO: tutti i controlli passati")
  if (falliti) process.exitCode = 1
}
