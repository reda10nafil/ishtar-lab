/**
 * Stato dei servizi (OPS-10, ticket 07): database, archivio dei file, code dei lavori e spazio su disco, letti dal vivo e con
 * un tempo massimo ciascuno. Qui solo regole e conti; gli strumenti veri arrivano da `strumenti.ts`, quelli finti dai test.
 *
 * Nessun messaggio d'errore del sistema esce di qui: può contenere l'indirizzo di Redis con la password o un indirizzo
 * firmato. Ogni problema diventa un motivo fisso. Un controllo non lancia mai: la risposta arriva sempre, servizio per servizio.
 * Che il server stesso risponda lo dice già la pillola di Aiuto (moduli/aiuto.mjs): una rotta non può segnalare la propria fine.
 */

export type Stato = "ok" | "attenzione" | "errore" | "non_misurato"

/** Scelte dall'utente in Impostazioni › Dati: spazio libero minimo (GB) e lavori in attesa oltre cui avvisare. */
export type Soglie = { spazio_gb: number; coda: number }
export const SOGLIE_PREDEFINITE: Soglie = { spazio_gb: 5, coda: 100 }
export const LIMITI_SOGLIE = { spazio_gb: [0.5, 100_000], coda: [1, 1_000_000] } as const

export type Database = { id: "database"; stato: Stato; ms?: number; dimensione_mb?: number; motivo?: "non_risponde" }
export type Archivio = {
  id: "archivio"
  stato: Stato
  ms?: number
  motivo?: "non_risponde" | "contenitore_mancante" | "accesso_rifiutato" | "risposta_inattesa" | "non_configurato"
}
export type Coda = { nome: string; in_attesa: number; attivi: number; ritardati: number; falliti: number }
export type Code = { id: "code"; stato: Stato; ms?: number; code?: Coda[]; motivo?: "non_risponde" | "senza_redis" }
/** `disco`: solo la lettera (o «/»), mai il percorso, che porta il nome dell'utente di Windows. */
export type Spazio = { id: "spazio"; stato: Stato; disco?: string; libero_gb?: number; totale_gb?: number; motivo?: "non_misurato" }
export type Servizio = Database | Archivio | Code | Spazio
export type Salute = { controllato_alle: string; soglie: Soglie; servizi: Servizio[] }

/** Le code di Medusa, coi nomi dei moduli installati: event-bus-redis (prefisso della classe) e workflow-engine-redis (`bull`). */
export const CODA_EVENTI = "events-queue"
export const CODE_FLUSSI = ["medusa-workflows", "medusa-workflows-jobs", "workflows-cleaner"] as const
/** Tipi di chiave di BullMQ 5 (queue-getters.js): liste e insiemi ordinati. */
const CHIAVI_CODA = [["wait", "lista"], ["paused", "lista"], ["prioritized", "insieme"], ["active", "lista"], ["delayed", "insieme"], ["failed", "insieme"]] as const

export type RedisCode = {
  /** Connessione pronta (`status === "ready"`): con `maxRetriesPerRequest: null` un comando su Redis spento non finirebbe mai. */
  pronto: () => Promise<boolean>
  ping: () => Promise<unknown>
  /** `getJobCounts` della coda degli eventi (API pubblica di BullMQ). */
  contaEventi: () => Promise<Record<string, number>>
  conta: (chiave: string, tipo: "lista" | "insieme") => Promise<number>
}

export type Strumenti = {
  /** `pg_database_size` del database in uso, in byte. */
  dimensioneDatabase: () => Promise<number>
  /** Indirizzo firmato per leggere una chiave dell'archivio; null se l'archivio non è configurato. */
  firma: ((chiave: string) => Promise<string>) | null
  leggi: (url: string, segnale: AbortSignal) => Promise<{ status: number; ok: boolean; testo: () => Promise<string> }>
  /** null se il bus degli eventi non usa Redis. */
  redis: RedisCode | null
  disco: () => Promise<{ disco: string; libero: number; totale: number }>
  ora: () => number
}

export const TEMPO_MASSIMO = 2500
/** Chiave che non esiste: leggerla con un indirizzo firmato prova indirizzo, credenziali e contenitore senza scrivere nulla. */
export const SONDA = "ishtar-salute/sonda-che-non-esiste"

const MB = 1024 ** 2
const GB = 1024 ** 3
const arrotonda = (n: number, cifre = 1) => Math.round(n * 10 ** cifre) / 10 ** cifre

