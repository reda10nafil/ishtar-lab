import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, transform, when, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { updateProductsWorkflow, updateProductVariantsWorkflow, useQueryGraphStep } from "@medusajs/medusa/core-flows"
import { createOffersWorkflow, createProductsWorkflow, createSellerStockLocationsWorkflow, updateOffersWorkflow } from "@mercurjs/core/workflows"
import { classificaEsito, compensazioniFallite } from "./esito"
import { ARCHIVIO_SCORTE_MODULE } from "../../modules/archivio-scorte"
import { annullaMovimenti, applicaMovimenti, ConflittoScorte, livelloIniziale, metadatiLivello, statoLivello, type Applicato, type ConteggioPannello, type MovimentoPannello, type VoceStorico } from "./movimenti"
import { CHIAVI_PANNELLO, fotografiaProdotto, ripristinoProdotto, type FotografiaProdotto } from "./ripristino"

/*
 * Salvataggio di un prodotto «tutto o niente». Prima ogni passaggio (prodotto, deposito, offerte, scorte, scheda) era un
 * workflow a sé: un errore a metà lasciava un prodotto senza offerta o senza scheda Ishtar, invisibile nel pannello e con
 * lo SKU occupato, oppure prezzo nuovo con scorte vecchie. Qui i workflow di Medusa e Mercur diventano passi di un solo
 * workflow: se un passo fallisce, quelli già fatti vengono annullati in ordine inverso (compensazione).
 * Le letture (deposito esistente, profilo di spedizione, offerta attuale) si fanno prima, fuori dal workflow.
 */

const VALUTA = "eur"

export type RigaOfferta = {
  sku: string
  ean?: string | null
  prezzo?: number | null
  metadata: Record<string, unknown>
  quantita: number
  /** Metadati del livello con il carico iniziale nello storico (caricoIniziale), se c'è una quantità. */
  metadati_livello?: Record<string, unknown>
}

export type InputCreazione = {
  /** Prodotto per la creazione di Mercur: campi, varianti, metadati (compresa la scheda Ishtar), aziende. */
  prodotto: Record<string, unknown>
  created_by: string
  offerte: null | {
    azienda: string
    firma: string
    profilo: string
    /** Deposito dell'azienda se esiste già; altrimenti, se serve una quantità, si crea qui. */
    deposito: string | null
    nome_deposito: string
    righe: RigaOfferta[]
  }
}

export const creaProdottoCatalogoWorkflow = createWorkflow("ishtar-crea-prodotto", (input: InputCreazione) => {
  const prodotti = createProductsWorkflow.runAsStep({
    input: transform({ input }, ({ input }) => ({ products: [input.prodotto], created_by: input.created_by }) as any),
  })
  const id = transform({ prodotti }, ({ prodotti }) => (prodotti as unknown as { id: string }[])[0].id)

  // Mercur crea le varianti in un workflow annidato e restituisce solo i prodotti: gli id si leggono per SKU.
  const { data: varianti } = useQueryGraphStep({
    entity: "variant",
    fields: ["id", "sku"],
    filters: transform({ id }, ({ id }) => ({ product_id: id })),
  }).config({ name: "ishtar-crea-prodotto-varianti" })

  const serveDeposito = transform({ input }, ({ input }) =>
    Boolean(input.offerte && !input.offerte.deposito && input.offerte.righe.some((r) => r.quantita > 0)))
  const nuovoDeposito = when({ serveDeposito }, ({ serveDeposito }) => serveDeposito).then(() =>
    createSellerStockLocationsWorkflow.runAsStep({
      input: transform({ input }, ({ input }) => ({ seller_id: input.offerte!.azienda, locations: [{ name: input.offerte!.nome_deposito }] })),
    }))

  const offerte = transform({ input, varianti, nuovoDeposito }, ({ input, varianti, nuovoDeposito }) => {
    const o = input.offerte
    if (!o) return null
    const deposito = o.deposito ?? (nuovoDeposito as unknown as { id: string }[] | undefined)?.[0]?.id ?? null
    const perCodice = new Map((varianti as { id: string; sku: string }[]).map((v) => [v.sku, v.id]))
    return {
      offers: o.righe.map((r) => ({
        seller_id: o.azienda,
        created_by: o.firma,
        variant_id: perCodice.get(r.sku) ?? "",
        sku: r.sku,
        ean: r.ean || null,
        upc: null,
        shipping_profile_id: o.profilo,
        leadtime_to_ship: null,
        condition_id: null,
        metadata: r.metadata,
        prices: r.prezzo === null || r.prezzo === undefined ? [] : [{ amount: r.prezzo, currency_code: VALUTA }],
        inventory_items: [{
          sku: r.sku,
          required_quantity: 1,
          stock_levels: livelloIniziale(deposito, r.quantita, r.metadati_livello),
        }],
      })),
    }
  })
  when({ offerte }, ({ offerte }) => Boolean(offerte)).then(() => createOffersWorkflow.runAsStep({ input: offerte as any }))

  return new WorkflowResponse(id)
})

