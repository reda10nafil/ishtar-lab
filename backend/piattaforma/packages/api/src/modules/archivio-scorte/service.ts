import { MedusaService } from "@medusajs/framework/utils"
import type { VoceStorico } from "../../workflows/catalogo/movimenti"
import { MovimentoScorta } from "./models/movimento-scorta"

// «MovimentoScorta» → «MovimentoScortas» sia per TypeScript sia per Medusa (test in __tests__/nomi.unit.spec.ts).
export default class ArchivioScorteModuleService extends MedusaService({ MovimentoScorta }) {
  /** Mette via i movimenti di un livello. Un movimento già archiviato non entra due volte: chi chiama tiene il lucchetto della voce. */
  async archivia(articolo_id: string, deposito_id: string, movimenti: VoceStorico[]) {
    const perId = new Map(movimenti.map((m) => [m.id, m]))
    const gia = await this.listMovimentoScortas({ articolo_id, deposito_id, movimento_id: [...perId.keys()] }, { select: ["movimento_id"], take: null as never })
    for (const m of gia) perId.delete(m.movimento_id)
    if (!perId.size) return
    await this.createMovimentoScortas([...perId.values()].map((voce) => ({ articolo_id, deposito_id, movimento_id: voce.id, voce: voce as unknown as Record<string, unknown> })))
  }
}
