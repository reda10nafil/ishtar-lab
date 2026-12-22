import { Module } from "@medusajs/framework/utils"
import FattureModuleService from "./service"

export const FATTURE_MODULE = "fatture"

export default Module(FATTURE_MODULE, { service: FattureModuleService })
