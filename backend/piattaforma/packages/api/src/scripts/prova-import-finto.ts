import fs from "node:fs"
import path from "node:path"
import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { deleteCustomersWorkflow } from "@medusajs/medusa/core-flows"
import { productEditDeleteProductWorkflow } from "@mercurjs/core/workflows"
import { anteprima, applica } from "../api/admin/connectors/lib/importa"
import { leggiOfferte, rimuoviOfferte } from "../api/admin/catalogo/comune/offerte"
import { CAMPI_PRODOTTO } from "../api/admin/ishtar/catalogo/aggiornamento"
import { catalogoIshtar } from "../api/admin/ishtar/catalogo/vista"
import { IMPORTAZIONI_MODULE } from "../modules/importazioni"
import type ImportazioniModuleService from "../modules/importazioni/service"
import type { Sorgente } from "../modules/importazioni/tipi"

/**
 * Prova completa dell'import sul database vero con un negozio finto iniettato (nessuna rete): anteprima, applicazione,
 * controlli su catalogo, clienti e ordini esterni, secondo import senza doppioni, poi pulizia di tutto ciò che ha creato.
 * Uso, da backend/piattaforma/packages/api: node node_modules/@medusajs/cli/cli.js exec ./src/scripts/prova-import-finto.ts
 */
const FONTE = "woocommerce:prova-import.invalid"
const PREFISSO = "PROVA-IMP-"

const sorgente: Sorgente = {
  fonte: FONTE,
  prodotti: async () => ({
    elementi: [
      {
        id: "p1",
        titolo: "PROVA IMPORT Camicia",
        descrizione: "Prodotto di prova dell'import, da eliminare",
        stato: "attivo",
        categoria: null,
        foto: [],
        varianti: [
          { id: "v1", sku: `${PREFISSO}CAM-S`, opzioni: { Taglia: "S" }, prezzo: 49, scorte: 3 },
          { id: "v2", sku: `${PREFISSO}CAM-M`, opzioni: { Taglia: "M" }, prezzo: 49, scorte: 1 },
        ],
      },
      { id: "p2", titolo: "PROVA IMPORT Pochette", descrizione: "", stato: "bozza", categoria: null, foto: [], varianti: [{ id: "v3", sku: null, opzioni: {}, prezzo: 30, scorte: 2 }] },
    ],
    troncato: false,
    avvisi: [],
  }),
  clienti: async () => ({
    elementi: [
      { id: "c1", email: "prova-import-1@example.invalid", nome: "Prova", cognome: "Import", telefono: null, newsletter: true },
      { id: "c2", email: null, nome: "Senza email", cognome: "", telefono: null, newsletter: null },
    ],
    troncato: false,
    avvisi: [],
  }),
  ordini: async () => ({
    elementi: [{ id: "o1", numero: "PROVA-1", data: "2026-11-20T10:00:00Z", stato: "processing", valuta: "EUR", totale: 98, email: "prova-import-1@example.invalid", cliente_id: "c1", righe: [{ sku: `${PREFISSO}CAM-M`, titolo: "Camicia", quantita: 2, prezzo: 49 }] }],
    troncato: false,
    avvisi: [],
  }),
}

