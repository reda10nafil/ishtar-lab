/*
 * Movimenti di scorte del primo pannello, senza database (verificati in __tests__/movimenti.unit.spec.ts).
 * I pulsanti +/−, «Ricevi», «Ordina» e «Pour» mandano variazioni relative, che si sommano alle vendite e alle modifiche
 * fatte altrove; la quantità scritta nella scheda o nel CSV è un conteggio, che vale solo se la giacenza è quella letta.
 * Ogni movimento ha un id generato dal pannello: un invio ripetuto dopo un timeout non conta due volte. Lo storico usa
 * il formato del Magazzino (tipo «correzione» o «conteggio»), quindi console e Magazzino lo mostrano già.
 */

/** Variazione relativa (pannello: +/−, Ricevi, Ordina; Magazzino: correzione di N unità), con motivo e nota del Magazzino. */
export type MovimentoPannello = {
  id: string
  differenza: number
  in_arrivo: number
  motivo: string
  nota?: string | null
  /**
   * Giacenza già spostata da Medusa (vendita in cassa evasa, annullo che rimette la merce): il movimento entra solo nello
   * storico, con prima = giacenza attuale − differenza. Sotto lo stesso lucchetto, così lo storico non si perde.
   */
  gia_applicato?: boolean
}
/**
 * Quantità scritta (conteggio della scheda, del CSV o del Magazzino; «nuova quantità» di una correzione): vale solo se la
 * giacenza è una di quelle da cui si è partiti. Il tipo è quello dello storico del Magazzino.
 */
export type ConteggioPannello = {
  id: string
  prima: number[]
  dopo: number
  tipo?: "conteggio" | "correzione"
  motivo?: string | null
  nota?: string | null
}

export type VoceStorico = {
  id: string
  quando: string
  chi: string
  tipo: "correzione" | "conteggio"
  prima: number
  dopo: number
  differenza: number
  motivo: string | null
  nota: string | null
  /** Solo se il movimento cambia la merce in arrivo («Ordina», «Pour», «Ricevi»): prima e dopo, nel livello. */
  in_arrivo_prima?: number
  in_arrivo_dopo?: number
}

export type StatoLivello = { giacenza: number; in_arrivo: number; storico: VoceStorico[]; applicati: string[] }
/** Movimento effettivamente applicato, con le differenze reali: serve per annullarlo esattamente. */
export type Applicato = { id: string; differenza: number; in_arrivo: number }

/** Lo storico del livello tiene gli ultimi 100 movimenti; i più vecchi passano nell'archivio (modules/archivio-scorte). */
export const STORICO_PER_LIVELLO = 100
/** Id dei movimenti già applicati da ricordare per riconoscere gli invii ripetuti. */
export const MOVIMENTI_RICORDATI = 200

/**
 * Il valore da cui il pannello è partito non c'è più: scorte (`stock`) cambiate da un ordine, da un'altra finestra o dal
 * Magazzino, oppure unità in arrivo (`incoming`) già ricevute altrove. Il nome resta anche quando il workflow serializza
 * l'errore (serializeError di Medusa copia nome e proprietà), così la rotta lo riconosce e risponde 412. Voce e deposito
 * li aggiunge il passo del workflow: con più voci dicono quale è cambiata.
 */
export class ConflittoScorte extends Error {
  voce?: string
  deposito?: string
  constructor(public campo: "stock" | "incoming", public attuale: number, public tuo: number | null = null) {
    super(campo === "stock" ? `Le scorte sono state cambiate altrove: ora sono ${attuale}` : `Le unità in arrivo sono state cambiate altrove: ora sono ${attuale}`)
    this.name = "ConflittoScorte"
  }
}

export class ScorteNonValide extends Error {
  constructor(messaggio: string) {
    super(messaggio)
    this.name = "ScorteNonValide"
  }
}

