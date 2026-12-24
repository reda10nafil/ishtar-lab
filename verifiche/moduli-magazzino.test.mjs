// Magazzino nel pannello (piani, ticket 03): conteggio, movimenti e riserve di moduli/magazzino.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  leggiContati, nuovoIdConteggio, bozzaVuota, leggiBozza, segnaContati, daRicontare, cambiateIntanto, confronto, corpoConteggio, verbaleDa, verbaleDemo,
  leggiVerbale, csvVerbale, cercaRighe, rigaCercata, righeDemo, inOrdine, notaLeggibile, motivoMovimento, conteggioDi, quantitaMossa, conSegno, nomeDi,
  scadenzaDa, nuovaRiserva, notaRiserva, TESTI,
} from '../frontend/ishtar-lab/moduli/magazzino.mjs';

const riga = (n, giacenza, x = {}) => ({ id: `${n}@d`, articolo_id: n, deposito_id: 'd', deposito: 'Magazzino', sku: `SKU-${n}`, prodotto: `Borsa ${n}`, variante: 'Unica', giacenza, disponibili: giacenza, ...x });
const ID = 'cnt-20261223-9f03ab', conta = (b, r, testo) => segnaContati(b, r, testo, () => ID);
const inLingua = (l, f) => { const prima = globalThis.__ilLingua; globalThis.__ilLingua = l; try { return f(); } finally { globalThis.__ilLingua = prima; } };

test('numero contato: vuoto non è zero, solo interi da zero a un milione', () => {
  assert.deepEqual(['', '  ', null, undefined].map(leggiContati), [null, null, null, null]);
  assert.deepEqual(['0', ' 12 ', '007', '1000000'].map(leggiContati), [0, 12, 7, 1_000_000]);
  for (const s of ['-1', '2,5', '2.5', '1000001', '12345678', 'due', '1 2', '1e3']) assert.ok(Number.isNaN(leggiContati(s)), s);
});

test('codice del conteggio nella forma che il server accetta', () => {
  assert.equal(nuovoIdConteggio(Date.UTC(2026, 11, 23, 22), [159, 3, 171]), ID);
  assert.match(nuovoIdConteggio(), /^cnt-\d{8}-[0-9a-f]{6}$/);
  const server = readFileSync(new URL('../backend/piattaforma/packages/api/src/api/admin/magazzino/lib/conteggio.ts', import.meta.url), 'utf8');
  assert.ok(server.includes('/^cnt-\\d{8}-[0-9a-f]{6}$/'), 'la forma è la stessa nel server');
});

test('bozza: il codice nasce col primo numero e non cambia, cancellare un numero toglie la riga', () => {
  const a = riga('a', 10), b = riga('b', 3);
  let x = conta(bozzaVuota(), a, '8');
  assert.deepEqual(x, { id: ID, nota: '', righe: { 'a@d': { prima: 10, testo: '8' } } });
  x = segnaContati(x, b, '3', () => 'altro');
  assert.equal(x.id, ID);
  assert.deepEqual(Object.keys(segnaContati(x, a, '').righe), ['b@d']);
  // riscrivere aggiorna anche la quantità di partenza: quella che il foglio mostra adesso
  assert.equal(segnaContati(x, { ...a, giacenza: 9 }, '9').righe['a@d'].prima, 9);
});

test('bozza dal browser: rovinata o di un’altra forma vale come vuota', () => {
  for (const s of [null, '', '{', '[]', '7', '{"righe":null}', '"x"']) assert.deepEqual(leggiBozza(s), bozzaVuota(), String(s));
  const x = conta(bozzaVuota(), riga('a', 10), '8');
  assert.deepEqual(leggiBozza(JSON.stringify(x)), x);
  assert.deepEqual(leggiBozza('{"id":"boh","righe":{"a":{"prima":"1","testo":"2"},"b":{"prima":1,"testo":"2"}}}'), { id: null, nota: '', righe: { b: { prima: 1, testo: '2' } } });
});

