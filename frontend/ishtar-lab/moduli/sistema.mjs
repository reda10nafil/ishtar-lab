// Moduli di sistema del pannello ↔ API Ishtar Lab: impostazioni, team, avvisi, registro, assistenza, app, collezioni.
// Le traduzioni sono funzioni pure (verifiche/moduli-sistema.test.mjs); gli adattatori seguono il contratto di motore.mjs.
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-dati.mjs. Restano come sono i
// valori scritti nello stato e confrontati da logica o test («Team member», «No role», «Invited», «Free», argomenti…).
import { unitoNome, ms, campiCambiati, NonSupportato, RIMANDA } from './motore.mjs';
import { t } from '../lingua/lingua.mjs';
import { giornalieroDa } from './obiettivo.mjs';

const P = '/api/m';
const testo = v => String(v ?? '').trim();
const seg = id => encodeURIComponent(String(id));
const conMaiuscola = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
const conMinuscola = s => (s ? s[0].toLowerCase() + s.slice(1) : s);

/* ───────────── Impostazioni (stato.settings, oggetto) ───────────── */

// Campi del pannello senza corrispettivo nelle API: restano quelli del browser e non si salvano.
const LOCALI = ['announcement', 'freeShip', 'flat', 'express', 'localPickup', 'themeAccent'];
const AVVISI_LOCALI = ['orders', 'returns', 'digest'];
const LOCALI_NEUTRI = { announcement: '', freeShip: 0, flat: 0, express: 0, localPickup: false, themeAccent: 'rose' };
const CAMPI_NEGOZIO = ['store', 'legalName', 'email', 'phone', 'address', 'vatNo', 'currency', 'timeZone', 'vat', 'goal', 'goalMonth'];
// Avvisi del pannello che nel database sono fonti della campanella: chiave nello stato → id della fonte.
const AVVISI_SERVER = { stock: 'scorte', chats: 'chat', reviews: 'recensioni', health: 'salute' };

// Indirizzo strutturato delle API ↔ riga unica del pannello: «via, CAP città, provincia, paese».
export function indirizzoTesto(ind = {}) {
  return [ind.via, [ind.cap, ind.citta].map(testo).filter(Boolean).join(' '), ind.provincia, ind.paese]
    .map(testo).filter(Boolean).join(', ');
}
export function indirizzoStrutturato(riga) {
  const parti = String(riga ?? '').split(',').map(testo).filter(Boolean);
  const ind = { via: parti[0] || '', cap: '', citta: '', provincia: '', paese: '' };
  const resto = parti.slice(1);
  if (resto.length) {
    const primo = resto.shift();
    const conCap = /^(\d{4,6})(?:\s+(.+))?$/.exec(primo);
    if (conCap) { ind.cap = conCap[1]; ind.citta = conCap[2] || ''; } else ind.citta = primo;
  }
  if (resto.length === 1) ind.paese = resto[0];
  else if (resto.length > 1) { ind.paese = resto.pop(); ind.provincia = resto.join(', '); }
  return ind;
}

// Campi solo-browser presi dalle impostazioni attuali del pannello (o neutri se mancano).
export function localiDa(settings = {}) {
  const s = settings || {};
  const fuori = {};
  for (const k of LOCALI) fuori[k] = s[k] ?? LOCALI_NEUTRI[k];
  fuori.alerts = {};
  for (const k of [...Object.keys(AVVISI_SERVER), ...AVVISI_LOCALI]) fuori.alerts[k] = s.alerts?.[k] ?? true;
  return fuori;
}

