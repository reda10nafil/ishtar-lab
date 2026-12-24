import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { chiE, conArchivio, unisciStorico } from "../movimenti"

const richiesta = (actor_id: string, actor_type: string, tabelle: Record<string, { id: string; email: string }[]>, archivio: object[] = []) => ({
  auth_context: { actor_id, actor_type },
  scope: { resolve: (k: string) => k === ContainerRegistrationKeys.QUERY
    ? { graph: async ({ entity, filters }: any) => ({ data: (tabelle[entity] ?? []).filter((r) => r.id === filters.id) }) }
    : { listMovimentoScortas: async () => archivio } },
}) as any

describe("chi firma un movimento", () => {
  const tabelle = { user: [{ id: "user_1", email: "io@prova.it" }], member: [{ id: "mem_1", email: "azienda@prova.it" }] }
  it("un amministratore con la sua email, non «Company»", async () => {
    expect(await chiE(richiesta("user_1", "user", tabelle))).toBe("io@prova.it")
  })
  it("un membro di un'azienda con la sua", async () => {
    expect(await chiE(richiesta("mem_1", "member", tabelle))).toBe("azienda@prova.it")
  })
  it("un account tolto: resta scritto di che parte era", async () => {
    expect([await chiE(richiesta("user_x", "user", tabelle)), await chiE(richiesta("mem_x", "member", tabelle))]).toEqual(["Team", "Company"])
  })
})

describe("storico con l'archivio", () => {
  const riga = (id: string, movimenti: object[]) => ({ id, articolo_id: id.split("@")[0], deposito_id: id.split("@")[1], movimenti }) as any
  it("ogni livello ritrova i suoi movimenti vecchi", async () => {
    const archivio = [{ articolo_id: "a", deposito_id: "d1", voce: { id: "v1" } }, { articolo_id: "a", deposito_id: "d2", voce: { id: "v2" } }]
    const righe = await conArchivio(richiesta("u", "user", {}, archivio), [riga("a@d1", [{ id: "n1" }]), riga("a@d2", [])])
    expect(righe.map((r) => r.movimenti.map((m) => m.id))).toEqual([["n1", "v1"], ["v2"]])
  })
  it("un movimento che sta in tutti e due i posti compare una volta sola", () => {
    expect(unisciStorico(riga("a@d", [{ id: "1" }, { id: "2" }]), [{ id: "2" }, { id: "3" }] as any).movimenti.map((m) => m.id)).toEqual(["1", "2", "3"])
  })
})
