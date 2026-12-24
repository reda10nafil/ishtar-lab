import type { AuthenticatedMedusaRequest } from "@medusajs/framework/http"
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { ARCHIVIO_SCORTE_MODULE } from "../../../../modules/archivio-scorte"
import type ArchivioScorteModuleService from "../../../../modules/archivio-scorte/service"
import type { Movimento, RigaInterna } from "./scorte"

/*
 * Lo storico vive nel livello di scorta, così si scrive insieme alla quantità: lì stanno gli ultimi 100 movimenti, i più
 * vecchi nell'archivio (modules/archivio-scorte). Correzioni e conteggi si scrivono con il workflow «ishtar-scorte»
 * (scrittura.ts), sotto il lucchetto di ogni voce.
 */

export const MOTIVI = ["rifornimento", "reso", "danneggiato", "smarrito", "rettifica", "altro"] as const

/** Email di un utente del team o di un membro di un'azienda, per firmare lo storico: l'id sta in una sola delle due tabelle. */
export async function emailDi(scope: MedusaContainer, id: string): Promise<string | undefined> {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const [{ data: utenti }, { data: membri }] = await Promise.all([
    query.graph({ entity: "user", fields: ["email"], filters: { id } }),
    query.graph({ entity: "member", fields: ["email"], filters: { id } }),
  ])
  return ([...utenti, ...membri] as { email?: string }[])[0]?.email
}

/** Email di chi scrive, per lo storico. */
export const chiE = async (req: AuthenticatedMedusaRequest): Promise<string> =>
  (await emailDi(req.scope, req.auth_context.actor_id)) ?? (req.auth_context.actor_type === "user" ? "Team" : "Company")

/** Le stesse righe con lo storico completo: gli ultimi movimenti dal livello, i più vecchi dall'archivio, senza doppioni. */
export async function conArchivio(req: AuthenticatedMedusaRequest, righe: RigaInterna[]): Promise<RigaInterna[]> {
  if (!righe.length) return righe
  const archivio = req.scope.resolve<ArchivioScorteModuleService>(ARCHIVIO_SCORTE_MODULE)
  const vecchi = await archivio.listMovimentoScortas({ articolo_id: [...new Set(righe.map((r) => r.articolo_id))] }, { take: null as never })
  if (!vecchi.length) return righe
  const perLivello = new Map<string, Movimento[]>()
  for (const v of vecchi) {
    const chiave = `${v.articolo_id}@${v.deposito_id}`
    perLivello.set(chiave, [...(perLivello.get(chiave) ?? []), v.voce as unknown as Movimento])
  }
  return righe.map((r) => unisciStorico(r, perLivello.get(r.id) ?? []))
}

/** Un movimento già archiviato può essere ancora nel livello (scrittura del livello non riuscita): vale una volta sola. */
export function unisciStorico(riga: RigaInterna, vecchi: Movimento[]): RigaInterna {
  const presenti = new Set(riga.movimenti.map((m) => m.id))
  return { ...riga, movimenti: [...riga.movimenti, ...vecchi.filter((m) => !presenti.has(m.id))] }
}

export const ParametriMovimenti = z.object({
  q: z.string().trim().max(120).optional(),
  azienda: z.string().optional(),
  tipo: z.enum(["correzione", "conteggio"]).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(25),
  offset: z.coerce.number().int().min(0).default(0),
  tutte: z.enum(["0", "1"]).optional(),
})

export function elencoMovimenti(righe: RigaInterna[], parametri: z.infer<typeof ParametriMovimenti>) {
  const testo = parametri.q?.toLowerCase()
  const voci = righe
    .filter((r) => !parametri.azienda || r.azienda_id === parametri.azienda)
    .filter((r) => !testo || [r.sku, r.prodotto, r.variante].some((v) => v?.toLowerCase().includes(testo)))
    .flatMap((r) =>
      r.movimenti.map((m) => ({
        ...m,
        articolo_id: r.articolo_id,
        sku: r.sku,
        prodotto: r.prodotto,
        variante: r.variante,
        deposito: r.deposito,
        azienda: r.azienda,
      }))
    )
    .filter((m) => !parametri.tipo || m.tipo === parametri.tipo)
    .sort((a, b) => b.quando.localeCompare(a.quando))
  return {
    movimenti: parametri.tutte === "1" ? voci : voci.slice(parametri.offset, parametri.offset + parametri.limit),
    conteggio: voci.length,
    limite: parametri.limit,
    posizione: parametri.offset,
  }
}
