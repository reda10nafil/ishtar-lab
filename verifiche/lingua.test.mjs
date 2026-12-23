// Lingue (fase 2): nucleo lingua/lingua.mjs, dizionari per area e copertura statica di t() e tr() nei moduli.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { t, tIn, tr, traduciDaInglese, dizionari, AREE, soldi, data, giorno, numero, linguaSalvata, salvaLingua, lingua } from '../frontend/ishtar-lab/lingua/lingua.mjs';
import { costruisciGuardia } from '../frontend/ishtar-lab/lingua/guardia.mjs';

const RADICE = join(dirname(fileURLToPath(import.meta.url)), '..', 'frontend', 'ishtar-lab');
const conLingua = (l, fn) => { const prima = globalThis.__ilLingua; globalThis.__ilLingua = l; try { return fn(); } finally { globalThis.__ilLingua = prima; } };

test('senza lo script del primo disegno vale l’italiano (lingua dei moduli)', () => {
  assert.equal(lingua(), 'it');
  assert.equal(t('Suoni'), 'Suoni');
  assert.equal(tr('Skip to content'), 'Vai al contenuto');
});

test('t(): segnaposto e inglese', () => {
  assert.equal(t('Ciao {nome}', { nome: 'Anna' }), 'Ciao Anna');
  assert.equal(tIn('en', 'Suoni'), 'Sounds');
  assert.equal(conLingua('en', () => t('Suoni')), 'Sounds');
  assert.equal(conLingua('en', () => tr('Skip to content')), 'Skip to content');
  // Senza voce inglese resta la frase italiana (e il giro di copertura la segnala)
  assert.equal(conLingua('en', () => t('Frase senza voce {n}', { n: 2 })), 'Frase senza voce 2');
});

test('tr(): voce esatta, spazi intorno, pezzi separati, dati protetti', () => {
  const IT = dizionari.IT;
  // voci di prova: a fine prova si rimettono quelle vere dei dizionari (cancellarle falserebbe la copertura)
  const prova = { Orders: 'Ordini', 'All orders': 'Tutti gli ordini', ' selected': ' selezionati', All: 'Tutti' };
  const prima = new Map(Object.keys(prova).map(k => [k, IT.get(k)]));
  for (const [k, v] of Object.entries(prova)) IT.set(k, v);
  try {
    assert.equal(traduciDaInglese('Orders'), 'Ordini');
    assert.equal(traduciDaInglese('  Orders '), '  Ordini ');
    assert.equal(traduciDaInglese(' selected'), ' selezionati');
    assert.equal(traduciDaInglese('Orders › All orders'), 'Ordini › Tutti gli ordini');
    assert.equal(traduciDaInglese('All orders · Orders — Ishtar Lab'), 'Tutti gli ordini · Ordini — Ishtar Lab');
    // un cliente che si chiama «All» resta «All», anche dentro una frase composta
    const protetto = s => s === 'All';
    assert.equal(traduciDaInglese('All', protetto), 'All');
    assert.equal(traduciDaInglese('All · Orders', protetto), 'All · Ordini');
    // numeri e testi senza lettere passano così come sono
    assert.equal(traduciDaInglese('€12'), '€12');
    assert.equal(traduciDaInglese(42), 42);
    // la regola dell'ora («Today, 9:15») non si mangia il canale dopo il separatore (sottotitolo della scheda ordine)
    assert.equal(traduciDaInglese('Today, 5:59 · Online shop'), 'Oggi, 5:59 · Negozio online');
    assert.equal(traduciDaInglese('Yesterday, 8:24 · Wholesale'), 'Ieri, 8:24 · Ingrosso');
  } finally { for (const [k, v] of prima) (v === undefined ? IT.delete(k) : IT.set(k, v)); }
});

test('guardia: i testi scritti da persone restano, i valori che il pannello scrive da solo no', () => {
  const g = costruisciGuardia({
    customers: [
      { name: 'New', city: 'Store', tags: ['New', 'VIP'] },          // una persona chiamata «New», una città «Store»
      { name: 'Ada', city: 'Leeds', tags: ['Wholesale'] },           // tag di sistema
    ],
    products: [{ name: 'All', family: 'New', notes: 'Notes to come' }, { name: 'Wholesale', family: 'Pellicce' }],
    collections: [{ name: 'New collection', desc: 'Describe what ties these together' }, { name: 'Open', desc: 'Capi da sera' }],
    discounts: [{ code: 'WINTER10', note: 'Created just now' }],
    settings: { store: 'Ishtar Hub' },
  });
  for (const s of ['New', 'Store', 'VIP', 'Ada', 'Leeds', 'All', 'Wholesale', 'Pellicce', 'Open', 'Capi da sera', 'WINTER10', 'Ishtar Hub']) {
    assert.ok(g.has(s), `protetto: ${s}`);
  }
  // «New» e «Wholesale» restano protetti perché li porta anche un nome di persona o di prodotto; i valori predefiniti no
  for (const s of ['Notes to come', 'New collection', 'Describe what ties these together', 'Created just now']) assert.ok(!g.has(s), `tradotto: ${s}`);
  // senza un nome «New» o «Wholesale», il tag e la famiglia di sistema si traducono
  const g2 = costruisciGuardia({ customers: [{ name: 'Ada', tags: ['New', 'Wholesale'] }], products: [{ name: 'Borsa', family: 'New' }] });
  for (const s of ['New', 'Wholesale']) assert.ok(!g2.has(s), `tag di sistema tradotto: ${s}`);
});