export function negozioDaServer(negozio = {}, fonti, locali = localiDa()) {
  // Senza la fonte (server vecchio o preferenze non lette) resta il valore di questo browser.
  const avviso = k => { const f = (fonti || []).find(x => x.id === AVVISI_SERVER[k]); return f ? !!f.attiva : !!locali.alerts[k]; };
  return {
    store: negozio.nome ?? '',
    legalName: negozio.ragione_sociale ?? '',
    email: negozio.email ?? '',
    phone: negozio.telefono ?? '',
    address: indirizzoTesto(negozio.indirizzo),
    currency: negozio.valuta || 'EUR',
    timeZone: negozio.fuso ?? '',
    vat: !!negozio.prezzi_con_iva,
    vatNo: negozio.partita_iva ?? '',
    // Solo quello del database, 0 se non c'è (T13, 23/12/2026): il valore nel browser è quello di fabbrica della demo (1.600 €),
    // perché un obiettivo salvato con «Dati reali» finisce nel database. Si imposta quello del mese (T16): il giorno si
    // ricava da lì; `obiettivo_giornaliero` vale solo se il mese non c'è (negozi impostati prima).
    goalMonth: Number(negozio.obiettivo_mensile) || 0,
    goal: Number(negozio.obiettivo_mensile) > 0 ? giornalieroDa(negozio.obiettivo_mensile, Date.now()) : Number(negozio.obiettivo_giornaliero) || 0,
    announcement: locali.announcement,
    alerts: {
      orders: !!locali.alerts.orders,
      stock: avviso('stock'),
      chats: avviso('chats'),
      returns: !!locali.alerts.returns,
      reviews: avviso('reviews'),
      health: avviso('health'), // stato del server (OPS-10): la fonte «salute», per ogni account
      digest: !!locali.alerts.digest,
    },
    freeShip: locali.freeShip,
    flat: locali.flat,
    express: locali.express,
    localPickup: locali.localPickup,
    themeAccent: locali.themeAccent,
  };
}

// Corpo completo per POST impostazioni/negozio: si parte dai dati freschi del server e si cambiano solo i campi toccati.
export function negozioVersoServer(server, prima, dopo) {
  const c = new Set(campiCambiati(prima, dopo));
  const positivo = v => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : null);
  // Un obiettivo solo nel database: se c'è quello del mese il giorno resta vuoto (si ricava dal mese, vedi obiettivo.mjs).
  const toccato = c.has('goal') || c.has('goalMonth'), mese = positivo(dopo.goalMonth);
  return {
    nome: c.has('store') ? testo(dopo.store) : server.nome,
    email: c.has('email') ? testo(dopo.email) : server.email ?? '',
    telefono: c.has('phone') ? testo(dopo.phone) : server.telefono ?? '',
    indirizzo: c.has('address') ? indirizzoStrutturato(dopo.address) : { ...indirizzoStrutturato(''), ...server.indirizzo },
    partita_iva: c.has('vatNo') ? testo(dopo.vatNo) : server.partita_iva ?? '',
    valuta: c.has('currency') ? String(dopo.currency || 'EUR').toUpperCase() : server.valuta,
    ragione_sociale: c.has('legalName') ? testo(dopo.legalName) : server.ragione_sociale ?? '',
    fuso: (c.has('timeZone') && testo(dopo.timeZone)) || server.fuso,
    prezzi_con_iva: c.has('vat') ? !!dopo.vat : !!server.prezzi_con_iva,
    obiettivo_giornaliero: !toccato ? server.obiettivo_giornaliero ?? null : mese ? null : positivo(dopo.goal),
    obiettivo_mensile: toccato ? mese : server.obiettivo_mensile ?? null,
  };
}

// POST avvisi/preferenze sostituisce l'elenco intero: cambiano solo le fonti in `scelte` ({scorte: true, chat: false}),
// le altre restano come sono. Una fonte che il server non ha non si invia: la rifiuterebbe.
export const disattivateCon = (fonti = [], scelte = {}) => fonti.filter(f => !(scelte[f.id] ?? f.attiva)).map(f => f.id);

function localiDalBrowser() {
  try { return localiDa(JSON.parse(globalThis.localStorage?.getItem('lumelle:data') || 'null')?.settings); }
  catch { return localiDa(); }
}
let locali = null;   // ultimi valori solo-browser: sopravvivono alla rilettura dal server
// Ultime preferenze degli avvisi lette dal server. Se la lettura non riesce valgono queste, non quelle appena volute: un avviso non
// salvato sembrava salvato, e la modifica usciva da quelle in attesa.
let fontiLette = null;
export const azzeraLocali = () => { locali = null; fontiLette = null; };

