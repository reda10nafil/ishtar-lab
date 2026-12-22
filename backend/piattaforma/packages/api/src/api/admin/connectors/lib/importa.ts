import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { createCustomersWorkflow } from "@medusajs/medusa/core-flows"
import { CONNECTORS_MODULE } from "../../../../modules/connectors"
import type ConnectorsModuleService from "../../../../modules/connectors/service"
import { IMPORTAZIONI_MODULE } from "../../../../modules/importazioni"
import type ImportazioniModuleService from "../../../../modules/importazioni/service"
import { chiaveCollegamento, daApplicare, preparaVoci, riepiloga, type StatoIshtar, type Voce, type VoceCliente, type VoceOrdine, type VoceProdotto } from "../../../../modules/importazioni/confronto"
import { sorgentePersonalizzata } from "../../../../modules/importazioni/sorgenti/personalizzata"
import { sorgenteShopify } from "../../../../modules/importazioni/sorgenti/shopify"
import { sorgenteWooCommerce } from "../../../../modules/importazioni/sorgenti/woocommerce"
import { ErroreSorgente, TIPI_IMPORT, type DatiEsterni, type Sorgente, type TipoImport } from "../../../../modules/importazioni/tipi"
import { creaProdotto } from "../../catalogo/comune/creazione"
import { leggiOfferte } from "../../catalogo/comune/offerte"
import { CAMPI_PRODOTTO } from "../../ishtar/catalogo/aggiornamento"
import { catalogoIshtar, metadatiIshtar } from "../../ishtar/catalogo/vista"

export const SERVIZI_IMPORT = ["shopify", "woocommerce", "api_personalizzata"] as const
const DURATA_ANTEPRIMA_MS = 60 * 60 * 1000
/** Elementi letti per tipo in un'anteprima: oltre si avvisa e si importa a più riprese. */
export const LIMITE_PREDEFINITO = 250
export const LIMITE_MASSIMO = 1000
/** Voci applicate per chiamata: il ponte del pannello attende al massimo 180 secondi. */
const VOCI_PER_PASSO = 20
const TEMPO_PASSO_MS = 60_000
/** Esempi per tipo restituiti all'anteprima. */
const ESEMPI = 50

type Ambito = { scope: MedusaContainer; autore: string }

const connettori = (scope: MedusaContainer) => scope.resolve<ConnectorsModuleService>(CONNECTORS_MODULE)
const importazioni = (scope: MedusaContainer) => scope.resolve<ImportazioniModuleService>(IMPORTAZIONI_MODULE)

export function servizioImport(id: string): (typeof SERVIZI_IMPORT)[number] {
  if (!(SERVIZI_IMPORT as readonly string[]).includes(id)) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Questo connettore non importa dati")
  return id as (typeof SERVIZI_IMPORT)[number]
}

/** Sorgente pronta per leggere: credenziali dal servizio dei connettori, token rinnovato se serve. */
export async function sorgentePer(scope: MedusaContainer, id: string): Promise<Sorgente & { campione?: (t: TipoImport) => Promise<string[]> }> {
  const servizio = servizioImport(id)
  const { valori, token } = await connettori(scope).accessoPerImport(servizio)
  if (servizio === "shopify") {
    if (!token?.access_token) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Collega di nuovo Shopify")
    return sorgenteShopify({ shop: valori.shop, token: token.access_token })
  }
  if (servizio === "woocommerce") return sorgenteWooCommerce(valori as any)
  return sorgentePersonalizzata(valori)
}

/** Configurazione del catalogo Ishtar (azienda e categorie), come nella rotta del catalogo. */
async function configurazioneCatalogo(scope: MedusaContainer) {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "store", fields: ["id", "metadata"], pagination: { take: 1 } })
  const config = (data[0] as any)?.metadata?.ishtar_catalog
  if (!config?.seller_id) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Inizializzare il catalogo Ishtar Lab prima dell'import")
  return config as { seller_id: string; categories: { id: string; name: string }[] }
}