test('scorte cambiate mentre si contava: da ricontare, tranne se è già la quantità contata', () => {
  const [a, b, c] = [riga('a', 10), riga('b', 5), riga('c', 4)];
  let x = [[a, '8'], [b, '4'], [c, '4']].reduce((s, [r, n]) => conta(s, r, n), bozzaVuota());
  const dopo = [{ ...a, giacenza: 9 }, { ...b, giacenza: 4 }, c];
  assert.deepEqual(cambiateIntanto(x, dopo), ['a@d']);
  x = daRicontare(x, ['a@d', 'mai-vista']);
  assert.deepEqual(x.righe['a@d'], { prima: 10, testo: '', riconta: true });
  assert.equal(confronto(x, dopo).contate.length, 2, 'una riga da ricontare non entra nel conteggio');
  assert.equal(confronto(x, dopo).daRicontare, 1);
  assert.equal(segnaContati(x, dopo[0], '').righe['a@d'].riconta, true, 'svuotarla non toglie il richiamo');
  assert.deepEqual(segnaContati(x, dopo[0], '9').righe['a@d'], { prima: 9, testo: '9' });
});

test('confronto: prima le differenze più grandi; ciò che non è stato contato resta fuori', () => {
  const righe = [riga('a', 10), riga('b', 5), riga('c', 4), riga('d', 7), riga('e', 1)];
  const x = [[righe[0], '10'], [righe[1], '4'], [righe[2], '9'], [righe[4], 'uno']].reduce((s, [r, n]) => conta(s, r, n), bozzaVuota());
  const c = confronto(x, righe);
  assert.deepEqual(c.contate.map(y => [y.riga.articolo_id, y.differenza]), [['c', 5], ['b', -1], ['a', 0]]);
  assert.deepEqual([c.sbagliate, c.diverse, c.differenza, c.totale], [1, 2, 4, 5]);
  assert.deepEqual(corpoConteggio({ ...x, nota: '  scaffale A ' }, c.contate.slice(0, 1)), { id: ID, nota: 'scaffale A', righe: [{ articolo_id: 'c', deposito_id: 'd', contata: 9, prima: 4 }] });
  assert.equal('nota' in corpoConteggio(x, c.contate), false);
});

test('verbale: i nomi dal foglio, le quantità dal server', () => {
  const r = riga('a', 10), x = conta(bozzaVuota(), r, '8'), c = confronto(x, [r]).contate;
  const v = verbaleDa({ id: ID, chi: 'a@b.it', quando: '2026-12-23T22:00:00.000Z', contati: 1, cambiati: 1, differenza: -3, righe: [{ articolo_id: 'a', deposito_id: 'd', prima: 11, contata: 8 }] }, c, ' nota ');
  assert.deepEqual(v.righe, [{ sku: 'SKU-a', prodotto: 'Borsa a', variante: 'Unica', deposito: 'Magazzino', prima: 11, contata: 8 }]);
  assert.equal(v.nota, 'nota');
  assert.deepEqual(leggiVerbale(JSON.stringify(v)), v);
  for (const s of [null, '{', '{}', '{"id":"x","righe":[]}']) assert.equal(leggiVerbale(s), null);
  const d = verbaleDemo(x, c, 'a@b.it', 5);
  assert.deepEqual([d.contati, d.cambiati, d.differenza, d.righe[0].prima], [1, 1, -2, 10]);
});

