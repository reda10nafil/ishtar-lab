import type { AuthenticatedMedusaRequest } from "@medusajs/framework/http"
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import type { z } from "@medusajs/framework/zod"

/** Valida il corpo della richiesta e restituisce un messaggio leggibile dall'interfaccia. */
export function valida<S extends z.ZodTypeAny>(schema: S, dati: unknown): z.infer<S> {
  const esito = schema.safeParse(dati)
  if (esito.success) return esito.data
  const problema = esito.error.issues[0]
  throw new MedusaError(MedusaError.Types.INVALID_DATA, problema?.message ?? "Invalid data")
}

export const nonTrovato = (cosa: string) => new MedusaError(MedusaError.Types.NOT_FOUND, `${cosa} not found`)

export const rifiutato = (motivo: string) => new MedusaError(MedusaError.Types.NOT_ALLOWED, motivo)

export const invalido = (motivo: string) => new MedusaError(MedusaError.Types.INVALID_DATA, motivo)

export const interroga = (req: AuthenticatedMedusaRequest) => req.scope.resolve(ContainerRegistrationKeys.QUERY)

/** Centesimi interi: Medusa tiene più decimali (IVA e sconti), ma si incassa e si rimborsa al centesimo. */
export const alCentesimo = (importo: number) => Math.round(importo * 100 + 1e-7) / 100

/**
 * Lavoro sulle quantità di alcune voci di magazzino, sotto gli stessi lucchetti di checkout, evasioni e resi di Medusa: fra
 * la lettura della disponibilità e la scrittura non passa un'altra vendita. Le voci vanno in ordine, così due lavori che ne
 * chiedono più d'una non si aspettano a vicenda. Dentro non si chiamano workflow che riprendono gli stessi lucchetti.
 */
export const conLucchettoVoci = <T>(req: { scope: MedusaContainer }, voci: string[], lavoro: () => Promise<T>): Promise<T> =>
  voci.length ? req.scope.resolve(Modules.LOCKING).execute([...new Set(voci)].sort(), lavoro, { timeout: 30 }) : lavoro()

/** L'azienda è letta dal contesto verificato da Mercur, mai dall'intestazione grezza. */
export function aziendaDi(req: AuthenticatedMedusaRequest): string {
  const azienda = (req as unknown as { seller_context?: { seller_id?: string } }).seller_context?.seller_id
  if (!azienda) throw new MedusaError(MedusaError.Types.UNAUTHORIZED, "Company not recognised")
  return azienda
}
