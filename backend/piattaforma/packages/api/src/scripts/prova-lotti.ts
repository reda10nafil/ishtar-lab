import type { ExecArgs } from "@medusajs/framework/types"
import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { leggiOfferte } from "../api/admin/catalogo/comune/offerte"
import { GET as leggiCatalogo, POST as salva } from "../api/admin/ishtar/catalogo/route"
import { GIA_ANNULLATO, LOTTO_CHIUSO, servizio } from "../api/admin/ishtar/lotti/lib"
import { stabile } from "../api/admin/ishtar/lotti/regole"
import { GET as elenco, POST as apri } from "../api/admin/ishtar/lotti/route"
import { GET as dettaglio, POST as azione } from "../api/admin/ishtar/lotti/[id]/route"
import { GET as profili, POST as salvaProfilo } from "../api/admin/ishtar/profili/route"
import { DB_PROVA } from "./prova-resi"

/**
 * Prova dal vivo dei lotti CSV del pannello (piani, ticket 05: IMP-02, IMP-04, IMP-10): ripresa dello stesso file senza
 * duplicati, esito per riga (anche conflitti e lotto chiuso), resoconto senza costi per chi non vede i margini,
 * annullamento che ripristina solo i valori del lotto e lascia ciò che è cambiato dopo, prodotti creati tolti solo se
 * intatti e senza riserve. Profili dei fornitori (IMP-03): ogni salvataggio è una versione nuova, le precedenti restano.
 * Gira SOLO sulla copia temporanea: `node backend/infra/prova-resi.mjs lotti`.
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
    const base = { scope: container, auth_context: { actor_id: utente.id, actor_type: "user" }, query: {}, params: {} }
    const chiama = async (rotta: (req: never, res: never) => Promise<unknown>, corpo: object = {}, params: object = {}, permissions: object = tutti) => {
      const esito = { stato: 200, corpo: null as any }
      const res = { status: (n: number) => { esito.stato = n; return res }, json: (x: unknown) => { esito.corpo = x } } as unknown as MedusaResponse
      const req = { ...base, permissions, body: corpo, params } as unknown as AuthenticatedMedusaRequest
      await rotta(req as never, res as never).catch((errore: Error) => { esito.stato = 400; esito.corpo = { message: errore.message } })
      return esito
    }
    const catalogo = async () => (await chiama(leggiCatalogo)).corpo as { products: any[]; fields: any[]; categories: { name: string }[] }
    const scheda = async (sku: string) => (await catalogo()).products.find((p) => p.sku === sku)

    const iniziale = await catalogo()
    const categoria = iniziale.categories.find((c) => !iniziale.fields.some((f) => f.required && (!f.category || f.category === c.name)))?.name
    if (!categoria) throw Error("serve una categoria senza campi obbligatori")
    const prodotto = (sku: string, prezzo: number, scorte: number) => ({
      name: `Prova lotto ${sku}`, sku, description: "", category: categoria, gender: "Unisex", size: "", color: "", material: "",
      price: prezzo, cost: 10, stock: scorte, photos: [], demo: false, status: "draft", custom: {},
    })
    const quanti = async (sku: string) => (await catalogo()).products.filter((p) => p.sku === sku).length

    // Prodotto già presente prima del lotto: il lotto ne cambia prezzo e scorte.
    const creatoPrima = await chiama(salva, { product: prodotto("PROVA-LOTTO-B", 100, 5) })
    controlla("prodotto di partenza creato fuori dal lotto", creatoPrima.stato === 200, creatoPrima)
    const b0 = await scheda("PROVA-LOTTO-B")

    const file = {
      nome_file: "listino-prova.csv", peso: 321, impronta: "f".repeat(63) + "1", codifica: "UTF-8", separatore: ";", righe_totali: 5,
      mappatura: { intestazioni: ["SKU", "Nome", "Prezzo", "Scorte"], destinazioni: ["sku", "name", "price", "stock"], aggiorna: true },
    }
    const aperto = await chiama(apri, file)
    const lotto = aperto.corpo?.lotto
    controlla("lotto aperto con impronta, nome, peso, codifica, separatore e chi", aperto.stato === 201 && aperto.corpo.ripreso === false && lotto?.impronta === file.impronta && lotto?.nome_file === "listino-prova.csv" && lotto?.peso === 321 && lotto?.separatore === ";" && lotto?.creato_da === utente.id, aperto)
    const rif = (riga: number, nota?: string) => ({ id: lotto.id, riga, ...(nota ? { nota } : {}) })

    // Righe 2 e 3, poi interruzione.
    const a = await chiama(salva, { product: prodotto("PROVA-LOTTO-A", 50, 2), lotto: rif(2) })
    const bAgg = await chiama(salva, {
      modifica: { id: b0.id, sku: b0.sku, campi: { price: { prima: [100], dopo: 120 } }, movimenti: [], conteggio: { id: "prova-lotto-b-1", prima: [5], dopo: 8 } },
      lotto: rif(3, "costo non disponibile: non importato"),
    })
    controlla("riga 2 creata e riga 3 aggiornata", a.stato === 200 && bAgg.stato === 200, { a, bAgg })

    // Ripresa: stesso file → stesso lotto, righe fatte da saltare, nessun duplicato.
    const ripreso = await chiama(apri, file)
    controlla("stesso file: riprende lo stesso lotto con le righe 2 e 3 già fatte", ripreso.stato === 200 && ripreso.corpo.ripreso === true && ripreso.corpo.lotto.id === lotto.id && JSON.stringify(ripreso.corpo.fatte) === "[2,3]", ripreso.corpo)
    const doppio = await chiama(salva, { product: prodotto("PROVA-LOTTO-A", 50, 2), lotto: rif(2) })
    controlla("una riga già creata rimandata non duplica lo SKU", doppio.stato !== 200 && (await quanti("PROVA-LOTTO-A")) === 1, doppio)
    const [riga2] = (await servizio(container).listRigaCsvs({ lotto_id: lotto.id, riga: 2 })) as any[]
    controlla("… e l'esito «creato» della riga resta (non coperto dall'errore)", riga2?.esito === "creato", riga2)

    await chiama(salva, { product: prodotto("PROVA-LOTTO-C", 70, 1), lotto: rif(4) })
    await chiama(salva, { product: prodotto("PROVA-LOTTO-R", 80, 4), lotto: rif(5) })
    const conflitto = await chiama(salva, { modifica: { id: b0.id, sku: b0.sku, campi: { name: { prima: ["Nome vecchio"], dopo: "Nome nuovo" } }, movimenti: [] }, lotto: rif(6) })
    const [riga6] = (await servizio(container).listRigaCsvs({ lotto_id: lotto.id, riga: 6 })) as any[]
    controlla("conflitto: 412, nome non sovrascritto, esito «conflitto» con il motivo", conflitto.stato === 412 && riga6?.esito === "conflitto" && Boolean(riga6?.motivo) && (await scheda("PROVA-LOTTO-B")).name === b0.name, { conflitto, riga6 })
    const pannello = await chiama(azione, { righe: [{ riga: 7, sku: "PROVA-LOTTO-B", esito: "saltato", motivo: "SKU già presente" }, { riga: 2, sku: "PROVA-LOTTO-A", esito: "errore" }] }, { id: lotto.id })
    const righe = (await servizio(container).listRigaCsvs({ lotto_id: lotto.id }, { take: null })) as any[]
    controlla("righe senza scrittura registrate dal pannello, senza coprire quelle del server", pannello.stato === 200 && righe.find((r) => r.riga === 7)?.esito === "saltato" && righe.find((r) => r.riga === 2)?.esito === "creato", righe.map((r) => [r.riga, r.esito]))
    controlla("una sola riga per numero, un solo lotto per il file", righe.length === 6 && (await servizio(container).listLottoCsvs({ impronta: file.impronta })).length === 1, righe.length)
    controlla("valori della riga aggiornata: prezzo 100→120, scorte 5→8, nota dell'anteprima", stabile(righe.find((r) => r.riga === 3)?.valori) === stabile({ campi: { price: { prima: 100, dopo: 120 } }, scorte: { prima: 5, dopo: 8 } }) && /costo non disponibile/.test(righe.find((r) => r.riga === 3)?.motivo ?? ""), righe.find((r) => r.riga === 3))

    const concluso = await chiama(azione, { concludi: true }, { id: lotto.id })
    const dopoChiuso = await chiama(salva, { product: prodotto("PROVA-LOTTO-Z", 10, 1), lotto: rif(8) })
    controlla("lotto concluso: una riga in più è rifiutata e non scrive niente", concluso.stato === 200 && dopoChiuso.stato === 400 && dopoChiuso.corpo.message === LOTTO_CHIUSO && (await quanti("PROVA-LOTTO-Z")) === 0, dopoChiuso)

    // Resoconto: completo per chi vede i margini, senza costi per chi no.
    const pieno = await chiama(dettaglio, {}, { id: lotto.id })
    const senzaMargini = await chiama(dettaglio, {}, { id: lotto.id }, { products: "manage", inventory_items: "edit" })
    const creata = pieno.corpo?.righe?.find((r: any) => r.riga === 2)
    controlla("resoconto: esito, SKU, prodotto e scheda creata", pieno.stato === 200 && creata?.esito === "creato" && creata?.prodotto_id && creata?.valori?.cost === 10, creata)
    controlla("… senza costi verso chi non vede i margini", !JSON.stringify(senzaMargini.corpo?.righe ?? []).includes('"cost"'), senzaMargini.corpo?.righe?.find((r: any) => r.riga === 2))
    const lista = await chiama(elenco)
    const voce = lista.corpo?.lotti?.find((l: any) => l.id === lotto.id)
    controlla("elenco dei lotti con i conteggi per esito", voce?.stato === "concluso" && voce?.conteggi?.creato === 3 && voce?.conteggi?.aggiornato === 1 && voce?.conteggi?.conflitto === 1 && voce?.conteggi?.saltato === 1, voce)

    // Dopo il lotto: prezzo di B cambiato di nuovo, C modificato, R riservato.
    const b1 = await scheda("PROVA-LOTTO-B")
    await chiama(salva, { modifica: { id: b1.id, sku: b1.sku, campi: { price: { prima: [120], dopo: 130 } }, movimenti: [] } })
    const c1 = await scheda("PROVA-LOTTO-C")
    await chiama(salva, { modifica: { id: c1.id, sku: c1.sku, campi: { description: { prima: [""], dopo: "Cambiata dopo il lotto" } }, movimenti: [] } })
    const r1 = await scheda("PROVA-LOTTO-R")
    const [offertaR] = await leggiOfferte(container, { product_id: r1.id })
    const inventario = container.resolve(Modules.INVENTORY)
    const [livello] = await inventario.listInventoryLevels({ inventory_item_id: offertaR.voci_magazzino[0] }, { take: 1 })
    await inventario.createReservationItems([{ inventory_item_id: offertaR.voci_magazzino[0], location_id: livello.location_id, quantity: 1, description: "prova lotti" }])

    let giri = 0, ultimo: any = null
    do { ultimo = await chiama(azione, { annulla: true }, { id: lotto.id }); giri += 1 } while (ultimo.stato === 200 && ultimo.corpo.restano > 0 && giri < 10)
    const fatte = Object.fromEntries((ultimo.corpo?.fatte ?? []).map((f: any) => [f.sku, f.annullamento]))
    controlla("annullamento eseguito", ultimo.stato === 200 && ultimo.corpo.restano === 0, ultimo)
    const b2 = await scheda("PROVA-LOTTO-B")
    controlla("B: scorte tornate a 5; prezzo cambiato dopo il lotto (130) lasciato e indicato", b2.stock === 5 && b2.price === 130 && fatte["PROVA-LOTTO-B"]?.esito === "in parte" && fatte["PROVA-LOTTO-B"]?.lasciati?.[0]?.campo === "price" && fatte["PROVA-LOTTO-B"]?.lasciati?.[0]?.motivo === "cambiato", { b2, esito: fatte["PROVA-LOTTO-B"] })
    controlla("A creato e intatto: tolto", (await quanti("PROVA-LOTTO-A")) === 0 && fatte["PROVA-LOTTO-A"]?.esito === "rimosso", fatte["PROVA-LOTTO-A"])
    controlla("C modificato dopo il lotto: resta", (await quanti("PROVA-LOTTO-C")) === 1 && fatte["PROVA-LOTTO-C"]?.motivo === "modificato", fatte["PROVA-LOTTO-C"])
    controlla("R con una riserva: resta", (await quanti("PROVA-LOTTO-R")) === 1 && fatte["PROVA-LOTTO-R"]?.motivo === "venduto", fatte["PROVA-LOTTO-R"])
    const [annullato] = (await servizio(container).listLottoCsvs({ id: lotto.id })) as any[]
    const ancora = await chiama(azione, { annulla: true }, { id: lotto.id })
    controlla("lotto annullato con chi e quando; un secondo annullamento è rifiutato", annullato.stato === "annullato" && annullato.annullato_da === utente.id && Boolean(annullato.annullato_il) && ancora.stato === 400 && ancora.corpo.message === GIA_ANNULLATO, { annullato, ancora })
    const riaperto = await chiama(apri, file)
    controlla("lo stesso file dopo l'annullamento apre un lotto nuovo", riaperto.stato === 201 && riaperto.corpo.lotto.id !== lotto.id, riaperto.corpo)

    // Profili dei fornitori: versioni che si sommano, la precedente intatta; corpi sbagliati rifiutati.
    const colonne = [
      { intestazione: "Codice", destinazione: "sku" }, { intestazione: "Descrizione articolo", destinazione: "name" },
      { intestazione: "Prezzo €", destinazione: "price", convenzione: "virgola" }, { intestazione: "Vita cm", destinazione: "custom", campo: "vita_cm", convenzione: "virgola" },
    ]
    const v1 = await chiama(salvaProfilo, { fornitore: "Pelletteria Prova Ò", colonne, separatore: ";", aggiorna: true })
    const v2 = await chiama(salvaProfilo, { fornitore: "pelletteria prova o", colonne: [...colonne, { intestazione: "Colore", destinazione: "color" }], separatore: null, aggiorna: false })
    controlla("profilo: prima versione e poi la seconda dello stesso fornitore (chiave senza accenti né maiuscole)", v1.stato === 201 && v1.corpo.profilo.versione === 1 && v2.stato === 201 && v2.corpo.profilo.versione === 2 && v1.corpo.profilo.chiave === "pelletteria-prova-o" && v2.corpo.profilo.chiave === v1.corpo.profilo.chiave, { v1: v1.corpo, v2: v2.corpo })
    const tuttiProfili = (await chiama(profili)).corpo.profili.filter((p: any) => p.chiave === "pelletteria-prova-o")
    const vecchio = tuttiProfili.find((p: any) => p.versione === 1)
    controlla("profilo: la versione 1 resta com'era (colonne, convenzioni, separatore), l'elenco mette prima la più recente", tuttiProfili.length === 2 && tuttiProfili[0].versione === 2 && vecchio?.separatore === ";" && vecchio?.aggiorna === true && vecchio?.colonne?.length === 4 && vecchio.colonne[2].convenzione === "virgola" && vecchio.colonne[3].campo === "vita_cm" && tuttiProfili[0].colonne.length === 5, tuttiProfili)
    const doppia = await chiama(salvaProfilo, { fornitore: "X", colonne: [colonne[0], { intestazione: "codice", destinazione: "name" }], separatore: null, aggiorna: false })
    const destinazioneSbagliata = await chiama(salvaProfilo, { fornitore: "X", colonne: [{ intestazione: "A", destinazione: "prezzo" }], separatore: null, aggiorna: false })
    const senzaNome = await chiama(salvaProfilo, { fornitore: "  !!  ", colonne, separatore: null, aggiorna: false })
    controlla("profilo: intestazioni ripetute, destinazioni sconosciute e nomi vuoti rifiutati", doppia.stato === 400 && destinazioneSbagliata.stato === 400 && senzaNome.stato === 400 && (await chiama(profili)).corpo.profili.every((p: any) => p.chiave !== "x" && p.chiave !== ""), { doppia: doppia.corpo, destinazioneSbagliata: destinazioneSbagliata.corpo, senzaNome: senzaNome.corpo })
  } catch (errore) {
    falliti += 1
    console.log(`NO  prova interrotta → ${(errore as Error).stack?.slice(0, 900)}`)
  }
  console.log(falliti ? `ESITO: ${falliti} controlli falliti` : "ESITO: tutti i controlli passati")
}
