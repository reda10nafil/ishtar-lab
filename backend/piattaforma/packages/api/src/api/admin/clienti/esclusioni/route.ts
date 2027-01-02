import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { cercaEsclusione, leggiConsenso } from "../../../../modules/marketing/consensi"
import { interroga } from "../../../utili"
import { esclusioniAttive } from "../lib/consensi"

type Persona = { id: string; email: string | null; first_name: string | null; last_name: string | null; metadata: Record<string, unknown> | null }

/**
 * Chi ha detto basta alle email. Dell'indirizzo c'è solo l'impronta: si riconosce chi è ancora fra i clienti, gli altri restano senza nome.
 * Chi si era tolto prima che esistesse la lista ha la revoca nella sua scheda, ed è qui anche lui.
 */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const [righe, { data }] = await Promise.all([
    esclusioniAttive(req.scope),
    interroga(req).graph({ entity: "customer", fields: ["id", "email", "first_name", "last_name", "metadata"] }),
  ])
  const cerca = cercaEsclusione(righe)
  const persone = new Map<string, { id: string; nome: string; email: string }>()
  const esclusioni: { id: string; quando: Date | string; fonte: string | null; cliente: { id: string; nome: string; email: string } | null }[] = []
  for (const c of data as unknown as Persona[]) {
    if (!c.email) continue
    const riga = cerca(c.email)
    const persona = { id: c.id, nome: [c.first_name, c.last_name].filter(Boolean).join(" "), email: c.email }
    if (riga) persone.set(riga.id, persona)
    else {
      const { revocato_il, fonte } = leggiConsenso(c.metadata, null)
      if (revocato_il) esclusioni.push({ id: c.id, quando: revocato_il, fonte, cliente: persona })
    }
  }
  esclusioni.push(...righe.map((r) => ({ id: r.id, quando: r.quando, fonte: r.fonte, cliente: persone.get(r.id) ?? null })))
  esclusioni.sort((a, b) => new Date(b.quando).getTime() - new Date(a.quando).getTime())
  res.json({ esclusioni, conteggio: esclusioni.length })
}
