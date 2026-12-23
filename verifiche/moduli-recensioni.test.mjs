// Recensioni del pannello ↔ API Ishtar Lab: traduzioni, adattatore con un'API finta, quadro, filtri e demo.
// Nessuna rete e nessuna richiesta reale ai clienti.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  recensioni, recensioneDaServer, confermaEliminazione, quadroRecensioni, filtraRecensioni, recensioniDemo, STATI_PANNELLO, quandoRecensione, verificataNellaDemo,
} from '../frontend/ishtar-lab/moduli/recensioni.mjs';
import elenco from '../frontend/ishtar-lab/moduli/elenco.mjs';
import { NonSupportato } from '../frontend/ishtar-lab/moduli/motore.mjs';

function finta(risposta = () => ({})) {
  const chiamate = [];
  const api = async (path, method = 'GET', body) => { chiamate.push({ path, method, body }); return risposta(path, method, body); };
  return { api, chiamate };
}

const SERVER = {
  id: 'rcn_1', prodotto_id: 'prod_1', cliente_id: 'cus_1', ordine_id: null, nome: 'Anna P.', voto: 4, titolo: null,
  testo: 'Bella borsa', stato: 'in_attesa', fonte: 'email', acquisto_verificato: true, risposta: null, risposta_il: null,
  pubblicata_il: null, creata_il: '2026-12-20T10:00:00.000Z',
};

test('recensioni: traduzione dal server e registrazione fra gli adattatori', () => {
  assert.deepEqual(recensioneDaServer(SERVER), {
    id: 'rcn_1', product: 'prod_1', customer: 'cus_1', order: null, name: 'Anna P.', rating: 4, title: '', body: 'Bella borsa',
    status: 'pending', source: 'email', verified: true, reply: '', replyT: null, publishedT: null, t: Date.parse('2026-12-20T10:00:00.000Z'),
  });
  const pubblicata = recensioneDaServer({ ...SERVER, stato: 'pubblicata', risposta: 'Grazie', risposta_il: '2026-12-21T08:00:00Z', pubblicata_il: '2026-12-21T07:00:00Z' });
  assert.equal(pubblicata.status, 'published');
  assert.equal(pubblicata.reply, 'Grazie');
  assert.equal(pubblicata.replyT, Date.parse('2026-12-21T08:00:00Z'));
  assert.equal(recensioneDaServer({ ...SERVER, stato: 'nascosta', voto: 9 }).status, 'hidden');
  assert.equal(recensioneDaServer({ ...SERVER, voto: 9 }).rating, 5, 'un voto fuori scala si riporta fra 1 e 5');
  assert.deepEqual(Object.keys(STATI_PANNELLO), ['pending', 'published', 'hidden']);
  assert.ok(elenco.includes(recensioni));
  assert.equal(recensioni.chiave, 'reviews');
  assert.equal(recensioni.gruppo, 'recensioni');
});

