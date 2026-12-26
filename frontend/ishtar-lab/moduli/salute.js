// Stato dei servizi (OPS-10, ticket 07): il riquadro «Stato del server» di Impostazioni › Dati (con le soglie degli avvisi) e
// l'elenco sotto la pillola di Aiuto, disegnati con le classi originali (card, chead, row-set, formgrid, field, input, formfoot,
// btn) e la Pillola del kit. Frasi e controlli in moduli/salute.mjs.
//
// Il riquadro legge il server solo con «Dati reali»: nella demo dice che cosa mostrerebbe. L'elenco di Aiuto legge sempre, come la
// pillola accanto. Nessuna lettura si ripete da sola: il server rifà i controlli al massimo ogni 30 secondi.
import {
  PERCORSO_SALUTE, TESTI_SALUTE as T, righeSalute, testoControllo, motivoErrore, soglieDaCampi, scriviSoglia,
} from './salute.mjs';

const ATTESA = 8000;

async function chiama(metodo = 'GET', corpo) {
  let r;
  try {
    r = await fetch(PERCORSO_SALUTE, {
      method: metodo,
      headers: { 'X-Ishtar-Local': '1', ...(corpo ? { 'Content-Type': 'application/json' } : {}) },
      ...(corpo ? { body: JSON.stringify(corpo) } : {}),
      signal: AbortSignal.timeout(ATTESA),
    });
  } catch { throw Object.assign(Error(motivoErrore(0)), { stato: 0 }); }
  let dati = {};
  try { dati = await r.json(); } catch { /* pagina d'errore del ponte */ }
  if (!r.ok) throw Object.assign(Error(motivoErrore(r.status, dati?.message)), { stato: r.status });
  return dati;
}

/** k: { R (runtime jsx del kit), L (React), Pillola, avvisa? (messaggio in basso) } */
export function creaSalute(k) {
  const { R, L } = k;
  const j = R.jsx, js = R.jsxs;

  /** Lettura all'apertura: { salute, errore, rileggi, cambia }. `attivo` false: nessuna lettura (demo). */
  function useSalute(attivo = true) {
    const [stato, scrivi] = L.useState({ salute: null, errore: '' });
    const rileggi = L.useCallback(() => {
      let vivo = true;
      chiama().then(salute => vivo && scrivi({ salute, errore: '' }), e => vivo && scrivi(s => ({ ...s, errore: e.message })));
      return () => { vivo = false; };
    }, []);
    L.useEffect(() => (attivo ? rileggi() : undefined), [attivo, rileggi]);
    return { ...stato, rileggi, cambia: salute => scrivi({ salute, errore: '' }) };
  }

  const Righe = ({ salute }) => righeSalute(salute).map(r => js('div', { className: 'row-set', 'data-il-servizio': r.id, 'data-il-stato': r.stato, children: [
    js('span', { className: 'row-set__text', children: [j('b', { children: r.nome }), j('small', { children: r.testo })] }),
    j(k.Pillola, { tone: r.tono, children: r.etichetta }),
  ] }, r.id));

  const Nota = ({ children }) => j('p', { className: 'il-salute__nota', role: 'status', children });

  function Soglie({ salute, salvate }) {
    const [campi, scriviCampi] = L.useState(() => ({ spazio: scriviSoglia(salute.soglie.spazio_gb), coda: scriviSoglia(salute.soglie.coda) }));
    const [sbagliato, segna] = L.useState(null), [invio, inCorso] = L.useState(false);
    const campo = (nome, etichetta, nota) => js('label', { className: 'field', children: [
      j('span', { children: etichetta }),
      j('input', { className: `input${sbagliato?.campo === nome ? ' is-bad' : ''}`, inputMode: 'decimal', value: campi[nome], 'aria-invalid': sbagliato?.campo === nome || undefined,
        'aria-describedby': sbagliato?.campo === nome ? 'il-salute-errore' : undefined, 'data-il-soglia': nome,
        onChange: e => { scriviCampi(c => ({ ...c, [nome]: e.target.value })); segna(null); } }),
      j('small', { children: nota }),
    ] });
    const invia = async e => {
      e.preventDefault();
      const esito = soglieDaCampi(campi.spazio, campi.coda);
      if (esito.errore) return segna(esito);
      inCorso(true);
      try {
        const { soglie } = await chiama('POST', esito.soglie);
        scriviCampi({ spazio: scriviSoglia(soglie.spazio_gb), coda: scriviSoglia(soglie.coda) });
        k.avvisa?.(T.salvate);
        salvate();
      } catch (errore) {
        k.avvisa?.(T.nonSalvate(errore.message));
      } finally { inCorso(false); }
    };
    return js('form', { className: 'il-salute__soglie', noValidate: true, onSubmit: invia, children: [
      js('div', { className: 'chead__text', children: [j('h3', { children: T.soglie }), j('p', { children: T.soglieNota })] }),
      js('div', { className: 'formgrid', children: [campo('spazio', T.spazio, T.spazioNota), campo('coda', T.coda, T.codaNota)] }),
      sbagliato && j('p', { id: 'il-salute-errore', className: 'il-salute__errore', role: 'alert', children: sbagliato.errore }),
      j('div', { className: 'formfoot', children: js('button', { type: 'submit', className: 'btn btn--primary', disabled: invio, children: [k.Icona && j(k.Icona, { name: 'check' }, 'icona'), T.salva] }) }),
    ] });
  }

  /** Riquadro di Impostazioni › Dati. `reale`: con «Dati reali». */
  function Riquadro({ reale }) {
    const { salute, errore, rileggi } = useSalute(reale);
    return js('section', { className: 'card set-card', 'data-il-salute': '', children: [
      j('div', { className: 'chead', children: js('div', { className: 'chead__text', children: [j('h2', { children: T.titolo }), j('p', { children: reale ? T.sotto : T.sottoDemo })] }) }),
      reale && (errore ? j(Nota, { children: T.nonLetto(errore) })
        : salute ? [j(Righe, { salute }, 'righe'), j(Nota, { children: testoControllo(salute) }, 'ora'), j(Soglie, { salute, salvate: rileggi }, 'soglie')]
          : j(Nota, { children: T.inLettura })),
    ] });
  }

  /**
   * Elenco sotto la pillola di Aiuto: una pillola per servizio, il dettaglio nel suggerimento e nel riquadro delle Impostazioni.
   * Se la lettura non riesce non si scrive nulla, tranne il ruolo senza permesso: che il server non risponda lo dice la pillola.
   */
  function Elenco() {
    const { salute, errore } = useSalute(true);
    if (!salute) return errore === T.senzaPermesso ? j(Nota, { children: T.nonLetto(errore) }) : null;
    return js('div', { className: 'il-salute--aiuto', 'data-il-salute-aiuto': '', children: [
      j('ul', { className: 'il-salute__pillole', 'aria-label': T.titolo, children: righeSalute(salute).map(r => j('li', {
        'data-il-servizio': r.id, 'data-il-stato': r.stato, title: r.testo, children: j(k.Pillola, { tone: r.tono, children: `${r.nome}: ${r.etichetta}` }),
      }, r.id)) }),
      j('a', { className: 'il-salute__link', href: '#/settings/data', children: T.dettagli }),
    ] });
  }

  return { Riquadro, Elenco };
}
