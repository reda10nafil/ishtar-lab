// Adattatori ingrosso (rivenditori e trattative): traduzioni e decisioni con un'API finta (nessuna rete).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  rivenditori, trattative, rivenditoreDaServer, rivenditoreVersoServer, trattativaDaServer, faseDi, tinta, FASE_DA_STAGE, STAGE_DA_FASE,
} from '../frontend/ishtar-lab/moduli/ingrosso.mjs';
import { NonSupportato } from '../frontend/ishtar-lab/moduli/motore.mjs';

function finta(risposta = () => ({})) {
  const chiamate = [];
  const api = async (path, method = 'GET', body) => { chiamate.push({ path, method, body }); return risposta(path, method, body); };
  return { api, chiamate };
}
const contesto = (api, extra = {}) => { const avvisi = []; return { api, avvisi, stato: {}, server: new Map(), ...extra, avviso: t => avvisi.push(t) }; };

const RIV = {
  id: 'riv_1', nome: 'Prova Boutique', referente: 'Anna Rossi', email: 'prova@example.test', citta: 'Torino', pagamento: 'Net 30',
  condizione: 'sconto', sconto_percentuale: 30, created_at: '2026-11-01T10:00:00.000Z', trattative: 2, trattative_aperte: 1, valore_aperto: 500,
};
const TRAT = {
  id: 'trat_1', titolo: 'Prova riassortimento', fase: 'campione', posizione: 0, valore_stimato: 816, ordine_id: null,
  creata_il: '2026-11-02T09:00:00.000Z', rivenditore: { id: 'riv_1', nome: 'Prova Boutique', citta: 'Torino' },
};

test('rivenditore dal server nella forma del pannello', () => {
  const x = rivenditoreDaServer(RIV);
  assert.deepEqual(x, { id: 'riv_1', name: 'Prova Boutique', town: 'Torino', contact: 'Anna Rossi', since: Date.parse(RIV.created_at), terms: 'Net 30', tint: tinta('riv_1') });
  const vuoto = rivenditoreDaServer({ id: 'riv_2', nome: 'Prova Due', referente: null, email: 'due@example.test', citta: null, pagamento: null, created_at: RIV.created_at });
  assert.equal(vuoto.contact, 'due@example.test');
  assert.equal(vuoto.town, '');
  assert.equal(vuoto.terms, '');
  assert.equal(rivenditoreDaServer({ ...RIV, referente: null, email: null }).contact, '');
});

test('tinta del monogramma stabile e fra 1 e 6', () => {
  for (const id of ['riv_1', 'riv_01M7', 'x', '']) { const t = tinta(id); assert.ok(t >= 1 && t <= 6); assert.equal(t, tinta(id)); }
});

test('rivenditore verso il server', () => {
  assert.deepEqual(rivenditoreVersoServer({ name: '  Prova Boutique ', town: 'Torino', contact: '', terms: 'Net 14' }),
    { nome: 'Prova Boutique', citta: 'Torino', referente: '', pagamento: 'Net 14' });
});

test('fasi: andata e ritorno per ogni colonna salvabile, Shipped rifiutata', () => {
  for (let n = 0; n < FASE_DA_STAGE.length; n++) assert.equal(STAGE_DA_FASE[faseDi(n)], n);
  assert.equal(STAGE_DA_FASE.trattativa, 0);
  assert.equal(STAGE_DA_FASE.perso, undefined);
  assert.throws(() => faseDi(3), NonSupportato);
  assert.throws(() => faseDi(7), NonSupportato);
});

test('trattativa dal server nella forma del pannello', () => {
  assert.deepEqual(trattativaDaServer(TRAT), { id: 'trat_1', stockist: 'riv_1', stage: 1, title: 'Prova riassortimento', units: 0, value: 816, t: Date.parse(TRAT.creata_il) });
  assert.equal(trattativaDaServer({ ...TRAT, valore_stimato: null }).value, 0);
  assert.equal(trattativaDaServer({ ...TRAT, fase: 'accordo' }).stage, 2);
});

test('carica: trattative perse o senza rivenditore escluse', async () => {
  const { api } = finta(() => ({ trattative: [TRAT, { ...TRAT, id: 'trat_2', fase: 'perso' }, { ...TRAT, id: 'trat_3', rivenditore: null }, { ...TRAT, id: 'trat_4', fase: 'trattativa' }] }));
  const elenco = await trattative.carica(api);
  assert.deepEqual(elenco.map(d => [d.id, d.stage]), [['trat_1', 1], ['trat_4', 0]]);
});

test('carica: i rivenditori si leggono tutti, a pagine', async () => {
  const { api, chiamate } = finta(path => {
    const salto = Number(/offset=(\d+)/.exec(path)[1]);
    const parte = salto === 0 ? Array.from({ length: 500 }, (_, i) => ({ ...RIV, id: `riv_${i}` })) : [{ ...RIV, id: 'riv_ultimo' }];
    return { rivenditori: parte, conteggio: 501 };
  });
  const elenco = await rivenditori.carica(api);
  assert.equal(elenco.length, 501);
  assert.deepEqual(chiamate.map(c => c.path), ['/api/m/ingrosso/rivenditori?limit=500&offset=0', '/api/m/ingrosso/rivenditori?limit=500&offset=500']);
});