/**
 * Passo che fotografa il prodotto prima dell'aggiornamento e, se il salvataggio viene annullato, lo riscrive per intero:
 * la compensazione di updateProductsWorkflow non rimette metadati e categorie (ripristino.ts). Le compensazioni girano in
 * ordine inverso, quindi questa arriva dopo quella di updateProductsWorkflow e ha l'ultima parola.
 */
const ricordaProdottoStep = createStep(
  "ishtar-ricorda-prodotto",
  async (id: string, { container }) => {
    const servizio = container.resolve(Modules.PRODUCT) as unknown as { retrieveProduct: (id: string, opzioni: object) => Promise<any> }
    const prodotto = await servizio.retrieveProduct(id, { relations: ["categories", "images"] })
    return new StepResponse(id, fotografiaProdotto(prodotto, CHIAVI_PANNELLO))
  },
  async (fotografia: FotografiaProdotto | undefined, { container }) => {
    if (!fotografia) return
    const servizio = container.resolve(Modules.PRODUCT) as unknown as { updateProducts: (id: string, dati: object) => Promise<unknown> }
    await servizio.updateProducts(fotografia.id, ripristinoProdotto(fotografia))
  }
)

/** Attesa massima del lucchetto della voce di magazzino (lo stesso di evasioni e resi di Medusa). */
const ATTESA_VOCE = 30

export type InputScorte = {
  voce: string
  /** Deposito del livello; null se la voce non ha ancora livelli: si usa quello dell'azienda o lo si crea qui. */
  deposito: string | null
  azienda: string
  nome_deposito: string
  movimenti: MovimentoPannello[]
  conteggio?: ConteggioPannello
  chi: string
  quando: string
}

type Annullamento = { voce: string; deposito: string; nuovi: Applicato[]; creato: boolean; conteggioPrima?: string | null } | null

type Magazzino = {
  listInventoryLevels: (filtri: object) => Promise<Array<{ id: string; stocked_quantity?: unknown; incoming_quantity?: unknown; reserved_quantity?: unknown; metadata?: Record<string, unknown> | null }>>
  updateInventoryLevels: (dati: object[]) => Promise<unknown>
  createInventoryLevels: (dati: object[]) => Promise<unknown>
  deleteInventoryLevels: (ids: string[]) => Promise<void>
}
type Archivio = { archivia: (articolo: string, deposito: string, movimenti: VoceStorico[]) => Promise<void> }
type Contenitore = { resolve: (chiave: string) => unknown }
type Lucchetti = { execute: <T>(chiavi: string[], lavoro: () => Promise<T>, opzioni?: { timeout?: number }) => Promise<T> }

/** Esito di una voce: giacenza prima e dopo, per le risposte della console e del Magazzino. */
export type EsitoScorte = { voce: string; deposito: string; prima: number; dopo: number; in_arrivo: number; cambiato: boolean }

/**
 * Una voce sotto il proprio lucchetto, lo stesso di evasioni e resi (adjustInventoryLevelsStep): la giacenza si legge e si
 * scrive senza che un ordine passi in mezzo. Restituisce come annullarla (solo le proprie variazioni).
 */
