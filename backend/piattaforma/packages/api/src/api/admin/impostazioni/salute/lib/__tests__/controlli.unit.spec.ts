import {
  avvisiDaSalute,
  controllaTutto,
  entro,
  metadatiConSoglie,
  soglieDi,
  SOGLIE_PREDEFINITE,
  SONDA,
  type RedisCode,
  type Salute,
  type Strumenti,
} from "../controlli"
import { discoDi } from "../strumenti"
import { metadatiCon } from "../../../lettura"

const GB = 1024 ** 3
const MAI = () => new Promise<never>(() => {})
const TEMPO = 60 // ms: i controlli dei test non aspettano i 2,5 secondi veri

const redisSano = (conti: Partial<Record<string, number>> = {}): RedisCode => ({
  pronto: async () => true,
  ping: async () => "PONG",
  contaEventi: async () => ({ wait: 0, paused: 0, prioritized: 1, active: 0, delayed: 0, failed: 3 }),
  conta: async (chiave) => conti[chiave] ?? 0,
})

const strumenti = (cambi: Partial<Strumenti> = {}): Strumenti => ({
  dimensioneDatabase: async () => 125.44 * 1024 ** 2,
  firma: async (chiave) => `http://archivio.prova/contenitore/${chiave}?X-Amz-Signature=segreta`,
  leggi: async () => ({ status: 404, ok: false, testo: async () => "<?xml version=\"1.0\"?><Error><Code>NoSuchKey</Code></Error>" }),
  redis: redisSano(),
  disco: async () => ({ disco: "C:", libero: 120.26 * GB, totale: 476.9 * GB }),
  ora: () => Date.parse("2026-12-25T12:00:00Z"),
  ...cambi,
})

const servizio = (s: Salute, id: string) => s.servizi.find((v) => v.id === id) as any

