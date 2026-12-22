// Suoni dei clic: preferenza per dispositivo (accesi di default), limite dei clic ravvicinati, campi di testo esclusi.
// Nessun DOM né audio.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHIAVE, INTERVALLO_MIN, suoniAttivi, impostaSuoni, puoSuonare, eCampoDiTesto, SELETTORE_CLIC } from '../frontend/ishtar-lab/moduli/suoni.mjs';

const archivio = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };

test('accesi di default, anche senza archivio o con archivio che non legge', () => {
  assert.equal(suoniAttivi(archivio()), true);
  assert.equal(suoniAttivi(undefined), true);
  assert.equal(suoniAttivi({ getItem() { throw new Error('bloccato'); } }), true);
});

test('spegnere e riaccendere resta salvato sotto la sua chiave', () => {
  const a = archivio();
  assert.equal(impostaSuoni(a, false), false);
  assert.equal(a.m.get(CHIAVE), 'spenti');
  assert.equal(suoniAttivi(a), false);
  assert.equal(impostaSuoni(a, true), true);
  assert.equal(a.m.get(CHIAVE), 'attivi');
  assert.equal(suoniAttivi(a), true);
});

test('un archivio che non scrive non rompe nulla', () => {
  assert.equal(impostaSuoni({ setItem() { throw new Error('pieno'); } }, false), false);
});

test('clic ravvicinati: suona il primo, poi solo dopo l’intervallo', () => {
  assert.equal(puoSuonare(1000, null), true);
  assert.equal(puoSuonare(1000 + INTERVALLO_MIN - 1, 1000), false);
  assert.equal(puoSuonare(1000 + INTERVALLO_MIN, 1000), true);
});

test('i campi in cui si scrive non suonano, caselle e pulsanti sì', () => {
  assert.equal(eCampoDiTesto({ tagName: 'INPUT', type: 'text' }), true);
  assert.equal(eCampoDiTesto({ tagName: 'INPUT', type: 'search' }), true);
  assert.equal(eCampoDiTesto({ tagName: 'INPUT' }), true);
  assert.equal(eCampoDiTesto({ tagName: 'TEXTAREA' }), true);
  assert.equal(eCampoDiTesto({ tagName: 'DIV', isContentEditable: true }), true);
  assert.equal(eCampoDiTesto({ tagName: 'INPUT', type: 'checkbox' }), false);
  assert.equal(eCampoDiTesto({ tagName: 'BUTTON' }), false);
  assert.equal(eCampoDiTesto(null), false);
});

test('il selettore copre pulsanti, link, schede, interruttori e schede delle board', () => {
  for (const s of ['button', 'a[href]', '[role="tab"]', '[role="switch"]', '.dcard']) assert.ok(SELETTORE_CLIC.includes(s), s);
});
