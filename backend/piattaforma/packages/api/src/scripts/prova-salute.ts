import { spawnSync } from "node:child_process"
import type { ExecArgs } from "@medusajs/framework/types"
import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { GET as leggiImpostazioni } from "../api/admin/impostazioni/route"
import { POST as salvaNegozio } from "../api/admin/impostazioni/negozio/route"
import { GET as leggiSalute, POST as salvaSoglie } from "../api/admin/impostazioni/salute/route"
import { dimenticaSalute } from "../api/admin/impostazioni/salute/lib/strumenti"
import { CODA_EVENTI, CODE_FLUSSI } from "../api/admin/impostazioni/salute/lib/controlli"
import { leggiStore } from "../api/admin/impostazioni/lettura"
import { GET as campanella } from "../api/admin/avvisi/route"
import { POST as preferenze } from "../api/admin/avvisi/preferenze/route"
import { stabile } from "../api/admin/ishtar/lotti/regole"
import { DB_PROVA } from "./prova-resi"

/**
 * Stato dei servizi (piani, ticket 07: OPS-10) sulla copia del database, con il Redis temporaneo della prova: i quattro
 * servizi letti con gli strumenti veri (l'archivio è quello condiviso: solo un GET firmato di un nome che non esiste, nessun
 * file scritto), il risultato tenuto 30 secondi, le soglie salvate e respinte, le impostazioni del negozio salvate dopo senza
 * perderle, la campanella con la fonte «salute» (permesso e interruttore per account) e Redis fermo (`docker pause`): la
 * rotta risponde lo stesso, entro il tempo massimo, con le code «non risponde».
 */