async function applicaVoce(lucchetti: Lucchetti, magazzino: Magazzino, s: InputScorte & { deposito: string }, archivia: (movimenti: VoceStorico[]) => Promise<boolean>) {
  return lucchetti.execute([s.voce], async () => {
    const [livello] = await magazzino.listInventoryLevels({ inventory_item_id: s.voce, location_id: s.deposito })
    const stato = statoLivello(livello)
    let esito: ReturnType<typeof applicaMovimenti>
    try {
      esito = applicaMovimenti(stato, s, s.chi, s.quando)
    } catch (errore) {
      // Con più voci la rotta deve sapere quale è cambiata: la console segna quella riga o nomina quell'azienda.
      if (errore instanceof ConflittoScorte) Object.assign(errore, { voce: s.voce, deposito: s.deposito })
      throw errore
    }
    const risultato: EsitoScorte = { voce: s.voce, deposito: s.deposito, prima: stato.giacenza, dopo: esito.giacenza, in_arrivo: esito.in_arrivo, cambiato: esito.cambiato }
    if (!esito.cambiato) return { risultato, annullamento: null as Annullamento }
    // I movimenti oltre gli ultimi 100 vanno in archivio prima di toglierli dal livello. Se l'archivio non risponde restano
    // qui, e ci riprova il movimento dopo: la vendita o il carico in corso non si fermano per lo storico.
    if (esito.tagliati.length && !(await archivia(esito.tagliati))) esito.storico.push(...esito.tagliati)
    const conteggioPrima = typeof livello?.metadata?.ultimo_conteggio === "string" ? (livello.metadata.ultimo_conteggio as string) : null
    const dati = {
      inventory_item_id: s.voce,
      location_id: s.deposito,
      stocked_quantity: esito.giacenza,
      incoming_quantity: esito.in_arrivo,
      metadata: metadatiLivello(livello?.metadata, esito, esito.contato ? s.quando : undefined),
    }
    if (livello) await magazzino.updateInventoryLevels([dati])
    else await magazzino.createInventoryLevels([dati])
    const annullamento: Annullamento = { voce: s.voce, deposito: s.deposito, nuovi: esito.nuovi, creato: !livello, ...(esito.contato ? { conteggioPrima } : {}) }
    return { risultato, annullamento }
  }, { timeout: ATTESA_VOCE })
}

/** Archivio dei movimenti usciti dallo storico. Restituisce se li ha messi via: un guasto finisce nel log. */
function archiviaCon(container: Contenitore, s: { voce: string; deposito: string }) {
  return async (movimenti: VoceStorico[]) => {
    try {
      await (container.resolve(ARCHIVIO_SCORTE_MODULE) as Archivio).archivia(s.voce, s.deposito, movimenti)
      return true
    } catch (errore) {
      const logger = container.resolve(ContainerRegistrationKeys.LOGGER) as { warn: (m: string) => void }
      logger.warn(`Movimenti di ${s.voce}@${s.deposito} non archiviati, restano nel livello: ${(errore as Error).message}`)
      return false
    }
  }
}

/** Toglie le variazioni di un salvataggio annullato, lasciando quelle arrivate nel frattempo. */
async function annullaVoce(lucchetti: Lucchetti, magazzino: Magazzino, annullamento: NonNullable<Annullamento>) {
  await lucchetti.execute([annullamento.voce], async () => {
    const [livello] = await magazzino.listInventoryLevels({ inventory_item_id: annullamento.voce, location_id: annullamento.deposito })
    if (!livello) return
    const stato = annullaMovimenti(statoLivello(livello), annullamento.nuovi)
    // Livello creato da questo salvataggio e rimasto vuoto: si toglie, come faceva createInventoryLevelsWorkflow.
    const vuoto = !stato.giacenza && !stato.in_arrivo && !Number(livello.reserved_quantity ?? 0) && !stato.storico.length
    if (annullamento.creato && vuoto) {
      await magazzino.deleteInventoryLevels([livello.id])
      return
    }
    await magazzino.updateInventoryLevels([{
      inventory_item_id: annullamento.voce,
      location_id: annullamento.deposito,
      stocked_quantity: stato.giacenza,
      incoming_quantity: stato.in_arrivo,
      metadata: metadatiLivello(livello.metadata, stato, "conteggioPrima" in annullamento ? annullamento.conteggioPrima : undefined),
    }])
  }, { timeout: ATTESA_VOCE })
}

