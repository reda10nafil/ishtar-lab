import { aggiungiRegole } from "../../modules/permessi/azioni"
import { permesso, type RottaProtetta } from "./permesso"

/** Registro delle spese: solo amministratore. Leggerlo chiede `spese: view`, registrare, cambiare ed eliminare `spese: edit`. */
export const rotteSpese: RottaProtetta[] = [
  { matcher: "/admin/spese", method: ["GET"], middlewares: [permesso("spese", "view")] },
  { matcher: "/admin/spese", method: ["POST"], middlewares: [permesso("spese", "edit")] },
  { matcher: "/admin/spese/:id", method: ["POST", "DELETE"], middlewares: [permesso("spese", "edit")] },
]

aggiungiRegole([
  ["POST", /^\/admin\/spese$/, "Expense recorded"],
  ["POST", /^\/admin\/spese\/[^/]+$/, "Expense changed"],
  ["DELETE", /^\/admin\/spese\/[^/]+$/, "Expense deleted"],
])
