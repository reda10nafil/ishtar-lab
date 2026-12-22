import { MedusaService } from "@medusajs/framework/utils"
import { Spesa } from "./models/spesa"

// «Spesa» → «Spesas» sia per TypeScript sia per Medusa (test in __tests__/nomi.unit.spec.ts).
// Metodi generati: listSpesas, retrieveSpesa, createSpesas, updateSpesas, softDeleteSpesas.
export default class SpeseModuleService extends MedusaService({ Spesa }) {}
