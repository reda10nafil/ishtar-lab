// Scheda del cliente nella chat (ticket 20): gruppo, ordini e collegamenti coerenti con Clienti e Ordini.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gruppoDaServer, nelPannello, ordiniScheda, profilo } from '../frontend/ishtar-lab/chat/scheda-cliente.mjs';
import { SOGLIE_PREDEFINITE } from '../frontend/ishtar-lab/moduli/clienti-valore.mjs';

const ORA = Date.parse('2026-12-23T12:00:00Z');
const fa = giorni => new Date(ORA - giorni * 864e5).toISOString();
const cliente = piu => ({ id: 'cus_1', creato_il: fa(200), ordini: 2, speso: 120, ultimo_ordine: fa(10), rivenditore: false, abituale: true, nuovo: false, ...piu });
const gruppo = piu => gruppoDaServer(cliente(piu), ORA, SOGLIE_PREDEFINITE).id;

test('il gruppo segue la regola di Clienti, non le voci abituale/nuovo del server', () => {
  assert.equal(gruppo({}), 'abituali');
  assert.equal(gruppo({ speso: 742.5 }), 'vip');
  assert.equal(gruppo({ speso: 742.5, rivenditore: true }), 'ingrosso');
  assert.equal(gruppo({ ultimo_ordine: fa(60) }), 'rischio');
  assert.equal(gruppo({ creato_il: fa(5) }), 'nuovi');
  assert.equal(gruppo({ ordini: 0, speso: 0, ultimo_ordine: null, abituale: false }), 'nuovi');
});

test('le soglie scelte in Segments valgono anche nella chat', () => {
  assert.equal(gruppoDaServer(cliente({ speso: 320 }), ORA, { vip: 300, giorni: 45 }).id, 'vip');
  assert.equal(gruppoDaServer(cliente({ ultimo_ordine: fa(31) }), ORA, { vip: 500, giorni: 30 }).id, 'rischio');
});

test('un ordine presente nel pannello porta evasione e collegamento, non lo stato di Medusa', () => {
  const [o] = ordiniScheda([{ id: 'order_1', numero: 12, stato: 'pending', totale: 50, valuta: 'eur', bozza: false, creato_il: fa(3) }], [{ id: 'order_1', fulfil: 'delivered' }]);
  assert.equal(o.evasione, 'delivered');
  assert.equal(o.stato, null);
  assert.equal(o.href, '#/orders/all/order_1');
});

test('un ordine che il pannello non ha: niente collegamento, e «pending» non si mostra', () => {
  const righe = ordiniScheda([{ id: 'a', stato: 'pending' }, { id: 'b', stato: 'canceled' }, { id: 'c', stato: 'pending', bozza: true }, { id: 'd' }], []);
  assert.deepEqual(righe.map(r => r.stato), [null, 'canceled', 'draft', null]);
  assert.ok(righe.every(r => r.href === null && r.evasione === null));
});

test('al massimo cinque ordini; elenchi mancanti non rompono', () => {
  assert.equal(ordiniScheda(Array.from({ length: 9 }, (_, i) => ({ id: `o${i}`, stato: 'completed' })), null).length, 5);
  assert.deepEqual(ordiniScheda(undefined, undefined), []);
});

test('cliente creato in questa visita: il collegamento usa l’id che il pannello conosce', () => {
  const idServer = id => (id === 'c-locale' ? 'cus_9' : id);
  assert.equal(profilo([{ id: 'c-locale' }], 'cus_9', idServer), '#/customers/people/c-locale');
  assert.equal(profilo([{ id: 'c1' }], 'cus_9', idServer), null);
  assert.equal(nelPannello([{ id: 'c1' }], null), null);
});
