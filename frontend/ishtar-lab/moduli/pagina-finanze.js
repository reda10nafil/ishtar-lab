// Pagina «Finances» del menu (gruppo Money): #/finances/overview (Profit & loss), /payouts, /expenses.
// Registrata nei bundle come Chats (tools/bundle-fase1.mjs): pagina valida e schede nel kit, modulo, voce del menu,
// nome e ricerca rapida nell'index. Testata e schede sono quelle del kit; il contenuto lo costruisce finanza.js.
import { nn as modulo, d as Testata, b as Schede, Mt as usaStato, wt as stato } from '../assets/kit-BLRx7j0_.js';
import { usaSezione } from './pagina-modulo.js';
// Lingue (fase 2): testi nati in inglese come il pannello, in italiano con tr() (voci in lingua/testi/moduli-board.mjs).
import { tr } from '../lingua/lingua.mjs';

const React = modulo();
const h = React.createElement;
const VISTE = ['overview', 'payouts', 'expenses'];

export default function Finances({ sub }) {
  usaStato(); // contatore della scheda Expenses
  const vista = VISTE.includes(sub) ? sub : 'overview';
  const ref = usaSezione('finanze', vista);
  const senzaRicevuta = (Array.isArray(stato.expenses) ? stato.expenses : []).filter(s => !s.receipt).length;
  return h(React.Fragment, null,
    h(Testata, { title: tr('Finances'), sub: tr('Money in, money out and what is left, period by period.') }),
    h(Schede, { page: 'finances', sub: vista, counts: { expenses: senzaRicevuta } }),
    h('div', { ref, className: 'il-pagina', 'data-pagina': 'finances' }));
}