describe("stato dei servizi (OPS-10)", () => {
  it("tutto sano: numeri arrotondati, archivio provato con una chiave che non esiste, code di Medusa per nome", async () => {
    const firmate: string[] = []
    const s = await controllaTutto(strumenti({ firma: async (c) => (firmate.push(c), `http://archivio.prova/${c}`) }), SOGLIE_PREDEFINITE, TEMPO)
    expect(s.controllato_alle).toBe("2026-12-25T12:00:00.000Z")
    expect(servizio(s, "database")).toMatchObject({ stato: "ok", dimensione_mb: 125.4 })
    expect(servizio(s, "archivio")).toMatchObject({ stato: "ok" })
    expect(firmate).toEqual([SONDA])
    const code = servizio(s, "code")
    expect(code.stato).toBe("ok")
    expect(code.code.map((c: any) => c.nome)).toEqual(["events-queue", "medusa-workflows", "medusa-workflows-jobs", "workflows-cleaner"])
    // I falliti si contano ma non cambiano lo stato: event-bus-redis li tiene per sempre.
    expect(code.code[0]).toEqual({ nome: "events-queue", in_attesa: 1, attivi: 0, ritardati: 0, falliti: 3 })
    expect(servizio(s, "spazio")).toMatchObject({ stato: "ok", disco: "C:", libero_gb: 120.3, totale_gb: 476.9 })
    expect(avvisiDaSalute(s)).toEqual([])
  })

  it("Redis che non risponde mai: «non risponde» entro il tempo massimo, gli altri servizi restano letti", async () => {
    for (const redis of [
      { ...redisSano(), pronto: MAI },
      { ...redisSano(), ping: MAI },
      { ...redisSano(), contaEventi: MAI },
      { ...redisSano(), pronto: async () => false },
    ]) {
      const inizio = Date.now()
      const s = await controllaTutto(strumenti({ redis }), SOGLIE_PREDEFINITE, TEMPO)
      expect(Date.now() - inizio).toBeLessThan(TEMPO * 6)
      expect(servizio(s, "code")).toEqual({ id: "code", stato: "errore", motivo: "non_risponde" })
      expect(servizio(s, "database").stato).toBe("ok")
    }
    const senza = await controllaTutto(strumenti({ redis: null }), SOGLIE_PREDEFINITE, TEMPO)
    expect(servizio(senza, "code")).toEqual({ id: "code", stato: "non_misurato", motivo: "senza_redis" })
  })

  it("archivio: contenitore mancante, accesso rifiutato, risposta inattesa, nessuna risposta, non configurato", async () => {
    const con = (status: number, codice?: string) =>
      strumenti({ leggi: async () => ({ status, ok: status < 300, testo: async () => (codice ? `<Error><Code>${codice}</Code></Error>` : "") }) })
    expect(servizio(await controllaTutto(con(404, "NoSuchBucket"), SOGLIE_PREDEFINITE, TEMPO), "archivio")).toMatchObject({ stato: "errore", motivo: "contenitore_mancante" })
    expect(servizio(await controllaTutto(con(403, "SignatureDoesNotMatch"), SOGLIE_PREDEFINITE, TEMPO), "archivio")).toMatchObject({ stato: "errore", motivo: "accesso_rifiutato" })
    expect(servizio(await controllaTutto(con(500), SOGLIE_PREDEFINITE, TEMPO), "archivio")).toMatchObject({ stato: "errore", motivo: "risposta_inattesa" })
    expect(servizio(await controllaTutto(con(200), SOGLIE_PREDEFINITE, TEMPO), "archivio")).toMatchObject({ stato: "ok" })
    const giu = strumenti({ leggi: async () => { throw new TypeError("fetch failed") } })
    expect(servizio(await controllaTutto(giu, SOGLIE_PREDEFINITE, TEMPO), "archivio")).toEqual({ id: "archivio", stato: "errore", motivo: "non_risponde" })
    const lento = strumenti({ leggi: MAI })
    expect(servizio(await controllaTutto(lento, SOGLIE_PREDEFINITE, TEMPO), "archivio")).toEqual({ id: "archivio", stato: "errore", motivo: "non_risponde" })
    expect(servizio(await controllaTutto(strumenti({ firma: null }), SOGLIE_PREDEFINITE, TEMPO), "archivio")).toEqual({ id: "archivio", stato: "non_misurato", motivo: "non_configurato" })
  })

  it("database e disco che non rispondono; nessun messaggio del sistema nella risposta", async () => {
    const segreto = "redis://utente:password-segreta@127.0.0.1:6379"
    const s = await controllaTutto(
      strumenti({
        dimensioneDatabase: async () => { throw new Error(`connessione rifiutata ${segreto}`) },
        disco: async () => { throw new Error(`EPERM C:\\Users\\nome-utente\\progetto`) },
        redis: { ...redisSano(), ping: async () => { throw new Error(segreto) } },
        leggi: async () => { throw new Error(segreto) },
      }),
      SOGLIE_PREDEFINITE,
      TEMPO
    )
    expect(servizio(s, "database")).toEqual({ id: "database", stato: "errore", motivo: "non_risponde" })
    expect(servizio(s, "spazio")).toEqual({ id: "spazio", stato: "non_misurato", motivo: "non_misurato" })
    const testo = JSON.stringify(s) + JSON.stringify(avvisiDaSalute(s))
    for (const vietato of ["password", "segret", "nome-utente", "Users", "X-Amz", "redis://"]) expect(testo).not.toContain(vietato)
  })

  it("soglie: spazio sotto la soglia e coda oltre la soglia; la chiave dell'avviso non cambia con i numeri", async () => {
    const soglie = { spazio_gb: 10, coda: 5 }
    const conLibero = (gb: number, attesa: number) =>
      controllaTutto(
        strumenti({ disco: async () => ({ disco: "C:", libero: gb * GB, totale: 476.9 * GB }), redis: redisSano({ "bull:medusa-workflows:wait": attesa }) }),
        soglie,
        TEMPO
      )
    const prima = await conLibero(3.21, 9)
    const dopo = await conLibero(2.87, 12)
    expect(servizio(prima, "spazio")).toMatchObject({ stato: "attenzione", libero_gb: 3.2 })
    expect(servizio(prima, "code").stato).toBe("attenzione")
    const avvisi = avvisiDaSalute(prima)
    expect(avvisi.map((a) => a.chiave)).toEqual(["salute:code:medusa-workflows:oltre:5", "salute:spazio:C::sotto:10"])
    expect(avvisiDaSalute(dopo).map((a) => a.chiave)).toEqual(avvisi.map((a) => a.chiave))
    expect(avvisi[1]).toMatchObject({ titolo: "Low disk space on C:", dettaglio: "3.2 GB free of 476.9 GB · threshold 10 GB", a: "/impostazioni/dati", quando: null, gravita: "attesa" })
    expect(avvisi[0]).toMatchObject({ titolo: "Background jobs piling up: medusa-workflows", dettaglio: "9 waiting · threshold 5" })
    // Un servizio in errore: avviso con la sua chiave fissa.
    const rotto = await controllaTutto(strumenti({ redis: { ...redisSano(), pronto: async () => false }, dimensioneDatabase: MAI }), soglie, TEMPO)
    expect(avvisiDaSalute(rotto).map((a) => [a.chiave, a.gravita])).toEqual([["salute:database:non_risponde", "errore"], ["salute:code:non_risponde", "errore"]])
  })

  it("soglie salvate: valori fuori misura tornano quelli predefiniti; salvare il negozio non le cancella e viceversa", () => {
    expect(soglieDi(null)).toEqual(SOGLIE_PREDEFINITE)
    expect(soglieDi({ salute: { spazio_gb: 12.5, coda: 40.4 } })).toEqual({ spazio_gb: 12.5, coda: 40 })
    expect(soglieDi({ salute: { spazio_gb: 0.1, coda: "molti" } })).toEqual(SOGLIE_PREDEFINITE)
    expect(soglieDi({ salute: { spazio_gb: Infinity, coda: -3 } })).toEqual(SOGLIE_PREDEFINITE)

    const store = { id: "store_1", name: "Prova", supported_currencies: [], metadata: { altro: 1, impostazioni: { negozio: { nome: "x" } } } as Record<string, unknown> }
    const conSoglie = metadatiConSoglie(store.metadata, { spazio_gb: 8, coda: 50 })
    expect(conSoglie).toMatchObject({ altro: 1, impostazioni: { negozio: { nome: "x" } }, salute: { spazio_gb: 8, coda: 50 } })
    // Poi un salvataggio dei dati del negozio (impostazioni/negozio): le soglie restano.
    const dopoNegozio = metadatiCon({ ...store, metadata: conSoglie }, { negozio: { email: "prova@example.test" } as any }) as Record<string, unknown>
    expect(dopoNegozio.salute).toEqual({ spazio_gb: 8, coda: 50 })
    expect(soglieDi(dopoNegozio)).toEqual({ spazio_gb: 8, coda: 50 })
  })

  it("disco: solo la lettera, mai il percorso; il tempo massimo scade davvero", async () => {
    expect(discoDi(process.cwd())).not.toMatch(/[\\/]\w/)
    await expect(entro(TEMPO, MAI)).rejects.toThrow("tempo scaduto")
    await expect(entro(TEMPO, async () => 7)).resolves.toBe(7)
    await expect(entro(TEMPO, () => { throw new Error("subito") })).rejects.toThrow("subito")
  })
})
