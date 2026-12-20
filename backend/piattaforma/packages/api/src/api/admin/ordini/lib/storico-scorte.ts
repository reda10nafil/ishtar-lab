/*
 * Movimenti di storico per un'evasione, un ritorno in magazzino o un reso (test in __tests__/storico-scorte.unit.spec.ts).
 * Medusa sposta la giacenza da solo per le righe con una riserva; per le altre la giacenza resta ferma e la sposta il
 * movimento. Lo stesso articolo può stare su una riga riservata e su una no della stessa preparazione: si divide in
 * «già applicato» (il cambio osservato, solo storico: sommarlo di nuovo lo scalerebbe due volte) e resto, che si scala
 * davvero. Il cambio osservato vale solo nel verso dello spostamento e fino alla sua misura: un'altra vendita nello
 * stesso momento non diventa uno scarico in più né in meno di quanto l'evasione abbia chiesto.
 */
export type MovimentoEvasione = { differenza: number; gia_applicato: boolean }

export function movimentiEvasione(prima: number, attuale: number, spostamento: number): MovimentoEvasione[] {
  if (!spostamento) return []
  const verso = Math.sign(spostamento)
  const osservato = verso * Math.min(Math.max(verso * (attuale - prima), 0), Math.abs(spostamento))
  const resto = spostamento - osservato
  return [
    ...(osservato ? [{ differenza: osservato, gia_applicato: true }] : []),
    ...(resto ? [{ differenza: resto, gia_applicato: false }] : []),
  ]
}
