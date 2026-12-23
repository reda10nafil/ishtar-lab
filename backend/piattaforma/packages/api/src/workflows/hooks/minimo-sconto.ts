import { dirname, join } from "node:path"
import { Modules } from "@medusajs/framework/utils"
import { StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  computeAdjustmentsForPreviewWorkflow,
  computeDraftOrderAdjustmentsWorkflow,
  updateCartPromotionsWorkflow,
} from "@medusajs/medusa/core-flows"
import { VALORE_ARTICOLI, valoreArticoli } from "../../api/admin/sconti/minimo"

/**
 * Il minimo d'ordine dei codici sconto (`api/admin/sconti/minimo.ts`) in tutti i punti in cui Medusa ricalcola le
 * promozioni: carrello, ordine o bozza appena creati, modifica di una bozza, anteprima di un ordine modificato. Senza
 * questo valore la regola non risulta mai rispettata e il codice non si applica.
 */
type ConRighe = { items?: Parameters<typeof valoreArticoli>[0] } | null | undefined

const contesto = (origine: ConRighe) => new StepResponse({ [VALORE_ARTICOLI]: valoreArticoli(origine?.items) })

updateCartPromotionsWorkflow.hooks.setPromotionContext(async ({ cart }) => contesto(cart as ConRighe))
computeAdjustmentsForPreviewWorkflow.hooks.setPromotionContext(async ({ order, previewedOrder }) => contesto((previewedOrder ?? order) as ConRighe))
// Qui Medusa passa la bozza com'era prima della modifica: le righe giuste sono quelle dell'anteprima.
computeDraftOrderAdjustmentsWorkflow.hooks.setPromotionContext(async ({ order }, { container }) =>
  contesto((await container.resolve(Modules.ORDER).previewOrderChange(order.id)) as unknown as ConRighe)
)

/**
 * Ordine o bozza appena creati (la vendita alla cassa passa di qui). Medusa 2.22.3 non esporta questo flusso dal
 * pacchetto e il registro lo restituisce senza ganci: si carica dal suo file. Se un aggiornamento lo sposta, l'avvio si
 * ferma qui invece di vendere senza gli sconti.
 */
const CREAZIONE = join(dirname(require.resolve("@medusajs/core-flows")), "draft-order", "workflows", "refresh-draft-order-adjustments.js")
const { refreshDraftOrderAdjustmentsWorkflow: creazione } = require(CREAZIONE) as { refreshDraftOrderAdjustmentsWorkflow?: typeof computeDraftOrderAdjustmentsWorkflow }
if (!creazione?.hooks?.setPromotionContext) throw new Error("Flusso di Medusa refresh-draft-order-adjustments senza gancio: il minimo d'ordine degli sconti non verrebbe applicato")
creazione.hooks.setPromotionContext(async ({ order }) => contesto(order as unknown as ConRighe))
