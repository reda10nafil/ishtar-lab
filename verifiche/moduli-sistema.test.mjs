// Adattatori di sistema (impostazioni, team, avvisi, registro, assistenza, app, collezioni): traduzioni e decisioni
// con un'API finta. Nessuna rete e nessun invito reale.
import test from 'node:test';
import assert from 'node:assert/strict';
import tutti, {
  impostazioni, team, avvisi, registro, assistenza, app, collezioni,
  indirizzoTesto, indirizzoStrutturato, localiDa, negozioDaServer, negozioVersoServer, disattivateCon, azzeraLocali,
  ID_PROPRIETARIO, ACCESSO_DA_RUOLO, RUOLO_DA_ACCESSO, staffDaServer, staffVersoServer, idStaff,
  avvisoDaServer, percorsoPannello, chiaviDaSegnare, staffPerEmail, voceDaServer, iconaVoce,
  richiestaDaServer, richiestaVersoServer, appDaServer, appVersoServer, collezioneDaServer, soloRiparazione,
} from '../frontend/ishtar-lab/moduli/sistema.mjs';
import { giornalieroDa } from '../frontend/ishtar-lab/moduli/obiettivo.mjs';
import { NonSupportato, RIMANDA } from '../frontend/ishtar-lab/moduli/motore.mjs';

function finta(risposta = () => ({})) {
  const chiamate = [];
  const api = async (path, method = 'GET', body) => { chiamate.push({ path, method, body }); return risposta(path, method, body); };
  return { api, chiamate };
}
const contesto = (api, extra = {}) => { const avvisiDati = []; return { api, avvisiDati, stato: {}, server: new Map(), idServer: id => id, ...extra, avviso: t => avvisiDati.push(t) }; };

/* ───── impostazioni ───── */

const NEGOZIO = {
  nome: 'Ishtar Lab', email: '', telefono: '', indirizzo: { via: '', cap: '', citta: '', provincia: '', paese: 'Italy' },
  partita_iva: '', valuta: 'EUR', fuso: 'Europe/Rome', obiettivo_giornaliero: null, prezzi_con_iva: false,
};
const FONTI = [
  { id: 'prodotti', attiva: true }, { id: 'modifiche', attiva: false }, { id: 'connettori', attiva: true },
  { id: 'scorte', attiva: true }, { id: 'assistenza', attiva: true },
];
const LOCALI_PANNELLO = {
  announcement: 'Catalogo Ishtar Hub', freeShip: 50, flat: 4.5, express: 7.95, localPickup: true, themeAccent: 'rose',
  alerts: { orders: true, stock: false, returns: true, reviews: false, digest: true },
};

test('impostazioni dal server: campi reali dalle API, campi senza corrispettivo dal pannello', () => {
  const s = negozioDaServer(NEGOZIO, FONTI, localiDa(LOCALI_PANNELLO));
  assert.deepEqual(s, {
    store: 'Ishtar Lab', legalName: '', email: '', phone: '', address: 'Italy', currency: 'EUR', timeZone: 'Europe/Rome', vat: false, vatNo: '', goal: 0, goalMonth: 0,
    announcement: 'Catalogo Ishtar Hub',
    alerts: { orders: true, stock: true, chats: true, returns: true, reviews: false, health: true, digest: true },   // stock dalla fonte «scorte»
    freeShip: 50, flat: 4.5, express: 7.95, localPickup: true, themeAccent: 'rose',
  });
  assert.equal(negozioDaServer({ ...NEGOZIO, obiettivo_giornaliero: 1200 }, FONTI, localiDa()).goal, 1200);
  // Obiettivo del mese (T16): vince su quello del giorno, che si ricava dai giorni del mese in corso.
  const conMese = negozioDaServer({ ...NEGOZIO, obiettivo_giornaliero: 5, obiettivo_mensile: 24000 }, FONTI, localiDa());
  assert.deepEqual([conMese.goalMonth, conMese.goal], [24000, giornalieroDa(24000, Date.now())]);
  // L'obiettivo rimasto nel browser è quello della demo: con «Dati reali» conta solo il database.
  assert.equal(negozioDaServer(NEGOZIO, FONTI, localiDa({ ...LOCALI_PANNELLO, goal: 1600 })).goal, 0);
  // Senza fonti leggibili «stock» resta quello del pannello; senza stato del pannello valori neutri.
  assert.equal(negozioDaServer(NEGOZIO, null, localiDa(LOCALI_PANNELLO)).alerts.stock, false);
  const neutro = negozioDaServer(NEGOZIO, [], localiDa());
  assert.equal(neutro.freeShip, 0); assert.equal(neutro.flat, 0); assert.equal(neutro.announcement, ''); assert.equal(neutro.localPickup, false);
});

