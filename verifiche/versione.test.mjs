// Versione dell'app da una fonte sola (piani, ticket 07: UX-08): uguale all'ultimo titolo datato del CHANGELOG.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VERSIONE } from '../frontend/ishtar-lab/versione.mjs';

test('la versione è la data dell’ultimo titolo del CHANGELOG (anno.mese.giorno)', () => {
  const date = [...readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8').matchAll(/^## (\d{4})-(\d{2})-(\d{2})\b/gm)].map(m => `${m[1]}.${m[2]}.${m[3]}`);
  assert.ok(date.length > 0, 'nessun titolo datato nel CHANGELOG');
  const ultima = date.sort().at(-1);
  assert.match(VERSIONE, /^\d{4}\.\d{2}\.\d{2}$/);
  assert.equal(VERSIONE, ultima, `CHANGELOG aggiornato al ${ultima}: scrivere VERSIONE = '${ultima}' in frontend/ishtar-lab/versione.mjs`);
});

test('la finestra «Licenza» mostra la versione, i crediti e i collegamenti ad avvisi e guida', () => {
  const codice = readFileSync(new URL('../frontend/ishtar-lab/catalogo/catalogo.js', import.meta.url), 'utf8');
  assert.match(codice, /import \{VERSIONE\} from '\.\.\/versione\.mjs'/);
  for (const pezzo of ['data-il-versione', 'data-il-crediti', 'href="/legal/AVVISI-COMPONENTI.txt"', 'href="#/help" data-il-guida']) assert.ok(codice.includes(pezzo), pezzo);
  assert.ok(!/\d{4}\.\d{2}\.\d{2}/.test(codice.slice(codice.indexOf('license(){'), codice.indexOf('edit(original)'))), 'nessuna versione scritta a mano nella finestra');
});
