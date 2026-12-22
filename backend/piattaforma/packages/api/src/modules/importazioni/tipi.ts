/**
 * Forma comune dei dati letti da un negozio esterno (Shopify, WooCommerce, API personalizzata). Le sorgenti traducono
 * le proprie risposte in questi tipi; il confronto con Ishtar Lab e l'import lavorano solo su questi.
 */
export type TipoImport = "prodotti" | "clienti" | "ordini"
export const TIPI_IMPORT: TipoImport[] = ["prodotti", "clienti", "ordini"]

export type VarianteEsterna = {
  id: string
  sku: string | null
  /** Taglia, colore e altre opzioni della variante, con il nome usato dal negozio. */
  opzioni: Record<string, string>
  prezzo: number | null
  /** Quantità disponibile; null se il negozio non gestisce le scorte di questa variante. */
  scorte: number | null
}

export type ProdottoEsterno = {
  id: string
  titolo: string
  descrizione: string
  stato: "attivo" | "bozza" | "archiviato"
  /** Categoria o tipo di prodotto del negozio, per proporre una categoria Ishtar. */
  categoria: string | null
  foto: string[]
  varianti: VarianteEsterna[]
}

export type ClienteEsterno = {
  id: string
  email: string | null
  nome: string
  cognome: string
  telefono: string | null
  /** Consenso alla newsletter dichiarato dal negozio: si conserva come informazione, non attiva invii. */
  newsletter: boolean | null
}

export type RigaOrdineEsterna = { sku: string | null; titolo: string; quantita: number; prezzo: number }

export type OrdineEsterno = {
  id: string
  numero: string
  data: string | null
  stato: string
  valuta: string
  totale: number
  email: string | null
  cliente_id: string | null
  righe: RigaOrdineEsterna[]
}

export type DatiEsterni = { prodotti: ProdottoEsterno[]; clienti: ClienteEsterno[]; ordini: OrdineEsterno[] }

/** Lettura di un tipo: gli elementi, se ce n'erano altri oltre il limite e gli avvisi per l'utente. */
export type Letti<T> = { elementi: T[]; troncato: boolean; avvisi: string[] }

export interface Sorgente {
  /** Nome della fonte, per esempio «shopify:negozio.myshopify.com»: separa gli id di negozi diversi. */
  fonte: string
  prodotti(limite: number): Promise<Letti<ProdottoEsterno>>
  clienti(limite: number): Promise<Letti<ClienteEsterno>>
  ordini(limite: number): Promise<Letti<OrdineEsterno>>
}

/** Errore con un messaggio fisso da mostrare all'utente: mai testo o indirizzi della risposta del negozio. */
export class ErroreSorgente extends Error {}
