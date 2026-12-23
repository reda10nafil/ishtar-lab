// Una riga dell'attività del team: la stessa nella Dashboard (moduli/cruscotto.js) e in Impostazioni › Dati
// (moduli/impostazioni.js). `k`: { R (runtime jsx del kit), quando (ms → «3 h fa») }.
import { tr } from '../lingua/lingua.mjs';

const maiuscola = s => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Le voci del database dicono cosa è successo («collection deleted»), non «chi ha fatto cosa»: lì il fatto va per primo e
 * la persona sta nella riga piccola. Le altre restano «Nome ha fatto questo».
 */
export const rigaAttivita = ({ R, quando }) => (voce, persona) => {
  const j = R.jsx;
  const nome = persona?.name.split(' ')[0];
  if (voce.fatto) return [j('b', { children: maiuscola(tr(voce.what)) }, 'cosa'), j('small', { children: [nome, quando(voce.t)].filter(Boolean).join(' · ') }, 'chi')];
  // Le voci d'esempio parlano ancora di colate (il pannello era di una bottega di candele): qui sono riordini.
  const cosa = voce.what.replace(/^started a pour of /, 'restocked ');
  return [j('b', { children: nome ?? tr('Someone') }, 'chi'), ' ', voce.href ? j('a', { href: `#/${voce.href}`, children: cosa }, 'cosa') : cosa, j('small', { children: quando(voce.t) }, 'quando')];
};
