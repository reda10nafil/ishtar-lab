import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { MedusaContainer } from "@medusajs/framework/types"
import { updateCustomersWorkflow } from "@medusajs/medusa/core-flows"
import { MARKETING_MODULE } from "../../../../modules/marketing"
import type MarketingModuleService from "../../../../modules/marketing/service"
import { inFila } from "../../carte-regalo/comune"
import { clienteAdesso, escludi, filaDi, scriviScelta } from "../../clienti/lib/consensi"
import { firmaValida } from "../lib/invio"

/** Il link arriva nelle email: chi lo apre non ha un account. Lo protegge la firma nel link. */
export const AUTHENTICATE = false

const pagina = (titolo: string, corpo: string) =>
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titolo}</title><body style="font-family:system-ui,sans-serif;max-width:440px;margin:15vh auto;padding:0 20px;line-height:1.5"><h1 style="font-size:22px">${titolo}</h1>${corpo}</body></html>`

type Parametri = { cliente?: string; firma?: string }

const valido = (req: MedusaRequest) => {
  const { cliente, firma } = req.query as Parametri
  return cliente && firma && firmaValida(req.scope, cliente, firma) ? cliente : null
}

/** Una pagina di conferma: i controlli automatici delle caselle aprono i link da soli. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const { cliente, firma } = req.query as Parametri
  if (!valido(req)) return res.status(400).type("html").send(pagina("This link isn't valid", "<p>Ask the shop to take you off the list.</p>"))
  const azione = `?cliente=${encodeURIComponent(cliente as string)}&amp;firma=${encodeURIComponent(firma as string)}`
  res.type("html").send(pagina("Stop marketing emails?", `<p>You'll stop getting campaigns from this shop.</p><form method="post" action="${azione}"><button type="submit">Unsubscribe</button></form>`))
}

/**
 * Chi apre il link non vuole più email. Fra gli esclusi entrano l'indirizzo di adesso e quelli a cui gli si è scritto, anche se non
 * risultava iscritto, se ha cambiato indirizzo o se non è più cliente. Falso se non si trova nessun indirizzo.
 */
async function togli(scope: MedusaContainer, id: string) {
  const fonte = "link_email"
  const cliente = await clienteAdesso(scope, id)
  const consegne = await scope.resolve<MarketingModuleService>(MARKETING_MODULE).listConsegnas({ cliente_id: id })
  const indirizzi = [cliente?.email, ...consegne.map((c) => c.email)].filter(Boolean)
  await escludi(scope, indirizzi, { fonte, cliente_id: id, quando: new Date() })
  if (cliente?.consenso.stato === "attivo") {
    const passo = { azione: "tolto" as const, fonte, finalita: cliente.consenso.finalita, dopo_revoca: null }
    await scriviScelta(scope, { passo, cliente_id: id, email: cliente.email ?? "", chi: null }, (consenso) =>
      updateCustomersWorkflow(scope).run({ input: { selector: { id }, update: { metadata: { ...cliente.metadata, ...consenso } } } })
    )
  }
  return indirizzi.length > 0
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const id = valido(req)
  if (!id) return res.status(400).type("html").send(pagina("This link isn't valid", "<p>Ask the shop to take you off the list.</p>"))
  const tolto = await inFila(req as never, filaDi(id), () => togli(req.scope, id))
  // Cliente e consegne eliminati: non si sa più a chi si scriveva, e dire «fatto» sarebbe falso.
  if (!tolto) return res.status(404).type("html").send(pagina("We couldn't find your address", "<p>Ask the shop to take you off the list.</p>"))
  res.type("html").send(pagina("You're unsubscribed", "<p>You won't get any more campaigns from this shop.</p>"))
}
