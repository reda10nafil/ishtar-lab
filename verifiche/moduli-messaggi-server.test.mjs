// Ticket 24: i messaggi di rifiuto del backend si leggono nella lingua del pannello. Il test li cerca nei sorgenti
// (invalido, rifiutato, conflitto, nonTrovato, MedusaError e messaggi dei controlli zod): uno nuovo senza italiano lo fa
// fallire e dice quale manca. Fuori: il portale delle aziende (api/vendor), gli outfit (senza pagina nel pannello) e i
// connettori, che hanno le loro frasi in connettori.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dalServer } from '../frontend/ishtar-lab/lingua/server.mjs';
import { IT, REGOLE, EN, REGOLE_EN } from '../frontend/ishtar-lab/lingua/testi/server.mjs';

const A = fileURLToPath(new URL('../backend/piattaforma/packages/api/src/', import.meta.url));
const inLingua = (l, f) => { const prima = globalThis.__ilLingua; globalThis.__ilLingua = l; try { return f(); } finally { globalThis.__ilLingua = prima; } };
const FUORI = /[\\/](vendor|outfit|connectors|importazioni|__tests__|smtp-notification|node_modules)([\\/]|$)/;
const file = d => readdirSync(d, { withFileTypes: true }).flatMap(e => { const p = join(d, e.name); return FUORI.test(p) ? [] : e.isDirectory() ? file(p) : /(?<!\.d|\.spec|\.test)\.ts$/.test(e.name) ? [p] : []; });
const L = '("(?:[^"\\\\]|\\\\.)*"|`(?:[^`\\\\]|\\\\.)*`)';
const CONTESTI = [
  `(?:invalido|rifiutato|conflitto)\\(\\s*${L}`, `MedusaError\\(\\s*MedusaError\\.Types\\.\\w+,\\s*${L}`, `\\b(?:error|message)\\s*:\\s*${L}`,
  `\\.(?:min|max|length|regex|refine|email|url|int|positive|nonnegative|gte|lte|gt|lt|datetime|string|number|enum)\\((?:[^()\\n]|\\([^()]*\\))*?,?\\s*${L}\\s*,?\\s*\\)`,
].map(c => new RegExp(c, 'g'));

function messaggi() {
  const visti = new Map();
  for (const f of [...file(join(A, 'api')), ...file(join(A, 'workflows', 'catalogo'))]) {
    const s = readFileSync(f, 'utf8'), metti = x => visti.set(x.replace(/\\"/g, '"').replace(/\$\{[^}]*\}/g, '7'), f.slice(A.length));
    for (const c of CONTESTI) for (const m of s.matchAll(c)) { const x = m[1].slice(1, -1); if (/^[A-Z$]/.test(x) && / /.test(x) && /[A-Za-z]{3}/.test(x.replace(/\$\{[^}]*\}/g, ''))) metti(x); }
    for (const m of s.matchAll(new RegExp(`nonTrovato\\(\\s*${L}`, 'g'))) { const cosa = m[1].slice(1, -1); if (!cosa.includes('$')) metti(`${cosa} not found`); }
  }
  visti.delete('7 not found'); // utili.ts: il nome arriva da chi chiama, ed è fra quelli di nonTrovato
  return visti;
}

test('ogni rifiuto del backend si legge in italiano e in inglese', { skip: existsSync(A) ? false : 'sorgenti del backend assenti' }, () => {
  const visti = messaggi(), italiano = s => /[àèéìòù]|\b(non|il|la|di|dal|della|sono|ora|prima|una|campo)\b/i.test(s);
  assert.ok(visti.size > 300, `trovati solo ${visti.size} messaggi`);
  const mancano = [...visti].filter(([s]) => (italiano(s) ? inLingua('en', () => dalServer(s)) : inLingua('it', () => dalServer(s))) === s).map(([s, f]) => `${f}: ${s}`);
  assert.deepEqual(mancano, []);
});

test('messaggi con nomi e numeri, sconosciuti e vuoti', () => {
  const it = s => inLingua('it', () => dalServer(s)), en = s => inLingua('en', () => dalServer(s));
  assert.equal(it("AUTUNNO15 needs a basket of at least €30.50"), 'AUTUNNO15 vale da 30,50 € di carrello');
  assert.equal(it('Only 2 of Borsa Tote (Unica) left'), 'Di Borsa Tote (Unica) ne restano 2');
  assert.equal(it("There's no discount code $1"), 'Non esiste il codice sconto $1', 'un codice con il dollaro resta com’è');
  assert.equal(it('Invalid input: expected string, received undefined'), 'Dati non validi: controlla i campi e riprova');
  assert.equal(it(' Draft not found '), 'Bozza non trovata');
  assert.equal(en('Draft not found'), 'Draft not found');
  assert.equal(en('Le scorte sono state cambiate altrove: ora sono 4'), 'Stock was changed somewhere else: it’s now 4');
  assert.equal(en('Lunghezza (cm): almeno 10 cm'), 'Lunghezza (cm): at least 10 cm');
  assert.equal(en('Composizione: le percentuali fanno 90%, non 100%'), 'Composizione: the percentages add up to 90%, not 100%');
  assert.equal(en('Composizione: lana è ripetuto'), 'Composizione: lana is listed twice');
  assert.equal(en('Conferma non registrata: il costo è stato cambiato altrove (ora 12,00 €). Ricontrollarlo prima di confermare.'), 'Confirmation not recorded: the cost was changed somewhere else (now 12,00 €). Check it again before confirming.');
  assert.equal(it('Something new from the server'), 'Something new from the server');
  assert.deepEqual([undefined, null, ''].map(it), [undefined, null, '']);
});

test('dizionario dei messaggi: niente voci vuote, trattini o segnaposto persi', () => {
  for (const [k, v] of [...Object.entries(IT), ...Object.entries(EN)]) { assert.ok(v && v !== k, k); assert.equal(/ — |\{|\$/.test(v), false, k); }
  for (const [re] of [...REGOLE, ...REGOLE_EN]) assert.equal(re.global, false);
});
