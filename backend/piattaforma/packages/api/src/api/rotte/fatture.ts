import { aggiungiRegole } from "../../modules/permessi/azioni"
import { permesso, type RottaProtetta } from "./permesso"

/** Fatture ai rivenditori: solo amministratore. Leggerle chiede `fatture: view`, crearle e cambiarle `fatture: edit`. */
export const rotteFatture: RottaProtetta[] = [
  { matcher: "/admin/fatture", method: ["GET"], middlewares: [permesso("fatture", "view")] },
  { matcher: "/admin/fatture", method: ["POST"], middlewares: [permesso("fatture", "edit")] },
  { matcher: "/admin/fatture/:id", method: ["POST", "DELETE"], middlewares: [permesso("fatture", "edit")] },
  { matcher: "/admin/fatture/:id/stato", method: ["POST"], middlewares: [permesso("fatture", "edit")] },
]

aggiungiRegole([
  ["POST", /^\/admin\/fatture$/, "Invoice drafted"],
  ["POST", /^\/admin\/fatture\/[^/]+$/, "Invoice draft changed"],
  ["DELETE", /^\/admin\/fatture\/[^/]+$/, "Invoice draft deleted"],
  ["POST", /^\/admin\/fatture\/[^/]+\/stato$/, "Invoice marked sent, paid or cancelled"],
])