test('recensioni: carica, pubblica, nasconde, risponde; non si creano, il testo non cambia', async () => {
  const { api, chiamate } = finta(path => (path === '/api/m/recensioni' ? { recensioni: [SERVER], riepilogo: {} } : { recensione: SERVER }));
  const ctx = { api, avviso: () => {} };
  const [r] = await recensioni.carica(api);
  assert.equal(r.id, 'rcn_1');

  await recensioni.aggiorna(r, { ...r, status: 'published', publishedT: 123 }, ctx);
  await recensioni.aggiorna(r, { ...r, status: 'hidden' }, ctx);
  await recensioni.aggiorna(r, { ...r, reply: '  Grazie mille  ', replyT: 456 }, ctx);
  await recensioni.aggiorna({ ...r, reply: 'Vecchia' }, { ...r, reply: '' }, ctx);
  await recensioni.aggiorna(r, { ...r, status: 'published', reply: 'Grazie' }, ctx);
  assert.deepEqual(chiamate.map(c => [c.method, c.path, c.body]), [
    ['GET', '/api/m/recensioni', undefined],
    ['POST', '/api/m/recensioni/rcn_1/stato', { stato: 'pubblicata' }],
    ['POST', '/api/m/recensioni/rcn_1/stato', { stato: 'nascosta' }],
    ['POST', '/api/m/recensioni/rcn_1/risposta', { testo: 'Grazie mille' }],
    ['POST', '/api/m/recensioni/rcn_1/risposta', { testo: '' }],
    ['POST', '/api/m/recensioni/rcn_1/stato', { stato: 'pubblicata' }],
    ['POST', '/api/m/recensioni/rcn_1/risposta', { testo: 'Grazie' }],
  ]);

  chiamate.length = 0;
  const pubblicata = { ...r, status: 'published' };
  await assert.rejects(recensioni.aggiorna(pubblicata, { ...pubblicata, status: 'pending' }, ctx), NonSupportato);
  await assert.rejects(recensioni.aggiorna(r, { ...r, body: 'Testo cambiato', status: 'published' }, ctx), NonSupportato);
  await assert.rejects(recensioni.aggiorna(r, { ...r, rating: 5 }, ctx), NonSupportato);
  await assert.rejects(recensioni.crea(r, ctx), NonSupportato);
  await assert.rejects(recensioni.elimina(r, ctx), NonSupportato);
  assert.equal(chiamate.length, 0, 'una modifica non ammessa non manda nulla, neanche la parte ammessa');
});

test('recensioni: si cancella solo quella appena confermata, una alla volta (T23)', async () => {
  const { api, chiamate } = finta();
  const [uno, due] = [recensioneDaServer(SERVER), recensioneDaServer({ ...SERVER, id: 'rcn_2' })];
  const ctx = (rimaste, prima = [uno, due]) => ({ api, stato: { reviews: rimaste }, server: new Map([['reviews', prima]]) });
  await assert.rejects(recensioni.elimina(uno, ctx([due])), NonSupportato, 'senza conferma');
  confermaEliminazione('rcn_2');
  await assert.rejects(recensioni.elimina(uno, ctx([due])), NonSupportato, 'confermata un’altra');
  await assert.rejects(recensioni.elimina(due, ctx([uno])), NonSupportato, 'la conferma vale una volta sola');
  confermaEliminazione('rcn_1');
  await assert.rejects(recensioni.elimina(uno, ctx([])), NonSupportato, 'due sparite insieme: è un errore della pagina');
  assert.equal(chiamate.length, 0);
  confermaEliminazione('rcn_1');
  await recensioni.elimina(uno, ctx([due]));
  assert.deepEqual(chiamate.map(c => [c.method, c.path, c.body]), [['DELETE', '/api/m/recensioni/rcn_1', undefined]]);
  confermaEliminazione(null);
  await assert.rejects(recensioni.elimina(due, ctx([], [due])), NonSupportato, 'conferma ritirata');
});

test('recensioni: quadro con media (due decimali, come il riferimento) e distribuzione delle sole pubblicate', () => {
  const elencoProva = [
    { id: 'a', rating: 5, status: 'published', reply: 'Grazie', t: 5 },
    { id: 'b', rating: 4, status: 'published', reply: '', t: 4 },
    { id: 'c', rating: 2, status: 'published', reply: '', t: 3 },
    { id: 'd', rating: 1, status: 'pending', reply: '', t: 2 },
    { id: 'e', rating: 3, status: 'hidden', reply: 'Ci dispiace', t: 1 },
  ];
  assert.deepEqual(quadroRecensioni(elencoProva), {
    totale: 5,
    perStato: { pending: 1, published: 3, hidden: 1 },
    media: 3.67,
    pubblicate: 3,
    distribuzione: [{ voto: 5, conteggio: 1, quota: 1 / 3 }, { voto: 4, conteggio: 1, quota: 1 / 3 }, { voto: 3, conteggio: 0, quota: 0 }, { voto: 2, conteggio: 1, quota: 1 / 3 }, { voto: 1, conteggio: 0, quota: 0 }],
    conRisposta: 2,
  });
  const vuoto = quadroRecensioni([]);
  assert.equal(vuoto.media, null);
  assert.equal(vuoto.distribuzione[0].quota, 0);
  assert.deepEqual(quadroRecensioni(undefined).perStato, { pending: 0, published: 0, hidden: 0 });
});

