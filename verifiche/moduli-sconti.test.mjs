// Adattatori codici sconto e carte regalo: traduzioni e decisioni con un'API finta (nessuna rete).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sconti, carteRegalo, scontoDaServer, nuovoSconto, corpoSconto, cartaDaServer, clientiPerEmail, nuovaCarta, leggiTutte,
} from '../frontend/ishtar-lab/moduli/sconti.mjs';
import { NonSupportato } from '../frontend/ishtar-lab/moduli/motore.mjs';

// API finta: registra le chiamate e risponde con la funzione data.
function finta(risposta = () => ({})) {
  const chiamate = [];
  const api = async (path, method = 'GET', body) => { chiamate.push({ path, method, body }); return risposta(path, method, body); };
  return { api, chiamate };
}
// Come nel runtime, gli adattatori ricevono avviso già legato (lo destrutturano da ctx).
const contesto = (api, extra = {}) => { const avvisi = []; return { api, avvisi, stato: {}, ...extra, avviso: t => avvisi.push(t) }; };

const SCHEDA = {
  id: 'promo_1', codice: 'PROVA10', descrizione: 'Newsletter', tipo: 'percentuale', valore: 10, limite_usi: 50, usi: 3,
  inizio: '2026-11-01T00:00:00.000Z', fine: '2026-12-31T00:00:00.000Z', stato: 'attivo', prodotti: 0, azienda: null,
  proposta_id: null, creato_il: '2026-10-01T00:00:00.000Z',
};

test('codice dal server nella forma del pannello', () => {
  const x = scontoDaServer(SCHEDA);
  assert.deepEqual(x, {
    id: 'promo_1', code: 'PROVA10', kind: 'percent', value: 10, uses: 3, starts: Date.parse(SCHEDA.inizio), active: true,
    note: 'Newsletter', state: 'attivo', limit: 50, ends: Date.parse(SCHEDA.fine),
  });
  assert.equal(scontoDaServer({ ...SCHEDA, minimo: 30 }).min, 30);
  assert.ok(!('min' in scontoDaServer({ ...SCHEDA, minimo: null })));
  const s = scontoDaServer({ ...SCHEDA, tipo: 'spedizione', valore: null, descrizione: null, limite_usi: null, inizio: null, fine: null, stato: 'in_pausa' });
  assert.equal(s.kind, 'shipping');
  assert.equal(s.value, 0);
  assert.equal(s.note, '');
  assert.equal(s.active, false);
  assert.equal(s.starts, Date.parse(SCHEDA.creato_il));
  assert.ok(!('limit' in s) && !('ends' in s));
  assert.equal(scontoDaServer({ ...SCHEDA, tipo: 'importo' }).kind, 'amount');
  assert.equal(scontoDaServer({ ...SCHEDA, stato: 'programmato' }).active, true);
  assert.equal(scontoDaServer({ ...SCHEDA, stato: 'terminato' }).active, false);
});

test('nuovo codice: niente nota automatica, inizio solo se davvero futuro', () => {
  const ora = Date.parse('2026-11-21T12:00:00Z');
  const corpo = nuovoSconto({ code: ' prova15 ', kind: 'percent', value: 15, uses: 0, limit: '20', starts: ora - 86400000 * 22, active: true, note: 'Created just now' }, ora);
  assert.deepEqual(corpo, { codice: 'PROVA15', descrizione: null, tipo: 'percentuale', valore: 15, minimo: null, limite_usi: 20, inizio: null, fine: null, attivo: true });
  const futuro = nuovoSconto({ code: 'PROVAPOST', kind: 'shipping', value: 0, starts: ora + 86400000, ends: ora + 86400000 * 10, active: true, note: 'Estate' }, ora);
  assert.equal(futuro.tipo, 'spedizione');
  assert.equal(futuro.valore, null);
  assert.equal(futuro.limite_usi, null);
  assert.equal(futuro.descrizione, 'Estate');
  assert.equal(futuro.inizio, new Date(ora + 86400000).toISOString());
  assert.equal(futuro.fine, new Date(ora + 86400000 * 10).toISOString());
  // La durata scelta vale da adesso, anche se l'orologio della pagina è indietro.
  const durata = nuovoSconto({ code: 'PROVADUR', kind: 'amount', value: 5, min: 29.9, starts: ora - 864e5 * 22, ends: ora - 864e5 * 15, active: true }, ora);
  assert.equal(durata.fine, new Date(ora + 864e5 * 7).toISOString());
  assert.equal(durata.minimo, 29.9);
  assert.throws(() => nuovoSconto({ code: 'X', kind: 'bogo' }), NonSupportato);
});