export const impostazioni = {
  chiave: 'settings',
  tipo: 'oggetto',
  gruppo: 'impostazioni',
  etichetta: t('impostazioni'),
  // Alcuni campi stanno solo in questo browser: un salvataggio senza scritture sul server è riuscito lo stesso (moduli.js, invia).
  nelBrowser: true,
  aVoci: ['alerts'],
  rileggi: ['notices'],
  async carica(api) {
    // Finché le preferenze degli avvisi non si sono mai lette le impostazioni non sono lette: al loro posto c'era il valore del browser, e
    // un avviso spento e non ancora salvato passava per già arrivato (30/12/2026). Dopo valgono le ultime lette.
    const [imp, pref] = await Promise.all([api(`${P}/impostazioni`), api(`${P}/avvisi/preferenze`).catch(e => { if (!fontiLette) throw e; return null; })]);
    if (!locali) locali = localiDalBrowser();
    if (pref) fontiLette = pref.fonti;
    return negozioDaServer(imp.negozio, fontiLette, locali);
  },
  async aggiorna(prima, dopo, { api, avviso }) {
    locali = localiDa(dopo);
    const cambiati = campiCambiati(prima, dopo);
    if (cambiati.some(k => CAMPI_NEGOZIO.includes(k))) {
      const { negozio } = await api(`${P}/impostazioni`);
      await api(`${P}/impostazioni/negozio`, 'POST', negozioVersoServer(negozio, prima, dopo));
    }
    const toccati = Object.keys(AVVISI_SERVER).filter(k => !!prima.alerts?.[k] !== !!dopo.alerts?.[k]);
    if (toccati.length) {
      const { fonti } = await api(`${P}/avvisi/preferenze`);
      const scelte = Object.fromEntries(toccati.map(k => [AVVISI_SERVER[k], !!dopo.alerts?.[k]]));
      await api(`${P}/avvisi/preferenze`, 'POST', { disattivate: disattivateCon(fonti, scelte) });
      fontiLette = (fonti || []).map(f => (f.id in scelte ? { ...f, attiva: scelte[f.id] } : f));
    }
    const soloBrowser = [
      ...cambiati.filter(k => LOCALI.includes(k)),
      ...AVVISI_LOCALI.filter(k => !!prima.alerts?.[k] !== !!dopo.alerts?.[k]).map(k => `alerts.${k}`),
    ];
    if (soloBrowser.length) avviso(t('Salvato solo in questo browser ({campi}): il database non ha questi campi.', { campi: soloBrowser.join(', ') }));
  },
};

/* ───────────── Team (stato.staff) ───────────── */

export const ID_PROPRIETARIO = 'noor';   // il kit cerca l'utente collegato con questo id
const RUOLO_INVITO = 'Invited';
// 6 ruoli delle API ↔ 4 livelli del pannello: la conversione perde informazioni (vedi rapporto).
export const ACCESSO_DA_RUOLO = { proprietario: 'Owner', catalogo: 'Admin', ordini: 'Staff', marketing: 'Staff', contabilita: 'Limited', lettura: 'Limited' };
export const RUOLO_DA_ACCESSO = { Admin: 'catalogo', Staff: 'ordini', Limited: 'lettura' };

const nomeDa = (email, nome, cognome) => unitoNome(nome, cognome) || testo(email).split('@')[0] || 'Team member';
export const idStaff = (idUtente, io) => (idUtente && idUtente === io ? ID_PROPRIETARIO : idUtente);

// Nome del proprietario già usato nel pannello (copia dei dati demo): vale finché nel database il nome è vuoto.
const nomeProprietarioLocale = () => {
  try { return JSON.parse(globalThis.localStorage?.getItem('ishtar:snapshot-demo') || '{}').staff?.find(x => x.id === ID_PROPRIETARIO)?.name || ''; }
  catch { return ''; }
};

