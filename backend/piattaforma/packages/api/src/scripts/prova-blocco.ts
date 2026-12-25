import type { ExecArgs } from "@medusajs/framework/types"
import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { DA_VERIFICARE } from "../api/admin/catalogo/comune/conferme"
import { GET as leggiCatalogo, POST as salva } from "../api/admin/ishtar/catalogo/route"
import { BLOCCO_CHIUSO, NOME_BLOCCO, servizio } from "../api/admin/ishtar/lotti/lib"
import { GET as elenco, POST as apri } from "../api/admin/ishtar/lotti/route"
import { GET as dettaglio, POST as azione } from "../api/admin/ishtar/lotti/[id]/route"
import { DB_PROVA } from "./prova-resi"

/**
 * Prova dal vivo delle modifiche in blocco del pannello (piani, ticket 06: CAT-05). Il pannello apre un lotto con
 * `tipo: "blocco"` e manda ogni prodotto scelto a /admin/ishtar/catalogo con `lotto`: qui si fa lo stesso. Conferma in
 * blocco dei prezzi dimostrativi, stato, prezzo (+10%) e attributo (materiale); poi gli annullamenti: valori di prima
 * rimessi, un valore cambiato dopo lasciato, una conferma ritirata solo se è ancora quella del lotto e il prodotto non è
 * stato pubblicato dopo, la conferma che torna valida quando il prezzo torna quello confermato.
 * Gira SOLO sulla copia temporanea: `node backend/infra/prova-resi.mjs blocco`.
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
    const tutti = { margini: "manage", products: "manage", inventory_items: "edit" }
    const base = { scope: container, auth_context: { actor_id: utente.id, actor_type: "user" }, params: {} }
    const chiama = async (rotta: (req: never, res: never) => Promise<unknown>, corpo: object = {}, params: object = {}, query: object = {}, permissions: object = tutti) => {
      const esito = { stato: 200, corpo: null as any }
      const res = { status: (n: number) => { esito.stato = n; return res }, json: (x: unknown) => { esito.corpo = x } } as unknown as MedusaResponse
      const req = { ...base, permissions, body: corpo, params, query } as unknown as AuthenticatedMedusaRequest
      await rotta(req as never, res as never).catch((errore: Error) => { esito.stato = 400; esito.corpo = { message: errore.message } })
      return esito
    }
    const catalogo = async () => (await chiama(leggiCatalogo)).corpo as { products: any[]; fields: any[]; categories: { name: string }[] }
    const scheda = async (id: string) => (await catalogo()).products.find((p) => p.id === id)
    const statoDb = async (id: string) => ((await container.resolve(ContainerRegistrationKeys.QUERY).graph({ entity: "product", fields: ["status"], filters: { id } })).data[0] as { status: string }).status
    const operazione = (n: number) => n.toString(16).padStart(2, "0").repeat(32)
    const apriBlocco = (n: number, righe: number, az: object) => chiama(apri, { tipo: "blocco", operazione: operazione(n), righe_totali: righe, azione: az })
    const annulla = async (id: string) => {
      let giri = 0, ultimo: any = null
      do { ultimo = await chiama(azione, { annulla: true }, { id }); giri += 1 } while (ultimo.stato === 200 && ultimo.corpo.restano > 0 && giri < 10)
      return { ok: ultimo.stato === 200 && ultimo.corpo.restano === 0, per: Object.fromEntries((ultimo.corpo?.fatte ?? []).map((f: any) => [f.sku, f.annullamento])), ultimo }
    }
    const rif = (lotto: string, i: number) => ({ id: lotto, riga: i + 2 })

    const iniziale = await catalogo()
    const bozze = iniziale.products.filter((p) => p.demo === true && p.status === "draft" && p.price > 0 && p.cost > 0 && !p.stock_locked && p.verifica?.prezzo?.vero === false)
    const [A, B, C, D] = bozze
    if (!D) throw Error(`servono 4 bozze dimostrative da confermare, trovate ${bozze.length}`)
    const categoria = iniziale.categories.find((c) => !iniziale.fields.some((f) => f.required && (!f.category || f.category === c.name)))?.name
    if (!categoria) throw Error("serve una categoria senza campi obbligatori")
    const nuovo = (sku: string) => ({ name: `Prova blocco ${sku}`, sku, description: "", category: categoria, gender: "Unisex", size: "", color: "", material: "", price: 50, cost: 20, stock: 1, photos: [], demo: false, status: "draft", custom: {} })
    for (const sku of ["PROVA-BLOCCO-N", "PROVA-BLOCCO-M"]) await chiama(salva, { product: nuovo(sku) })
    const dopoCreati = await catalogo()
    const N = dopoCreati.products.find((p) => p.sku === "PROVA-BLOCCO-N"), M = dopoCreati.products.find((p) => p.sku === "PROVA-BLOCCO-M")
    controlla("due prodotti veri di prova creati sulla copia", Boolean(N && M), { N, M })

    // ── 1. Conferma in blocco dei prezzi dimostrativi: A, B e D confermati, C saltato dal pannello ──
    const l1 = await apriBlocco(1, 4, { tipo: "conferma" })
    const lotto1 = l1.corpo?.lotto
    controlla("lotto «blocco» aperto: origine, nome, id dell'operazione, azione e chi", l1.stato === 201 && lotto1?.origine === "blocco" && lotto1?.nome_file === NOME_BLOCCO && lotto1?.impronta === operazione(1) && lotto1?.mappatura?.azione?.tipo === "conferma" && lotto1?.creato_da === utente.id, l1)
    const ripreso = await apriBlocco(1, 4, { tipo: "conferma" })
    controlla("la stessa operazione rimandata ritrova il suo lotto", ripreso.stato === 200 && ripreso.corpo.ripreso === true && ripreso.corpo.lotto.id === lotto1.id, ripreso.corpo)
    const prezzoPrimaA = A.price, prezzoB = B.price
    type Risposta = Awaited<ReturnType<typeof chiama>>
    const conferme: Risposta[] = []
    for (const [i, p] of [A, B, D].entries()) conferme.push(await chiama(salva, { conferma: { id: p.id, sku: p.sku, prezzo: p.price, costo: p.cost }, lotto: rif(lotto1.id, i) }))
    await chiama(azione, { righe: [{ riga: 5, sku: C.sku, esito: "saltato", motivo: "non scelto per la prova" }] }, { id: lotto1.id })
    controlla("tre conferme accettate nel lotto", conferme.every((c) => c.stato === 200 && c.corpo.product?.verifica?.prezzo?.vero === true), conferme.map((c) => c.stato))
    const righe1 = (await servizio(container).listRigaCsvs({ lotto_id: lotto1.id }, { take: null, order: { riga: "ASC" } })) as any[]
    const r2 = righe1.find((r) => r.riga === 2)
    controlla("riga della conferma: conferme di prima e di dopo, stato del prodotto", r2?.esito === "aggiornato" && r2?.prodotto_id === A.id && r2?.valori?.conferma?.dopo?.prezzo?.valore === A.price && r2?.valori?.conferma?.dopo?.prezzo?.da === utente.id && r2?.valori?.conferma?.stato === "draft", r2)
    controlla("riga saltata dal pannello con il motivo", righe1.find((r) => r.riga === 5)?.esito === "saltato", righe1.map((r) => [r.riga, r.esito]))
    const senzaMargini = await chiama(dettaglio, {}, { id: lotto1.id }, {}, { products: "manage", inventory_items: "edit" })
    controlla("resoconto senza i costi confermati per chi non vede i margini", senzaMargini.stato === 200 && !JSON.stringify(senzaMargini.corpo?.righe ?? []).includes('"costo"') && JSON.stringify(senzaMargini.corpo?.righe ?? []).includes('"prezzo"'), senzaMargini.corpo?.righe?.[0])
    await chiama(azione, { concludi: true }, { id: lotto1.id })
    const chiuso = await apriBlocco(1, 4, { tipo: "conferma" })
    controlla("operazione già conclusa: non si riapre", chiuso.stato === 400 && chiuso.corpo.message === BLOCCO_CHIUSO, chiuso)
    const csv = await chiama(elenco), blocchi = await chiama(elenco, {}, {}, { tipo: "blocco" })
    controlla("elenchi distinti: le importazioni CSV non mostrano le modifiche in blocco", !csv.corpo.lotti.some((l: any) => l.id === lotto1.id) && blocchi.corpo.lotti.some((l: any) => l.id === lotto1.id && l.conteggi.aggiornato === 3 && l.conteggi.saltato === 1), { csv: csv.corpo.lotti.length, blocco: blocchi.corpo.lotti.map((l: any) => [l.id, l.conteggi]) })

    // ── 2. Stato in blocco: A (confermato) e N pubblicati; C (non confermato) rifiutato dal server ──
    const lotto2 = (await apriBlocco(2, 3, { tipo: "stato", valore: "active" })).corpo.lotto
    const stati: Risposta[] = []
    for (const [i, p] of [A, C, N].entries()) stati.push(await chiama(salva, { modifica: { id: p.id, sku: p.sku, campi: { status: { prima: ["draft"], dopo: "active" } }, movimenti: [] }, lotto: rif(lotto2.id, i) }))
    await chiama(azione, { concludi: true }, { id: lotto2.id })
    controlla("A e N pubblicati", stati[0].stato === 200 && stati[2].stato === 200 && (await statoDb(A.id)) === "published" && (await statoDb(N.id)) === "published", stati.map((s) => s.stato))
    const rigaC = ((await servizio(container).listRigaCsvs({ lotto_id: lotto2.id, riga: 3 })) as any[])[0]
    controlla("C dimostrativo non confermato: rifiutato, resta bozza, esito «errore» con il motivo", stati[1].stato === 400 && stati[1].corpo.message === DA_VERIFICARE && (await statoDb(C.id)) === "draft" && rigaC?.esito === "errore" && rigaC?.motivo === DA_VERIFICARE, { stato: stati[1], rigaC })

    // ── 3. Prezzo +10%: B (confermato) e N; la conferma di B decade ──
    const lotto3 = (await apriBlocco(3, 2, { tipo: "prezzo", modo: "aumenta", valore: 10 })).corpo.lotto
    const piu10 = (v: number) => Math.round(v * 110) / 100
    const prezzi: Risposta[] = []
    for (const [i, p] of [B, N].entries()) prezzi.push(await chiama(salva, { modifica: { id: p.id, sku: p.sku, campi: { price: { prima: [p.price] , dopo: piu10(p.price) } }, movimenti: [] }, lotto: rif(lotto3.id, i) }))
    await chiama(azione, { concludi: true }, { id: lotto3.id })
    const b3 = await scheda(B.id)
    controlla("prezzi aumentati del 10% (centesimi)", prezzi.every((x) => x.stato === 200) && b3.price === piu10(prezzoB) && (await scheda(N.id)).price === 55, { b3: b3.price, attesa: piu10(prezzoB) })
    controlla("B: la conferma del prezzo decade con il prezzo nuovo", b3.verifica?.prezzo?.vero === false, b3.verifica)

    // ── 4. Attributo: materiale «Lana» su N e M; M cambiato dopo il lotto ──
    const lotto4 = (await apriBlocco(4, 2, { tipo: "attributo", campo: "material", valore: "Lana" })).corpo.lotto
    for (const [i, p] of [N, M].entries()) await chiama(salva, { modifica: { id: p.id, sku: p.sku, campi: { material: { prima: [""], dopo: "Lana" } }, movimenti: [] }, lotto: rif(lotto4.id, i) })
    await chiama(azione, { concludi: true }, { id: lotto4.id })
    controlla("materiale scritto su N e M", (await scheda(N.id)).material === "Lana" && (await scheda(M.id)).material === "Lana")
    await chiama(salva, { modifica: { id: M.id, sku: M.sku, campi: { material: { prima: ["Lana"], dopo: "Seta" } }, movimenti: [] } })

    // ── Annullamenti ──
    const a4 = await annulla(lotto4.id)
    controlla("annullamento dell'attributo: N torna vuoto", a4.ok && (await scheda(N.id)).material === "" && a4.per["PROVA-BLOCCO-N"]?.esito === "ripristinata", a4.per)
    controlla("… M cambiato dopo il lotto resta «Seta» ed è indicato", (await scheda(M.id)).material === "Seta" && a4.per["PROVA-BLOCCO-M"]?.esito === "lasciata" && a4.per["PROVA-BLOCCO-M"]?.lasciati?.[0]?.motivo === "cambiato", a4.per["PROVA-BLOCCO-M"])
    const a3 = await annulla(lotto3.id)
    const b4 = await scheda(B.id)
    controlla("annullamento del prezzo: B e N ai prezzi di prima", a3.ok && b4.price === prezzoB && (await scheda(N.id)).price === 50, { b4: b4.price, prezzoB })
    controlla("… e la conferma di B torna valida (prezzo di nuovo quello confermato)", b4.verifica?.prezzo?.vero === true, b4.verifica)

    // D confermato di nuovo fuori dal lotto: la conferma non è più quella del lotto.
    await new Promise((ok) => setTimeout(ok, 20))
    const d1 = await scheda(D.id)
    const ancora = await chiama(salva, { conferma: { id: D.id, sku: D.sku, prezzo: d1.price, costo: d1.cost } })
    controlla("conferma singola fuori dal lotto: accettata come prima", ancora.stato === 200, ancora)

    const a1 = await annulla(lotto1.id)
    const [a5, b5, d5] = [await scheda(A.id), await scheda(B.id), await scheda(D.id)]
    controlla("ritiro: B torna da confermare (conferme di prima rimesse)", a1.ok && a1.per[B.sku]?.esito === "ripristinata" && b5.verifica?.prezzo?.vero === false, { per: a1.per[B.sku], verifica: b5.verifica })
    controlla("… A pubblicato dopo la conferma: la conferma resta («pubblicato»)", a1.per[A.sku]?.motivo === "pubblicato" && a5.verifica?.prezzo?.vero === true && a5.price === prezzoPrimaA, a1.per[A.sku])
    controlla("… D confermato di nuovo dopo il lotto: la conferma resta («confermato»)", a1.per[D.sku]?.motivo === "confermato" && d5.verifica?.prezzo?.vero === true, a1.per[D.sku])
    const a2 = await annulla(lotto2.id)
    controlla("annullamento dello stato: A e N tornano bozza", a2.ok && (await statoDb(A.id)) === "draft" && (await statoDb(N.id)) === "draft", a2.per)
    controlla("… la riga rifiutata (C) non si ripercorre", !(C.sku in a2.per), Object.keys(a2.per))
  } catch (errore) {
    falliti += 1
    console.log(`NO  errore inatteso → ${(errore as Error).stack}`)
  }
  console.log(falliti ? `ESITO: ${falliti} controlli falliti` : "ESITO: tutti i controlli superati")
}