test('indirizzo: riga unica ↔ struttura, con andata e ritorno stabili', () => {
  assert.equal(indirizzoTesto({ via: 'Via Roma 1', cap: '00100', citta: 'Roma', provincia: 'RM', paese: 'Italy' }), 'Via Roma 1, 00100 Roma, RM, Italy');
  assert.deepEqual(indirizzoStrutturato('Via Roma 1, 00100 Roma, RM, Italy'), { via: 'Via Roma 1', cap: '00100', citta: 'Roma', provincia: 'RM', paese: 'Italy' });
  assert.deepEqual(indirizzoStrutturato('Via Po 3, Torino, Italy'), { via: 'Via Po 3', cap: '', citta: 'Torino', provincia: '', paese: 'Italy' });
  assert.deepEqual(indirizzoStrutturato(''), { via: '', cap: '', citta: '', provincia: '', paese: '' });
  for (const riga of ['Via Roma 1, 00100 Roma, RM, Italy', 'Via Po 3, Torino, Italy', 'Piazza Duomo', 'Corso Italia 8, 20122 Milano, Lombardia, MI, Italy', '', '10 High St, London SW1A 2AA, UK']) {
    assert.equal(indirizzoTesto(indirizzoStrutturato(riga)), riga, riga);
  }
});

test('corpo del negozio: si parte dal server e cambiano solo i campi toccati', () => {
  const server = { ...NEGOZIO, email: 'negozio@example.test', indirizzo: { via: 'Via Po 3', cap: '10100', citta: 'Torino', provincia: '', paese: 'Italy' } };
  const prima = negozioDaServer(server, FONTI, localiDa());
  const corpo = negozioVersoServer(server, prima, { ...prima, store: '  Prova Negozio ', goal: 1600 });
  assert.deepEqual(corpo, {
    nome: 'Prova Negozio', ragione_sociale: '', email: 'negozio@example.test', telefono: '', indirizzo: server.indirizzo, partita_iva: '',
    valuta: 'EUR', fuso: 'Europe/Rome', prezzi_con_iva: false, obiettivo_giornaliero: 1600, obiettivo_mensile: null,
  });
  const conIndirizzo = negozioVersoServer(server, prima, { ...prima, address: 'Via Roma 1, 00100 Roma, Italy', vat: true, vatNo: 'IT123' });
  assert.deepEqual(conIndirizzo.indirizzo, { via: 'Via Roma 1', cap: '00100', citta: 'Roma', provincia: '', paese: 'Italy' });
  assert.equal(conIndirizzo.prezzi_con_iva, true);
  assert.equal(conIndirizzo.partita_iva, 'IT123');
  assert.equal(conIndirizzo.nome, 'Ishtar Lab');
  assert.equal(negozioVersoServer(server, prima, { ...prima, goal: 0 }).obiettivo_giornaliero, null);
});

test('obiettivo verso il server: uno solo nel database, il mese; toccare altro non lo cambia', () => {
  const coppia = (server, cambio) => {
    const prima = negozioDaServer(server, FONTI, localiDa());
    const c = negozioVersoServer(server, prima, { ...prima, ...cambio });
    return [c.obiettivo_giornaliero, c.obiettivo_mensile];
  };
  const mese = { goalMonth: 24000, goal: giornalieroDa(24000, Date.now()) }, niente = { goalMonth: 0, goal: 0 };
  assert.deepEqual(coppia(NEGOZIO, mese), [null, 24000]);
  assert.deepEqual(coppia({ ...NEGOZIO, obiettivo_giornaliero: 1600 }, mese), [null, 24000], 'dal giorno al mese');
  assert.deepEqual(coppia({ ...NEGOZIO, obiettivo_mensile: 24000 }, niente), [null, null], 'campo svuotato');
  assert.deepEqual(coppia({ ...NEGOZIO, obiettivo_giornaliero: 1600 }, niente), [null, null]);
  assert.deepEqual(coppia({ ...NEGOZIO, obiettivo_mensile: 24000 }, { phone: '1' }), [null, 24000]);
  assert.deepEqual(coppia({ ...NEGOZIO, obiettivo_giornaliero: 1600 }, { phone: '1' }), [1600, null]);
  // A cavallo fra due mesi cambia solo il giorno ricavato: il mese resta.
  assert.deepEqual(coppia({ ...NEGOZIO, obiettivo_mensile: 24000 }, { goal: 1 }), [null, 24000]);
});

test('preferenze avvisi: cambiano solo le fonti toccate, le altre spente restano spente', () => {
  assert.deepEqual(disattivateCon(FONTI, { scorte: false }), ['modifiche', 'scorte']);
  assert.deepEqual(disattivateCon(FONTI.map(f => (f.id === 'scorte' ? { ...f, attiva: false } : f)), { scorte: true }), ['modifiche']);
  assert.deepEqual(disattivateCon([...FONTI, { id: 'chat', attiva: true }], { chat: false }), ['modifiche', 'chat']);
  assert.deepEqual(disattivateCon(FONTI, { chat: false }), ['modifiche'], 'una fonte che il server non ha non si invia');
});

