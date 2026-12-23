import type { Avviso } from "../fonti"

export type RecensioneDaApprovare = { id: string; nome: string; voto: number; titolo: string | null; testo: string; created_at: Date | string }

const MASSIMO_ESTRATTO = 120

const estratto = (testo: string) => {
  const riga = testo.replace(/\s+/g, " ").trim()
  return riga.length > MASSIMO_ESTRATTO ? `${riga.slice(0, MASSIMO_ESTRATTO - 1).trimEnd()}…` : riga
}

/** Una recensione in attesa: l'avviso sparisce da solo quando viene pubblicata, nascosta o eliminata. */
export const recensioneInAvviso = (r: RecensioneDaApprovare): Avviso => ({
  chiave: `recensione:${r.id}`,
  titolo: `New ${r.voto}-star review from ${r.nome.trim() || "a customer"}`,
  dettaglio: r.titolo?.trim() || estratto(r.testo) || null,
  a: "/recensioni",
  quando: new Date(r.created_at).toISOString(),
  gravita: "attesa",
})