export function staffDaServer(team = {}, nomeLocale = nomeProprietarioLocale()) {
  const etichette = new Map((team.ruoli || []).map(r => [r.id, r.etichetta]));
  const utenti = [...(team.collaboratori || [])].sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  const io = utenti.find(u => u.id === team.io);
  if (!io) throw new Error(t('utente collegato non trovato nel team'));
  const persona = (u, i) => ({
    id: idStaff(u.id, team.io),
    name: u.id === team.io && !unitoNome(u.first_name, u.last_name) && nomeLocale ? nomeLocale : nomeDa(u.email, u.first_name, u.last_name),
    role: etichette.get(u.ruolo) || (u.ruolo ? conMaiuscola(u.ruolo) : 'No role'),
    email: u.email ?? '',
    access: u.id === team.io ? 'Owner' : ACCESSO_DA_RUOLO[u.ruolo] || 'Limited',
    active: true,
    hue: u.id === team.io ? 1 : (i % 5) + 2,
  });
  const altri = utenti.filter(u => u !== io);
  return [
    persona(io, 0),
    ...altri.map((u, i) => persona(u, i)),
    ...(team.inviti || []).map((v, i) => ({
      id: v.id, name: nomeDa(v.email), role: RUOLO_INVITO, email: v.email ?? '',
      access: ACCESSO_DA_RUOLO[v.ruolo] || 'Limited', active: true, hue: ((altri.length + i) % 5) + 2,
    })),
  ];
}

export const staffVersoServer = x => ({ email: testo(x.email).toLowerCase(), ruolo: RUOLO_DA_ACCESSO[x.access] || null });

const eProprietario = x => x.id === ID_PROPRIETARIO || x.access === 'Owner';
const eInvito = (x, idDb) => x.role === RUOLO_INVITO || /^invite_/.test(String(idDb));

export const team = {
  chiave: 'staff',
  gruppo: 'team',
  etichetta: t('team'),
  async carica(api) {
    return staffDaServer(await api(`${P}/team`));
  },
  // Un invito vero parte solo da qui: email e ruolo, il nome scritto nel pannello non si salva.
  async crea(x, { api }) {
    const corpo = staffVersoServer(x);
    if (!corpo.ruolo) throw new NonSupportato(t('Il ruolo di proprietario non si assegna con un invito.'));
    return (await api(`${P}/team`, 'POST', corpo)).invito.id;
  },
  async aggiorna(prima, dopo, { api, idServer }) {
    const cambiati = campiCambiati(prima, dopo).filter(k => !['role', 'hue'].includes(k));
    if (!cambiati.length) return;
    if (eProprietario(prima)) throw new NonSupportato(t('Il profilo del proprietario non si modifica dal pannello.'));
    const idDb = idServer ? idServer(prima.id) : prima.id;
    if (cambiati.includes('access')) {
      if (eInvito(prima, idDb)) throw new NonSupportato(t('Il ruolo di un invito non si cambia: annulla l\'invito e invia di nuovo.'));
      const ruolo = RUOLO_DA_ACCESSO[dopo.access];
      if (!ruolo) throw new NonSupportato(t('Il ruolo di proprietario non si assegna dal pannello.'));
      await api(`${P}/team/${seg(idDb)}`, 'POST', { ruolo });
    }
    if (cambiati.includes('active')) throw new NonSupportato(t('Gli accessi non si sospendono nei dati reali: si può solo rimuovere la persona dal team.'));
    if (cambiati.some(k => k !== 'access')) throw new NonSupportato(t('Nome ed email di un collaboratore non si modificano dal pannello.'));
  },
  async elimina(x, { api, idServer }) {
    if (eProprietario(x)) throw new NonSupportato(t('Il proprietario non si rimuove dal team.'));
    const idDb = idServer ? idServer(x.id) : x.id;
    await api(eInvito(x, idDb) ? `${P}/team/inviti/${seg(idDb)}` : `${P}/team/${seg(idDb)}`, 'DELETE');
  },
};

/* ───────────── Avvisi (stato.notices) ───────────── */

