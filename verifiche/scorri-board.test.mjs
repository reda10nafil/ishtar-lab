// Piani, ticket 02: board dell'ingrosso col dito. La regola del gesto e il bundle servito.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scorriBoard, SOGLIA } from '../frontend/ishtar-lab/moduli/scorri-board.mjs';
import { MODIFICHE_P02 } from '../tools/bundle-p02.mjs';

const prepara = (misure = {}) => {
  const board = { scrollLeft: 100, scrollWidth: 1260, clientWidth: 390, style: { scrollSnapType: '' }, ...misure };
  return { board, gesto: scorriBoard({ closest: s => (s === '.board' ? board : null) }) };
};

test('il dito di lato sposta la board, e solo dopo la soglia', () => {
  const { board, gesto } = prepara();
  assert.equal(gesto.muovi(-SOGLIA, 0), false);
  assert.equal(board.scrollLeft, 100);
  assert.equal(gesto.muovi(-60, 5), true);
  assert.equal(board.scrollLeft, 160);
  assert.equal(board.style.scrollSnapType, 'none');
  assert.equal(gesto.muovi(-90, 200), true); // deciso una volta: da lì in poi resta uno scorrimento di lato
  assert.equal(board.scrollLeft, 190);
  assert.equal(gesto.fine(), true);
  assert.equal(board.style.scrollSnapType, '');
  assert.equal(gesto.fine(), false);
});

test('gesto in verticale, board che sta tutta nello schermo, scheda fuori da una board: niente', () => {
  const su = prepara();
  assert.equal(su.gesto.muovi(3, 40), false);
  assert.equal(su.gesto.muovi(-80, 45), false); // già deciso: è la pagina che scorre
  assert.equal(su.board.scrollLeft, 100);
  const larga = prepara({ clientWidth: 1260 });
  assert.equal(larga.gesto.muovi(-80, 0), false);
  assert.equal(larga.gesto.fine(), false);
  assert.equal(scorriBoard({ closest: () => null }).muovi(-80, 0), false);
});

test('bundle servito: le modifiche del ticket 02 ci sono una volta sola', () => {
  for (const [f, coppie] of Object.entries(MODIFICHE_P02)) {
    const testo = readFileSync(new URL('../frontend/ishtar-lab/assets/' + f, import.meta.url), 'utf8');
    for (const [, a] of coppie) assert.equal(testo.split(a).length - 1, 1, `${f}: «${a.slice(0, 60)}»`);
  }
});
