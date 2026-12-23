import { writeFileSync } from "node:fs"
import type { ExecArgs } from "@medusajs/framework/types"
import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules, PromotionActions } from "@medusajs/framework/utils"
import { addToCartWorkflow, createCartWorkflow, createPaymentCollectionForCartWorkflow, createPaymentSessionsWorkflow } from "@medusajs/medusa/core-flows"
import { addSellerShippingMethodToCartWorkflow, completeCartWithSplitOrdersWorkflow, splitCapturedCartPaymentWorkflow, updateCartSellerPromotionsWorkflow } from "@mercurjs/core/workflows"
import { aggiornaProdotto } from "../api/admin/ishtar/catalogo/aggiornamento"
import { GET as leggiCatalogo } from "../api/admin/ishtar/catalogo/route"
import { GET as leggiElenco } from "../api/admin/ordini/route"
import { GET as leggiScheda } from "../api/admin/ordini/[id]/route"
import { GET as leggiElencoResi } from "../api/admin/ordini/resi/route"
import { calcolaConto } from "../api/admin/cassa/lib/conto"
import { contestoCassa } from "../api/admin/cassa/lib/contesto"
import { leggiOfferteInVendita } from "../api/admin/cassa/lib/in-vendita"
import { annullaVendita, registraVendita } from "../api/admin/cassa/lib/vendita"
import { confermaBozza, creaBozza } from "../api/admin/ordini/lib/bozze"
import { eseguiAzione, type Azione } from "../api/admin/ordini/lib/evasione"
import { leggiOrdini } from "../api/admin/ordini/lib/lettura"
import { annulla, incassa } from "../api/admin/ordini/lib/pagamento"
import { creaReso, eseguiReso } from "../api/admin/ordini/lib/resi"
import { scordaUnici } from "../api/admin/ordini/lib/unico"
import { creaPromozione } from "../api/admin/sconti/promozioni"
import { DB_PROVA } from "./prova-resi"

/**
 * Quadratura (piani, ticket 01): vendite in cassa e online con sconto, trasporto, annulli e resi, e ogni passaggio non
 * ammesso rifiutato. Alla fine scrive le risposte delle rotte che legge il pannello e, con query dirette alle tabelle, i
 * soldi veri: `infra/quadratura.mjs` li confronta al centesimo. Gira SOLO sulla copia temporanea del database.
 */
