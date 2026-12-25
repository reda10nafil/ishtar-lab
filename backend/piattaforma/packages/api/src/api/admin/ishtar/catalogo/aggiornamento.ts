import type { AuthenticatedMedusaRequest } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { aggiornaProdottoCatalogoWorkflow, esegui, type InputModifica } from "../../../../workflows/catalogo/salvataggio-prodotto"
import { invalido } from "../../../utili"
import { chi, inFila } from "../../carte-regalo/comune"
import { SalvataggioAMeta } from "../../catalogo/comune/creazione"
import { CHIAVE_CONFERME, confermeDi, dimostrativo, nuoveConferme } from "../../catalogo/comune/dimostrativi"
import { aggiornaOfferta, depositoEsistente, leggiOfferte, prezziAggiornati } from "../../catalogo/comune/offerte"
import { vedeMargini } from "../../catalogo/comune/permessi"
import { destinazioneScorte, messaggioConflitto, preparaModifica, type Conflitto } from "./salvataggio"
import type { Conferma, Modifica } from "./schema"
import { vistaProdotto, type Nomi } from "./vista"

/** Attesa massima dei lucchetti: i salvataggi dello stesso prodotto passano uno alla volta. */
export const ATTESA_LUCCHETTO = 30

export const CAMPI_PRODOTTO = ["id", "title", "description", "status", "material", "categories.id", "categories.name", "metadata", "images.url", "variants.id", "variants.sku"]

const oggetto = (v: unknown): v is Record<string, any> => Boolean(v) && typeof v === "object" && !Array.isArray(v)

type Configurazione = { seller_id: string; categories: { id: string; name: string }[]; fields?: any[] }

/** Un campo è cambiato altrove: la modifica non è stata salvata (risposta 412 con i valori attuali). */
export class ConflittoModifica extends Error {
  constructor(public conflitti: Conflitto[], messaggio: string) {
    super(messaggio)
    this.name = "ConflittoModifica"
  }
}

/**
 * Scorte rifiutate (più depositi, sotto zero, nessuna voce di magazzino): 400 con il codice «scorte», così il pannello
 * toglie dalla coda solo le variazioni e salva comunque prezzo, stato e gli altri campi della stessa modifica.
 */
export class RifiutoScorte extends Error {
  constructor(messaggio: string) {
    super(messaggio)
    this.name = "RifiutoScorte"
  }
}

const nomiCategorie = (config: Configurazione) => (config.categories ?? []).map((c) => c.name)

/** Email di chi ha confermato gli importi di queste offerte (nelle conferme c'è l'id dell'utente). */
export async function nomiConferme(req: AuthenticatedMedusaRequest, offerte: { metadata?: Record<string, unknown> | null }[]): Promise<Nomi> {
  const ids = [...new Set(offerte.flatMap((o) => { const c = confermeDi(o.metadata); return [c.prezzo?.da, c.costo?.da] }).filter((id): id is string => Boolean(id)))]
  if (!ids.length) return new Map()
  const { data } = await req.scope.resolve(ContainerRegistrationKeys.QUERY).graph({ entity: "user", fields: ["id", "email"], filters: { id: ids } })
  return new Map((data as { id: string; email: string }[]).map((u) => [u.id, u.email]))
}

/** Prodotto, prima variante e offerta di Ishtar Lab, letti dal database (usato anche dall'annullamento dei lotti). */
export async function leggiProdotto(req: AuthenticatedMedusaRequest, config: Configurazione, id: string) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "product", fields: CAMPI_PRODOTTO, filters: { id } })
  const prodotto = data[0] as any
  if (!prodotto || !oggetto(prodotto.metadata?.ishtar_v1)) throw invalido("Prodotto Ishtar non trovato")
  const variante = prodotto.variants?.[0]
  const offerte = variante ? await leggiOfferte(req.scope, { variant_id: variante.id, seller_id: config.seller_id }) : []
  if (offerte.length !== 1) throw invalido("Offerta prodotto non univoca")
  return { prodotto, variante, offerta: offerte[0] }
}

/**
 * Scheda di un prodotto del catalogo così come il server la legge ora, con il costo (serve a chi ha già il permesso sui
 * margini: lotti CSV, annullamento); null se il prodotto non c'è più.
 */
