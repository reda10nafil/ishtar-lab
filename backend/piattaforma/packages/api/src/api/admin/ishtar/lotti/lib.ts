import type { AuthenticatedMedusaRequest } from "@medusajs/framework/http"
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { productEditDeleteProductWorkflow } from "@mercurjs/core/workflows"
import { IMPORTAZIONI_MODULE } from "../../../../modules/importazioni"
import type ImportazioniModuleService from "../../../../modules/importazioni/service"
import { invalido } from "../../../utili"
import { inFila } from "../../carte-regalo/comune"
import { CHIAVE_CONFERME, confermeDi, DA_VERIFICARE } from "../../catalogo/comune/conferme"
import { aggiornaOfferta, leggiOfferte, rimuoviOfferte } from "../../catalogo/comune/offerte"
import { aggiornaProdotto, ATTESA_LUCCHETTO, ConflittoModifica, leggiProdotto, RifiutoScorte, schedaAttuale } from "../catalogo/aggiornamento"
import type { Modifica } from "../catalogo/schema"
import { diConferma, esitoInverse, FATTE, intatto, inverse, motivoRitiro, perVista, type Annullamento, type Esito, type ValoriAggiornamento, type ValoriConferma } from "./regole"
import type { ApriBlocco, ApriLotto, RifLotto } from "./schema"

export const LOTTO_CHIUSO = "Importazione già conclusa o annullata: ricaricare il file per importarlo di nuovo"
export const LOTTO_ASSENTE = "Importazione non trovata"
export const BLOCCO_CHIUSO = "Modifica in blocco già conclusa o annullata: ripartire dall’anteprima"
export const GIA_ANNULLATO = "Importazione già annullata"
/** Righe annullate per richiesta: il pannello ripete finché non ne restano (un lotto lungo non tiene ferma una sola richiesta). */
export const PER_RICHIESTA = 50

type Configurazione = { seller_id: string; categories: { id: string; name: string }[]; fields?: any[] }
export type Origine = "csv" | "blocco"
export type Lotto = { id: string; stato: "aperto" | "concluso" | "annullato"; impronta: string; origine?: Origine; created_at: Date | string; [k: string]: unknown }
export type Riga = { id: string; lotto_id: string; riga: number; sku: string; esito: Esito; motivo: string | null; prodotto_id: string | null; valori: any; annullamento: string | null }

export const servizio = (scope: MedusaContainer) => scope.resolve<ImportazioniModuleService>(IMPORTAZIONI_MODULE)

async function lotto(scope: MedusaContainer, id: string) {
  const [trovato] = (await servizio(scope).listLottoCsvs({ id }, { take: 1 })) as unknown as Lotto[]
  if (!trovato) throw invalido(LOTTO_ASSENTE)
  return trovato
}

export const righeDel = async (scope: MedusaContainer, id: string) =>
  ((await servizio(scope).listRigaCsvs({ lotto_id: id }, { take: null, order: { riga: "ASC" } })) as unknown as Riga[])

/**
 * Apre un lotto oppure riprende quello aperto con la stessa impronta (stesso file interrotto a metà): restituisce i
 * numeri delle righe già fatte, che il pannello salta. Sotto il lucchetto dell'impronta: due finestre con lo stesso file
 * non aprono due lotti.
 */
export async function apriLotto(req: AuthenticatedMedusaRequest, dati: ApriLotto) {
  return inFila(req, `ishtar-lotto-file:${dati.impronta}`, async () => {
    const s = servizio(req.scope)
    const [aperto] = (await s.listLottoCsvs({ impronta: dati.impronta, stato: "aperto", origine: "csv" }, { order: { created_at: "DESC" }, take: 1 })) as unknown as Lotto[]
    if (aperto) return { lotto: aperto, ripreso: true, fatte: await fatteDel(req.scope, aperto.id) }
    const [nuovo] = (await s.createLottoCsvs([{ ...dati, origine: "csv", stato: "aperto", creato_da: req.auth_context.actor_id }])) as unknown as Lotto[]
    return { lotto: nuovo, ripreso: false, fatte: [] as number[] }
  }, ATTESA_LUCCHETTO)
}

