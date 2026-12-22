import { aggiungiRegole } from "../../modules/permessi/azioni"
import { permesso, type RottaProtetta } from "./permesso"

/** Recensioni: solo amministratore. Leggerle chiede la vista dei clienti, moderarle e rispondere la modifica. */
export const rotteRecensioni: RottaProtetta[] = [
  { matcher: "/admin/recensioni", method: ["GET"], middlewares: [permesso("customers", "view")] },
  { matcher: "/admin/recensioni", method: ["POST"], middlewares: [permesso("customers", "edit")] },
  { matcher: "/admin/recensioni/:id/stato", method: ["POST"], middlewares: [permesso("customers", "edit")] },
  { matcher: "/admin/recensioni/:id/risposta", method: ["POST"], middlewares: [permesso("customers", "edit")] },
]

aggiungiRegole([
  ["POST", /^\/admin\/recensioni$/, "Review recorded"],
  ["POST", /^\/admin\/recensioni\/[^/]+\/stato$/, "Review published or hidden"],
  ["POST", /^\/admin\/recensioni\/[^/]+\/risposta$/, "Reply to a review"],
])
