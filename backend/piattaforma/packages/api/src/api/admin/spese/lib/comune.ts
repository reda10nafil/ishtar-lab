import type { AuthenticatedMedusaRequest } from "@medusajs/framework/http"
import { SPESE_MODULE } from "../../../../modules/spese"
import type SpeseModuleService from "../../../../modules/spese/service"
import { interroga, nonTrovato } from "../../../utili"
import type { SpesaSalvata } from "./regole"

export const servizioSpese = (req: AuthenticatedMedusaRequest) => req.scope.resolve<SpeseModuleService>(SPESE_MODULE)

/** Chi ha registrato la spesa: resta nella riga anche se la persona lascia il team. */
export async function chi(req: AuthenticatedMedusaRequest): Promise<string> {
  const { data } = await interroga(req).graph({ entity: "user", fields: ["email"], filters: { id: req.auth_context.actor_id } })
  return data[0]?.email ?? req.auth_context.actor_id
}

/** Una spesa eliminata non si trova più: 404 come per un id sconosciuto. */
export async function spesaEsistente(req: AuthenticatedMedusaRequest, id: string): Promise<SpesaSalvata> {
  const [spesa] = (await servizioSpese(req).listSpesas({ id }, { take: 1 })) as unknown as SpesaSalvata[]
  if (!spesa) throw nonTrovato("Expense")
  return spesa
}