/**
 * Annullamento delle voci già scritte non riuscito: il salvataggio può essere rimasto a metà. Il messaggio elenca le
 * voci (voce@deposito) da sistemare a mano; esegui lo scrive nel log e la rotta risponde 500 con un testo esplicito.
 */
export class ScorteAMeta extends Error {
  constructor(messaggio: string) {
    super(messaggio)
    this.name = "ScorteAMeta"
  }
}

/** Annulla le voci già scritte, dall'ultima: un annullamento che fallisce non ferma gli altri. Restituisce quelli falliti. */
async function annullaVoci(lucchetti: Lucchetti, magazzino: Magazzino, fatte: NonNullable<Annullamento>[]) {
  const nonAnnullate: string[] = []
  for (const a of [...fatte].reverse()) {
    try {
      await annullaVoce(lucchetti, magazzino, a)
    } catch (e) {
      nonAnnullate.push(`${a.voce}@${a.deposito}: ${String((e as Error)?.message ?? e)}`)
    }
  }
  return nonAnnullate
}

/**
 * Variazioni e conteggi di una o più voci di magazzino (pannello, console, Magazzino delle aziende). Le voci si applicano
 * una alla volta, ciascuna con il proprio lucchetto: tenere più lucchetti insieme mentre si aspetta il successivo può
 * bloccarsi con un'evasione che li chiede in un altro ordine. Se una voce viene rifiutata (conflitto, scorte sotto zero)
 * si tolgono subito le variazioni già scritte delle altre: il salvataggio resta «tutto o niente».
 */
const movimentiScorteStep = createStep(
  "ishtar-movimenti-scorte",
  async (operazioni: (InputScorte & { deposito: string })[], { container }) => {
    const lucchetti = container.resolve(Modules.LOCKING) as unknown as Lucchetti
    const magazzino = container.resolve(Modules.INVENTORY) as unknown as Magazzino
    const esiti: EsitoScorte[] = []
    const fatte: NonNullable<Annullamento>[] = []
    try {
      for (const s of operazioni) {
        const { risultato, annullamento } = await applicaVoce(lucchetti, magazzino, s, archiviaCon(container as unknown as Contenitore, s))
        esiti.push(risultato)
        if (annullamento) fatte.push(annullamento)
      }
    } catch (errore) {
      const nonAnnullate = await annullaVoci(lucchetti, magazzino, fatte)
      if (nonAnnullate.length) throw new ScorteAMeta(`${String((errore as Error)?.message ?? errore)}; variazioni non annullate: ${nonAnnullate.join("; ")}`)
      throw errore
    }
    return new StepResponse(esiti, fatte)
  },
  async (fatte: NonNullable<Annullamento>[] | undefined, { container }) => {
    if (!fatte?.length) return
    const lucchetti = container.resolve(Modules.LOCKING) as unknown as Lucchetti
    const magazzino = container.resolve(Modules.INVENTORY) as unknown as Magazzino
    // Compensazione fallita: l'errore finisce fra gli annullamenti non riusciti del log di esegui, con le voci.
    const nonAnnullate = await annullaVoci(lucchetti, magazzino, fatte)
    if (nonAnnullate.length) throw new ScorteAMeta(`variazioni non annullate: ${nonAnnullate.join("; ")}`)
  }
)

/** Solo scorte: correzioni e conteggi del Magazzino delle aziende. Ogni operazione ha già il suo deposito. */
export const scorteWorkflow = createWorkflow("ishtar-scorte", (input: { operazioni: (InputScorte & { deposito: string })[] }) => {
  const esiti = movimentiScorteStep(transform({ input }, ({ input }) => input.operazioni))
  return new WorkflowResponse(esiti)
})

export type InputVariante = {
  /** Campi cambiati della variante (titolo, sku, ean), o null. */
  variante: { id: string; campi: Record<string, unknown> } | null
  /** Quantità scritte nella finestra, come conteggi con il valore di partenza; ogni operazione ha il suo deposito. */
  scorte: (InputScorte & { deposito: string })[]
  /** Offerte con prezzi o metadati cambiati (dei metadati solo le chiavi cambiate). */
  offerte: { id: string; prices?: unknown[]; metadata?: Record<string, unknown> }[]
  updated_by: string
}