const TONI = { errore: 'bad', attesa: 'warn', info: 'info' };
const ICONE_AVVISO = { scorta: 'box', richiesta: 'help', prodotto: 'tag', modifica: 'edit', connettore: 'puzzle', chat: 'chat', recensione: 'star', correzione: 'edit', rifiuto: 'alert', salute: 'alert' };
// Le pagine della console (campo «a») diventano pagine del pannello; il router manda le sconosciute alla home.
export function percorsoPannello(a) {
  const p = String(a ?? '');
  if (p.startsWith('/magazzino')) return 'products/inventory';
  if (p.startsWith('/assistenza')) return 'help';
  if (p.startsWith('/revisione') || p.startsWith('/prodotti')) return 'products/catalogue';
  if (p.startsWith('/connettori')) return 'apps';
  if (p.startsWith('/conversazioni')) return ['chats/open', ...p.split('/').slice(2, 3)].join('/');
  if (p.startsWith('/recensioni')) return 'customers/reviews';
  if (p.startsWith('/ordini')) return 'orders';
  if (p.startsWith('/impostazioni/dati')) return 'settings/data'; // stato del server (OPS-10)
  return undefined;
}

export function avvisoDaServer(a, adesso = Date.now()) {
  const href = percorsoPannello(a.a);
  return {
    id: a.chiave,
    t: ms(a.quando) ?? adesso,   // le scorte basse non hanno data: valgono al momento della lettura
    tone: TONI[a.gravita] || 'info',
    icon: ICONE_AVVISO[String(a.chiave).split(':')[0]] || 'bell',
    title: a.titolo ?? '',
    body: a.dettaglio ?? '',
    read: !!a.letto,
    ...(href ? { href } : {}),
  };
}

// «Segna tutto come letto» cambia decine di avvisi: alla prima modifica si inviano tutte le chiavi in un'unica richiesta, e le
// altre dello stesso giro di salvataggio (stesso `ctx`) ne aspettano l'esito. Prima, dalla seconda in poi, risultavano salvate
// anche se la richiesta non era riuscita, e l'avviso contava modifiche che il database non aveva.
const invii = new WeakMap();
export function chiaviDaSegnare(statoAvvisi = [], serverAvvisi = [], id) {
  const prima = new Map(serverAvvisi.map(n => [String(n.id), n]));
  const chiavi = statoAvvisi.filter(n => n.read && prima.get(String(n.id))?.read === false).map(n => String(n.id));
  if (id !== undefined && !chiavi.includes(String(id))) chiavi.push(String(id));
  return chiavi;
}

export const avvisi = {
  chiave: 'notices',
  gruppo: 'avvisi',
  etichetta: t('avvisi'),
  // S02 dei salvataggi (consulente, 27/12/2026): fuori dalle modifiche in attesa. Se il server non risponde gli avvisi tornano
  // da leggere, che è già ciò che dice il database: dodici righe da inviare una per una non servirebbero a nessuno.
  fuoriDiario: true,
  async carica(api) {
    const d = await api(`${P}/avvisi`);
    const adesso = Date.now();
    return (d.avvisi || []).map(a => avvisoDaServer(a, adesso));
  },
  async crea() { return null; },   // gli avvisi li genera il server
  async aggiorna(prima, dopo, ctx) {
    const { api, stato, server } = ctx, cambiati = campiCambiati(prima, dopo);
    if (cambiati.includes('read')) {
      if (!dopo.read) throw new NonSupportato(t('Un avviso già letto non torna da leggere nei dati reali.'));
      let invio = invii.get(ctx);
      if (!invio?.chiavi.includes(String(dopo.id))) {
        const chiavi = chiaviDaSegnare(stato?.notices, server?.get?.('notices'), dopo.id);
        invio = { chiavi, fatto: (async () => { for (let i = 0; i < chiavi.length; i += 1000) await api(`${P}/avvisi/letti`, 'POST', { chiavi: chiavi.slice(i, i + 1000) }); })() };
        invii.set(ctx, invio);
      }
      await invio.fatto;
    }
    if (cambiati.some(k => k !== 'read')) throw new NonSupportato(t('Gli avvisi si possono solo segnare come letti.'));
  },
  async elimina() { throw new NonSupportato(t('Gli avvisi non si eliminano: spariscono quando il problema è risolto.')); },
};