export default async function ({ container }: ExecArgs) {
  const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const { rows } = await pg.raw("select current_database() as nome")
  if (rows[0].nome !== DB_PROVA || !new URL(process.env.DATABASE_URL!).pathname.endsWith(`/${DB_PROVA}`)) throw Error("Questa prova gira solo sulla copia temporanea del database")
  const redisDiProva = process.env.ISHTAR_PROVA_REDIS
  if (!redisDiProva?.startsWith("ishtar-resi-prova")) throw Error("Serve il nome del Redis temporaneo (ISHTAR_PROVA_REDIS)")

  let falliti = 0
  const controlla = (nome: string, ok: boolean, detto: unknown = "") => {
    if (!ok) falliti += 1
    console.log(`${ok ? "OK " : "NO "} ${nome}${ok ? "" : ` → ${JSON.stringify(detto)?.slice(0, 900)}`}`)
  }
  const docker = (...args: string[]) => spawnSync("docker", args, { encoding: "utf8", windowsHide: true }).status === 0

  try {
    const [utente] = await container.resolve(Modules.USER).listUsers({}, { take: 1 })
    const amministratore = { impostazioni: "manage" }
    const base = { scope: container, auth_context: { actor_id: utente.id, actor_type: "user" }, query: {}, params: {} }
    const chiama = async (rotta: (req: never, res: never) => Promise<unknown>, corpo: object = {}, permissions: object = amministratore) => {
      const esito = { stato: 200, corpo: null as any }
      const res = { status: (n: number) => { esito.stato = n; return res }, json: (x: unknown) => { esito.corpo = x } } as unknown as MedusaResponse
      const req = { ...base, permissions, body: corpo } as unknown as AuthenticatedMedusaRequest
      await rotta(req as never, res as never).catch((errore: Error) => { esito.stato = 400; esito.corpo = { message: errore.message } })
      return esito
    }
    const servizio = (salute: any, id: string) => salute?.servizi?.find((s: any) => s.id === id)

    // ── Lettura con gli strumenti veri ──
    const prima = await leggiStore(container)
    const t0 = Date.now()
    const letta = await chiama(leggiSalute)
    const salute = letta.corpo
    console.log(`-- servizi: ${JSON.stringify(salute?.servizi?.map((s: any) => [s.id, s.stato, s.motivo ?? ""]))} in ${Date.now() - t0} ms`)
    controlla("i quattro servizi, nell'ordine", letta.stato === 200 && salute.servizi.map((s: any) => s.id).join() === "database,archivio,code,spazio", salute)
    controlla("soglie predefinite (la copia non ne ha)", salute.soglie?.spazio_gb === 5 && salute.soglie?.coda === 100, salute.soglie)
    const db = servizio(salute, "database")
    controlla("database: risponde, con la dimensione", db.stato === "ok" && db.dimensione_mb > 0 && db.ms >= 0, db)
    const archivio = servizio(salute, "archivio")
    controlla("archivio: il contenitore c'è e le credenziali valgono (GET firmato di un nome che non esiste)", archivio.stato === "ok", archivio)
    const code = servizio(salute, "code")
    controlla("code: Redis della prova, le quattro code con i conteggi", code.stato === "ok"
      && code.code.map((c: any) => c.nome).join() === [CODA_EVENTI, ...CODE_FLUSSI].join()
      && code.code.every((c: any) => ["in_attesa", "attivi", "ritardati", "falliti"].every((k) => Number.isInteger(c[k]) && c[k] >= 0)), code)
    const spazio = servizio(salute, "spazio")
    controlla("spazio: disco, liberi e totali", ["ok", "attenzione"].includes(spazio.stato) && /^([A-Z]:|\/)$/.test(spazio.disco) && spazio.totale_gb > 0 && spazio.libero_gb >= 0 && spazio.libero_gb <= spazio.totale_gb, spazio)
    const testo = JSON.stringify(salute)
    const segreti = [process.env.S3_SECRET_ACCESS_KEY, process.env.S3_ACCESS_KEY_ID, process.env.DATABASE_URL, process.env.REDIS_URL, process.cwd()].filter((x): x is string => Boolean(x && x.length > 3))
    controlla("nessun segreto, indirizzo, firma o percorso nella risposta", !segreti.some((s) => testo.includes(s)) && !/signature|amz|:\/\/|\\\\/i.test(testo))
    const ancora = await chiama(leggiSalute)
    controlla("entro 30 secondi la stessa lettura (niente controlli a ogni pannello)", ancora.corpo.controllato_alle === salute.controllato_alle)

    // ── Soglie ──
    const salvate = await chiama(salvaSoglie, { spazio_gb: 2.5, coda: 7 })
    const dopo = await leggiStore(container)
    controlla("soglie salvate", salvate.stato === 200 && salvate.corpo.soglie.spazio_gb === 2.5 && salvate.corpo.soglie.coda === 7, salvate)
    // Postgres (jsonb) riordina le chiavi: i confronti sono senza ordine.
    const soglieSalvate = async () => stabile(((await leggiStore(container)).metadata as any)?.salute)
    controlla("soglie accanto alle impostazioni, che restano uguali", stabile((dopo.metadata as any)?.salute) === stabile({ spazio_gb: 2.5, coda: 7 })
      && stabile((dopo.metadata as any)?.impostazioni) === stabile((prima.metadata as any)?.impostazioni), dopo.metadata)
    const riletta = await chiama(leggiSalute)
    controlla("dopo il salvataggio la lettura è rifatta con le soglie nuove", riletta.corpo.soglie.spazio_gb === 2.5 && riletta.corpo.soglie.coda === 7
      && Date.parse(riletta.corpo.controllato_alle) >= Date.parse(salute.controllato_alle), riletta.corpo.soglie)
    const respinte: [object, string][] = [
      [{ spazio_gb: 0.1, coda: 7 }, "The minimum free space must be at least 0.5 GB"],
      [{ spazio_gb: 5, coda: 2.5 }, "Use a whole number of jobs"],
      [{ spazio_gb: "5", coda: 7 }, "Enter the minimum free space in GB"],
      [{ spazio_gb: 5, coda: 0 }, "Use at least 1 waiting job"],
      [{ spazio_gb: 5 }, "Enter how many waiting jobs are too many"],
    ]
    for (const [corpo, messaggio] of respinte) {
      const esito = await chiama(salvaSoglie, corpo)
      controlla(`respinte: ${JSON.stringify(corpo)}`, esito.stato === 400 && String(esito.corpo?.message).includes(messaggio), esito)
    }
    controlla("dopo i rifiuti le soglie restano quelle salvate", (await soglieSalvate()) === stabile({ spazio_gb: 2.5, coda: 7 }), await soglieSalvate())

    // ── Il salvataggio delle impostazioni del negozio non le cancella (updateStoresWorkflow sostituisce i metadati) ──
    const negozio = (await chiama(leggiImpostazioni)).corpo.negozio
    const salvato = await chiama(salvaNegozio, negozio)
    const conNegozio = await leggiStore(container)
    controlla("impostazioni del negozio salvate di nuovo, uguali", salvato.stato === 200 && stabile((await chiama(leggiImpostazioni)).corpo.negozio) === stabile(negozio), salvato)
    controlla("e le soglie ci sono ancora", stabile((conNegozio.metadata as any)?.salute) === stabile({ spazio_gb: 2.5, coda: 7 }), (conNegozio.metadata as any)?.salute)

    // ── Campanella: fonte «salute» ──
    await chiama(salvaSoglie, { spazio_gb: 100000, coda: 7 }) // nessun disco ha 100.000 GB liberi: l'avviso deve comparire
    // Solo i permessi che servono: con «impostazioni» la campanella calcola la sola fonte «salute»; senza, quella delle scorte.
    const tutti = { impostazioni: "view" }
    const avvisiDi = async (permessi: object) => ((await chiama(campanella, {}, permessi)).corpo?.avvisi ?? []).filter((a: any) => a.chiave.startsWith("salute:"))
    const conPermesso = await avvisiDi(tutti)
    const disco = conPermesso.find((a: any) => a.chiave === `salute:spazio:${spazio.disco}:sotto:100000`)
    controlla("campanella: poco spazio sotto la soglia scelta, verso Impostazioni › Dati", Boolean(disco) && disco.titolo === `Low disk space on ${spazio.disco}`
      && disco.gravita === "attesa" && disco.a === "/impostazioni/dati" && /^[\d.]+ GB free of [\d.]+ GB · threshold 100000 GB$/.test(disco.dettaglio), conPermesso)
    controlla("senza il permesso sulle impostazioni nessun avviso sullo stato del server", (await avvisiDi({ magazzino: "view" })).length === 0)
    const spenta = await chiama(preferenze, { disattivate: ["salute"] }, tutti)
    controlla("interruttore per account: spento, niente avvisi", spenta.stato === 200 && spenta.corpo.fonti.find((f: any) => f.id === "salute")?.attiva === false
      && (await avvisiDi(tutti)).length === 0, spenta)
    const riaccesa = await chiama(preferenze, { disattivate: [] }, tutti)
    controlla("riacceso, l'avviso torna", riaccesa.stato === 200 && (await avvisiDi(tutti)).some((a: any) => a.chiave === disco?.chiave))

    // ── Redis fermo: la rotta risponde lo stesso, entro il tempo massimo ──
    if (!docker("pause", redisDiProva)) throw Error("docker pause non riuscito")
    try {
      dimenticaSalute()
      const t1 = Date.now()
      const ferma = await chiama(leggiSalute)
      const tempo = Date.now() - t1
      const c = servizio(ferma.corpo, "code")
      controlla(`Redis fermo: code «non risponde» in ${tempo} ms, gli altri servizi letti`, ferma.stato === 200 && c?.stato === "errore" && c?.motivo === "non_risponde"
        && tempo < 4500 && servizio(ferma.corpo, "database")?.stato === "ok", ferma.corpo)
      controlla("e la campanella lo dice", (await avvisiDi(tutti)).some((a: any) => a.chiave === "salute:code:non_risponde" && a.gravita === "errore"))
    } finally {
      docker("unpause", redisDiProva)
    }
    dimenticaSalute()
    // In `medusa exec` nessuno consuma gli eventi: restano in attesa e, oltre la soglia di 7 scelta sopra, le code sono «da guardare».
    const ripresa = servizio((await chiama(leggiSalute)).corpo, "code")
    const oltre = ripresa?.code?.some((c: any) => c.in_attesa > 7)
    console.log(`-- dopo la pausa: ${JSON.stringify(ripresa?.code?.map((c: any) => [c.nome, c.in_attesa]))}`)
    controlla(`Redis di nuovo acceso: code lette, ${oltre ? "oltre" : "entro"} la soglia di 7`, !ripresa?.motivo && ripresa?.stato === (oltre ? "attenzione" : "ok"), ripresa)
  } catch (errore) {
    falliti += 1
    console.log(`NO  prova interrotta → ${(errore as Error).stack?.split("\n").slice(0, 6).join("\n")}`)
  }
  console.log(falliti ? `ESITO: ${falliti} controlli falliti` : "ESITO: tutti i controlli superati")
}
