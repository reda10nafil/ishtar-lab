import type { AuthenticatedMedusaRequest } from "@medusajs/framework/http"
import { RECENSIONI_MODULE } from "../../../../modules/recensioni"
import type RecensioniModuleService from "../../../../modules/recensioni/service"
import { interroga, invalido, nonTrovato } from "../../../utili"
import { leggiOrdini } from "../../ordini/lib/lettura"
import { acquistato, acquistiVerificati, nomeVisibile, type DatiNuovaRecensione } from "./regole"

export const servizioRecensioni = (req: AuthenticatedMedusaRequest) => req.scope.resolve<RecensioniModuleService>(RECENSIONI_MODULE)

/** L'email resta sulla risposta anche se la persona lascia il team. */
export async function chi(req: AuthenticatedMedusaRequest): Promise<string> {
  const { data } = await interroga(req).graph({ entity: "user", fields: ["email"], filters: { id: req.auth_context.actor_id } })
  return data[0]?.email ?? req.auth_context.actor_id
}

/**
 * Controlla prodotto, cliente e ordine, e calcola nome visibile e acquisto verificato.
 * L'ordine indicato deve essere del cliente; senza cliente non si collega un ordine.
 */
export async function prepara(req: AuthenticatedMedusaRequest, dati: DatiNuovaRecensione) {
  const query = interroga(req)
  const { data: prodotti } = await query.graph({ entity: "product", fields: ["id"], filters: { id: dati.prodotto_id } })
  if (!prodotti.length) throw nonTrovato("Product")

  if (!dati.cliente_id) {
    if (dati.ordine_id) throw invalido("Choose the customer of that order")
    return { nome: dati.nome || "Cliente", cliente_id: null, ordine_id: null, acquisto_verificato: false }
  }

  const { data: clienti } = await query.graph({ entity: "customer", fields: ["id", "first_name", "last_name"], filters: { id: dati.cliente_id } })
  const cliente = clienti[0]
  if (!cliente) throw nonTrovato("Customer")
  // `leggiOrdini` ricalcola lo stato del pagamento come l'elenco degli ordini (Mercur): serve alla Decisione 8.
  const ordini = await leggiOrdini(req.scope, { customer_id: dati.cliente_id })
  if (dati.ordine_id && !ordini.some((o) => o.id === dati.ordine_id)) throw invalido("That order doesn't belong to this customer")
  return {
    nome: dati.nome || nomeVisibile(cliente.first_name, cliente.last_name),
    cliente_id: cliente.id,
    ordine_id: dati.ordine_id ?? null,
    acquisto_verificato: acquistato(ordini, dati.prodotto_id),
  }
}

/** Acquisto verificato di ogni recensione, letto adesso dagli ordini dei suoi clienti (un rimborso successivo conta). */
export async function verificaAcquisti(req: AuthenticatedMedusaRequest, recensioni: { id: string; cliente_id: string | null; prodotto_id: string }[]) {
  const clienti = [...new Set(recensioni.map((r) => r.cliente_id).filter((id): id is string => Boolean(id)))]
  const ordini = clienti.length ? await leggiOrdini(req.scope, { customer_id: clienti }) : []
  return acquistiVerificati(recensioni, ordini)
}
