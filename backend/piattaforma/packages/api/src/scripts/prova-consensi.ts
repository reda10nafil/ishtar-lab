import type { ExecArgs } from "@medusajs/framework/types"
import { getHttpResponseFromError, type AuthenticatedMedusaRequest, type MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createCustomerGroupsWorkflow, linkCustomersToCustomerGroupWorkflow } from "@medusajs/medusa/core-flows"
import { DELETE as elimina, GET as leggi, POST as modifica } from "../api/admin/clienti/[id]/route"
import { GET as esclusioni } from "../api/admin/clienti/esclusioni/route"
import { scriviScelta } from "../api/admin/clienti/lib/consensi"
import { GET as elenco, POST as crea } from "../api/admin/clienti/route"
import { anteprima, applica } from "../api/admin/connectors/lib/importa"
import { POST as invia } from "../api/admin/marketing/campagne/[id]/invia/route"
import { GET as campagne } from "../api/admin/marketing/campagne/route"
import { GET as paginaLink, POST as disiscrivi } from "../api/admin/marketing/disiscrizione/route"
import { firma, inviaBenvenuto, inviaCampagna } from "../api/admin/marketing/lib/invio"
import type { Sorgente } from "../modules/importazioni/tipi"
import { MARKETING_MODULE } from "../modules/marketing"
import { CONSENSO_TOLTO, improntaDi } from "../modules/marketing/consensi"
import type MarketingModuleService from "../modules/marketing/service"
import { DB_PROVA } from "./prova-resi"

/**
 * Prova dal vivo dei consensi alle email (piani, ticket 10a: CRM-02): fonte, finalità, date, revoca, esclusioni che seguono l'indirizzo
 * e controllo prima di ogni invio. Gira SOLO sulla copia temporanea: `node backend/infra/prova-resi.mjs consensi`. Le email non partono:
 * il servizio delle notifiche è sostituito da un elenco che dice a chi si sarebbe scritto.
 */
