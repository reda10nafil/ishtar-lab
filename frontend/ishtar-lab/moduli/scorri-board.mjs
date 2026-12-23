// Board più larga dello schermo (telefono, tavoletta): il dito che parte da una scheda e va di lato sposta la board. Serve
// alla board originale dell'ingrosso (piani, ticket 02, 23/12/2026): lì la scheda lascia al browser solo lo scorrimento
// verticale, che serve al trascinamento dopo la pressione lunga, e il gesto di lato non faceva niente. La board degli
// ordini lo fa già da sé (board.js). `carta` è la scheda toccata.
export const SOGLIA = 8;
export function scorriBoard(carta) {
  const board = carta.closest('.board');
  let partenza = null, deciso = false;
  return {
    /** Spostamento del dito dall'inizio. true: il gesto è uno scorrimento e il trascinamento non deve partire. */
    muovi(dx, dy) {
      if (!deciso && Math.hypot(dx, dy) > SOGLIA) {
        deciso = true;
        if (board && Math.abs(dx) > Math.abs(dy) && board.scrollWidth > board.clientWidth + 1) { partenza = board.scrollLeft; board.style.scrollSnapType = 'none'; }
      }
      if (partenza === null) return false;
      board.scrollLeft = partenza - dx;
      return true;
    },
    /** Fine del gesto: torna l'aggancio alle colonne. true se era uno scorrimento, così il tocco non apre la scheda. */
    fine() {
      if (partenza === null) return false;
      partenza = null;
      board.style.scrollSnapType = '';
      return true;
    },
  };
}
