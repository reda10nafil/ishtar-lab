// S01b dei salvataggi (UX-03): nei bundle serviti ogni frase di successo avvolta passa da moduli/esiti.mjs (IlEs.poi) con lo
// stesso avviso del kit del bundle, e niente resta della chiamata di prima. Il kit non si legge: l'alias dell'avviso (export
// F del kit) si ricava dall'importazione che ogni bundle fa del kit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { MODIFICHE_S01B } from '../tools/bundle-s01b.mjs';
import { MODIFICHE_P10A } from '../tools/bundle-p10a.mjs';
import { superata } from './aiuto-bundle.mjs';
import ADATTATORI from '../frontend/ishtar-lab/moduli/elenco.mjs';

const ASSETS = new URL('../frontend/ishtar-lab/assets/', import.meta.url);
const leggi = f => readFileSync(new URL(f, ASSETS), 'utf8');
const conta = (testo, pezzo) => testo.split(pezzo).length - 1;
const IMPORTA = 'import*as IlEs from"../moduli/esiti.mjs"';
const CHIAVI = new Set([...ADATTATORI.map(a => a.chiave), 'products']);
// Alias dell'avviso del kit nel bundle: `F as x` nell'importazione da ./kit-BLRx7j0_.js (o da ../assets/… nei moduli).
const aliasAvviso = testo => [...testo.matchAll(/import\{([^}]*)\}from"\.\/kit-BLRx7j0_\.js"/g)].flatMap(m => m[1].split(',').map(s => s.trim().split(/\s+as\s+/)))
  .find(([nome]) => nome === 'F')?.[1] ?? null;

test('ogni coppia è applicata una volta e la chiamata di prima non resta', () => {
  for (const [file, coppie] of Object.entries(MODIFICHE_S01B)) {
    const testo = leggi(file);
    for (const [prima, dopo] of coppie) {
      if (!superata(file, dopo, MODIFICHE_P10A)) assert.equal(conta(testo, dopo), 1, `${file}: ${dopo.slice(0, 80)}`);
      if (!dopo.includes(prima)) assert.equal(conta(testo, prima), 0, `${file}: resta ${prima.slice(0, 80)}`);
    }
  }
});

test('ogni bundle avvolto importa esiti.mjs una volta e usa l’avviso del suo kit, con una chiave nota', () => {
  for (const file of Object.keys(MODIFICHE_S01B)) {
    const testo = leggi(file);
    assert.equal(conta(testo, IMPORTA), 1, `${file}: importazione`);
    const alias = aliasAvviso(testo);
    assert.ok(alias, `${file}: alias dell'avviso del kit`);
    const chiamate = [...testo.matchAll(/IlEs\.poi\(`([^`]+)`,([\w$]+),/g)];
    assert.ok(chiamate.length > 0, `${file}: nessuna frase avvolta`);
    for (const [, chiave, usato] of chiamate) {
      assert.equal(usato, alias, `${file}: ${chiave} con ${usato}, l'avviso è ${alias}`);
      assert.ok(CHIAVI.has(chiave), `${file}: chiave sconosciuta ${chiave}`);
    }
  }
});

test('restano fuori gli avvisi d’attenzione: nessuna coppia avvolge una chiamata con warn', () => {
  for (const [file, coppie] of Object.entries(MODIFICHE_S01B)) {
    for (const [, dopo] of coppie) if (dopo.includes('IlEs.poi(')) assert.doesNotMatch(dopo, /warn:/, `${file}: ${dopo.slice(0, 80)}`);
  }
});

test('Impostazioni › Negozio: «Store details saved» passa dall’elenco settings', () => {
  const testo = leggi('settings-FLOWvINR.js');
  assert.equal(conta(testo, 'IlEs.poi(`settings`,t,`Store details saved`)'), 1);
  assert.equal(conta(testo, 't(`Store details saved`)'), 0);
});

// Fine della chiamata che si apre alla parentesi `i`: parentesi bilanciate, saltando stringhe e template (anche `${…}`).
function chiusura(testo, i) {
  let profondita = 0;
  const pila = [];
  for (let k = i; k < testo.length; k++) {
    const c = testo[k], cima = pila.at(-1);
    if (cima === '`') {
      if (c === '\\') k++;
      else if (c === '`') pila.pop();
      else if (c === '$' && testo[k + 1] === '{') { pila.push('${'); k++; }
      continue;
    }
    if (cima === '"' || cima === "'") { if (c === '\\') k++; else if (c === cima) pila.pop(); continue; }
    if (c === '`' || c === '"' || c === "'" || c === '{') pila.push(c);
    else if (c === '}') pila.pop();
    else if (c === '(') profondita++;
    else if (c === ')' && --profondita === 0 && !pila.length) return k + 1;
  }
  return -1;
}

// Frasi lasciate fuori apposta (inventario di S01b): esportazioni, copia del codice, stampa dello scontrino, ripristino
// della demo (solo demo), bentornato dopo l'accesso, e il dialog del nuovo prodotto, che non si apre più (il menu chiama la
// scheda del catalogo, che dice «salvato» dopo la risposta del server).
const FUORI = [/exported`/, /copied`/, /`Receipt sent to the printer`/, /`Demo data reset`/, /`Welcome back, /, /saved as a draft`/];

test('inventario: ogni frase dell’avviso del kit nei bundle è avvolta, d’attenzione o fra le escluse', () => {
  let avvolte = 0, attenzione = 0, escluse = 0;
  for (const file of readdirSync(ASSETS).filter(n => n.endsWith('.js') && !n.startsWith('kit-'))) {
    const testo = leggi(file);
    const alias = aliasAvviso(testo);
    if (!alias) continue;
    avvolte += [...testo.matchAll(/IlEs\.poi\(`[^`]+`,([\w$]+),/g)].filter(m => m[1] === alias).length;
    for (const m of testo.matchAll(new RegExp(`(?<![\\w$.])${alias.replace(/\$/g, '\\$')}\\(`, 'g'))) {
      const fine = chiusura(testo, m.index + alias.length);
      const chiamata = testo.slice(m.index, fine > 0 ? fine : m.index + 200);
      if (!/[`'"]/.test(chiamata.slice(0, 200))) continue; // senza testo: un'altra funzione locale con lo stesso nome
      if (/warn:!0/.test(chiamata)) { attenzione++; continue; }
      if (FUORI.some(r => r.test(chiamata))) { escluse++; continue; }
      assert.fail(`${file}: frase senza l'aiuto «${chiamata.slice(0, 100)}»`);
    }
  }
  const coppie = Object.values(MODIFICHE_S01B).flat().filter(([, dopo]) => dopo.includes('IlEs.poi(')).length;
  assert.equal(avvolte, coppie, 'frasi avvolte nei bundle = coppie che avvolgono');
  assert.equal(attenzione, 6, "avvisi d'attenzione (cassa e ingrosso 5, codice finito 1)");
  assert.equal(escluse, 8, 'esportazioni (3), copia, stampa, demo, bentornato, nuovo prodotto');
});

test('board degli ordini: l’avviso dello spostamento passa dall’aiuto, con l’elenco degli ordini', () => {
  const testo = readFileSync(new URL('../frontend/ishtar-lab/moduli/board-ordini.js', import.meta.url), 'utf8');
  assert.equal(conta(testo, "import { poi } from './esiti.mjs';"), 1);
  assert.equal(conta(testo, "poi('orders', avvisoKit, avvisoSpostamento(o, verso)"), 1);
  assert.equal(conta(testo, 'avvisoKit(avvisoSpostamento('), 0);
});