const fatteDel = async (scope: MedusaContainer, id: string) => (await righeDel(scope, id)).filter((r) => FATTE.includes(r.esito)).map((r) => r.riga)

/** Nome con cui una modifica in blocco compare dove i lotti hanno il nome del file: il pannello la descrive da `mappatura.azione`. */
export const NOME_BLOCCO = "Modifica in blocco"

/**
 * Lotto di una modifica in blocco (ticket 06, CAT-05): l'id dell'operazione, scelto dal pannello, sta al posto
 * dell'impronta del file. La stessa operazione rimandata (risposta persa) ritrova il suo lotto, se ancora aperto; una
 * modifica in blocco interrotta non si riprende ma si conclude, e le righe già scritte restano annullabili.
 */
export async function apriBlocco(req: AuthenticatedMedusaRequest, dati: ApriBlocco) {
  return inFila(req, `ishtar-lotto-file:${dati.operazione}`, async () => {
    const s = servizio(req.scope)
    const [esistente] = (await s.listLottoCsvs({ impronta: dati.operazione, origine: "blocco" }, { take: 1 })) as unknown as Lotto[]
    if (esistente && esistente.stato !== "aperto") throw invalido(BLOCCO_CHIUSO)
    if (esistente) return { lotto: esistente, ripreso: true, fatte: await fatteDel(req.scope, esistente.id) }
    const [nuovo] = (await s.createLottoCsvs([{
      origine: "blocco", nome_file: NOME_BLOCCO, peso: 0, impronta: dati.operazione, codifica: "", separatore: "",
      mappatura: { azione: dati.azione }, righe_totali: dati.righe_totali, stato: "aperto", creato_da: req.auth_context.actor_id,
    }])) as unknown as Lotto[]
    return { lotto: nuovo, ripreso: false, fatte: [] as number[] }
  }, ATTESA_LUCCHETTO)
}

/** Il salvataggio di una riga con `lotto` parte solo con un lotto aperto. */
export async function controllaAperto(scope: MedusaContainer, rif: RifLotto) {
  const l = await lotto(scope, rif.id)
  if (l.stato !== "aperto") throw invalido(LOTTO_CHIUSO)
}

/**
 * Esito di una riga. Dal salvataggio del catalogo (`dalServer`) sostituisce un errore o un conflitto di prima (riga
 * riprovata alla ripresa), mai una scrittura già registrata: i suoi valori di prima servono all'annullamento. Dal pannello
 * (invariate, saltate, errori di rete) non copre mai un esito già registrato.
 */
export async function registraRiga(scope: MedusaContainer, lottoId: string, riga: Omit<Riga, "id" | "lotto_id" | "annullamento">, dalServer: boolean) {
  const s = servizio(scope)
  const [esistente] = (await s.listRigaCsvs({ lotto_id: lottoId, riga: riga.riga }, { take: 1 })) as unknown as Riga[]
  if (esistente && (!dalServer || esistente.esito === "creato" || esistente.esito === "aggiornato")) return
  if (esistente) await s.updateRigaCsvs([{ id: esistente.id, ...riga }])
  else await s.createRigaCsvs([{ lotto_id: lottoId, ...riga }])
}

export async function registraDalPannello(scope: MedusaContainer, id: string, righe: { riga: number; sku: string; esito: Esito; motivo?: string }[]) {
  const l = await lotto(scope, id)
  if (l.stato !== "aperto") throw invalido(LOTTO_CHIUSO)
  for (const r of righe) await registraRiga(scope, id, { riga: r.riga, sku: r.sku, esito: r.esito, motivo: r.motivo ?? null, prodotto_id: null, valori: null }, false)
}

export async function concludi(scope: MedusaContainer, id: string) {
  const l = await lotto(scope, id)
  if (l.stato === "annullato") throw invalido(GIA_ANNULLATO)
  if (l.stato === "aperto") await servizio(scope).updateLottoCsvs([{ id, stato: "concluso", concluso_il: new Date() }])
}