/**
 * Finestra varianti della console in un solo workflow: scorte, variante, prezzi per ultimi (stesso ordine del pannello).
 * Un conflitto sulle scorte ferma tutto prima di scrivere altro; un errore dopo annulla ciò che era stato fatto.
 */
export const aggiornaVarianteWorkflow = createWorkflow("ishtar-aggiorna-variante", (input: InputVariante) => {
  when({ input }, ({ input }) => input.scorte.length > 0).then(() => {
    movimentiScorteStep(transform({ input }, ({ input }) => input.scorte))
  })
  when({ input }, ({ input }) => Boolean(input.variante)).then(() => {
    updateProductVariantsWorkflow.runAsStep({
      input: transform({ input }, ({ input }) => ({ selector: { id: input.variante!.id }, update: input.variante!.campi }) as any),
    })
  })
  when({ input }, ({ input }) => input.offerte.length > 0).then(() => {
    updateOffersWorkflow.runAsStep({
      input: transform({ input }, ({ input }) => ({ offers: input.offerte, updated_by: input.updated_by }) as any),
    })
  })
  return new WorkflowResponse(transform({ input }, ({ input }) => input.variante?.id ?? null))
})

type SogliaVoci = { voci: string[]; valore: number }
type Articoli = {
  retrieveInventoryItem: (id: string) => Promise<{ id: string; metadata?: Record<string, unknown> | null }>
  updateInventoryItems: (dati: { id: string; metadata: Record<string, unknown> }) => Promise<unknown>
}

/**
 * Punto di riordino dal pannello: la soglia di sicurezza di ogni voce di magazzino dell'offerta, la stessa che si cambia dal Magazzino
 * (magazzino/lib/soglie.ts). Gli altri metadati della voce restano. L'annullamento rimette la soglia di prima, o null se la
 * voce seguiva quella dell'azienda, ma solo se nel frattempo nessuno l'ha cambiata di nuovo.
 */
const sogliaVoceStep = createStep(
  "ishtar-soglia-voce",
  async ({ voci, valore }: SogliaVoci, { container }) => {
    const lucchetti = container.resolve(Modules.LOCKING) as unknown as Lucchetti
    const magazzino = container.resolve(Modules.INVENTORY) as unknown as Articoli
    const prima = await lucchetti.execute(voci, async () => {
      const lette = await Promise.all(voci.map((voce) => magazzino.retrieveInventoryItem(voce)))
      const scrivi = (i: number, soglia: unknown) => magazzino.updateInventoryItems({ id: voci[i], metadata: { ...(lette[i].metadata ?? {}), soglia_sicurezza: soglia } })
      const propria = (i: number) => lette[i].metadata?.soglia_sicurezza ?? null
      let fatte = 0
      try {
        for (; fatte < voci.length; fatte += 1) await scrivi(fatte, valore)
      } catch (errore) {
        // Un passo fallito a metà non arriva all'annullamento: le voci già scritte si rimettono qui.
        for (let i = 0; i < fatte; i += 1) await scrivi(i, propria(i))
        throw errore
      }
      return voci.map((_, i) => propria(i))
    }, { timeout: ATTESA_VOCE })
    return new StepResponse(voci, { voci, valore, prima })
  },
  async (fatta: (SogliaVoci & { prima: unknown[] }) | undefined, { container }) => {
    if (!fatta) return
    const lucchetti = container.resolve(Modules.LOCKING) as unknown as Lucchetti
    const magazzino = container.resolve(Modules.INVENTORY) as unknown as Articoli
    await lucchetti.execute(fatta.voci, async () => {
      for (const [i, voce] of fatta.voci.entries()) {
        const { metadata } = await magazzino.retrieveInventoryItem(voce)
        if (metadata?.soglia_sicurezza !== fatta.valore) continue
        await magazzino.updateInventoryItems({ id: voce, metadata: { ...metadata, soglia_sicurezza: fatta.prima[i] } })
      }
    }, { timeout: ATTESA_VOCE })
  }
)

