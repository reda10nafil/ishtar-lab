import type { MedusaContainer } from "@medusajs/framework/types"
import { rilasciaScadute } from "../api/admin/magazzino/lib/riserve"
import { PERMESSI_MODULE } from "../modules/permessi"
import { ATTORE_SISTEMA, NOME_SISTEMA } from "../modules/permessi/azioni"
import type PermessiModuleService from "../modules/permessi/service"

/**
 * Ogni ora rilascia le riserve manuali con la scadenza passata, e lo scrive nel registro delle attività: una riga per
 * riserva, nessuna se non c'era niente da rilasciare. Una riserva senza scadenza resta finché qualcuno la toglie.
 */
export default async function rilasciaRiserveScadute(container: MedusaContainer) {
  const { rilasciate } = await rilasciaScadute(container, NOME_SISTEMA)
  if (!rilasciate.length) return
  const permessi = container.resolve<PermessiModuleService>(PERMESSI_MODULE)
  await permessi.createRegistraziones(rilasciate.map((r) => ({
    attore_tipo: ATTORE_SISTEMA,
    attore_id: "rilascia-riserve",
    azienda_id: null,
    metodo: "DELETE",
    percorso: `/admin/magazzino/riserve/${r.id}/scadenza`,
    esito: 200,
  })))
}

export const config = { name: "rilascia-riserve", schedule: "5 * * * *" }