/** Conteggi per esito di più lotti in una sola lettura. */
async function conteggi(scope: MedusaContainer, ids: string[]) {
  const per = new Map<string, Record<string, number>>()
  if (!ids.length) return per
  const pg = scope.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const { rows } = await pg.raw(
    `select lotto_id, esito, count(*)::int as n, count(*) filter (where annullamento is not null)::int as annullate
       from riga_csv where deleted_at is null and lotto_id = any(?) group by lotto_id, esito`, [ids])
  for (const r of rows as { lotto_id: string; esito: string; n: number; annullate: number }[]) {
    const c = per.get(r.lotto_id) ?? {}
    c[r.esito] = r.n
    c.annullate = (c.annullate ?? 0) + r.annullate
    per.set(r.lotto_id, c)
  }
  return per
}

/**
 * Lotti dal più recente, con i conteggi: impronta e origine del file, chi l'ha avviato (id, non l'email). Le importazioni
 * CSV e le modifiche in blocco (ticket 06) sono due elenchi distinti.
 */
export async function elencoLotti(scope: MedusaContainer, origine: Origine = "csv") {
  const lotti = (await servizio(scope).listLottoCsvs({ origine }, { order: { created_at: "DESC" }, take: 50 })) as unknown as Lotto[]
  const per = await conteggi(scope, lotti.map((l) => l.id))
  return lotti.map((l) => ({ ...l, conteggi: per.get(l.id) ?? {} }))
}

export async function dettaglioLotto(scope: MedusaContainer, id: string, conMargini: boolean) {
  const l = await lotto(scope, id)
  const righe = (await righeDel(scope, id)).map((r) => perVista({ ...r, annullamento: r.annullamento ? JSON.parse(r.annullamento) : null }, conMargini))
  return { lotto: l, righe }
}

/** Il prodotto ha vendite o riserve? Allora non si toglie, anche se i suoi valori sono quelli del lotto. */
async function venditeORiserve(scope: MedusaContainer, prodotto: string, voci: string[]) {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "order_line_item", fields: ["id"], filters: { product_id: prodotto }, pagination: { take: 1 } })
  if (data.length) return true
  if (!voci.length) return false
  const riserve = await scope.resolve(Modules.INVENTORY).listReservationItems({ inventory_item_id: voci }, { take: 1 })
  return riserve.length > 0
}

async function annullaAggiornamento(req: AuthenticatedMedusaRequest, config: Configurazione, r: Riga): Promise<Annullamento> {
  const { passi, senza } = inverse((r.valori ?? { campi: {} }) as ValoriAggiornamento)
  const ripristinati: string[] = [], lasciati = senza.map((campo) => ({ campo, motivo: "senza-prima" }))
  for (const passo of passi) {
    const m: Modifica = { id: r.prodotto_id!, sku: r.sku, campi: passo.campi ?? {}, movimenti: [] }
    // Id del conteggio fisso per riga: ripetere l'annullamento non conta due volte.
    if (passo.conteggio) m.conteggio = { id: `annulla_${r.id}`.slice(0, 80), prima: [passo.conteggio.prima], dopo: passo.conteggio.dopo }
    try {
      await aggiornaProdotto(req, config, m)
      ripristinati.push(passo.campo)
    } catch (errore) {
      const messaggio = (errore as Error).message
      const motivo = errore instanceof ConflittoModifica ? "cambiato" : errore instanceof RifiutoScorte ? "scorte" : messaggio === "Prodotto Ishtar non trovato" ? "assente" : messaggio === DA_VERIFICARE ? "da-verificare" : "errore"
      lasciati.push({ campo: passo.campo, motivo })
    }
  }
  return esitoInverse(ripristinati, lasciati)
}

/**
 * Conferma in blocco (ticket 06): si ritira rimettendo le conferme di prima, sotto il lucchetto del prodotto, solo se sono
 * ancora quelle scritte dal lotto e il prodotto non è stato pubblicato dopo (regole.ts, `motivoRitiro`).
 */
