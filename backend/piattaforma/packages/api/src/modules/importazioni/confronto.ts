import type { ClienteEsterno, DatiEsterni, OrdineEsterno, ProdottoEsterno, RigaOrdineEsterna, TipoImport, VarianteEsterna } from "./tipi"

/**
 * Confronto tra i dati di un negozio esterno e Ishtar Lab, senza accessi al database: produce le voci dell'anteprima.
 * Regola scelta dal titolare: **Ishtar Lab prevale**. Un record già presente (stesso id esterno collegato, stesso SKU o
 * stessa email) si collega e basta; prezzi, scorte e nomi di Ishtar non vengono mai sovrascritti, le differenze si
 * mostrano. I record nuovi entrano: prodotti in bozza, clienti senza newsletter, ordini come record esterni.
 */

export type AzioneVoce = "nuovo" | "collega" | "collegato" | "scarta"
export type Differenza = { campo: "prezzo" | "scorte" | "nome"; ishtar: string | number; negozio: string | number }

export type VoceProdotto = {
  tipo: "prodotti"
  azione: AzioneVoce
  id_esterno: string
  gruppo: string
  sku: string
  sku_generato: boolean
  nome: string
  descrizione: string
  prezzo: number | null
  scorte: number | null
  categoria_esterna: string | null
  categoria: string | null
  foto: string[]
  taglia: string
  colore: string
  id_ishtar?: string
  differenze: Differenza[]
  motivo?: string
}

export type VoceCliente = {
  tipo: "clienti"
  azione: AzioneVoce
  id_esterno: string
  email: string | null
  nome: string
  cognome: string
  telefono: string | null
  newsletter: boolean | null
  id_ishtar?: string
  motivo?: string
}

export type VoceOrdine = {
  tipo: "ordini"
  azione: AzioneVoce
  id_esterno: string
  numero: string
  data: string | null
  stato: string
  valuta: string
  totale: number
  email: string | null
  cliente_esterno: string | null
  righe: RigaOrdineEsterna[]
  id_ishtar?: string
  motivo?: string
}

export type Voce = VoceProdotto | VoceCliente | VoceOrdine

export type ProdottoIshtar = { id: string; sku: string; nome: string; prezzo: number; scorte: number }
export type StatoIshtar = {
  /** Legami già salvati per questa fonte: chiave «tipo:id_esterno» (tipo variante, cliente o ordine). */
  collegamenti: Map<string, string>
  prodotti: ProdottoIshtar[]
  clienti: { id: string; email: string | null }[]
  categorie: string[]
}

export const chiaveCollegamento = (tipo: "variante" | "cliente" | "ordine", id: string) => `${tipo}:${id}`

const TAGLIA = /^(size|taglia|talla|taille|gr(ö|oe)(ss|ß)e|misura)$/i
const COLORE = /^(colou?r|colore|farbe|couleur|tinta)$/i

/** Categoria Ishtar con lo stesso nome (senza maiuscole e accenti), oppure contenuta nel nome del negozio. */
export function categoriaSuggerita(esterna: string | null, categorie: string[]): string | null {
  if (!esterna) return null
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim()
  const e = norm(esterna)
  return categorie.find((c) => norm(c) === e) ?? categorie.find((c) => e.includes(norm(c)) || norm(c).includes(e)) ?? null
}

/** SKU sostitutivo per una variante che nel negozio non ne ha: prefisso della fonte e id esterno. */
export function skuGenerato(fonte: string, idVariante: string): string {
  const prefisso = fonte.startsWith("shopify") ? "SHOPIFY" : fonte.startsWith("woocommerce") ? "WOO" : "API"
  return `${prefisso}-${idVariante.replace(/[^A-Za-z0-9_-]/g, "")}`.slice(0, 80)
}

function voceVariante(p: ProdottoEsterno, v: VarianteEsterna, fonte: string, categorie: string[], varianti: number): Omit<VoceProdotto, "azione" | "differenze"> {
  let taglia = ""
  let colore = ""
  const altre: string[] = []
  for (const [nome, valore] of Object.entries(v.opzioni)) {
    if (!taglia && TAGLIA.test(nome)) taglia = valore
    else if (!colore && COLORE.test(nome)) colore = valore
    else altre.push(valore)
  }
  const dettagli = varianti > 1 ? [taglia, colore, ...altre].filter(Boolean) : altre
  const sku = v.sku?.trim() || skuGenerato(fonte, v.id)
  return {
    tipo: "prodotti",
    id_esterno: v.id,
    gruppo: p.id,
    sku,
    sku_generato: !v.sku?.trim(),
    nome: [p.titolo, ...dettagli].join(" · ").slice(0, 200),
    descrizione: p.descrizione,
    prezzo: v.prezzo,
    scorte: v.scorte,
    categoria_esterna: p.categoria,
    categoria: categoriaSuggerita(p.categoria, categorie),
    foto: p.foto,
    taglia: taglia.slice(0, 80),
    colore: colore.slice(0, 100),
  }
}

function differenze(ishtar: ProdottoIshtar | undefined, voce: Pick<VoceProdotto, "prezzo" | "scorte" | "nome">): Differenza[] {
  if (!ishtar) return []
  const elenco: Differenza[] = []
  if (voce.prezzo !== null && Math.abs((ishtar.prezzo ?? 0) - voce.prezzo) > 0.004) elenco.push({ campo: "prezzo", ishtar: ishtar.prezzo ?? 0, negozio: voce.prezzo })
  if (voce.scorte !== null && (ishtar.scorte ?? 0) !== voce.scorte) elenco.push({ campo: "scorte", ishtar: ishtar.scorte ?? 0, negozio: voce.scorte })
  if (ishtar.nome && voce.nome && ishtar.nome.trim() !== voce.nome.trim()) elenco.push({ campo: "nome", ishtar: ishtar.nome, negozio: voce.nome })
  return elenco
}