test('crea: rivenditore e trattativa restituiscono l\'id del database', async () => {
  const { api, chiamate } = finta(path => path.endsWith('/rivenditori') ? { rivenditore: { id: 'riv_9' } } : { trattativa: { id: 'trat_9' } });
  assert.equal(await rivenditori.crea({ id: 'tmp', name: 'Prova Nuova', town: 'Bari', contact: 'Luca', terms: '' }, contesto(api)), 'riv_9');
  // Forma di «New deal»: stage 0, valore unità × 17.
  const id = await trattative.crea({ id: 'wd1', stockist: 'riv_9', stage: 0, title: ' Prova primavera ', units: 48, value: 816, t: 1 }, contesto(api));
  assert.equal(id, 'trat_9');
  assert.deepEqual(chiamate[1], { path: '/api/m/ingrosso/trattative', method: 'POST', body: { titolo: 'Prova primavera', rivenditore_id: 'riv_9', valore_stimato: 816, fase: 'richiesta' } });
});

test('crea: una trattativa già in «Shipped» non si salva', async () => {
  const { api, chiamate } = finta();
  await assert.rejects(trattative.crea({ id: 'wd2', stockist: 'riv_1', stage: 3, title: 'Prova', units: 1, value: 17 }, contesto(api)), NonSupportato);
  assert.equal(chiamate.length, 0);
});

test('aggiorna: spostare una carta chiama solo «sposta» con la fase', async () => {
  const prima = trattativaDaServer(TRAT);
  const { api, chiamate } = finta();
  await trattative.aggiorna(prima, { ...prima, stage: 2, t: prima.t + 5000 }, contesto(api));
  assert.deepEqual(chiamate, [{ path: '/api/m/ingrosso/trattative/trat_1/sposta', method: 'POST', body: { fase: 'accordo' } }]);
});

test('aggiorna: «t» cambiato da solo non genera chiamate', async () => {
  const prima = trattativaDaServer(TRAT);
  const { api, chiamate } = finta();
  await trattative.aggiorna(prima, { ...prima, t: prima.t + 1 }, contesto(api));
  assert.equal(chiamate.length, 0);
});

test('aggiorna: Shipped e unità rifiutate senza chiamate', async () => {
  const prima = trattativaDaServer(TRAT);
  const { api, chiamate } = finta();
  await assert.rejects(trattative.aggiorna(prima, { ...prima, stage: 3, t: 9 }, contesto(api)), NonSupportato);
  await assert.rejects(trattative.aggiorna(prima, { ...prima, units: 10 }, contesto(api)), NonSupportato);
  assert.equal(chiamate.length, 0);
});

test('aggiorna: titolo, valore e fase insieme', async () => {
  const prima = trattativaDaServer(TRAT);
  const { api, chiamate } = finta();
  await trattative.aggiorna(prima, { ...prima, title: 'Prova estate', value: 100, stage: 0 }, contesto(api));
  assert.deepEqual(chiamate, [
    { path: '/api/m/ingrosso/trattative/trat_1', method: 'POST', body: { titolo: 'Prova estate', valore_stimato: 100 } },
    { path: '/api/m/ingrosso/trattative/trat_1/sposta', method: 'POST', body: { fase: 'richiesta' } },
  ]);
});

test('aggiorna rivenditore: il nome va sempre nel corpo, i derivati no', async () => {
  const prima = rivenditoreDaServer(RIV);
  const { api, chiamate } = finta();
  await rivenditori.aggiorna(prima, { ...prima, town: 'Milano' }, contesto(api));
  assert.deepEqual(chiamate, [{ path: '/api/m/ingrosso/rivenditori/riv_1', method: 'POST', body: { nome: 'Prova Boutique', citta: 'Milano' } }]);
  await rivenditori.aggiorna(prima, { ...prima, since: 1, tint: 3 }, contesto(api));
  assert.equal(chiamate.length, 1);
  await assert.rejects(rivenditori.aggiorna(prima, { ...prima, extra: 1 }, contesto(api)), NonSupportato);
});

test('elimina: percorsi delle API', async () => {
  const { api, chiamate } = finta();
  await rivenditori.elimina({ id: 'riv_1' }, contesto(api));
  await trattative.elimina({ id: 'trat_1' }, contesto(api));
  assert.deepEqual(chiamate.map(c => `${c.method} ${c.path}`), ['DELETE /api/m/ingrosso/rivenditori/riv_1', 'DELETE /api/m/ingrosso/trattative/trat_1']);
});

test('contratto: chiavi, gruppo e rilettura dei rivenditori dopo le trattative', () => {
  assert.equal(rivenditori.chiave, 'stockists');
  assert.equal(trattative.chiave, 'deals');
  assert.equal(rivenditori.gruppo, 'ingrosso');
  assert.equal(trattative.gruppo, 'ingrosso');
  assert.deepEqual(trattative.rileggi, ['stockists']);
});
