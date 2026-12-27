// S01b dei salvataggi (UX-03): frasi di successo solo dopo la conferma del server dei dati del negozio. Regole pure: esito
// di un elenco in un giro (motore.mjs), esito della coda del catalogo (collegamento.mjs) e aiuto delle pagine (esiti.mjs).
// Il giro intero nel browser sta in tools/prove-schermo/prova-frasi-successo.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eScrittura, elencoPulito, esitoDopo, RIMANDA } from '../frontend/ishtar-lab/moduli/motore.mjs';
import { esitoCoda } from '../frontend/ishtar-lab/catalogo/collegamento.mjs';
import { esegui, conferma } from '../frontend/ishtar-lab/moduli/esiti.mjs';
import clienti from '../frontend/ishtar-lab/moduli/clienti.mjs';

const giro = (n, elenchi, { errori = false, finito = true } = {}) => ({
  n, finito, errori, toccati: new Set(Object.keys(elenchi)), elenchi: new Map(Object.entries(elenchi)),
});

test('scrittura = richiesta non GET', () => {
  for (const m of [undefined, '', 'GET', 'get']) assert.equal(eScrittura(m), false, String(m));
  for (const m of ['POST', 'post', 'DELETE', 'PATCH', 'PUT']) assert.equal(eScrittura(m), true, m);
});

test('elenco pulito: tutti i passi arrivati e almeno una scrittura partita', () => {
  assert.equal(elencoPulito([true], 1), true);
  assert.equal(elencoPulito([true, true], 3), true);
  assert.equal(elencoPulito([true], 0), false, 'arrivato senza scritture: registro, campi solo del browser');
  assert.equal(elencoPulito([true, RIMANDA], 1), false, 'un passo rimandato resta nella pagina');
  assert.equal(elencoPulito([true, Error('no')], 1), false);
  assert.equal(elencoPulito([], 1), false);
});

test('esito dopo un clic: decide il primo giro partito dopo che ha toccato l’elenco', () => {
  const pulito = { pulito: true, scritture: 1 };
  assert.equal(esitoDopo([], 0, 'settings'), 'niente');
  assert.equal(esitoDopo([giro(3, { settings: pulito })], 3, 'settings'), 'niente', 'giro partito prima del clic');
  assert.equal(esitoDopo([giro(4, { customers: pulito })], 3, 'settings'), 'niente', 'giro che non tocca l’elenco');
  assert.equal(esitoDopo([giro(4, { settings: pulito })], 3, 'settings'), 'pulito');
  assert.equal(esitoDopo([giro(4, { settings: pulito }, { finito: false })], 3, 'settings'), 'attesa');
  assert.equal(esitoDopo([giro(4, { settings: { pulito: false, scritture: 0 } })], 3, 'settings'), 'errore');
  assert.equal(esitoDopo([giro(4, { settings: pulito, customers: { pulito: false } }, { errori: true })], 3, 'settings'), 'errore',
    'un errore in qualunque elenco del giro: nessuna frase');
  assert.equal(esitoDopo([giro(4, { log: pulito }), giro(5, { settings: { pulito: false } }), giro(6, { settings: pulito })], 3, 'settings'), 'errore',
    'il primo giro che tocca l’elenco decide, non uno successivo');
  assert.equal(esitoDopo([giro(2, { settings: { pulito: false } }), giro(4, { settings: pulito })], 3, 'settings'), 'pulito');
  // Un giro senza n (dato rovinato) non conta.
  assert.equal(esitoDopo([{ toccati: new Set(['settings']), finito: true, elenchi: new Map([['settings', pulito]]) }], 0, 'settings'), 'niente');
});

test('coda del catalogo: frase solo coi prodotti salvati e senza altre modifiche in coda', () => {
  const s = (...x) => new Set(x);
  assert.equal(esitoCoda({ ids: s('p1'), salvati: s('p1'), scartati: s(), inCoda: new Map() }), true);
  assert.equal(esitoCoda({ ids: s('p1', 'p2'), salvati: s('p1', 'p2'), scartati: s(), inCoda: new Map() }), true);
  assert.equal(esitoCoda({ ids: s('p1', 'p2'), salvati: s('p1'), scartati: s(), inCoda: new Map([['p2', {}]]) }), false, 'coda sospesa con p2 in attesa');
  assert.equal(esitoCoda({ ids: s('p1'), salvati: s('p1'), scartati: s(), inCoda: new Map([['p1', {}]]) }), false, 'cambiato di nuovo e non ancora salvato');
  assert.equal(esitoCoda({ ids: s('p1'), salvati: s('p1'), scartati: s('p1'), inCoda: new Map() }), false, 'rifiutato dal server');
  assert.equal(esitoCoda({ ids: s('p1'), salvati: s(), scartati: s(), inCoda: new Map() }), false, 'uscito dalla coda senza salvataggio');
  assert.equal(esitoCoda({ ids: s(), salvati: s(), scartati: s(), inCoda: new Map() }), false);
});