test('impostazioni: carica, salva il negozio e conserva i campi solo-browser dopo la rilettura', async () => {
  azzeraLocali();
  const salvato = { ...NEGOZIO };
  const { api, chiamate } = finta((path, method, body) => {
    if (path === '/api/m/impostazioni' && method === 'GET') return { negozio: salvato };
    if (path === '/api/m/avvisi/preferenze' && method === 'GET') return { fonti: FONTI };
    if (path === '/api/m/impostazioni/negozio') { Object.assign(salvato, body); return { ok: true }; }
    return { fonti: FONTI };
  });
  const memoria = globalThis.localStorage;
  globalThis.localStorage = { getItem: k => (k === 'lumelle:data' ? JSON.stringify({ settings: LOCALI_PANNELLO }) : null) };
  try {
    const prima = await impostazioni.carica(api);
    assert.equal(prima.freeShip, 50);
    assert.equal(prima.store, 'Ishtar Lab');

    // Solo un campo locale: nessuna chiamata, un avviso, il valore resta dopo la rilettura.
    const ctx = contesto(api);
    chiamate.length = 0;
    await impostazioni.aggiorna(prima, { ...prima, freeShip: 80, alerts: { ...prima.alerts, digest: false } }, ctx);
    assert.equal(chiamate.length, 0);
    assert.match(ctx.avvisiDati[0], /freeShip, alerts\.digest/);
    const riletto = await impostazioni.carica(api);
    assert.equal(riletto.freeShip, 80);
    assert.equal(riletto.alerts.digest, false);

    // Nome del negozio: GET fresco e POST completo.
    chiamate.length = 0;
    await impostazioni.aggiorna(riletto, { ...riletto, store: 'Prova Ishtar' }, contesto(api));
    assert.deepEqual(chiamate.map(c => `${c.method} ${c.path}`), ['GET /api/m/impostazioni', 'POST /api/m/impostazioni/negozio']);
    assert.equal(chiamate[1].body.nome, 'Prova Ishtar');
    assert.equal(chiamate[1].body.fuso, 'Europe/Rome');

    // Interruttore scorte: preferenze lette e riscritte.
    chiamate.length = 0;
    await impostazioni.aggiorna(riletto, { ...riletto, alerts: { ...riletto.alerts, stock: false } }, contesto(api));
    assert.deepEqual(chiamate.map(c => `${c.method} ${c.path}`), ['GET /api/m/avvisi/preferenze', 'POST /api/m/avvisi/preferenze']);
    assert.deepEqual(chiamate[1].body, { disattivate: ['modifiche', 'scorte'] });
  } finally {
    if (memoria === undefined) delete globalThis.localStorage; else globalThis.localStorage = memoria;
    azzeraLocali();
  }
});

/* ───── team ───── */

const TEAM = {
  io: 'user_io',
  ruoli: [{ id: 'proprietario', etichetta: 'Owner' }, { id: 'catalogo', etichetta: 'Catalogue manager' }, { id: 'marketing', etichetta: 'Marketing' }],
  collaboratori: [
    { id: 'user_b', email: 'bea@example.test', first_name: 'Bea', last_name: 'Rossi', created_at: '2026-11-08T00:00:00Z', ruolo: 'marketing' },
    { id: 'user_io', email: 'titolare@example.test', first_name: null, last_name: null, created_at: '2026-11-06T00:00:00Z', ruolo: 'proprietario' },
    { id: 'user_c', email: 'carlo@example.test', first_name: null, last_name: null, created_at: '2026-11-09T00:00:00Z', ruolo: null },
  ],
  inviti: [{ id: 'invite_1', email: 'prova.invito@example.test', ruolo: 'catalogo' }],
};

test('team: il proprietario collegato diventa «noor», gli inviti restano in elenco', () => {
  const s = staffDaServer(TEAM);
  assert.deepEqual(s[0], { id: 'noor', name: 'titolare', role: 'Owner', email: 'titolare@example.test', access: 'Owner', active: true, hue: 1 });
  assert.deepEqual(s.map(x => [x.id, x.access, x.role]), [
    ['noor', 'Owner', 'Owner'], ['user_b', 'Staff', 'Marketing'], ['user_c', 'Limited', 'No role'], ['invite_1', 'Admin', 'Invited'],
  ]);
  assert.equal(s[1].name, 'Bea Rossi');
  assert.ok(s.every(x => x.name && typeof x.name === 'string'));
  assert.throws(() => staffDaServer({ ...TEAM, io: 'user_assente' }), /utente collegato/);
  assert.equal(idStaff('user_io', 'user_io'), ID_PROPRIETARIO);
  assert.equal(idStaff('user_b', 'user_io'), 'user_b');
});

test('team: livelli del pannello ↔ ruoli delle API con andata e ritorno', () => {
  for (const livello of ['Admin', 'Staff', 'Limited']) assert.equal(ACCESSO_DA_RUOLO[RUOLO_DA_ACCESSO[livello]], livello);
  assert.equal(RUOLO_DA_ACCESSO.Owner, undefined);
  assert.deepEqual(staffVersoServer({ email: ' Prova@Example.TEST ', access: 'Staff' }), { email: 'prova@example.test', ruolo: 'ordini' });
});