test('aggiornamento: si parte dalla scheda del server e si cambiano solo i campi toccati', () => {
  const prima = scontoDaServer(SCHEDA);
  const senzaDate = { ...SCHEDA, inizio: null, fine: null, descrizione: null, limite_usi: null };
  const p2 = scontoDaServer(senzaDate);
  // Cambia solo il valore: date, limite e descrizione restano quelli del server (qui assenti, quindi null).
  assert.deepEqual(corpoSconto(senzaDate, p2, { ...p2, value: 25 }), {
    codice: 'PROVA10', descrizione: null, tipo: 'percentuale', valore: 25, limite_usi: null, inizio: null, fine: null,
  });
  const c = corpoSconto(SCHEDA, prima, { ...prima, kind: 'shipping', limit: undefined, ends: Date.parse('2027-01-31T00:00:00Z') });
  assert.equal(c.tipo, 'spedizione');
  assert.equal(c.valore, null);
  assert.equal(c.descrizione, 'Newsletter');
  assert.equal(c.limite_usi, null);
  assert.equal(c.inizio, SCHEDA.inizio);
  assert.equal(c.fine, '2027-01-31T00:00:00.000Z');
});

test('codici: gli usi contati dalla cassa non generano chiamate', async () => {
  const { api, chiamate } = finta();
  const prima = scontoDaServer(SCHEDA);
  await sconti.aggiorna(prima, { ...prima, uses: prima.uses + 1 }, contesto(api));
  assert.equal(chiamate.length, 0);
});

test('codici: l\'interruttore usa solo /stato', async () => {
  const { api, chiamate } = finta();
  const prima = scontoDaServer(SCHEDA);
  await sconti.aggiorna(prima, { ...prima, active: false }, contesto(api));
  assert.deepEqual(chiamate, [{ path: '/api/m/sconti/codici/promo_1/stato', method: 'POST', body: { attivo: false } }]);
});

test('codici: modifica del valore e riaccensione, nell\'ordine dati → stato', async () => {
  const { api, chiamate } = finta(path => (path.endsWith('/promo_1') ? { codice: SCHEDA } : {}));
  const prima = scontoDaServer({ ...SCHEDA, stato: 'in_pausa' });
  await sconti.aggiorna(prima, { ...prima, value: 30, active: true }, contesto(api));
  assert.deepEqual(chiamate.map(c => `${c.method} ${c.path}`), [
    'GET /api/m/sconti/codici/promo_1', 'POST /api/m/sconti/codici/promo_1', 'POST /api/m/sconti/codici/promo_1/stato',
  ]);
  assert.equal(chiamate[1].body.valore, 30);
  assert.equal(chiamate[1].body.inizio, SCHEDA.inizio);
  assert.deepEqual(chiamate[2].body, { attivo: true });
});

test('codici: ordine minimo e nota si salvano; lo stato del server non si invia mai', async () => {
  const { api, chiamate } = finta(() => ({ codice: { ...SCHEDA, minimo: 30 } }));
  const prima = scontoDaServer({ ...SCHEDA, minimo: 30 });
  await sconti.aggiorna(prima, { ...prima, min: 35, note: 'Altra nota' }, contesto(api));
  assert.deepEqual([chiamate[1].body.minimo, chiamate[1].body.descrizione, chiamate[1].body.valore], [35, 'Altra nota', 10]);
  // Un'altra modifica non nomina il minimo: sul server resta com'è.
  await sconti.aggiorna(prima, { ...prima, value: 20 }, contesto(api));
  assert.ok(!('minimo' in chiamate[3].body));
  await sconti.aggiorna(prima, { ...prima, min: undefined }, contesto(api));
  assert.equal(chiamate[5].body.minimo, null);
  chiamate.length = 0;
  await sconti.aggiorna(prima, { ...prima, state: 'terminato' }, contesto(api));
  assert.equal(chiamate.length, 0);
});

