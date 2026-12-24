import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { invalido, valida } from "../../../utili"
import { inFila } from "../../carte-regalo/comune"
import { ATTESA_LUCCHETTO } from "../catalogo/aggiornamento"
import { servizio } from "../lotti/lib"
import { chiave, SalvaProfilo } from "./schema"

type Profilo = { id: string; fornitore: string; chiave: string; versione: number; colonne: unknown; separatore: string | null; aggiorna: boolean; created_at: Date | string }

/** Profili dei fornitori con tutte le versioni, dalla più recente: il pannello propone l'ultima di ciascuno (IMP-03). */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const profili = (await servizio(req.scope).listProfiloCsvs({}, { take: 500, order: { chiave: "ASC", versione: "DESC" } })) as unknown as Profilo[]
  res.json({ profili: profili.map(({ id, fornitore, chiave, versione, colonne, separatore, aggiorna, created_at }) => ({ id, fornitore, chiave, versione, colonne, separatore, aggiorna, created_at })) })
}

/**
 * Salva l'associazione come nuova versione del profilo del fornitore (la prima se non c'era). Sotto il lucchetto della
 * chiave: due salvataggi insieme non prendono lo stesso numero di versione. Le versioni precedenti non si toccano.
 */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const dati = valida(SalvaProfilo, req.body)
  const k = chiave(dati.fornitore)
  if (!k) throw invalido("Nome del fornitore non valido")
  const profilo = await inFila(req, `ishtar-profilo:${k}`, async () => {
    const s = servizio(req.scope)
    const [ultimo] = (await s.listProfiloCsvs({ chiave: k }, { take: 1, order: { versione: "DESC" } })) as unknown as Profilo[]
    const [nuovo] = (await s.createProfiloCsvs([{ ...dati, chiave: k, versione: (ultimo?.versione ?? 0) + 1, creato_da: req.auth_context.actor_id }] as never)) as unknown as Profilo[]
    return nuovo
  }, ATTESA_LUCCHETTO)
  res.status(201).json({ profilo })
}