export async function schedaAttuale(req: AuthenticatedMedusaRequest, config: Configurazione, id: string) {
  try {
    const { prodotto, offerta } = await leggiProdotto(req, config, id)
    return vistaProdotto(prodotto, offerta, true, nomiCategorie(config))
  } catch {
    return null
  }
}

/** L'errore esce dal workflow serializzato (serializeError di Medusa): si riconosce dal nome. */
function tradotto(errore: any, config: Configurazione) {
  if (errore?.name === "ConflittoScorte") {
    const conflitti: Conflitto[] = [{ campo: errore.campo, attuale: errore.attuale, tuo: errore.tuo ?? null }]
    return new ConflittoModifica(conflitti, messaggioConflitto(conflitti, config.fields ?? []))
  }
  if (errore?.name === "ScorteNonValide") return new RifiutoScorte(String(errore.message))
  return errore
}

/**
 * Modifica dal pannello sotto il lucchetto del prodotto: si rilegge il prodotto, si scrive solo ciò che è cambiato e
 * solo se il valore attuale è quello da cui il pannello è partito; scorte come variazioni o conteggio, firmate con l'email
 * di chi salva. Restituisce la scheda aggiornata, con cui il pannello riallinea la propria copia.
 */
export async function aggiornaProdotto(req: AuthenticatedMedusaRequest, config: Configurazione, m: Modifica) {
  return inFila(req, `ishtar-prodotto:${m.id}`, async () => {
    const { prodotto, variante, offerta } = await leggiProdotto(req, config, m.id)
    if (variante.sku !== m.sku) throw invalido("Il codice SKU identifica il prodotto: crearne uno nuovo per un altro articolo")
    // Confronto con il costo sempre presente: la rotta di scrittura richiede già il permesso sui margini.
    const attuale = vistaProdotto(prodotto, offerta, true, nomiCategorie(config))
    const catalogo = nomiCategorie(config)
    const piano = preparaModifica(attuale, m.campi, config, offerta, m.id, {
      salvata: prodotto.metadata.ishtar_v1,
      categorieDaTenere: (prodotto.categories ?? []).filter((c: any) => c?.id && !catalogo.includes(c.name)).map((c: any) => c.id),
    })
    if (piano.conflitti.length) throw new ConflittoModifica(piano.conflitti, messaggioConflitto(piano.conflitti, config.fields ?? []))
    let destinazione: ReturnType<typeof destinazioneScorte> | null = null
    try {
      if (m.movimenti.length || m.conteggio) destinazione = destinazioneScorte(offerta)
    } catch (errore) {
      throw new RifiutoScorte((errore as Error).message)
    }
    const voci = offerta.voci_magazzino
    const soglia = piano.soglia ?? null
    if (soglia !== null && !voci.length) throw invalido("Articolo senza voce di magazzino: punto di riordino non salvato")
    const firma = destinazione ? await chi(req) : ""
    const salva = async () => {
      // Voce senza livello: deposito dell'azienda, letto qui dentro (con il lucchetto del deposito se va creato).
      const dove = destinazione && !destinazione.deposito ? await depositoEsistente(req.scope, config.seller_id) : null
      const input: InputModifica = {
        id: m.id,
        prodotto: piano.prodotto ?? null,
        scorte: destinazione
          ? { voce: destinazione.voce, deposito: destinazione.deposito ?? dove?.deposito ?? null, azienda: config.seller_id, nome_deposito: dove?.nome_deposito ?? "",
            movimenti: m.movimenti, conteggio: m.conteggio, chi: firma, quando: new Date().toISOString() }
          : null,
        offerta: piano.offerta
          ? { id: offerta.id, ...(piano.offerta.prezzo !== undefined ? { prices: prezziAggiornati(offerta, piano.offerta.prezzo) } : {}), ...(piano.offerta.metadata ? { metadata: piano.offerta.metadata } : {}) }
          : null,
        soglia: soglia === null ? null : { voci, valore: soglia },
        updated_by: req.auth_context.actor_id,
      }
      // Invio ripetuto di una modifica già salvata, o niente di cambiato: nessuna scrittura.
      if (!input.prodotto && !input.scorte && !input.offerta && !input.soglia) return
      const esito = await esegui(aggiornaProdottoCatalogoWorkflow, req.scope, input)
      if (esito.esito === "annullato") throw tradotto(esito.errore, config)
      if (esito.esito === "a-meta") throw new SalvataggioAMeta(esito.transazione, esito.errore)
    }
    // Deposito da creare (azienda che ancora non ne ha uno): stesso lucchetto di creaProdotto e nuova lettura dentro.
    const senzaDeposito = Boolean(destinazione && !destinazione.deposito && !(await depositoEsistente(req.scope, config.seller_id)).deposito)
    await (senzaDeposito ? inFila(req, `deposito:${config.seller_id}`, salva, ATTESA_LUCCHETTO) : salva())
    const dopo = await leggiProdotto(req, config, m.id)
    return vistaProdotto(dopo.prodotto, dopo.offerta, vedeMargini(req), catalogo, await nomiConferme(req, [dopo.offerta]))
  }, ATTESA_LUCCHETTO)
}