export function vociProdotti(prodotti: ProdottoEsterno[], fonte: string, stato: StatoIshtar): VoceProdotto[] {
  const perId = new Map(stato.prodotti.map((p) => [p.id, p]))
  const perSku = new Map(stato.prodotti.map((p) => [p.sku?.toLowerCase(), p]))
  const visti = new Set<string>()
  const voci: VoceProdotto[] = []
  for (const p of prodotti) {
    for (const v of p.varianti) {
      const base = voceVariante(p, v, fonte, stato.categorie, p.varianti.length)
      const chiaveSku = base.sku.toLowerCase()
      const collegato = stato.collegamenti.get(chiaveCollegamento("variante", v.id))
      if (collegato && perId.has(collegato)) {
        voci.push({ ...base, azione: "collegato", id_ishtar: collegato, differenze: differenze(perId.get(collegato), base) })
      } else if (visti.has(chiaveSku)) {
        voci.push({ ...base, azione: "scarta", differenze: [], motivo: "SKU ripetuto nel negozio" })
      } else if (perSku.has(chiaveSku)) {
        const ishtar = perSku.get(chiaveSku)!
        voci.push({ ...base, azione: "collega", id_ishtar: ishtar.id, differenze: differenze(ishtar, base) })
      } else if (p.stato === "archiviato") {
        voci.push({ ...base, azione: "scarta", differenze: [], motivo: "Archiviato nel negozio" })
      } else {
        voci.push({ ...base, azione: "nuovo", differenze: [] })
      }
      visti.add(chiaveSku)
    }
  }
  return voci
}

export function vociClienti(clienti: ClienteEsterno[], stato: StatoIshtar): VoceCliente[] {
  const perEmail = new Map(stato.clienti.filter((c) => c.email).map((c) => [c.email!.toLowerCase(), c.id]))
  const ids = new Set(stato.clienti.map((c) => c.id))
  const viste = new Set<string>()
  return clienti.map((c): VoceCliente => {
    const base = { tipo: "clienti" as const, id_esterno: c.id, email: c.email, nome: c.nome, cognome: c.cognome, telefono: c.telefono, newsletter: c.newsletter }
    const collegato = stato.collegamenti.get(chiaveCollegamento("cliente", c.id))
    if (collegato && ids.has(collegato)) return { ...base, azione: "collegato", id_ishtar: collegato }
    if (!c.email) return { ...base, azione: "scarta", motivo: "Senza email valida" }
    if (viste.has(c.email)) return { ...base, azione: "scarta", motivo: "Email ripetuta nel negozio" }
    viste.add(c.email)
    const esistente = perEmail.get(c.email)
    if (esistente) return { ...base, azione: "collega", id_ishtar: esistente }
    return { ...base, azione: "nuovo" }
  })
}

export function vociOrdini(ordini: OrdineEsterno[], stato: StatoIshtar): VoceOrdine[] {
  return ordini.map((o): VoceOrdine => {
    const base = {
      tipo: "ordini" as const,
      id_esterno: o.id,
      numero: o.numero,
      data: o.data,
      stato: o.stato,
      valuta: o.valuta,
      totale: o.totale,
      email: o.email,
      cliente_esterno: o.cliente_id,
      righe: o.righe,
    }
    const collegato = stato.collegamenti.get(chiaveCollegamento("ordine", o.id))
    if (collegato) return { ...base, azione: "collegato", id_ishtar: collegato }
    return { ...base, azione: "nuovo" }
  })
}

export function preparaVoci(dati: Partial<DatiEsterni>, fonte: string, stato: StatoIshtar): Voce[] {
  return [
    ...vociProdotti(dati.prodotti ?? [], fonte, stato),
    ...vociClienti(dati.clienti ?? [], stato),
    ...vociOrdini(dati.ordini ?? [], stato),
  ]
}

export type ConteggioTipo = { totale: number; nuovo: number; collega: number; collegato: number; scarta: number; con_differenze: number }
export type Riepilogo = {
  tipi: Partial<Record<TipoImport, ConteggioTipo>>
  avvisi: string[]
  troncati: TipoImport[]
  /** Prodotti nuovi senza una categoria Ishtar suggerita: per loro serve la categoria predefinita. */
  senza_categoria: number
  sku_generati: number
}

export function riepiloga(voci: Voce[], tipi: TipoImport[], avvisi: string[] = [], troncati: TipoImport[] = []): Riepilogo {
  const conteggi: Partial<Record<TipoImport, ConteggioTipo>> = {}
  for (const t of tipi) conteggi[t] = { totale: 0, nuovo: 0, collega: 0, collegato: 0, scarta: 0, con_differenze: 0 }
  let senzaCategoria = 0
  let skuGenerati = 0
  for (const v of voci) {
    const c = (conteggi[v.tipo] ??= { totale: 0, nuovo: 0, collega: 0, collegato: 0, scarta: 0, con_differenze: 0 })
    c.totale += 1
    c[v.azione] += 1
    if (v.tipo === "prodotti") {
      if (v.differenze.length) c.con_differenze += 1
      if (v.azione === "nuovo" && !v.categoria) senzaCategoria += 1
      if (v.azione === "nuovo" && v.sku_generato) skuGenerati += 1
    }
  }
  return { tipi: conteggi, avvisi: avvisi.slice(0, 50), troncati, senza_categoria: senzaCategoria, sku_generati: skuGenerati }
}

/** Voci da applicare: solo quelle che cambiano qualcosa in Ishtar (nuove o da collegare). */
export const daApplicare = (v: Voce) => v.azione === "nuovo" || v.azione === "collega"
