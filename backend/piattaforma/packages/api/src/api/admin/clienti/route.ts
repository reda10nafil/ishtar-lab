import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { generateEntityId } from "@medusajs/framework/utils"
import { createCustomersWorkflow } from "@medusajs/medusa/core-flows"
import { passoDi } from "../../../modules/marketing/consensi"
import { interroga, invalido, valida } from "../../utili"
import { chi } from "../carte-regalo/comune"
import { ParametriClienti, elencoClienti, leggiClienti } from "./lib/clienti"
import { consensoDi, scriviScelta } from "./lib/consensi"
import { DatiCliente } from "./lib/moduli"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const parametri = valida(ParametriClienti, req.query)
  res.json(elencoClienti(await leggiClienti(req), parametri))
}

export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const corpo = valida(DatiCliente, req.body)
  const { data } = await interroga(req).graph({ entity: "customer", fields: ["id"], filters: { email: corpo.email } })
  if (data.length) throw invalido("A customer with this email already exists")
  // Un indirizzo che ha detto basta non rientra perché la scheda è nuova: senza conferma la richiesta si ferma qui.
  const passo = corpo.newsletter ? passoDi(await consensoDi(req.scope, null, corpo.email), corpo) : null
  // Il codice si sceglie prima: la storia del consenso si scrive prima del cliente, e il benvenuto parte appena il cliente nasce.
  const id = generateEntityId(undefined, "cus")
  await scriviScelta(req.scope, { passo, cliente_id: id, email: corpo.email, chi: passo ? await chi(req) : null }, (consenso) =>
    createCustomersWorkflow(req.scope).run({
      input: {
        customersData: [
          {
            id,
            email: corpo.email,
            first_name: corpo.nome,
            last_name: corpo.cognome || null,
            company_name: corpo.azienda || null,
            phone: corpo.telefono || null,
            created_by: req.auth_context.actor_id,
            metadata: { newsletter: false, newsletter_data: null, ...consenso, rivenditore: Boolean(corpo.rivenditore), note: corpo.note || null },
          } as { email: string },
        ],
      },
    })
  )
  res.status(201).json({ id })
}
