// Aiuto per i test che cercano nei bundle serviti i testi messi da un ticket: un ticket venuto dopo può riscriverli apposta.
// `superata(file, testo, ...dopo)`: vero se una coppia dei ticket passati in `dopo` parte da quel testo (o lo contiene).
export const superata = (file, testo, ...dopo) => dopo.some(m => (m[file] ?? []).some(([da]) => da.includes(testo) || testo.includes(da)));
