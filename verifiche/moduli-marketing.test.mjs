// Adattatori marketing (campagne e automazioni): traduzioni e decisioni con un'API finta (nessuna rete).
// Nessun test deve arrivare a …/invia o …/programma se non il «Send now» esplicito, con un testo vero.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  campagne, automazioni, campagnaDaServer, automazioneDaServer, originaleDi, nuovaCampagna, testoScritto, STATO, ICONE,
} from '../frontend/ishtar-lab/moduli/marketing.mjs';
import { NonSupportato } from '../frontend/ishtar-lab/moduli/motore.mjs';

function finta(risposta = () => ({})) {
  const chiamate = [];
  const api = async (path, method = 'GET', body) => { chiamate.push({ path, method, body }); return risposta(path, method, body); };
  return { api, chiamate };
}
const contesto = (api, extra = {}) => { const avvisi = []; return { api, avvisi, stato: {}, server: new Map(), ...extra, avviso: t => avvisi.push(t) }; };
const invii = chiamate => chiamate.filter(c => /\/(invia|programma)$/.test(c.path));

const CAMP = {
  id: 'camp_1', nome: 'Prova autunno', canale: 'email', oggetto: 'Nuovi arrivi', testo: 'Ciao, sono arrivati i nuovi capi.', pubblico: 'tutti',
  stato: 'bozza', programmata_il: null, avviata_il: null, conclusa_il: null, destinatari: 0, inviati: 0, falliti: 0, pubblico_ora: 2,
  misure: { aperture: 0.4, clic: 0.1, incasso: 300, ordini: 3 }, dimostrativa: false,
  created_at: '2026-11-20T10:00:00.000Z', updated_at: '2026-11-20T10:00:00.000Z',
};

test('campagna dal server: stati del pannello, solo email, misure dimostrative a 0', () => {
  const x = campagnaDaServer(CAMP);
  assert.deepEqual(x, { id: 'camp_1', name: 'Prova autunno', kind: 'Email', status: 'draft', date: Date.parse(CAMP.created_at), audience: 2, opens: 0, clicks: 0, orders: 0, revenue: 0, subject: 'Nuovi arrivi', code: null, budget: null, ends: null });
  const offerta = campagnaDaServer({ ...CAMP, codice: 'PROVA10', budget_centesimi: 4550, fine_il: '2026-12-01T22:59:59.000Z' });
  assert.deepEqual([offerta.code, offerta.budget, offerta.ends], ['PROVA10', 45.5, Date.parse('2026-12-01T22:59:59.000Z')]);
  const prog = campagnaDaServer({ ...CAMP, stato: 'programmata', programmata_il: '2026-11-25T08:00:00.000Z' });
  assert.equal(prog.status, 'scheduled');
  assert.equal(prog.date, Date.parse('2026-11-25T08:00:00.000Z'));
  const inviata = campagnaDaServer({ ...CAMP, stato: 'inviata', destinatari: 5, conclusa_il: '2026-11-21T09:00:00.000Z' });
  assert.equal(inviata.status, 'sent');
  assert.equal(inviata.audience, 5);
  assert.equal(inviata.date, Date.parse('2026-11-21T09:00:00.000Z'));
  assert.equal(campagnaDaServer({ ...CAMP, stato: 'in_invio', avviata_il: '2026-11-21T08:00:00.000Z' }).status, 'live');
  // Ogni stato delle API diventa uno dei quattro che la pagina sa disegnare.
  for (const s of Object.keys(STATO)) assert.ok(['draft', 'scheduled', 'live', 'sent'].includes(campagnaDaServer({ ...CAMP, stato: s }).status));
  assert.equal(campagnaDaServer({ ...CAMP, stato: 'fallita' }).status, 'sent');
  assert.equal(campagnaDaServer({ ...CAMP, stato: 'sconosciuto' }).status, 'draft');
});

test('carica: le campagne dimostrative non compaiono', async () => {
  const { api } = finta(() => ({ campagne: [CAMP, { ...CAMP, id: 'demo-0', nome: 'Demo', dimostrativa: true }] }));
  assert.deepEqual((await campagne.carica(api)).map(c => c.id), ['camp_1']);
});