const centesimi = (v: number) => Math.round(v * 100)
const stessoImporto = (a: number | null | undefined, b: number | null | undefined) =>
  (a === null || a === undefined) && (b === null || b === undefined) ? true : typeof a === "number" && typeof b === "number" && centesimi(a) === centesimi(b)
const euro = (v: number | null | undefined) => (typeof v === "number" ? `${v.toFixed(2).replace(".", ",")} €` : "vuoto")

/**
 * Verifica di un prodotto dimostrativo (CAT-06, FIN-01): si confermano gli importi che la persona ha visto. Sotto il
 * lucchetto del prodotto, come le modifiche: se intanto prezzo o costo sono cambiati non si conferma niente (412). Il
 * segno «dati dimostrativi» resta, come origine del dato; la conferma vale finché gli importi restano quelli.
 * Restituisce anche le conferme di prima e di dopo e lo stato del prodotto: una conferma in blocco le registra nel lotto
 * (ticket 06), perché l'annullamento possa ritirarla.
 */
export async function confermaImporti(req: AuthenticatedMedusaRequest, config: Configurazione, c: Conferma) {
  return inFila(req, `ishtar-prodotto:${c.id}`, async () => {
    const { prodotto, variante, offerta } = await leggiProdotto(req, config, c.id)
    if (variante.sku !== c.sku) throw invalido("Il codice SKU identifica il prodotto: crearne uno nuovo per un altro articolo")
    if (!dimostrativo(prodotto.metadata)) throw invalido("Prodotto senza dati dimostrativi: non c'è niente da confermare")
    if (offerta.prezzo === null) throw invalido("Prodotto senza prezzo: scriverlo prima di confermarlo")
    const conflitti: Conflitto[] = []
    if (!stessoImporto(offerta.prezzo, c.prezzo)) conflitti.push({ campo: "price", attuale: offerta.prezzo, tuo: c.prezzo })
    if (c.costo !== undefined && !stessoImporto(offerta.prezzo_cessione, c.costo)) conflitti.push({ campo: "cost", attuale: offerta.prezzo_cessione, tuo: c.costo })
    if (conflitti.length) {
      const [primo] = conflitti
      const cosa = primo.campo === "price" ? "il prezzo" : "il costo"
      throw new ConflittoModifica(conflitti, `Conferma non registrata: ${cosa} è stato cambiato altrove (ora ${euro(primo.attuale as number | null)}). Ricontrollarlo prima di confermare.`)
    }
    const prima = confermeDi(offerta.metadata)
    const conferme = nuoveConferme(
      prima,
      { prezzo: offerta.prezzo, costo: c.costo === undefined ? null : offerta.prezzo_cessione },
      req.auth_context.actor_id,
      new Date().toISOString()
    )
    // Medusa unisce i metadati dell'offerta al primo livello: si scrive solo la chiave delle conferme.
    await aggiornaOfferta(req.scope, offerta, { metadata: { [CHIAVE_CONFERME]: conferme } }, req.auth_context.actor_id)
    const dopo = await leggiProdotto(req, config, c.id)
    const product = vistaProdotto(dopo.prodotto, dopo.offerta, vedeMargini(req), nomiCategorie(config), await nomiConferme(req, [dopo.offerta]))
    return { product, prima, dopo: confermeDi(dopo.offerta.metadata), stato: String(prodotto.status) }
  }, ATTESA_LUCCHETTO)
}
