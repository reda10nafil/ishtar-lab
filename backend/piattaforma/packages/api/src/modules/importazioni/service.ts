import { MedusaService } from "@medusajs/framework/utils"
import { CollegamentoEsterno } from "./models/collegamento-esterno"
import { FotoCaricata } from "./models/foto-caricata"
import { LottoCsv } from "./models/lotto-csv"
import { LottoImportazione } from "./models/lotto-importazione"
import { OrdineEsterno } from "./models/ordine-esterno"
import { ProfiloCsv } from "./models/profilo-csv"
import { RigaCsv } from "./models/riga-csv"

/**
 * I nomi delle chiavi decidono i metodi generati (listLegames, listOrdineImports, listLottoImportaziones): sono scelti
 * perché il plurale dei tipi TypeScript e quello calcolato da Medusa all'avvio coincidano (con i nomi in «-o» no).
 * Pannello (ticket 05 dei piani): listLottoCsvs, listRigaCsvs, listProfiloCsvs, listFotoCaricatas (test in __tests__/nomi.unit.spec.ts).
 */
export default class ImportazioniModuleService extends MedusaService({
  Legame: CollegamentoEsterno,
  OrdineImport: OrdineEsterno,
  LottoImportazione,
  LottoCsv,
  RigaCsv,
  ProfiloCsv,
  FotoCaricata,
}) {}