test('recensioni: filtro per stato e per stelle, dalla più recente', () => {
  const elencoProva = [
    { id: 'a', rating: 5, status: 'published', t: 1 },
    { id: 'b', rating: 2, status: 'pending', t: 3 },
    { id: 'c', rating: 5, status: 'hidden', t: 2 },
  ];
  assert.deepEqual(filtraRecensioni(elencoProva).map(r => r.id), ['b', 'c', 'a']);
  assert.deepEqual(filtraRecensioni(elencoProva, { stato: 'pending' }).map(r => r.id), ['b']);
  assert.deepEqual(filtraRecensioni(elencoProva, { stelle: 5 }).map(r => r.id), ['c', 'a']);
  assert.deepEqual(filtraRecensioni(elencoProva, { stato: 'published', stelle: 5 }).map(r => r.id), ['a']);
  assert.deepEqual(filtraRecensioni(elencoProva, { stato: 'tutte' }).map(r => r.id), ['b', 'c', 'a']);
  assert.equal(elencoProva[0].id, 'a', "l'elenco originale non cambia");
});

test('recensioni: demo deterministica dagli ordini del browser, con id riconoscibili', () => {
  const ora = Date.parse('2026-10-30T12:00:00Z');
  const giorno = 864e5;
  const stato = {
    products: [{ id: 'p1', name: 'Borsa' }, { id: 'p2', name: 'Giacca' }, { id: 'p3', name: 'Sciarpa' }],
    customers: [{ id: 'c1', name: 'Cliente Demo 1' }, { id: 'c2', name: 'Cliente Demo 2' }],
    orders: Array.from({ length: 30 }, (_, i) => ({
      id: `o${i}`, t: ora - (40 - i) * giorno, customer: i % 3 === 2 ? undefined : `c${(i % 2) + 1}`,
      lines: [{ pid: `p${(i % 3) + 1}`, qty: 1, price: 10 }],
    })),
  };
  const uno = recensioniDemo(stato, ora);
  assert.deepEqual(recensioniDemo(stato, ora), uno, 'stessi dati, stesse recensioni');
  assert.ok(uno.length > 0 && uno.length <= 16);
  assert.ok(uno.every(r => r.id.startsWith('rev-demo-')));
  assert.ok(uno.every(r => r.customer && stato.products.some(p => p.id === r.product)), 'cliente e prodotto esistono');
  assert.ok(uno.every(r => r.t <= ora && r.rating >= 1 && r.rating <= 5));
  const ordini = new Map(stato.orders.map(o => [o.id, o]));
  assert.ok(uno.every(r => r.t > ordini.get(r.order).t), 'la recensione viene dopo il suo ordine');
  assert.ok(new Set(uno.map(r => Math.floor(r.t / giorno))).size > 1, 'date su più giorni');
  const coppie = uno.map(r => `${r.customer}|${r.product}`);
  assert.equal(new Set(coppie).size, coppie.length, 'una recensione per cliente e prodotto');
  assert.ok(uno.some(r => r.status === 'pending') && uno.some(r => r.status === 'published'));
  assert.deepEqual(recensioniDemo({}, ora), []);
});

