import { readFileSync } from "node:fs"
import type { ExecArgs } from "@medusajs/framework/types"
import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { GET as leggiElenco } from "../api/admin/ordini/route"
import { GET as leggiScheda } from "../api/admin/ordini/[id]/route"
import { DB_PROVA } from "./prova-resi"

/**
 * Seconda metà della quadratura: un altro processo, con la memoria di Redis svuotata, rilegge gli ordini scritti da
 * `prova-quadratura.ts` e controlla che siano identici campo per campo. Gira SOLO sulla copia temporanea del database.
 */
export default async function ({ container }: ExecArgs) {
  const { rows: qui } = await container.resolve(ContainerRegistrationKeys.PG_CONNECTION).raw("select current_database() as nome")
  if (qui[0].nome !== DB_PROVA) throw Error("Questa prova gira solo sulla copia temporanea del database")
  const { risposte } = JSON.parse(readFileSync(process.env.ISHTAR_PROVA_USCITA!, "utf8")) as { risposte: Record<string, unknown> }
  const [utente] = await container.resolve(Modules.USER).listUsers({}, { take: 1 })
  const rotta = async (GET: (req: AuthenticatedMedusaRequest, res: MedusaResponse) => Promise<unknown>, altro: object) => {
    let corpo: unknown
    const res = { json: (x: unknown) => { corpo = x; return res }, status: () => res } as unknown as MedusaResponse
    await GET({ scope: container, auth_context: { actor_id: utente.id, actor_type: "user" }, permissions: { margini: "manage" }, query: {}, params: {}, ...altro } as unknown as AuthenticatedMedusaRequest, res)
    return JSON.parse(JSON.stringify(corpo))
  }
  const diverse = (prima: unknown, dopo: unknown, via = ""): string[] => {
    if (prima === null || dopo === null || typeof prima !== "object" || typeof dopo !== "object") return Object.is(prima, dopo) ? [] : [`${via}: ${JSON.stringify(prima)} → ${JSON.stringify(dopo)}`]
    return [...new Set([...Object.keys(prima), ...Object.keys(dopo)])].flatMap((k) => diverse((prima as Record<string, unknown>)[k], (dopo as Record<string, unknown>)[k], `${via}/${k}`))
  }
  let falliti = 0, ordini = 0
  for (const [via, prima] of Object.entries(risposte)) {
    const id = /^\/api\/m\/ordini\/([^/?]+)$/.exec(via)?.[1]
    if (!id && via !== "/api/m/ordini?tutte=1") continue
    const cambiate = diverse(prima, id ? await rotta(leggiScheda, { params: { id: decodeURIComponent(id) } }) : await rotta(leggiElenco, { query: { tutte: "1" } }))
    if (id) ordini += 1
    if (cambiate.length) falliti += 1
    if (cambiate.length) console.log(`NO  dopo il riavvio ${id ?? "l'elenco"} è cambiato → ${cambiate.slice(0, 4).join(" ; ")}`)
  }
  if (!falliti) console.log(`OK  dopo il riavvio: elenco e ${ordini} ordini identici, campo per campo`)
  console.log(falliti || !ordini ? `ESITO: ${falliti} controlli falliti` : "ESITO: tutti i controlli passati")
}
