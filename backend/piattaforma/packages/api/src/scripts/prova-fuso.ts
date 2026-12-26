import type { ExecArgs } from "@medusajs/framework/types"
import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { updateStoresWorkflow } from "@medusajs/medusa/core-flows"
import { inizioGiornoNelFuso, inizioMeseNelFuso, partiNelFuso } from "../api/admin/analisi/lib/periodi"
import { GET as apriCassa } from "../api/admin/cassa/route"
import { calcolaConto } from "../api/admin/cassa/lib/conto"
import { contestoCassa } from "../api/admin/cassa/lib/contesto"
import { leggiOfferteInVendita } from "../api/admin/cassa/lib/in-vendita"
import { registraVendita } from "../api/admin/cassa/lib/vendita"
import { preparaTabella } from "../api/admin/impostazioni/esporta/tabelle"
import { impostazioniDi, leggiStore, metadatiCon } from "../api/admin/impostazioni/lettura"
import { leggiOrdini } from "../api/admin/ordini/lib/lettura"
import { creaReso, elencoResi, eseguiReso } from "../api/admin/ordini/lib/resi"
import { leggiScorte } from "../api/admin/magazzino/lib/scorte"
import { DB_PROVA } from "./prova-resi"

const MINUTO = 60_000

/**
 * Fuso del negozio nelle rotte del server (piani, ticket 07: UX-06), sulla copia del database: il negozio su un fuso lontano
 * da quello del computer, vendite, un reso rimborsato e un cliente messi apposta fra le due mezzanotti (quella del negozio e
 * quella del computer, o di UTC). Contano solo se la rotta usa il fuso del negozio:
 * - cassa (`GET /admin/cassa`): l'incasso di oggi conta la vendita dopo la mezzanotte del negozio, non quella di poco prima;
 * - resi (`elencoResi`): «rimborsato questo mese» conta il rimborso dopo il primo del mese a mezzanotte nel negozio;
 * - esportazione (`preparaTabella`): la data del cliente è il giorno del negozio.
 * Il fuso si sceglie al momento: deve dare un risultato diverso da quello del computer e da quello di UTC, così la prova non
 * passa per caso. Le date si spostano con SQL solo nella copia.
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
  const vicino = (a: number, b: number) => Math.abs(a - b) < 0.011

  try {
    // ── Il fuso: il giorno del negozio deve cominciare lontano dalla mezzanotte del computer e da quella di UTC ──
    const adesso = new Date()
    const mezzanotteComputer = new Date(adesso)
    mezzanotteComputer.setHours(0, 0, 0, 0)
    const mezzanotteUtc = new Date(Date.UTC(adesso.getUTCFullYear(), adesso.getUTCMonth(), adesso.getUTCDate()))
    const primoComputer = new Date(adesso.getFullYear(), adesso.getMonth(), 1)
    const primoUtc = new Date(Date.UTC(adesso.getUTCFullYear(), adesso.getUTCMonth(), 1))
    const giornoDi = (d: Date, fuso: string) => { const p = partiNelFuso(d, fuso); return `${String(p.giorno).padStart(2, "0")}/${String(p.mese).padStart(2, "0")}/${p.anno}` }
    const giornoComputer = (d: Date) => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`
    const giornoUtc = (d: Date) => d.toISOString().slice(0, 10).split("-").reverse().join("/")
    // Conta come «oggi» con un certo inizio del giorno: serve a dire che la prova distingue.
    const dentroDa = (inizio: Date, d: Date) => d.getTime() >= inizio.getTime()
    // Un altro inizio (computer, UTC) darebbe un risultato diverso da «conta `dopo`, non conta `prima`».
    const distingue = (dopo: Date, prima: Date, inizioAltro: Date) => !dentroDa(inizioAltro, dopo) || dentroDa(inizioAltro, prima)

    const candidati = ["Pacific/Kiritimati", "Pacific/Pago_Pago", "Asia/Tokyo", "America/New_York", "America/Los_Angeles"]
    let scelta: { fuso: string; dopo: Date; prima: Date; meseDopo: Date; mesePrima: Date } | null = null
    for (const fuso of candidati) {
      const inizio = inizioGiornoNelFuso(adesso, fuso)
      const delta = Math.min(30 * MINUTO, Math.floor((adesso.getTime() - inizio.getTime()) / 2))
      if (delta < MINUTO) continue
      const dopo = new Date(inizio.getTime() + delta), prima = new Date(inizio.getTime() - delta)
      const mese = inizioMeseNelFuso(adesso, fuso)
      const meseDopo = new Date(mese.getTime() + 30 * MINUTO), mesePrima = new Date(mese.getTime() - 30 * MINUTO)
      // Con l'inizio del computer o di UTC almeno una delle due andrebbe dalla parte sbagliata, per il giorno e per il mese.
      const giorniDiversi = giornoDi(dopo, fuso) !== giornoComputer(dopo) && giornoDi(dopo, fuso) !== giornoUtc(dopo)
      if (distingue(dopo, prima, mezzanotteComputer) && distingue(dopo, prima, mezzanotteUtc) && distingue(meseDopo, mesePrima, primoComputer)
        && distingue(meseDopo, mesePrima, primoUtc) && giorniDiversi && meseDopo.getTime() <= adesso.getTime()) {
        scelta = { fuso, dopo, prima, meseDopo, mesePrima }
        break
      }
    }
    if (!scelta) throw Error("nessun fuso lontano abbastanza da distinguere, a quest'ora")
    const { fuso, dopo, prima, meseDopo, mesePrima } = scelta
    console.log(`-- negozio su ${fuso}; giorno del negozio dal ${inizioGiornoNelFuso(adesso, fuso).toISOString()}, mese dal ${inizioMeseNelFuso(adesso, fuso).toISOString()}; computer dalle ${mezzanotteComputer.toISOString()}`)

    // ── Negozio sul fuso scelto (solo nella copia) ──
    const store = await leggiStore(container)
    await updateStoresWorkflow(container).run({
      input: { selector: { id: store.id }, update: { metadata: metadatiCon(store, { negozio: { ...impostazioniDi(store).negozio, fuso } }) } },
    })
    controlla("fuso del negozio salvato nella copia", impostazioniDi(await leggiStore(container)).negozio.fuso === fuso)

    const [utente] = await container.resolve(Modules.USER).listUsers({}, { take: 1 })
    const req = { scope: container, auth_context: { actor_id: utente.id, actor_type: "user" }, query: {}, params: {}, body: {} } as unknown as AuthenticatedMedusaRequest
    const cassa = async () => {
      const esito = { corpo: null as any }
      const res = { status: () => res, json: (x: unknown) => { esito.corpo = x } } as unknown as MedusaResponse
      await apriCassa(req, res)
      return esito.corpo.oggi as { vendite: number; incassato: number }
    }

    // ── Vendite alla cassa (come in prova-resi.ts: prodotto pubblicato e dieci pezzi, solo nella copia) ──
    const contesto = await contestoCassa(container)
    const [offerta] = (await leggiOfferteInVendita(container, {}, contesto.valuta)).filter((o) => o.prezzo > 0)
    if (!offerta) throw Error("nessuna offerta in vendita nella copia")
    const { data } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({ entity: "offer", fields: ["id", "seller_id", "product_id", "inventory_item_link.inventory_item.id"], filters: { id: offerta.id } })
    const legame = data[0] as unknown as { seller_id: string; product_id: string; inventory_item_link: { inventory_item: { id: string } }[] }
    const voce = (await leggiScorte(req)).righe.find((r) => r.articolo_id === legame.inventory_item_link[0].inventory_item.id && r.azienda_id === legame.seller_id)
    if (!voce) throw Error("scorte dell'offerta non trovate")
    await container.resolve(Modules.PRODUCT).updateProducts(legame.product_id, { status: "published" })
    await container.resolve(Modules.INVENTORY).adjustInventory(voce.articolo_id, voce.deposito_id, 10)
    const vendi = async () => {
      const conto = await calcolaConto(container, contesto, [{ offerta_id: offerta.id, quantita: 1 }], null)
      return registraVendita(req, { righe: [{ offerta_id: offerta.id, quantita: 1 }], metodo: "carta", totale_atteso: conto.totale } as never)
    }
    const spostaOrdine = (id: string, quando: Date) => pg.raw('update "order" set created_at = ? where id = ?', [quando.toISOString(), id])

    const base = await cassa()
    const vDopo = await vendi(), vPrima = await vendi()
    await spostaOrdine(vDopo.id, dopo)
    await spostaOrdine(vPrima.id, prima)
    const totaleDopo = Number((await leggiOrdini(container, { id: vDopo.id }))[0].total)
    const oggi = await cassa()
    controlla(`cassa: oggi conta la vendita delle ${dopo.toISOString().slice(11, 16)} UTC (dopo la mezzanotte del negozio), non quella delle ${prima.toISOString().slice(11, 16)}`,
      oggi.vendite === base.vendite + 1 && vicino(oggi.incassato, base.incassato + totaleDopo), { base, oggi, totaleDopo })
    controlla("cassa: col giorno del computer o di UTC il conto sarebbe diverso",
      [mezzanotteComputer, mezzanotteUtc].every((m) => distingue(dopo, prima, m)), { mezzanotteComputer, mezzanotteUtc })

    // ── Resi: «rimborsato questo mese» ──
    const resiPrima = (await elencoResi(req, "tutti")).riquadri.rimborsato
    const rimborsa = async (vendita: string, quando: Date) => {
      const [riga] = (await leggiOrdini(container, { id: vendita }))[0].items!
      const id = await creaReso(req, { ordine_id: vendita, righe: [{ id: riga.id, quantita: 1 }], destinazione: "rimetti" })
      await eseguiReso(req, id, "rimborsa", { importo: offerta.prezzo })
      await pg.raw(`update "return" set metadata = jsonb_set(metadata::jsonb, '{rimborso,quando}', to_jsonb(?::text)) where id = ?`, [quando.toISOString(), id])
      return id
    }
    await rimborsa(vDopo.id, meseDopo)
    await rimborsa(vPrima.id, mesePrima)
    const elenco = await elencoResi(req, "tutti")
    const importo = elenco.resi.filter((r) => [vDopo.id, vPrima.id].includes(r.ordine_id)).map((r) => r.rimborso?.importo ?? 0)
    controlla(`resi: «rimborsato questo mese» conta il rimborso delle ${meseDopo.toISOString().slice(0, 16)} UTC (dopo il primo del mese nel negozio), non quello di un'ora prima`,
      importo.length === 2 && vicino(elenco.riquadri.rimborsato, resiPrima + offerta.prezzo), { resiPrima, dopo: elenco.riquadri.rimborsato, prezzo: offerta.prezzo, importo })
    controlla("resi: col mese del computer o di UTC il conto sarebbe diverso",
      [primoComputer, primoUtc].every((m) => distingue(meseDopo, mesePrima, m)), { primoComputer, primoUtc })

    // ── Esportazione: data del cliente nel giorno del negozio ──
    const [cliente] = await container.resolve(Modules.CUSTOMER).createCustomers([{ email: `prova-fuso-${Date.now()}@example.com`, first_name: "Prova", last_name: "Fuso" }])
    await pg.raw("update customer set created_at = ? where id = ?", [dopo.toISOString(), cliente.id])
    const tabella = await preparaTabella(req, "clienti")
    const riga = tabella.righe.find((r) => r[0] === cliente.id)
    const atteso = giornoDi(dopo, fuso)
    controlla(`esportazione: il cliente creato alle ${dopo.toISOString().slice(0, 16)} UTC ha il giorno del negozio (${atteso})`, riga?.at(-1) === atteso, { riga: riga?.at(-1), atteso })
    controlla("esportazione: il giorno del computer e quello di UTC sarebbero diversi", giornoComputer(dopo) !== atteso && giornoUtc(dopo) !== atteso, { computer: giornoComputer(dopo), utc: giornoUtc(dopo) })
  } catch (errore) {
    falliti += 1
    console.log(`NO  prova interrotta: ${(errore as Error).message}`)
  }
  console.log(falliti ? `ESITO: falliti ${falliti}` : "ESITO: tutti")
}