test('verbale in CSV: separatore della lingua, virgolette, niente formule da nomi e note', () => {
  const quando = new Date(2026, 11, 23, 9, 5).getTime();
  const v = { id: ID, chi: 'a@b.it', quando, nota: '=1+1', righe: [{ sku: 'S1', prodotto: 'Borsa "Zoe"; rossa', variante: '', deposito: 'M', prima: 7, contata: 6 }, { sku: '+39', prodotto: '@x', variante: '', deposito: 'M', prima: 0, contata: 0 }] };
  const [testa, una, due, coda] = inLingua('it', () => csvVerbale(v, () => 'Rita')).split('\r\n');
  assert.ok(testa.startsWith('\uFEFFConteggio;Quando;Chi;SKU;'));
  assert.equal(una, `${ID};2026-12-23 09:05;Rita;S1;"Borsa ""Zoe""; rossa";;M;7;6;-1;'=1+1`);
  assert.equal(due, `${ID};2026-12-23 09:05;Rita;'+39;'@x;;M;0;0;0;'=1+1`);
  assert.equal(coda, '');
  assert.ok(inLingua('en', () => csvVerbale(v)).includes(',7,6,-1,'));
});

test('ricerca nel foglio: SKU intero prima di tutto, poi l’unica trovata', () => {
  const righe = [riga('1', 1), riga('10', 1), riga('2', 1, { prodotto: 'Cintura' })];
  assert.equal(rigaCercata(righe, ' sku-1 ').articolo_id, '1', 'SKU-10 comincia uguale ma non è lui');
  assert.equal(rigaCercata(righe, 'cint').articolo_id, '2');
  assert.equal(rigaCercata(righe, 'borsa'), null);
  assert.equal(rigaCercata(righe, ''), null);
  assert.equal(cercaRighe(righe, 'BORSA').length, 2);
  assert.deepEqual(inOrdine([riga('10', 1), riga('2', 1)]).map(r => r.articolo_id), ['2', '10']);
  assert.deepEqual(righeDemo([{ id: 'p', name: 'X', sku: 'S', stock: -2, size: 'M', color: 'Nero' }])[0], { id: 'p@demo', articolo_id: 'p', deposito_id: 'demo', deposito: '', sku: 'S', prodotto: 'X', variante: 'M · Nero', giacenza: 0, prodotto_id: 'p' });
});

test('movimenti: le frasi del server tradotte, le note delle persone com’erano', () => {
  const it = n => inLingua('it', () => notaLeggibile(n)), en = n => inLingua('en', () => notaLeggibile(n));
  assert.deepEqual(it('Sale #5 voided: back in stock'), { testo: 'Vendita n. 5 annullata: merce rientrata', propria: false });
  assert.deepEqual(it('Return R-3, order #41'), { testo: 'Reso R-3 dell’ordine n. 41', propria: false });
  assert.deepEqual(it('Scatola rovinata · In arrivo -2 (ora 4)'), { testo: 'Scatola rovinata · In arrivo -2 (ora 4)', propria: true });
  assert.equal(en('In arrivo +24 (ora 24)').testo, 'On the way +24 (now 24)');
  assert.equal(en('Order #7 packed').testo, 'Order #7 packed');
  assert.deepEqual(it(null), { testo: '', propria: false });
  assert.equal(motivoMovimento({ tipo: 'conteggio', motivo: 'rettifica' }), 'Conteggio');
  assert.equal(motivoMovimento({ tipo: 'correzione', motivo: null }), 'Rettifica');
  assert.equal(conteggioDi({ id: `${ID}-10-8-x@y` }), ID);
  assert.equal(conteggioDi({ id: 'annulla-prova' }), null);
});

