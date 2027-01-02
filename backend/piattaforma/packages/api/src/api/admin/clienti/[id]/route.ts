import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { deleteCustomersWorkflow, updateCustomersWorkflow } from "@medusajs/medusa/core-flows"
import { passoDi } from "../../../../modules/marketing/consensi"
import { interroga, invalido, valida } from "../../../utili"
import { chi, inFila } from "../../carte-regalo/comune"
import { leggiCliente } from "../lib/clienti"
import { consensoDi, escludi, filaDi, scriviScelta, storiaDi } from "../lib/consensi"
import { ModificaCliente } from "../lib/moduli"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { scheda, indirizzi, ordini } = await leggiCliente(req, req.params.id)
  res.json({ cliente: scheda, indirizzi, ordini, storia_consensi: await storiaDi(req.scope, req.params.id) })
}

/** Ogni scelta sulle email passa da `passoDi`: fonte, finalità e data restano nella storia, e una revoca si supera solo sapendolo. */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { id } = req.params
  const corpo = valida(ModificaCliente, req.body)
  await inFila(req, filaDi(id), async () => {
    const { grezzo, scheda } = await leggiCliente(req, id)
    if (corpo.email && corpo.email !== grezzo.email) {
      const { data } = await interroga(req).graph({ entity: "customer", fields: ["id"], filters: { email: corpo.email } })
      if (data.length) throw invalido("A customer with this email already exists")
    }
    const email = corpo.email ?? grezzo.email ?? ""
    // La revoca segue la persona: cambiando indirizzo entrano fra gli esclusi quello di prima e quello nuovo, con la data di allora.
    const { revocato_il, fonte } = scheda.consenso
    if (revocato_il && email !== grezzo.email) await escludi(req.scope, [grezzo.email, email], { fonte: fonte ?? "non_indicata", cliente_id: id, quando: new Date(revocato_il) })
    const passo = passoDi(await consensoDi(req.scope, grezzo.metadata, email), corpo)
    await scriviScelta(req.scope, { passo, cliente_id: id, email, email_prima: grezzo.email, chi: passo ? await chi(req) : null }, (consenso) =>
      updateCustomersWorkflow(req.scope).run({
        input: {
          selector: { id },
          update: {
            email: corpo.email,
            first_name: corpo.nome,
            last_name: corpo.cognome === undefined ? undefined : corpo.cognome || null,
            company_name: corpo.azienda === undefined ? undefined : corpo.azienda || null,
            phone: corpo.telefono === undefined ? undefined : corpo.telefono || null,
            metadata: {
              ...grezzo.metadata,
              ...consenso,
              rivenditore: corpo.rivenditore ?? scheda.rivenditore,
              note: corpo.note === undefined ? scheda.note : corpo.note || null,
            },
          },
        },
      })
    )
  })
  const dopo = await leggiCliente(req, id)
  res.json({ cliente: dopo.scheda, storia_consensi: await storiaDi(req.scope, id) })
}

/** Gli ordini restano nello storico: portano già il proprio indirizzo di spedizione. */
export async function DELETE(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const { id } = req.params
  await inFila(req, filaDi(id), async () => {
    const { grezzo, scheda } = await leggiCliente(req, id)
    // Chi si era tolto prima che esistesse la lista degli esclusi ha la revoca solo nella scheda: ci entra ora, con la sua data.
    const { revocato_il, fonte } = scheda.consenso
    if (revocato_il) await escludi(req.scope, [grezzo.email], { fonte: fonte ?? "non_indicata", cliente_id: id, quando: new Date(revocato_il) })
    await deleteCustomersWorkflow(req.scope).run({ input: { ids: [id] } })
  })
  res.json({ id, eliminato: true })
}
