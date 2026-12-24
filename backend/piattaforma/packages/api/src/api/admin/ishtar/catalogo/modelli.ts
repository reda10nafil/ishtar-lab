/*
 * Modelli di campi per categoria (piani, ticket 04: CAT-02 e CAT-07). Costanti del codice: GET /admin/ishtar/catalogo li
 * restituisce e il pannello li aggiunge alla configurazione solo quando qualcuno lo chiede («Personalizza campi»), con il
 * salvataggio dei campi di sempre (controllo di `prima`). Niente si scrive da solo nella configurazione del negozio.
 *
 * - Tutti facoltativi: un campo obbligatorio bloccherebbe la creazione e le importazioni dei prodotti che non lo hanno.
 * - Genere e materiale restano i campi della scheda (destinazione e materiale): qui non si ripetono.
 * - `Field.category` è una sola categoria: un campo che serve a più categorie ha un id per categoria.
 * - `alias`: etichette con cui lo stesso campo può esistere già (per esempio «Brand» da un CSV); il pannello non aggiunge
 *   un doppione né un campo con un id già usato. Non è salvato con il campo.
 * - Niente si deduce dalle foto: i campi restano vuoti finché una persona o un file li compilano.
 */

type CampoModello = {
  id: string
  label: string
  type: "text" | "number" | "select" | "composition"
  category: string
  required: false
  options: string[]
  unit?: string
  min?: number
  max?: number
  alias?: string[]
}

export type Modello = { categoria: string; campi: CampoModello[] }

const testo = (id: string, label: string, alias: string[] = []): CampoModello => ({ id, label, type: "text", category: "", required: false, options: [], alias })
const scelta = (id: string, label: string, category: string, options: string[], alias: string[] = []): CampoModello => ({ id, label, type: "select", category, required: false, options, alias })
const misura = (id: string, label: string, category: string, min: number, max: number): CampoModello => ({ id, label, type: "number", category, required: false, options: [], unit: "cm", min, max })

const VESTIBILITA = ["Aderente", "Regolare", "Morbida", "Oversize"]

/** Campi utili a ogni categoria (categoria vuota = tutte). */
const COMUNI: CampoModello[] = [
  testo("marchio", "Marchio", ["Brand", "Marca"]),
  testo("codice_a_barre", "Codice a barre (EAN)", ["Codice a barre", "EAN", "GTIN"]),
  { id: "composizione_percentuale", label: "Composizione (%)", type: "composition", category: "", required: false, options: [], alias: ["Composizione"] },
  scelta("cura", "Cura", "", ["Lavaggio a mano", "Lavatrice a 30°", "Solo lavaggio a secco", "Pulitura specializzata (pelle o pelliccia)", "Non lavare"], ["Istruzioni di lavaggio", "Manutenzione"]),
  scelta("stagione", "Stagione", "", ["Primavera/Estate", "Autunno/Inverno", "Tutte le stagioni"]),
  scelta("condizione", "Condizione", "", ["Nuovo con cartellino", "Nuovo senza cartellino", "Usato come nuovo", "Usato in ottime condizioni", "Usato in buone condizioni", "Vintage"], ["Stato del capo"]),
]

const PER_CATEGORIA: Record<string, CampoModello[]> = {
  Pellicce: [
    scelta("vestibilita_pellicce", "Vestibilità", "Pellicce", VESTIBILITA),
    misura("lunghezza_cm", "Lunghezza (cm)", "Pellicce", 20, 200),
    misura("spalle_pellicce_cm", "Spalle (cm)", "Pellicce", 20, 80),
    misura("torace_pellicce_cm", "Torace (cm)", "Pellicce", 50, 200),
    misura("manica_pellicce_cm", "Lunghezza manica (cm)", "Pellicce", 20, 100),
  ],
  Abiti: [
    scelta("vestibilita_abiti", "Vestibilità", "Abiti", VESTIBILITA),
    misura("lunghezza_abiti_cm", "Lunghezza (cm)", "Abiti", 30, 200),
    misura("spalle_abiti_cm", "Spalle (cm)", "Abiti", 20, 80),
    misura("torace_abiti_cm", "Torace (cm)", "Abiti", 50, 200),
    misura("vita_abiti_cm", "Vita (cm)", "Abiti", 40, 200),
    misura("fianchi_abiti_cm", "Fianchi (cm)", "Abiti", 50, 200),
  ],
  "Parte sopra": [
    scelta("vestibilita_sopra", "Vestibilità", "Parte sopra", VESTIBILITA),
    misura("lunghezza_sopra_cm", "Lunghezza (cm)", "Parte sopra", 20, 150),
    misura("spalle_sopra_cm", "Spalle (cm)", "Parte sopra", 20, 80),
    misura("torace_sopra_cm", "Torace (cm)", "Parte sopra", 50, 200),
    misura("manica_sopra_cm", "Lunghezza manica (cm)", "Parte sopra", 10, 100),
  ],
  "Parte sotto": [
    scelta("vestibilita_sotto", "Vestibilità", "Parte sotto", VESTIBILITA),
    misura("vita_sotto_cm", "Vita (cm)", "Parte sotto", 40, 200),
    misura("fianchi_sotto_cm", "Fianchi (cm)", "Parte sotto", 50, 200),
    misura("cavallo_sotto_cm", "Lunghezza interna gamba (cm)", "Parte sotto", 20, 120),
    misura("lunghezza_sotto_cm", "Lunghezza (cm)", "Parte sotto", 20, 150),
  ],
  Completi: [
    scelta("vestibilita_completi", "Vestibilità", "Completi", VESTIBILITA),
    scelta("pezzi_completi", "Pezzi del completo", "Completi", ["Giacca e pantalone", "Giacca e gonna", "Tre pezzi", "Altro"]),
    misura("spalle_completi_cm", "Spalle giacca (cm)", "Completi", 20, 80),
    misura("torace_completi_cm", "Torace giacca (cm)", "Completi", 50, 200),
    misura("vita_completi_cm", "Vita pantalone o gonna (cm)", "Completi", 40, 200),
    misura("cavallo_completi_cm", "Lunghezza interna gamba (cm)", "Completi", 20, 120),
  ],
  Borse: [
    misura("larghezza_cm", "Larghezza (cm)", "Borse", 1, 150),
    misura("altezza_borse_cm", "Altezza (cm)", "Borse", 1, 150),
    misura("profondita_borse_cm", "Profondità (cm)", "Borse", 1, 100),
    misura("tracolla_borse_cm", "Lunghezza tracolla (cm)", "Borse", 1, 200),
    scelta("chiusura_borse", "Chiusura", "Borse", ["Zip", "Bottone", "Magnetica", "Coulisse", "Aperta"]),
  ],
  Scarpe: [
    misura("tacco_scarpe_cm", "Altezza tacco (cm)", "Scarpe", 0, 25),
    misura("soletta_scarpe_cm", "Lunghezza soletta (cm)", "Scarpe", 10, 40),
    scelta("pianta_scarpe", "Pianta", "Scarpe", ["Stretta", "Normale", "Larga"]),
  ],
  Accessori: [
    misura("lunghezza_accessori_cm", "Lunghezza (cm)", "Accessori", 1, 300),
    misura("larghezza_accessori_cm", "Larghezza (cm)", "Accessori", 1, 300),
  ],
}

/** Un modello per categoria del catalogo, completi compresi: i campi comuni più quelli della categoria. */
export const MODELLI: Modello[] = Object.entries(PER_CATEGORIA).map(([categoria, campi]) => ({ categoria, campi: [...COMUNI, ...campi] }))
