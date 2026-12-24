import type { ExecArgs } from "@medusajs/framework/types"
import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules, TransactionHandlerType } from "@medusajs/framework/utils"
import { StepResponse } from "@medusajs/framework/workflows-sdk"
import { batchProductsWorkflow, importProductsAsChunksWorkflow, importProductsWorkflow } from "@medusajs/medusa/core-flows"
import { DA_VERIFICARE, DEMO_RESTA } from "../api/admin/catalogo/comune/dimostrativi"
import { GET as leggiCatalogo, POST as salva } from "../api/admin/ishtar/catalogo/route"
import { guardiaImportConsole, righeImportInAttesa } from "../api/rotte/dimostrativi"
import { letturaInAttesa, type FlussoImport } from "../api/rotte/pubblicazione"
import { DB_PROVA } from "./prova-resi"

/**
 * Prova dal vivo dell'importazione CSV della console (piani, ticket 05: resto di CAT-06): la conferma di un import che
 * pubblicherebbe un prodotto dimostrativo senza prezzo confermato, o che gli toglierebbe il segno, è rifiutata e il
 * prodotto resta com'era anche dopo aver atteso il workflow; lo stesso import su un prodotto confermato pubblica
 * (controllo positivo: senza, la prova passerebbe anche senza guardia). Flusso a pezzi e flusso vecchio.
 * Gira SOLO sulla copia temporanea: `node backend/infra/prova-resi.mjs importa-console`.
 */
const WORKFLOW: Record<FlussoImport, string> = { vecchio: "import-products", pezzi: "import-products-as-chunks" }
const NON_VERIFICABILE = "Importazione non verificabile: righe in attesa non trovate. Caricare di nuovo il file"

