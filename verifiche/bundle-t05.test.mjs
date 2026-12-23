// Ticket 05 (Orders › Drafts detto nella pagina): i testi nuovi messi nei bundle da tools/bundle-t05.mjs hanno la voce
// italiana, quelli vecchi non sono più serviti né restano nei dizionari, e il foglio di conversione ha il suo sottotitolo
// solo per una bozza (il «Nuovo ordine» tiene il suo).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TESTI_T05, MODIFICHE_T05 } from '../tools/bundle-t05.mjs';
import { dizionari } from '../frontend/ishtar-lab/lingua/lingua.mjs';

const servito = nome => readFileSync(new URL(`../frontend/ishtar-lab/assets/${nome}`, import.meta.url), 'utf8');
const VECCHI = ['Quotes and phone orders that haven’t been paid yet.', 'Quotes and phone orders you save for later appear here.'];

test('ogni testo nuovo del ticket 05 ha la voce italiana, e i vecchi sono tolti', () => {
  for (const testo of Object.values(TESTI_T05)) {
    assert.ok(dizionari.IT.has(testo), `manca la voce italiana di «${testo}»`);
    assert.notEqual(dizionari.IT.get(testo), testo);
  }
  for (const testo of VECCHI) assert.ok(!dizionari.IT.has(testo), `voce vecchia rimasta: «${testo}»`);
});

test('bundle serviti: testi nuovi presenti una volta, vecchi spariti', () => {
  for (const [nome, coppie] of Object.entries(MODIFICHE_T05)) {
    const testo = servito(nome);
    for (const [, a] of coppie) assert.equal(testo.split(a).length - 1, 1, `${nome}: «${a.slice(0, 60)}»`);
  }
  const ordini = servito('orders-CDgLPKRx.js');
  for (const testo of VECCHI) assert.ok(!ordini.includes(testo), testo);
  // nessun «by» appeso quando l'autore manca (bozze del database: by null)
  assert.ok(ordini.includes('H.staff.find(e=>e.id===t.by)?` by `:null'));
  assert.ok(!ordini.includes('o(t.t),` by `,'));
  // data piena, non l'età relativa (demo: date dopo l'orologio simulato)
  assert.ok(ordini.includes('[`Saved on `,IlResi.dataPiena(t.t),'));
  assert.ok(dizionari.IT.has('Saved on '));
  // nota vuota: nessun riquadro
  assert.ok(ordini.includes('t.note?(0,Y.jsxs)(`p`,{className:`draft__note`'));
});

test('foglio di conversione: sottotitolo proprio solo con una bozza', () => {
  const indice = servito('index-Bjs79DLG.js');
  assert.ok(indice.includes(`title:e.draft?\`Convert \${e.draft} to an order\`:\`New order\`,sub:e.draft?\`${TESTI_T05.conversione}\`:\`Phone, email or market orders — it joins the packing queue.\``));
});
