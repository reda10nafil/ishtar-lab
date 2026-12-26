/** Finestre di tempo nel fuso del negozio. Funzioni pure: si provano senza database. */
const GIORNO = 86_400_000
const SETTIMANA = 7 * GIORNO

export const PERIODI_PANORAMICA = ["oggi", "7g", "30g", "12m"] as const
export const PERIODI_REPORT = ["7g", "14g", "30g", "90g", "12m"] as const
export type Periodo = (typeof PERIODI_PANORAMICA)[number] | (typeof PERIODI_REPORT)[number]

export type Secchio = { chiave: string; etichetta: string; dettaglio: string; inizio: Date; fine: Date; futuro: boolean }
export type Intervallo = { inizio: Date; fine: Date }
export type Finestra = Intervallo & { periodo: Periodo; secchi: Secchio[]; precedente: Intervallo }

type Parti = { anno: number; mese: number; giorno: number; ora: number; minuto: number }

export function partiNelFuso(data: Date, fuso: string): Parti {
  const parti = new Intl.DateTimeFormat("en-GB", {
    timeZone: fuso,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(data)
  const leggi = (tipo: string) => Number(parti.find((p) => p.type === tipo)?.value ?? 0)
  return { anno: leggi("year"), mese: leggi("month"), giorno: leggi("day"), ora: leggi("hour"), minuto: leggi("minute") }
}

/** Obiettivo del giorno: quello del mese diviso per i giorni del mese (nel fuso del negozio); senza, quello del giorno salvato. */
export function obiettivoDelGiorno(dati: { obiettivo_giornaliero: number | null; obiettivo_mensile: number | null }, adesso: Date, fuso: string) {
  if (!dati.obiettivo_mensile) return dati.obiettivo_giornaliero
  const { anno, mese } = partiNelFuso(adesso, fuso)
  const giorni = new Date(Date.UTC(anno, mese, 0)).getUTCDate()
  return Math.round((dati.obiettivo_mensile / giorni) * 100) / 100
}

const scarto = (ms: number, fuso: string) => {
  const p = partiNelFuso(new Date(ms), fuso)
  return Date.UTC(p.anno, p.mese - 1, p.giorno, p.ora, p.minuto) - Math.floor(ms / 60_000) * 60_000
}

/**
 * Istante in cui il fuso segna quella data e ora. Al cambio dell'ora legale come `new Date(…)`: un'ora saltata va avanti,
 * un'ora doppia è la prima. Stesso algoritmo del pannello (frontend/ishtar-lab/moduli/fuso.mjs) e stessa tabella di casi
 * (__tests__/fuso-casi.json, ticket 07, 26/12/2026). Prima il secondo passaggio bastava solo a est di UTC: a ovest un'ora
 * saltata tornava indietro, e a Santiago il giorno del cambio cominciava alle 23 del giorno prima.
 */
export function istante(anno: number, mese: number, giorno: number, ora: number, fuso: string, minuto = 0): Date {
  const scritta = Date.UTC(anno, mese - 1, giorno, ora, minuto)
  // Gli scarti un giorno prima e un giorno dopo: se sono uguali non c'è un cambio vicino.
  const a = scritta - scarto(scritta - GIORNO, fuso)
  const b = scritta - scarto(scritta + GIORNO, fuso)
  const giusta = (x: number) => x + scarto(x, fuso) === scritta
  if (giusta(a) && giusta(b)) return new Date(Math.min(a, b))
  if (!giusta(a) && giusta(b)) return new Date(b)
  return new Date(a) // giusta solo a, oppure ora saltata: con lo scarto di prima cade dopo il salto
}

/** Inizio del giorno di `adesso` nel fuso del negozio. */
export function inizioGiornoNelFuso(adesso: Date, fuso: string): Date {
  const { anno, mese, giorno } = partiNelFuso(adesso, fuso)
  return istante(anno, mese, giorno, 0, fuso)
}

/** Inizio del mese di `adesso` nel fuso del negozio. */
export function inizioMeseNelFuso(adesso: Date, fuso: string): Date {
  const { anno, mese } = partiNelFuso(adesso, fuso)
  return istante(anno, mese, 1, 0, fuso)
}

const formato = (fuso: string, opzioni: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: fuso, ...opzioni })

function secchiOrari(adesso: Date, fuso: string): Secchio[] {
  const { anno, mese, giorno } = partiNelFuso(adesso, fuso)
  return Array.from({ length: 24 }, (_, ora) => {
    const inizio = istante(anno, mese, giorno, ora, fuso)
    const dodici = ora % 12 === 0 ? 12 : ora % 12
    return {
      chiave: `${anno}-${mese}-${giorno}T${ora}`,
      etichetta: `${dodici}${ora < 12 ? "am" : "pm"}`,
      dettaglio: `${String(ora).padStart(2, "0")}:00`,
      inizio,
      fine: istante(anno, mese, giorno, ora + 1, fuso),
      futuro: inizio > adesso,
    }
  })
}

function secchiGiornalieri(quanti: number, adesso: Date, fuso: string, etichetta: Intl.DateTimeFormatOptions): Secchio[] {
  const { anno, mese, giorno } = partiNelFuso(adesso, fuso)
  const breve = formato(fuso, etichetta)
  const lungo = formato(fuso, { weekday: "long", day: "numeric", month: "long" })
  return Array.from({ length: quanti }, (_, i) => {
    const scostamento = i - quanti + 1
    const inizio = istante(anno, mese, giorno + scostamento, 0, fuso)
    return {
      chiave: inizio.toISOString(),
      etichetta: breve.format(inizio).replace(",", ""),
      dettaglio: lungo.format(inizio).replace(",", ""),
      inizio,
      fine: istante(anno, mese, giorno + scostamento + 1, 0, fuso),
      futuro: false,
    }
  })
}

function secchiMensili(adesso: Date, fuso: string): Secchio[] {
  const { anno, mese } = partiNelFuso(adesso, fuso)
  const breve = formato(fuso, { month: "short" })
  const lungo = formato(fuso, { month: "long", year: "numeric" })
  return Array.from({ length: 12 }, (_, i) => {
    const scostamento = i - 11
    const inizio = istante(anno, mese + scostamento, 1, 0, fuso)
    return {
      chiave: inizio.toISOString(),
      etichetta: breve.format(inizio),
      dettaglio: lungo.format(inizio),
      inizio,
      fine: istante(anno, mese + scostamento + 1, 1, 0, fuso),
      futuro: false,
    }
  })
}

const GIORNI: Partial<Record<Periodo, number>> = { "7g": 7, "14g": 14, "30g": 30, "90g": 90 }

/**
 * La finestra arriva fino ad adesso e si confronta con il periodo subito prima, lungo uguale.
 * «Oggi» si confronta con lo stesso giorno della settimana scorsa alla stessa ora.
 */
export function finestra(periodo: Periodo, adesso: Date, fuso: string): Finestra {
  if (periodo === "oggi") {
    const secchi = secchiOrari(adesso, fuso)
    const inizio = secchi[0].inizio
    return {
      periodo,
      secchi,
      inizio,
      fine: adesso,
      precedente: { inizio: new Date(inizio.getTime() - SETTIMANA), fine: new Date(adesso.getTime() - SETTIMANA) },
    }
  }
  if (periodo === "12m") {
    const secchi = secchiMensili(adesso, fuso)
    const { anno, mese } = partiNelFuso(adesso, fuso)
    const inizio = secchi[0].inizio
    return { periodo, secchi, inizio, fine: adesso, precedente: { inizio: istante(anno - 1, mese - 11, 1, 0, fuso), fine: inizio } }
  }
  const quanti = GIORNI[periodo] ?? 7
  const etichetta: Intl.DateTimeFormatOptions = quanti === 7 ? { weekday: "short", day: "numeric" } : { day: "numeric", month: "short" }
  const secchi = secchiGiornalieri(quanti, adesso, fuso, etichetta)
  const inizio = secchi[0].inizio
  const { anno, mese, giorno } = partiNelFuso(adesso, fuso)
  return {
    periodo,
    secchi,
    inizio,
    fine: adesso,
    precedente: { inizio: istante(anno, mese, giorno - 2 * quanti + 1, 0, fuso), fine: inizio },
  }
}

export const dentro = (data: Date, { inizio, fine }: Intervallo) => data >= inizio && data < fine