/** Stato di Ishtar Lab da confrontare: catalogo del pannello, clienti e legami già salvati per questa fonte. */
async function statoIshtar(scope: MedusaContainer, fonte: string): Promise<StatoIshtar> {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const config = await configurazioneCatalogo(scope)
  const categorie = (config.categories ?? []).map((c) => c.name)
  const { data: prodotti } = await query.graph({ entity: "product", fields: CAMPI_PRODOTTO, pagination: { take: 10000 } })
  const offerte = await leggiOfferte(scope, { seller_id: config.seller_id })
  const catalogo = catalogoIshtar(prodotti as any[], offerte as any[], false, categorie) as any[]
  const { data: clienti } = await query.graph({ entity: "customer", fields: ["id", "email"], pagination: { take: 100000 } })
  const collegamenti = await importazioni(scope).listLegames({ fonte })
  return {
    collegamenti: new Map(collegamenti.map((c) => [chiaveCollegamento(c.tipo as any, c.id_esterno), c.id_ishtar])),
    prodotti: catalogo.map((p) => ({ id: p.id, sku: p.sku ?? "", nome: p.name ?? "", prezzo: Number(p.price ?? 0), scorte: Number(p.stock ?? 0) })),
    clienti: (clienti as any[]).map((c) => ({ id: c.id, email: c.email ?? null })),
    categorie,
  }
}

/** Voci per l'interfaccia: i primi esempi di ogni tipo, senza telefoni (non servono per decidere). */
function esempi(voci: Voce[]) {
  const perTipo: Record<string, unknown[]> = {}
  for (const v of voci) {
    const elenco = (perTipo[v.tipo] ??= [])
    if (elenco.length >= ESEMPI) continue
    if (v.tipo === "clienti") {
      const { telefono: _t, ...resto } = v
      elenco.push(resto)
    } else if (v.tipo === "prodotti") {
      const { descrizione: _d, ...resto } = v
      elenco.push({ ...resto, foto: v.foto.slice(0, 1) })
    } else elenco.push({ ...v, righe: v.righe.slice(0, 5) })
  }
  return perTipo
}

/**
 * Legge dal negozio, confronta con Ishtar e salva un lotto in anteprima. Non scrive nulla nei dati di Ishtar.
 * `iniettata`: sorgente finta per test e prove locali (le rotte HTTP non la passano mai).
 */
export async function anteprima(scope: MedusaContainer, id: string, tipiRichiesti: TipoImport[], limite = LIMITE_PREDEFINITO, iniettata?: Sorgente & { campione?: (t: TipoImport) => Promise<string[]> }) {
  const servizio = servizioImport(id)
  const tipi = TIPI_IMPORT.filter((t) => tipiRichiesti.includes(t))
  if (!tipi.length) throw new MedusaError(MedusaError.Types.INVALID_DATA, "Scegli cosa importare: prodotti, clienti o ordini")
  const massimo = Math.min(Math.max(1, Math.trunc(limite)), LIMITE_MASSIMO)
  const sorgente = iniettata ?? (await sorgentePer(scope, servizio))
  const dati: Partial<DatiEsterni> = {}
  const avvisi: string[] = []
  const troncati: TipoImport[] = []
  const campiTrovati: Partial<Record<TipoImport, string[]>> = {}
  let letti = 0
  for (const tipo of tipi) {
    try {
      const esito = await sorgente[tipo](massimo)
      ;(dati as any)[tipo] = esito.elementi
      avvisi.push(...esito.avvisi)
      if (esito.troncato) troncati.push(tipo)
      letti += 1
      if (sorgente.campione && esito.elementi.length === 0) campiTrovati[tipo] = await sorgente.campione(tipo).catch(() => [])
    } catch (errore) {
      if (!(errore instanceof ErroreSorgente)) throw errore
      avvisi.push(`${tipo}: ${errore.message}`)
    }
  }
  if (!letti) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, avvisi[0] ?? "Il negozio non ha risposto")
  if (servizio === "shopify" && dati.clienti?.length && dati.clienti.every((c) => !c.email)) {
    avvisi.push("Shopify non ha mandato le email dei clienti: nell'app abilita i dati protetti dei clienti (nome, email, telefono)")
  }
  if (sorgente.campione) {
    for (const tipo of tipi) if (!campiTrovati[tipo] && (dati as any)[tipo]?.length) campiTrovati[tipo] = await sorgente.campione(tipo).catch(() => [])
  }
  const stato = await statoIshtar(scope, sorgente.fonte)
  const voci = preparaVoci(dati, sorgente.fonte, stato)
  const riepilogo = riepiloga(voci, tipi, avvisi, troncati)
  const servizioImportazioni = importazioni(scope)
  // Anteprime vecchie: si tolgono le voci, che contengono anche dati dei clienti.
  const vecchie = await servizioImportazioni.listLottoImportaziones({ stato: ["anteprima", "in_corso"], scade_il: { $lt: new Date() } })
  for (const v of vecchie) await servizioImportazioni.updateLottoImportaziones({ id: v.id, stato: "scaduto", voci: { elenco: [] } })
  const lotto = await servizioImportazioni.createLottoImportaziones({
    provider: servizio,
    fonte: sorgente.fonte,
    stato: "anteprima",
    voci: { elenco: voci },
    riepilogo: riepilogo as any,
    posizione: 0,
    scade_il: new Date(Date.now() + DURATA_ANTEPRIMA_MS),
  })
  return { lotto: lotto.id, fonte: sorgente.fonte, riepilogo, esempi: esempi(voci), categorie: stato.categorie, campi_trovati: campiTrovati }
}

