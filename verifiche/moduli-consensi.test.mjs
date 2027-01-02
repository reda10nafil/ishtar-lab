// Consensi alle email nel pannello (piani, ticket 10a: CRM-02): parole della scheda, campi che cambiano, corpo per il server e ciò che
// torna dalla rilettura. Le regole del server hanno i loro test (backend, modules/marketing) e la prova sulla copia del database.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FONTI, FINALITA, TUTTE_LE_FINALITA, PAROLE_CONSENSO, scelteFonte, scelteFinalita, scelteNuovo, finalitaDi, riceveCampagne, rigaConsenso, voceStoria, conSi, conNo, nuovoCliente, consensoVerso } from '../frontend/ishtar-lab/moduli/consensi.mjs';
import clienti, { daServer, versoServer } from '../frontend/ishtar-lab/moduli/clienti.mjs';
import { destinatari, righeClienti } from '../frontend/ishtar-lab/moduli/clienti-valore.mjs';
import { daRegistrare, confronta } from '../frontend/ishtar-lab/moduli/attese.mjs';
import { CAMPI, PAROLE, vistaAttesa } from '../frontend/ishtar-lab/moduli/attese-vista.mjs';
import { dizionari } from '../frontend/ishtar-lab/lingua/lingua.mjs';

const GIORNO = Date.parse('2026-12-03T11:00:00.000Z'), ORA = Date.parse('2026-12-31T10:00:00.000Z');
const CAMPI_CONSENSO = ['consent', 'consentFrom', 'consentFor', 'consentOver'];
const solo = x => Object.fromEntries(CAMPI_CONSENSO.map(k => [k, x[k]]));
// Risposta del server vero a una richiesta accettata (forma di leggiConsenso, provata sulla copia del database).
const risponde = corpo => daServer({
  id: 'cus_1', email: 'a@prova.test', newsletter: !!corpo.newsletter,
  consenso: corpo.newsletter
    ? { stato: 'attivo', dal: new Date(ORA + 400).toISOString(), fonte: corpo.consenso.fonte, finalita: corpo.consenso.finalita, revocato_il: null, dopo_revoca: corpo.consenso.riattiva_dopo ?? null }
    : { stato: 'tolto', dal: null, fonte: 'pannello', finalita: [], revocato_il: new Date(ORA + 400).toISOString(), dopo_revoca: null },
});

test('la scheda dice da quando, da dove e che cosa riceve', () => {
  assert.equal(rigaConsenso({ consent: true, consentFrom: 'negozio', consentFor: TUTTE_LE_FINALITA, consentAt: GIORNO }), 'Iscritto dal 3 dic 2026, in negozio');
  assert.equal(rigaConsenso({ consent: true, consentFrom: 'modulo', consentFor: ['campagne'], consentAt: GIORNO }), 'Iscritto dal 3 dic 2026, con un modulo firmato · solo campagne e novità');
  assert.equal(rigaConsenso({ consent: true, consentFrom: '', consentFor: [], consentAt: null }), 'Iscritto, fonte non registrata');
  assert.equal(rigaConsenso({ consent: true, consentFrom: 'non_indicata', consentAt: GIORNO }), 'Iscritto dal 3 dic 2026, fonte non registrata');
  assert.equal(rigaConsenso({ consent: true }), 'Iscritto, fonte non registrata', 'cliente dimostrativo');
  assert.equal(rigaConsenso({ consent: false, consentFrom: 'link_email', consentOff: GIORNO }), 'Disiscritto il 3 dic 2026, dal link nelle email');
  assert.equal(rigaConsenso({ consent: false, consentFrom: 'negozio', consentOff: GIORNO }), 'Disiscritto il 3 dic 2026', 'la fonte del vecchio sì non è quella della revoca');
  assert.equal(rigaConsenso({ consent: false }), 'Non iscritto');
});

test('chi riceve una campagna: consenso, e per quella finalità', () => {
  assert.deepEqual([{ consent: true }, { consent: true, consentFor: [] }, { consent: true, consentFor: ['campagne'] }].map(riceveCampagne), [true, true, true]);
  assert.deepEqual([{ consent: true, consentFor: ['automatici'] }, { consent: false, consentFor: ['campagne'] }, {}, undefined].map(riceveCampagne), [false, false, false, false]);
  assert.deepEqual(finalitaDi({ consent: true, consentFor: ['sms'] }), TUTTE_LE_FINALITA);
  const membri = righeClienti([
    { id: 'a', name: 'A', email: 'a@prova.test', consent: true, consentFor: ['campagne'] }, { id: 'b', name: 'B', email: 'b@prova.test', consent: true, consentFor: ['automatici'] }, { id: 'c', name: 'C', email: 'c@prova.test', consent: false },
  ], [], () => ({}));
  assert.deepEqual(destinatari(membri), { indirizzi: ['a@prova.test'], esclusi: 2 }, '«Scrivi al gruppo» segue la stessa regola');
});