export default async function ({ container }: ExecArgs) {
  const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const { rows: qui } = await pg.raw("select current_database() as nome")
  if (qui[0].nome !== DB_PROVA || !new URL(process.env.DATABASE_URL!).pathname.endsWith(`/${DB_PROVA}`)) throw Error("Questa prova gira solo sulla copia temporanea del database")
  const uscita = process.env.ISHTAR_PROVA_USCITA
  if (!uscita) throw Error("Manca ISHTAR_PROVA_USCITA")

  let falliti = 0
  const controlla = (nome: string, ok: boolean, detto: unknown = "") => {
    if (!ok) falliti += 1
    console.log(`${ok ? "OK " : "NO "} ${nome}${ok ? "" : ` → ${JSON.stringify(detto)}`}`)
  }
  const rifiutata = async (nome: string, azione: () => Promise<unknown>) => {
    try {
      await azione()
      controlla(`rifiutato: ${nome}`, false, "è passato")
    } catch (errore) {
      const messaggio = (errore as Error).message
      // Un guasto interno non è un rifiuto: il messaggio deve essere una frase per chi usa il pannello.
      controlla(`rifiutato: ${nome}`, messaggio.length > 5 && !/undefined|cannot read|is not a function/i.test(messaggio), messaggio)
    }
  }

  try {
    const [utente] = await container.resolve(Modules.USER).listUsers({}, { take: 1 })
    const req = { scope: container, auth_context: { actor_id: utente.id, actor_type: "user" }, permissions: { margini: "manage" }, query: {}, params: {} } as unknown as AuthenticatedMedusaRequest
    const rotta = async (GET: (req: AuthenticatedMedusaRequest, res: MedusaResponse) => Promise<unknown>, altro: object = {}) => {
      let corpo: unknown
      const res = { json: (x: unknown) => { corpo = x; return res }, status: () => res } as unknown as MedusaResponse
      await GET({ ...req, ...altro } as unknown as AuthenticatedMedusaRequest, res)
      return JSON.parse(JSON.stringify(corpo))
    }

    // Due prodotti diversi, con prezzi che non fanno cifra tonda né con lo sconto né con l'IVA.
    const contesto = await contestoCassa(container)
    const perProdotto = new Map((await leggiOfferteInVendita(container, {}, contesto.valuta)).filter((o) => o.prezzo > 0).map((o) => [o.prodotto_id, o]))
    const [a, b] = [...perProdotto.values()]
    if (!a || !b) throw Error("servono due offerte in vendita nella copia")
    // Prezzo e scorte passano dal salvataggio vero del catalogo.
    type Scheda = { id: string; sku: string; name: string; price: number }
    const schede = new Map(((await rotta(leggiCatalogo)).products as Scheda[]).map((p) => [p.id, p]))
    const { data: negozi } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({ entity: "store", fields: ["metadata"], pagination: { take: 1 } })
    const config = (negozi[0] as unknown as { metadata: { ishtar_catalog: Parameters<typeof aggiornaProdotto>[1] } }).metadata.ishtar_catalog
    for (const [offerta, prezzo] of [[a, 19.99], [b, 7.35]] as const) {
      const scheda = schede.get(offerta.prodotto_id)!
      await aggiornaProdotto(req, config, {
        id: scheda.id, sku: scheda.sku, campi: { price: { prima: [scheda.price], dopo: prezzo } },
        movimenti: [{ id: `prova-quadratura-${scheda.sku}`.replace(/[^A-Za-z0-9_-]/g, "-").slice(0, 80), differenza: 40, in_arrivo: 0, motivo: "rifornimento" }],
      })
      await container.resolve(Modules.PRODUCT).updateProducts(scheda.id, { status: "published" })
    }
    const prezzi = new Map((await leggiOfferteInVendita(container, {}, contesto.valuta)).map((o) => [o.id, o.prezzo]))
    controlla("prezzi di prova letti dalla cassa", prezzi.get(a.id) === 19.99 && prezzi.get(b.id) === 7.35, [prezzi.get(a.id), prezzi.get(b.id)])

    const codice = `PROVA-QUADRA-${Date.now()}`
    await creaPromozione(container, { codice, tipo: "percentuale", valore: 15, descrizione: "", minimo: null, attivo: true } as never)
    const vendi = async (righe: { offerta_id: string; quantita: number }[], metodo: "carta" | "contanti", con: string | null = null) => {
      // Il contesto si rilegge: più avanti cambiano le aliquote.
      const conto = await calcolaConto(container, await contestoCassa(container), righe, con)
      return registraVendita(req, { righe, metodo, ...(con ? { codice: con } : {}), ...(metodo === "contanti" ? { ricevuto: conto.totale } : {}), totale_atteso: conto.totale } as never)
    }
    const righeDi = async (id: string) => (await leggiOrdini(container, { id }))[0].items!
    const resoDi = async (id: string) => (await rotta(leggiElencoResi, { query: { vista: "tutti" } })).resi.find((r: { id: string }) => r.id === id)
    const rimborsa = async (id: string) => {
      const r = await resoDi(id)
      await eseguiReso(req, id, "rimborsa", { importo: Math.min(r.importo, r.rimborsabile) })
    }

    // ── Cassa ──
    const c1 = await vendi([{ offerta_id: a.id, quantita: 2 }, { offerta_id: b.id, quantita: 1 }], "carta")
    const c2 = await vendi([{ offerta_id: a.id, quantita: 3 }, { offerta_id: b.id, quantita: 1 }], "contanti", codice)
    const c3 = await vendi([{ offerta_id: b.id, quantita: 1 }], "carta")
    await annullaVendita(req, c3.id)
    await rifiutata("annullare due volte una vendita", () => annullaVendita(req, c3.id))
    // Dalla vendita scontata torna un pezzo su tre.
    const rigaA = (await righeDi(c2.id)).find((r) => r.product_title === schede.get(a.prodotto_id)!.name)!
    await rimborsa(await creaReso(req, { ordine_id: c2.id, righe: [{ id: rigaA.id, quantita: 1 }], destinazione: "rimetti" }))

    // ── Online: dalla bozza alla consegna, un passo alla volta ──
    const { data: legami } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({ entity: "offer", fields: ["id", "seller_id"], filters: { id: a.id } })
    const azienda = (legami[0] as unknown as { seller_id: string }).seller_id
    const indirizzo = { nome: "Prova Quadratura", via: "Via di prova 1", citta: "Torino", cap: "10100", paese: "it" }
    const bozza = (righe: { offerta_id: string; quantita: number }[], importo: number, conferma = true) =>
      creaBozza(req, { email: "prova-quadratura@example.com", righe, conferma, indirizzo, consegna: { nome: "Standard", importo } }).then((x) => x.id)
    const passo = (id: string, azione: Azione) => eseguiAzione(req, id, azienda, azione, "admin", {})
    const stato = async (id: string) => {
      scordaUnici()
      const { ordine } = await rotta(leggiScheda, { params: { id } })
      return `${ordine.pagamento}/${ordine.evasione}`
    }

    const o1 = await bozza([{ offerta_id: a.id, quantita: 2 }, { offerta_id: b.id, quantita: 3 }], 6.9, false)
    await rifiutata("preparare una bozza non confermata", () => passo(o1, "prepara"))
    await rifiutata("incassare una bozza non confermata", () => incassa(req, o1))
    await confermaBozza(req, o1, {})
    await rifiutata("confermare due volte la stessa bozza", () => confermaBozza(req, o1, {}))
    controlla("bozza confermata: da pagare e da preparare", (await stato(o1)) === "not_paid/not_fulfilled", await stato(o1))
    await rifiutata("spedire prima di preparare", () => passo(o1, "spedisci"))
    await rifiutata("consegnare prima di spedire", () => passo(o1, "consegna"))
    await rifiutata("riaprire ciò che non è preparato", () => passo(o1, "riapri"))
    const [r1] = await righeDi(o1)
    await rifiutata("rendere prima della spedizione", () => creaReso(req, { ordine_id: o1, righe: [{ id: r1.id, quantita: 1 }] }))
    await incassa(req, o1)
    controlla("pagato", (await stato(o1)) === "captured/not_fulfilled", await stato(o1))
    await rifiutata("incassare due volte", () => incassa(req, o1))
    await passo(o1, "prepara")
    controlla("preparato", (await stato(o1)) === "captured/fulfilled", await stato(o1))
    await rifiutata("preparare due volte", () => passo(o1, "prepara"))
    await rifiutata("annullare un ordine già preparato", () => annulla(req, o1))
    await passo(o1, "riapri")
    controlla("riaperto: di nuovo da preparare", (await stato(o1)) === "captured/not_fulfilled", await stato(o1))
    await passo(o1, "prepara")
    await passo(o1, "spedisci")
    controlla("spedito", (await stato(o1)) === "captured/shipped", await stato(o1))
    await rifiutata("spedire due volte", () => passo(o1, "spedisci"))
    await rifiutata("riaprire un ordine spedito", () => passo(o1, "riapri"))
    await rifiutata("annullare un ordine spedito", () => annulla(req, o1))
    await passo(o1, "consegna")
    controlla("consegnato", (await stato(o1)) === "captured/delivered", await stato(o1))
    await rifiutata("consegnare due volte", () => passo(o1, "consegna"))
    const reso1 = await creaReso(req, { ordine_id: o1, nota: "Taglia", righe: [{ id: r1.id, quantita: 1 }] })
    await rifiutata("ricevere un reso non approvato", () => eseguiReso(req, reso1, "ricevi", { destinazione: "rimetti" }))
    await eseguiReso(req, reso1, "approva", {})
    await rifiutata("rimborsare un reso non ricevuto", () => eseguiReso(req, reso1, "rimborsa", { importo: 1 }))
    await eseguiReso(req, reso1, "ricevi", { destinazione: "scarta" })
    await rifiutata("ricevere due volte lo stesso reso", () => eseguiReso(req, reso1, "ricevi", { destinazione: "scarta" }))
    await rifiutata("rimborsare più di quanto pagato", () => eseguiReso(req, reso1, "rimborsa", { importo: 9999 }))
    await rimborsa(reso1)
    await rifiutata("rimborsare due volte lo stesso reso", () => rimborsa(reso1))

    // Da incassare, e uno pagato e poi annullato: i soldi entrano ed escono.
    const o2 = await bozza([{ offerta_id: b.id, quantita: 2 }], 4.5)
    const o3 = await bozza([{ offerta_id: a.id, quantita: 1 }], 4.5)
    await incassa(req, o3)
    await annulla(req, o3)
    controlla("pagato e poi annullato", (await stato(o3)).endsWith("/canceled"), await stato(o3))
    await rifiutata("annullare due volte", () => annulla(req, o3))
    await rifiutata("incassare un ordine annullato", () => incassa(req, o3))
    await rifiutata("preparare un ordine annullato", () => passo(o3, "prepara"))
    void o2

    // Due aliquote nello stesso ordine: il secondo prodotto passa al 10%, alla cassa e online.
    const tasse = container.resolve(Modules.TAX)
    const [regione] = await tasse.listTaxRegions({ country_code: "it" }, { take: 1 })
    await tasse.createTaxRates({ tax_region_id: regione.id, name: "Prova 10%", code: "PROVA10", rate: 10, rules: [{ reference: "product", reference_id: b.prodotto_id }] })
    const c4 = await vendi([{ offerta_id: a.id, quantita: 1 }, { offerta_id: b.id, quantita: 2 }], "carta", codice)
    const o4 = await bozza([{ offerta_id: a.id, quantita: 1 }, { offerta_id: b.id, quantita: 3 }], 6.9)
    await incassa(req, o4)

    // ── Dal carrello, con le stesse chiamate del negozio online: sconto sugli articoli e spedizione gratis ──
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const [spedizione] = (await query.graph({ entity: "shipping_option", fields: ["id", "price_set_link.price_set_id"], pagination: { take: 1 } })).data as unknown as { id: string; price_set_link: { price_set_id: string } }[]
    await pg.raw("update price set amount = 5.5, raw_amount = '{\"value\": \"5.5\", \"precision\": 20}' where price_set_id = ?", [spedizione.price_set_link.price_set_id])
    const gratis = `PROVA-GRATIS-${Date.now()}`
    await creaPromozione(container, { codice: gratis, tipo: "spedizione", valore: 0, descrizione: "", minimo: null, attivo: true } as never)
    const [campione] = (await query.graph({ entity: "order", fields: ["sales_channel_id"], filters: { id: o4 } })).data as unknown as { sales_channel_id: string }[]
    const daCarrello = async (righe: { offerta: typeof a; quantita: number }[], con: string) => {
      const recapito = { first_name: "Prova", last_name: "Carrello", address_1: "Via di prova 1", city: "Torino", postal_code: "10100", country_code: "it" }
      const { result: carrello } = await createCartWorkflow(container).run({ input: { region_id: contesto.regione!.id, currency_code: contesto.valuta, sales_channel_id: campione.sales_channel_id, email: "prova-quadratura@example.com", shipping_address: recapito, billing_address: recapito } as never })
      for (const r of righe) await addToCartWorkflow(container).run({ input: { cart_id: carrello.id, items: [{ variant_id: r.offerta.variante_id, quantity: r.quantita, offer_id: r.offerta.id, requires_shipping: true, metadata: { offer_id: r.offerta.id } }] } as never })
      await addSellerShippingMethodToCartWorkflow(container).run({ input: { cart_id: carrello.id, options: [{ id: spedizione.id }] } as never })
      await updateCartSellerPromotionsWorkflow(container).run({ input: { cart_id: carrello.id, promo_codes: [con], action: PromotionActions.ADD } })
      const { result: cassa } = await createPaymentCollectionForCartWorkflow(container).run({ input: { cart_id: carrello.id } })
      await createPaymentSessionsWorkflow(container).run({ input: { payment_collection_id: cassa.id, provider_id: "pp_system_default" } })
      const { data: totali } = await query.graph({ entity: "cart", fields: ["total"], filters: { id: carrello.id } })
      await completeCartWithSplitOrdersWorkflow(container).run({ input: { cart_id: carrello.id } })
      const { data: legati } = await query.graph({ entity: "order_cart", fields: ["order_id"], filters: { cart_id: carrello.id } })
      return { carrello: carrello.id, id: (legati[0] as unknown as { order_id: string }).order_id, totale: Number((totali[0] as unknown as { total: number }).total) }
    }
    const o5 = await daCarrello([{ offerta: a, quantita: 2 }, { offerta: b, quantita: 1 }], codice)
    const o6 = await daCarrello([{ offerta: a, quantita: 1 }], gratis)
    for (const [n, o] of [["15%", o5], ["spedizione gratis", o6]] as const) {
      controlla(`carrello con ${n}: diventa un ordine autorizzato, da incassare`, (await stato(o.id)) === "authorized/not_fulfilled", await stato(o.id))
      await incassa(req, o.id)
      // Nel server lo fa da sé un servizio di Mercur quando il pagamento è incassato; `medusa exec` non lo avvia.
      await splitCapturedCartPaymentWorkflow(container).run({ input: { cart_id: o.carrello } })
      const { ordine } = (scordaUnici(), await rotta(leggiScheda, { params: { id: o.id } }))
      controlla(`carrello con ${n}: incassato quanto diceva il carrello`, ordine.pagamento === "captured" && Math.abs(ordine.incassato - o.totale) < 0.0051, [ordine.pagamento, ordine.incassato, o.totale])
    }

    // Reso parziale dell'ordine online con codice: uno dei due pezzi scontati, prezzo senza IVA.
    const rigaCarrello = (await righeDi(o5.id)).find((r) => Number(r.quantity) === 2)!
    for (const azione of ["prepara", "spedisci", "consegna"] as const) await passo(o5.id, azione)
    const reso5 = await creaReso(req, { ordine_id: o5.id, righe: [{ id: rigaCarrello.id, quantita: 1 }] })
    await eseguiReso(req, reso5, "approva", {})
    await eseguiReso(req, reso5, "ricevi", { destinazione: "rimetti" })
    const atteso5 = Math.round(19.99 * 1.22 * 0.85 * 100) / 100
    controlla("carrello con 15%: un pezzo reso vale quanto è stato pagato", (await resoDi(reso5)).importo === atteso5, [(await resoDi(reso5)).importo, atteso5])
    await rimborsa(reso5)

    // Reso completo di un ordine a spedizione gratis: l'incasso ha più di due decimali e deve tornare tutto.
    for (const azione of ["prepara", "spedisci", "consegna"] as const) await passo(o6.id, azione)
    const reso6 = await creaReso(req, { ordine_id: o6.id, righe: [{ id: (await righeDi(o6.id))[0].id, quantita: 1 }] })
    await eseguiReso(req, reso6, "approva", {})
    await eseguiReso(req, reso6, "ricevi", { destinazione: "rimetti" })
    await rimborsa(reso6)
    controlla("carrello con spedizione gratis: reso completo rimborsato", (await stato(o6.id)).startsWith("refunded/"), await stato(o6.id))

    // ── Ciò che legge il pannello ──
    scordaUnici()
    const elenco = await rotta(leggiElenco, { query: { tutte: "1" } })
    const risposte: Record<string, unknown> = {
      "/api/catalogo": await rotta(leggiCatalogo),
      "/api/m/ordini?tutte=1": elenco,
      "/api/m/ordini/resi?vista=tutti": await rotta(leggiElencoResi, { query: { vista: "tutti" } }),
    }
    for (const o of elenco.ordini) risposte[`/api/m/ordini/${encodeURIComponent(o.id)}`] = await rotta(leggiScheda, { params: { id: o.id } })

    // ── I soldi veri, dalle tabelle ──
    const q = async (sql: string) => (await pg.raw(sql)).rows
    const atteso = {
      ordini: await q(`select o.id, o.status, o.currency_code valuta, o.created_at creato, c.name canale from "order" o left join sales_channel c on c.id = o.sales_channel_id where o.deleted_at is null and o.is_draft_order = false`),
      righe: await q(`select oi.order_id ordine, li.id, li.variant_sku sku, li.variant_title variante, li.product_title titolo, li.product_id prodotto, oi.quantity::float quantita, coalesce(oi.unit_price, li.unit_price)::text prezzo, li.is_tax_inclusive ivato,
          (oi.return_received_quantity + oi.return_dismissed_quantity)::float rese,
          coalesce((select sum(t.rate) from order_line_item_tax_line t where t.item_id = li.id and t.deleted_at is null), 0)::text aliquota,
          coalesce((select json_agg(json_build_object('importo', x.amount::text, 'ivato', x.is_tax_inclusive)) from order_line_item_adjustment x where x.item_id = li.id and x.deleted_at is null
            and x.version = (select max(y.version) from order_line_item_adjustment y where y.item_id = li.id and y.deleted_at is null)), '[]') sconti
        from order_item oi join order_line_item li on li.id = oi.item_id
        where oi.deleted_at is null and oi.version = (select max(z.version) from order_item z where z.order_id = oi.order_id and z.item_id = oi.item_id and z.deleted_at is null)`),
      trasporti: await q(`select distinct s.order_id ordine, m.id, m.amount::text importo, m.is_tax_inclusive ivato,
          coalesce((select sum(t.rate) from order_shipping_method_tax_line t where t.shipping_method_id = m.id and t.deleted_at is null), 0)::text aliquota,
          coalesce((select json_agg(json_build_object('importo', x.amount::text, 'ivato', false)) from order_shipping_method_adjustment x where x.shipping_method_id = m.id and x.deleted_at is null
            and x.version = (select max(y.version) from order_shipping_method_adjustment y where y.shipping_method_id = m.id and y.deleted_at is null)), '[]')::text sconti
        from order_shipping s join order_shipping_method m on m.id = s.shipping_method_id where s.deleted_at is null and s.return_id is null`),
      incassi: await q(`select l.order_id ordine, c.amount::text importo, c.created_at quando from capture c join payment p on p.id = c.payment_id join order_payment_collection l on l.payment_collection_id = p.payment_collection_id where c.deleted_at is null and l.deleted_at is null`),
      rimborsi: await q(`select l.order_id ordine, r.amount::text importo, r.created_at quando from refund r join payment p on p.id = r.payment_id join order_payment_collection l on l.payment_collection_id = p.payment_collection_id where r.deleted_at is null and l.deleted_at is null`),
    }
    // Un ordine nato da un carrello nel pannello è il suo gruppo (`og_…`), che può riunire più aziende.
    const { data: conGruppo } = await query.graph({ entity: "order", fields: ["id", "order_group.id"] })
    const gruppi = Object.fromEntries((conGruppo as unknown as { id: string; order_group?: { id: string } | null }[]).flatMap((o) => (o.order_group ? [[o.id, o.order_group.id]] : [])))
    writeFileSync(uscita, JSON.stringify({ risposte, atteso, gruppi, nomi: { c1: c1.id, c2: c2.id, c3: c3.id, c4: c4.id, o1, o2, o3, o4, o5: o5.id, o6: o6.id } }))
    console.log(`-- ${elenco.ordini.length} ordini scritti per il confronto`)
  } catch (errore) {
    falliti += 1
    console.log(`NO  prova interrotta → ${(errore as Error).message}\n${(errore as Error).stack?.split("\n").slice(1, 5).join("\n")}`)
  }
  console.log(falliti ? `ESITO: ${falliti} controlli falliti` : "ESITO: tutti i controlli passati")
  if (falliti) process.exitCode = 1
}
