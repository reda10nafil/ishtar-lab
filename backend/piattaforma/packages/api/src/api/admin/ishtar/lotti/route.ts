import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { valida } from "../../../utili"
import { apriBlocco, apriLotto, elencoLotti } from "./lib"
import { ApriBlocco, ApriLotto } from "./schema"

/**
 * Importazioni CSV del pannello, dalla più recente, con i conteggi per esito (IMP-02, IMP-10); con `?tipo=blocco` le
 * modifiche in blocco del catalogo (ticket 06, CAT-05), che hanno le stesse righe e lo stesso annullamento.
 */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  res.json({ lotti: await elencoLotti(req.scope, req.query?.tipo === "blocco" ? "blocco" : "csv") })
}

/**
 * Apre un lotto, o riprende quello aperto con la stessa impronta indicando le righe già fatte. Con `tipo: "blocco"` apre
 * il lotto di una modifica in blocco, con l'id dell'operazione al posto dell'impronta del file.
 */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const blocco = (req.body as { tipo?: unknown } | undefined)?.tipo === "blocco"
  const esito = blocco ? await apriBlocco(req, valida(ApriBlocco, req.body)) : await apriLotto(req, valida(ApriLotto, req.body))
  res.status(esito.ripreso ? 200 : 201).json(esito)
}