type Esiti = { creati: number; collegati: number; saltati: number; errori: string[] }

async function salvaCollegamento(scope: MedusaContainer, fonte: string, tipo: "variante" | "cliente" | "ordine", idEsterno: string, idIshtar: string) {
  const servizio = importazioni(scope)
  const [esistente] = await servizio.listLegames({ fonte, tipo, id_esterno: idEsterno })
  if (esistente) await servizio.updateLegames({ id: esistente.id, id_ishtar: idIshtar, ultimo_sync: new Date() })
  else await servizio.createLegames({ fonte, tipo, id_esterno: idEsterno, id_ishtar: idIshtar, ultimo_sync: new Date() })
}

/**
 * Id Ishtar già legato a questo record esterno, se esiste ancora. Un legame verso un record cancellato da Ishtar non
 * conta: il record si crea di nuovo e il legame si aggiorna.
 */
async function giaCollegato(scope: MedusaContainer, fonte: string, tipo: "variante" | "cliente" | "ordine", idEsterno: string) {
  const [legame] = await importazioni(scope).listLegames({ fonte, tipo, id_esterno: idEsterno })
  if (!legame) return null
  if (tipo === "ordine") {
    const [ordine] = await importazioni(scope).listOrdineImports({ id: legame.id_ishtar })
    return ordine ? legame.id_ishtar : null
  }
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: tipo === "variante" ? "product" : "customer", fields: ["id"], filters: { id: legame.id_ishtar } })
  return (data as any[]).length ? legame.id_ishtar : null
}