test('demo: l’avviso parte subito, con gli stessi argomenti, e il valore torna com’era', () => {
  const chiamate = [];
  const avviso = (...a) => { chiamate.push(a); return 'id-avviso'; };
  const annulla = () => {};
  const r = esegui({ modalita: 'demo' }, 'settings', avviso, ['Store details saved', { undo: annulla }]);
  assert.equal(r, 'id-avviso');
  assert.deepEqual(chiamate, [['Store details saved', { undo: annulla }]]);
});

test('dati reali: avviso solo dopo la conferma del giro, mai per un elenco non reale', async () => {
  const chiamate = [];
  const avviso = (...a) => chiamate.push(a);
  const moduli = esito => ({ reali: new Set(['settings']), confermato: async k => (k === 'settings' ? esito() : false) });
  // confermato vero: l'avviso parte dopo, non subito
  let p = esegui({ modalita: 'reale', moduli: moduli(() => true) }, 'settings', avviso, ['Store details saved']);
  assert.equal(chiamate.length, 0, 'niente prima della risposta');
  assert.equal(await p, true);
  assert.deepEqual(chiamate, [['Store details saved']]);
  // confermato falso, rifiutato o con errore: nessun avviso
  chiamate.length = 0;
  assert.equal(await esegui({ modalita: 'reale', moduli: moduli(() => false) }, 'settings', avviso, ['x']), false);
  assert.equal(await esegui({ modalita: 'reale', moduli: moduli(() => { throw Error('rete'); }) }, 'settings', avviso, ['x']), false);
  assert.equal(await esegui({ modalita: 'reale', moduli: moduli(() => 'pulito') }, 'settings', avviso, ['x']), false, 'solo true vale');
  // elenco non reale (mai letto) o motore assente
  assert.equal(await esegui({ modalita: 'reale', moduli: moduli(() => true) }, 'staff', avviso, ['x']), false);
  assert.equal(await esegui({ modalita: 'reale' }, 'settings', avviso, ['x']), false);
  assert.equal(chiamate.length, 0);
});

test('dati reali, prodotti: chiede al catalogo i prodotti scritti adesso e ne aspetta l’esito', async () => {
  const chiamate = [];
  const avviso = (...a) => chiamate.push(a);
  let chiesti = null;
  const catalogo = (ids, esito) => ({ scrittiOra: () => ids, confermato: async x => { chiesti = x; return esito; } });
  assert.equal(await esegui({ modalita: 'reale', catalogo: catalogo(['p1'], true) }, 'products', avviso, ['Lamp is now €12']), true);
  assert.deepEqual(chiesti, ['p1']);
  assert.deepEqual(chiamate, [['Lamp is now €12']]);
  chiamate.length = 0;
  assert.equal(await esegui({ modalita: 'reale', catalogo: catalogo(['p1'], false) }, 'products', avviso, ['x']), false);
  // Nessuna modifica entrata in coda (catalogo non collegato, azione dimostrativa, valore tornato com'era): niente frase.
  chiesti = null;
  assert.equal(await esegui({ modalita: 'reale', catalogo: catalogo([], true) }, 'products', avviso, ['x']), false);
  assert.equal(chiesti, null);
  assert.equal(await esegui({ modalita: 'reale' }, 'products', avviso, ['x']), false);
  assert.equal(chiamate.length, 0);
});

test('conferma: un errore sincrono del motore o del catalogo vale «non confermato»', async () => {
  assert.equal(await conferma({ chiave: 'products', catalogo: { scrittiOra() { throw Error('x'); } } }), false);
  assert.equal(await conferma({ chiave: 'settings', moduli: { reali: new Set(['settings']), confermato() { throw Error('x'); } } }), false);
});

test('cliente nuovo con la città: «Cliente aggiunto…» solo dopo la risposta del server, mai se la creazione fallisce', async () => {
  const x = { id: 'tmp1', name: 'Luca Prova', email: 'l@example.invalid', city: 'Roma', tags: [], consent: false };
  const avvisi = [];
  await assert.rejects(clienti.crea(x, { api: async () => { throw new Error('rifiutata'); }, avviso: t => avvisi.push(t) }));
  assert.deepEqual(avvisi, []);
  const ordine = [];
  const id = await clienti.crea(x, { api: async () => { ordine.push('server'); return { id: 'cus_9' }; }, avviso: t => ordine.push(t) });
  assert.equal(id, 'cus_9');
  assert.equal(ordine[0], 'server');
  assert.match(ordine[1], /^Cliente aggiunto senza la città/);
});
