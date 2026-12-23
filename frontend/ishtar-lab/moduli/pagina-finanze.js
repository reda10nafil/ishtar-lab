// Pagina «Finances» del menu (gruppo Money): #/finances/overview (Profit & loss), /payouts, /expenses.
// Registrata nei bundle come Chats (tools/bundle-fase1.mjs): pagina valida e schede nel kit, modulo, voce del menu,
// nome e ricerca rapida nell'index. Testata e schede sono quelle del kit; il contenuto lo costruisce finanza.js.
// Dal 22/12/2026 (T12, D1) «Registra spesa» sta nella testata su tutte le schede, come nel riferimento: chiama
// IshtarModuli.pagine.finanze.nuova ed è spento finché il modulo non si è registrato.
import { nn as modulo, d as Testata, b as Schede, Mt as usaStato, q as Icona, wt as stato } from '../assets/kit-BLRx7j0_.js';
import { usaSezione, usaPronto, azioneModulo } from './pagina-modulo.js';
// Lingue (fase 2): testi nati in inglese come il pannello, in italiano con tr() (voci in lingua/testi/moduli-board.mjs).
import { tr } from '../lingua/lingua.mjs';

const React = modulo();
const h = React.createElement;
const VISTE = ['overview', 'payouts', 'expenses'];

export default function Finances({ sub }) {
  usaStato(); // contatore della scheda Expenses
  const vista = VISTE.includes(sub) ? sub : 'overview';
  const ref = usaSezione('finanze', vista);
  const pronto = usaPronto('finanze');
  const senzaRicevuta = (Array.isArray(stato.expenses) ? stato.expenses : []).filter(s => !s.receipt).length;
  return h(React.Fragment, null,
    h(Testata, { title: tr('Finances'), sub: tr('Money in, money out and what is left, period by period.') },
      h('button', {
        type: 'button', className: 'btn btn--primary magnetic', disabled: !pronto, 'data-il-azione': 'nuova-spesa',
        onClick: e => azioneModulo('finanze', 'nuova', e.currentTarget),
      }, h(Icona, { name: 'plus' }), tr('Add expense'))),
    h(Schede, { page: 'finances', sub: vista, counts: { expenses: senzaRicevuta } }),
    h('div', { ref, className: 'il-pagina', 'data-pagina': 'finances' }));
}
