import type { OperazioneScorte } from "../../magazzino/lib/operazioni"

/*
 * Vendite e annulli della cassa nello storico del Magazzino, senza database (test in __tests__/storico.unit.spec.ts).
 * La giacenza la sposta Medusa con l'evasione (o l'annullo con adjustInventory): qui si scrivono solo le voci dello
 * storico, come movimenti «già applicati» del workflow «ishtar-scorte», sotto il lucchetto di ogni voce.
 */

export type VoceStorico = { voce: string; deposito: string; azienda: string; quantita: number }

type RigaConto = { quantita: number; offerta: { deposito_id: string | null; azienda_id: string; voci: { voce_id: string; per_unita: number }[] } }

const somma = (voci: VoceStorico[]) => {
  const unite = new Map<string, VoceStorico>()
  for (const v of voci) {
    const chiave = `${v.voce}@${v.deposito}`
    const presente = unite.get(chiave)
    unite.set(chiave, presente ? { ...presente, quantita: presente.quantita + v.quantita } : v)
  }
  return [...unite.values()]
}

/** Voci uscite con una vendita: le stesse delle riserve scritte prima dell'evasione. */
export const vociDelConto = (righe: RigaConto[]): VoceStorico[] =>
  somma(
    righe.flatMap((r) =>
      r.offerta.deposito_id
        ? r.offerta.voci.map((v) => ({ voce: v.voce_id, deposito: r.offerta.deposito_id as string, azienda: r.offerta.azienda_id, quantita: v.per_unita * r.quantita }))
        : []
    )
  )

type Evasione = { canceled_at: string | null; location_id: string; items?: ({ inventory_item_id: string | null; quantity: number } | null)[] } | null

/** Voci che l'annullo rimette in magazzino: quelle delle evasioni ancora valide (le stesse di rimettiScorte). */
export const vociDaEvasioni = (evasioni: Evasione[]): VoceStorico[] =>
  somma(
    evasioni.flatMap((e) =>
      !e || e.canceled_at
        ? []
        : (e.items ?? []).flatMap((i) => (i?.inventory_item_id ? [{ voce: i.inventory_item_id, deposito: e.location_id, azienda: "", quantita: Number(i.quantity) }] : []))
    )
  )

/**
 * Operazioni per il workflow: id fisso per ordine, voce e deposito, così un nuovo invio non duplica la voce. L'azienda
 * serve al workflow solo per creare un livello mancante; qui il livello c'è già, perché la merce ne è appena uscita.
 */
export function operazioniStorico(voci: VoceStorico[], { ordine, numero, vendita }: { ordine: string; numero: number; vendita: boolean }): OperazioneScorte[] {
  return voci
    .filter((v) => v.quantita > 0)
    .map((v) => ({
      voce: v.voce,
      deposito: v.deposito,
      azienda: v.azienda,
      nome_deposito: "",
      movimenti: [{
        id: `cassa-${vendita ? "v" : "a"}-${ordine}-${v.voce}-${v.deposito}`,
        differenza: vendita ? -v.quantita : v.quantita,
        in_arrivo: 0,
        motivo: "altro",
        nota: vendita ? `Sale #${numero} on the till` : `Sale #${numero} voided: back in stock`,
        gia_applicato: true,
      }],
    }))
}