test('codici: creazione, copia ed eliminazione', async () => {
  const { api, chiamate } = finta((path, method) => (method === 'POST' ? { codice: { id: path.includes('duplica') ? 'promo_copia' : 'promo_nuovo' } } : {}));
  const ctx = contesto(api);
  assert.equal(await sconti.crea({ id: 'd1', code: 'PROVA20', kind: 'amount', value: 5, uses: 0, starts: 0, active: true, note: 'Created just now' }, ctx), 'promo_nuovo');
  assert.equal(chiamate[0].path, '/api/m/sconti/codici');
  assert.deepEqual(chiamate[0].body, { codice: 'PROVA20', descrizione: null, tipo: 'importo', valore: 5, minimo: null, limite_usi: null, inizio: null, fine: null, attivo: true });
  assert.equal(await sconti.crea({ id: 'd2', code: 'PROVA20-COPY', duplicaDi: 'promo_nuovo' }, ctx), 'promo_copia');
  assert.equal(chiamate[1].path, '/api/m/sconti/codici/promo_nuovo/duplica');
  await sconti.elimina({ id: 'promo_nuovo' }, ctx);
  assert.deepEqual(chiamate[2], { path: '/api/m/sconti/codici/promo_nuovo', method: 'DELETE', body: undefined });
});

test('elenchi paginati letti fino al conteggio', async () => {
  const righe = Array.from({ length: 130 }, (_, i) => ({ ...SCHEDA, id: `p${i}`, codice: `PROVA${i}` }));
  const { api, chiamate } = finta(path => {
    const salto = Number(/offset=(\d+)/.exec(path)[1]);
    return { codici: righe.slice(salto, salto + 100), conteggio: righe.length };
  });
  const letti = await sconti.carica(api);
  assert.equal(letti.length, 130);
  assert.deepEqual(chiamate.map(c => c.path), ['/api/m/sconti/codici?limit=100&offset=0', '/api/m/sconti/codici?limit=100&offset=100']);
  assert.deepEqual(await leggiTutte(finta(() => ({ carte: [], conteggio: 0 })).api, '/x', 'carte'), []);
});

// ─── Carte regalo ───

const CODICE = 'ABCD-EFGH-JKLM-NPQR';
const CARTA = {
  id: 'carta_1', codice: CODICE, importo_iniziale: 50, saldo: 38.5, valuta: 'eur', scadenza: null, stato: 'attiva',
  destinatario_nome: 'Prova Destinatario', destinatario_email: 'Prova@Esempio.TEST', nota: null, annullata_il: null,
  motivo_annullamento: null, creata_il: '2026-11-20T10:00:00.000Z',
};

test('carta dal server: solo le ultime quattro cifre del codice', () => {
  const x = cartaDaServer(CARTA, clientiPerEmail([{ id: 'cus_1', email: 'prova@esempio.test' }]));
  assert.deepEqual(x, { id: 'carta_1', last4: 'NPQR', initial: 50, balance: 38.5, customer: 'cus_1', issued: Date.parse(CARTA.creata_il), active: true });
  const testo = JSON.stringify(x);
  assert.ok(!testo.includes(CODICE) && !testo.includes('ABCD') && !testo.includes('JKLM'));
  assert.equal(cartaDaServer({ ...CARTA, codice: '••••-••••-••••-NPQR' }).last4, 'NPQR');
  const senza = cartaDaServer({ ...CARTA, destinatario_email: null });
  assert.ok(!('customer' in senza));
  assert.equal(cartaDaServer({ ...CARTA, stato: 'esaurita', saldo: 0 }).active, true);
  assert.equal(cartaDaServer({ ...CARTA, stato: 'annullata' }).active, false);
  assert.equal(cartaDaServer({ ...CARTA, stato: 'scaduta' }).active, false);
});

test('carte: lettura con i clienti per riconoscere il destinatario', async () => {
  const { api, chiamate } = finta(path => (path.startsWith('/api/m/clienti')
    ? { clienti: [{ id: 'cus_1', email: 'prova@esempio.test' }] }
    : { carte: [CARTA], conteggio: 1 }));
  const letti = await carteRegalo.carica(api);
  assert.equal(letti[0].customer, 'cus_1');
  assert.ok(!JSON.stringify(letti).includes(CODICE));
  assert.ok(chiamate.some(c => c.path === '/api/m/carte-regalo?limit=100&offset=0'));
});

