import type { AuthenticatedMedusaRequest } from "@medusajs/framework/http"
import { FATTURE_MODULE } from "../../../../modules/fatture"
import type FattureModuleService from "../../../../modules/fatture/service"
import { leggiImpostazioni } from "../../impostazioni/lettura"
import { servizioIngrosso } from "../../ingrosso/comune"
import { interroga, nonTrovato, rifiutato } from "../../../utili"
import { copiaRivenditore, giornoNegozio, type Destinatario, type FatturaSalvata } from "./regole"

export const servizioFatture = (req: AuthenticatedMedusaRequest) => req.scope.resolve<FattureModuleService>(FATTURE_MODULE)

/** Chi ha creato la fattura: resta nella riga anche se la persona lascia il team. */
export async function chi(req: AuthenticatedMedusaRequest): Promise<string> {
  const { data } = await interroga(req).graph({ entity: "user", fields: ["email"], filters: { id: req.auth_context.actor_id } })
  return data[0]?.email ?? req.auth_context.actor_id
}

/** Una bozza eliminata non si trova più: 404 come per un id sconosciuto. */
export async function fatturaEsistente(req: AuthenticatedMedusaRequest, id: string): Promise<FatturaSalvata> {
  const [fattura] = (await servizioFatture(req).listFatturas({ id }, { take: 1 })) as unknown as FatturaSalvata[]
  if (!fattura) throw nonTrovato("Invoice")
  return fattura
}

export const soloBozza = (f: FatturaSalvata) => {
  if (f.stato !== "bozza") throw rifiutato("Only a draft invoice can be changed or deleted")
}

/** Dati del rivenditore copiati sulla fattura; un rivenditore cancellato o inesistente non si può fatturare. */
export async function destinatarioDi(req: AuthenticatedMedusaRequest, id: string): Promise<Destinatario> {
  const [r] = await servizioIngrosso(req).listRivenditores({ id }, { take: 1 })
  if (!r) throw nonTrovato("Stockist")
  return copiaRivenditore(r as unknown as Record<string, unknown>)
}

/** Oggi nel calendario del negozio (fuso delle impostazioni). */
export async function oggi(req: AuthenticatedMedusaRequest): Promise<string> {
  const { negozio } = await leggiImpostazioni(req.scope)
  return giornoNegozio(new Date(), negozio.fuso || "Europe/Rome")
}
