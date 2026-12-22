import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { deleteCustomersWorkflow } from "@medusajs/medusa/core-flows"
import { productEditDeleteProductWorkflow } from "@mercurjs/core/workflows"
import { leggiOfferte, rimuoviOfferte } from "../api/admin/catalogo/comune/offerte"
import { IMPORTAZIONI_MODULE } from "../modules/importazioni"
import type ImportazioniModuleService from "../modules/importazioni/service"

/**
 * Toglie quello che un import ha creato da una fonte (per esempio dopo una prova): prodotti e clienti creati dall'import,
 * ordini esterni, legami e lotti. I record di Ishtar che l'import aveva solo collegato restano: si cancella un prodotto o
 * un cliente solo se nei metadati porta la stessa fonte come origine.
 * Uso, da backend/piattaforma/packages/api:
 *   node node_modules/@medusajs/cli/cli.js exec ./src/scripts/pulisci-import-fonte.ts <fonte>            (solo elenco)
 *   node node_modules/@medusajs/cli/cli.js exec ./src/scripts/pulisci-import-fonte.ts <fonte> conferma
 */
export default async function pulisciImportFonte({ container, args }: ExecArgs) {
  // La CLI di Medusa rifiuta le opzioni sconosciute (--qualcosa): la conferma è la parola «conferma».
  const fonte = args?.find((a) => a !== "conferma")
  const conferma = Boolean(args?.includes("conferma"))
  if (!fonte || !/^[a-z_]+:[A-Za-z0-9.-]+$/.test(fonte)) throw new Error("Indicare la fonte, per esempio api_personalizzata:dummyjson.com")
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const importazioni = container.resolve<ImportazioniModuleService>(IMPORTAZIONI_MODULE)
  const legami = await importazioni.listLegames({ fonte })
  const idsDi = (tipo: string) => [...new Set(legami.filter((l) => l.tipo === tipo).map((l) => l.id_ishtar))]

  const prodotti = idsDi("variante").length
    ? ((await query.graph({ entity: "product", fields: ["id", "metadata"], filters: { id: idsDi("variante") } })).data as any[]).filter((p) => p.metadata?.origine_esterna?.fonte === fonte)
    : []
  const clienti = idsDi("cliente").length
    ? ((await query.graph({ entity: "customer", fields: ["id", "metadata"], filters: { id: idsDi("cliente") } })).data as any[]).filter((c) => c.metadata?.origine_esterna?.fonte === fonte)
    : []
  const ordini = await importazioni.listOrdineImports({ fonte })
  const lotti = await importazioni.listLottoImportaziones({ fonte })
  console.log(`Fonte ${fonte}: ${prodotti.length} prodotti e ${clienti.length} clienti creati dall'import, ${ordini.length} ordini esterni, ${legami.length} legami, ${lotti.length} lotti`)
  console.log(`Restano (solo collegati, non creati dall'import): ${idsDi("variante").length - prodotti.length} prodotti, ${idsDi("cliente").length - clienti.length} clienti`)
  if (!conferma) {
    console.log("Nessuna modifica: ripetere aggiungendo la parola conferma per cancellare")
    return
  }
  const { data: utenti } = await query.graph({ entity: "user", fields: ["id"], pagination: { take: 1 } })
  const autore = (utenti[0] as any).id
  for (const p of prodotti) {
    await rimuoviOfferte(container, await leggiOfferte(container, { product_id: p.id }))
    await productEditDeleteProductWorkflow(container).run({ input: { product_id: p.id, created_by: autore, auto_confirm: true } })
  }
  if (clienti.length) await deleteCustomersWorkflow(container).run({ input: { ids: clienti.map((c) => c.id) } })
  if (ordini.length) await importazioni.deleteOrdineImports(ordini.map((o) => o.id))
  if (legami.length) await importazioni.deleteLegames(legami.map((l) => l.id))
  if (lotti.length) await importazioni.deleteLottoImportaziones(lotti.map((l) => l.id))
  console.log("Pulizia completata")
}