test('offerta della campagna: rotta sua, solo i campi cambiati, mai un invio', async () => {
  const { api, chiamate } = finta(() => ({ campagna: CAMP }));
  const prima = campagnaDaServer({ ...CAMP, stato: 'inviata', codice: 'PROVA10' });
  await campagne.aggiorna(prima, { ...prima, ends: Date.parse('2026-12-01T10:00:00Z') }, contesto(api));
  await campagne.aggiorna(prima, { ...prima, code: null, budget: 12.5 }, contesto(api));
  assert.deepEqual(chiamate, [
    { path: '/api/m/marketing/campagne/camp_1/offerta', method: 'POST', body: { fine_il: '2026-12-01T10:00:00.000Z' } },
    { path: '/api/m/marketing/campagne/camp_1/offerta', method: 'POST', body: { codice: null, budget_centesimi: 1250 } },
  ]);
  assert.deepEqual(nuovaCampagna({ name: 'Con offerta', code: 'PROVA10', budget: 80, ends: Date.parse('2026-12-01T10:00:00Z') }),
    { nome: 'Con offerta', oggetto: 'Con offerta', testo: 'Con offerta', pubblico: 'tutti', codice: 'PROVA10', budget_centesimi: 8000, fine_il: '2026-12-01T10:00:00.000Z' });
});

test('nuova campagna: bozza con l\'oggetto (o il nome) come testo, mai inviabile così', () => {
  assert.deepEqual(nuovaCampagna({ name: ' Prova inverno ', subject: 'Arriva il freddo' }), { nome: 'Prova inverno', oggetto: 'Arriva il freddo', testo: 'Arriva il freddo', pubblico: 'tutti' });
  assert.deepEqual(nuovaCampagna({ name: 'Prova inverno' }), { nome: 'Prova inverno', oggetto: 'Prova inverno', testo: 'Prova inverno', pubblico: 'tutti' });
  assert.equal(testoScritto({ nome: 'A', oggetto: 'B', testo: 'B' }), false);
  assert.equal(testoScritto({ nome: 'A', oggetto: 'B', testo: 'A' }), false);
  assert.equal(testoScritto({ nome: 'A', oggetto: 'B', testo: '' }), false);
  assert.equal(testoScritto(CAMP), true);
});

test('crea da «New campaign»: solo POST della bozza, nessun invio né programmazione', async () => {
  const { api, chiamate } = finta(() => ({ campagna: { id: 'camp_9' } }));
  const ctx = contesto(api);
  // Forma della finestra «New campaign»: status scheduled e data futura.
  const id = await campagne.crea({ id: 'm1', name: 'Prova inverno', kind: 'Email', status: 'scheduled', date: Date.now() + 3 * 864e5, audience: 124, opens: 0, clicks: 0, orders: 0, revenue: 0, subject: 'Arriva il freddo' }, ctx);
  assert.equal(id, 'camp_9');
  assert.deepEqual(chiamate, [{ path: '/api/m/marketing/campagne', method: 'POST', body: { nome: 'Prova inverno', oggetto: 'Arriva il freddo', testo: 'Arriva il freddo', pubblico: 'tutti' } }]);
  assert.equal(ctx.avvisi.length, 1);
  assert.match(ctx.avvisi[0], /bozza/);
});

test('crea con status «live»: resta bozza e non parte', async () => {
  const { api, chiamate } = finta(() => ({ campagna: { id: 'camp_9' } }));
  const ctx = contesto(api);
  await campagne.crea({ id: 'm2', name: 'Prova subito', kind: 'Email', status: 'live', subject: 'Ora' }, ctx);
  assert.equal(invii(chiamate).length, 0);
  assert.match(ctx.avvisi[0], /non è stata inviata/);
});

test('crea Instagram o SMS: non supportato, nessuna chiamata', async () => {
  const { api, chiamate } = finta();
  await assert.rejects(campagne.crea({ id: 'm3', name: 'Prova social', kind: 'Instagram', status: 'scheduled' }, contesto(api)), NonSupportato);
  await assert.rejects(campagne.crea({ id: 'm4', name: 'Prova sms', kind: 'SMS', status: 'scheduled' }, contesto(api)), NonSupportato);
  assert.equal(chiamate.length, 0);
});

test('Duplicate: la copia si fa sul server dall\'originale, senza invio', async () => {
  const originale = campagnaDaServer(CAMP);
  const copia = { ...originale, id: 'm5', name: 'Prova autunno (copy)', status: 'draft', date: Date.now() + 7 * 864e5 };
  assert.equal(originaleDi(copia, [originale]), originale);
  assert.equal(originaleDi({ ...copia, name: 'Altro (copy)' }, [originale]), undefined);
  assert.equal(originaleDi({ ...copia, name: 'Prova autunno' }, [originale]), undefined);
  const { api, chiamate } = finta(() => ({ campagna: { id: 'camp_copia' } }));
  const ctx = contesto(api, { server: new Map([['campaigns', [originale]]]) });
  assert.equal(await campagne.crea(copia, ctx), 'camp_copia');
  assert.deepEqual(chiamate, [{ path: '/api/m/marketing/campagne/camp_1/duplica', method: 'POST', body: {} }]);
  assert.equal(ctx.avvisi.length, 0);
});

