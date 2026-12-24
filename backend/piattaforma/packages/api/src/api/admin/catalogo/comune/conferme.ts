/*
 * Dati dimostrativi e importi confermati (piani, ticket 04: CAT-06 e FIN-01): regole pure, senza letture dal database
 * (le letture sono in dimostrativi.ts; questo file non importa niente, così lo usa anche il magazzino senza giri).
 *
 * - Un prodotto è dimostrativo se la sua scheda Ishtar dice `demo: true`: è l'origine del dato e non si toglie, nemmeno
 *   dal pannello o da un CSV (`salvataggio.ts`). Diventa vero con una verifica esplicita: la conferma degli importi.
 * - La conferma sta nei metadati dell'offerta, accanto al costo, sotto `conferme_importi`: per ogni importo il valore
 *   confermato, chi (id dell'utente, non l'email) e quando. Vale finché l'importo resta quello: un prezzo cambiato dopo,
 *   da qualunque parte (pannello, console, CSV), torna da confermare senza bisogno di altri controlli.
 *   Non sta nella scheda Ishtar perché quella si riscrive dall'elenco dei campi ammessi e, a prodotto pubblicato, si
 *   legge dal negozio. `rotte/catalogo.ts` toglie la chiave da negozio, aziende e da chi non vede i margini.
 * - «Pubblicare» oggi vuol dire passare a `published`: è ciò che vende la cassa e che mostra l'API del negozio. Si blocca
 *   solo il passaggio; un prodotto già pubblicato resta com'è, anche se dimostrativo, perché è un dato del titolare.
 */

export const CHIAVE_CONFERME = "conferme_importi"
export const DA_VERIFICARE = "Prodotto con dati dimostrativi: confermare il prezzo prima di pubblicarlo"
export const DEMO_RESTA = "Il segno «dati dimostrativi» resta: per rendere vero il prodotto confermarne il prezzo"

export type Conferma = { valore: number; da: string; quando: string }
export type Conferme = { prezzo?: Conferma; costo?: Conferma }
export type Metadati = Record<string, unknown> | null | undefined
type OffertaImporti = { prezzo: number | null; prezzo_cessione: number | null; metadata?: Metadati }

const oggetto = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === "object" && !Array.isArray(v)
const centesimi = (v: number) => Math.round(v * 100)

function conferma(v: unknown): Conferma | undefined {
  if (!oggetto(v) || typeof v.valore !== "number" || !Number.isFinite(v.valore)) return undefined
  if (typeof v.da !== "string" || typeof v.quando !== "string") return undefined
  return { valore: v.valore, da: v.da, quando: v.quando }
}

/** Conferme salvate nei metadati di un'offerta; una voce malformata vale come assente. */
export function confermeDi(metadata: Metadati): Conferme {
  const salvate = metadata?.[CHIAVE_CONFERME]
  if (!oggetto(salvate)) return {}
  const prezzo = conferma(salvate.prezzo)
  const costo = conferma(salvate.costo)
  return { ...(prezzo ? { prezzo } : {}), ...(costo ? { costo } : {}) }
}

export const dimostrativo = (metadata: Metadati) => oggetto(metadata?.ishtar_v1) && metadata.ishtar_v1.demo === true

/** Una conferma vale solo per il valore confermato: un importo assente non è mai confermato. */
export const valeConferma = (c: Conferma | undefined, attuale: number | null | undefined) =>
  Boolean(c) && typeof attuale === "number" && Number.isFinite(attuale) && centesimi(c!.valore) === centesimi(attuale)

/**
 * Quali importi di un prodotto contano come veri: tutti se il prodotto non è dimostrativo, altrimenti solo quelli
 * confermati con il valore attuale. Lo usano pubblicazione, analisi e valore del magazzino.
 */
export function importiVeri(demo: boolean, offerta: OffertaImporti | undefined) {
  if (!demo) return { prezzo: true, costo: true }
  const c = confermeDi(offerta?.metadata)
  return { prezzo: valeConferma(c.prezzo, offerta?.prezzo), costo: valeConferma(c.costo, offerta?.prezzo_cessione) }
}

/**
 * Costo da usare nei conti (FIN-01): quello di un prodotto dimostrativo vale solo se confermato con il valore attuale,
 * altrimenti manca, come quando non è scritto. Lo usano i margini degli outfit.
 */
export const costoNeiConti = (costo: number | null, prodotto: Metadati, offerta: Metadati) =>
  costo !== null && dimostrativo(prodotto) && !valeConferma(confermeDi(offerta).costo, costo) ? null : costo

/**
 * Motivo per cui un prodotto non può passare a pubblicato, o null. Già pubblicato: non si tocca. Dimostrativo: serve il
 * prezzo confermato su una sua offerta (è l'importo che va in vendita).
 */
export function motivoBlocco(prodotto: { status?: string | null; metadata?: Metadati }, offerte: OffertaImporti[]): string | null {
  if (prodotto.status === "published" || !dimostrativo(prodotto.metadata)) return null
  return offerte.some((o) => importiVeri(true, o).prezzo) ? null : DA_VERIFICARE
}

/**
 * Conferme nuove dopo una verifica: il valore che la persona ha visto, firmato con il suo id e l'ora. Si confermano solo
 * importi presenti; un costo assente resta senza conferma.
 */
export function nuoveConferme(attuali: Conferme, importi: { prezzo: number | null; costo: number | null }, da: string, quando: string): Conferme {
  const nuove: Conferme = { ...attuali }
  if (typeof importi.prezzo === "number") nuove.prezzo = { valore: importi.prezzo, da, quando }
  if (typeof importi.costo === "number") nuove.costo = { valore: importi.costo, da, quando }
  return nuove
}
