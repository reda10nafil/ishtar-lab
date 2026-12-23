// Visitatori presenti sul negozio online (ticket 16, 23/12/2026). Un solo contatore per la barra in alto e per il riquadro
// «Adesso» della Dashboard: prima ognuno aveva il suo e la stessa schermata diceva due numeri diversi. Nella demo è
// simulato, coi limiti e il passo del pannello originale (fra 14 e 38, un colpo ogni 4,2 secondi). Con «Dati reali» le
// visite non sono misurate: il contatore non parte e vale null (nessun numero inventato).
const PASSO = 4200, MINIMO = 14, MASSIMO = 38;
const storia = [18, 20, 19, 22, 24, 21, 23, 25, 22, 23]; // l'ultimo è il valore di adesso
const ascolto = new Set();
let orologio = null;

export const prossimo = (n, a = Math.random(), b = Math.random()) => Math.max(MINIMO, Math.min(MASSIMO, n + (a < 0.5 ? -1 : 1) * (b < 0.7 ? 1 : 2)));

function batti() {
  storia.push(prossimo(storia.at(-1)));
  storia.shift();
  for (const f of ascolto) f();
}

const misurate = () => globalThis.IshtarModuli?.modalita !== 'reale';
const adesso = () => (misurate() ? { presenti: storia.at(-1), storia: [...storia] } : { presenti: null, storia: [] });

/** Da chiamare dentro un componente (L = React): {presenti, storia}; si ridisegna da solo a ogni colpo. */
export function usaPresenze(L) {
  const [, ridisegna] = L.useState(0);
  L.useEffect(() => {
    const f = () => ridisegna(n => n + 1);
    ascolto.add(f);
    if (!orologio && misurate()) orologio = setInterval(batti, PASSO);
    return () => {
      ascolto.delete(f);
      if (!ascolto.size) { clearInterval(orologio); orologio = null; }
    };
  }, []);
  return adesso();
}

/** Per la barra in alto: il numero, o null se le visite non sono misurate. */
export const usaPresenti = L => usaPresenze(L).presenti;