async function applicaProdotto(ambito: Ambito, fonte: string, v: VoceProdotto, config: Awaited<ReturnType<typeof configurazioneCatalogo>>, predefinita: string | null, esiti: Esiti) {
  if (await giaCollegato(ambito.scope, fonte, "variante", v.id_esterno)) return void esiti.saltati++
  if (v.azione === "collega" && v.id_ishtar) {
    await salvaCollegamento(ambito.scope, fonte, "variante", v.id_esterno, v.id_ishtar)
    return void esiti.collegati++
  }
  const nome = v.categoria ?? predefinita
  const categoria = config.categories.find((c) => c.name === nome)
  if (!categoria) {
    esiti.saltati++
    if (esiti.errori.length < 50) esiti.errori.push(`«${v.nome}»: scegli una categoria per i prodotti senza categoria`)
    return
  }
  const id = await creaProdotto(ambito.scope, {
    scheda: { titolo: v.nome, descrizione: v.descrizione || null, categoria_id: categoria.id, foto: v.foto.map((url) => ({ url })), genere: null },
    varianti: [{ titolo: [v.taglia, v.colore].filter(Boolean).join(" · ") || "Unica", sku: v.sku, quantita: v.scorte ?? 0 }],
    stato: "draft",
    aziendaId: config.seller_id,
    autore: ambito.autore,
    firma: ambito.autore,
    prezzoVendita: v.prezzo,
    legaSubito: true,
    metadatiExtra: {
      ishtar_v1: metadatiIshtar({ category: categoria.name, gender: "", size: v.taglia, color: v.colore, material: "", demo: false, status: "draft", custom: {} }),
      genere: "",
      origine_esterna: { fonte, id_prodotto: v.gruppo, id_variante: v.id_esterno, sku_generato: v.sku_generato, importato_il: new Date().toISOString() },
    },
  })
  await salvaCollegamento(ambito.scope, fonte, "variante", v.id_esterno, id)
  esiti.creati++
}

async function applicaCliente(ambito: Ambito, fonte: string, v: VoceCliente, esiti: Esiti) {
  if (await giaCollegato(ambito.scope, fonte, "cliente", v.id_esterno)) return void esiti.saltati++
  const query = ambito.scope.resolve(ContainerRegistrationKeys.QUERY)
  // Il cliente può essere stato creato nel frattempo (dal pannello o da un altro import): si collega invece di duplicarlo.
  const { data } = await query.graph({ entity: "customer", fields: ["id"], filters: { email: v.email ?? "" } })
  const esistente = (data as any[])[0]?.id ?? (v.azione === "collega" ? v.id_ishtar : null)
  if (esistente) {
    await salvaCollegamento(ambito.scope, fonte, "cliente", v.id_esterno, esistente)
    return void esiti.collegati++
  }
  const { result } = await createCustomersWorkflow(ambito.scope).run({
    input: {
      customersData: [
        {
          email: v.email!,
          first_name: v.nome || null,
          last_name: v.cognome || null,
          phone: v.telefono || null,
          created_by: ambito.autore,
          // Nessun consenso marketing importato: la newsletter resta spenta (quindi niente email di benvenuto).
          metadata: {
            newsletter: false,
            newsletter_data: null,
            rivenditore: false,
            note: null,
            origine_esterna: { fonte, id_esterno: v.id_esterno, newsletter_fonte: v.newsletter, importato_il: new Date().toISOString() },
          },
        },
      ],
    },
  })
  await salvaCollegamento(ambito.scope, fonte, "cliente", v.id_esterno, result[0].id)
  esiti.creati++
}

async function applicaOrdine(ambito: Ambito, fonte: string, v: VoceOrdine, esiti: Esiti) {
  if (await giaCollegato(ambito.scope, fonte, "ordine", v.id_esterno)) return void esiti.saltati++
  const servizio = importazioni(ambito.scope)
  const query = ambito.scope.resolve(ContainerRegistrationKeys.QUERY)
  let clienteId = v.cliente_esterno ? await giaCollegato(ambito.scope, fonte, "cliente", v.cliente_esterno) : null
  if (!clienteId && v.email) {
    const { data } = await query.graph({ entity: "customer", fields: ["id"], filters: { email: v.email } })
    clienteId = (data as any[])[0]?.id ?? null
  }
  const data = v.data && !Number.isNaN(Date.parse(v.data)) ? new Date(v.data) : null
  const [esistente] = await servizio.listOrdineImports({ fonte, id_esterno: v.id_esterno })
  const ordine =
    esistente ??
    (await servizio.createOrdineImports({
      fonte,
      id_esterno: v.id_esterno,
      numero: v.numero,
      data,
      stato: v.stato,
      valuta: v.valuta,
      totale: v.totale,
      email: v.email,
      cliente_id: clienteId,
      righe: { elenco: v.righe },
    }))
  await salvaCollegamento(ambito.scope, fonte, "ordine", v.id_esterno, ordine.id)
  esiti.creati++
}