test('team: invito, cambio ruolo, proprietario intoccabile, accesso non sospendibile', async () => {
  const { api, chiamate } = finta(path => (path === '/api/m/team' ? { invito: { id: 'invite_nuovo' } } : {}));
  const ctx = contesto(api);
  assert.equal(await team.crea({ id: 's1', name: 'Prova', email: 'prova@example.test', access: 'Limited', role: 'Invited' }, ctx), 'invite_nuovo');
  assert.deepEqual(chiamate.pop(), { path: '/api/m/team', method: 'POST', body: { email: 'prova@example.test', ruolo: 'lettura' } });

  const [noor, bea, , invito] = staffDaServer(TEAM);
  await assert.rejects(team.aggiorna(noor, { ...noor, name: 'Altro' }, ctx), NonSupportato);
  await assert.rejects(team.elimina(noor, ctx), NonSupportato);
  await team.aggiorna(noor, { ...noor, hue: 4 }, ctx);   // campi derivati: nessuna chiamata
  assert.equal(chiamate.length, 0);

  await team.aggiorna(bea, { ...bea, access: 'Admin' }, ctx);
  assert.deepEqual(chiamate.pop(), { path: '/api/m/team/user_b', method: 'POST', body: { ruolo: 'catalogo' } });
  await assert.rejects(team.aggiorna(bea, { ...bea, active: false }, ctx), NonSupportato);
  await assert.rejects(team.aggiorna(invito, { ...invito, access: 'Staff' }, ctx), NonSupportato);
  assert.equal(chiamate.length, 0);

  // Un invito creato dal pannello ha l'id provvisorio: si usa quello del database.
  const ctxAlias = contesto(api, { idServer: id => (id === 's1' ? 'invite_nuovo' : id) });
  await team.elimina({ ...invito, id: 's1' }, ctxAlias);
  await team.elimina(bea, ctxAlias);
  assert.deepEqual(chiamate.splice(0).map(c => `${c.method} ${c.path}`), ['DELETE /api/m/team/inviti/invite_nuovo', 'DELETE /api/m/team/user_b']);
});

/* ───── avvisi ───── */

const AVVISO = { chiave: 'scorta:iitem_1@sloc_1:0', titolo: 'Out of stock: Prova', dettaglio: 'Ishtar Lab, available: 0', a: '/magazzino', quando: null, gravita: 'errore', letto: false };

test('avvisi dal server nella forma del pannello', () => {
  assert.deepEqual(avvisoDaServer(AVVISO, 1000), {
    id: 'scorta:iitem_1@sloc_1:0', t: 1000, tone: 'bad', icon: 'box', title: 'Out of stock: Prova', body: 'Ishtar Lab, available: 0', read: false, href: 'products/inventory',
  });
  const r = avvisoDaServer({ chiave: 'richiesta:ric_1:5', titolo: 'Help request open', dettaglio: null, a: '/assistenza/richieste/ric_1', quando: '2026-11-21T10:00:00Z', gravita: 'attesa', letto: true });
  assert.equal(r.t, Date.parse('2026-11-21T10:00:00Z'));
  assert.equal(r.tone, 'warn'); assert.equal(r.icon, 'help'); assert.equal(r.body, ''); assert.equal(r.read, true); assert.equal(r.href, 'help');
  assert.equal(percorsoPannello('/connettori'), 'apps');
  assert.equal(percorsoPannello('/revisione'), 'products/catalogue');
  assert.ok(!('href' in avvisoDaServer({ ...AVVISO, a: '/sconosciuta' })));
});

test('avvisi: «segna tutto come letto» invia una sola richiesta con tutte le chiavi', async () => {
  const { api, chiamate } = finta(() => ({ avvisi: [] }));
  const server = [AVVISO, { ...AVVISO, chiave: 'b' }, { ...AVVISO, chiave: 'c', letto: true }].map(a => avvisoDaServer(a, 1));
  const stato = { notices: server.map(n => ({ ...n, read: true })) };
  const ctx = contesto(api, { stato, server: new Map([['notices', server]]) });
  assert.deepEqual(chiaviDaSegnare(stato.notices, server), [AVVISO.chiave, 'b']);
  await avvisi.aggiorna(server[0], stato.notices[0], ctx);
  await avvisi.aggiorna(server[1], stato.notices[1], ctx);
  assert.deepEqual(chiamate, [{ path: '/api/m/avvisi/letti', method: 'POST', body: { chiavi: [AVVISO.chiave, 'b'] } }]);
  await assert.rejects(avvisi.aggiorna(server[2], { ...server[2], read: false }, ctx), NonSupportato);
  await assert.rejects(avvisi.aggiorna(server[0], { ...server[0], title: 'x' }, ctx), NonSupportato);
  assert.equal(await avvisi.crea({ id: 'n9', title: 'locale' }, ctx), null);
  assert.equal(chiamate.length, 1);
  // Un altro giro di salvataggio (il motore dà un ctx nuovo a ogni giro) riparte da capo.
  await avvisi.aggiorna(server[0], stato.notices[0], contesto(api, { stato, server: new Map([['notices', server]]) }));
  assert.equal(chiamate.filter(c => c.method === 'POST').length, 2);
  // Una richiesta non riuscita vale per tutti gli avvisi del giro: prima, dal secondo in poi, risultavano salvati.
  const spento = finta(() => { throw Object.assign(Error('spento'), { stato: 502 }); });
  const rotto = contesto(spento.api, { stato, server: new Map([['notices', server]]) });
  await assert.rejects(avvisi.aggiorna(server[0], stato.notices[0], rotto), /spento/);
  await assert.rejects(avvisi.aggiorna(server[1], stato.notices[1], rotto), /spento/);
  assert.equal(spento.chiamate.length, 1);
});

