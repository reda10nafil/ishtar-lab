// Adattatore pagine del negozio online: traduzioni e decisioni con un'API finta (nessuna rete).
import test from 'node:test';
import assert from 'node:assert/strict';
import { pagine, paginaDaServer, paginaVersoServer } from '../frontend/ishtar-lab/moduli/negozio.mjs';
import { NonSupportato } from '../frontend/ishtar-lab/moduli/motore.mjs';

function finta(risposta = () => ({})) {
  const chiamate = [];
  const api = async (path, method = 'GET', body) => { chiamate.push({ path, method, body }); return risposta(path, method, body); };
  return { api, chiamate };
}
const contesto = api => ({ api, stato: {}, server: new Map(), avviso: () => {} });

const PAG = { id: 'pagn_1', titolo: 'Prova chi siamo', percorso: '/prova-chi-siamo', testo: '', visibile: true, created_at: '2026-11-01T10:00:00.000Z', updated_at: '2026-11-03T10:00:00.000Z' };

test('pagina dal server nella forma del pannello, viste a 0', () => {
  assert.deepEqual(paginaDaServer(PAG), { id: 'pagn_1', title: 'Prova chi siamo', path: '/prova-chi-siamo', views: 0, status: 'live', updated: Date.parse(PAG.updated_at) });
  assert.equal(paginaDaServer({ ...PAG, visibile: false }).status, 'hidden');
});

test('carica: le pagine vengono da GET negozio-online', async () => {
  const { api, chiamate } = finta(() => ({ vetrina: {}, pagine: [PAG], visite: { citta: [], pagine: { '/prova-chi-siamo': 99 } } }));
  const elenco = await pagine.carica(api);
  assert.deepEqual(chiamate.map(c => c.path), ['/api/m/negozio-online']);
  assert.equal(elenco[0].views, 0);
});

test('verso il server', () => {
  assert.deepEqual(paginaVersoServer({ title: ' Prova ', path: '/Prova-Pagina', status: 'hidden' }), { titolo: 'Prova', percorso: '/prova-pagina', visibile: false });
});

test('interruttore «Showing»: solo la visibilità, «updated» ignorato', async () => {
  const prima = paginaDaServer(PAG);
  const { api, chiamate } = finta();
  await pagine.aggiorna(prima, { ...prima, status: 'hidden', updated: Date.now() }, contesto(api));
  assert.deepEqual(chiamate, [{ path: '/api/m/negozio-online/pagine/pagn_1', method: 'POST', body: { visibile: false } }]);
  await pagine.aggiorna(prima, { ...prima, updated: 1, views: 50 }, contesto(api));
  assert.equal(chiamate.length, 1);
  await assert.rejects(pagine.aggiorna(prima, { ...prima, extra: true }, contesto(api)), NonSupportato);
});

test('titolo e indirizzo', async () => {
  const prima = paginaDaServer(PAG);
  const { api, chiamate } = finta();
  await pagine.aggiorna(prima, { ...prima, title: 'Prova storia', path: '/prova-storia' }, contesto(api));
  assert.deepEqual(chiamate[0].body, { titolo: 'Prova storia', percorso: '/prova-storia' });
});

test('crea ed elimina', async () => {
  const { api, chiamate } = finta(() => ({ pagina: { id: 'pagn_9' } }));
  assert.equal(await pagine.crea({ id: 'pg9', title: 'Prova', path: '/prova', views: 0, status: 'live', updated: 1 }, contesto(api)), 'pagn_9');
  await pagine.elimina({ id: 'pagn_9' }, contesto(api));
  assert.deepEqual(chiamate.map(c => `${c.method} ${c.path}`), ['POST /api/m/negozio-online/pagine', 'DELETE /api/m/negozio-online/pagine/pagn_9']);
  assert.deepEqual(chiamate[0].body, { titolo: 'Prova', percorso: '/prova', visibile: true });
});

test('contratto: chiave e gruppo', () => {
  assert.equal(pagine.chiave, 'pages');
  assert.equal(pagine.gruppo, 'negozio');
});
