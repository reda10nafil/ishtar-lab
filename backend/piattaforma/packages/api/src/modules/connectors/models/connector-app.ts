import { model } from "@medusajs/framework/utils"

/**
 * App sviluppatore del titolare presso un servizio (client id e segreto): si inserisce una volta e resta anche quando
 * l'account viene scollegato. `secret` è sempre cifrato.
 */
export const ConnectorApp = model.define("connector_app", {
  id: model.id({ prefix: "capp" }).primaryKey(),
  provider: model.text().unique(),
  secret: model.text(),
})