/**
 * Applica un pezzo del lotto (al massimo VOCI_PER_PASSO voci o un minuto) e dice quante ne restano: il pannello richiama
 * finché `restanti` è 0. Rifare lo stesso lotto o un lotto nuovo non crea doppioni: ogni voce controlla prima il legame.
 */
export async function applica(ambito: Ambito, id: string, lottoId: string, categoriaPredefinita: string | null) {
  const servizio = servizioImport(id)
  const servizioImportazioni = importazioni(ambito.scope)
  const [lotto] = await servizioImportazioni.listLottoImportaziones({ id: lottoId, provider: servizio })
  if (!lotto) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Anteprima non trovata: preparane una nuova")
  if (lotto.stato === "completato") return { restanti: 0, riepilogo: lotto.riepilogo }
  if (lotto.stato === "scaduto" || new Date(lotto.scade_il).getTime() < Date.now()) {
    await servizioImportazioni.updateLottoImportaziones({ id: lotto.id, stato: "scaduto", voci: { elenco: [] } })
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Anteprima scaduta: preparane una nuova")
  }
  const config = await configurazioneCatalogo(ambito.scope)
  if (categoriaPredefinita && !config.categories.some((c) => c.name === categoriaPredefinita)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Categoria non presente nel catalogo")
  }
  const voci = ((lotto.voci as any)?.elenco ?? []) as Voce[]
  const precedenti = ((lotto.riepilogo as any)?.esiti ?? { creati: 0, collegati: 0, saltati: 0, errori: [] }) as Esiti
  const esiti: Esiti = { ...precedenti, errori: [...precedenti.errori] }
  const inizio = Date.now()
  let posizione = lotto.posizione ?? 0
  let fatti = 0
  while (posizione < voci.length && fatti < VOCI_PER_PASSO && Date.now() - inizio < TEMPO_PASSO_MS) {
    const voce = voci[posizione]
    posizione += 1
    if (!daApplicare(voce)) continue
    fatti += 1
    try {
      if (voce.tipo === "prodotti") await applicaProdotto(ambito, lotto.fonte, voce, config, categoriaPredefinita, esiti)
      else if (voce.tipo === "clienti") await applicaCliente(ambito, lotto.fonte, voce, esiti)
      else await applicaOrdine(ambito, lotto.fonte, voce, esiti)
    } catch (errore) {
      esiti.saltati++
      const nome = voce.tipo === "prodotti" ? `«${voce.nome}»` : voce.tipo === "ordini" ? `Ordine ${voce.numero}` : `Cliente ${posizione}`
      const motivo = errore instanceof MedusaError ? errore.message : "non salvato"
      if (esiti.errori.length < 50) esiti.errori.push(`${nome}: ${motivo}`)
    }
  }
  const restanti = voci.slice(posizione).filter(daApplicare).length
  const finito = restanti === 0
  const riepilogo = { ...(lotto.riepilogo as object), esiti }
  await servizioImportazioni.updateLottoImportaziones({
    id: lotto.id,
    stato: finito ? "completato" : "in_corso",
    posizione: finito ? voci.length : posizione,
    riepilogo: riepilogo as any,
    // A import concluso restano solo i conteggi: le voci contenevano anche dati dei clienti.
    ...(finito ? { voci: { elenco: [] }, completato_il: new Date() } : {}),
  })
  return { restanti, riepilogo }
}

/** Ultimi import e legami salvati: per mostrare nella pagina dei connettori cosa è stato importato e quando. */
export async function storico(scope: MedusaContainer, id: string) {
  const servizio = servizioImport(id)
  const servizioImportazioni = importazioni(scope)
  const lotti = await servizioImportazioni.listLottoImportaziones({ provider: servizio, stato: "completato" }, { order: { completato_il: "DESC" }, take: 5 })
  return {
    ultimi: lotti.map((l) => ({ id: l.id, fonte: l.fonte, completato_il: l.completato_il, riepilogo: l.riepilogo })),
  }
}
