// Ticket 23, resi: bundle serviti con le modifiche una volta, e il passo successivo di un reso (funzione `dt` del bundle
// principale) eseguito davvero con funzioni finte: scelta all'arrivo, scorte, testo del rimborso, finestra chiusa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MODIFICHE_T23 } from '../tools/bundle-t23.mjs';
import { MODIFICHE_S01B } from '../tools/bundle-s01b.mjs';
import { superata } from './aiuto-bundle.mjs';
import { traduciDaInglese as traduci } from '../frontend/ishtar-lab/lingua/lingua.mjs';

const leggi = f => readFileSync(new URL('../frontend/ishtar-lab/assets/' + f, import.meta.url), 'utf8');

test('bundle serviti: modifiche del ticket 23 presenti una volta, etichette «spedite per email» sparite', () => {
  for (const [f, coppie] of Object.entries(MODIFICHE_T23)) {
    const testo = leggi(f);
    for (const [, a] of coppie) if (!superata(f, a, MODIFICHE_S01B)) assert.equal(testo.split(a).length - 1, 1, `${f}: «${a.slice(0, 60)}»`);
  }
  assert.equal(/label emailed|back in the workshop/.test(leggi('index-Bjs79DLG.js')), false);
});

const [, corpo] = MODIFICHE_T23['index-Bjs79DLG.js'][0];
function prepara({ step = 1, reason = 'Taglia sbagliata', channel = 'online', method = 'Card', ricevi, conferma = true } = {}) {
  const O = {
    returns: [{ id: 'R-1', order: 'o1', pid: 'p1', qty: 2, step, reason, refund: 20 }],
    orders: [{ id: 'o1', n: 7, channel, method, pay: 'paid', events: [] }], products: [{ id: 'p1', stock: 5 }],
  };
  const visti = { avvisi: [], domande: [] };
  const dt = new Function('O', '_e', 't', 'S', 's', 'me', 'ge', 'globalThis', `${corpo};return dt`)(
    O, f => f(O), async d => { visti.domande.push(d); return typeof conferma === 'function' ? conferma(O) : conferma; },
    n => `€${n}`, a => visti.avvisi.push(a), () => {}, () => 1, ricevi ? { IshtarReso: { ricevi: r => ricevi(r, O) } } : {});
  return { O, visti, dt };
}

test('arrivo: rimetti alza la scorta, scarta no, finestra chiusa non cambia niente', async () => {
  const esito = async ricevi => { const x = prepara({ ricevi }); await x.dt('R-1'); return [x.O.returns[0].step, x.O.returns[0].dest, x.O.products[0].stock, x.visti.avvisi]; };
  assert.deepEqual(await esito(async () => 'rimetti'), [2, 'rimetti', 7, ['R-1 received — back on sale']]);
  assert.deepEqual(await esito(async () => 'scarta'), [2, 'scarta', 5, ['R-1 received — discarded']]);
  assert.deepEqual(await esito(async () => null), [1, undefined, 5, []]);
});

test('arrivo senza il modulo: vale la regola originale del pannello', async () => {
  const a = prepara(); await a.dt('R-1'); assert.equal(a.O.products[0].stock, 7);
  const b = prepara({ reason: 'Glass jar cracked in transit' }); await b.dt('R-1'); assert.deepEqual([b.O.products[0].stock, b.O.returns[0].dest], [5, 'scarta']);
});

test('reso cambiato mentre la finestra era aperta: niente secondo passo', async () => {
  const x = prepara({ ricevi: async (r, O) => { O.returns = [{ ...O.returns[0], step: 2, dest: 'scarta' }]; return 'rimetti'; } });
  await x.dt('R-1');
  assert.deepEqual([x.O.returns[0].step, x.O.returns[0].dest, x.O.products[0].stock, x.visti.avvisi.length], [2, 'scarta', 5, 0]);
});

test('rimborso: il testo dice da dove tornano i soldi, in inglese e in italiano; approvazione senza domande', async () => {
  const testo = async extra => { const x = prepara({ step: 2, ...extra }); await x.dt('R-1'); return x.visti.domande[0].body; };
  const casi = [
    [await testo({}), /payment used on #7/, /pagamento usato per #7/],
    [await testo({ channel: 'shop', method: 'Cash' }), /cash back from the till/, /contanti dalla cassa/],
    [await testo({ channel: 'shop', method: 'Card on the till' }), /till card reader/, /lettore della cassa/],
    [await testo({ channel: 'shop', method: 'Shop till' }), /the way the customer paid/, /nel modo in cui ha pagato/],
  ];
  for (const [en, a, b] of casi) { assert.match(en, a); assert.match(traduci(en), b); }
  const x = prepara({ step: 0 }); await x.dt('R-1');
  assert.deepEqual([x.O.returns[0].step, x.visti.domande.length, x.visti.avvisi], [1, 0, ['R-1 approved — waiting for the parcel']]);
  const no = prepara({ step: 2, conferma: false }); await no.dt('R-1'); assert.equal(no.O.returns[0].step, 2);
});