test('dire sì e cambiare idea: i campi giusti, e la revoca vista viaggia solo quando serve', () => {
  const mai = { consent: false, consentFrom: '', consentFor: [], consentOver: null, consentAt: null, consentOff: null };
  const si = conSi(mai, { fonte: 'telefono', finalita: ['automatici', 'campagne'], ora: ORA });
  assert.deepEqual(si, { consent: true, consentFrom: 'telefono', consentFor: ['campagne', 'automatici'], consentOver: null, consentAt: ORA, consentOff: null });
  assert.deepEqual(consensoVerso(si), { fonte: 'telefono', finalita: ['campagne', 'automatici'] });
  const tolto = { ...mai, consentFrom: 'link_email', consentOff: GIORNO };
  assert.deepEqual(consensoVerso({ ...tolto, ...conSi(tolto, { fonte: 'negozio', finalita: ['campagne'], ora: ORA }) }), { fonte: 'negozio', finalita: ['campagne'], riattiva_dopo: '2026-12-03T11:00:00.000Z' });
  const cambiato = conSi({ ...si, consentOver: GIORNO }, { fonte: 'telefono', finalita: ['campagne'], ora: ORA + 9 });
  assert.deepEqual([cambiato.consentAt, cambiato.consentOver], [ORA, GIORNO], 'cambiare le finalità non è un consenso nuovo');
  assert.deepEqual(conNo(ORA), { consent: false, consentAt: null, consentOff: ORA });
  assert.deepEqual(consensoVerso({ consent: true, consentFrom: 'non_indicata' }), { finalita: TUTTE_LE_FINALITA }, 'una fonte scritta dal server non si rimanda');
});

test('nuovo cliente: senza una fonte non è iscritto', () => {
  assert.deepEqual(scelteNuovo().map(([id]) => id), ['n', ...Object.keys(FONTI)]);
  assert.deepEqual(scelteNuovo()[1], ['negozio', 'Iscritto, in negozio']);
  for (const x of ['n', '', undefined, 'link_email', 'pannello']) assert.deepEqual(nuovoCliente(x, ORA), { consent: false });
  assert.deepEqual(solo(nuovoCliente('sito', ORA)), { consent: true, consentFrom: 'sito', consentFor: TUTTE_LE_FINALITA, consentOver: null });
  assert.deepEqual([scelteFonte()[0], scelteFinalita()[0]], [{ id: 'negozio', testo: 'In negozio' }, { id: 'campagne', testo: 'Campagne e novità' }]);
});

test('ciò che si salva torna uguale: nel diario delle modifiche in attesa non resta niente', async () => {
  const prima = daServer({ id: 'cus_1', email: 'a@prova.test', newsletter: false, consenso: { stato: 'tolto', dal: null, fonte: 'link_email', finalita: [], revocato_il: new Date(GIORNO).toISOString(), dopo_revoca: null } });
  for (const campi of [conSi(prima, { fonte: 'sito', finalita: ['automatici'], ora: ORA }), conNo(ORA)]) {
    const parti = campi.consent ? prima : { ...prima, ...conSi(prima, { fonte: 'sito', finalita: ['automatici'], ora: ORA - 9 }) };
    const dopo = { ...parti, ...campi };
    let corpo;
    await clienti.aggiorna(parti, dopo, { api: async (_p, _m, c) => { corpo = c; return {}; }, avviso() {} });
    const riletto = risponde(corpo);
    const r = { operazione: 'aggiorna', prima: parti, dopo, campi: CAMPI_CONSENSO.filter(k => JSON.stringify(parti[k]) !== JSON.stringify(dopo[k])) };
    assert.equal(confronta(r, { ...parti, ...riletto }, { derivati: clienti.derivati }), 'arrivata', JSON.stringify(corpo));
  }
});

test('le date lette dal server non sono una modifica del titolare', () => {
  const c = daServer({ id: 'cus_1', email: 'a@prova.test', newsletter: true, consenso: { stato: 'attivo', dal: new Date(GIORNO).toISOString(), fonte: 'sito', finalita: ['campagne'], revocato_il: null, dopo_revoca: null } });
  assert.deepEqual([c.consentAt, c.consentOff, c.consentFrom], [GIORNO, null, 'sito']);
  assert.equal(daRegistrare(clienti, { tipo: 'aggiorna', prima: c, dopo: { ...c, consentAt: ORA, consentOff: ORA } }), false);
  assert.equal(daRegistrare(clienti, { tipo: 'aggiorna', prima: c, dopo: { ...c, consentFor: ['automatici'] } }), true);
  const vecchio = daServer({ id: 'cus_2', email: 'b@prova.test', newsletter: true });
  assert.deepEqual([vecchio.consentFrom, vecchio.consentFor, vecchio.consentAt], ['', [], null], 'un server che non sa ancora dei consensi');
});

