import { MedusaService } from "@medusajs/framework/utils"
import { Fattura } from "./models/fattura"

// «Fattura» → «Fatturas» sia per TypeScript sia per Medusa (test in __tests__/nomi.unit.spec.ts).
// Metodi generati: listFatturas, retrieveFattura, createFatturas, updateFatturas, softDeleteFatturas.
export default class FattureModuleService extends MedusaService({ Fattura }) {}
