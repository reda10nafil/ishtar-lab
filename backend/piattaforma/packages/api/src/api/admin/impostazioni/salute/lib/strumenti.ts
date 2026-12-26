/**
 * Gli strumenti veri dei controlli di `controlli.ts`, presi dai moduli che il server ha già: nessuna connessione nuova e nessuna
 * dipendenza in più. Il risultato vale 30 secondi ed è lo stesso per la rotta e per la campanella: ogni pannello aperto legge
 * gli avvisi di continuo, e senza questa memoria ogni lettura rifarebbe tutti i controlli.
 */
import { statfs } from "node:fs/promises"
import path from "node:path"
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { leggiStore } from "../../lettura"
import { controllaTutto, entro, soglieDi, TEMPO_MASSIMO, type RedisCode, type Salute, type Soglie, type Strumenti } from "./controlli"

const VALIDITA = 30_000

type ClientRedis = {
  status?: string
  ping: () => Promise<unknown>
  llen: (chiave: string) => Promise<number>
  zcard: (chiave: string) => Promise<number>
}
/** La coda BullMQ del bus degli eventi (campo `queue_` di event-bus-redis): `client` e `getJobCounts` sono API pubbliche di BullMQ. */
type CodaBull = { client: Promise<ClientRedis>; getJobCounts: (...tipi: string[]) => Promise<Record<string, number>> }

function redisDi(coda: CodaBull | undefined): RedisCode | null {
  if (!coda || typeof coda.getJobCounts !== "function") return null
  return {
    pronto: async () => (await coda.client).status === "ready",
    ping: async () => (await coda.client).ping(),
    contaEventi: () => coda.getJobCounts("wait", "paused", "prioritized", "active", "delayed", "failed"),
    conta: async (chiave, tipo) => {
      const c = await coda.client
      return tipo === "lista" ? c.llen(chiave) : c.zcard(chiave)
    },
  }
}

/** «C:» su Windows, «/» altrove: mai il percorso intero, che contiene il nome dell'utente. */
export const discoDi = (percorso: string) => path.parse(path.resolve(percorso)).root.replace(/[\\/]+$/, "") || "/"

export function strumentiDi(scope: MedusaContainer): Strumenti {
  const pg = scope.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const file = scope.resolve(Modules.FILE)
  const bus = scope.resolve(Modules.EVENT_BUS) as unknown as { queue_?: CodaBull }
  return {
    dimensioneDatabase: async () => {
      const { rows } = await pg.raw("select pg_database_size(current_database()) as byte")
      return Number((rows as { byte: string }[])[0]?.byte)
    },
    firma: async (chiave) => (await file.retrieveFile(chiave)).url,
    leggi: async (url, segnale) => {
      const r = await fetch(url, { signal: segnale })
      return { status: r.status, ok: r.ok, testo: () => r.text() }
    },
    redis: redisDi(bus.queue_),
    disco: async () => {
      const dove = process.cwd()
      const s = await statfs(dove)
      return { disco: discoDi(dove), libero: Number(s.bavail) * Number(s.bsize), totale: Number(s.blocks) * Number(s.bsize) }
    },
    ora: () => Date.now(),
  }
}

let ultima: { quando: number; salute: Promise<Salute> } | null = null

async function soglieSalvate(scope: MedusaContainer): Promise<Soglie> {
  try {
    return soglieDi((await entro(TEMPO_MASSIMO, () => leggiStore(scope))).metadata)
  } catch {
    return soglieDi(null)
  }
}

/** Lo stato dei servizi, rifatto al massimo ogni 30 secondi. Non lancia: un servizio che non risponde ha il suo motivo. */
export function saluteDi(scope: MedusaContainer): Promise<Salute> {
  const adesso = Date.now()
  if (ultima && adesso - ultima.quando < VALIDITA) return ultima.salute
  const salute = soglieSalvate(scope).then((soglie) => controllaTutto(strumentiDi(scope), soglie))
  ultima = { quando: adesso, salute }
  salute.catch(() => {
    if (ultima?.salute === salute) ultima = null
  })
  return salute
}

/** Dopo un cambio delle soglie: la prossima lettura rifà i controlli con quelle nuove. */
export const dimenticaSalute = () => {
  ultima = null
}