export default async function ({ container }: ExecArgs) {
  const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const { rows } = await pg.raw("select current_database() as nome")
  if (rows[0].nome !== DB_PROVA || !new URL(process.env.DATABASE_URL!).pathname.endsWith(`/${DB_PROVA}`)) throw Error("Questa prova gira solo sulla copia temporanea del database")

  let falliti = 0
  const controlla = (nome: string, ok: boolean, detto: unknown = "") => {
    if (!ok) falliti += 1
    console.log(`${ok ? "OK " : "NO "} ${nome}${ok ? "" : ` → ${JSON.stringify(detto)?.slice(0, 900)}`}`)
  }
  // File che la prova lascia nell'archivio (condiviso con il database vero): il CSV caricato e i pezzi degli import rifiutati.
  const miei = new Set<string>()
  const archivio = container.resolve(Modules.FILE)
  const motore = container.resolve(Modules.WORKFLOW_ENGINE)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  try {
    const [utente] = await container.resolve(Modules.USER).listUsers({}, { take: 1 })
    const permessi = { margini: "manage", products: "manage", inventory_items: "edit" }
    const req = { scope: container, auth_context: { actor_id: utente.id, actor_type: "user" }, permissions: permessi, query: {}, params: {} } as unknown as AuthenticatedMedusaRequest
    const chiama = async (rotta: (req: never, res: never) => Promise<unknown>, corpo: object = {}) => {
      const esito = { stato: 200, corpo: null as any }
      const res = { status: (n: number) => { esito.stato = n; return res }, json: (x: unknown) => { esito.corpo = x } } as unknown as MedusaResponse
      await rotta({ ...req, body: corpo } as never, res as never).catch((errore: Error) => { esito.stato = 400; esito.corpo = { message: errore.message } })
      return esito
    }
    const statoDb = async (id: string) => ((await query.graph({ entity: "product", fields: ["status", "metadata"], filters: { id } })).data[0] as { status: string; metadata: any })

    const { products } = (await chiama(leggiCatalogo)).corpo as { products: any[] }
    const bozze = products.filter((p) => p.demo === true && p.status === "draft" && p.price > 0 && !p.stock_locked)
    const [a, b, c] = bozze
    if (!c) throw Error(`servono 3 bozze dimostrative con prezzo, trovate ${bozze.length}`)
    const giaPubblicato = products.find((p) => p.demo === true && p.status === "active")
    const { data: maniglie } = await query.graph({ entity: "product", fields: ["id", "handle", "variants.id", "variants.title"], filters: { id: [a.id, b.id, c.id, ...(giaPubblicato ? [giaPubblicato.id] : [])] } })
    const trova = (id: string) => (maniglie as { id: string; handle: string; variants: { id: string; title: string }[] }[]).find((m) => m.id === id)!
    const maniglia = (id: string) => trova(id).handle
    for (const p of [a, b]) {
      const r = await chiama(salva, { conferma: { id: p.id, sku: p.sku, prezzo: p.price, ...(p.verifica?.costo?.vero === false ? { costo: p.cost } : {}) } })
      controlla(`conferma del prezzo di ${p.sku} (controllo positivo)`, r.stato === 200, r)
    }

    const csv = (intestazioni: string[], righe: string[][]) => [intestazioni, ...righe].map((r) => r.join(",")).join("\n") + "\n"
    // Come una riga esportata dalla console: prodotto e sua variante (senza la variante, Medusa ne creerebbe una nuova).
    const pubblica = (p: any) => csv(["Product Id", "Product Handle", "Product Status", "Variant Id", "Variant Title"], [[p.id, maniglia(p.id), "published", trova(p.id).variants[0].id, trova(p.id).variants[0].title]])
    const json = (x: unknown) => `"${JSON.stringify(x).replace(/"/g, '""')}"`

    /** Avvia un import come fa la console e lo lascia in attesa di conferma. */
    const avvia = async (flusso: FlussoImport, testo: string) => {
      if (flusso === "vecchio") return (await importProductsWorkflow(container).run({ input: { filename: "prova.csv", fileContent: testo } })).transaction.transactionId
      const file = (await archivio.createFiles({ filename: "prova-importa-console.csv", mimeType: "text/csv", content: Buffer.from(testo).toString("base64") } as never)) as unknown as { id: string }
      miei.add(file.id)
      const id = (await importProductsAsChunksWorkflow(container).run({ input: { filename: "prova.csv", fileKey: file.id } })).transaction.transactionId
      const [esecuzione] = await motore.listWorkflowExecutions({ workflow_id: WORKFLOW.pezzi, transaction_id: id } as never)
      const lettura = letturaInAttesa(esecuzione, "pezzi")
      if (lettura && "pezzi" in lettura) lettura.pezzi.forEach((p) => miei.add(p))
      return id
    }
    /** La guardia come la chiama Medusa sulla rotta di conferma: null se lascia passare, altrimenti il messaggio. */
    const guardia = (flusso: FlussoImport, transazione: string) =>
      new Promise<string | null>((risolvi) => guardiaImportConsole(flusso)({ method: "POST", params: { transaction_id: transazione }, scope: container } as never, {} as never, ((e?: unknown) => {
        if (e && ![DA_VERIFICARE, DEMO_RESTA, NON_VERIFICABILE].includes((e as Error).message)) console.log(`-- guardia: ${(e as Error).name} ${JSON.stringify((e as Error).message).slice(0, 300)} ${(e as Error).stack?.split("\n").slice(1, 4).join(" | ")}`)
        risolvi(e ? (e as Error).message : null)
      }) as never))
    /** Ciò che fa la rotta di Medusa dopo la guardia. */
    const conferma = (flusso: FlussoImport, transazione: string) => motore.setStepSuccess({
      idempotencyKey: { action: TransactionHandlerType.INVOKE, transactionId: transazione, stepId: "wait-confirmation-product-import", workflowId: WORKFLOW[flusso] },
      stepResponse: new StepResponse(true),
    } as never)
    /** Stato dell'esecuzione dopo l'attesa: "finito" quando Medusa l'ha tolta (concluso senza conservazione). */
    const attendi = async (flusso: FlussoImport, transazione: string, ms: number, finoAllaFine: boolean, fatto: () => Promise<boolean> = async () => false) => {
      const fine = Date.now() + ms
      let stato = "assente"
      while (Date.now() < fine) {
        const [e] = await motore.listWorkflowExecutions({ workflow_id: WORKFLOW[flusso], transaction_id: transazione } as never)
        stato = e ? String((e as any).state) : "finito"
        if (finoAllaFine && (["finito", "done", "failed", "reverted"].includes(stato) || (await fatto()))) break
        await new Promise((r) => setTimeout(r, 1000))
      }
      return stato
    }

    for (const flusso of ["vecchio", "pezzi"] as FlussoImport[]) {
      const positivo = flusso === "vecchio" ? a : b
      // Rifiutato: il dimostrativo non confermato. Si attende comunque: la scrittura, se partisse, è in un passo in sottofondo.
      const tr = await avvia(flusso, pubblica(c))
      const rifiuto = await guardia(flusso, tr)
      controlla(`${flusso}: conferma di un import che pubblica un dimostrativo non confermato rifiutata`, rifiuto === DA_VERIFICARE, rifiuto)
      const statoRifiutato = await attendi(flusso, tr, 8000, false)
      controlla(`${flusso}: … dopo 8 s l'import è ancora in attesa e il prodotto resta bozza`, statoRifiutato === "invoking" && (await statoDb(c.id)).status === "draft", [statoRifiutato, (await statoDb(c.id)).status])
      // Controllo positivo: stesso CSV su un dimostrativo confermato, confermato come fa la rotta, pubblica davvero.
      const tp = await avvia(flusso, pubblica(positivo))
      const passa = await guardia(flusso, tp)
      controlla(`${flusso}: lo stesso import su un dimostrativo confermato passa la guardia`, passa === null, passa)
      if (passa === null) await conferma(flusso, tp)
      const statoPositivo = await attendi(flusso, tp, 60_000, true, async () => (await statoDb(positivo.id)).status === "published")
      if ((await statoDb(positivo.id)).status !== "published") {
        // Per capire perché: le stesse righe scritte direttamente, con l'errore di Medusa.
        const [e] = await motore.listWorkflowExecutions({ workflow_id: WORKFLOW[flusso], transaction_id: tp } as never)
        console.log(`-- ${flusso}: errori ${JSON.stringify((e as any)?.context?.errors ?? null)?.slice(0, 600)}`)
        const { errors } = await batchProductsWorkflow(container).run({ input: { create: [], update: [{ id: positivo.id, status: "published", variants: [{ id: trova(positivo.id).variants[0].id, title: trova(positivo.id).variants[0].title, prices: [] }] }] } as never, throwOnError: false })
        console.log(`-- ${flusso}: scrittura diretta ${JSON.stringify(errors?.map((x: any) => x.error?.message ?? x))?.slice(0, 600)}`)
      }
      // Il flusso a pezzi resta «invoking» anche dopo aver scritto: l'ultimo passo manda un avviso al canale «feed», che qui
      // non ha un fornitore. Conta che il prodotto sia scritto.
      controlla(`${flusso}: … confermato, il prodotto è pubblicato (workflow: ${statoPositivo})`, (await statoDb(positivo.id)).status === "published", [statoPositivo, (await statoDb(positivo.id)).status])
    }

    // Il segno «dati dimostrativi» non si toglie con una cella «Product Metadata» (Medusa sostituisce la chiave intera).
    // Solo nel flusso a pezzi: quello vecchio legge la cella già come oggetto e Medusa poi la scarta (vedi sotto).
    const metadati = (valore: unknown) => csv(["Product Id", "Product Handle", "Product Metadata"], [[c.id, maniglia(c.id), json(valore)]])
    for (const valore of [{ ishtar_v1: "" }, { ishtar_v1: { demo: false } }, { ishtar_v1: { categoria: "Borse" } }]) {
      const t = await avvia("pezzi", metadati(valore))
      controlla(`pezzi: metadati ${JSON.stringify(valore)} su un dimostrativo: rifiutato`, (await guardia("pezzi", t)) === DEMO_RESTA, await righeImportInAttesa(container, "pezzi", t))
    }
    controlla("… e il segno è ancora lì", (await statoDb(c.id)).metadata?.ishtar_v1?.demo === true)
    // Un metadato diverso da ishtar_v1 non riguarda il segno.
    const altro = await avvia("pezzi", metadati({ nota: "prova" }))
    controlla("pezzi: metadati senza ishtar_v1: la guardia lascia passare", (await guardia("pezzi", altro)) === null)
    const vecchio = await righeImportInAttesa(container, "vecchio", await avvia("vecchio", metadati({ ishtar_v1: "" })))
    controlla("vecchio: la cella dei metadati non arriva alle righe (Medusa la scarta), il segno non si può togliere", !!vecchio && vecchio.update.every((u: any) => !("metadata" in u)), vecchio)

    // Creazione dal CSV: un dimostrativo già pubblicato no, in bozza sì (come dal pannello).
    const crea = (stato: string) => csv(["Product Handle", "Product Title", "Product Status", "Product Metadata", "Variant Title"], [[`prova-import-${stato}-${Date.now()}`, "Prova import", stato, json({ ishtar_v1: { demo: true } }), "Unica"]])
    controlla("pezzi: creare un dimostrativo già pubblicato dal CSV rifiutato", (await guardia("pezzi", await avvia("pezzi", crea("published")))) === DA_VERIFICARE)
    controlla("pezzi: crearlo in bozza passa", (await guardia("pezzi", await avvia("pezzi", crea("draft")))) === null)
    // Flusso vecchio: senza metadati il prodotto nasce senza il segno, quindi non è un dimostrativo e può nascere pubblicato.
    const nuovoVecchio = await avvia("vecchio", crea("published"))
    const righeNuovo = await righeImportInAttesa(container, "vecchio", nuovoVecchio)
    controlla("vecchio: il prodotto creato non porta il segno (metadati scartati), quindi la guardia lo lascia passare", (await guardia("vecchio", nuovoVecchio)) === null && !!righeNuovo && righeNuovo.create.every((p: any) => !p.metadata), righeNuovo)

    // Il dimostrativo già pubblicato dal titolare: un CSV che lo lascia pubblicato e ne cambia il nome passa.
    if (giaPubblicato) {
      const t = await avvia("vecchio", csv(["Product Id", "Product Handle", "Product Title", "Product Status"], [[giaPubblicato.id, maniglia(giaPubblicato.id), "Altro nome", "published"]]))
      controlla("il dimostrativo già pubblicato (dati del titolare) si aggiorna come prima", (await guardia("vecchio", t)) === null)
    }
    controlla("transazione inesistente: conferma rifiutata, mai lasciata passare alla cieca", (await guardia("pezzi", "auto-inesistente")) === NON_VERIFICABILE && (await guardia("vecchio", "auto-inesistente")) === NON_VERIFICABILE)
  } catch (errore) {
    falliti += 1
    console.log(`NO  prova interrotta → ${JSON.stringify((errore as Error).message).slice(0, 1500)}\n${(errore as Error).stack?.split("\n").slice(1, 5).join("\n")}`)
  } finally {
    // I pezzi degli import confermati li ha già tolti Medusa: si ignora l'errore di quelli che non ci sono più.
    for (const id of miei) await archivio.deleteFiles([id]).catch(() => undefined)
    console.log(`-- file di prova tolti dall'archivio: ${miei.size}`)
  }
  console.log(falliti ? `ESITO: ${falliti} controlli falliti` : "ESITO: tutti i controlli passati")
  if (falliti) process.exitCode = 1
}