test('solo le finalità: il server riceve il dettaglio senza un nuovo sì', async () => {
  const c = { ...daServer({ id: 'cus_1', email: 'a@prova.test', newsletter: true }), consentFrom: 'sito', consentFor: TUTTE_LE_FINALITA };
  const mandati = [];
  await clienti.aggiorna(c, { ...c, consentFor: ['campagne'] }, { api: async (...a) => mandati.push(a), avviso() {} });
  assert.deepEqual(mandati, [['/api/m/clienti/cus_1', 'POST', { consenso: { fonte: 'sito', finalita: ['campagne'] } }]]);
});

test('cliente nuovo con un indirizzo escluso: si aggiunge senza email e lo si dice', async () => {
  const mandati = [], avvisi = [];
  const no = () => Object.assign(Error('Questo indirizzo aveva chiesto…'), { stato: 400, dati: { code: 'consenso_tolto' } });
  const api = async (_p, _m, corpo) => { mandati.push(corpo); if (corpo.newsletter) throw no(); return { id: 'cus_9' }; };
  const x = { id: 'c1', name: 'Dora Prova', email: 'dora@prova.test', tags: ['New'], note: 'una nota', ...nuovoCliente('negozio', ORA) };
  assert.equal(await clienti.crea(x, { api, avviso: a => avvisi.push(a) }), 'cus_9');
  assert.deepEqual(mandati.map(c => [c.newsletter, c.consenso?.fonte, c.note]), [[true, 'negozio', 'una nota'], [false, undefined, 'una nota']]);
  assert.deepEqual([avvisi.length, /senza newsletter/.test(avvisi[0])], [1, true]);
  await assert.rejects(clienti.crea(x, { api: async () => { throw Object.assign(Error('no'), { stato: 400, dati: { code: 'altro' } }); }, avviso() {} }), /^Error: no$/);
  assert.equal(versoServer({ ...x, consent: false }).consenso, undefined);
});

test('la storia si legge con le parole del pannello', () => {
  assert.deepEqual(voceStoria({ azione: 'dato', fonte: 'negozio', finalita: TUTTE_LE_FINALITA, chi: 'io@prova.test' }), { titolo: 'Iscritto, in negozio', dettagli: 'campagne e novità, messaggi automatici · io@prova.test' });
  assert.equal(voceStoria({ azione: 'dato', fonte: 'negozio', finalita: [], dopo_revoca_del: '2026-12-03T11:00:00Z' }).titolo, 'Iscritto di nuovo, in negozio');
  assert.deepEqual(voceStoria({ azione: 'tolto', fonte: 'link_email', finalita: ['campagne'], chi: null }), { titolo: 'Disiscritto, dal link nelle email', dettagli: 'dal cliente' });
  assert.deepEqual(voceStoria({ azione: 'modificato', fonte: 'non_indicata', finalita: ['campagne'], chi: null }), { titolo: 'Preferenze cambiate', dettagli: 'campagne e novità' });
});

test('una modifica in attesa si legge a parole, e ogni parola ha il suo inglese', () => {
  const prima = { id: 'cus_1', name: 'Anna Prova', consent: false, consentFrom: 'link_email', consentFor: [], consentOver: null, consentOff: GIORNO };
  const dopo = { ...prima, ...conSi(prima, { fonte: 'telefono', finalita: ['campagne'], ora: ORA }) };
  const v = vistaAttesa({ chiave: 'a:f:1', tipo: 'moduli', elenco: 'customers', etichetta: 'clienti', id: 'cus_1', operazione: 'aggiorna', prima, dopo, campi: CAMPI_CONSENSO, stato: 'non-riuscita' }, { derivati: clienti.derivati });
  const testo = JSON.stringify(v);
  for (const parola of ['newsletter', 'al telefono', 'campagne e novità', 'riacceso dopo la disiscrizione del', '3 dic 2026']) assert.ok(testo.includes(parola), `${parola}: ${testo}`);
  // Anche ciò che scrive il server si legge a parole, nella colonna «Nel database».
  for (const [scritto, letto] of [['link_email', 'dal link nelle email'], ['pannello', 'dal pannello'], ['non_indicata', 'fonte non registrata']]) assert.equal(PAROLE[scritto], letto);
  for (const parola of [...PAROLE_CONSENSO, CAMPI.consentFrom, CAMPI.consentFor, CAMPI.consentOver]) assert.ok(dizionari.EN.get(parola), parola);
  assert.equal(Object.keys(FINALITA).length, 2);
});
