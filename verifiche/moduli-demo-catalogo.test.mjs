// Ticket 24: in «Dati demo» niente arriva al database. Regole pure di moduli/modalita.mjs e catalogo/demo.mjs, e il rifiuto
// nelle funzioni che fanno partire le richieste. I gesti a schermo: tools/prove-schermo/prova-demo-isolata.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MODALITA, modalitaDati, inDemo, scritturaVietata } from '../frontend/ishtar-lab/moduli/modalita.mjs';
import { CHIAVE_STRATO, applicaStrato, registraStrato, leggiStrato, salvaStrato } from '../frontend/ishtar-lab/catalogo/demo.mjs';
import { richiesta } from '../frontend/ishtar-lab/chat/api.mjs';

const memoria = (iniziali = {}) => { const m = new Map(Object.entries(iniziali)); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
const conMemoria = async (iniziali, prova) => {
  const prima = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { value: memoria(iniziali), configurable: true, writable: true });
  try { return await prova(); } finally { if (prima) Object.defineProperty(globalThis, 'localStorage', prima); else delete globalThis.localStorage; }
};

test('modalità: reale se non è scritto altro, demo solo se è scritto demo', async () => {
  await conMemoria({}, () => assert.equal(modalitaDati(), 'reale'));
  await conMemoria({ [MODALITA]: 'reale' }, () => assert.equal(inDemo(), false));
  await conMemoria({ [MODALITA]: 'demo' }, () => assert.equal(inDemo(), true));
});

test('scritture: in demo passa solo la copia su disco dei dati del browser; nei dati reali passano tutte', () => {
  for (const m of ['POST', 'DELETE', 'PUT']) assert.equal(scritturaVietata('/api/m/ordini', m, true), true, m);
  assert.equal(scritturaVietata('/api/m/ordini', 'GET', true), false);
  assert.equal(scritturaVietata('/api/backup/stato-browser', 'POST', true), false);
  assert.equal(scritturaVietata('/api/backup/stato-browser/altro', 'POST', true), true);
  assert.equal(scritturaVietata('/api/m/ordini', 'POST', false), false);
});

test('strato della demo: tiene solo i campi diversi dal database e si toglie da sé', () => {
  const db = [{ id: 'a', name: 'Borsa', stock: 2, price: 50, cost: 20, status: 'active', incoming: 0, reorder: 5 }, { id: 'b', stock: 0, price: 10 }];
  let s = registraStrato({}, db[0], { stock: 3, price: 50, cost: 20, status: 'active', incoming: 0, reorder: 5 });
  assert.deepEqual(s, { a: { stock: 3 } });
  // Campi assenti nel database: i valori predefiniti del catalogo non sono una modifica.
  s = registraStrato(s, db[1], { stock: 0, price: 10, status: 'draft', incoming: 24, reorder: 5 });
  assert.deepEqual(s, { a: { stock: 3 }, b: { incoming: 24 } });
  assert.deepEqual(applicaStrato(db, s).map(p => [p.id, p.name, p.stock, p.incoming]), [['a', 'Borsa', 3, 0], ['b', undefined, 0, 24]]);
  assert.equal(db[0].stock, 2);
  assert.deepEqual(registraStrato(s, db[0], { stock: 2, price: 50 }), { b: { incoming: 24 } });
  // Un campo che lo strato non conosce non cambia la scheda di un prodotto.
  assert.equal(applicaStrato(db, { a: { name: 'Altro', stock: 9 } })[0].name, 'Borsa');
});

test('strato della demo: letto e salvato nel browser, vuoto se manca o è rovinato', () => {
  const m = memoria();
  assert.deepEqual(leggiStrato(m), {});
  salvaStrato({ a: { stock: 1 } }, m);
  assert.deepEqual(leggiStrato(m), { a: { stock: 1 } });
  salvaStrato({}, m);
  assert.equal(m.getItem(CHIAVE_STRATO), null);
  for (const v of ['rotto', '[]', 'null', '3']) assert.deepEqual(leggiStrato(memoria({ [CHIAVE_STRATO]: v })), {}, v);
});

test('chat: in demo nessuna richiesta parte, nemmeno una lettura', async () => {
  let chiamate = 0;
  const finto = async () => { chiamate++; return { ok: true, status: 200, json: async () => ({}) }; };
  await conMemoria({ [MODALITA]: 'demo' }, async () => {
    await assert.rejects(richiesta('/api/conversazioni', { fetch: finto }));
    await assert.rejects(richiesta('/api/conversazioni/1/messaggi', { metodo: 'POST', corpo: {}, fetch: finto }));
  });
  assert.equal(chiamate, 0);
  await conMemoria({ [MODALITA]: 'reale' }, () => richiesta('/api/conversazioni', { fetch: finto }));
  assert.equal(chiamate, 1);
});

test('il rifiuto sta prima di ogni fetch che scrive', () => {
  const leggi = f => readFileSync(new URL(`../frontend/ishtar-lab/${f}`, import.meta.url), 'utf8');
  const prima = (f, funzione, rifiuto) => { const s = leggi(f), i = s.indexOf(funzione), j = s.indexOf(rifiuto, i), k = s.indexOf('fetch(', i); assert.ok(i >= 0 && j > i && k > j, `${f}: ${funzione}`); };
  prima('moduli/moduli.js', 'export async function api(', 'scritturaVietata(path, method)');
  prima('catalogo/catalogo.js', 'async function api(', 'if(body&&inDemo())');
  prima('connettori/connettori.js', 'async request(path', 'scritturaVietata(path, method)');
});
