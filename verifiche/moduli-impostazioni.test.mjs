// Impostazioni (ticket 21): fuso, ragione sociale, valuta, comandi del team, attività; testi presenti nel bundle.
// Uso: node --test verifiche/moduli-impostazioni.test.mjs (dalla cartella redx).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  opzioniFuso, scartoUtc, fusoDi, FUSO_PREDEFINITO, testoRagione, ragioneDaStampare, valutaScritta, comandiPersona, senzaPersona,
  confermaTogli, ultimeVoci, VOCI_ATTIVITA, INVITO, salvatiNegozio,
} from '../frontend/ishtar-lab/moduli/impostazioni.mjs';
import { rigaAttivita } from '../frontend/ishtar-lab/moduli/attivita.js';

const INVERNO = Date.UTC(2026, 0, 15, 12), ESTATE = Date.UTC(2026, 6, 15, 12);

test('fuso orario: distanza da UTC con l’ora legale, elenco senza doppioni, un fuso salvato altrove resta scelto', () => {
  assert.deepEqual([scartoUtc('Europe/Rome', INVERNO), scartoUtc('Europe/Rome', ESTATE)], ['UTC+1', 'UTC+2']);
  assert.deepEqual([scartoUtc('Europe/London', INVERNO), scartoUtc('America/New_York', INVERNO), scartoUtc('Asia/Kolkata', INVERNO)], ['UTC', 'UTC−5', 'UTC+5:30']);
  assert.equal(scartoUtc('Marte/Olimpo', INVERNO), '');
  const base = opzioniFuso(FUSO_PREDEFINITO, INVERNO);
  assert.equal(new Set(base.map(o => o.id)).size, base.length);
  assert.equal(base[0].nome, 'Roma (UTC+1)');
  for (const o of base) assert.ok(scartoUtc(o.id, INVERNO), `${o.id} non è un fuso`);
  const altro = opzioniFuso('Asia/Kolkata', INVERNO);
  assert.deepEqual([altro.length, altro[0]], [base.length + 1, { id: 'Asia/Kolkata', nome: 'Kolkata (UTC+5:30)' }]);
  assert.equal(opzioniFuso('Marte/Olimpo', INVERNO).length, base.length);
});

test('una demo salvata prima del T21 non ha i campi nuovi: valori scritti, mai «undefined»', () => {
  assert.deepEqual([fusoDi({}), fusoDi(undefined), fusoDi({ timeZone: ' ' }), fusoDi({ timeZone: 'Asia/Dubai' })], ['Europe/Rome', 'Europe/Rome', 'Europe/Rome', 'Asia/Dubai']);
  assert.deepEqual([testoRagione({}), testoRagione(undefined), testoRagione({ legalName: 'Prova S.r.l.' })], ['', '', 'Prova S.r.l.']);
});

test('ragione sociale in fattura: solo se dice qualcosa in più del nome', () => {
  assert.equal(ragioneDaStampare({ store: 'Prova', legalName: ' Prova S.r.l. ' }), 'Prova S.r.l.');
  assert.equal(ragioneDaStampare({ store: 'Prova', legalName: 'PROVA ' }), '');
  assert.equal(ragioneDaStampare({ store: 'Prova' }), '');
});

test('valuta e IVA scritte, senza aliquote inventate', () => {
  assert.equal(valutaScritta({ currency: 'EUR', vat: true }), 'Euro (EUR) · i prezzi comprendono l’IVA');
  assert.equal(valutaScritta({ currency: 'gbp', vat: false }), 'Sterlina britannica (GBP) · i prezzi sono senza IVA');
  assert.equal(valutaScritta({ currency: 'CHF' }), 'CHF · i prezzi sono senza IVA');
  assert.doesNotMatch(valutaScritta({ vat: true }), /%/);
});

