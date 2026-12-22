import { Module } from "@medusajs/framework/utils"
import SpeseModuleService from "./service"

export const SPESE_MODULE = "spese"

export default Module(SPESE_MODULE, { service: SpeseModuleService })