async function annullaConferma(req: AuthenticatedMedusaRequest, config: Configurazione, r: Riga & { valori: ValoriConferma }): Promise<Annullamento> {
  const id = r.prodotto_id
  if (!id) return { esito: "lasciata", motivo: "assente" }
  return inFila(req, `ishtar-prodotto:${id}`, async (): Promise<Annullamento> => {
    let letto: Awaited<ReturnType<typeof leggiProdotto>>
    try {
      letto = await leggiProdotto(req, config, id)
    } catch {
      return { esito: "lasciata", motivo: "assente" }
    }
    const motivo = motivoRitiro(confermeDi(letto.offerta.metadata), r.valori, String(letto.prodotto.status))
    if (motivo) return { esito: "lasciata", motivo }
    // I metadati dell'offerta si uniscono al primo livello: si riscrive solo la chiave delle conferme.
    await aggiornaOfferta(req.scope, letto.offerta, { metadata: { [CHIAVE_CONFERME]: r.valori.conferma.prima } }, req.auth_context.actor_id)
    return { esito: "ripristinata", ripristinati: ["conferma"], lasciati: [] }
  }, ATTESA_LUCCHETTO)
}

/** Un prodotto creato dal lotto si toglie solo se è ancora come il lotto l'ha creato, senza vendite né riserve. */
async function annullaCreazione(req: AuthenticatedMedusaRequest, config: Configurazione, r: Riga): Promise<Annullamento> {
  const id = r.prodotto_id
  if (!id) return { esito: "lasciata", motivo: "assente" }
  return inFila(req, `ishtar-prodotto:${id}`, async (): Promise<Annullamento> => {
    const attuale = await schedaAttuale(req, config, id)
    if (!attuale) return { esito: "lasciata", motivo: "assente" }
    if (!r.valori || !intatto(r.valori, attuale)) return { esito: "lasciata", motivo: "modificato" }
    const offerte = await leggiOfferte(req.scope, { product_id: id })
    if (await venditeORiserve(req.scope, id, [...new Set(offerte.flatMap((o) => o.voci_magazzino))])) return { esito: "lasciata", motivo: "venduto" }
    await rimuoviOfferte(req.scope, offerte)
    await productEditDeleteProductWorkflow(req.scope).run({ input: { product_id: id, created_by: req.auth_context.actor_id, auto_confirm: true } })
    return { esito: "rimosso" }
  }, ATTESA_LUCCHETTO)
}

/**
 * Annullamento di un lotto, dall'ultima riga alla prima: si ripristinano solo i valori che hanno ancora quello scritto
 * dal lotto (un aggiornamento successivo resta ed è indicato), si tolgono i prodotti creati rimasti intatti. A pezzi di
 * `PER_RICHIESTA` righe: il lotto diventa «annullato» alla prima richiesta (niente più righe nuove) e il pannello ripete
 * finché `restano` è zero; una richiesta interrotta riprende dalle righe senza esito di annullamento.
 */
export async function annullaLotto(req: AuthenticatedMedusaRequest, config: Configurazione, id: string) {
  return inFila(req, `ishtar-lotto:${id}`, async () => {
    const s = servizio(req.scope)
    const l = await lotto(req.scope, id)
    const daFare = (await righeDel(req.scope, id)).filter((r) => (r.esito === "aggiornato" || r.esito === "creato") && r.annullamento === null).sort((a, b) => b.riga - a.riga)
    if (l.stato === "annullato" && !daFare.length) throw invalido(GIA_ANNULLATO)
    if (l.stato !== "annullato") await s.updateLottoCsvs([{ id, stato: "annullato", annullato_il: new Date(), annullato_da: req.auth_context.actor_id }])
    const fatte: { riga: number; sku: string; annullamento: Annullamento }[] = []
    for (const r of daFare.slice(0, PER_RICHIESTA)) {
      const esito = r.esito === "creato" ? await annullaCreazione(req, config, r)
        : diConferma(r.valori) ? await annullaConferma(req, config, r as Riga & { valori: ValoriConferma }) : await annullaAggiornamento(req, config, r)
      await s.updateRigaCsvs([{ id: r.id, annullamento: JSON.stringify(esito) }])
      fatte.push({ riga: r.riga, sku: r.sku, annullamento: esito })
    }
    return { fatte, restano: Math.max(0, daFare.length - PER_RICHIESTA) }
  }, ATTESA_LUCCHETTO)
}
