// Tastiera nelle finestre (piani, ticket 07, UX-05): Tab che resta nella finestra modale, finestra che comanda, pulsanti di
// scelta, riferimento all'errore del campo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { prossimo, scegliStrato, fermateTab, descritto } from '../frontend/ishtar-lab/moduli/finestre.mjs';

test('Tab ai capi della finestra: dall’ultimo al primo e, indietro, dal primo all’ultimo', () => {
  assert.equal(prossimo(4, 3, false), 0);
  assert.equal(prossimo(4, 0, true), 3);
  // In mezzo decide il browser, che segue l'ordine della pagina.
  assert.equal(prossimo(4, 1, false), null);
  assert.equal(prossimo(4, 2, true), null);
  // Fuoco fuori dalla finestra o sulla finestra stessa: dentro, dal capo giusto.
  assert.equal(prossimo(4, -1, false), 0);
  assert.equal(prossimo(4, -1, true), 3);
  // Un solo elemento: il fuoco resta lì. Nessuno: resta sulla finestra.
  assert.equal(prossimo(1, 0, false), 0);
  assert.equal(prossimo(1, 0, true), 0);
  assert.equal(prossimo(0, -1, false), -1);
});

test('comanda la finestra col fuoco, altrimenti la più in alto fra le visibili', () => {
  assert.equal(scegliStrato([{ visibile: true, conFuoco: true }, { visibile: true, conFuoco: false }]), 0);
  assert.equal(scegliStrato([{ visibile: true, conFuoco: false }, { visibile: true, conFuoco: false }]), 1);
  assert.equal(scegliStrato([{ visibile: true, conFuoco: false }, { visibile: false, conFuoco: false }]), 0);
  assert.equal(scegliStrato([{ visibile: false, conFuoco: true }]), -1);
  assert.equal(scegliStrato([]), -1);
});

test('pulsanti di scelta: una fermata per gruppo', () => {
  const v = [{ gruppo: null }, { gruppo: 'a', scelto: false }, { gruppo: 'a', scelto: true }, { gruppo: 'b', scelto: false }, { gruppo: 'b', scelto: false }, { gruppo: null }];
  assert.deepEqual(fermateTab(v), [true, false, true, true, false, true]);
});

test('aria-describedby: aggiunge e toglie solo il proprio riferimento', () => {
  assert.equal(descritto(null, 'il-err-1', true), 'il-err-1');
  assert.equal(descritto('aiuto', 'il-err-1', true), 'aiuto il-err-1');
  assert.equal(descritto('aiuto il-err-1', 'il-err-1', true), 'aiuto il-err-1');
  assert.equal(descritto('aiuto il-err-1', 'il-err-1', false), 'aiuto');
  assert.equal(descritto('il-err-1', 'il-err-1', false), null);
});
