// Piani, ticket 10a (CRM-02): nei bundle serviti il consenso alle email passa sempre dalle finestre di moduli/consensi.js, e un cliente
// nuovo non nasce iscritto senza dire da dove viene il consenso (tools/bundle-p10a.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { MODIFICHE_P10A } from '../tools/bundle-p10a.mjs';

const ASSETS = new URL('../frontend/ishtar-lab/assets/', import.meta.url);
const leggi = f => readFileSync(new URL(f, ASSETS), 'utf8');
const conta = (testo, pezzo) => testo.split(pezzo).length - 1;

test('ogni coppia è applicata una volta e il testo di prima non resta', () => {
  for (const [file, coppie] of Object.entries(MODIFICHE_P10A)) {
    const testo = leggi(file);
    for (const [prima, dopo] of coppie) {
      assert.equal(conta(testo, dopo), 1, `${file}: ${dopo.slice(0, 80)}`);
      if (!dopo.includes(prima)) assert.equal(conta(testo, prima), 0, `${file}: resta ${prima.slice(0, 80)}`);
    }
  }
});

test('nessun bundle cambia il consenso da solo', () => {
  for (const file of readdirSync(ASSETS).filter(f => f.endsWith('.js') && !f.startsWith('kit-') && !/^(gsap|vendor)/.test(f))) {
    assert.equal(/\.consent=[^=]|consent:(?!!)[\w$]+,tags/.test(leggi(file)), false, file);
  }
});