/* ───── registro ───── */

test('registro: email → id dello staff («noor» per il proprietario), sola lettura senza chiamate', async () => {
  const perEmail = staffPerEmail(TEAM);
  const v = { id: 'reg_1', quando: '2026-11-21T18:41:31.358Z', chi: 'Titolare@example.test', azienda: null, azione: 'Customer created', esito: 201 };
  assert.deepEqual(voceDaServer(v, perEmail), { id: 'reg_1', t: Date.parse(v.quando), who: 'noor', what: 'customer created', icon: 'users', fatto: true, esito: 201, rif: '' });
  // OPS-05: il codice registrato e l'oggetto toccato arrivano alla riga; un codice assente non diventa un errore.
  assert.deepEqual(
    (({ esito, rif }) => ({ esito, rif }))(voceDaServer({ ...v, azione: 'Failed: order updated', esito: 412, riferimento: '#1023' }, perEmail)),
    { esito: 412, rif: '#1023' });
  assert.equal(voceDaServer({ ...v, esito: undefined }, perEmail).esito, 0);
  assert.equal(voceDaServer({ ...v, chi: 'bea@example.test' }, perEmail).who, 'user_b');
  assert.equal(voceDaServer({ ...v, chi: 'Removed account' }, perEmail).who, 'Removed account');
  assert.equal(voceDaServer({ ...v, azienda: 'Atelier Prova', azione: 'Product approved' }, perEmail).what, 'product approved (Atelier Prova)');
  assert.equal(iconaVoce('Failed: change'), 'alert');
  assert.equal(iconaVoce('Till sale voided'), 'trash');
  assert.equal(iconaVoce('Change'), 'edit');
  assert.equal(iconaVoce('Help request opened'), 'help');
  assert.equal(iconaVoce('Stockist created'), 'truck');
  assert.equal(iconaVoce('Store details updated'), 'gear');

  const { api, chiamate } = finta(path => (path === '/api/m/team' ? TEAM : { voci: [v] }));
  const ctx = contesto(api);
  assert.equal(await registro.crea({ id: 'l100-1', who: 'noor', what: 'updated the store details' }, ctx), null);
  await registro.aggiorna({ id: 'reg_1' }, { id: 'reg_1', what: 'x' }, ctx);
  await registro.elimina({ id: 'reg_1' }, ctx);
  assert.equal(chiamate.length, 0);
  const elenco = await registro.carica(api);
  assert.equal(elenco[0].who, 'noor');
  assert.deepEqual(chiamate.map(c => c.path).sort(), ['/api/m/registro', '/api/m/team']);
});

/* ───── assistenza ───── */

test('assistenza: traduzioni, apertura, cambio stato ed eliminazione', async () => {
  const r = { id: 'ric_1', oggetto: 'Prova etichetta', categoria: 'spedizioni', stato: 'in_attesa', azienda: null, aperta_il: '2026-11-20T09:00:00Z', ultimo_messaggio_il: '2026-11-21T09:00:00Z' };
  assert.deepEqual(richiestaDaServer(r), { id: 'ric_1', t: Date.parse(r.aperta_il), subject: 'Prova etichetta', body: '', topic: 'Shipping', status: 'answered' });
  assert.equal(richiestaDaServer({ ...r, stato: 'aperta' }).status, 'open');
  assert.equal(richiestaDaServer({ ...r, stato: 'chiusa', categoria: 'boh' }).topic, 'Something else');
  assert.deepEqual(richiestaVersoServer({ subject: ' Prova cassa ', body: ' La cassa non stampa ', topic: 'Till' }), { oggetto: 'Prova cassa', categoria: 'ordini', testo: 'La cassa non stampa' });
  assert.equal(richiestaVersoServer({ subject: 'Prova', topic: 'Billing' }).categoria, 'account');

  const { api, chiamate } = finta(path => (path === '/api/m/assistenza/richieste' ? { richiesta: { id: 'ric_nuova', stato: 'aperta' } } : {}));
  const ctx = contesto(api);
  assert.equal(await assistenza.crea({ id: 'T-1043', subject: 'Prova', body: 'Testo di prova lungo', topic: 'Stock', status: 'open' }, ctx), 'ric_nuova');
  const p = richiestaDaServer(r);
  await assistenza.aggiorna(p, { ...p, status: 'closed' }, ctx);
  await assert.rejects(assistenza.aggiorna(p, { ...p, subject: 'Altro' }, ctx), NonSupportato);
  await assistenza.elimina(p, ctx);
  assert.deepEqual(chiamate.map(c => [c.method, c.path, c.body]), [
    ['POST', '/api/m/assistenza/richieste', { oggetto: 'Prova', categoria: 'magazzino', testo: 'Testo di prova lungo' }],
    ['POST', '/api/m/assistenza/richieste/ric_1/stato', { stato: 'chiusa' }],
    ['DELETE', '/api/m/assistenza/richieste/ric_1', undefined],
  ]);
});

