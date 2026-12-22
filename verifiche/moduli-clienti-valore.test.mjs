// Segmenti dei clienti come nel riferimento (fase 4): righe, precedenza, soglie, quote, destinatari (nessun DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SOGLIE_PREDEFINITE, OPZIONI_VIP, OPZIONI_GIORNI, SEGMENTI, leggiSoglie, èRivenditore, righeClienti, classifica,
  segmentiPerId, quadroClienti, destinatari, collegamentoBozza, avvisoCarico,
} from '../frontend/ishtar-lab/moduli/clienti-valore.mjs';

const ORA = Date.UTC(2026, 11, 21, 12, 0, 0);
const GIORNI = 864e5;
const riga = (id, extra = {}) => ({
  id, nome: `Cliente ${id}`, email: `${id}@example.invalid`, consenso: true, rivenditore: false, ordini: 1, speso: 50,
  ultimo: ORA - 5 * GIORNI, primo: ORA - 5 * GIORNI, datati: 1, precedenti: 0, dal: ORA - 400 * GIORNI, ...extra,
});
const soglie = { vip: 500, giorni: 45 };

test('soglie: predefinite 500 € e 45 giorni (Decisioni, domanda 3); valori fuori dalle opzioni ignorati', () => {
  assert.deepEqual(SOGLIE_PREDEFINITE, { vip: 500, giorni: 45 });
  assert.ok(OPZIONI_VIP.includes(500) && OPZIONI_VIP.includes(900) && OPZIONI_GIORNI.includes(45));
  assert.deepEqual(leggiSoglie(null), SOGLIE_PREDEFINITE);
  assert.deepEqual(leggiSoglie('non json'), SOGLIE_PREDEFINITE);
  assert.deepEqual(leggiSoglie(JSON.stringify({ vip: 900, giorni: 90 })), { vip: 900, giorni: 90 });
  assert.deepEqual(leggiSoglie(JSON.stringify({ vip: 123, giorni: 90 })), { vip: 500, giorni: 90 });
});

test('cinque gruppi nell’ordine del riferimento, nessun gruppo «senza ordini»', () => {
  assert.deepEqual(SEGMENTI.map(s => s.id), ['vip', 'abituali', 'nuovi', 'rischio', 'ingrosso']);
  for (const s of SEGMENTI) assert.ok(s.titolo && s.etichetta && s.tono && s.colore && typeof s.regola(soglie) === 'string');
});

test('rivenditore: campo stockist della demo oppure etichetta dei dati reali', () => {
  assert.equal(èRivenditore({ stockist: 'pebble', tags: ['Wholesale'] }), true, 'demo');
  assert.equal(èRivenditore({ tags: ['Stockist', 'VIP'] }), true, 'dati reali (daServer)');
  assert.equal(èRivenditore({ tags: [' rivenditore '] }), true);
  assert.equal(èRivenditore({ tags: ['Stockist list'] }), false, 'solo l’etichetta intera');
  assert.equal(èRivenditore({ tags: [] }), false);
  assert.equal(èRivenditore(null), false);
});

test('righe: tutti i clienti (anche i rivenditori), ordini e spesa dal pannello, date dagli ordini', () => {
  const clienti = [
    { id: 'c1', name: 'Anna Rossi', email: 'anna@example.invalid', consent: true, since: ORA - 100 * GIORNI, priorOrders: 0, tags: [] },
    { id: 'c2', name: 'Bar Roma', tags: ['Stockist'] },
    { id: 'c3', name: 'Luca', priorOrders: 2, tags: [], since: ORA - 900 * GIORNI },
  ];
  // Ordini in ordine qualsiasi: l'ultimo è la data più alta, non l'ultimo elemento.
  const ordini = [
    { id: 'o2', customer: 'c1', t: ORA - 2 * GIORNI }, { id: 'o1', customer: 'c1', t: ORA - 40 * GIORNI },
    { id: 'o3', customer: 'c2', t: ORA },
  ];
  const statistiche = c => ({ orders: (c.priorOrders || 0) + ordini.filter(o => o.customer === c.id).length, spent: c.id === 'c1' ? 120 : 30 });
  const righe = righeClienti(clienti, ordini, statistiche);
  assert.deepEqual(righe.map(r => r.id), ['c1', 'c2', 'c3']);
  assert.deepEqual(righe[0], {
    id: 'c1', nome: 'Anna Rossi', email: 'anna@example.invalid', consenso: true, rivenditore: false, ordini: 2, speso: 120,
    ultimo: ORA - 2 * GIORNI, primo: ORA - 40 * GIORNI, datati: 2, precedenti: 0, dal: ORA - 100 * GIORNI,
  });
  assert.equal(righe[1].rivenditore, true);
  assert.equal(righe[2].ultimo, null, 'ordini precedenti senza data');
  assert.equal(righe[2].datati, 0);
  assert.equal(righe[2].ordini, 2);
});

