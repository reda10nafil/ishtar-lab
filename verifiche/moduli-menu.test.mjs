// Menu, barra del telefono e «Crea» (ticket 18): testi dei contatori, posto delle pagine, azione «Fattura», innesti.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NOTE, nota, nomeConNota, posto, nuovaFattura } from '../frontend/ishtar-lab/moduli/menu.mjs';
import { traduciDaInglese } from '../frontend/ishtar-lab/lingua/lingua.mjs';

const index = readFileSync(new URL('../frontend/ishtar-lab/assets/index-Bjs79DLG.js', import.meta.url), 'utf8');
const conLingua = (l, f) => { const prima = globalThis.__ilLingua; globalThis.__ilLingua = l; try { return f(); } finally { globalThis.__ilLingua = prima; } };
// Il menu com'è scritto nel bundle, dopo le modifiche: gruppi con le loro voci.
const menu = () => {
  const da = index.indexOf('var Dt=[') + 'var Dt='.length, a = index.indexOf(',IshtarFondo=[', da);
  const vuota = () => [];
  return new Function('ne', 'IlBassi', 'IshtarChatCount', 'O', `return ${index.slice(da, a)}`)(vuota, vuota, () => 0, { deals: [] });
};

test('i contatori dicono che cosa contano, al singolare e al plurale, in italiano e in inglese', () => {
  conLingua('it', () => {
    assert.equal(nota('orders', 10), '10 ordini da spedire');
    assert.equal(nota('orders', 1), '1 ordine da spedire');
    assert.equal(nota('products', 1), '1 prodotto da riordinare');
    assert.equal(nota('ch-wholesale', 2), '2 richieste nuove');
    assert.equal(nomeConNota('chats', 'Chats', 3), 'Chat · 3 chat da leggere');
  });
  conLingua('en', () => {
    assert.equal(nota('chats', 1), '1 unread chat');
    assert.equal(nomeConNota('orders', 'Orders', 2), 'Orders · 2 orders to ship');
  });
  assert.equal(nota('orders', 0), undefined);
  assert.equal(nomeConNota('home', 'Overview', 4), 'Overview', 'una voce senza contatore resta col suo nome');
});

test('menu: gruppo delle conversazioni con Chat, Marketing e App; ogni contatore ha la sua spiegazione', () => {
  const gruppi = menu();
  assert.deepEqual(gruppi.map(g => [g.label, g.items.map(v => v.key).join()]), [
    ['Store', 'home,orders,products,customers,analytics'],
    ['Money', 'finances,invoices,discounts'],
    ['Conversations', 'chats,marketing,apps'],
    ['Sell on', 'ch-storefront,ch-till,ch-wholesale'],
  ]);
  const voci = gruppi.flatMap(g => g.items);
  assert.deepEqual(voci.filter(v => v.count).map(v => v.key).sort(), Object.keys(NOTE).sort());
  assert.deepEqual(voci.filter(v => v.hot).map(v => v.key), ['orders', 'chats'], 'prodotti e ingrosso restano neutri');
  assert.equal(traduciDaInglese('Conversations'), 'Conversazioni');
  assert.equal(traduciDaInglese('Invoice'), 'Fattura');
});

test('il verso del passaggio segue il menu', () => {
  const voci = menu().flatMap(g => g.items);
  const p = (k, s) => posto(voci, k, s);
  assert.ok(p('discounts') < p('chats') && p('chats') < p('apps') && p('apps') < p('ch-till'));
  assert.ok(p('orders', 0) < p('orders', 3) && p('orders', 3) < p('products', 0));
  assert.equal(p('sconosciuta', -1), 0);
});

test('Crea › Fattura: aspetta il pulsante della pagina, e rinuncia se si va altrove o se non arriva', async () => {
  const prova = (bottoni, indirizzi = []) => {
    const visti = []; let premuto = 0, giro = 0;
    return nuovaFattura(x => visti.push(x), {
      trova: () => { const b = bottoni[Math.min(giro, bottoni.length - 1)]; return b && { ...b, click: () => premuto++ }; },
      indirizzo: () => indirizzi[giro] ?? '#/invoices', attendi: async () => { giro++; }, tentativi: 6,
    }).then(esito => ({ esito, premuto, visti }));
  };
  assert.deepEqual(await prova([null, null, { disabled: true }, { disabled: false }]), { esito: true, premuto: 1, visti: ['invoices'] });
  assert.deepEqual(await prova([null, { disabled: true }]), { esito: false, premuto: 0, visti: ['invoices'] });
  assert.deepEqual(await prova([null, null, { disabled: false }], [, '#/home']), { esito: false, premuto: 0, visti: ['invoices'] });
});

test('innesti: fattura nel menu Crea e nella ricerca, Chat nella barra del telefono, nessuna candela', () => {
  const crea = index.slice(index.indexOf('var Kt=['), index.indexOf('function qt(e)'));
  assert.match(crea, /`receipt`,`Order`.*`box`,`Product`.*`userPlus`,`Customer`.*`tag`,`Discount code`.*`file`,`Invoice`.*`megaphone`,`Campaign`/);
  assert.match(index, /\[`New invoice`,`file`,\(\)=>IlMenu\.nuovaFattura\(d\)\]/);
  const telefono = index.slice(index.indexOf('var Jt=[{id:'), index.indexOf('function Yt({page:'));
  assert.deepEqual([...telefono.matchAll(/id:`(\w+)`/g)].map(m => m[1]), ['home', 'orders', 'products', 'chats']);
  assert.doesNotMatch(index, /`candle`/);
});
