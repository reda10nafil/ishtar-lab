import { Module } from "@medusajs/framework/utils"
import RecensioniModuleService from "./service"

export const RECENSIONI_MODULE = "recensioni"

export default Module(RECENSIONI_MODULE, { service: RecensioniModuleService })
