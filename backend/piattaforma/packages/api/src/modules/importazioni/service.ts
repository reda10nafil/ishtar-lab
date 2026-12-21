import { MedusaService } from "@medusajs/framework/utils"
import { CollegamentoEsterno } from "./models/collegamento-esterno"
import { LottoImportazione } from "./models/lotto-importazione"
import { OrdineEsterno } from "./models/ordine-esterno"

/**
 * I nomi delle chiavi decidono i metodi generati (listLegames, listOrdineImports, listLottoImportaziones): sono scelti
 * perché il plurale dei tipi TypeScript e quello calcolato da Medusa all'avvio coincidano (con i nomi in «-o» no).
 */
export default class ImportazioniModuleService extends MedusaService({ Legame: CollegamentoEsterno, OrdineImport: OrdineEsterno, LottoImportazione }) {}