test('precedenza: Ingrosso → VIP → Nuovi → A rischio → Abituali', () => {
  // Ingrosso batte tutto, anche una spesa da VIP e un ordine vecchio.
  assert.equal(classifica(riga('a', { rivenditore: true, speso: 5000, ultimo: ORA - 200 * GIORNI }), ORA, soglie), 'ingrosso');
  // VIP batte nuovi e a rischio.
  assert.equal(classifica(riga('b', { speso: 900, ultimo: ORA - 80 * GIORNI }), ORA, soglie), 'vip');
  assert.equal(classifica(riga('c', { speso: 500, dal: ORA - 3 * GIORNI }), ORA, soglie), 'vip', '500 € esatti sono VIP');
  assert.equal(classifica(riga('c2', { speso: 499.99 }), ORA, soglie), 'abituali');
  // Nuovi: cliente da 30 giorni o meno, oppure nessun ordine (anche se registrato da tempo).
  assert.equal(classifica(riga('d', { dal: ORA - 30 * GIORNI }), ORA, soglie), 'nuovi');
  assert.equal(classifica(riga('e', { ordini: 0, speso: 0, ultimo: null, primo: null, datati: 0, dal: ORA - 900 * GIORNI }), ORA, soglie), 'nuovi');
  assert.equal(classifica(riga('f', { dal: ORA - 31 * GIORNI }), ORA, soglie), 'abituali');
  // Nuovi batte a rischio: un cliente di 20 giorni fa con un ordine di 20 giorni fa e soglia 30 resta nuovo.
  assert.equal(classifica(riga('g', { dal: ORA - 20 * GIORNI, ultimo: ORA - 20 * GIORNI }), ORA, { vip: 500, giorni: 30 }), 'nuovi');
  // A rischio dai 45 giorni esatti.
  assert.equal(classifica(riga('h', { ultimo: ORA - 45 * GIORNI }), ORA, soglie), 'rischio');
  assert.equal(classifica(riga('i', { ultimo: ORA - 44 * GIORNI }), ORA, soglie), 'abituali');
  // Ordini precedenti senza data: restano abituali (domanda 5).
  assert.equal(classifica(riga('j', { ordini: 3, precedenti: 3, ultimo: null, primo: null, datati: 0 }), ORA, soglie), 'abituali');
});

test('soglie diverse cambiano i gruppi', () => {
  const r = riga('a', { speso: 300, ultimo: ORA - 50 * GIORNI });
  assert.equal(classifica(r, ORA, { vip: 500, giorni: 45 }), 'rischio');
  assert.equal(classifica(r, ORA, { vip: 500, giorni: 60 }), 'abituali');
  assert.equal(classifica(r, ORA, { vip: 300, giorni: 45 }), 'vip');
});

test('quadro: ogni cliente in un solo gruppo, i gruppi sommano Tutti; quote di persone e di spesa', () => {
  const righe = [
    riga('vip', { speso: 600 }), riga('ab', { speso: 100 }), riga('new', { speso: 50, dal: ORA - 2 * GIORNI }),
    riga('none', { ordini: 0, speso: 0, ultimo: null, primo: null, datati: 0 }),
    riga('risk', { speso: 150, ultimo: ORA - 70 * GIORNI }), riga('ws', { rivenditore: true, speso: 100 }),
  ];
  const q = quadroClienti(righe, { ora: ORA, soglie });
  assert.equal(q.totale, 6);
  assert.equal(q.spesaTotale, 1000);
  assert.deepEqual(q.segmenti.map(s => [s.id, s.conteggio]), [['vip', 1], ['abituali', 1], ['nuovi', 2], ['rischio', 1], ['ingrosso', 1]]);
  assert.equal(q.segmenti.reduce((s, x) => s + x.conteggio, 0), q.totale, 'i gruppi sommano Tutti');
  assert.equal(Math.round(q.segmenti.reduce((s, x) => s + x.speso, 0)), q.spesaTotale, 'le spese sommano il totale');
  const vip = q.segmenti.find(s => s.id === 'vip');
  assert.equal(vip.quota, 0.6);
  assert.equal(vip.quotaPersone, 0.167);
  assert.match(vip.regola, /500/);
  assert.match(q.segmenti.find(s => s.id === 'rischio').regola, /45 giorni/);
  assert.deepEqual(q.rischio, { conteggio: 1, speso: 150, quota: 0.15 });
  // Membri dalla spesa più alta, con i giorni dall'ultimo ordine.
  assert.deepEqual(q.segmenti.find(s => s.id === 'nuovi').membri.map(m => [m.id, m.giorni]), [['new', 5], ['none', null]]);
});