test('recensioni: demo con acquisto verificato solo su ordini pagati e non rimborsati (Decisione 8)', () => {
  const ora = Date.parse('2026-10-30T12:00:00Z');
  const giorno = 864e5;
  const pagamenti = ['paid', 'paid', 'refunded', 'pending', 'paid'];
  const stato = {
    products: Array.from({ length: 6 }, (_, i) => ({ id: `p${i}`, name: `Capo ${i}` })),
    customers: Array.from({ length: 8 }, (_, i) => ({ id: `c${i}`, name: `Cliente Demo ${i}` })),
    orders: Array.from({ length: 40 }, (_, i) => ({
      id: `o${i}`, t: ora - (45 - i) * giorno, customer: `c${i % 8}`, pay: pagamenti[i % pagamenti.length],
      lines: [{ pid: `p${i % 6}`, qty: 1, price: 10 }],
    })),
  };
  const demo = recensioniDemo(stato, ora);
  const ordini = new Map(stato.orders.map(o => [o.id, o]));
  assert.ok(demo.length === 16);
  for (const r of demo) assert.equal(r.verified, ordini.get(r.order).pay === 'paid', `${r.id}: spunta solo se l'ordine è pagato`);
  assert.ok(demo.some(r => !r.verified) && demo.some(r => r.verified));
  // La recensione da una stella («ho chiesto il reso») viene dall'ordine rimborsato più recente; le altre mai da un rimborsato.
  const una = demo.filter(r => r.rating === 1);
  assert.equal(una.length, 1);
  assert.equal(ordini.get(una[0].order).pay, 'refunded');
  assert.ok(demo.filter(r => r.rating !== 1).every(r => ordini.get(r.order).pay !== 'refunded'));
  // Senza ordini rimborsati la demo resta piena: la stella singola viene da un ordine qualsiasi.
  const senza = recensioniDemo({ ...stato, orders: stato.orders.map(o => ({ ...o, pay: 'paid' })) }, ora);
  assert.equal(senza.length, 16);
  assert.ok(senza.every(r => r.verified));
});

test('recensioni: la spunta delle demo già salvate segue l\'ordine adesso; quelle del server restano del server', () => {
  const ordini = new Map([['o1', { id: 'o1', pay: 'paid' }], ['o2', { id: 'o2', pay: 'refunded' }], ['o3', { id: 'o3', pay: 'pending' }]]);
  // Demo salvata prima della regola con verified: true su un ordine rimborsato: la spunta sparisce.
  assert.equal(verificataNellaDemo({ id: 'rev-demo-1', order: 'o2', verified: true }, ordini), false);
  assert.equal(verificataNellaDemo({ id: 'rev-demo-2', order: 'o3', verified: true }, ordini), false);
  assert.equal(verificataNellaDemo({ id: 'rev-demo-3', order: 'o1', verified: false }, ordini), true);
  assert.equal(verificataNellaDemo({ id: 'rev-demo-4', order: 'manca', verified: true }, ordini), false);
  // Recensioni del database: decide il server (ricalcolo in GET), il pannello non ci mette mano.
  assert.equal(verificataNellaDemo({ id: 'rcn_1', order: 'o2', verified: true }, ordini), true);
  assert.equal(verificataNellaDemo({ id: 'rcn_2', verified: false }, ordini), false);
});

test('recensioni: data relativa con l\'ora, come il riferimento (oggi, ieri, giorno della settimana, poi data)', () => {
  const adesso = new Date(2026, 9, 30, 12, 0).getTime();             // venerdì 30 ottobre 2026, 12:00 locali
  const a = (g, o, m) => new Date(2026, 9, 30 - g, o, m).getTime();
  assert.equal(quandoRecensione(a(0, 9, 5), adesso, 'it-IT'), 'Oggi, 09:05');
  assert.equal(quandoRecensione(a(1, 21, 0), adesso, 'it-IT'), 'Ieri, 21:00');
  assert.equal(quandoRecensione(a(1, 0, 10), adesso, 'it-IT'), 'Ieri, 00:10', 'conta il giorno del calendario, non le 24 ore');
  assert.equal(quandoRecensione(a(2, 18, 0), adesso, 'it-IT'), 'Mer, 18:00');
  assert.equal(quandoRecensione(a(6, 8, 30), adesso, 'it-IT'), 'Sab, 08:30');
  assert.equal(quandoRecensione(a(7, 8, 30), adesso, 'it-IT'), '23 ott');
  assert.equal(quandoRecensione(new Date(2025, 11, 2, 10).getTime(), adesso, 'it-IT'), '2 dic 2025');
  assert.equal(quandoRecensione(a(2, 18, 0), adesso, 'en-GB'), 'Wed, 18:00');
  assert.equal(quandoRecensione(a(7, 8, 30), adesso, 'en-GB'), '23 Oct');
  assert.equal(quandoRecensione(0, adesso, 'it-IT'), '', 'senza data nessuna data');
  assert.equal(quandoRecensione(null, adesso, 'it-IT'), '');
});
