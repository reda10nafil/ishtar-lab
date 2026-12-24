/*
 * Controlli per tipo dei campi personalizzati (piani, ticket 04: CAT-03 e CAT-07). Li usa `controllaCampi` di
 * salvataggio.ts sui soli valori nuovi o cambiati; le stesse regole sono nel pannello (catalogo/campi.mjs), così un
 * errore si vede prima di salvare, ma decide il server.
 *
 * - Data: AAAA-MM-GG di un giorno che esiste (niente 31 febbraio).
 * - Colore (tipo `color`): #rrggbb, il valore del selettore di colore. Il colore della scheda resta testo libero.
 * - Numero: con `min` e `max` facoltativi, nell'unità del campo (`unit`, solo da mostrare).
 * - Composizione (tipo `composition`): testo «80% Lana, 20% Cashmere», con materiali diversi e somma esattamente 100.
 *   Un testo e non un elenco, così confronti, conflitti e CSV restano quelli dei campi di testo.
 */

export type DefinizioneCampo = {
  id: string
  label: string
  type: string
  options?: string[]
  unit?: string
  min?: number
  max?: number
}

export type Parte = { percentuale: number; materiale: string }

const PARTE = /^(\d{1,3}(?:[.,]\d{1,2})?)\s*%\s+(.+)$/

/** Parti di una composizione o il primo errore. */
export function leggiComposizione(testo: string): { parti: Parte[] } | { errore: string } {
  // Separatori: «;» o una virgola che non sta fra due cifre (33,33% è un numero, non due parti).
  const pezzi = testo.split(/;|(?<!\d),|,(?!\d)/).map((s) => s.trim()).filter(Boolean)
  if (!pezzi.length) return { errore: "indicare almeno un materiale" }
  const parti: Parte[] = []
  for (const pezzo of pezzi) {
    const m = PARTE.exec(pezzo)
    if (!m) return { errore: `«${pezzo}» non è nella forma «80% Lana»` }
    const percentuale = Number(m[1].replace(",", "."))
    const materiale = m[2].trim()
    if (!(percentuale > 0) || percentuale > 100) return { errore: `percentuale non valida per ${materiale}` }
    if (parti.some((p) => p.materiale.toLowerCase() === materiale.toLowerCase())) return { errore: `${materiale} è ripetuto` }
    parti.push({ percentuale, materiale })
  }
  const somma = Math.round(parti.reduce((s, p) => s + p.percentuale, 0) * 100) / 100
  if (somma !== 100) return { errore: `le percentuali fanno ${String(somma).replace(".", ",")}%, non 100%` }
  return { parti }
}

export function dataValida(testo: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(testo)
  if (!m) return false
  const [anno, mese, giorno] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const d = new Date(Date.UTC(anno, mese - 1, giorno))
  return d.getUTCFullYear() === anno && d.getUTCMonth() === mese - 1 && d.getUTCDate() === giorno
}

const numero = (n: number) => String(n).replace(".", ",")
const conUnita = (n: number, unita?: string) => `${numero(n)}${unita ? ` ${unita}` : ""}`

/** Errore di un valore già presente (non vuoto) per il tipo del campo, o null. */
export function controllaValore(f: DefinizioneCampo, valore: unknown): string | null {
  switch (f.type) {
    case "number":
      if (typeof valore !== "number" || !Number.isFinite(valore)) return `${f.label}: indicare un numero`
      if (typeof f.min === "number" && valore < f.min) return `${f.label}: almeno ${conUnita(f.min, f.unit)}`
      if (typeof f.max === "number" && valore > f.max) return `${f.label}: al massimo ${conUnita(f.max, f.unit)}`
      return null
    case "boolean":
      return typeof valore === "boolean" ? null : `${f.label}: indicare sì/no`
    case "select":
      return typeof valore === "string" && (f.options ?? []).includes(valore) ? null : `${f.label}: valore non valido`
    case "date":
      return typeof valore === "string" && dataValida(valore) ? null : `${f.label}: data non valida (AAAA-MM-GG)`
    case "color":
      return typeof valore === "string" && /^#[0-9a-f]{6}$/i.test(valore) ? null : `${f.label}: colore non valido (#rrggbb)`
    case "composition": {
      if (typeof valore !== "string") return `${f.label}: indicare la composizione, per esempio «80% Lana, 20% Cashmere»`
      const esito = leggiComposizione(valore)
      return "errore" in esito ? `${f.label}: ${esito.errore}` : null
    }
    default:
      return typeof valore === "string" ? null : `${f.label}: indicare un testo`
  }
}

/** Limiti di un campo numerico coerenti: il minimo non supera il massimo. */
export function limitiValidi(f: { type: string; min?: number; max?: number }) {
  return typeof f.min !== "number" || typeof f.max !== "number" || f.min <= f.max
}
