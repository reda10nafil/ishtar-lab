import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { MARKETING_MODULE } from "../../../../modules/marketing"
import { cercaEsclusione, improntaDi, leggiConsenso, metadatiDi, nuovoSale, type Consenso, type Passo } from "../../../../modules/marketing/consensi"
import type MarketingModuleService from "../../../../modules/marketing/service"

/** Consensi ed esclusioni nel database: le regole stanno in `modules/marketing/consensi.ts`. */
const servizioDi = (scope: MedusaContainer) => scope.resolve<MarketingModuleService>(MARKETING_MODULE)

/** Le modifiche dello stesso cliente passano una alla volta: chi si toglie dal link non si incrocia con chi salva la sua scheda. */
export const filaDi = (clienteId: string) => `cliente:${clienteId}`

export const esclusioniAttive = (scope: MedusaContainer) => servizioDi(scope).listEsclusiones({ tolta_il: null }, { order: { quando: "DESC" } })

export const leggiEsclusioni = async (scope: MedusaContainer) => cercaEsclusione(await esclusioniAttive(scope))

export async function consensoDi(scope: MedusaContainer, metadata: Record<string, unknown> | null | undefined, email: string | null | undefined): Promise<Consenso> {
  return leggiConsenso(metadata, (await leggiEsclusioni(scope))(email))
}

/** Com'è adesso, letto dal database e non da un elenco preparato prima. `null` se il cliente non c'è più. */
export async function clienteAdesso(scope: MedusaContainer, id: string) {
  const { data } = await scope.resolve(ContainerRegistrationKeys.QUERY).graph({ entity: "customer", fields: ["id", "email", "metadata"], filters: { id } })
  const cliente = data[0] as unknown as { id: string; email: string | null; metadata?: Record<string, unknown> | null } | undefined
  return cliente ? { ...cliente, consenso: await consensoDi(scope, cliente.metadata, cliente.email) } : null
}

/** Tutte le righe di un indirizzo, anche quelle tolte: ognuna si confronta con il suo sale. */
async function righeDi(scope: MedusaContainer, email: string) {
  const tutte = await servizioDi(scope).listEsclusiones({})
  return { sale: tutte[0]?.sale ?? nuovoSale(), sue: tutte.filter((r) => r.impronta === improntaDi(email, r.sale)) }
}

type Dati = { fonte: string; cliente_id: string; quando: Date }

/** Mette gli indirizzi fra gli esclusi. Chi c'è già resta con la sua data: è quella in cui ha detto basta. */
export async function escludi(scope: MedusaContainer, emails: (string | null | undefined)[], dati: Dati) {
  const servizio = servizioDi(scope)
  for (const email of new Set(emails)) {
    if (!email) continue
    const { sale, sue } = await righeDi(scope, email)
    if (sue.some((r) => !r.tolta_il)) continue
    if (sue.length) await servizio.updateEsclusiones({ id: sue[0].id, ...dati, tolta_il: null })
    else await servizio.createEsclusiones({ impronta: improntaDi(email, sale), sale, ...dati })
  }
}

async function riammetti(scope: MedusaContainer, email: string) {
  const { sue } = await righeDi(scope, email)
  const attive = sue.filter((r) => !r.tolta_il)
  if (attive.length) await servizioDi(scope).updateEsclusiones(attive.map((r) => ({ id: r.id, tolta_il: new Date() })))
}

type Scelta = {
  passo: Passo | null
  cliente_id: string
  /** L'indirizzo che il cliente avrà dopo questa scrittura e, se cambia, quello di prima. */
  email: string
  email_prima?: string | null
  chi: string | null
}

/**
 * Scrive una scelta del cliente. L'ordine è fatto perché, fermandosi a metà, vinca il no: chi si toglie è escluso prima di tutto il
 * resto; per chi dice sì l'esclusione si toglie per ultima, quando la storia e la scheda sono già scritte.
 */
export async function scriviScelta<T>(scope: MedusaContainer, { passo, cliente_id, email, email_prima, chi }: Scelta, scriviCliente: (metadata: Record<string, unknown>) => Promise<T>): Promise<T> {
  if (!passo) return scriviCliente({})
  const servizio = servizioDi(scope)
  const quando = new Date()
  if (passo.azione === "tolto") await escludi(scope, [email, email_prima], { fonte: passo.fonte, cliente_id, quando })
  const riga = await servizio.createSceltas({
    cliente_id,
    azione: passo.azione,
    finalita: passo.finalita,
    fonte: passo.fonte,
    dopo_revoca_del: passo.dopo_revoca ? new Date(passo.dopo_revoca) : null,
    chi,
    quando,
  })
  let esito: T
  try {
    esito = await scriviCliente(metadatiDi(passo, quando))
  } catch (errore) {
    // Il cliente non è cambiato e la storia non deve dire il contrario. L'esclusione di chi si toglie invece resta, con la sua riga.
    if (passo.azione !== "tolto") await servizio.deleteSceltas(riga.id)
    throw errore
  }
  if (passo.azione === "dato") await riammetti(scope, email)
  return esito
}

/** Le ultime scelte, dalla più recente. */
export async function storiaDi(scope: MedusaContainer, cliente_id: string) {
  const righe = await servizioDi(scope).listSceltas({ cliente_id }, { order: { quando: "DESC" }, take: 50 })
  return righe.map(({ id, azione, finalita, fonte, dopo_revoca_del, chi, quando }) => ({ id, azione, finalita, fonte, dopo_revoca_del, chi, quando }))
}
