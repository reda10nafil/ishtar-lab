// Aiuto (ticket 21, 23/12/2026): i pezzi che il bundle `help` prende da qui (tools/bundle-t21.mjs), disegnati con i componenti
// originali che il bundle passa a creaAiuto(). Testi, domande e ricerca in moduli/aiuto.mjs.
//
// Riquadri: gli argomenti; premerne uno mostra solo le sue domande, premerlo ancora le rimette tutte.
// Stato: una lettura vera del server all'apertura della pagina, uguale in demo e con i dati reali. Finché non risponde non si
// scrive nulla; non parla di pagamenti né di email, che dipendono da servizi non collegati.
// Indicatori (ticket 07, ANA-01): «Come si contano i numeri», un elenco unico sotto le domande, con la voce a scomparsa delle
// domande che il bundle passa (Voce), così ha lo stesso aspetto e la stessa animazione. Le righe di ogni numero (dove, formula,
// fonte, valuta, fuso, esclusioni, aggiornamento) stanno dentro la risposta; testi e regole in moduli/indicatori.mjs.
import { RIQUADRI, PERCORSO_STATO, statoServizi, TESTI_AIUTO as T } from './aiuto.mjs';
import { creaSalute } from './salute.js';
import { INDICATORI, CAMPI, TESTI_INDICATORI as TI } from './indicatori.mjs';

const ATTESA = 8000;
const TONI = { attivo: 'good', spento: 'bad', errore: 'warn' };

/** k: { R (runtime jsx del kit), L (React), Icona, Pillola } */
export function creaAiuto(k) {
  const { R, L } = k;
  const j = R.jsx, js = R.jsxs;
  const salute = creaSalute(k);

  const Riquadri = ({ scelto, cambia }) => j('div', { className: 'il-aiuto__riquadri', role: 'group', 'aria-label': T.argomenti, children: RIQUADRI.map(a => js('button', {
    type: 'button', className: 'tile il-aiuto__riquadro', 'aria-pressed': scelto === a.id, onClick: () => cambia(scelto === a.id ? null : a.id),
    children: [j('span', { className: 'il-aiuto__icona', children: j(k.Icona, { name: a.icona }) }), j('b', { children: a.titolo }), j('small', { children: a.nota })],
  }, a.id)) });

  function Stato() {
    const [stato, scrivi] = L.useState(null);
    L.useEffect(() => {
      const fine = new AbortController();
      const timer = setTimeout(() => fine.abort('attesa'), ATTESA);
      fetch(PERCORSO_STATO, { headers: { 'X-Ishtar-Local': '1' }, signal: fine.signal })
        .then(r => scrivi(statoServizi(r)), () => { if (fine.signal.reason !== 'pagina') scrivi(statoServizi(null)); })
        .finally(() => clearTimeout(timer));
      return () => { clearTimeout(timer); fine.abort('pagina'); };
    }, []);
    // Il posto c'è già prima della risposta: la pagina non si sposta quando arriva. Sotto, quando il server risponde, i servizi
    // uno per uno (OPS-10, moduli/salute.js).
    return js('div', { className: 'il-aiuto__stato', children: [
      j('div', { role: 'status', children: stato && j(k.Pillola, { tone: TONI[stato], children: T.stato[stato] }) }, 'pillola'),
      stato === 'attivo' && j(salute.Elenco, {}, 'servizi'),
    ] });
  }

  function Indicatori({ Voce }) {
    const [aperto, apri] = L.useState(null);
    const righe = x => [['dove', TI.dove], ...CAMPI].map(([k, nome]) => js('span', { className: 'il-ind', children: [j('b', { children: nome }), ' ', x[k]] }, k));
    return js('section', { className: 'card il-aiuto__indicatori', id: 'indicatori', children: [
      j('div', { className: 'chead', children: js('div', { className: 'chead__text', children: [j('h2', { children: TI.titolo }), j('p', { children: TI.sotto })] }) }),
      j('div', { className: 'faq', children: INDICATORI.map(x => j(Voce, {
        f: { i: x.id, topic: x.pagine, t: x.nome, a: righe(x) }, open: aperto === x.id, onToggle: () => apri(aperto === x.id ? null : x.id),
      }, x.id)) }),
    ] });
  }

  return { Riquadri, Stato, Indicatori };
}
