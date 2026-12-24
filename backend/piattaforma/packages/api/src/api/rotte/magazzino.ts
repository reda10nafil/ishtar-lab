import { aggiungiRegole } from "../../modules/permessi/azioni"
import { permesso, type RottaProtetta } from "./permesso"

const ID = "[^/]+"

aggiungiRegole([
  ["POST", new RegExp(`^/vendor/magazzino/articoli/${ID}/correzione$`), "Stock quantity adjusted"],
  ["POST", /^\/vendor\/magazzino\/conteggio$/, "Stock count recorded"],
  ["POST", new RegExp(`^/vendor/magazzino/articoli/${ID}/soglia$`), "Item safety stock changed"],
  ["POST", new RegExp(`^/admin/magazzino/articoli/${ID}/soglia$`), "Item safety stock changed"],
  ["POST", /^\/vendor\/magazzino\/soglia$/, "Company safety stock changed"],
  ["POST", /^\/admin\/magazzino\/soglie$/, "Company safety stock changed"],
  ["POST", /^\/admin\/magazzino\/conteggio$/, "Stock count recorded"],
  ["POST", /^\/admin\/magazzino\/riserve$/, "Reservation created"],
  ["POST", /^\/admin\/magazzino\/riserve\/scadute$/, "Expired reservations released"],
  ["DELETE", new RegExp(`^/admin/magazzino/riserve/${ID}$`), "Reservation released"],
  // Scritta dal lavoro orario (jobs/rilascia-riserve.ts), una per riserva: non è una rotta.
  ["DELETE", new RegExp(`^/admin/magazzino/riserve/${ID}/scadenza$`), "Expired reservation released"],
])

/** Permessi delle rotte proprie di questa sezione. Il limite vive sul server. */
export const rotteMagazzino: RottaProtetta[] = [
  { matcher: "/admin/magazzino", middlewares: [permesso("magazzino", "view")] },
  { matcher: "/admin/magazzino/*", middlewares: [permesso("magazzino", "view")] },
  { matcher: "/admin/magazzino/soglie", method: ["POST"], middlewares: [permesso("magazzino", "edit")] },
  { matcher: "/admin/magazzino/articoli/:id/soglia", method: ["POST"], middlewares: [permesso("magazzino", "edit")] },
  { matcher: "/admin/magazzino/conteggio", method: ["POST"], middlewares: [permesso("magazzino", "edit")] },
  { matcher: "/admin/magazzino/riserve/scadute", method: ["POST"], middlewares: [permesso("reservations", "edit")] },
  { matcher: "/admin/magazzino/riserve", method: ["POST"], middlewares: [permesso("reservations", "edit")] },
  { matcher: "/admin/magazzino/riserve/:id", method: ["DELETE"], middlewares: [permesso("reservations", "edit")] },

  { matcher: "/vendor/magazzino", middlewares: [permesso("magazzino", "view")] },
  { matcher: "/vendor/magazzino/*", middlewares: [permesso("magazzino", "view")] },
  { matcher: "/vendor/magazzino/*", method: ["POST"], middlewares: [permesso("magazzino", "edit")] },
]