export function applicaMovimenti(
  stato: StatoLivello,
  { movimenti = [], conteggio }: { movimenti?: MovimentoPannello[]; conteggio?: ConteggioPannello },
  chi: string,
  quando: string
): StatoLivello & { nuovi: Applicato[]; cambiato: boolean; contato: boolean; tagliati: VoceStorico[] } {
  let { giacenza, in_arrivo } = stato
  const storico = [...stato.storico]
  const applicati = [...stato.applicati]
  const nuovi: Applicato[] = []
  let contato = false
  const registra = (id: string, differenza: number, arrivo: number, tipo: VoceStorico["tipo"], motivo: string | null, nota: string | null) => {
    // «Ricevi» o annullamento di un «Pour» su unità in arrivo che non ci sono più (ricevute in un'altra finestra): caricarle
    // in giacenza le conterebbe due volte.
    if (in_arrivo + arrivo < 0) throw new ConflittoScorte("incoming", in_arrivo)
    const prima = giacenza
    const arrivoPrima = in_arrivo
    giacenza += differenza
    in_arrivo += arrivo
    // Ogni variazione nello storico del Magazzino, firmata; quella della sola merce in arrivo con differenza 0 e una nota.
    if (differenza || arrivo) {
      storico.unshift({
        id, quando, chi, tipo, prima, dopo: giacenza, differenza, motivo,
        nota: [nota, arrivo ? `In arrivo ${arrivo > 0 ? "+" : ""}${arrivo} (ora ${in_arrivo})` : null].filter(Boolean).join(" · ") || null,
        ...(arrivo ? { in_arrivo_prima: arrivoPrima, in_arrivo_dopo: in_arrivo } : {}),
      })
    }
    applicati.unshift(id)
    nuovi.push({ id, differenza, in_arrivo: arrivo })
  }
  for (const m of movimenti) {
    if (applicati.includes(m.id)) continue
    if (m.gia_applicato) {
      if (m.differenza) {
        storico.unshift({ id: m.id, quando, chi, tipo: "correzione", prima: giacenza - m.differenza, dopo: giacenza, differenza: m.differenza, motivo: m.motivo, nota: m.nota ?? null })
      }
      applicati.unshift(m.id)
      nuovi.push({ id: m.id, differenza: 0, in_arrivo: 0 })
      continue
    }
    registra(m.id, m.differenza, m.in_arrivo, "correzione", m.motivo, m.nota ?? null)
  }
  if (conteggio && !applicati.includes(conteggio.id)) {
    const tipo = conteggio.tipo ?? "conteggio"
    // Giacenza già uguale alla quantità scritta: nessuna variazione (anche un nuovo invio dopo un timeout). Un conteggio
    // vale comunque come conteggio e ne aggiorna la data, come nel Magazzino.
    if (giacenza === conteggio.dopo) {
      if (tipo === "conteggio") contato = true
    } else if (conteggio.prima.includes(giacenza)) {
      registra(conteggio.id, conteggio.dopo - giacenza, 0, tipo, conteggio.motivo ?? null, conteggio.nota ?? null)
      if (tipo === "conteggio") contato = true
    } else throw new ConflittoScorte("stock", giacenza, conteggio.dopo)
  }
  // Medusa lascia la giacenza sotto zero dopo un'evasione: si rifiuta solo ciò che la porterebbe (ancora più) giù.
  if (giacenza < 0 && giacenza < stato.giacenza) throw new ScorteNonValide("Le scorte non possono scendere sotto zero")
  return {
    giacenza,
    in_arrivo,
    storico: storico.slice(0, STORICO_PER_LIVELLO),
    tagliati: storico.slice(STORICO_PER_LIVELLO),
    applicati: applicati.slice(0, MOVIMENTI_RICORDATI),
    nuovi,
    cambiato: nuovi.length > 0 || contato,
    contato,
  }
}

/** Annulla esattamente i movimenti applicati (compensazione del workflow), lasciando quelli arrivati da altri. */
export function annullaMovimenti(stato: StatoLivello, nuovi: Applicato[]): StatoLivello {
  const ids = new Set(nuovi.map((n) => n.id))
  return {
    giacenza: stato.giacenza - nuovi.reduce((s, n) => s + n.differenza, 0),
    in_arrivo: Math.max(0, stato.in_arrivo - nuovi.reduce((s, n) => s + n.in_arrivo, 0)),
    storico: stato.storico.filter((v) => !ids.has(v.id)),
    applicati: stato.applicati.filter((id) => !ids.has(id)),
  }
}

type LivelloLetto = { stocked_quantity?: unknown; incoming_quantity?: unknown; metadata?: Record<string, unknown> | null } | null | undefined

/** Stato di un livello di magazzino (o di uno che non esiste ancora) nel formato di applicaMovimenti. */
export function statoLivello(livello: LivelloLetto): StatoLivello {
  const metadata = livello?.metadata ?? {}
  return {
    giacenza: Number(livello?.stocked_quantity ?? 0),
    in_arrivo: Number(livello?.incoming_quantity ?? 0),
    storico: Array.isArray(metadata.movimenti) ? (metadata.movimenti as VoceStorico[]) : [],
    applicati: Array.isArray(metadata.ishtar_movimenti) ? metadata.ishtar_movimenti.filter((id): id is string => typeof id === "string") : [],
  }
}

/**
 * Metadati del livello dopo i movimenti: le altre chiavi restano, storico e movimenti ricordati si sostituiscono (Medusa
 * riscrive i metadati del livello per intero). La data dell'ultimo conteggio cambia solo se indicata, come nel Magazzino.
 */
export function metadatiLivello(metadata: Record<string, unknown> | null | undefined, stato: Pick<StatoLivello, "storico" | "applicati">, ultimoConteggio?: string | null) {
  return {
    ...(metadata ?? {}),
    movimenti: stato.storico,
    ishtar_movimenti: stato.applicati,
    ...(ultimoConteggio !== undefined ? { ultimo_conteggio: ultimoConteggio } : {}),
  }
}

/** Nota del carico iniziale di un prodotto nuovo: il pannello la traduce. */
export const NOTA_INIZIALE = "Opening stock"

/**
 * Metadati del livello con cui nasce la scorta di un prodotto nuovo: la prima quantità entra nello storico come un carico
 * (da zero), firmato, invece di comparire dal nulla.
 */
export function caricoIniziale(quantita: number, chi: string, quando: string, id: string) {
  const stato = { giacenza: quantita, in_arrivo: 0, storico: [], applicati: [] }
  return metadatiLivello(null, applicaMovimenti(stato, { movimenti: [{ id, differenza: quantita, in_arrivo: 0, motivo: "rifornimento", nota: NOTA_INIZIALE, gia_applicato: true }] }, chi, quando))
}

/** Livello con cui nasce la voce di magazzino di un'offerta nuova: nessuno se la quantità è zero. */
export const livelloIniziale = (deposito: string | null, quantita: number, metadata?: Record<string, unknown>) =>
  deposito && quantita > 0 ? [{ location_id: deposito, stocked_quantity: quantita, ...(metadata ? { metadata } : {}) }] : []