/* ───────────── Registro attività (stato.log, sola lettura) ───────────── */

const ICONE_VOCE = [
  [/^(denied|failed)/i, 'alert'], [/delet|removed|cancelled|voided/i, 'trash'], [/team|invit/i, 'userPlus'],
  [/customer/i, 'users'], [/till/i, 'store'], [/stockist|deal|wholesale/i, 'truck'], [/help request/i, 'help'],
  [/notification|alert/i, 'bell'], [/order|fulfil|draft/i, 'receipt'], [/return|refund/i, 'undo'],
  [/product|collection|stock|inventory/i, 'tag'], [/discount|promo/i, 'percent'], [/gift/i, 'gift'],
  [/connector|app /i, 'puzzle'], [/campaign|automation|marketing/i, 'megaphone'], [/setting|shipping|store/i, 'gear'],
];
export const iconaVoce = azione => ICONE_VOCE.find(([r]) => r.test(String(azione)))?.[1] || 'edit';

// Email del registro → id dello staff del pannello («noor» per l'utente collegato).
export function staffPerEmail(team = {}) {
  const m = new Map();
  for (const u of team.collaboratori || []) if (u.email) m.set(String(u.email).toLowerCase(), idStaff(u.id, team.io));
  return m;
}

export function voceDaServer(v, perEmail = new Map()) {
  const azione = conMinuscola(testo(v.azione) || 'change');
  return {
    id: v.id,
    t: ms(v.quando),
    who: perEmail.get(String(v.chi ?? '').toLowerCase()) ?? v.chi ?? '',
    what: v.azienda ? `${azione} (${v.azienda})` : azione,
    icon: iconaVoce(v.azione),
    fatto: true, // il testo dice cosa è successo, non «chi ha fatto cosa»: la Dashboard mette la persona nella riga piccola
    esito: Number(v.esito) || 0, // codice HTTP registrato: da 400 in su la riga dice come rimediare (moduli/attivita.mjs)
    rif: testo(v.riferimento), // numero, SKU, codice o nome dell'oggetto toccato; mai l'id del server
  };
}

export const registro = {
  chiave: 'log',
  gruppo: 'registro',
  etichetta: t('registro attività'),
  // S02 dei salvataggi: i passi del registro non scrivono mai sul server, quindi non entrano fra le modifiche in attesa.
  nonScrive: true,
  async carica(api) {
    const [d, squadra] = await Promise.all([api(`${P}/registro`), api(`${P}/team`).catch(() => null)]);
    const perEmail = staffPerEmail(squadra || {});
    return (d.voci || []).map(v => voceDaServer(v, perEmail));
  },
  // Le pagine aggiungono una voce a ogni azione: il server registra già le scritture, qui non si salva nulla.
  async crea() { return null; },
  async aggiorna() {},
  async elimina() {},
};

/* ───────────── Assistenza (stato.tickets) ───────────── */

const ARGOMENTI = { prodotti: 'Products', ordini: 'Orders', spedizioni: 'Shipping', magazzino: 'Stock', account: 'Account', altro: 'Something else' };
export const CATEGORIE = {
  Products: 'prodotti', Orders: 'ordini', Till: 'ordini', Wholesale: 'ordini', Shipping: 'spedizioni',
  Stock: 'magazzino', Billing: 'account', Account: 'account', 'Something else': 'altro',
};
const STATI_PANNELLO = { aperta: 'open', in_attesa: 'answered', chiusa: 'closed' };
const STATI_SERVER = { open: 'aperta', answered: 'in_attesa', closed: 'chiusa' };

