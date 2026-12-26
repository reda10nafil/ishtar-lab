// Calendario del negozio (piani, ticket 07, voce UX-06): moduli/fuso.mjs. Il computer dei test sta a Kiritimati (UTC+14),
// lontano da ogni fuso dei casi: un conto che usasse ancora l'ora del computer darebbe un altro giorno. Gli istanti sono
// scritti in UTC, mai con `new Date(anno, mese, giorno)`. La tabella dei casi è la stessa del server (periodi.unit.spec.ts).
process.env.TZ = 'Pacific/Kiritimati';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const F = await import('../frontend/ishtar-lab/moduli/fuso.mjs');
const CASI = JSON.parse(readFileSync(new URL('../backend/piattaforma/packages/api/src/api/admin/analisi/lib/__tests__/fuso-casi.json', import.meta.url), 'utf8'));
const iso = ms => new Date(ms).toISOString();
const due = n => String(n).padStart(2, '0');
const ROMA = 'Europe/Rome', NY = 'America/New_York';

test('il computer dei test è davvero lontano (UTC+14)', () => {
  assert.equal(new Date(Date.UTC(2026, 11, 1)).getTimezoneOffset(), -840);
});

test('parti di un istante nel fuso: stessa tabella del server', () => {
  for (const c of CASI.parti) {
    const p = F.partiNelFuso(Date.parse(c.istante), c.fuso);
    assert.equal(`${p.anno}-${due(p.mese)}-${due(p.giorno)} ${due(p.ora)}:${due(p.minuto)}`, c.atteso, `${c.fuso} ${c.istante}`);
    assert.equal(p.settimana, c.settimana, `${c.fuso} ${c.istante} giorno della settimana`);
  }
});

test('istante di una data e ora del fuso: stessa tabella del server, cambi dell’ora compresi', () => {
  for (const c of CASI.istanti) {
    const [, anno, mese, giorno, ora, minuto] = /^(\d+)-(\d+)-(\d+) (\d+):(\d+)$/.exec(c.data).map(Number);
    assert.equal(iso(F.istante({ anno, mese, giorno, ora, minuto }, c.fuso)), c.atteso, `${c.fuso} ${c.data}`);
  }
});

test('le 23:30 e le 00:30 intorno al primo del mese cadono nel mese giusto del negozio', () => {
  const prima = Date.parse('2026-11-30T22:30:00Z'), dopo = Date.parse('2026-11-30T23:30:00Z'); // a Roma 23:30 del 30/11 e 00:30 dell'1/12
  assert.equal(F.chiaveMese(prima, ROMA), '2026-11');
  assert.equal(F.chiaveMese(dopo, ROMA), '2026-12');
  assert.equal(F.chiaveGiorno(dopo, ROMA), '2026-12-01');
  assert.equal(iso(F.inizioMese(dopo, 0, ROMA)), '2026-11-30T23:00:00.000Z');
  assert.equal(iso(F.inizioMese(prima, 1, ROMA)), '2026-11-30T23:00:00.000Z');
  assert.ok(prima < F.inizioMese(dopo, 0, ROMA) && dopo >= F.inizioMese(dopo, 0, ROMA));
  // A New York gli stessi istanti sono ancora il 30 novembre, alle 17:30 e alle 18:30.
  assert.equal(F.chiaveGiorno(dopo, NY), '2026-11-30');
  assert.equal(F.partiNelFuso(dopo, NY).ora, 18);
});

test('giorni, settimane e mesi seguono il calendario del fuso, anche col cambio dell’ora', () => {
  const t = Date.parse('2027-03-28T12:00:00Z'); // domenica del passaggio all'ora legale a Roma: 23 ore
  assert.equal(iso(F.inizioGiorno(t, ROMA)), '2027-03-27T23:00:00.000Z');
  assert.equal(F.piuGiorni(t, 1, ROMA) - F.inizioGiorno(t, ROMA), 23 * 3600e3);
  assert.equal(iso(F.piuGiorni(t, -1, ROMA)), '2027-03-26T23:00:00.000Z');
  assert.equal(iso(F.stessaOraPiuGiorni(Date.parse('2027-03-27T09:00:00Z'), 1, ROMA)), '2027-03-28T08:00:00.000Z'); // le 10 del giorno dopo
  assert.equal(iso(F.lunedi(t, ROMA)), '2027-03-21T23:00:00.000Z'); // lunedì 22 marzo
  assert.equal(iso(F.lunedi(Date.parse('2027-03-21T23:30:00Z'), ROMA)), '2027-03-21T23:00:00.000Z'); // già lunedì a Roma
  assert.equal(F.giorniDelMese(Date.parse('2028-02-10T12:00:00Z'), ROMA), 29);
  assert.equal(F.giorniDelMese(Date.parse('2027-01-31T23:30:00Z'), ROMA), 28); // a Roma è già febbraio
  assert.equal(iso(F.inizioMese(t, -11, ROMA)), '2026-03-31T22:00:00.000Z'); // aprile 2026, ora legale
  assert.equal(iso(F.istanteDelGiorno('2026-12-31', { ora: 23, minuto: 59, secondo: 59 }, ROMA)), '2026-12-31T22:59:59.000Z');
  assert.ok(Number.isNaN(F.istanteDelGiorno('31/12/2026', {}, ROMA)));
  assert.equal(F.giornoUtc(2026, 1, 5).toISOString(), '2026-01-05T12:00:00.000Z');
});

test('fuso della visita: quello letto al primo disegno, se il motore lo conosce; altrimenti quello del negozio', () => {
  const prima = globalThis.__ilFuso;
  try {
    delete globalThis.__ilFuso;
    assert.equal(F.fusoAttivo(), 'Europe/Rome');
    globalThis.__ilFuso = NY;
    assert.equal(F.fusoAttivo(), NY);
    assert.equal(F.chiaveGiorno(Date.parse('2026-12-01T03:00:00Z')), '2026-11-30');
    globalThis.__ilFuso = 'Marte/Olympus';
    assert.equal(F.fusoAttivo(), 'Europe/Rome');
    assert.equal(F.fusoValido(''), false);
    assert.equal(F.fusoValido('Asia/Kathmandu'), true);
  } finally { if (prima === undefined) delete globalThis.__ilFuso; else globalThis.__ilFuso = prima; }
});

test('valori mancanti: niente eccezioni, solo NaN', () => {
  assert.ok(Number.isNaN(F.inizioGiorno(NaN, ROMA)));
  assert.ok(Number.isNaN(F.partiNelFuso(undefined, ROMA).anno));
});
