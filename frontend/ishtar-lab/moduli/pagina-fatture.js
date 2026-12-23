// Pagina «Invoices» del menu (gruppo Money): #/invoices. Fatture ai rivenditori dell'ingrosso.
// Registrata nei bundle come Chats (tools/bundle-fase1.mjs). Testata del kit; il contenuto lo costruisce fatture.js.
// Dal 22/12/2026 (T12, passaggio B):
// - D9: «Nuova fattura» nella testata (IshtarModuli.pagine.fatture.nuova), spento finché il modulo non è registrato;
//   il sottotitolo dice rivenditori e termini di pagamento.
// - D11: la scheda della fattura è il pannello laterale del kit (export E, lo stesso aggancio di Clienti e Ordini:
//   indirizzo ↔ scheda, {title, sub, body, foot}), con indirizzo #/invoices/<numero con «-»> o, per le bozze, l'id.
//   Il router passa la chiave in params[0] (sub resta vuota), quindi la sezione non si rimonta aprendo una fattura.
//   La chiave arriva al kit solo quando il modulo è pronto e le fatture sono lette: un indirizzo aperto da fuori o
//   ricaricato non torna indietro mentre i dati arrivano. Letta e sconosciuta, o sparita (cambio di modalità, bozza
//   eliminata), la scheda si chiude e si torna a #/invoices.
import {
  nn as modulo, d as Testata, E as usaScheda, It as vai, Mt as usaStato, q as Icona,
} from '../assets/kit-BLRx7j0_.js';
import { usaSezione, usaPronto, azioneModulo } from './pagina-modulo.js';
// Lingue (fase 2): testi nati in inglese come il pannello, in italiano con tr() (voci in lingua/testi/moduli-board.mjs).
// Titolo, documento e pulsanti della scheda arrivano già tradotti da fatture.js (t()).
import { tr } from '../lingua/lingua.mjs';

const React = modulo();
const h = React.createElement;
const { useEffect } = React;

const controllo = () => window.IshtarModuli?.pagine?.fatture ?? null;

// Corpo della scheda: il documento della fattura (lo stesso della stampa), riletto a ogni cambio dello stato.
function Documento({ chiave }) {
  usaStato();
  const c = controllo();
  const f = c?.trova(chiave) ?? null;
  const sparita = Boolean(c?.lette() && !f);
  useEffect(() => { if (f) c?.aperta(f.id); }, [f?.id]);
  useEffect(() => { if (sparita) vai('invoices'); }, [sparita]);
  if (!f) return null;
  return h('div', { className: 'il-fat__scheda', dangerouslySetInnerHTML: { __html: c.documento(f) } });
}

// Piede: Stampa e Chiudi, poi le azioni dello stato (Segna pagata, Segna inviata…). Ogni azione chiude la scheda e
// apre la sua finestra (fatture.js › esegui).
function Piede({ chiave, chiudi }) {
  usaStato();
  const c = controllo();
  const f = c?.trova(chiave) ?? null;
  if (!f) return h('button', { type: 'button', className: 'btn', onClick: chiudi }, tr('Close'));
  return h(React.Fragment, null, c.azioni(f).map(a => h('button', {
    key: a.tipo, type: 'button', className: a.primario ? 'btn btn--primary' : 'btn', 'data-il-fattura': a.tipo,
    onClick: () => c.esegui(a.tipo, f, chiudi),
  }, a.etichetta)));
}

function scheda(chiave) {
  const c = controllo();
  const f = c?.trova(chiave);
  if (!f) return null;
  return {
    title: c.titolo(f),
    sub: c.sottotitolo(f),
    body: () => h(Documento, { chiave }),
    foot: chiudi => h(Piede, { chiave, chiudi }),
  };
}

export default function Invoices({ params }) {
  usaStato(); // sottotitolo e chiave della scheda seguono lo stato (fatture lette, modalità)
  const ref = usaSezione('fatture', 'elenco');
  const pronto = usaPronto('fatture');
  const c = pronto ? controllo() : null;
  usaScheda(c?.lette() ? params?.[0] : undefined, 'invoices', scheda);
  return h(React.Fragment, null,
    h(Testata, { title: tr('Invoices'), sub: c?.testata() || tr('What your stockists owe you, what is late and the documents to print.') },
      h('button', {
        type: 'button', className: 'btn btn--primary magnetic', disabled: !pronto, 'data-il-azione': 'nuova-fattura',
        onClick: e => azioneModulo('fatture', 'nuova', e.currentTarget),
      }, h(Icona, { name: 'plus' }), tr('New invoice'))),
    h('div', { ref, className: 'il-pagina', 'data-pagina': 'invoices' }));
}
