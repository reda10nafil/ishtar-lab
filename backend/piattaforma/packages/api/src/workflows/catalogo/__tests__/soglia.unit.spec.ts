/*
 * Punto di riordino nel vero workflow «ishtar-aggiorna-prodotto» (motore di Medusa) su un magazzino finto in memoria: la
 * soglia finisce nella voce senza toccare gli altri metadati e, se un passo dopo fallisce, torna quella di prima.
 */
/* eslint-disable @typescript-eslint/no-var-requires */
// Offerte di Mercur: un workflow finto che fallisce a comando, per far partire l'annullamento.
jest.mock("@mercurjs/core/workflows", () => {
  const { createStep, createWorkflow, StepResponse, WorkflowResponse } = require("@medusajs/framework/workflows-sdk")
  const vuoto = (nome: string) => createWorkflow(nome, (input: unknown) => new WorkflowResponse(input))
  const offerte = createStep("prova-soglia-offerte", async (input: { offers: { id: string }[] }) => {
    if (input.offers[0].id === "guasta") throw new Error("prezzo rifiutato")
    return new StepResponse(input.offers)
  })
  return {
    createOffersWorkflow: vuoto("prova-create-offers"),
    createProductsWorkflow: vuoto("prova-create-products"),
    createSellerStockLocationsWorkflow: vuoto("prova-create-locations"),
    updateOffersWorkflow: createWorkflow("prova-update-offers", (input: any) => new WorkflowResponse(offerte(input))),
  }
})
const { createMedusaContainer, Modules, ContainerRegistrationKeys } = require("@medusajs/framework/utils")
const { asValue } = require("@medusajs/framework/awilix")
const { esegui, aggiornaProdottoCatalogoWorkflow } = require("../salvataggio-prodotto")

function ambiente(metadata: Record<string, unknown> | null) {
  const voce = { id: "iitem_1", metadata }
  const scritture: unknown[] = []
  const chiavi: string[][] = []
  const nulla = async () => {}
  const container = createMedusaContainer()
  container.register({
    [Modules.LOCKING]: asValue({ execute: async (c: string[], lavoro: () => Promise<unknown>) => { chiavi.push(c); return lavoro() } }),
    [Modules.INVENTORY]: asValue({
      retrieveInventoryItem: async () => structuredClone(voce),
      updateInventoryItems: async (d: { metadata: Record<string, unknown> }) => { scritture.push(d.metadata.soglia_sicurezza); voce.metadata = { ...voce.metadata, ...d.metadata } },
    }),
    [Modules.EVENT_BUS]: asValue({ emit: nulla, releaseGroupedEvents: nulla, clearGroupedEvents: nulla }),
    [ContainerRegistrationKeys.LOGGER]: asValue({ error: nulla, info: nulla, warn: nulla, debug: nulla }),
  })
  return { container, voce, scritture, chiavi }
}
const modifica = (soglia: object | null, offerta: object | null = null) => ({ id: "prod_1", prodotto: null, scorte: null, offerta, soglia, updated_by: "user_1" })

describe("punto di riordino nel workflow del prodotto", () => {
  it("si scrive nella voce, sotto il suo lucchetto, e gli altri metadati restano", async () => {
    const a = ambiente({ fornitore: "Pelletteria", soglia_sicurezza: 5 })
    const esito = await esegui(aggiornaProdottoCatalogoWorkflow, a.container, modifica({ voce: "iitem_1", valore: 8 }))
    expect(esito.esito).toBe("fatto")
    expect(a.voce.metadata).toEqual({ fornitore: "Pelletteria", soglia_sicurezza: 8 })
    expect(a.chiavi).toEqual([["iitem_1"]])
  })

  it("nessuna soglia nella modifica: la voce non si tocca", async () => {
    const a = ambiente({ soglia_sicurezza: 5 })
    await esegui(aggiornaProdottoCatalogoWorkflow, a.container, modifica(null, { id: "off_1" }))
    expect(a.scritture).toEqual([])
  })

  it("il prezzo fallisce dopo: torna la soglia di prima, o nessuna se la voce non ne aveva una sua", async () => {
    for (const prima of [5, 0, null]) {
      const a = ambiente(prima === null ? null : { soglia_sicurezza: prima })
      const esito = await esegui(aggiornaProdottoCatalogoWorkflow, a.container, modifica({ voce: "iitem_1", valore: 8 }, { id: "guasta" }))
      expect(esito.esito).toBe("annullato")
      expect(a.scritture).toEqual([8, prima])
    }
  })
})