export const richiestaDaServer = r => ({
  id: r.id,
  t: ms(r.aperta_il),
  subject: r.oggetto ?? '',
  body: '',   // l'elenco delle API non contiene i messaggi
  topic: ARGOMENTI[r.categoria] || 'Something else',
  status: STATI_PANNELLO[r.stato] || 'open',
});

export const richiestaVersoServer = x => ({
  oggetto: testo(x.subject),
  categoria: CATEGORIE[x.topic] || 'altro',
  testo: testo(x.body) || testo(x.subject),
});

export const assistenza = {
  chiave: 'tickets',
  gruppo: 'assistenza',
  etichetta: t('richieste di assistenza'),
  // Nasce aperta: chiusa prima che la richiesta parta, la chiusura segue come modifica.
  nasce: x => (x.status !== 'open' ? { status: 'open' } : {}),
  rileggi: ['notices'],
  async carica(api) {
    const d = await api(`${P}/assistenza/richieste?limit=100`);
    return (d.richieste || []).map(richiestaDaServer);
  },
  async crea(x, { api }) {
    return (await api(`${P}/assistenza/richieste`, 'POST', richiestaVersoServer(x))).richiesta.id;
  },
  async aggiorna(prima, dopo, { api }) {
    const cambiati = campiCambiati(prima, dopo);
    if (cambiati.includes('status')) {
      const stato = STATI_SERVER[dopo.status];
      if (!stato) throw new NonSupportato(t('Stato della richiesta non valido.'));
      await api(`${P}/assistenza/richieste/${seg(prima.id)}/stato`, 'POST', { stato });
    }
    if (cambiati.some(k => k !== 'status')) throw new NonSupportato(t('Oggetto, argomento e testo di una richiesta inviata non si modificano.'));
  },
  async elimina(x, { api }) {
    await api(`${P}/assistenza/richieste/${seg(x.id)}`, 'DELETE');
  },
};

/* ───────────── App (stato.apps) ───────────── */

const ICONE_APP = { scissors: 'layers' };   // icona mancante nel kit
export const appDaServer = (a, i = 0) => ({
  id: a.id,
  name: a.nome ?? '',
  maker: a.fornitore ?? '',
  what: a.descrizione ?? '',
  icon: ICONE_APP[a.icona] || a.icona || 'puzzle',
  tint: (i % 6) + 1,
  installed: !!a.installata,
  on: !!a.attiva,
  price: a.prezzo_mese == null ? 'Free' : `€${a.prezzo_mese}/mo`,
  cat: conMaiuscola(a.categoria || 'other'),
  rating: Number(a.voto) || 0,
});

// Solo i flag cambiati: installare accende l'app, disinstallarla la spegne (regola delle API).
export function appVersoServer(prima, dopo) {
  const corpo = {};
  if (!!prima.installed !== !!dopo.installed) corpo.installata = !!dopo.installed;
  if (!!prima.on !== !!dopo.on) corpo.attiva = !!dopo.on;
  return corpo;
}

export const app = {
  chiave: 'apps',
  gruppo: 'app',
  etichetta: t('app'),
  async carica(api) {
    const d = await api(`${P}/impostazioni/app`);
    return (d.app || []).map(appDaServer);
  },
  async crea() { throw new NonSupportato(t('Le app arrivano dal catalogo: si possono solo installare o spegnere.')); },
  async aggiorna(prima, dopo, { api }) {
    const corpo = appVersoServer(prima, dopo);
    if (Object.keys(corpo).length) await api(`${P}/impostazioni/app/${seg(prima.id)}`, 'POST', corpo);
    if (campiCambiati(prima, dopo).some(k => !['installed', 'on'].includes(k))) throw new NonSupportato(t('Delle app si salvano solo installazione e accensione.'));
  },
  async elimina() { throw new NonSupportato(t('Le app non si eliminano: si possono disinstallare.')); },
};

/* ───────────── Collezioni (stato.collections) ───────────── */
// Forma del pannello: {id, name, desc, products: [id prodotto], live}. Descrizione e visibilità stanno nei metadati della
// collezione; in Medusa un prodotto sta in una sola collezione: spuntarne uno già altrove viene rifiutato dal server.