export type InputModifica = {
  id: string
  /** Solo i campi cambiati del prodotto (titolo, descrizione, materiale, stato, categorie, foto, metadati), o null. */
  prodotto: Record<string, unknown> | null
  /** Variazioni e conteggio delle scorte, o null se non cambiano. */
  scorte: InputScorte | null
  /** null se prezzo e costo non cambiano; prices assente se cambia solo il costo, metadata (solo il costo) se cambia. */
  offerta: null | { id: string; prices?: unknown[]; metadata?: Record<string, unknown> }
  /** Punto di riordino nuovo e voci di magazzino in cui scriverlo (tutte quelle dell'offerta), o null se non cambia. */
  soglia: SogliaVoci | null
  updated_by: string
}

/**
 * Ordine dei passi: scorte, punto di riordino, prodotto, prezzo per ultimo. Le scorte vengono prima perché un conflitto (giacenza cambiata
 * da un ordine o da un'altra finestra) ferma il salvataggio prima che si scriva altro. La compensazione dell'offerta
 * toglie i prezzi creati ma non ripristina l'importo di un prezzo aggiornato sul posto: per ultimo, non c'è un passo
 * successivo che possa fallire dopo.
 */
export const aggiornaProdottoCatalogoWorkflow = createWorkflow("ishtar-aggiorna-prodotto", (input: InputModifica) => {
  const nuovoDeposito = when({ input }, ({ input }) => Boolean(input.scorte && !input.scorte.deposito)).then(() =>
    createSellerStockLocationsWorkflow.runAsStep({
      input: transform({ input }, ({ input }) => ({ seller_id: input.scorte!.azienda, locations: [{ name: input.scorte!.nome_deposito }] })),
    }))

  when({ input }, ({ input }) => Boolean(input.scorte)).then(() => {
    movimentiScorteStep(transform({ input, nuovoDeposito }, ({ input, nuovoDeposito }) => [{
      ...input.scorte!,
      deposito: input.scorte!.deposito ?? (nuovoDeposito as unknown as { id: string }[] | undefined)?.[0]?.id ?? "",
    }]))
  })

  when({ input }, ({ input }) => Boolean(input.soglia)).then(() => {
    sogliaVoceStep(transform({ input }, ({ input }) => input.soglia!))
  })

  when({ input }, ({ input }) => Boolean(input.prodotto)).then(() => {
    ricordaProdottoStep(transform({ input }, ({ input }) => input.id))
    updateProductsWorkflow.runAsStep({
      input: transform({ input }, ({ input }) => ({ selector: { id: input.id }, update: input.prodotto }) as any),
    })
  })

  when({ input }, ({ input }) => Boolean(input.offerta)).then(() =>
    updateOffersWorkflow.runAsStep({
      input: transform({ input }, ({ input }) => ({ offers: [input.offerta!], updated_by: input.updated_by }) as any),
    }))

  return new WorkflowResponse(transform({ input }, ({ input }) => input.id))
})

/**
 * Esegue un workflow senza far sparire la differenza fra «annullato» e «annullamento non riuscito»: nel primo caso il
 * database è come prima e si restituisce l'errore originale; nel secondo può essere rimasto a metà e va detto.
 */
export async function esegui<I>(
  flusso: (scope: MedusaContainer) => any,
  scope: MedusaContainer,
  input: I
): Promise<{ esito: "fatto"; risultato: unknown } | { esito: "annullato"; errore: unknown } | { esito: "a-meta"; errore: unknown; transazione?: string }> {
  const { result, transaction, thrownError, errors } = await flusso(scope).run({ input, throwOnError: false })
  const errore = thrownError ?? errors?.[0]?.error ?? new Error("Salvataggio non riuscito")
  const tutti = transaction.getErrors?.() ?? errors ?? []
  const esito = classificaEsito(transaction.getState(), tutti)
  if (esito === "annullato") return { esito, errore }
  if (esito === "a-meta") {
    // Nel log: transazione, causa e passi che non si sono annullati, per poter sistemare il prodotto a mano.
    const transazione = transaction.transactionId as string | undefined
    scope.resolve(ContainerRegistrationKeys.LOGGER).error(
      `Salvataggio a metà (stato ${transaction.getState()}, transazione ${transazione}): ${String((errore as Error)?.message ?? errore)}; ` +
      `annullamenti non riusciti: ${compensazioniFallite(tutti).join("; ") || "nessuno registrato"}`)
    return { esito, errore, transazione }
  }
  return { esito, risultato: result }
}