test('note scritte dal server: ognuna ha la sua frase', () => {
  const B = new URL('../backend/piattaforma/packages/api/src/', import.meta.url), note = [];
  for (const f of ['api/admin/cassa/lib/storico.ts', 'api/admin/ordini/lib/evasione.ts', 'api/admin/ordini/lib/resi.ts', 'workflows/catalogo/movimenti.ts']) {
    const s = readFileSync(new URL(f, B), 'utf8');
    for (const m of s.matchAll(/(?:nota:[^\n]*?|: )`([A-Z][^`]*#\$\{[^`]*)`|NOTA_INIZIALE = "([^"]+)"/g)) note.push((m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, '7'));
  }
  assert.ok(note.length >= 5, note.join(' | '));
  for (const n of note.filter(x => !/^(Order|Return)[^:]*(requested|received|cancelled)$/.test(x))) assert.equal(notaLeggibile(n).propria, false, n);
});

test('quantità mossa: gli scaffali, o la merce in arrivo se gli scaffali sono fermi', () => {
  assert.deepEqual(quantitaMossa({ prima: 3, dopo: 3, differenza: 0, in_arrivo_prima: 0, in_arrivo_dopo: 24 }), { prima: 0, dopo: 24, differenza: 24, arrivo: true });
  assert.deepEqual(quantitaMossa({ prima: 0, dopo: 24, differenza: 24, in_arrivo_prima: 24, in_arrivo_dopo: 0 }), { prima: 0, dopo: 24, differenza: 24, arrivo: false });
  assert.deepEqual(quantitaMossa({ prima: 3, dopo: 3, differenza: 0 }), { prima: 3, dopo: 3, differenza: 0, arrivo: false });
  assert.deepEqual([3, -3, 0].map(conSegno), ['+3', '−3', '0']);
});

test('chi: il nome dello staff, altrimenti ciò che ha scritto il server', () => {
  const staff = [{ email: 'Rita@Negozio.it', name: 'Rita' }, { name: 'Senza email' }];
  assert.equal(nomeDi('rita@negozio.it', staff), 'Rita');
  assert.equal(nomeDi('altro@negozio.it', staff), 'altro@negozio.it');
  assert.equal(inLingua('it', () => nomeDi('Automatic', staff)), 'Automatico');
  assert.equal(inLingua('en', () => nomeDi('Automatic')), 'Automatic');
  assert.equal(nomeDi('', staff), '—');
});

test('metti da parte: scadenza a fine giornata, mai inventata, e i rifiuti prima di chiamare il server', () => {
  assert.equal(scadenzaDa(''), null);
  assert.equal(scadenzaDa('2026-12-31'), new Date(2026, 11, 31, 23, 59, 59).toISOString());
  const r = riga('a', 3), adesso = new Date(2026, 11, 23, 12).getTime(), prova = x => nuovaRiserva({ riga: r, quantita: '1', giorno: '', nota: '', ...x }, adesso);
  assert.deepEqual(prova({}), { articolo_id: 'a', deposito_id: 'd', quantita: 1 });
  assert.deepEqual(prova({ giorno: '2026-12-23', nota: ' Anna ', quantita: '3' }), { articolo_id: 'a', deposito_id: 'd', quantita: 3, scade_il: scadenzaDa('2026-12-23'), descrizione: 'Anna' });
  assert.throws(() => prova({ riga: undefined }), /Scegli/);
  for (const q of ['0', '', '1,5']) assert.throws(() => prova({ quantita: q }), /intero/);
  assert.throws(() => prova({ quantita: '4' }), /Ne restano 3/);
  assert.throws(() => prova({ giorno: '2026-12-22' }), /passata/);
  assert.equal(notaRiserva({ descrizione: 'Manual reservation' }), '');
  assert.equal(notaRiserva({ descrizione: 'Anna' }), 'Anna');
});

test('testi: singolari e plurali', () => inLingua('it', () => {
  assert.equal(TESTI.confrontoSotto({ contate: [1], diverse: 0, differenza: 0 }), '1 articolo contato · tutto torna');
  assert.equal(TESTI.confrontoSotto({ contate: [1, 2, 3], diverse: 2, differenza: -4 }), '3 articoli contati · 2 da correggere · −4 pezzi in tutto');
  assert.equal(TESTI.liberate(1, 0), '1 riserva scaduta liberata');
  assert.equal(TESTI.liberate(3, 1), '3 riserve scadute liberate. Una non si è liberata: riprova fra poco.');
  assert.equal(TESTI.nomeFile({ id: ID }), 'conteggio-20261223-9f03ab.csv');
}));