test('formati di importi e date nella lingua scelta', () => {
  // in italiano sempre il punto delle migliaia (useGrouping always; di serie CLDR lo mette solo da 10.000)
  assert.match(soldi(12345.5), /^12\.345,50\s€$/);
  assert.match(soldi(1234.5), /^1\.234,50\s€$/); // useGrouping always: come 12.345,50 €
  assert.equal(conLingua('en', () => soldi(1234.5)), '€1,234.50');
  assert.match(soldi(-3), /^−3,00\s€$/);
  assert.equal(conLingua('en', () => soldi(-3)), '−€3.00');
  assert.equal(numero(12345.5), '12.345,5');
  assert.equal(conLingua('en', () => numero(12345.5)), '12,345.5');
  assert.match(data(Date.UTC(2026, 11, 21, 12)), /21 dic 2026/);
  assert.match(conLingua('en', () => data(Date.UTC(2026, 11, 21, 12))), /21 Dec 2026/);
  assert.match(giorno('2026-03-05'), /5 mar 2026/);
  assert.equal(giorno(''), '—');
  assert.equal(data(null), '');
});

test('lingua salvata per il dispositivo', () => {
  const mem = new Map();
  const archivio = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  assert.equal(linguaSalvata(archivio), null);
  assert.equal(salvaLingua(archivio, 'fr'), false);
  assert.equal(salvaLingua(archivio, 'en'), true);
  assert.equal(linguaSalvata(archivio), 'en');
  assert.equal(linguaSalvata({ getItem: () => { throw new Error('bloccato'); } }), null);
});

test('dizionari: nessuna voce vuota, segnaposto uguali, nessun doppione in conflitto, regole ancorate', () => {
  const visti = { EN: new Map(), IT: new Map() };
  const problemi = [];
  for (const [nome, area] of Object.entries(AREE)) {
    for (const lato of ['EN', 'IT']) {
      for (const [k, v] of Object.entries(area[lato] || {})) {
        if (typeof v !== 'string' || !v.trim()) problemi.push(`${nome}.${lato} «${k}»: voce vuota`);
        const segni = s => [...String(s).matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
        if (lato === 'EN' && segni(k) !== segni(v)) problemi.push(`${nome}.EN «${k}»: segnaposto diversi`);
        const prima = visti[lato].get(k);
        if (prima && prima.v !== v) problemi.push(`${lato} «${k}»: «${prima.v}» (${prima.nome}) e «${v}» (${nome})`);
        visti[lato].set(k, { v, nome });
      }
    }
    for (const [re, sost] of area.REGOLE || []) {
      if (!(re instanceof RegExp) || !re.source.startsWith('^') || !re.source.endsWith('$') || re.global) problemi.push(`${nome}: regola non ancorata o con g: ${re}`);
      if (typeof sost !== 'string' && typeof sost !== 'function') problemi.push(`${nome}: sostituzione non valida per ${re}`);
    }
  }
  assert.deepEqual(problemi, []);
});

// Copertura statica: ogni t('…') ha la voce inglese, ogni tr('…') la voce italiana (o una regola).
function sorgenti(dir) {
  const fuori = [];
  for (const nome of readdirSync(dir)) {
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) { if (!['testi', 'loghi'].includes(nome)) fuori.push(...sorgenti(p)); }
    else if (/\.(m?js)$/.test(nome)) fuori.push(p);
  }
  return fuori;
}
function chiamate(src, nome) {
  const re = new RegExp(`(?<![\\w$.])${nome}\\(\\s*(?:'((?:\\\\.|[^'\\\\])*)'|"((?:\\\\.|[^"\\\\])*)"|\`((?:\\\\.|[^\`\\\\$])*)\`)\\s*[,)]`, 'g');
  return [...src.matchAll(re)].map(m => (m[1] ?? m[2] ?? m[3]).replace(/\\(['"`\\])/g, '$1'));
}
test('copertura statica di t() e tr() nei moduli aggiunti', () => {
  const file = ['moduli', 'catalogo', 'connettori', 'chat', 'lingua'].flatMap(d => sorgenti(join(RADICE, d)));
  const senzaEn = [], senzaIt = [];
  for (const p of file) {
    if (p.endsWith('lingua.mjs')) continue;
    const src = readFileSync(p, 'utf8');
    for (const k of chiamate(src, 't')) if (!dizionari.EN.has(k)) senzaEn.push(`${p.slice(RADICE.length + 1)}: ${k}`);
    for (const k of chiamate(src, 'tr')) if (!dizionari.IT.has(k) && !dizionari.REGOLE.some(([re]) => re.test(k))) senzaIt.push(`${p.slice(RADICE.length + 1)}: ${k}`);
  }
  assert.deepEqual(senzaEn, [], 'frasi italiane senza inglese');
  assert.deepEqual(senzaIt, [], 'frasi inglesi senza italiano');
});

// Piani, ticket 02 (23/12/2026): sedici azioni del registro comparivano in inglese nelle attività. L'elenco è quello del server.
test('ogni azione che il server registra ha la sua frase italiana', () => {
  const rotte = join(RADICE, '..', '..', 'backend', 'piattaforma', 'packages', 'api', 'src', 'api', 'rotte');
  const azioni = new Set(readdirSync(rotte).filter(f => f.endsWith('.ts')).flatMap(f => [...readFileSync(join(rotte, f), 'utf8').matchAll(/\[\s*"(?:POST|PUT|PATCH|DELETE)",[^\n]*?,\s*"([A-Z][^"]+)"/g)].map(m => m[1])));
  assert.ok(azioni.size >= 120, `lette solo ${azioni.size} azioni: è cambiata la forma dei file?`);
  assert.deepEqual([...azioni].filter(a => !dizionari.IT.has(a[0].toLowerCase() + a.slice(1))), []);
});
