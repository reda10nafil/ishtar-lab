// Pagina «Invoices» del menu (gruppo Money): #/invoices. Fatture ai rivenditori dell'ingrosso.
// Registrata nei bundle come Chats (tools/bundle-fase1.mjs). Testata del kit; il contenuto lo costruisce fatture.js.
import { nn as modulo, d as Testata } from '../assets/kit-BLRx7j0_.js';
import { usaSezione } from './pagina-modulo.js';
// Lingue (fase 2): testi nati in inglese come il pannello, in italiano con tr() (voci in lingua/testi/moduli-board.mjs).
import { tr } from '../lingua/lingua.mjs';

const React = modulo();
const h = React.createElement;

export default function Invoices() {
  const ref = usaSezione('fatture', 'elenco');
  return h(React.Fragment, null,
    h(Testata, { title: tr('Invoices'), sub: tr('What your stockists owe you, what is late and the documents to print.') }),
    h('div', { ref, className: 'il-pagina', 'data-pagina': 'invoices' }));
}