test('segmenti per id: la stessa classificazione del quadro', () => {
  const righe = [riga('a', { speso: 700 }), riga('b', { rivenditore: true }), riga('c', { ultimo: ORA - 90 * GIORNI })];
  const per = segmentiPerId(righe, ORA, soglie);
  assert.deepEqual([...per], [['a', 'vip'], ['b', 'ingrosso'], ['c', 'rischio']]);
  const q = quadroClienti(righe, { ora: ORA, soglie });
  for (const s of q.segmenti) for (const m of s.membri) assert.equal(per.get(m.id), s.id);
});

test('giorni dall’ultimo ordine in fasce, solo per i clienti (non rivenditori) che hanno ordinato', () => {
  const righe = [
    riga('a', { ultimo: ORA - 3 * GIORNI }), riga('b', { ultimo: ORA - 30 * GIORNI }), riga('c', { ultimo: ORA - 31 * GIORNI }),
    riga('d', { ultimo: ORA - 75 * GIORNI }), riga('e', { ultimo: ORA - 200 * GIORNI }), riga('f', { precedenti: 1, ultimo: null }),
    riga('g', { ordini: 0, speso: 0, ultimo: null, primo: null }), riga('h', { rivenditore: true }),
  ];
  const q = quadroClienti(righe, { ora: ORA, soglie });
  assert.deepEqual(q.fasce.map(f => [f.id, f.conteggio]), [['30', 2], ['60', 1], ['90', 1], ['oltre', 1], ['ignota', 1]]);
  // Senza ordini privi di data la fascia «Data non registrata» non compare.
  assert.deepEqual(quadroClienti(righe.slice(0, 5), { ora: ORA, soglie }).fasce.map(f => f.id), ['30', '60', '90', 'oltre']);
});

test('nessun cliente: quadro vuoto senza divisioni per zero', () => {
  const q = quadroClienti([], { ora: ORA, soglie });
  assert.equal(q.totale, 0);
  assert.ok(q.segmenti.every(s => s.conteggio === 0 && s.quota === 0 && s.quotaPersone === 0 && s.membri.length === 0));
  assert.deepEqual(q.rischio, { conteggio: 0, speso: 0, quota: 0 });
});

test('scrivi al gruppo: solo chi ha il consenso e un indirizzo valido, senza doppioni', () => {
  const membri = [
    { email: 'a@example.invalid', consenso: true }, { email: 'b@example.invalid', consenso: false },
    { email: 'A@example.invalid', consenso: true }, { email: '', consenso: true }, { email: 'x y@example.invalid', consenso: true },
  ];
  assert.deepEqual(destinatari(membri), { indirizzi: ['a@example.invalid'], esclusi: 4 });
  assert.deepEqual(destinatari([]), { indirizzi: [], esclusi: 0 });
});

test('bozza per il programma di posta: copia nascosta, oggetto e testo; troppo lunga → null', () => {
  const url = collegamentoBozza({ indirizzi: ['a@example.invalid', 'b@example.invalid'], oggetto: ' Novità & sconti ', testo: 'Ciao!\nA presto' });
  assert.equal(url, 'mailto:?bcc=a%40example.invalid,b%40example.invalid&subject=Novit%C3%A0%20%26%20sconti&body=Ciao!%0AA%20presto');
  assert.ok(!url.includes('to='), 'nessun destinatario visibile');
  assert.equal(collegamentoBozza({ indirizzi: [] }), null);
  const tanti = Array.from({ length: 120 }, (_, i) => `cliente${i}@example.invalid`);
  assert.equal(collegamentoBozza({ indirizzi: tanti }), null);
});

test('avviso del carico: solo se il database ha più clienti di quelli letti', () => {
  assert.equal(avvisoCarico(null), '');
  assert.equal(avvisoCarico({ caricati: 168, totale: 168 }), '');
  assert.match(avvisoCarico({ caricati: 200, totale: 250 }), /200.*250/);
});