/** Il lavoro, o un errore fisso se non finisce in tempo (il lavoro rimasto appeso non tiene ferma la risposta). */
export async function entro<T>(ms: number, lavoro: () => Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const scaduto = new Promise<never>((_, no) => {
    timer = setTimeout(() => no(new Error("tempo scaduto")), ms)
  })
  try {
    return await Promise.race([Promise.resolve().then(lavoro), scaduto])
  } finally {
    clearTimeout(timer)
  }
}

export async function controllaDatabase(s: Strumenti, tempo = TEMPO_MASSIMO): Promise<Database> {
  const inizio = s.ora()
  try {
    const byte = await entro(tempo, s.dimensioneDatabase)
    if (!Number.isFinite(byte)) throw new Error("dimensione assente")
    return { id: "database", stato: "ok", ms: s.ora() - inizio, dimensione_mb: arrotonda(byte / MB) }
  } catch {
    return { id: "database", stato: "errore", motivo: "non_risponde" }
  }
}

export async function controllaArchivio(s: Strumenti, tempo = TEMPO_MASSIMO): Promise<Archivio> {
  const firma = s.firma
  if (!firma) return { id: "archivio", stato: "non_misurato", motivo: "non_configurato" }
  const inizio = s.ora()
  try {
    const url = await entro(tempo, () => firma(SONDA))
    const r = await entro(tempo, () => s.leggi(url, AbortSignal.timeout(tempo)))
    const corpo = await entro(tempo, r.testo).catch(() => "")
    const codice = /<Code>([^<]{1,80})<\/Code>/.exec(corpo.slice(0, 4000))?.[1]
    const ms = s.ora() - inizio
    if (r.ok || codice === "NoSuchKey") return { id: "archivio", stato: "ok", ms }
    if (codice === "NoSuchBucket") return { id: "archivio", stato: "errore", ms, motivo: "contenitore_mancante" }
    if (r.status === 401 || r.status === 403) return { id: "archivio", stato: "errore", ms, motivo: "accesso_rifiutato" }
    return { id: "archivio", stato: "errore", ms, motivo: "risposta_inattesa" }
  } catch {
    return { id: "archivio", stato: "errore", motivo: "non_risponde" }
  }
}

const codaDa = (nome: string, n: Record<string, number>): Coda => {
  const v = (k: string) => Number(n[k]) || 0
  return { nome, in_attesa: v("wait") + v("paused") + v("prioritized"), attivi: v("active"), ritardati: v("delayed"), falliti: v("failed") }
}

async function contaCoda(r: RedisCode, nome: string): Promise<Coda> {
  const numeri = await Promise.all(CHIAVI_CODA.map(([tipo, k]) => r.conta(`bull:${nome}:${tipo}`, k)))
  return codaDa(nome, Object.fromEntries(CHIAVI_CODA.map(([tipo], i) => [tipo, numeri[i]])))
}

/**
 * I lavori non riusciti restano in Redis (event-bus-redis non toglie i falliti): si contano e si mostrano, ma non cambiano lo
 * stato né mandano avvisi, che tornerebbero per sempre. Attenzione solo per una coda che cresce oltre la soglia.
 */
export async function controllaCode(s: Strumenti, soglie: Soglie, tempo = TEMPO_MASSIMO): Promise<Code> {
  const r = s.redis
  if (!r) return { id: "code", stato: "non_misurato", motivo: "senza_redis" }
  const inizio = s.ora()
  try {
    if (!(await entro(tempo, r.pronto))) return { id: "code", stato: "errore", motivo: "non_risponde" }
    await entro(tempo, r.ping)
    const code = await entro(tempo, () =>
      Promise.all([r.contaEventi().then((n) => codaDa(CODA_EVENTI, n)), ...CODE_FLUSSI.map((nome) => contaCoda(r, nome))]))
    return { id: "code", stato: code.some((c) => c.in_attesa > soglie.coda) ? "attenzione" : "ok", ms: s.ora() - inizio, code }
  } catch {
    return { id: "code", stato: "errore", motivo: "non_risponde" }
  }
}

