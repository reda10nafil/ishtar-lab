import type { ExecArgs } from "@medusajs/framework/types"
import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { contestoCassa } from "../api/admin/cassa/lib/contesto"
import { leggiOfferteInVendita } from "../api/admin/cassa/lib/in-vendita"
import { creaProdotto } from "../api/admin/catalogo/comune/creazione"
import { POST as conta } from "../api/admin/magazzino/conteggio/route"
import { rilasciaScadute } from "../api/admin/magazzino/lib/riserve"
import { leggiScorte } from "../api/admin/magazzino/lib/scorte"
import { eseguiScorte } from "../api/admin/magazzino/lib/scrittura"
import { GET as movimenti } from "../api/admin/magazzino/movimenti/route"
import { DELETE as togli } from "../api/admin/magazzino/riserve/[id]/route"
import { GET as elenco, POST as metti } from "../api/admin/magazzino/riserve/route"
import { POST as rilasciaOra } from "../api/admin/magazzino/riserve/scadute/route"
import { creaBozza } from "../api/admin/ordini/lib/bozze"
import { eseguiAzione } from "../api/admin/ordini/lib/evasione"
import { GET as registro } from "../api/admin/registro/route"
// Le frasi del registro si caricano con le rotte, che «medusa exec» non avvia.
import "../api/rotte/magazzino"
import rilasciaRiserveScadute from "../jobs/rilascia-riserve"
import { DB_PROVA } from "./prova-resi"

/**
 * Prova dal vivo del magazzino nel pannello (piani, ticket 03): storico firmato e senza tagli, riserve con scadenza e loro
 * rilascio, conteggio con verbale. Gira SOLO sulla copia temporanea: `node backend/infra/prova-resi.mjs magazzino`.
 */
