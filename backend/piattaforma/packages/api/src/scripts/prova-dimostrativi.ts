import type { ExecArgs } from "@medusajs/framework/types"
import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { costiDi } from "../api/admin/analisi/lib/contesto"
import { POST as blocco } from "../api/admin/catalogo/blocco/route"
import { DA_VERIFICARE } from "../api/admin/catalogo/comune/dimostrativi"
import { aggiornaOfferta, leggiOfferte } from "../api/admin/catalogo/comune/offerte"
import { GET as leggiCatalogo, POST as salva } from "../api/admin/ishtar/catalogo/route"
import { DEMO_RESTA } from "../api/admin/ishtar/catalogo/salvataggio"
import { leggiScorte } from "../api/admin/magazzino/lib/scorte"
import { leggiSchede } from "../api/admin/outfit/lettura"
import { guardiaPubblicazione } from "../api/rotte/dimostrativi"
import type { Richiesta } from "../api/rotte/pubblicazione"
import { DB_PROVA } from "./prova-resi"

/**
 * Prova dal vivo dei dati dimostrativi e dei campi del catalogo (piani, ticket 04): pubblicazione bloccata senza verifica,
 * conferma degli importi con chi e quando, conferma che decade al cambio di prezzo, segno «dimostrativo» che non si
 * toglie, azioni in blocco e rotte native, costi esclusi dalle analisi e dal valore del magazzino, controlli per tipo
 * sul server. Gira SOLO sulla copia temporanea: `node backend/infra/prova-resi.mjs dimostrativi`.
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
    const permessi = { margini: "manage", products: "manage", inventory_items: "edit", "products.review": "edit" }
    const req = { scope: container, auth_context: { actor_id: utente.id, actor_type: "user" }, permissions: permessi, query: {}, params: {} } as unknown as AuthenticatedMedusaRequest
    const chiama = async (rotta: (req: never, res: never) => Promise<unknown>, corpo: object = {}) => {
      const esito = { stato: 200, corpo: null as any }
      const res = { status: (n: number) => { esito.stato = n; return res }, json: (x: unknown) => { esito.corpo = x } } as unknown as MedusaResponse
      await rotta({ ...req, body: corpo } as never, res as never).catch((errore: Error) => { esito.stato = 400; esito.corpo = { message: errore.message } })
      return esito
    }
    const catalogo = async () => (await chiama(leggiCatalogo)).corpo as { products: any[]; fields: any[]; modelli: any[] }
    const scheda = async (id: string) => (await catalogo()).products.find((p) => p.id === id)
    const modifica = (p: any, campi: Record<string, { prima: unknown[]; dopo: unknown }>) => chiama(salva, { modifica: { id: p.id, sku: p.sku, campi } })
    const conferma = (p: any, prezzo: number, costo?: number) => chiama(salva, { conferma: { id: p.id, sku: p.sku, prezzo, ...(costo === undefined ? {} : { costo }) } })
    const statoDb = async (id: string) => ((await container.resolve(ContainerRegistrationKeys.QUERY).graph({ entity: "product", fields: ["status"], filters: { id } })).data[0] as { status: string }).status

    const iniziale = await catalogo()
    controlla("modelli di campi per le 8 categorie nella lettura del catalogo", iniziale.modelli?.length === 8, iniziale.modelli?.map((m) => m.categoria))
    const bozze = iniziale.products.filter((p) => p.demo === true && p.status === "draft" && p.price > 0 && p.cost > 0 && !p.stock_locked)
    const [a, b, c, d] = bozze
    if (!d) throw Error(`servono 4 bozze dimostrative con prezzo e costo, trovate ${bozze.length}`)
    const giaPubblicato = iniziale.products.find((p) => p.demo === true && p.status === "active")
    controlla("bozza dimostrativa: prezzo e costo non contano come veri", a.verifica?.prezzo?.vero === false && a.verifica?.costo?.vero === false, a.verifica)

    // ── Pubblicazione dal pannello ──
    const rifiutata = await modifica(a, { status: { prima: ["draft"], dopo: "active" } })
    controlla("attivare un dimostrativo senza verifica: rifiutato", rifiutata.stato === 400 && rifiutata.corpo.message === DA_VERIFICARE, rifiutata)
    controlla("… e resta bozza nel database", (await statoDb(a.id)) === "draft")
    const sbagliata = await conferma(a, a.price + 1, a.cost)
    controlla("conferma con un prezzo diverso da quello attuale: 412, niente confermato", sbagliata.stato === 412 && /il prezzo è stato cambiato/.test(sbagliata.corpo.message) && (await scheda(a.id)).verifica.prezzo.vero === false, sbagliata)
    const buona = await conferma(a, a.price, a.cost)
    const firmata = buona.corpo?.product?.verifica
    controlla("conferma con gli importi visti: firmata con l'email e l'ora", buona.stato === 200 && firmata?.prezzo?.vero && firmata?.costo?.vero && firmata.prezzo.da === utente.email && !Number.isNaN(Date.parse(firmata.prezzo.quando)), buona)
    controlla("dopo la conferma resta dimostrativo (origine del dato)", (await scheda(a.id)).demo === true)
    const attivata = await modifica(a, { status: { prima: ["draft"], dopo: "active" } })
    controlla("verificato: si attiva ed è pubblicato", attivata.stato === 200 && attivata.corpo.product.status === "active" && (await statoDb(a.id)) === "published", attivata)

    // ── La conferma decade al cambio di prezzo ──
    await conferma(b, b.price, b.cost)
    const nuovoPrezzo = await modifica(b, { price: { prima: [b.price], dopo: b.price + 5 } })
    const dopoPrezzo = await scheda(b.id)
    controlla("prezzo cambiato dopo la conferma: torna da confermare (il costo resta confermato)", nuovoPrezzo.stato === 200 && dopoPrezzo.verifica.prezzo.vero === false && dopoPrezzo.verifica.costo.vero === true, dopoPrezzo.verifica)
    const bloccataDopo = await modifica(b, { status: { prima: ["draft"], dopo: "active" } })
    controlla("… e non si può pubblicare", bloccataDopo.stato === 400 && bloccataDopo.corpo.message === DA_VERIFICARE, bloccataDopo)

    // ── Costo vuoto: niente da confermare, la conferma del solo prezzo basta (prima restava «da confermare» per sempre) ──
    const [offertaD] = await leggiOfferte(container, { product_id: d.id })
    // Il prezzo di cessione sta nei metadati dell'offerta (uniti al primo livello): null lo svuota.
    await aggiornaOfferta(container, offertaD, { metadata: { prezzo_cessione: null } }, utente.id)
    const senzaCosto = await scheda(d.id)
    controlla("dimostrativo senza costo: il costo non è da confermare", senzaCosto.verifica.prezzo.vero === false && senzaCosto.verifica.costo.vero === true, senzaCosto.verifica)
    const soloPrezzo = await conferma(d, d.price)
    controlla("… confermato il solo prezzo, si può pubblicare", soloPrezzo.stato === 200 && soloPrezzo.corpo.product.verifica.prezzo.vero === true && (await modifica(d, { status: { prima: ["draft"], dopo: "active" } })).stato === 200, soloPrezzo)

    // ── Il segno non si toglie ──
    const tolto = await modifica(c, { demo: { prima: [true], dopo: false } })
    controlla("togliere «dati dimostrativi» dal pannello o da un CSV: rifiutato", tolto.stato === 400 && tolto.corpo.message === DEMO_RESTA, tolto)

    // ── Creazione ──
    const categoria = iniziale.products[0].category
    const nuovo = await chiama(salva, { product: { name: "Prova dimostrativo", sku: `PROVA-DEMO-${Date.now()}`, category: categoria, price: 10, cost: 5, stock: 0, demo: true, status: "active" } })
    controlla("creare un dimostrativo già attivo: rifiutato prima di scrivere", nuovo.stato === 400 && nuovo.corpo.message === DA_VERIFICARE, nuovo)

    // ── Azioni in blocco ──
    const lotto = await chiama(blocco, { azione: "pubblica", ids: [c.id] })
    controlla("pubblicazione in blocco: il dimostrativo non verificato è saltato e indicato", lotto.corpo?.aggiornati === 0 && lotto.corpo?.saltati === 1 && lotto.corpo?.dimostrativi?.[0] === c.id && (await statoDb(c.id)) === "draft", lotto)

    // ── Rotte native (console) ──
    const guardia = (tipo: Richiesta["tipo"], corpo: unknown, id?: string) =>
      new Promise<string | null>((risolvi) => guardiaPubblicazione(tipo)({ method: "POST", body: corpo, params: { id }, scope: container } as never, {} as never, ((e?: unknown) => risolvi(e ? (e as Error).message : null)) as never))
    controlla("console: pubblicare un dimostrativo non verificato è rifiutato", (await guardia("per-id", { status: "published" }, c.id)) === DA_VERIFICARE)
    controlla("console: approvare (confirm) un dimostrativo non verificato è rifiutato", (await guardia("conferma", {}, c.id)) === DA_VERIFICARE)
    controlla("console: lotto che lo pubblica rifiutato", (await guardia("lotto", { update: [{ id: c.id, status: "published" }] })) === DA_VERIFICARE)
    controlla("console: crearlo già pubblicato rifiutato", (await guardia("creazione", { status: "published", metadata: { ishtar_v1: { demo: true } } })) === DA_VERIFICARE)
    controlla("console: cambiare il nome di un dimostrativo passa", (await guardia("per-id", { title: "Altro nome" }, c.id)) === null)
    controlla("console: pubblicare quello verificato passa", (await guardia("per-id", { status: "published" }, a.id)) === null)
    if (giaPubblicato) controlla("console: il dimostrativo già pubblicato (dati del titolare) si modifica come prima", (await guardia("per-id", { status: "published", title: "x" }, giaPubblicato.id)) === null)

    // ── Analisi e magazzino ──
    const offerte = await leggiOfferte(container, { product_id: [a.id, c.id] })
    const offertaDi = (id: string) => offerte.find((o) => o.prodotto_id === id)!
    const costi = await costiDi(container, [{ righe: [{ offerta_id: offertaDi(a.id).id }, { offerta_id: offertaDi(c.id).id }] }] as never)
    controlla("analisi: il costo confermato entra nei margini, quello non confermato no", costi.get(offertaDi(a.id).id) === a.cost && !costi.has(offertaDi(c.id).id), [...costi])
    const schede = await leggiSchede(container.resolve(ContainerRegistrationKeys.QUERY) as never, [a, c].map((p) => ({ product_id: p.id, azienda_id: offertaDi(p.id).azienda.id })))
    const costoOutfit = (id: string) => [...schede.values()].find((s) => s.product_id === id)?.varianti[0]?.costo
    controlla("outfit: il costo confermato entra nel margine, quello non confermato manca", costoOutfit(a.id) === a.cost && costoOutfit(c.id) === null, [costoOutfit(a.id), costoOutfit(c.id)])
    const righe = (await leggiScorte(req)).righe
    const riga = (id: string) => righe.find((r) => r.prodotto_id === id)
    controlla("magazzino: valore solo con il costo confermato", riga(a.id)?.costo_unitario === a.cost && riga(c.id)?.costo_unitario === null && riga(c.id)?.valore === null, [riga(a.id)?.costo_unitario, riga(c.id)?.costo_unitario])

    // ── Controlli per tipo sul server ──
    const prima = iniziale.fields
    const campi = [...prima,
      { id: "prova_misura", label: "Prova misura", type: "number", unit: "cm", min: 10, max: 50, category: "", options: [], required: false },
      { id: "prova_data", label: "Prova data", type: "date", category: "", options: [], required: false },
      { id: "prova_colore", label: "Prova colore", type: "color", category: "", options: [], required: false },
      { id: "prova_comp", label: "Prova composizione", type: "composition", category: "", options: [], required: false }]
    const salvati = await chiama(salva, { fields: campi, prima })
    controlla("campi con unità, intervallo, data, colore e composizione salvati", salvati.stato === 200 && (await catalogo()).fields.find((f) => f.id === "prova_misura")?.max === 50, salvati)
    const valore = (id: string, dopo: unknown) => modifica(c, { [`custom.${id}`]: { prima: [null], dopo } })
    const casi: [string, unknown, string | null][] = [
      ["prova_misura", 60, "Prova misura: al massimo 50 cm"], ["prova_misura", 5, "Prova misura: almeno 10 cm"],
      ["prova_data", "2026-02-30", "Prova data: data non valida (AAAA-MM-GG)"], ["prova_colore", "rosso", "Prova colore: colore non valido (#rrggbb)"],
      ["prova_comp", "80% Lana", "Prova composizione: le percentuali fanno 80%, non 100%"],
      ["prova_misura", 30, null], ["prova_data", "2026-12-24", null], ["prova_colore", "#aa3300", null], ["prova_comp", "80% Lana, 20% Cashmere", null],
    ]
    for (const [id, dopo, atteso] of casi) {
      const r = await valore(id, dopo)
      controlla(`server: ${id} = ${JSON.stringify(dopo)} → ${atteso ?? "salvato"}`, atteso ? r.stato === 400 && r.corpo.message === atteso : r.stato === 200, r)
    }
    const salvatiOra = (await catalogo()).fields
    const soloMassimo = await chiama(salva, { fields: salvatiOra.map((f) => (f.id === "prova_misura" ? { ...f, max: 70 } : f)), prima: salvatiOra })
    controlla("cambiare solo il massimo: salvato, non perso come «già uguale»", soloMassimo.stato === 200 && (await catalogo()).fields.find((f) => f.id === "prova_misura")?.max === 70, soloMassimo)
    const invertiti = await chiama(salva, { fields: [...salvatiOra, { id: "prova_rotto", label: "Rotto", type: "number", min: 9, max: 3, category: "", options: [], required: false }], prima: (await catalogo()).fields })
    controlla("minimo sopra il massimo: rifiutato", invertiti.stato === 400, invertiti)
  } catch (errore) {
    falliti += 1
    console.log(`NO  prova interrotta → ${(errore as Error).message}\n${(errore as Error).stack?.split("\n").slice(1, 5).join("\n")}`)
  }
  console.log(falliti ? `ESITO: ${falliti} controlli falliti` : "ESITO: tutti i controlli passati")
  if (falliti) process.exitCode = 1
}
