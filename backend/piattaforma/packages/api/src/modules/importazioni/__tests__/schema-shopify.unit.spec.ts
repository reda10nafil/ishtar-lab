import fs from "node:fs"
import path from "node:path"
import { QUERY_SHOPIFY } from "../sorgenti/shopify"
import { trovaServizio } from "../../connectors/catalogo"

/**
 * Le query di Shopify controllate con il parser GraphQL vero contro uno schema ridotto, scritto con i soli campi
 * confermati sulla documentazione Admin API 2026-10 (oggetti Product, ProductVariant, MediaImage, Customer,
 * CustomerEmailAddress, CustomerPhoneNumber, Order, LineItem e la query orders, letti il 21/11/2026).
 * Un campo scritto male o non confermato fa fallire il test invece del primo import reale.
 */
const SCHEMA = `
type Query {
  products(first: Int, after: String): ProductConnection!
  customers(first: Int, after: String): CustomerConnection!
  orders(first: Int, after: String, sortKey: OrderSortKeys, reverse: Boolean): OrderConnection!
  shop: Shop!
}
type Shop { name: String! myshopifyDomain: String! }
type PageInfo { hasNextPage: Boolean! endCursor: String }
type ProductConnection { pageInfo: PageInfo! nodes: [Product!]! }
enum ProductStatus { ACTIVE ARCHIVED DRAFT UNLISTED }
type Product {
  id: ID! title: String! description: String! status: ProductStatus! productType: String!
  category: TaxonomyCategory
  media(first: Int): MediaConnection!
  variants(first: Int): ProductVariantConnection!
}
type TaxonomyCategory { name: String! }
interface Media { id: ID! }
type MediaImage implements Media { id: ID! image: Image }
type Image { url: String! }
type MediaConnection { nodes: [Media!]! }
type ProductVariantConnection { pageInfo: PageInfo! nodes: [ProductVariant!]! }
type ProductVariant { id: ID! sku: String price: String! inventoryQuantity: Int inventoryItem: InventoryItem! selectedOptions: [SelectedOption!]! }
type InventoryItem { tracked: Boolean! }
type SelectedOption { name: String! value: String! }
type CustomerConnection { pageInfo: PageInfo! nodes: [Customer!]! }
type Customer { id: ID! firstName: String lastName: String defaultEmailAddress: CustomerEmailAddress defaultPhoneNumber: CustomerPhoneNumber }
type CustomerEmailAddress { emailAddress: String! marketingState: String! }
type CustomerPhoneNumber { phoneNumber: String! }
enum OrderSortKeys { CREATED_AT PROCESSED_AT }
type OrderConnection { pageInfo: PageInfo! nodes: [Order!]! }
type Order {
  id: ID! name: String! createdAt: String! displayFinancialStatus: String currencyCode: String! email: String
  totalPriceSet: MoneyBag! customer: Customer lineItems(first: Int): LineItemConnection!
}
type MoneyBag { shopMoney: MoneyV2! }
type MoneyV2 { amount: String! currencyCode: String! }
type LineItemConnection { nodes: [LineItem!]! }
type LineItem { sku: String title: String! quantity: Int! originalUnitPriceSet: MoneyBag! }
`

// graphql è nelle dipendenze di Medusa ma non risolvibile dal pacchetto API: si carica dalla cartella di bun.
const cartella = path.resolve(__dirname, "../../../../../../node_modules/.bun")
const versione = fs.existsSync(cartella) ? fs.readdirSync(cartella).find((d) => /^graphql@\d/.test(d)) : undefined
const graphql = versione ? require(path.join(cartella, versione, "node_modules/graphql")) : null
const prova = graphql ? it : it.skip

describe("query Shopify contro lo schema 2026-10", () => {
  prova.each(Object.entries(QUERY_SHOPIFY))("%s: sintassi e campi validi", (_nome, testo) => {
    const schema = graphql.buildSchema(SCHEMA)
    const errori = graphql.validate(schema, graphql.parse(testo))
    expect(errori.map((e: Error) => e.message)).toEqual([])
  })

  prova("prova del collegamento valida", () => {
    const { json } = trovaServizio("shopify")!.prova!({ shop: "ishtar.myshopify.com" }, { access_token: "t" })
    const errori = graphql.validate(graphql.buildSchema(SCHEMA), graphql.parse((json as { query: string }).query))
    expect(errori).toEqual([])
  })

  prova("un campo inventato viene scoperto", () => {
    const errori = graphql.validate(graphql.buildSchema(SCHEMA), graphql.parse("{ products(first: 1) { nodes { inventato } } }"))
    expect(errori.length).toBe(1)
  })
})