test('Send now: invio solo da bozza o programmata e con un testo scritto', async () => {
  const prima = campagnaDaServer(CAMP);
  const { api, chiamate } = finta(path => (path.endsWith('/invia') ? { campagna: { id: 'camp_1', stato: 'in_invio' } } : { campagna: CAMP }));
  await campagne.aggiorna(prima, { ...prima, status: 'live', date: Date.now() }, contesto(api));
  assert.deepEqual(chiamate, [
    { path: '/api/m/marketing/campagne/camp_1', method: 'GET', body: undefined },
    { path: '/api/m/marketing/campagne/camp_1/invia', method: 'POST', body: {} },
  ]);
  const programmata = { ...prima, status: 'scheduled' };
  const altra = finta(path => (path.endsWith('/invia') ? {} : { campagna: CAMP }));
  await campagne.aggiorna(programmata, { ...programmata, status: 'live' }, contesto(altra.api));
  assert.equal(invii(altra.chiamate).length, 1);
});

test('Send now con il solo oggetto come testo: rifiutato prima dell\'invio', async () => {
  const prima = campagnaDaServer(CAMP);
  const { api, chiamate } = finta(() => ({ campagna: { ...CAMP, testo: CAMP.oggetto } }));
  await assert.rejects(campagne.aggiorna(prima, { ...prima, status: 'live' }, contesto(api)), NonSupportato);
  assert.equal(invii(chiamate).length, 0);
});

test('nessun invio per data, contatori o altri cambi di stato', async () => {
  const prima = campagnaDaServer(CAMP);
  const { api, chiamate } = finta();
  await campagne.aggiorna(prima, { ...prima, date: prima.date + 1, audience: 9, opens: 3 }, contesto(api));
  assert.equal(chiamate.length, 0);
  await assert.rejects(campagne.aggiorna(prima, { ...prima, status: 'sent' }, contesto(api)), NonSupportato);
  const inviata = campagnaDaServer({ ...CAMP, stato: 'inviata' });
  await assert.rejects(campagne.aggiorna(inviata, { ...inviata, status: 'live' }, contesto(api)), NonSupportato);
  const prog = campagnaDaServer({ ...CAMP, stato: 'programmata' });
  await assert.rejects(campagne.aggiorna(prog, { ...prog, status: 'draft' }, contesto(api)), NonSupportato);
  await assert.rejects(campagne.aggiorna(prima, { ...prima, name: 'Prova rinominata' }, contesto(api)), NonSupportato);
  assert.equal(chiamate.length, 0);
});

test('elimina (anche l\'annulla di Duplicate): DELETE della campagna', async () => {
  const { api, chiamate } = finta();
  await campagne.elimina({ id: 'camp_copia' }, contesto(api));
  assert.deepEqual(chiamate, [{ path: '/api/m/marketing/campagne/camp_copia', method: 'DELETE', body: undefined }]);
});

const AUTO = { id: 'auto_1', chiave: 'carrello', attiva: false, oggetto: 'x', testo: 'y', nome: 'Abandoned basket', inizio: 'Basket left for 2 hours', attesa: '2 hours', bloccata: 'Not live', inviate: 4, incasso: 120 };

test('automazione dal server: id = chiave, icona del pannello, incasso dimostrativo a 0', () => {
  assert.deepEqual(automazioneDaServer(AUTO), { id: 'carrello', name: 'Abandoned basket', trigger: 'Basket left for 2 hours', on: false, sent: 4, revenue: 0, icon: 'bag' });
  for (const chiave of ['benvenuto', 'carrello', 'riacquisto', 'recupero', 'recensione']) assert.ok(ICONE[chiave]);
  assert.equal(automazioneDaServer({ ...AUTO, chiave: 'nuova', nome: undefined, inviate: null }).icon, 'mail');
});

test('automazione: accendi e spegni, contatori ignorati, altro rifiutato', async () => {
  const prima = automazioneDaServer(AUTO);
  const { api, chiamate } = finta();
  await automazioni.aggiorna(prima, { ...prima, on: true }, contesto(api));
  assert.deepEqual(chiamate, [{ path: '/api/m/marketing/automazioni/carrello', method: 'POST', body: { attiva: true } }]);
  await automazioni.aggiorna(prima, { ...prima, sent: 10, revenue: 5 }, contesto(api));
  assert.equal(chiamate.length, 1);
  await assert.rejects(automazioni.aggiorna(prima, { ...prima, name: 'Altro' }, contesto(api)), NonSupportato);
  assert.equal(chiamate.length, 1);
  assert.equal(automazioni.crea, undefined);
  assert.equal(automazioni.elimina, undefined);
});

test('contratto: chiavi e gruppo', () => {
  assert.equal(campagne.chiave, 'campaigns');
  assert.equal(automazioni.chiave, 'automations');
  assert.equal(campagne.gruppo, 'marketing');
  assert.equal(automazioni.gruppo, 'marketing');
});
