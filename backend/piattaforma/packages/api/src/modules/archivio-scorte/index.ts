import { Module } from "@medusajs/framework/utils"
import ArchivioScorteModuleService from "./service"

export const ARCHIVIO_SCORTE_MODULE = "archivioscorte"

export default Module(ARCHIVIO_SCORTE_MODULE, { service: ArchivioScorteModuleService })
