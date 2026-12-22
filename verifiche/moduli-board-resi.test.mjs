// Board dei resi: colonne per fase, spostamenti ammessi e schede (nessun DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { COLONNE_RESI, faseDi, colonneResi, mossaReso, schedaReso, annullabile } from '../frontend/ishtar-lab/moduli/board-resi.mjs';

const ORA = Date.UTC(2026, 11, 21, 12, 0, 0);
const ORE = 3600e3, GIORNI = 24 * ORE;
const reso = (n, extra = {}) => ({ id: `R-${n}`, ref: `ret_${n}`, order: 'o1', t: ORA - ORE, reason: 'Taglia sbagliata', pid: 'p1', qty: 1, step: 0, refund: 30, ...extra });
const contesto = {
  ora: ORA,
  ordini: [{ id: 'o1', n: 9, customer: 'c1' }, { id: 'o2', n: 12, customer: 'c9' }],
  clienti: [{ id: 'c1', name: 'Anna Rossi', city: 'Torino' }],
  prodotti: [{ id: 'p1', name: 'Borsa Luna' }],
};

test('quattro colonne nell’ordine del reso: richiesto, in viaggio, ricevuto, rimborsato', () => {
  assert.deepEqual(COLONNE_RESI.map(c => c.id), ['richiesto', 'approvato', 'ricevuto', 'rimborsato']);
  assert.deepEqual([0, 1, 2, 3, 7, -1].map(faseDi), ['richiesto', 'approvato', 'ricevuto', 'rimborsato', null, null]);
});

test('ogni reso va nella colonna della sua fase; prima il più vecchio, tra i rimborsati il più recente', () => {
  const resi = [
    reso(1, { t: ORA - 2 * ORE }), reso(2, { t: ORA - 5 * ORE }),
    reso(3, { step: 1 }), reso(4, { step: 2 }),
    reso(5, { step: 3, t: ORA - 3 * GIORNI }), reso(6, { step: 3, t: ORA - GIORNI }),
  ];
  const col = colonneResi(resi, contesto);
  assert.deepEqual(col.map(c => c.schede.map(s => s.id)), [['R-2', 'R-1'], ['R-3'], ['R-4'], ['R-6', 'R-5']]);
  assert.deepEqual(col.map(c => c.conteggio), [2, 1, 1, 2]);
  assert.equal(col[0].valore, 60);
});

test('rimborsati: solo gli ultimi giorni e al massimo un certo numero, il resto si conta', () => {
  const resi = [reso(1, { step: 3, t: ORA - 40 * GIORNI }), ...[2, 3, 4].map(n => reso(n, { step: 3, t: ORA - n * ORE }))];
  const [, , , rimb] = colonneResi(resi, { ...contesto, maxRimborsati: 2 });
  assert.equal(rimb.conteggio, 3);
  assert.deepEqual(rimb.schede.map(s => s.id), ['R-2', 'R-3']);
  assert.equal(rimb.nascosti, 1);
});

test('si va avanti un passo per volta; il rimborso chiede conferma', () => {
  assert.deepEqual(mossaReso(reso(1), 'approvato'), { ok: true, conferma: false });
  assert.deepEqual(mossaReso(reso(1, { step: 1 }), 'ricevuto'), { ok: true, conferma: false });
  assert.deepEqual(mossaReso(reso(1, { step: 2 }), 'rimborsato'), { ok: true, conferma: true });
});

test('indietro, salti, stessa colonna e resi sconosciuti sono rifiutati con un motivo', () => {
  assert.equal(mossaReso(reso(1, { step: 2 }), 'approvato').ok, false);
  assert.match(mossaReso(reso(1, { step: 2 }), 'approvato').motivo, /non torna/);
  assert.match(mossaReso(reso(1), 'ricevuto').motivo, /passo alla volta/);
  assert.deepEqual(mossaReso(reso(1), 'richiesto'), { ok: false, motivo: '' });
  assert.equal(mossaReso(undefined, 'approvato').ok, false);
  assert.equal(mossaReso(reso(1), 'altrove').ok, false);
});

test('un reso si annulla solo prima che il pacco arrivi', () => {
  assert.deepEqual([0, 1, 2, 3].map(step => annullabile(reso(1, { step }))), [true, true, false, false]);
  assert.equal(annullabile(undefined), false);
});

test('scheda: cliente dall’ordine, prodotto, motivo, importo e prossima azione', () => {
  const s = schedaReso(reso(7), contesto);
  assert.equal(s.cliente, 'Anna Rossi');
  assert.equal(s.iniziali, 'AR');
  assert.equal(s.numero, 'R-7');
  assert.equal(s.ordine, '#9');
  assert.equal(s.prodotto, 'Borsa Luna');
  assert.equal(s.quantita, 1);
  assert.equal(s.motivo, 'Taglia sbagliata');
  assert.equal(s.importo, 30);
  assert.equal(s.azione, 'Approva');
  assert.equal(s.colonna, 'richiesto');
  assert.equal(s.eta, '1 h fa');
  assert.deepEqual([1, 2, 3].map(step => schedaReso(reso(7, { step }), contesto).azione), ['Segna ricevuto', 'Rimborsa', '']);
});

test('scheda senza ordine, cliente o prodotto noti', () => {
  const s = schedaReso(reso(8, { order: 'o2', pid: 'px', reason: '' }), contesto);
  assert.equal(s.cliente, 'Cliente senza nome');
  assert.equal(s.ordine, '#12');
  assert.equal(s.prodotto, 'Prodotto');
  assert.equal(s.motivo, '');
  const t = schedaReso(reso(9, { order: 'sconosciuto' }), contesto);
  assert.equal(t.ordine, '');
});

test('le colonne non cambiano i resi ricevuti', () => {
  const resi = Object.freeze([Object.freeze(reso(1)), Object.freeze(reso(2, { step: 3 }))]);
  assert.doesNotThrow(() => colonneResi(resi, contesto));
});