/* ───── app ───── */

test('app: traduzione e solo i flag cambiati', async () => {
  const a = { id: 'cut-list', nome: 'Cut List', categoria: 'inventory', fornitore: 'Small Run Co', descrizione: 'Plans runs', voto: 4.8, prezzo_mese: 15, icona: 'scissors', installata: false, attiva: false };
  assert.deepEqual(appDaServer(a, 6), { id: 'cut-list', name: 'Cut List', maker: 'Small Run Co', what: 'Plans runs', icon: 'layers', tint: 1, installed: false, on: false, price: '€15/mo', cat: 'Inventory', rating: 4.8 });
  assert.equal(appDaServer({ ...a, prezzo_mese: null, icona: 'truck' }).price, 'Free');
  assert.equal(appDaServer({ ...a, icona: 'truck' }).icon, 'truck');

  const x = appDaServer({ ...a, installata: true, attiva: true });
  assert.deepEqual(appVersoServer(x, { ...x, installed: false, on: false }), { installata: false, attiva: false });
  assert.deepEqual(appVersoServer(x, { ...x, on: false }), { attiva: false });
  const { api, chiamate } = finta();
  const ctx = contesto(api);
  await app.aggiorna(x, { ...x, on: false }, ctx);
  assert.deepEqual(chiamate.pop(), { path: '/api/m/impostazioni/app/cut-list', method: 'POST', body: { attiva: false } });
  await assert.rejects(app.aggiorna(x, { ...x, name: 'Altro' }, ctx), NonSupportato);
  await assert.rejects(app.crea(x, ctx), NonSupportato);
  assert.equal(chiamate.length, 0);
});

/* ───── collezioni ───── */

test('collezioni: traduzione dal server e riparazione dei riferimenti del pannello', async () => {
  const c = { id: 'pcol_1', titolo: 'Prova Donna', indirizzo: 'prova-donna', creata_il: '2026-11-01', descrizione: null, visibile: true, prodotti: [{ id: 'prod_a' }, { id: 'prod_x' }], incasso: 0 };
  const x = collezioneDaServer(c);
  assert.deepEqual(x, { id: 'pcol_1', name: 'Prova Donna', desc: '', products: ['prod_a', 'prod_x'], live: true });
  assert.equal(collezioneDaServer({ ...c, visibile: false }).live, false);

  const stato = { products: [{ id: 'prod_a' }, { id: 'prod_b' }] };   // prod_x manca dal catalogo del pannello
  assert.equal(soloRiparazione(x.products, ['prod_a', 'prod_b'], stato.products), true);
  assert.equal(soloRiparazione(x.products, ['prod_b', 'prod_x'], stato.products), false);
  const f = finta();
  await collezioni.aggiorna(x, { ...x, products: ['prod_a', 'prod_b'] }, contesto(f.api, { stato }));
  assert.equal(f.chiamate.length, 0, 'la sola riparazione non arriva al database');
});

test('collezioni: «New collection» crea nel database, nascosta come nel pannello', async () => {
  const f = finta(() => ({ collezione: { id: 'pcol_9' } }));
  const id = await collezioni.crea({ id: 'col1', name: 'New collection', desc: 'Describe what ties these together', products: [], live: false }, contesto(f.api));
  assert.equal(id, 'pcol_9');
  assert.deepEqual(f.chiamate, [{ path: '/api/m/catalogo/collezioni', method: 'POST', body: { titolo: 'New collection', descrizione: 'Describe what ties these together', visibile: false, prodotti: [] } }]);
  const g = finta(() => ({ collezione: { id: 'pcol_10' } }));
  await collezioni.crea({ id: 'col2', name: '  ', desc: '', products: ['prod_a'], live: true }, contesto(g.api));
  assert.deepEqual(g.chiamate[0].body, { titolo: 'New collection', descrizione: null, visibile: true, prodotti: ['prod_a'] });
});

