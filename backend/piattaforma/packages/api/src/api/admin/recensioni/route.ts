import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { valida } from "../../utili"
import { prepara, servizioRecensioni, verificaAcquisti } from "./lib/comune"
import { NuovaRecensione, riepilogo, schedaRecensione, STATI_RECENSIONE, type RecensioneSalvata } from "./lib/regole"

const MASSIMO = 1000

/** Elenco (dalla più recente) e riepilogo sempre su tutte: i filtri per stelle e prodotto li fa il pannello. */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const stato = typeof req.query.stato === "string" && (STATI_RECENSIONE as readonly string[]).includes(req.query.stato) ? req.query.stato : null
  const tutte = (await servizioRecensioni(req).listRecensiones({}, { order: { created_at: "DESC" }, take: MASSIMO })) as unknown as RecensioneSalvata[]
  // Acquisto verificato (Decisione 8) ricalcolato sugli ordini di adesso: quello salvato vale al momento della recensione.
  const verificati = await verificaAcquisti(req, tutte)
  res.json({
    recensioni: (stato ? tutte.filter((r) => r.stato === stato) : tutte).map((r) =>
      schedaRecensione({ ...r, acquisto_verificato: verificati.get(r.id) ?? r.acquisto_verificato })
    ),
    riepilogo: riepilogo(tutte),
  })
}

/**
 * Registra una recensione arrivata per un altro canale (email, negozio, social) o da un import.
 * Entra in attesa; nome visibile e acquisto verificato li calcola il server.
 */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const dati = valida(NuovaRecensione, req.body)
  const legami = await prepara(req, dati)
  const recensione = await servizioRecensioni(req).ricevi({
    prodotto_id: dati.prodotto_id,
    voto: dati.voto,
    titolo: dati.titolo || null,
    testo: dati.testo,
    fonte: dati.fonte,
    ...legami,
  })
  res.status(201).json({ recensione: schedaRecensione(recensione as unknown as RecensioneSalvata) })
}