/** Il disco dove gira il server dei dati: non è il disco di Docker, dove vive il database (la sua dimensione è nella riga sopra). */
export async function controllaSpazio(s: Strumenti, soglie: Soglie, tempo = TEMPO_MASSIMO): Promise<Spazio> {
  try {
    const d = await entro(tempo, s.disco)
    if (!(d.totale > 0) || !(d.libero >= 0)) throw new Error("misura assente")
    return {
      id: "spazio",
      stato: d.libero < soglie.spazio_gb * GB ? "attenzione" : "ok",
      disco: d.disco,
      libero_gb: arrotonda(d.libero / GB),
      totale_gb: arrotonda(d.totale / GB),
    }
  } catch {
    return { id: "spazio", stato: "non_misurato", motivo: "non_misurato" }
  }
}

export async function controllaTutto(s: Strumenti, soglie: Soglie, tempo = TEMPO_MASSIMO): Promise<Salute> {
  const servizi = await Promise.all([controllaDatabase(s, tempo), controllaArchivio(s, tempo), controllaCode(s, soglie, tempo), controllaSpazio(s, soglie, tempo)])
  return { controllato_alle: new Date(s.ora()).toISOString(), soglie, servizi }
}

/** Soglie salvate (`metadata.salute` del negozio); un valore mancante o fuori misura vale quello predefinito. */
export function soglieDi(metadata: Record<string, unknown> | null | undefined): Soglie {
  const salvate = (metadata?.salute ?? {}) as Partial<Record<keyof Soglie, unknown>>
  const valore = (k: keyof Soglie) => {
    const v = salvate[k], [min, max] = LIMITI_SOGLIE[k]
    return typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : SOGLIE_PREDEFINITE[k]
  }
  return { spazio_gb: valore("spazio_gb"), coda: Math.round(valore("coda")) }
}

/** Medusa sostituisce i metadati interi: le soglie stanno accanto alle impostazioni, che restano come sono. */
export const metadatiConSoglie = (metadata: Record<string, unknown> | null | undefined, soglie: Soglie) => ({ ...metadata, salute: soglie })

export type AvvisoSalute = { chiave: string; titolo: string; dettaglio: string | null; a: string; quando: null; gravita: "attesa" | "errore" }

const TITOLI_ARCHIVIO: Record<NonNullable<Archivio["motivo"]>, string> = {
  non_risponde: "File storage not responding",
  contenitore_mancante: "File storage: bucket missing",
  accesso_rifiutato: "File storage refused access",
  risposta_inattesa: "File storage answered with an error",
  non_configurato: "File storage not configured",
}

/**
 * Avvisi della campanella. La chiave è il fatto (servizio, motivo, soglia), non la misura: con i GB liberi nella chiave
 * l'avviso tornerebbe da leggere a ogni lettura. I numeri vanno nel dettaglio; `quando` resta vuoto (vale al momento).
 */
export function avvisiDaSalute(salute: Salute): AvvisoSalute[] {
  const fuori: Omit<AvvisoSalute, "a" | "quando">[] = []
  for (const v of salute.servizi) {
    if (v.id === "database" && v.stato === "errore") fuori.push({ chiave: "salute:database:non_risponde", titolo: "Database not responding", dettaglio: null, gravita: "errore" })
    if (v.id === "archivio" && v.stato === "errore" && v.motivo)
      fuori.push({ chiave: `salute:archivio:${v.motivo}`, titolo: TITOLI_ARCHIVIO[v.motivo], dettaglio: null, gravita: "errore" })
    if (v.id === "code" && v.stato === "errore") fuori.push({ chiave: "salute:code:non_risponde", titolo: "Background queues not responding", dettaglio: null, gravita: "errore" })
    if (v.id === "code" && v.stato === "attenzione")
      for (const c of v.code ?? [])
        if (c.in_attesa > salute.soglie.coda)
          fuori.push({
            chiave: `salute:code:${c.nome}:oltre:${salute.soglie.coda}`,
            titolo: `Background jobs piling up: ${c.nome}`,
            dettaglio: `${c.in_attesa} waiting · threshold ${salute.soglie.coda}`,
            gravita: "attesa",
          })
    if (v.id === "spazio" && v.stato === "attenzione")
      fuori.push({
        chiave: `salute:spazio:${v.disco}:sotto:${salute.soglie.spazio_gb}`,
        titolo: `Low disk space on ${v.disco}`,
        dettaglio: `${v.libero_gb} GB free of ${v.totale_gb} GB · threshold ${salute.soglie.spazio_gb} GB`,
        gravita: "attesa",
      })
  }
  return fuori.map((a) => ({ ...a, a: "/impostazioni/dati", quando: null }))
}
