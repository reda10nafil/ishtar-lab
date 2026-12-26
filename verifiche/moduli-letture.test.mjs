// Ticket 07 (ANA-05): ogni riquadro dice fonte, ultimo aggiornamento e stato; assenza, zero ed errore non si confondono.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { letturaDi, testoLettura } from '../frontend/ishtar-lab/moduli/letture.mjs';

const oraFinta = ms => `${new Date(ms).getUTCHours()}:${String(new Date(ms).getUTCMinutes()).padStart(2, '0')}`;
const alle = (h, m) => Date.UTC(2026, 11, 25, h, m);

test('demo, visite non misurate, mai letto, aggiornato, non aggiornato', () => {
  const m = { modalita: 'reale', reali: new Set(['orders', 'settings']), lettoAlle: new Map([['orders', alle(10, 42)], ['settings', alle(10, 40)]]), nonAggiornati: new Set() };
  assert.deepEqual(letturaDi(['orders'], { ...m, modalita: 'demo' }), { stato: 'demo' });
  assert.deepEqual(letturaDi([], m), { stato: 'non-misurato' });
  // mai letto: prima lettura ancora in corso, oppure non riuscita (il motore lo segna fra le «ombre»)
  assert.deepEqual(letturaDi(['customers'], m), { stato: 'in-lettura' });
  assert.deepEqual(letturaDi(['customers'], { ...m, ombre: new Map([['customers', '[]']]) }), { stato: 'mai-letto' });
  assert.deepEqual(letturaDi(['orders', 'customers'], { ...m, ombre: new Map([['customers', '[]']]) }), { stato: 'mai-letto' });
  assert.deepEqual(letturaDi(['orders'], m), { stato: 'aggiornato', alle: alle(10, 42) });
  // più elenchi: vale la lettura più vecchia
  assert.deepEqual(letturaDi(['orders', 'settings'], m), { stato: 'aggiornato', alle: alle(10, 40) });
  // ultima lettura fallita: l'ora resta quella dell'ultima riuscita
  assert.deepEqual(letturaDi(['orders'], { ...m, nonAggiornati: new Set(['orders']) }), { stato: 'vecchio', alle: alle(10, 42) });
  // senza motore (pagina appena aperta) è demo, non «aggiornato»
  assert.deepEqual(letturaDi(['orders']), { stato: 'demo' });
});

test('testi distinti per ogni stato', () => {
  const testi = [
    testoLettura({ stato: 'demo' }), testoLettura({ stato: 'non-misurato' }), testoLettura({ stato: 'in-lettura' }), testoLettura({ stato: 'mai-letto' }),
    testoLettura({ stato: 'vecchio', alle: alle(10, 40) }, oraFinta), testoLettura({ stato: 'aggiornato', alle: alle(10, 42) }, oraFinta),
  ];
  assert.deepEqual(testi, ['Dati demo del browser', 'Visite non misurate', 'Lettura dal database…', 'Non letto dal database: dati salvati nel browser',
    'Non aggiornato: ultima lettura alle 10:40', 'Aggiornato alle 10:42']);
  assert.equal(new Set(testi).size, testi.length);
});
