// Riga «Aggiornato alle…» dei riquadri di Dashboard e Analisi (piani, ticket 07, voce ANA-05): da dove vengono i numeri e
// di quando sono (moduli/letture.mjs). Si ridisegna a ogni lettura del motore (evento ishtar:letture), così l'ora avanza
// solo con una lettura riuscita e un errore si vede subito. Componente col React del kit: creaAggiornato(R, L).
import { letturaAttuale, testoLettura } from './letture.mjs';

export function creaAggiornato(R, L) {
  return function Aggiornato({ chiavi }) {
    const [, ridisegna] = L.useState(0);
    L.useEffect(() => {
      const f = () => ridisegna(x => x + 1);
      window.addEventListener('ishtar:letture', f);
      return () => window.removeEventListener('ishtar:letture', f);
    }, []);
    const l = letturaAttuale(chiavi);
    return R.jsx('small', { className: `il-agg il-agg--${l.stato}`, children: testoLettura(l) });
  };
}
