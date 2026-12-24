import { defineMiddlewares } from "@medusajs/framework/http"
import { registraModifiche } from "./registro"
import { rotteCatalogo } from "./rotte/catalogo"
import { rotteDimostrativi } from "./rotte/dimostrativi"
import { rotteMagazzino } from "./rotte/magazzino"
import { rotteClienti } from "./rotte/clienti"
import { rotteOutfit } from "./rotte/outfit"
import { rotteSconti } from "./rotte/sconti"
import { rotteIngrosso } from "./rotte/ingrosso"
import { rotteOrdini } from "./rotte/ordini"
import { rotteCassa } from "./rotte/cassa"
import { rotteNegozioOnline } from "./rotte/negozio-online"
import { rotteAnalisi } from "./rotte/analisi"
import { rotteMarketing } from "./rotte/marketing"
import { rotteImpostazioni } from "./rotte/impostazioni"
import { rotteAssistenza } from "./rotte/assistenza"
import { rotteAvvisi } from "./rotte/avvisi"
import { rotteConversazioni } from "./rotte/conversazioni"
import { rotteRecensioni } from "./rotte/recensioni"
import { rotteSpese } from "./rotte/spese"
import { rotteFatture } from "./rotte/fatture"
import { permesso } from "./rotte/permesso"
import { LIMITE_RICHIESTA as LIMITE_FOTO } from "./admin/ishtar/foto/regole"

/** Le rotte di Ishtar Lab dichiarano qui il permesso richiesto: il limite vive sul server. */
export default defineMiddlewares({
  routes: [
    { matcher: "/admin/ishtar/catalogo", method: ["GET"], middlewares: [permesso("products", "view")] },
    // Esportazione del catalogo (IMP-09): legge soltanto, ma è un POST per restare nel Registro; i costi solo con i margini.
    { matcher: "/admin/ishtar/catalogo/esporta", method: ["POST"], middlewares: [permesso("products", "view")] },
    { matcher: "/admin/ishtar/catalogo", method: ["POST"], middlewares: [permesso("products", "manage"), permesso("inventory_items", "edit"), permesso("margini", "view")] },
    // Lotti CSV del pannello (ticket 05): le righe portano costi e l'annullamento scrive nel catalogo, come il salvataggio.
    { matcher: "/admin/ishtar/lotti", middlewares: [permesso("products", "manage"), permesso("inventory_items", "edit"), permesso("margini", "view")] },
    { matcher: "/admin/ishtar/lotti/*", middlewares: [permesso("products", "manage"), permesso("inventory_items", "edit"), permesso("margini", "view")] },
    // Profili dei fornitori per l'importazione CSV (ticket 05, IMP-03): servono a chi importa.
    { matcher: "/admin/ishtar/profili", middlewares: [permesso("products", "manage")] },
    // Foto dei prodotti (IMP-06): una per richiesta, fino a 10 MB in base64; elenco e pulizia di quelle senza prodotto.
    { matcher: "/admin/ishtar/foto", method: ["POST"], bodyParser: { sizeLimit: LIMITE_FOTO }, middlewares: [permesso("products", "manage")] },
    { matcher: "/admin/ishtar/foto/orfane", middlewares: [permesso("products", "manage")] },
    { matcher: "/admin/*", middlewares: [registraModifiche] },
    { matcher: "/vendor/*", middlewares: [registraModifiche] },

    { matcher: "/admin/connectors", method: ["GET"], middlewares: [permesso("connettori", "view")] },
    { matcher: "/admin/connectors/*", middlewares: [permesso("connettori", "manage")] },
    // L'import crea prodotti e clienti: servono anche quei permessi, oltre a quello sui connettori.
    { matcher: "/admin/connectors/:id/importa", method: ["POST"], middlewares: [permesso("products", "manage"), permesso("customers", "edit")] },
    { matcher: "/admin/connectors/:id/importa/*", method: ["POST"], middlewares: [permesso("products", "manage"), permesso("customers", "edit")] },

    { matcher: "/admin/team", method: ["GET"], middlewares: [permesso("users", "view")] },
    { matcher: "/admin/team", method: ["POST"], middlewares: [permesso("users", "edit")] },
    { matcher: "/admin/team/inviti/:id", middlewares: [permesso("users", "edit")] },
    { matcher: "/admin/team/:id", method: ["POST"], middlewares: [permesso("users", "edit")] },
    { matcher: "/admin/team/:id", method: ["DELETE"], middlewares: [permesso("users", "manage")] },
    { matcher: "/admin/registro", middlewares: [permesso("registro", "view")] },

    ...rotteCatalogo,
    ...rotteDimostrativi,
    ...rotteMagazzino,
    ...rotteClienti,
    ...rotteOutfit,
    ...rotteSconti,
    ...rotteIngrosso,
    ...rotteOrdini,
    ...rotteCassa,
    ...rotteNegozioOnline,
    ...rotteAnalisi,
    ...rotteMarketing,
    ...rotteImpostazioni,
    ...rotteAssistenza,
    ...rotteAvvisi,
    ...rotteConversazioni,
    ...rotteRecensioni,
    ...rotteSpese,
    ...rotteFatture,
  ],
})
