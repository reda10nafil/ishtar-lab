import { alCentesimo } from "../../../../utili"
import { chiudiConto } from "../conto"

/** Totale che Medusa dà all'ordine: prezzi meno sconti di ogni riga, senza arrotondare prima. */
const daMedusa = (righe: [number, number][], perCento: number) => alCentesimo(righe.reduce((s, [prezzo, q]) => s + prezzo * q - (prezzo * q * perCento) / 100, 0))

describe("conto della cassa", () => {
  it("lo sconto si arrotonda sul totale, non riga per riga", () => {
    expect(chiudiConto(34.69, [2.9985, 2.205])).toEqual({ totale: 29.49, sconto: 5.2 })
    expect(chiudiConto(10, [3.3333333333, 3.3333333333, 3.3333333334])).toEqual({ totale: 0, sconto: 10 })
    expect(chiudiConto(10, [12])).toEqual({ totale: 0, sconto: 10 })
    expect(chiudiConto(12.5, [])).toEqual({ totale: 12.5, sconto: 0 })
  })

  it("coincide con l'ordine per ogni combinazione di prezzi, quantità e percentuali", () => {
    const prezzi = [0.99, 4.95, 7.35, 12.5, 19.99, 33.33, 149.9]
    const diversi: unknown[] = []
    for (const a of prezzi) for (const b of prezzi) for (const q of [1, 2, 3, 7]) for (const p of [5, 7, 10, 12.5, 15, 20, 33]) {
      const righe: [number, number][] = [[a, q], [b, 1]]
      const conto = chiudiConto(alCentesimo(righe.reduce((s, [x, n]) => s + alCentesimo(x * n), 0)), righe.map(([x, n]) => (alCentesimo(x * n) * p) / 100))
      if (conto.totale !== daMedusa(righe, p)) diversi.push([righe, p, conto.totale, daMedusa(righe, p)])
      if (alCentesimo(conto.totale + conto.sconto) !== alCentesimo(righe.reduce((s, [x, n]) => s + x * n, 0))) diversi.push(["somma", righe, p])
    }
    expect(diversi).toEqual([])
  })
})
