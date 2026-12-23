// Aiuto (ticket 21): argomenti, domande, ricerca e stato dei servizi; testi presenti nel bundle.
// Uso: node --test verifiche/moduli-aiuto.test.mjs (dalla cartella redx).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARGOMENTI, RIQUADRI, DOMANDE, cercaDomande, primaDi, statoServizi, nomeArgomento, TESTI_AIUTO, PERCORSO_STATO } from '../frontend/ishtar-lab/moduli/aiuto.mjs';

test('ogni argomento ha almeno una risposta e ogni risposta un argomento', () => {
  assert.equal(RIQUADRI.length, 8);
  for (const a of ARGOMENTI) assert.ok(cercaDomande('', a.id).length > 0, `${a.id} senza risposte`);
  for (const d of DOMANDE) assert.ok(nomeArgomento(d.argomento) && d.t.endsWith('?') || d.t === 'Un cliente vuole fare un reso', d.t);
  assert.deepEqual(DOMANDE.map(d => d.i), DOMANDE.map((_, i) => i));
  for (const a of RIQUADRI) assert.equal(DOMANDE[primaDi(a.id)].argomento, a.id);
  assert.equal(primaDi('inesistente'), null);
});

test('ricerca: più parole, senza accenti né maiuscole, anche nel nome dell’argomento; con l’argomento si restringe', () => {
  assert.equal(cercaDomande('').length, DOMANDE.length);
  assert.ok(cercaDomande('  RESO cliente ').some(d => d.t === 'Un cliente vuole fare un reso'));
  assert.ok(cercaDomande('puo pagare').some(d => d.argomento === 'soldi'), 'senza accenti');
  assert.ok(cercaDomande("un'app").length && cercaDomande('un’app').length === cercaDomande("un'app").length, 'apostrofi uguali');
  assert.ok(cercaDomande('ingrosso').length >= 1);
  assert.deepEqual(cercaDomande('codice', 'cassa').map(d => d.argomento), ['cassa']);
  assert.deepEqual(cercaDomande('parolachenonce'), []);
});

test('le risposte non promettono cose che il pannello non fa', () => {
  const testo = DOMANDE.map(d => `${d.t} ${d.a}`).join(' ');
  assert.doesNotMatch(testo, /[Cc]olat|candel|laboratorio|14:00|entro due ore/);
  const reso = DOMANDE.find(d => d.t === 'Un cliente vuole fare un reso').a, rimborso = DOMANDE.find(d => d.t.startsWith('Il rimborso')).a;
  assert.match(reso, /mandata a parte/);
  assert.match(rimborso, /^No, per ora/);
});

test('stato dei servizi: solo dalla lettura vera', () => {
  assert.match(PERCORSO_STATO, /^\/api\/m\//);
  assert.equal(statoServizi({ ok: true, status: 200 }), 'attivo');
  for (const status of [502, 503, 504]) assert.equal(statoServizi({ ok: false, status }), 'spento');
  assert.equal(statoServizi(null), 'spento');
  for (const status of [401, 403, 500]) assert.equal(statoServizi({ ok: false, status }), 'errore');
  assert.doesNotMatch(Object.values(TESTI_AIUTO.stato).join(' '), /pagament|email/i);
});

test('conteggio delle risposte con l’argomento scelto', () => {
  assert.deepEqual([TESTI_AIUTO.conta(1, null), TESTI_AIUTO.conta(0, null), TESTI_AIUTO.conta(3, 'ordini')], ['1 risposta', '0 risposte', '3 risposte · Ordini e resi']);
});

test('pagina Aiuto: domande del modulo, riquadri e stato; niente testi della bottega di candele', () => {
  const b = readFileSync('frontend/ishtar-lab/assets/help-CflCBVmm.js', 'utf8');
  for (const x of ['IlTe.cercaDomande(r,IlAr)', 'IlAi.Riquadri', 'IlAi.Stato', 'IlTe.TESTI_AIUTO.cerca']) assert.ok(b.includes(x), x);
  assert.doesNotMatch(b, /Pour|candles|a label is emailed/);
});