test('collezioni: si salvano solo i campi cambiati; nome vuoto mentre si scrive: rimandato', async () => {
  const x = { id: 'pcol_1', name: 'Estate', desc: 'Lino', products: ['prod_a'], live: false };
  const f = finta(() => ({ collezione: { id: 'pcol_1' } }));
  const ctx = contesto(f.api, { stato: { products: [{ id: 'prod_a' }, { id: 'prod_b' }] } });
  await collezioni.aggiorna(x, { ...x, name: 'Estate 2027' }, ctx);
  await collezioni.aggiorna(x, { ...x, desc: '  ' }, ctx);
  await collezioni.aggiorna(x, { ...x, live: true }, ctx);
  await collezioni.aggiorna(x, { ...x, products: ['prod_a', 'prod_b'] }, ctx);
  assert.deepEqual(f.chiamate.map(c => [c.path, c.method, c.body]), [
    ['/api/m/catalogo/collezioni/pcol_1', 'POST', { titolo: 'Estate 2027' }],
    ['/api/m/catalogo/collezioni/pcol_1', 'POST', { descrizione: null }],
    ['/api/m/catalogo/collezioni/pcol_1', 'POST', { visibile: true }],
    ['/api/m/catalogo/collezioni', 'GET', undefined], // la rotta sostituisce l'elenco intero: prima si rilegge
    ['/api/m/catalogo/collezioni/pcol_1', 'POST', { prodotti: ['prod_a', 'prod_b'] }],
  ]);
  const h = finta();
  await collezioni.aggiorna(x, { ...x, name: 'Estate 2027', products: ['prod_b'] }, contesto(h.api));
  assert.deepEqual(h.chiamate.filter(c => c.method === 'POST').map(c => c.body), [{ titolo: 'Estate 2027' }, { prodotti: ['prod_b'] }], 'prima il nome, poi i prodotti');
  // Aggiunto e tolto altrove da quando la pagina l'ha letta: resta com'è lì.
  const altrove = finta(p => (p.endsWith('/collezioni') ? { collezioni: [{ id: 'pcol_1', prodotti: [{ id: 'prod_c' }, { id: 'prod_d' }] }] } : {}));
  await collezioni.aggiorna({ ...x, products: ['prod_a', 'prod_c'] }, { ...x, products: ['prod_a', 'prod_c', 'prod_b'] }, contesto(altrove.api));
  assert.deepEqual(altrove.chiamate.at(-1).body, { prodotti: ['prod_c', 'prod_b', 'prod_d'] });
  const g = finta();
  assert.equal(await collezioni.aggiorna(x, { ...x, name: '' }, contesto(g.api)), RIMANDA);
  assert.equal(g.chiamate.length, 0, 'il nome vuoto non si invia: il campo resta com\'è mentre si scrive');
  await assert.rejects(collezioni.aggiorna(x, { ...x, colore: 'rosa' }, contesto(g.api)), NonSupportato);
});

test('collezioni: una collezione sparita dallo stato non si cancella dal database', async () => {
  const a = { id: 'pcol_1', name: 'A', desc: '', products: [], live: false };
  const f = finta();
  await assert.rejects(collezioni.elimina(a, contesto(f.api, { stato: { collections: [] }, server: new Map([['collections', [a]]]) })), NonSupportato);
  assert.equal(f.chiamate.length, 0);
});

test('contratto: chiavi, gruppi e tipo degli adattatori', () => {
  assert.deepEqual(tutti.map(a => [a.chiave, a.gruppo]), [
    ['settings', 'impostazioni'], ['staff', 'team'], ['notices', 'avvisi'], ['log', 'registro'],
    ['tickets', 'assistenza'], ['apps', 'app'], ['collections', 'collezioni'],
  ]);
  assert.equal(impostazioni.tipo, 'oggetto');
  assert.ok(tutti.filter(a => a !== impostazioni).every(a => a.tipo === undefined));
  assert.ok(tutti.every(a => typeof a.carica === 'function'));
});

test('ragione sociale e fuso (T21): dal server al pannello e ritorno, chi non li tocca non li cambia', () => {
  const server = { ...NEGOZIO, ragione_sociale: 'Prova S.r.l.', fuso: 'Europe/Lisbon' };
  const prima = negozioDaServer(server, FONTI, localiDa());
  assert.deepEqual([prima.legalName, prima.timeZone], ['Prova S.r.l.', 'Europe/Lisbon']);
  const coppia = cambio => { const c = negozioVersoServer(server, prima, { ...prima, ...cambio }); return [c.ragione_sociale, c.fuso]; };
  assert.deepEqual(coppia({ phone: '1' }), ['Prova S.r.l.', 'Europe/Lisbon']);
  assert.deepEqual(coppia({ legalName: ' Altra S.p.A. ', timeZone: 'Asia/Dubai' }), ['Altra S.p.A.', 'Asia/Dubai']);
  assert.deepEqual(coppia({ legalName: '', timeZone: '' }), ['', 'Europe/Lisbon'], 'il fuso non resta mai vuoto');
  assert.equal(negozioDaServer({ ...NEGOZIO, fuso: undefined }, FONTI, localiDa()).timeZone, '');
});