export default async function provaImportFinto({ container }: ExecArgs) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const importazioni = container.resolve<ImportazioniModuleService>(IMPORTAZIONI_MODULE)
  const controlli: Array<{ controllo: string; ok: boolean; dettaglio?: unknown }> = []
  const verifica = (controllo: string, ok: boolean, dettaglio?: unknown) => {
    controlli.push({ controllo, ok, dettaglio })
    console.log(`${ok ? "OK " : "NO "} ${controllo}${dettaglio !== undefined ? ` — ${JSON.stringify(dettaglio)}` : ""}`)
  }
  const { data: utenti } = await query.graph({ entity: "user", fields: ["id"], pagination: { take: 1 } })
  const autore = (utenti[0] as any)?.id
  if (!autore) throw new Error("Nessun utente proprietario")
  const store = (await query.graph({ entity: "store", fields: ["metadata"], pagination: { take: 1 } })).data[0] as any
  const config = store.metadata.ishtar_catalog
  const categoria = config.categories[0].name

  const prodottiProva = async () => {
    const { data } = await query.graph({ entity: "product", fields: CAMPI_PRODOTTO, pagination: { take: 10000 } })
    const offerte = await leggiOfferte(container, { seller_id: config.seller_id })
    return (catalogoIshtar(data as any[], offerte as any[], true, config.categories.map((c: any) => c.name)) as any[]).filter((p) => String(p.sku).startsWith(PREFISSO) || /PROVA IMPORT/.test(p.name))
  }
  if ((await prodottiProva()).length) throw new Error("Esistono già prodotti di prova: pulire prima di ripetere")

  try {
    const prima = await anteprima(container, "woocommerce", ["prodotti", "clienti", "ordini"], 250, sorgente)
    verifica("anteprima: 3 varianti nuove, 1 cliente nuovo e 1 scartato, 1 ordine", prima.riepilogo.tipi.prodotti?.nuovo === 3 && prima.riepilogo.tipi.clienti?.nuovo === 1 && prima.riepilogo.tipi.clienti?.scarta === 1 && prima.riepilogo.tipi.ordini?.nuovo === 1, prima.riepilogo.tipi)
    verifica("anteprima: nessuna scrittura nel catalogo", (await prodottiProva()).length === 0)

    let esito: any
    for (let i = 0; i < 20; i++) {
      esito = await applica({ scope: container, autore }, "woocommerce", prima.lotto, categoria)
      if (esito.restanti === 0) break
    }
    verifica("applicazione: 5 creati, nessun errore", esito.riepilogo.esiti.creati === 5 && !esito.riepilogo.esiti.errori.length, esito.riepilogo.esiti)

    const prodotti = await prodottiProva()
    verifica("catalogo del pannello: 3 prodotti in bozza nella categoria scelta", prodotti.length === 3 && prodotti.every((p) => p.status === "draft" && p.category === categoria), prodotti.map((p) => ({ sku: p.sku, status: p.status, price: p.price, stock: p.stock, size: p.size })))
    verifica("prezzi e scorte iniziali dal negozio, SKU generato per la variante senza codice", prodotti.some((p) => p.sku === `${PREFISSO}CAM-S` && p.price === 49 && p.stock === 3) && prodotti.some((p) => p.sku === "WOO-v3"))

    const { data: clienti } = await query.graph({ entity: "customer", fields: ["id", "email", "metadata"], filters: { email: "prova-import-1@example.invalid" } })
    const cliente = clienti[0] as any
    verifica("cliente creato senza newsletter, con provenienza", Boolean(cliente) && cliente.metadata?.newsletter === false && cliente.metadata?.origine_esterna?.fonte === FONTE, cliente?.metadata)

    const ordini = await importazioni.listOrdineImports({ fonte: FONTE })
    verifica("ordine esterno separato, legato al cliente", ordini.length === 1 && ordini[0].cliente_id === cliente?.id, ordini.map((o) => ({ numero: o.numero, totale: o.totale, cliente: o.cliente_id })))

    const seconda = await anteprima(container, "woocommerce", ["prodotti", "clienti", "ordini"], 250, sorgente)
    verifica("seconda anteprima: tutto già collegato", seconda.riepilogo.tipi.prodotti?.collegato === 3 && seconda.riepilogo.tipi.clienti?.collegato === 1 && seconda.riepilogo.tipi.ordini?.collegato === 1, seconda.riepilogo.tipi)
    const ripetuto = await applica({ scope: container, autore }, "woocommerce", seconda.lotto, categoria)
    verifica("secondo import: nessun record nuovo", (ripetuto.riepilogo as any).esiti.creati === 0 && (await prodottiProva()).length === 3 && (await importazioni.listOrdineImports({ fonte: FONTE })).length === 1, (ripetuto.riepilogo as any).esiti)

    const lotti = await importazioni.listLottoImportaziones({ fonte: FONTE })
    verifica("lotti conclusi senza dati dei clienti conservati", lotti.every((l) => l.stato === "completato" && ((l.voci as any)?.elenco ?? []).length === 0))
  } finally {
    // Pulizia: prodotti con offerte e magazzino, clienti, ordini esterni, legami e lotti della fonte di prova.
    for (const p of await prodottiProva()) {
      await rimuoviOfferte(container, await leggiOfferte(container, { product_id: p.id }))
      await productEditDeleteProductWorkflow(container).run({ input: { product_id: p.id, created_by: autore, auto_confirm: true } })
    }
    const { data: clienti } = await query.graph({ entity: "customer", fields: ["id"], filters: { email: "prova-import-1@example.invalid" } })
    if (clienti.length) await deleteCustomersWorkflow(container).run({ input: { ids: (clienti as any[]).map((c) => c.id) } })
    const ordini = await importazioni.listOrdineImports({ fonte: FONTE })
    if (ordini.length) await importazioni.deleteOrdineImports(ordini.map((o) => o.id))
    const legami = await importazioni.listLegames({ fonte: FONTE })
    if (legami.length) await importazioni.deleteLegames(legami.map((l) => l.id))
    const lotti = await importazioni.listLottoImportaziones({ fonte: FONTE })
    if (lotti.length) await importazioni.deleteLottoImportaziones(lotti.map((l) => l.id))
    verifica("pulizia: nessun prodotto, cliente, ordine o legame di prova rimasto", (await prodottiProva()).length === 0 && !(await importazioni.listLegames({ fonte: FONTE })).length)
    const rapporto = path.resolve(process.cwd(), "../../../../verifiche/import-finto-2026-11-21.json")
    fs.writeFileSync(rapporto, JSON.stringify({ eseguito_il: new Date().toISOString(), fonte: FONTE, controlli, superati: controlli.every((c) => c.ok) }, null, 2))
    console.log(`Rapporto: ${rapporto}`)
  }
}
