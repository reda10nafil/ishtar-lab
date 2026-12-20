import { Module } from "@medusajs/framework/utils"
import ImportazioniModuleService from "./service"

export const IMPORTAZIONI_MODULE = "importazioni"

export default Module(IMPORTAZIONI_MODULE, { service: ImportazioniModuleService })