test('avviso recensioni (T23): interruttore dalla fonte «recensioni», campanella con la pagina delle recensioni', async () => {
  const con = attiva => negozioDaServer(NEGOZIO, [...FONTI, { id: 'recensioni', attiva }], localiDa()).alerts.reviews;
  assert.deepEqual([con(false), con(true)], [false, true]);
  assert.equal(negozioDaServer(NEGOZIO, FONTI, localiDa({ alerts: { reviews: false } })).alerts.reviews, false, 'server senza la fonte: vale il browser');
  azzeraLocali();
  const fonti = [...FONTI, { id: 'recensioni', attiva: true }];
  const { api, chiamate } = finta(path => (path === '/api/m/avvisi/preferenze' ? { fonti } : { negozio: NEGOZIO }));
  const prima = negozioDaServer(NEGOZIO, fonti, localiDa());
  await impostazioni.aggiorna(prima, { ...prima, alerts: { ...prima.alerts, reviews: false } }, contesto(api));
  assert.deepEqual(chiamate.at(-1).body, { disattivate: ['modifiche', 'recensioni'] });
  const a = avvisoDaServer({ chiave: 'recensione:rcn_1', titolo: 'New 4-star review from Anna', dettaglio: 'Bella', a: '/recensioni', quando: '2026-12-23T10:00:00Z', gravita: 'attesa', letto: false });
  assert.deepEqual([a.icon, a.href, a.tone, a.body], ['star', 'customers/reviews', 'warn', 'Bella']);
});

test('avviso chat (T21): interruttore dalla fonte «chat», campanella con icona e pagina della conversazione', async () => {
  const conChat = attiva => negozioDaServer(NEGOZIO, [...FONTI, { id: 'chat', attiva }], localiDa()).alerts.chats;
  assert.deepEqual([conChat(false), conChat(true)], [false, true]);
  assert.equal(negozioDaServer(NEGOZIO, FONTI, localiDa({ alerts: { chats: false } })).alerts.chats, false, 'server senza la fonte: vale il browser');
  azzeraLocali();
  const fonti = [...FONTI, { id: 'chat', attiva: true }];
  const { api, chiamate } = finta(path => (path === '/api/m/avvisi/preferenze' ? { fonti } : { negozio: NEGOZIO }));
  const prima = negozioDaServer(NEGOZIO, fonti, localiDa());
  const ctx = contesto(api);
  await impostazioni.aggiorna(prima, { ...prima, alerts: { ...prima.alerts, chats: false } }, ctx);
  assert.deepEqual(chiamate.map(c => `${c.method} ${c.path}`), ['GET /api/m/avvisi/preferenze', 'POST /api/m/avvisi/preferenze']);
  assert.deepEqual(chiamate[1].body, { disattivate: ['modifiche', 'chat'] });
  assert.deepEqual(ctx.avvisiDati, [], 'si salva nel database, non solo nel browser');
  const a = avvisoDaServer({ chiave: 'chat:conv_1:9', titolo: 'New message from Anna', dettaglio: 'Ciao', a: '/conversazioni/conv_1', quando: '2026-12-23T10:00:00Z', gravita: 'attesa', letto: false });
  assert.deepEqual([a.icon, a.href, a.read, a.tone, a.body], ['chat', 'chats/open/conv_1', false, 'warn', 'Ciao']);
  assert.equal(percorsoPannello('/conversazioni'), 'chats/open');
});

test('avviso stato del server (OPS-10): interruttore dalla fonte «salute», campanella verso Impostazioni › Dati', async () => {
  const con = attiva => negozioDaServer(NEGOZIO, [...FONTI, { id: 'salute', attiva }], localiDa()).alerts.health;
  assert.deepEqual([con(false), con(true)], [false, true]);
  assert.equal(negozioDaServer(NEGOZIO, FONTI, localiDa({ alerts: { health: false } })).alerts.health, false, 'server senza la fonte: vale il browser');
  azzeraLocali();
  const fonti = [...FONTI, { id: 'salute', attiva: true }];
  const { api, chiamate } = finta(path => (path === '/api/m/avvisi/preferenze' ? { fonti } : { negozio: NEGOZIO }));
  const prima = negozioDaServer(NEGOZIO, fonti, localiDa());
  await impostazioni.aggiorna(prima, { ...prima, alerts: { ...prima.alerts, health: false } }, contesto(api));
  assert.deepEqual(chiamate.at(-1).body, { disattivate: ['modifiche', 'salute'] });
  const a = avvisoDaServer({ chiave: 'salute:spazio:C::sotto:5', titolo: 'Low disk space on C:', dettaglio: '3.2 GB free of 476.9 GB · threshold 5 GB', a: '/impostazioni/dati', quando: null, gravita: 'attesa', letto: false }, 7000);
  assert.deepEqual([a.icon, a.href, a.tone, a.t], ['alert', 'settings/data', 'warn', 7000]);
  assert.equal(percorsoPannello('/impostazioni/dati'), 'settings/data');
  assert.equal(percorsoPannello('/impostazioni/negozio'), undefined, 'solo la pagina dei dati');
});