export default async function ({ container }: ExecArgs) {
  const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const { rows } = await pg.raw("select current_database() as nome")
  if (rows[0].nome !== DB_PROVA || !new URL(process.env.DATABASE_URL!).pathname.endsWith(`/${DB_PROVA}`)) throw Error("Questa prova gira solo sulla copia temporanea del database")

  let falliti = 0
  const controlla = (nome: string, ok: boolean, detto: unknown = "") => {
    if (!ok) falliti += 1
    console.log(`${ok ? "OK " : "NO "} ${nome}${ok ? "" : ` → ${JSON.stringify(detto)?.slice(0, 900)}`}`)
  }

  try {
    const [utente] = await container.resolve(Modules.USER).listUsers({}, { take: 1 })
    const chiama = async (rotta: (req: never, res: never) => Promise<unknown>, { corpo = {}, cerca = {}, id = "" }: { corpo?: object; cerca?: object; id?: string } = {}) => {
      const esito = { stato: 200, corpo: null as any }
      const res = { status: (n: number) => { esito.stato = n; return res }, json: (x: unknown) => { esito.corpo = x } } as unknown as MedusaResponse
      const req = { scope: container, auth_context: { actor_id: utente.id, actor_type: "user" }, query: cerca, params: { id }, body: corpo } as unknown as AuthenticatedMedusaRequest
      await rotta(req as never, res as never).catch((errore: Error) => { esito.stato = 400; esito.corpo = { message: errore.message } })
      return esito
    }
    const req = { scope: container, auth_context: { actor_id: utente.id, actor_type: "user" }, query: {}, params: {} } as unknown as AuthenticatedMedusaRequest
    const magazzino = container.resolve(Modules.INVENTORY)
    const contesto = await contestoCassa(container)
    const [offerta] = (await leggiOfferteInVendita(container, {}, contesto.valuta)).filter((o) => o.prezzo > 0)
    const { data } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({ entity: "offer", fields: ["seller_id", "product_id", "inventory_item_link.inventory_item.id"], filters: { id: offerta.id } })
    const legame = data[0] as unknown as { seller_id: string; product_id: string; inventory_item_link: { inventory_item: { id: string } }[] }
    const articolo = legame.inventory_item_link[0].inventory_item.id
    const tutte = async () => (await leggiScorte(req)).righe
    const riga = async (id = articolo) => (await tutte()).find((r) => r.articolo_id === id && r.azienda_id === legame.seller_id)!
    const v = await riga()
    await container.resolve(Modules.PRODUCT).updateProducts(legame.product_id, { status: "published" })
    await magazzino.adjustInventory(articolo, v.deposito_id, 12 - v.disponibili)
    const liberi = async () => (await riga()).disponibili
    const attive = async () => (await chiama(elenco, { cerca: { limit: "200" } })).corpo
    const passata = new Date(Date.now() - 60_000).toISOString()
    const voci = async () => (await chiama(registro)).corpo.voci as { chi: string; azione: string }[]

    // ── Riserve ──
    const riserva = (dati: object) => chiama(metti, { corpo: { articolo_id: articolo, deposito_id: v.deposito_id, quantita: 1, ...dati } })
    const vecchia = await riserva({ scade_il: passata })
    controlla("una scadenza già passata è rifiutata", vecchia.stato === 400 && /already passed/.test(vecchia.corpo.message), vecchia)
    const domani = new Date(Date.now() + 86_400_000).toISOString()
    const [scade, resta, senza] = [await riserva({ quantita: 2, scade_il: domani, descrizione: "Per la cliente di prova" }), await riserva({ scade_il: domani }), await riserva({})]
    controlla("tre riserve manuali: quattro pezzi in meno", (await liberi()) === 8, await liberi())
    const { id: ordine } = await creaBozza(req, {
      email: "prova-magazzino@example.com", righe: [{ offerta_id: offerta.id, quantita: 1 }], conferma: true,
      indirizzo: { nome: "Prova Magazzino", via: "Via di prova 1", citta: "Torino", cap: "10100", paese: "it" }, consegna: { nome: "Prova", importo: 0 },
    })
    const lette = await attive()
    const diOrdine = lette.riserve.find((r: any) => r.origine === "ordine")
    const [{ display_id }] = await container.resolve(Modules.ORDER).listOrders({ id: [ordine] }, { select: ["id", "display_id"] })
    controlla("la riserva dell'ordine si vede, con il suo numero", diOrdine?.ordine === display_id, { diOrdine, display_id })
    const mia = lette.riserve.find((r: any) => r.id === scade.corpo.id)
    controlla("riserva manuale: chi, quando scade e la nota", mia?.creata_da === utente.email && mia.scade_il === domani && mia.descrizione === "Per la cliente di prova" && !mia.scaduta, mia)

    // Si sposta la scadenza nel passato, anche su quella dell'ordine: quella non deve muoversi.
    const sposta = (id: string) => magazzino.updateReservationItems([{ id, metadata: { creata_da: utente.email, scade_il: passata } }] as never)
    await sposta(scade.corpo.id)
    await sposta(diOrdine.id)
    controlla("una sola risulta scaduta", (await attive()).scadute === 1, (await attive()).riserve.map((r: any) => [r.origine, r.scaduta]))
    const prima = await liberi()
    // Contate nel database: l'elenco del registro mostra solo le ultime cento.
    const automatiche = async () => (await pg.raw("select count(*)::int as n from voce_registro where attore_tipo = 'sistema'")).rows[0].n as number
    const righePrima = await automatiche()
    // Due giri nello stesso istante: la merce torna libera una volta sola.
    const giri = await Promise.all([rilasciaScadute(container, "Automatic"), rilasciaScadute(container, "Automatic")])
    controlla("due rilasci insieme: uno solo la toglie, i pezzi tornano una volta", giri[0].rilasciate.length + giri[1].rilasciate.length === 1 && (await liberi()) === prima + 2, { giri: giri.map((g) => g.rilasciate.length), prima, ora: await liberi() })
    const rimaste = (await attive()).riserve.map((r: any) => r.id)
    controlla("restano quella non scaduta, quella senza scadenza e quella dell'ordine", [resta.corpo.id, senza.corpo.id, diOrdine.id].every((id) => rimaste.includes(id)) && !rimaste.includes(scade.corpo.id), rimaste)
    await rilasciaRiserveScadute(container)
    controlla("un giro senza niente da rilasciare non scrive nel registro", (await automatiche()) === righePrima, await automatiche())
    await sposta(resta.corpo.id)
    await rilasciaRiserveScadute(container)
    const [ultima] = await voci()
    controlla("il giro orario rilascia e lascia una riga nel registro, senza una persona", (await automatiche()) === righePrima + 1 && ultima.azione === "Expired reservation released" && ultima.chi === "Automatic", ultima)
    await sposta(senza.corpo.id)
    const pulsante = await chiama(rilasciaOra)
    controlla("il pulsante rilascia quelle scadute e dice quante", pulsante.corpo?.rilasciate === 1 && pulsante.corpo.unita === 1 && pulsante.corpo.rimaste === 0, pulsante)
    const amano = await riserva({})
    const tolta = await chiama(togli, { id: amano.corpo.id })
    const ancora = await chiama(togli, { id: amano.corpo.id })
    const vietata = await chiama(togli, { id: diOrdine.id })
    controlla("una riserva manuale si toglie una volta; quella di un ordine mai", tolta.corpo?.eliminata === true && ancora.stato === 400 && /belongs to an order/.test(vietata.corpo.message), { tolta, ancora, vietata })
    const storia = (await chiama(elenco, { cerca: { stato: "rilasciate", limit: "200" } })).corpo.riserve
    const motivo = (id: string) => { const r = storia.find((x: any) => x.id === id)?.rilascio; return r && [r.motivo, r.chi] }
    controlla("delle riserve tolte resta chi e perché", JSON.stringify([motivo(scade.corpo.id), motivo(senza.corpo.id), motivo(amano.corpo.id)]) === JSON.stringify([["scaduta", "Automatic"], ["scaduta", utente.email], ["a_mano", utente.email]]), storia)
    controlla("alla fine resta impegnato solo il pezzo dell'ordine", (await riga()).riservate === v.riservate + 1, { ora: (await riga()).riservate, prima: v.riservate })

    // ── Autore di un'evasione fatta dall'amministratore ──
    for (const azione of ["conferma", "prepara"] as const) await eseguiAzione(req, ordine, legame.seller_id, azione, "admin", {})
    const evasa = (await riga()).movimenti[0]
    controlla("l'evasione è firmata da chi l'ha fatta, non «Company»", evasa?.chi === utente.email && evasa.differenza === -1, evasa)

    // ── Conteggio ──
    const foto = async () => new Map((await tutte()).map((r) => [r.id, JSON.stringify([r.giacenza, r.riservate, r.in_arrivo, r.ultimo_conteggio, r.movimenti.length])]))
    const altra = (await tutte()).find((r) => r.articolo_id !== articolo && r.giacenza > 0)!
    const [g1, g2] = [(await riga()).giacenza, altra.giacenza]
    const intatte = await foto()
    const id = "cnt-20261223-abc123"
    const righe = [{ articolo_id: articolo, deposito_id: v.deposito_id, prima: g1, contata: g1 - 2 }, { articolo_id: altra.articolo_id, deposito_id: altra.deposito_id, prima: g2, contata: g2 }]
    const spostato = await chiama(conta, { corpo: { id, righe: [{ ...righe[0], prima: g1 + 1 }, righe[1]] } })
    controlla("giacenza cambiata da quando si è iniziato: 412 con la riga, e non si scrive niente", spostato.stato === 412 && spostato.corpo.conflitti?.[0]?.attuale === g1 && JSON.stringify([...(await foto())]) === JSON.stringify([...intatte]), spostato)
    const fatto = await chiama(conta, { corpo: { id, righe, nota: "Scaffale di prova" } })
    controlla("conteggio registrato: due contati, uno cambiato", fatto.stato === 200 && fatto.corpo.contati === 2 && fatto.corpo.cambiati === 1 && fatto.corpo.differenza === -2 && fatto.corpo.chi === utente.email, fatto)
    const dopo = await foto()
    const toccate = [...dopo].filter(([k, x]) => x !== intatte.get(k)).map(([k]) => k).sort()
    controlla("tutte le altre scorte sono rimaste identiche", JSON.stringify(toccate) === JSON.stringify([v.id, altra.id].sort()), toccate)
    const conto = (await riga()).movimenti[0]
    controlla("nello storico: prima, dopo, chi, nota e il conteggio da cui viene", conto.prima === g1 && conto.dopo === g1 - 2 && conto.tipo === "conteggio" && conto.chi === utente.email && conto.nota === "Scaffale di prova" && conto.id.startsWith(`${id}-`), conto)
    const ripetuto = await chiama(conta, { corpo: { id, righe, nota: "Scaffale di prova" } })
    controlla("mandato due volte: stesso verbale, scorte ferme", JSON.stringify(ripetuto.corpo?.righe) === JSON.stringify(fatto.corpo.righe) && (await riga()).giacenza === g1 - 2 && (await riga()).movimenti[0].id === conto.id, ripetuto)

    // ── Storico oltre i 100 ──
    const quanti = (await riga()).movimenti.length
    const base = { voce: articolo, deposito: v.deposito_id, azienda: legame.seller_id, nome_deposito: "" }
    for (let i = 0; i < 104; i += 8) {
      await eseguiScorte(req, [{ ...base, movimenti: Array.from({ length: 8 }, (_, n) => ({ id: `prova-${i + n}`, differenza: (i + n) % 2 ? -1 : 1, in_arrivo: 0, motivo: "rettifica" })) }], utente.email)
    }
    const nelLivello = (await riga()).movimenti.length
    const [{ n }] = (await pg.raw("select count(*)::int as n from movimento_scorta where articolo_id = ?", [articolo])).rows
    const tutti = (await chiama(movimenti, { cerca: { q: v.sku, tutte: "1" } })).corpo.movimenti.filter((m: any) => m.articolo_id === articolo)
    controlla("oltre i 100 i più vecchi passano in archivio e l'elenco li ha tutti, una volta sola", nelLivello === 100 && n === quanti + 104 - 100 && tutti.length === quanti + 104 && new Set(tutti.map((m: any) => m.id)).size === tutti.length, { nelLivello, archivio: n, tutti: tutti.length, attesi: quanti + 104 })
    controlla("il più vecchio di tutti c'è ancora", tutti.some((m: any) => m.id === conto.id), tutti.at(-1))

    // ── Carico iniziale ──
    const sku = `PROVA-MAG-${Date.now()}`
    const { data: categorie } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({ entity: "product_category", fields: ["id"], pagination: { take: 1 } })
    await creaProdotto(container, {
      scheda: { titolo: "Prova magazzino", descrizione: "", categoria_id: (categorie[0] as { id: string } | undefined)?.id, foto: [], genere: null, composizione: null, prezzo_cessione: 5 },
      varianti: [{ titolo: "Unica", sku, quantita: 24 }], stato: "draft", aziendaId: legame.seller_id, autore: utente.id, firma: utente.id, prezzoVendita: 10, legaSubito: true,
    } as never)
    const nata = (await tutte()).find((r) => r.sku === sku)
    const carico = nata?.movimenti[0]
    controlla("prodotto nuovo: i primi 24 pezzi sono un carico firmato, da zero", nata?.giacenza === 24 && nata.movimenti.length === 1 && carico?.prima === 0 && carico.dopo === 24 && carico.chi === utente.email, nata?.movimenti)
  } catch (errore) {
    falliti += 1
    console.log(`NO  prova interrotta → ${(errore as Error).message}\n${(errore as Error).stack?.split("\n").slice(1, 5).join("\n")}`)
  }
  console.log(falliti ? `ESITO: ${falliti} controlli falliti` : "ESITO: tutti i controlli passati")
  if (falliti) process.exitCode = 1
}
