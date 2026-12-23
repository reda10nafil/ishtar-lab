// Lancio unico delle prove a schermo (piani, ticket 02, 23/12/2026): il verdetto non deve mai dire «passata» a una prova
// fallita, fermata, scaduta o senza esito, e il confronto delle catture non deve mai dire «uguali» senza aver confrontato.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
import { diversita, giudizio } from '../tools/prove-schermo/confronto.mjs';
import { problemiDi, verdetto, dimenticate } from '../tools/prove-schermo/verdetto.mjs';
import { PROVE, FUORI } from '../tools/prove-schermo/elenco.mjs';
import { aGruppi, corsie, lunghePrima, respira } from '../tools/prove-schermo/corsie.mjs';

const giro = (esito, altro = {}) => ({ codice: 0, scaduta: false, testo: '', esito, ...altro });
const passa = (esito, prova = {}, altro) => verdetto(prova, giro(esito, altro)).ok;

test('verdetto: un esito pulito passa, uno con falliti no, in tutte le forme usate dalle prove', () => {
  assert.equal(passa({ superati: 3, falliti: 0, errori: [] }), true);
  for (const guasto of [{ falliti: 1 }, { falliti: ['x'] }, { fallite: ['x'] }, { no: ['x'] }, { errori: ['pageerror: x'] }, { inattese: ['POST /x'] }, { eccezione: 'Timeout' },
    { controlli: ['ok a', 'NO b'] }, { controlli: [['a', true], ['b', false]] }, { controlli: [['ok', 'a'], ['NO', 'b']] }]) assert.equal(passa({ superati: 9, ...guasto }), false, JSON.stringify(guasto));
});

test('verdetto: fermata, scaduta o senza esito non è mai passata', () => {
  const buono = { superati: 3 };
  assert.equal(passa(buono, {}, { codice: 1, testo: 'Error: boom' }), false);
  assert.match(verdetto({}, giro(buono, { codice: 1, testo: 'Error: boom' })).problemi[0], /boom/);
  assert.equal(passa(buono, {}, { scaduta: true, codice: null }), false);
  for (const niente of [null, undefined, 'ok', 3]) assert.equal(passa(niente), false, String(niente));
});

test('verdetto: gli attesi contano solo se veri, e una forma diversa dal solito non passa', () => {
  assert.equal(passa({ n: 3 }, { attesi: e => ({ tre: e.n === 3 }) }), true);
  assert.deepEqual(verdetto({ attesi: e => ({ tre: e.n === 3, due: e.n === 2 }) }, giro({ n: 3 })).problemi, ['atteso: due']);
  assert.equal(passa({ n: 3 }, { attesi: () => ({ boh: undefined }) }), false);
  assert.match(verdetto({ attesi: e => ({ x: e.manca.y === 1 }) }, giro({})).problemi[0], /forma diversa/);
});

test('verdetto: gli errori ammessi sono solo quelli voluti dalla prova', () => {
  assert.deepEqual(problemiDi({ errori: ['status of 503'] }, { ammessi: /status of 503/ }), []);
  assert.equal(problemiDi({ errori: ['status of 503', 'TypeError'] }, { ammessi: /status of 503/ }).length, 1);
});

test('ogni prova del progetto è nel lancio unico o è fuori con un motivo', () => {
  const qui = new URL('../tools/prove-schermo/', import.meta.url), file = readdirSync(qui).filter(f => /^(prova|giro|clic)-.*\.js$/.test(f));
  assert.ok(file.length > 30);
  assert.deepEqual(dimenticate(file, PROVE, FUORI), []);
  for (const f of [...PROVE.flatMap(p => p.file ?? [p.comando[0]]), ...Object.keys(FUORI)]) assert.ok(existsSync(new URL(f, qui)), `${f} non c'è più`);
  assert.equal(new Set(PROVE.map(p => p.nome)).size, PROVE.length, 'nomi doppi: gli esiti si sovrascriverebbero');
  for (const p of PROVE) { assert.ok(p.cosa && (p.comando || ['demo', 'reale'].includes(p.modo)), p.nome); assert.ok(p.attesi, `${p.nome}: senza un conteggio passerebbe anche se non guardasse niente`); }
  for (const motivo of Object.values(FUORI)) assert.ok(motivo.length > 15);
});