test('carte: emissione con il cliente scelto nel pannello', async () => {
  const { api, chiamate } = finta(() => ({ carta: { id: 'carta_nuova', codice: CODICE } }));
  const ctx = contesto(api, { stato: { customers: [{ id: 'c7', name: 'Prova Cliente', email: 'prova.cliente@esempio.test' }] } });
  const id = await carteRegalo.crea({ id: 'g123', last4: 'ZZZZ', initial: 75, balance: 75, customer: 'c7', issued: 0, active: true }, ctx);
  assert.equal(id, 'carta_nuova');
  assert.deepEqual(chiamate[0], { path: '/api/m/carte-regalo', method: 'POST', body: { importo: 75, destinatario_nome: 'Prova Cliente', destinatario_email: 'prova.cliente@esempio.test' } });
  assert.deepEqual(nuovaCarta({ initial: 25 }, []), { importo: 25, destinatario_nome: null, destinatario_email: null });
});

test('carte: una riga già emessa non viene emessa di nuovo', async () => {
  const { api, chiamate } = finta(() => ({ carta: { id: 'altra' } }));
  const ctx = contesto(api, { idServer: id => (id === 'g123' ? 'carta_nuova' : id) });
  assert.equal(await carteRegalo.crea({ id: 'g123', initial: 75, balance: 75, active: true }, ctx), 'carta_nuova');
  assert.equal(chiamate.length, 0);
  assert.equal(await carteRegalo.crea({ id: 'g999', initial: 10, balance: 10, active: true }, ctx), 'altra');
  assert.equal(chiamate.length, 1);
});

test('carte: spegnere annulla la carta solo dopo conferma esplicita e avvisa che è definitivo', async () => {
  const prima = cartaDaServer(CARTA);
  // Senza conferma (o rifiutata) nessuna chiamata: il saldo del cliente resta.
  const rifiutata = finta();
  globalThis.confirm = () => false;
  await assert.rejects(carteRegalo.aggiorna(prima, { ...prima, active: false }, contesto(rifiutata.api)), NonSupportato);
  assert.equal(rifiutata.chiamate.length, 0);
  const { api, chiamate } = finta();
  const ctx = contesto(api);
  globalThis.confirm = () => true;
  try { await carteRegalo.aggiorna(prima, { ...prima, active: false }, ctx); } finally { delete globalThis.confirm; }
  assert.deepEqual(chiamate.map(c => `${c.method} ${c.path}`), ['POST /api/m/carte-regalo/carta_1/annulla']);
  assert.ok(chiamate[0].body.motivo.length >= 3);
  assert.match(ctx.avvisi[0], /definitivo/);
});

test('carte: riattivare non è possibile', async () => {
  const { api, chiamate } = finta();
  const prima = cartaDaServer({ ...CARTA, stato: 'annullata', saldo: 0 });
  await assert.rejects(carteRegalo.aggiorna(prima, { ...prima, active: true }, contesto(api)), NonSupportato);
  assert.equal(chiamate.length, 0);
});

test('carte: il saldo cambia con un movimento di rettifica, gli altri campi no', async () => {
  const { api, chiamate } = finta();
  const prima = cartaDaServer(CARTA);
  await carteRegalo.aggiorna(prima, { ...prima, balance: 40.1 }, contesto(api));
  assert.equal(chiamate[0].path, '/api/m/carte-regalo/carta_1/movimenti');
  assert.equal(chiamate[0].body.importo, 1.6);
  assert.ok(chiamate[0].body.nota.length >= 3);
  await assert.rejects(carteRegalo.aggiorna(prima, { ...prima, initial: 100 }, contesto(api)), NonSupportato);
  await assert.rejects(carteRegalo.aggiorna(prima, { ...prima, customer: 'c9' }, contesto(api)), NonSupportato);
  assert.equal(chiamate.length, 1);
});

test('carte: si elimina solo una carta già spenta, senza annullarla da qui', async () => {
  const { api, chiamate } = finta();
  await assert.rejects(carteRegalo.elimina(cartaDaServer(CARTA), contesto(api)), NonSupportato);
  assert.equal(chiamate.length, 0);
  await carteRegalo.elimina(cartaDaServer({ ...CARTA, stato: 'annullata' }), contesto(api));
  assert.deepEqual(chiamate.map(c => `${c.method} ${c.path}`), ['DELETE /api/m/carte-regalo/carta_1']);
});