export default async function ({ container }: ExecArgs) {
  const pg = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const { rows } = await pg.raw("select current_database() as nome")
  if (rows[0].nome !== DB_PROVA || !new URL(process.env.DATABASE_URL!).pathname.endsWith(`/${DB_PROVA}`)) throw Error("Questa prova gira solo sulla copia temporanea del database")

  let falliti = 0
  const controlla = (nome: string, ok: boolean, detto: unknown = "") => {
    if (!ok) falliti += 1
    console.log(`${ok ? "OK " : "NO "} ${nome}${ok ? "" : ` → ${JSON.stringify(detto)?.slice(0, 900)}`}`)
  }

  try {
    const [utente] = await container.resolve(Modules.USER).listUsers({}, { take: 1 })
    const servizio = container.resolve<MarketingModuleService>(MARKETING_MODULE)
    const modulo = container.resolve(Modules.CUSTOMER)
    const chiama = async (rotta: (req: never, res: never) => Promise<unknown>, { corpo = {}, cerca = {}, id = "" }: { corpo?: object; cerca?: object; id?: string } = {}) => {
      const esito = { stato: 200, corpo: null as any, codice: undefined as string | undefined }
      const res = { status: (n: number) => { esito.stato = n; return res }, type: () => res, json: (x: unknown) => { esito.corpo = x }, send: (x: unknown) => { esito.corpo = x } } as unknown as MedusaResponse
      const req = { scope: container, auth_context: { actor_id: utente.id, actor_type: "user" }, query: cerca, params: { id }, body: corpo } as unknown as AuthenticatedMedusaRequest
      // Un rifiuto diventa risposta con la funzione di Medusa: stato, codice e messaggio sono quelli che arrivano al pannello.
      await rotta(req as never, res as never).catch((errore: Error) => {
        const { statusCode, body } = getHttpResponseFromError(errore)
        Object.assign(esito, { stato: statusCode, codice: body.code, corpo: body })
      })
      return esito
    }

    // Niente email: chi si sarebbe raggiunto finisce qui, con quello che succede fra un invio e l'altro.
    const scritti: string[] = []
    let durante: (() => Promise<unknown>) | null = null
    const notifiche = container.resolve(Modules.NOTIFICATION) as unknown as { createNotifications: (m: { to: string }) => Promise<unknown> }
    notifiche.createNotifications = async (m) => {
      scritti.push(m.to)
      const lavoro = durante
      durante = null
      await lavoro?.()
      return []
    }

    // ── Chi c'era già ──
    // Clienti come si scrivevano prima di questo ticket: un sì con la data, un sì senza, uno mai iscritto, uno spento, uno senza niente.
    const n = Date.now()
    const posta = (nome: string) => `prova-consensi-${nome}-${n}@example.com`
    const vecchiaData = "2026-11-20T08:00:00.000Z"
    await modulo.createCustomers([
      { email: posta("vecchio-si"), first_name: "Vecchio", metadata: { newsletter: true, newsletter_data: vecchiaData, rivenditore: false, note: null } },
      { email: posta("vecchio-senza-data"), first_name: "Vecchio", metadata: { newsletter: true } },
      { email: posta("vecchio-no"), first_name: "Vecchio", metadata: { newsletter: false, newsletter_data: null } },
      { email: posta("vecchio-spento"), first_name: "Vecchio", metadata: { newsletter: false, newsletter_data: vecchiaData } },
      { email: posta("vecchio-vuoto"), first_name: "Vecchio" },
    ])
    const veri = async () => (await pg.raw("select id, email, metadata from customer where deleted_at is null order by id")).rows as { id: string; email: string; metadata: Record<string, unknown> | null }[]
    const prima = await veri()
    const lista = async () => (await chiama(elenco, { cerca: { tutte: "1", limit: "200" } })).corpo.clienti as any[]
    const letti = await lista()
    controlla(`i ${prima.length} clienti già presenti restano iscritti o no come prima`, letti.length === prima.length && prima.every((c) => letti.find((x) => x.id === c.id)?.newsletter === (c.metadata?.newsletter === true)), letti.map((c) => [c.id, c.newsletter]))
    controlla("per loro non si è scritto niente e la fonte risulta non registrata", (await servizio.listSceltas({})).length === 0 && (await servizio.listEsclusiones({})).length === 0 && letti.filter((c) => c.newsletter).length >= 2 && letti.filter((c) => c.newsletter).every((c) => c.consenso.fonte === null && c.consenso.finalita.length === 2), letti)
    const stati = ["vecchio-si", "vecchio-senza-data", "vecchio-no", "vecchio-spento", "vecchio-vuoto"].map((x) => letti.find((c) => c.email === posta(x))?.consenso)
    controlla("di ognuno si legge lo stato giusto, con la data se c'era", JSON.stringify(stati.map((x) => [x?.stato, x?.dal ?? x?.revocato_il])) === JSON.stringify([["attivo", vecchiaData], ["attivo", null], ["mai", null], ["tolto", vecchiaData], ["mai", null]]), stati)

    // ── Fonte, finalità e data ──
    const nuovo = async (nome: string, corpo: object = {}) => (await chiama(crea, { corpo: { nome, email: posta(nome), ...corpo } })).corpo?.id as string
    const scheda = async (id: string) => (await chiama(leggi, { id })).corpo
    const si = (altro: object = {}) => ({ newsletter: true, consenso: { fonte: "modulo", finalita: ["campagne"], ...altro } })
    const anna = await nuovo("anna", si())
    const a1 = await scheda(anna)
    controlla("alla creazione: fonte, finalità, data e chi l'ha scritto", a1.cliente.consenso.stato === "attivo" && a1.cliente.consenso.fonte === "modulo" && JSON.stringify(a1.cliente.consenso.finalita) === '["campagne"]' && Math.abs(Date.parse(a1.cliente.consenso.dal) - Date.now()) < 60_000 && a1.storia_consensi.length === 1 && a1.storia_consensi[0].azione === "dato" && a1.storia_consensi[0].chi === utente.email, a1)
    const vuote = await chiama(modifica, { id: anna, corpo: si({ finalita: [] }) })
    const strana = await chiama(modifica, { id: anna, corpo: si({ fonte: "inventata" }) })
    controlla("nessuna finalità o una fonte inventata: rifiutate", vuote.stato === 400 && strana.stato === 400, { vuote, strana })
    await chiama(modifica, { id: anna, corpo: si() })
    await chiama(modifica, { id: anna, corpo: { note: "Una nota", newsletter: true } })
    controlla("la stessa scelta ripetuta non allunga la storia né sposta la data", (await scheda(anna)).storia_consensi.length === 1 && (await scheda(anna)).cliente.consenso.dal === a1.cliente.consenso.dal, await scheda(anna))
    const tutte = await chiama(modifica, { id: anna, corpo: { consenso: { finalita: ["automatici"] } } })
    controlla("cambiare le finalità lascia una riga e tiene la data del sì", tutte.corpo.storia_consensi[0].azione === "modificato" && tutte.corpo.cliente.consenso.dal === a1.cliente.consenso.dal && JSON.stringify(tutte.corpo.cliente.consenso.finalita) === '["automatici"]', tutte)
    const bruno = await nuovo("bruno", si())
    const carla = await nuovo("carla", si({ finalita: ["campagne", "automatici"] }))
    const dino = await nuovo("dino")
    controlla("senza consenso: nessuna scelta registrata", (await scheda(dino)).cliente.consenso.stato === "mai" && (await scheda(dino)).storia_consensi.length === 0, await scheda(dino))

    // ── Ogni invio controlla ──
    await servizio.assicuraAutomazioni()
    const benvenuto = await servizio.automazione("benvenuto")
    await servizio.updateAutomaziones({ id: benvenuto!.id, attiva: true })
    for (const id of [anna, bruno, carla, dino]) await inviaBenvenuto(container, id)
    controlla("il benvenuto arriva solo a chi ha detto sì ai messaggi automatici", JSON.stringify(scritti.splice(0).sort()) === JSON.stringify([posta("anna"), posta("carla")]), scritti)
    const { result: gruppi } = await createCustomerGroupsWorkflow(container).run({ input: { customersData: [{ name: `Prova consensi ${n}` }] } })
    const gruppo = gruppi[0].id
    const nelGruppo = (ids: string[]) => linkCustomersToCustomerGroupWorkflow(container).run({ input: { id: gruppo, add: ids } })
    await nelGruppo([anna, bruno, carla, dino])
    const campagna = async (nome: string) => {
      const c = await servizio.createCampagnas({ nome: `Prova ${nome} ${n}`, oggetto: "Prova", testo: "Prova", pubblico: `gruppo:${gruppo}` })
      const avvio = await chiama(invia, { id: c.id })
      if (avvio.stato < 300) await inviaCampagna(container, c.id)
      const [dopo] = await servizio.listCampagnas({ id: c.id })
      return { avvio, dopo, a: scritti.splice(0).sort() }
    }
    const prima1 = await campagna("uno")
    controlla("la campagna arriva a chi ha detto sì alle campagne, non a chi vuole solo gli automatici", JSON.stringify(prima1.a) === JSON.stringify([posta("bruno"), posta("carla")]) && prima1.dopo.destinatari === 2 && prima1.dopo.inviati === 2 && prima1.dopo.stato === "inviata", prima1)

    // ── Revoca dal link ──
    const link = (id: string, f = firma(container, id)) => ({ cerca: { cliente: id, firma: f } })
    const falsa = await chiama(disiscrivi, link(bruno, "firma-falsa"))
    await chiama(paginaLink, link(bruno))
    controlla("una firma falsa, o il link solo aperto, non tolgono nessuno", falsa.stato === 400 && (await scheda(bruno)).cliente.newsletter === true, falsa)
    await chiama(disiscrivi, link(bruno))
    const b1 = await scheda(bruno)
    controlla("dal link: tolto, con la data, e nella storia senza una persona del negozio", b1.cliente.consenso.stato === "tolto" && b1.cliente.consenso.fonte === "link_email" && Boolean(b1.cliente.consenso.revocato_il) && b1.storia_consensi[0].azione === "tolto" && b1.storia_consensi[0].chi === null && b1.cliente.newsletter === false, b1)
    await chiama(disiscrivi, link(bruno))
    const b2 = await scheda(bruno)
    controlla("aperto due volte: stessa data, storia uguale", b2.cliente.consenso.revocato_il === b1.cliente.consenso.revocato_il && b2.storia_consensi.length === b1.storia_consensi.length, b2)
    // Fra gli esclusi c'è anche chi si era tolto prima della lista (vecchio-spento): i conti che seguono lo tengono a parte.
    const esclusi = async () => {
      const tutte = (await chiama(esclusioni)).corpo.esclusioni as any[]
      const sue = tutte.filter((x) => x.cliente?.email !== posta("vecchio-spento"))
      return { esclusioni: sue, conteggio: sue.length, vecchi: tutte.filter((x) => !sue.includes(x)) }
    }
    const e1 = await esclusi()
    const righe = (await pg.raw("select * from esclusione_contatto")).rows
    controlla("fra gli esclusi, con il nome finché è un cliente; nella tabella l'indirizzo non c'è", e1.conteggio === 1 && e1.esclusioni[0].cliente?.email === posta("bruno") && !JSON.stringify(righe).includes("prova-consensi"), { e1, righe })

    controlla("chi si era tolto prima della lista c'è lo stesso, con la sua data", e1.vecchi.length === 1 && e1.vecchi[0].quando === vecchiaData && e1.vecchi[0].cliente.nome === "Vecchio", e1.vecchi)

    // ── Chi si è tolto non rientra da solo ──
    await chiama(elimina, { id: bruno })
    controlla("eliminato il cliente, l'esclusione resta senza nome", (await esclusi()).conteggio === 1 && (await esclusi()).esclusioni[0].cliente === null, await esclusi())
    const negozio: Sorgente = {
      fonte: `woocommerce:prova-consensi-${n}.invalid`,
      prodotti: async () => ({ elementi: [], troncato: false, avvisi: [] }),
      clienti: async () => ({ elementi: [{ id: "b9", email: posta("bruno"), nome: "Bruno", cognome: "Import", telefono: null, newsletter: true }], troncato: false, avvisi: [] }),
      ordini: async () => ({ elementi: [], troncato: false, avvisi: [] }),
    }
    const lotto = await anteprima(container, "woocommerce", ["clienti"], 10, negozio)
    await applica({ scope: container, autore: utente.id }, "woocommerce", lotto.lotto, null)
    const tornato = (await lista()).find((c) => c.email === posta("bruno"))
    controlla("reimportato con newsletter=sì: è un cliente, ma non iscritto, e la scheda dice da quando", tornato?.newsletter === false && tornato.consenso.stato === "tolto" && tornato.consenso.revocato_il === b1.cliente.consenso.revocato_il, tornato)
    // La strada peggiore: qualcuno scrive il consenso nei metadati senza passare dalle rotte del negozio.
    await modulo.updateCustomers(tornato.id, { metadata: { newsletter: true, newsletter_data: new Date().toISOString() } })
    await nelGruppo([tornato.id])
    const dopoImport = await campagna("due")
    await inviaBenvenuto(container, tornato.id)
    controlla("anche con il consenso riscritto a mano nel database non gli si scrive", JSON.stringify(dopoImport.a) === JSON.stringify([posta("carla")]) && scritti.splice(0).length === 0, dopoImport)
    await modulo.updateCustomers(tornato.id, { metadata: { newsletter: false, newsletter_data: null } })
    await chiama(elimina, { id: tornato.id })
    const rifiuto = await chiama(crea, { corpo: { nome: "bruno", email: posta("bruno"), ...si() } })
    controlla("ricreato a mano con newsletter=sì: rifiutato, con il motivo riconoscibile", rifiuto.stato === 400 && rifiuto.codice === CONSENSO_TOLTO && !(await lista()).some((c) => c.email === posta("bruno")) && (await servizio.listSceltas({ azione: "dato" })).length === 3, rifiuto)
    const bruno2 = await nuovo("bruno")

    // ── Riaccendere sapendo della revoca ──
    const senza = await chiama(modifica, { id: bruno2, corpo: si() })
    const sbagliata = await chiama(modifica, { id: bruno2, corpo: si({ riattiva_dopo: new Date(0).toISOString() }) })
    controlla("riaccendere senza conferma, o su una revoca vecchia: rifiutato e niente nella storia", senza.codice === CONSENSO_TOLTO && sbagliata.codice === CONSENSO_TOLTO && (await scheda(bruno2)).storia_consensi.length === 0, { senza, sbagliata })
    const revoca = (await scheda(bruno2)).cliente.consenso.revocato_il
    const confermata = si({ fonte: "negozio", riattiva_dopo: revoca })
    const b3 = await chiama(modifica, { id: bruno2, corpo: confermata })
    await chiama(modifica, { id: bruno2, corpo: confermata })
    const b4 = await scheda(bruno2)
    controlla("con la conferma: iscritto, e nella storia chi, quando, da dove e dopo quale revoca", b3.corpo.cliente.newsletter === true && b4.storia_consensi.length === 1 && b4.storia_consensi[0].chi === utente.email && b4.storia_consensi[0].fonte === "negozio" && new Date(b4.storia_consensi[0].dopo_revoca_del).toISOString() === revoca && (await esclusi()).conteggio === 0, { b3, b4 })
    await nelGruppo([bruno2])
    controlla("e le campagne gli arrivano di nuovo", (await campagna("tre")).a.includes(posta("bruno")))
    await chiama(modifica, { id: bruno2, corpo: { newsletter: false } })
    const b5 = await scheda(bruno2)
    controlla("spento dal pannello: di nuovo fra gli esclusi, una riga sola per indirizzo, con chi l'ha spento", (await esclusi()).conteggio === 1 && (await servizio.listEsclusiones({})).length === 1 && b5.storia_consensi[0].azione === "tolto" && b5.storia_consensi[0].fonte === "pannello" && b5.storia_consensi[0].chi === utente.email && b5.cliente.consenso.revocato_il !== revoca, b5)

    // ── Mentre la campagna parte ──
    const elsa = await nuovo("elsa", si())
    const fabio = await nuovo("fabio", si())
    const gina = await nuovo("gina", si())
    await nelGruppo([elsa, fabio, gina])
    durante = async () => {
      const gia = scritti.at(-1)
      const altri = [elsa, fabio, gina].filter((id, i) => posta(["elsa", "fabio", "gina"][i]) !== gia)
      await chiama(disiscrivi, link(altri[0]))
      await chiama(elimina, { id: altri[1] })
    }
    const lunga = await campagna("quattro")
    const suoi = lunga.a.filter((x) => /elsa|fabio|gina/.test(x))
    // Il primo della campagna può essere Carla: allora se ne vanno due di tre e il terzo riceve; comunque mai chi è uscito.
    const rimasti = (await lista()).filter((c) => [elsa, fabio, gina].includes(c.id) && c.newsletter).map((c) => c.email)
    controlla("chi si toglie o viene eliminato a campagna in corso non riceve, e i conti tornano", suoi.length === 1 && suoi[0] === rimasti[0] && rimasti.length === 1 && lunga.dopo.destinatari === 2 && lunga.dopo.inviati === 2 && lunga.dopo.falliti === 0 && lunga.dopo.stato === "inviata", { lunga, rimasti })

    // ── Insieme ──
    const insieme = await nuovo("insieme", si())
    await Promise.all([chiama(disiscrivi, link(insieme)), chiama(modifica, { id: insieme, corpo: { note: "scritta insieme" } }), chiama(modifica, { id: insieme, corpo: { rivenditore: true } })])
    const i1 = await scheda(insieme)
    controlla("link e scheda nello stesso istante: tolto, e nota ed etichetta salvate", i1.cliente.newsletter === false && i1.cliente.note === "scritta insieme" && i1.cliente.rivenditore === true && i1.storia_consensi.length === 2, i1)

    // ── Email cambiata nella stessa richiesta ──
    const lia = await nuovo("lia", si())
    await chiama(modifica, { id: lia, corpo: { newsletter: false, email: posta("lia-nuova") } })
    const [conVecchia, conNuova] = [await chiama(crea, { corpo: { nome: "lia", email: posta("lia"), ...si() } }), (await scheda(lia)).cliente]
    controlla("chi si toglie cambiando indirizzo è escluso con il vecchio e con il nuovo", conVecchia.codice === CONSENSO_TOLTO && conNuova.consenso.stato === "tolto" && conNuova.email === posta("lia-nuova"), { conVecchia, conNuova })

    // ── Revoche di prima della lista, e link di chi non c'è più ──
    const [mario] = await modulo.createCustomers([{ email: posta("mario"), first_name: "Mario", metadata: { newsletter: false, newsletter_data: vecchiaData } }])
    controlla("una revoca di prima si legge dalla scheda", (await scheda(mario.id)).cliente.consenso.revocato_il === vecchiaData, await scheda(mario.id))
    await chiama(elimina, { id: mario.id })
    const mario2 = await scheda(await nuovo("mario"))
    controlla("eliminandolo la revoca vecchia passa nella lista con la sua data", mario2.cliente.consenso.stato === "tolto" && mario2.cliente.consenso.revocato_il === vecchiaData, mario2)
    await chiama(elimina, { id: carla })
    controlla("eliminare chi era iscritto non lo mette fra gli esclusi", (await chiama(crea, { corpo: { nome: "carla", email: posta("carla") } })).stato === 201 && (await lista()).find((c) => c.email === posta("carla"))?.consenso.stato === "mai")
    await chiama(disiscrivi, link(carla))
    controlla("il link di una vecchia email vale anche se il cliente era stato eliminato e ricreato", (await lista()).find((c) => c.email === posta("carla"))?.consenso.stato === "tolto", (await lista()).find((c) => c.email === posta("carla")))

    // ── Indirizzi cambiati ──
    // Nella scheda il sì c'è ancora (scritto da un'altra strada), la revoca sta solo nella lista: cambiando indirizzo non deve perdersi.
    const pina = await nuovo("pina", si())
    await chiama(disiscrivi, link(pina))
    const revocaPina = (await scheda(pina)).cliente.consenso.revocato_il
    await modulo.updateCustomers(pina, { metadata: { newsletter: true, newsletter_data: new Date().toISOString() } })
    await chiama(modifica, { id: pina, corpo: { email: posta("pina-nuova") } })
    const p1 = (await scheda(pina)).cliente
    const ridato = await chiama(modifica, { id: pina, corpo: si() })
    controlla("cambiando indirizzo la revoca segue la persona, con la sua data", p1.email === posta("pina-nuova") && p1.newsletter === false && p1.consenso.revocato_il === revocaPina && ridato.codice === CONSENSO_TOLTO, { p1, revocaPina, ridato })
    const rita = await nuovo("rita", si())
    await nelGruppo([rita])
    await campagna("cinque")
    await chiama(modifica, { id: rita, corpo: { email: posta("rita-nuova") } })
    await chiama(disiscrivi, link(rita))
    controlla("il link di un'email mandata al vecchio indirizzo esclude il vecchio e il nuovo", (await chiama(crea, { corpo: { nome: "rita", email: posta("rita"), ...si() } })).codice === CONSENSO_TOLTO && (await scheda(rita)).cliente.consenso.stato === "tolto")
    const sara = await nuovo("sara", si())
    await chiama(elimina, { id: sara })
    const perso = await chiama(disiscrivi, link(sara))
    controlla("se non si sa più a chi si scriveva, il link non dice «fatto»", perso.stato === 404 && !/unsubscribed/i.test(String(perso.corpo)), perso)

    // ── Fermarsi a metà ──
    const nora = await nuovo("nora")
    const rotto = async () => { throw new Error("scrittura interrotta") }
    const passo = (azione: "dato" | "tolto") => ({ azione, fonte: "negozio", finalita: ["campagne" as const], dopo_revoca: null })
    await scriviScelta(container, { passo: passo("dato"), cliente_id: nora, email: posta("nora"), chi: null }, rotto).catch(() => undefined)
    const dopoSi = await scheda(nora)
    await chiama(modifica, { id: nora, corpo: si() })
    await scriviScelta(container, { passo: passo("tolto"), cliente_id: nora, email: posta("nora"), chi: null }, rotto).catch(() => undefined)
    const dopoNo = await scheda(nora)
    controlla("una scrittura interrotta: il sì non lascia tracce, il no vale lo stesso", dopoSi.storia_consensi.length === 0 && dopoSi.cliente.consenso.stato === "mai" && dopoNo.cliente.newsletter === false && dopoNo.cliente.consenso.stato === "tolto", { dopoSi, dopoNo })

    // ── Tante righe ──
    // Una lettura che desse solo la prima pagina riammetterebbe in silenzio chi si è tolto per primo, e fermerebbe a metà una campagna.
    const { sale } = (await servizio.listEsclusiones({}))[0]
    const folla = Array.from({ length: 120 }, (_, i) => posta(`folla${i}`))
    await servizio.createEsclusiones(folla.map((email, i) => ({ impronta: improntaDi(email, sale), sale, fonte: "link_email", cliente_id: `folla${i}`, quando: new Date(Date.UTC(2025, 0, 1 + i)) })))
    const esclusiFolla = await modulo.createCustomers(folla.slice(0, 60).map((email, i) => ({ email, first_name: `Folla${i}` })))
    const primoTolto = await chiama(modifica, { id: esclusiFolla.find((c) => c.email === folla[0])!.id, corpo: si() })
    const nomi = ((await chiama(esclusioni)).corpo.esclusioni as any[]).map((x) => x.cliente?.email)
    const visti = (await lista()).filter((c) => folla.includes(c.email))
    controlla("con più di cento esclusi si leggono tutti: il primo è ancora rifiutato e sta nell'elenco col suo nome", nomi.length >= 120 && folla.slice(0, 60).every((email) => nomi.includes(email)) && visti.length === 60 && visti.every((c) => c.consenso.stato === "tolto") && primoTolto.codice === CONSENSO_TOLTO, { righe: nomi.length, visti: visti.length, primoTolto })
    const iscritti = await modulo.createCustomers(Array.from({ length: 60 }, (_, i) => ({ email: posta(`iscritto${i}`), metadata: { newsletter: true, newsletter_data: vecchiaData } })))
    await nelGruppo([...iscritti, ...esclusiFolla].map((c) => c.id))
    const grande = await campagna("grande")
    controlla("una campagna a sessanta iscritti e sessanta esclusi arriva a tutti i primi e a nessuno dei secondi", iscritti.every((c) => grande.a.includes(c.email!)) && !grande.a.some((email) => folla.includes(email)) && grande.dopo.inviati === grande.a.length && grande.dopo.destinatari === grande.a.length, { a: grande.a.length, dopo: grande.dopo })

    // ── Conteggi e clienti veri ──
    const conta = (await chiama(campagne)).corpo.riepilogo.iscritti
    const attesi = (await lista()).filter((c) => c.newsletter && c.email && c.consenso.finalita.includes("campagne")).length
    controlla("gli iscritti contati in Marketing sono quelli che riceverebbero una campagna", conta === attesi && attesi > 0, { conta, attesi })
    const dopo = await veri()
    controlla("i clienti che c'erano già non sono cambiati, e di loro non c'è nessuna riga", prima.every((c) => JSON.stringify(dopo.find((x) => x.id === c.id)) === JSON.stringify(c)) && (await servizio.listSceltas({ cliente_id: prima.map((c) => c.id) })).length === 0 && (await servizio.listEsclusiones({ cliente_id: prima.map((c) => c.id) })).length === 0)
  } catch (errore) {
    falliti += 1
    console.log(`NO  prova interrotta → ${(errore as Error).message}\n${(errore as Error).stack?.split("\n").slice(1, 5).join("\n")}`)
  }
  console.log(falliti ? `ESITO: ${falliti} controlli falliti` : "ESITO: tutti i controlli passati")
  if (falliti) process.exitCode = 1
}
