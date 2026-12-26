// Impostazioni (ticket 21, 23/12/2026): i pezzi che il bundle `settings` prende da qui (tools/bundle-t21.mjs), disegnati con i
// componenti originali che il bundle passa a creaImpostazioni(). Regole e testi in moduli/impostazioni.mjs.
//
// Fuso: campo del modulo Negozio. Valuta: riga di sola lettura. Togli: pulsante di ogni persona del team, con conferma (nei
// dati reali l'adattatore `team` lo manda al server). Movimento: riga di sola lettura in Aspetto, segue il sistema dal vivo:
// il kit legge la stessa preferenza a ogni animazione, un interruttore nostro non lo comanderebbe. Attivita: scheda in Dati.
import {
  opzioniFuso, valutaScritta, comandiPersona, senzaPersona, confermaTogli, ultimeVoci, TESTI_IMPOSTAZIONI as T,
} from './impostazioni.mjs';
import { rigaAttivita } from './attivita.js';
import { creaSalute } from './salute.js';

const reale = () => globalThis.IshtarModuli?.modalita === 'reale';
const PREFERENZA = '(prefers-reduced-motion: reduce)';

/**
 * k: { R (runtime jsx del kit), L (React), stato () => stato del kit, muta (cambio dello stato), registra (voce di attività),
 *      avvisa (messaggio in basso), conferma ({title, body, ok, danger} → promessa), Icona, Pillola, Avatar, Vuoto, quando }
 */
export function creaImpostazioni(k) {
  const { R, L } = k;
  const j = R.jsx, js = R.jsxs;
  const riga = rigaAttivita(k);
  const salute = creaSalute(k);
  // Stato del server (OPS-10): riquadro in Dati, prima dell'attività (tools/bundle-p07.mjs).
  const Salute = () => j(salute.Riquadro, { reale: reale() });

  const Riga = ({ titolo, nota, children }) => js('div', { className: 'row-set', children: [
    js('span', { className: 'row-set__text', children: [j('b', { children: titolo }), j('small', { children: nota })] }), children,
  ] });

  const Fuso = ({ valore, ora, cambia }) => js('label', { className: 'field span2', children: [
    j('span', { children: T.fuso }),
    j('select', { className: 'select', value: valore, onChange: e => cambia(e.target.value), children: opzioniFuso(valore, ora).map(o => j('option', { value: o.id, children: o.nome }, o.id)) }),
    j('small', { children: T.fusoNota }),
  ] });

  const Valuta = ({ settings }) => j(Riga, { titolo: T.valuta, nota: valutaScritta(settings) });

  function Togli({ persona }) {
    const cosa = comandiPersona(persona, reale()).togli;
    if (!cosa) return null;
    const togli = async () => {
      if (!await k.conferma(confermaTogli(persona, cosa))) return;
      k.muta(s => {
        s.staff = senzaPersona(s.staff, persona.id);
        k.registra(cosa === 'invito' ? `withdrew the invite to ${persona.name}` : `removed ${persona.name} from the team`, 'users', 'settings/team');
      });
      k.avvisa(cosa === 'invito' ? T.ritirato(persona.name) : T.tolto(persona.name));
    };
    return j('button', { type: 'button', className: 'btn btn--sm btn--ghost btn--danger', 'data-il-togli': persona.id, onClick: togli,
      'aria-label': cosa === 'invito' ? T.ritira(persona.name) : T.togli(persona.name), children: cosa === 'invito' ? T.ritiraBreve : T.togliBreve });
  }

  function Movimento() {
    const [ridotto, scrivi] = L.useState(() => matchMedia(PREFERENZA).matches);
    L.useEffect(() => {
      const m = matchMedia(PREFERENZA), cambia = () => scrivi(m.matches);
      m.addEventListener('change', cambia);
      return () => m.removeEventListener('change', cambia);
    }, []);
    return j(Riga, { titolo: T.movimento, nota: T.movimentoNota, children: j(k.Pillola, { tone: ridotto ? 'good' : 'plain', children: ridotto ? T.attivo : T.spento }) });
  }

  function Attivita() {
    const { log, staff } = k.stato();
    const voci = ultimeVoci(log);
    return js('section', { className: 'card set-card', 'data-il-attivita': '', children: [
      j('div', { className: 'chead', children: js('div', { className: 'chead__text', children: [j('h2', { children: T.attivita }), j('p', { children: T.attivitaSotto })] }) }),
      voci.length
        ? j('ul', { className: 'il-imp__attivita', children: voci.map(v => {
          const persona = (staff || []).find(x => x.id === v.who);
          return js('li', { children: [persona ? j(k.Avatar, { s: persona, size: 'sm' }) : j(k.Icona, { name: v.icon }), j('span', { children: riga(v, persona) })] }, v.id);
        }) })
        : j(k.Vuoto, { icon: 'clock', title: T.attivitaVuota, body: T.attivitaVuotaTesto }),
    ] });
  }

  return { Fuso, Valuta, Togli, Movimento, Attivita, Salute, comandi: persona => comandiPersona(persona, reale()), reale, testi: T };
}
