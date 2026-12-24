import type { ExecArgs } from "@medusajs/framework/types"
import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { GET as leggiCatalogo, POST as salva } from "../api/admin/ishtar/catalogo/route"
import { POST as esporta } from "../api/admin/ishtar/catalogo/esporta/route"
import { stabile } from "../api/admin/ishtar/lotti/regole"
import { DB_PROVA } from "./prova-resi"

/**
 * Esportazione del catalogo (piani, ticket 05: IMP-09) sulla copia del database: le schede esportate sono quelle del
 * catalogo, una riga in più per una variante in più, i costi solo con i margini, la riga della variante reimportata
 * rifiutata (SKU già usato) invece di creare un prodotto.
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
    const tutti = { margini: "manage", products: "manage", inventory_items: "edit" }
    const base = { scope: container, auth_context: { actor_id: utente.id, actor_type: "user" }, query: {}, params: {} }
    const chiama = async (rotta: (req: never, res: never) => Promise<unknown>, corpo: object = {}, permissions: object = tutti) => {
      const esito = { stato: 200, corpo: null as any }
      const res = { status: (n: number) => { esito.stato = n; return res }, json: (x: unknown) => { esito.corpo = x } } as unknown as MedusaResponse
      const req = { ...base, permissions, body: corpo } as unknown as AuthenticatedMedusaRequest
      await rotta(req as never, res as never).catch((errore: Error) => { esito.stato = 400; esito.corpo = { message: errore.message } })
      return esito
    }
    const catalogo = async () => (await chiama(leggiCatalogo)).corpo as { products: any[]; fields: any[]; categories: { name: string }[] }

    const iniziale = await catalogo()
    const categoria = iniziale.categories.find((c) => !iniziale.fields.some((f) => f.required && (!f.category || f.category === c.name)))?.name
    if (!categoria) throw Error("serve una categoria senza campi obbligatori")
    const scheda = { name: "Prova esportazione", sku: "PROVA-ESP-1", description: "Riga 1\nRiga 2; \"virgolette\"", category: categoria, gender: "Donna", size: "M", color: "", material: "", price: 1200, cost: 12.5, stock: 3, photos: [], demo: false, status: "draft", custom: {} }
    const creato = await chiama(salva, { product: scheda })
    const p = (await catalogo()).products.find((x) => x.sku === "PROVA-ESP-1")
    await container.resolve(Modules.PRODUCT).createProductVariants([{ product_id: p.id, title: "L", sku: "PROVA-ESP-1-L" }])
    controlla("prodotto di prova con una seconda variante", creato.stato === 200 && Boolean(p), creato.corpo)

    const esportato = await chiama(esporta)
    const righe: any[] = esportato.corpo?.righe ?? []
    const dopo = await catalogo()
    const senzaVarianti = (r: any) => { const { variante_di, variante, ...resto } = r; return resto }
    const principali = righe.filter((r) => !r.variante_di)
    controlla("una riga per ogni scheda del catalogo, con gli stessi valori del catalogo", esportato.stato === 200 && principali.length === dopo.products.length
      && principali.every((r) => stabile(senzaVarianti(r)) === stabile(dopo.products.find((x) => x.id === r.id))), { stato: esportato.stato, righe: righe.length, prodotti: dopo.products.length })
    const mie = righe.filter((r) => r.id === p.id)
    controlla("la variante in più ha una riga con il suo SKU e quello della scheda", righe.length === dopo.products.length + 1 && mie.length === 2
      && mie[0].sku === "PROVA-ESP-1" && mie[0].variante_di === null && mie[1].sku === "PROVA-ESP-1-L" && mie[1].variante_di === "PROVA-ESP-1" && mie[1].variante === "L"
      && mie[1].price === 1200, mie)
    controlla("con i margini: costi, campi e categorie del catalogo", esportato.corpo.margini === true && mie[0].cost === 12.5
      && stabile(esportato.corpo.fields) === stabile(dopo.fields) && stabile(esportato.corpo.categories) === stabile(dopo.categories) && Boolean(Date.parse(esportato.corpo.esportato_il)))
    const senzaMargini = await chiama(esporta, {}, { products: "view" })
    controlla("senza i permessi sui margini: nessun costo", senzaMargini.stato === 200 && senzaMargini.corpo.margini === false && senzaMargini.corpo.righe.every((r: any) => !("cost" in r)), senzaMargini.corpo?.righe?.find((r: any) => "cost" in r))

    // La riga della variante reimportata: per il catalogo è uno SKU nuovo, ma il server lo rifiuta perché già usato.
    const prima = dopo.products.length
    const reimportata = await chiama(salva, { product: { ...scheda, sku: "PROVA-ESP-1-L" } })
    const fine = await catalogo()
    controlla("variante reimportata: riga rifiutata, nessun prodotto creato", reimportata.stato === 400 && fine.products.length === prima && !fine.products.some((x) => x.sku === "PROVA-ESP-1-L"), reimportata.corpo)
  } catch (errore) {
    falliti += 1
    console.log(`NO  prova interrotta → ${(errore as Error).stack?.slice(0, 900)}`)
  }
  console.log(falliti ? `ESITO: ${falliti} controlli falliti` : "ESITO: tutti i controlli passati")
}
