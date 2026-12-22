import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createSellerShippingOptionsWorkflow } from "@mercurjs/core/workflows"
import {
  createLocationFulfillmentSetWorkflow,
  createRegionsWorkflow,
  createServiceZonesWorkflow,
  createTaxRegionsWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows"

/**
 * Prerequisiti di vendita dell'istanza ishtar-lab-redx (idempotente): regione Italia in euro con IVA 22%,
 * magazzino dell'azienda Ishtar Lab collegato al canale di vendita e al corriere manuale, zona di consegna Italia
 * e opzione «Ritiro in negozio» a 0 € (serve alla cassa per registrare la consegna al banco).
 * Le tariffe di spedizione a domicilio NON vengono inventate: si aggiungono dalle Impostazioni con i prezzi reali.
 * Uso: npx medusa exec ./src/scripts/prepara-vendita-ishtar.ts   (da packages/api, con l'istanza avviata)
 */
export default async function preparaVendita({ container }: ExecArgs) {
  if (process.env.ISHTAR_INSTANCE_ID !== "ishtar-lab-redx" || !process.env.DATABASE_URL?.includes(":55730/ishtar_lab_redx")) {
    throw Error("Istanza non autorizzata")
  }
  const q = container.resolve(ContainerRegistrationKeys.QUERY)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const fatto: string[] = []

  const { data: [store] } = await q.graph({ entity: "store", fields: ["id", "metadata", "default_sales_channel_id", "default_region_id", "default_location_id"] })
  const sellerId = (store as any).metadata?.ishtar_catalog?.seller_id as string | undefined
  if (!sellerId) throw Error("Catalogo Ishtar non inizializzato: eseguire prima prepara-catalogo-ishtar")
  const canaleId = (store as any).default_sales_channel_id as string
  if (!canaleId) throw Error("Manca il canale di vendita predefinito")

  // 1) Regione Italia (EUR) e regione fiscale IT con IVA 22%.
  const { data: regioni } = await q.graph({ entity: "region", fields: ["id", "name", "countries.iso_2"] })
  let regione = (regioni as any[]).find((r) => r.countries?.some((c: any) => c?.iso_2 === "it"))
  if (!regione) {
    const { result } = await createRegionsWorkflow(container).run({
      input: { regions: [{ name: "Italia", currency_code: "eur", countries: ["it"], payment_providers: ["pp_system_default"], automatic_taxes: true }] },
    })
    regione = result[0]
    fatto.push("regione Italia (EUR) creata")
  }
  const tasse = container.resolve(Modules.TAX)
  const regioniFiscali = await tasse.listTaxRegions({ country_code: "it" })
  if (!regioniFiscali.length) {
    await createTaxRegionsWorkflow(container).run({
      input: [{ country_code: "it", provider_id: "tp_system", default_tax_rate: { name: "IVA", code: "IVA22", rate: 22 } }],
    })
    fatto.push("regione fiscale IT con IVA 22% creata")
  }
  if ((store as any).default_region_id !== regione.id) {
    await updateStoresWorkflow(container).run({ input: { selector: { id: store.id }, update: { default_region_id: regione.id } } })
    fatto.push("regione predefinita del negozio impostata")
  }

  // 2) Magazzino dell'azienda: canale di vendita, corriere manuale, deposito predefinito.
  const { data: depositi } = await q.graph({
    entity: "stock_location",
    fields: ["id", "name", "sales_channels.id", "fulfillment_providers.id", "fulfillment_sets.id", "fulfillment_sets.service_zones.id"],
  })
  const deposito = (depositi as any[])[0]
  if (!deposito) throw Error("Nessun magazzino: impossibile preparare la vendita")
  if (!deposito.sales_channels?.some((c: any) => c?.id === canaleId)) {
    await linkSalesChannelsToStockLocationWorkflow(container).run({ input: { id: deposito.id, add: [canaleId] } })
    fatto.push("magazzino collegato al canale di vendita")
  }
  if (!deposito.fulfillment_providers?.some((p: any) => p?.id === "manual_manual")) {
    await link.create({ [Modules.STOCK_LOCATION]: { stock_location_id: deposito.id }, [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" } })
    fatto.push("corriere manuale collegato al magazzino")
  }
  if ((store as any).default_location_id !== deposito.id) {
    await updateStoresWorkflow(container).run({ input: { selector: { id: store.id }, update: { default_location_id: deposito.id } } })
    fatto.push("magazzino predefinito impostato")
  }

  // 3) Consegna: insieme di evasione, zona Italia, opzione «Ritiro in negozio».
  let insieme = deposito.fulfillment_sets?.[0]
  if (!insieme) {
    await createLocationFulfillmentSetWorkflow(container).run({ input: { location_id: deposito.id, fulfillment_set_data: { name: "Ishtar Lab consegne", type: "shipping" } } })
    const { data: [d] } = await q.graph({ entity: "stock_location", fields: ["id", "fulfillment_sets.id", "fulfillment_sets.service_zones.id"], filters: { id: deposito.id } })
    insieme = (d as any).fulfillment_sets?.[0]
    fatto.push("insieme di evasione creato")
  }
  let zonaId = insieme?.service_zones?.[0]?.id as string | undefined
  if (!zonaId) {
    const { result } = await createServiceZonesWorkflow(container).run({
      input: { data: [{ fulfillment_set_id: insieme.id, name: "Italia", geo_zones: [{ country_code: "it", type: "country" as const }] }] },
    })
    zonaId = result[0].id
    fatto.push("zona di consegna Italia creata")
  }
  const { data: profili } = await q.graph({ entity: "shipping_profile", fields: ["id"], pagination: { take: 1 } })
  const profiloId = (profili as any[])[0]?.id
  if (!profiloId) throw Error("Manca il profilo di spedizione")
  const { data: opzioni } = await q.graph({ entity: "shipping_option", fields: ["id", "name"] })
  if (!(opzioni as any[]).some((o) => o.name === "Ritiro in negozio")) {
    await createSellerShippingOptionsWorkflow(container).run({
      input: {
        seller_id: sellerId,
        shipping_options: [{
          name: "Ritiro in negozio",
          price_type: "flat",
          provider_id: "manual_manual",
          service_zone_id: zonaId,
          shipping_profile_id: profiloId,
          type: { label: "Ritiro", description: "Ritiro o consegna al banco", code: "ritiro" },
          prices: [{ currency_code: "eur", amount: 0 }, { region_id: regione.id, amount: 0 }],
          rules: [
            { attribute: "enabled_in_store", value: "true", operator: "eq" },
            { attribute: "is_return", value: "false", operator: "eq" },
          ],
        }] as any,
      },
    })
    fatto.push("opzione «Ritiro in negozio» (0 €) creata")
  }
  console.log(fatto.length ? `Vendita preparata: ${fatto.join("; ")}.` : "Vendita già preparata: nessuna modifica.")
}