test('corsie: ogni prova una volta, mai più di n insieme, esiti nell’ordine dell’elenco', async () => {
  for (const [quante, n] of [[7, 3], [2, 4], [3, 1], [0, 4]]) {
    let ora = 0, massimo = 0; const viste = [], lista = Array.from({ length: quante }, (_, i) => i);
    const esiti = await corsie(lista, n, async x => { massimo = Math.max(massimo, ++ora); viste.push(x); await new Promise(r => setTimeout(r, (quante - x) * 2)); ora--; return x * 10; });
    assert.deepEqual(esiti, lista.map(x => x * 10));
    assert.deepEqual([...viste].sort(), lista);
    assert.equal(massimo, Math.min(quante, n));
  }
  assert.deepEqual(lunghePrima([{ nome: 'a' }, { nome: 'b', minuti: 8 }, { nome: 'c', minuti: 6 }, { nome: 'd' }]).map(p => p.nome), ['b', 'c', 'a', 'd']);
});

test('due prove pesanti non vanno mai insieme, e ogni prova si fa una volta', async () => {
  for (const n of [1, 2, 3, 5]) {
    let pesanti = 0, ora = 0; const fatte = [];
    await aGruppi(PROVE, n, async p => {
      ora++; if (p.pesante) assert.equal(++pesanti, 1, p.nome);
      assert.ok(ora <= n, `${ora} insieme con --insieme=${n}`);
      await new Promise(r => setTimeout(r, 1)); fatte.push(p.nome); ora--; if (p.pesante) pesanti--;
    });
    assert.deepEqual(fatte.sort(), PROVE.map(p => p.nome).sort());
  }
  assert.ok(PROVE.filter(p => /giro-(t08|lingua|console)/.test(p.file?.[0] ?? '')).every(p => p.pesante));
});

test('prima di un lancio si aspetta che le connessioni si liberino, senza restare fermi per sempre', async () => {
  const conta = valori => async () => valori.shift() ?? 9999;
  assert.equal(await respira(100, conta([500, 200, 99]), { attesa: 1 }), 2);
  assert.equal(await respira(100, async () => null, { attesa: 1 }), 0);
  assert.equal(await respira(100, conta([]), { attesa: 1, giri: 4 }), 4);
});

test('il giro di layout diviso in parti copre tutte le larghezze', () => {
  const parti = PROVE.filter(p => p.file?.includes('giro-t08.js')).flatMap(p => p.ambiente.LARGHEZZE.split(',').map(Number)).sort((a, b) => a - b);
  assert.deepEqual(parti, [390, 820, 1100, 1280, 1440, 1920]);
});

test('confronto: conta i punti cambiati e dice dove, oltre la tolleranza', () => {
  const nero = () => new Uint8ClampedArray(4 * 4 * 3).fill(0), b = nero();
  assert.deepEqual(diversita(nero(), b, 4), { punti: 0, riquadro: null });
  b[4 * 5] = 10; assert.equal(diversita(nero(), b, 4).punti, 0, 'sotto la tolleranza');
  b[4 * 5] = 200; b[4 * 10 + 2] = 200;
  assert.deepEqual(diversita(nero(), b, 4), { punti: 2, riquadro: [1, 1, 2, 2] });
  assert.equal(diversita(nero(), new Uint8ClampedArray(4), 4).punti, Infinity);
});

test('confronto: «uguali» solo se ogni vista è stata davvero confrontata', () => {
  const v = ['a', 'b'];
  assert.equal(giudizio(v, { a: { punti: 0 }, b: { punti: 20 } }).stato, 'uguali');
  assert.equal(giudizio(v, { a: { punti: 0 }, b: { punti: 21 } }).stato, 'cambiate');
  assert.equal(giudizio(v, { a: { punti: 0 }, b: { misure: 'cambiate' } }).stato, 'cambiate');
  assert.equal(giudizio(v, { a: { punti: 0 }, b: { punti: NaN } }).stato, 'cambiate');
  assert.equal(giudizio(v, { a: { punti: 0 }, b: { senza: true } }).stato, 'senza-riferimento');
  assert.equal(giudizio(v, { a: { punti: 0 } }).stato, 'non-aperte');
  assert.equal(giudizio([], {}).stato, 'senza-riferimento');
});