test('team: titolare intoccabile; con i dati reali solo i comandi che il server sa eseguire', () => {
  const io = { id: 'noor', access: 'Owner', role: 'Owner' }, anna = { id: 's1', name: 'Anna', access: 'Staff', role: 'Staff' }, invito = { id: 'invite_1', name: 'Luca', access: 'Staff', role: INVITO };
  for (const reale of [false, true]) assert.deepEqual(comandiPersona(io, reale), { accesso: false, attivo: false, togli: null });
  assert.deepEqual(comandiPersona({ ...io, access: 'Admin' }, true).togli, null, 'chi è collegato non si toglie da solo');
  assert.deepEqual(comandiPersona(anna, false), { accesso: true, attivo: true, togli: 'persona' });
  assert.deepEqual(comandiPersona(anna, true), { accesso: true, attivo: false, togli: 'persona' });
  assert.deepEqual(comandiPersona(invito, false), { accesso: true, attivo: true, togli: 'invito' });
  assert.deepEqual(comandiPersona(invito, true), { accesso: false, attivo: false, togli: 'invito' });
  assert.deepEqual(senzaPersona([io, anna, invito], 's1').map(x => x.id), ['noor', 'invite_1']);
  for (const c of [confermaTogli(anna, 'persona'), confermaTogli(invito, 'invito')]) assert.ok(c.danger && c.title.includes(c.title.includes('Anna') ? 'Anna' : 'Luca') && c.body && c.ok);
});

test('attività: ultime voci dalla più recente, senza toccare il registro', () => {
  const log = [{ id: 'nuova', t: 5 }, ...Array.from({ length: 11 }, (_, i) => ({ id: i, t: 20 - i }))]; // l'orologio della demo è ripartito
  assert.deepEqual(ultimeVoci(log).map(v => v.id), ['nuova', 0, 1, 2, 3, 4, 5, 6]);
  assert.equal(VOCI_ATTIVITA, 8);
  assert.equal(log.length, 12);
  assert.deepEqual(ultimeVoci(undefined), []);
});

test('riga dell’attività: persona e fatto nella demo, prima il fatto nel database', () => {
  const R = { jsx: (tipo, p) => ({ tipo, ...p }) };
  const riga = rigaAttivita({ R, quando: () => 'ora' });
  const testo = x => (typeof x === 'string' ? x : [x.children].flat().map(testo).join(''));
  assert.equal(riga({ what: 'invited Luca', t: 1, href: 'settings/team' }, { name: 'Anna Verdi' }).map(testo).join('|'), 'Anna| |invited Luca|ora');
  assert.equal(riga({ what: 'collection deleted', t: 1, fatto: true }, { name: 'Anna Verdi' }).map(testo).join('|'), 'Collezione eliminata|Anna · ora');
});

test('pagina Impostazioni: parti nuove al loro posto, aliquota e promesse false tolte', () => {
  const b = readFileSync('frontend/ishtar-lab/assets/settings-FLOWvINR.js', 'utf8');
  for (const x of ['IlIm.Fuso', 'IlIm.Valuta', 'IlIm.Togli', 'IlIm.Movimento', 'IlIm.Attivita', 'IlIm.testi.ragione', '`chats`,`Chats`', 'checked:e[t]??!0']) assert.ok(b.includes(x), x);
  assert.doesNotMatch(b, /20% VAT/);
  assert.match(b, /IlR\?IlIm\.testi\.datiReali:`Demo data`/, 'con i dati reali la scheda non si chiama «Dati demo»');
  assert.match(b, /!IlR&&\(0,D\.jsxs\)\(`div`,\{className:`row-set`,children:\[\(0,D\.jsxs\)\(`span`,\{className:`row-set__text`,children:\[\(0,D\.jsx\)\(`b`,\{children:`Reset demo data`/, 'niente «Ripristina i dati demo» con i dati reali');
});

test('salvatiNegozio: cambia con i valori che il modulo Negozio mostra, non con gli altri (ticket 07)', () => {
  const base = { store: 'Lumelle', email: 'a@b.it', phone: '', address: 'Via 1', vatNo: '', legalName: '', timeZone: 'Europe/Rome', goal: 0, goalMonth: 24000, themeAccent: 'blu' };
  const k = salvatiNegozio(base);
  assert.equal(salvatiNegozio({ ...base }), k, 'stessi valori, stessa chiave: il modulo non riprende niente mentre si scrive');
  assert.equal(salvatiNegozio({ ...base, themeAccent: 'rosa' }), k, 'un campo che il modulo non mostra non conta');
  for (const campo of ['store', 'email', 'phone', 'address', 'vatNo', 'legalName', 'timeZone', 'goal', 'goalMonth'])
    assert.notEqual(salvatiNegozio({ ...base, [campo]: `${base[campo]}x` }), k, campo);
  assert.equal(salvatiNegozio(undefined), salvatiNegozio({}), 'impostazioni mancanti: una chiave e nessun errore');
});