export const collezioneDaServer = c => ({
  id: c.id,
  name: c.titolo ?? '',
  desc: c.descrizione ?? '',
  products: (c.prodotti || []).map(p => p.id),
  live: c.visibile !== false,
});

// IshtarRepairRefs sostituisce gli id assenti dal catalogo del pannello: quella differenza non è una modifica dell'utente.
export function soloRiparazione(prima = [], dopo = [], prodotti = []) {
  const presenti = new Set(prodotti.map(p => String(p.id)));
  return prima.length === dopo.length && prima.some((id, i) => id !== dopo[i])
    && prima.every((id, i) => id === dopo[i] || !presenti.has(String(id)));
}

const NOME_PREDEFINITO = 'New collection';
const CAMPI_COLLEZIONE = ['name', 'desc', 'live', 'products'];

export const collezioni = {
  chiave: 'collections',
  gruppo: 'collezioni',
  etichetta: t('collezioni'),
  aVoci: ['products'],
  async carica(api) {
    const d = await api(`${P}/catalogo/collezioni`);
    return (d.collezioni || []).map(collezioneDaServer);
  },
  // «New collection» la crea nascosta; la finestra di modifica si apre subito e i cambi arrivano come modifiche.
  async crea(x, { api }) {
    const corpo = { titolo: testo(x.name) || NOME_PREDEFINITO, descrizione: testo(x.desc) || null, visibile: !!x.live, prodotti: [...(x.products || [])] };
    return (await api(`${P}/catalogo/collezioni`, 'POST', corpo)).collezione.id;
  },
  // La finestra salva a ogni tasto: si mandano solo i campi cambiati. Un nome svuotato per riscriverlo non si invia.
  async aggiorna(prima, dopo, { api, stato }) {
    const cambiati = campiCambiati(prima, dopo);
    if (cambiati.length === 1 && cambiati[0] === 'products' && soloRiparazione(prima.products, dopo.products, stato?.products)) return;
    if (cambiati.some(k => !CAMPI_COLLEZIONE.includes(k))) throw new NonSupportato(t('Questa modifica della collezione non si può salvare nei dati reali.'));
    const corpo = {};
    if (cambiati.includes('name') && testo(dopo.name)) corpo.titolo = testo(dopo.name);
    if (cambiati.includes('desc')) corpo.descrizione = testo(dopo.desc) || null;
    if (cambiati.includes('live')) corpo.visibile = !!dopo.live;
    const prodotti = cambiati.includes('products') ? [...(dopo.products || [])] : null;
    if (!Object.keys(corpo).length && !prodotti) return RIMANDA;
    // Prima nome, descrizione e visibilità, poi i prodotti: un prodotto rifiutato (già in un'altra collezione) non fa
    // perdere il nome appena scritto.
    const percorso = `${P}/catalogo/collezioni/${seg(prima.id)}`;
    if (Object.keys(corpo).length) await api(percorso, 'POST', corpo);
    if (prodotti) {
      // La rotta sostituisce l'elenco intero: si rilegge, e ciò che è stato aggiunto o tolto altrove resta com'è lì (come fanno gli avvisi).
      const c = (await api(`${P}/catalogo/collezioni`)).collezioni?.find(x => x.id === prima.id), da = prima.products || [], suoi = c ? collezioneDaServer(c).products : da;
      const altrove = suoi.filter(x => !da.includes(x) && !prodotti.includes(x));
      await api(percorso, 'POST', { prodotti: [...prodotti.filter(x => !da.includes(x) || suoi.includes(x)), ...altrove] });
    }
  },
  // La pagina non ha un comando per eliminare collezioni: se una sparisce è un errore dello stato e non si cancella
  // nulla. La rotta DELETE resta pronta per un pulsante futuro.
  async elimina() {
    throw new NonSupportato(t('Le collezioni non si eliminano da qui: nessuna è stata cancellata dal database.'));
  },
};

export default [impostazioni, team, avvisi, registro, assistenza, app, collezioni];
