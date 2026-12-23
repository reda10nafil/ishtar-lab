// Date dei dati dimostrativi in pari con l'orologio della demo (moduli/demo-date.mjs, ticket 24).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ORA_DEMO, sfasamento, riallineaDemo } from '../frontend/ishtar-lab/moduli/demo-date.mjs';

const G = 864e5, giorno = (m, g, h = 9) => new Date(2026, m, g, h).getTime();
// Come nasce la demo se la prima pagina si apre il 23 dicembre: 54 giorni più avanti.
const copia = () => ({
  campaigns: [{ id: 'm1', date: giorno(11, 14) }, { id: 'm4', date: giorno(11, 27), code: null }],
  discounts: [{ id: 'd1', starts: giorno(8, 1) }, { id: 'd3', starts: giorno(11, 1), ends: giorno(12, 2) }],
  staff: [{ id: 's1', name: 'Prova' }],
  orders: [
    { id: '4108', t: giorno(9, 3), events: [{ t: giorno(9, 3) }] },
    { id: '4138', t: giorno(9, 20), events: [{ t: giorno(9, 20) }, { t: giorno(11, 18) }] },
    { id: '4670', t: giorno(9, 29, 21), events: [{ t: giorno(9, 29, 21) }, { t: giorno(9, 30, 19) }] },
    { id: '4689', t: giorno(11, 21), events: [{ t: giorno(11, 21) }, { t: giorno(11, 21, 11) }] },
  ],
});

test('gli esempi nati a dicembre tornano intorno al 30 ottobre, con la stessa ora', () => {
  const x = riallineaDemo(copia());
  assert.equal(sfasamento(copia()), 54);
  assert.deepEqual(x.campaigns.map(c => c.date), [giorno(9, 21), giorno(10, 3)]);
  assert.deepEqual([x.discounts[1].starts, x.discounts[1].ends], [giorno(9, 8), giorno(10, 9)]);
  assert.ok(!('ends' in x.discounts[0]) && !('date' in x.staff[0]));
  assert.equal(sfasamento(x), 0);
  assert.equal(riallineaDemo(x), x, 'già a posto: non si tocca');
});

test('ordini: gli online restano, quelli all’ingrosso arretrano con i loro eventi, nessun evento prima dell’ordine', () => {
  const [a, b, sera, c] = riallineaDemo(copia()).orders;
  assert.deepEqual(a, copia().orders[0]);
  assert.equal(b.t, giorno(9, 20));
  assert.equal(b.events[1].t, giorno(9, 25));
  assert.equal(c.t, giorno(9, 28));
  // La consegna prevista per stasera è di un ordine di ieri: resta dov'è anche se l'orologio non ci è ancora arrivato.
  assert.deepEqual(sera, copia().orders[2]);
  assert.ok([a, b, sera, c].every(o => o.events.every(e => e.t >= o.t)));
  assert.equal(c.events[1].t - c.t, 2 * 36e5);
});

test('le modifiche di chi prova la demo restano dov’erano', () => {
  const stato = copia();
  stato.campaigns[1].date = ORA_DEMO;                                     // «Invia ora» premuto nella demo
  stato.campaigns.push({ id: 'nuova', date: ORA_DEMO + 3 * G });
  const x = riallineaDemo(stato, copia());
  assert.deepEqual(x.campaigns.map(c => c.date), [giorno(9, 21), ORA_DEMO, ORA_DEMO + 3 * G]);
  assert.equal(sfasamento({}), 0);
  assert.equal(sfasamento({ campaigns: [{ id: 'm1', date: giorno(9, 21) }] }), 0);
});
