// Che cosa legge il titolare di una modifica in attesa in «Origine dei dati» (S02 dei salvataggi, UX-10): titolo, campi, valori,
// stato e comandi (moduli/attese-vista.mjs). Decide da qui se inviarla o scartarla: niente numeri provvisori, niente codici,
// importi in euro. La finestra vera (fuoco, secondo clic, esito) è in attese-elenco.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vistaAttesa, mostraValore, fraseEsito, CAMPI_CATALOGO, TUTTE_LE_PAROLE } from '../frontend/ishtar-lab/moduli/attese-vista.mjs';
import { dizionari } from '../frontend/ishtar-lab/lingua/lingua.mjs';

const T = Date.UTC(2026, 11, 27, 10, 5);
const NOMI = { customers: { c1: 'Anna Prova' }, products: { p1: 'Tazza', p2: 'Piatto' }, orders: { o1: '#4121' }, stockists: { s1: 'Bottega Esempio' } };
const nomi = (k, id) => NOMI[k]?.[id] ?? null;
const attesa = (elenco, etichetta, x) => ({ chiave: 'a:f1:1', tipo: 'moduli', finestra: 'f1', elenco, etichetta, id: 'x1', nome: 'x1', operazione: 'aggiorna', campi: [], prima: null, dopo: null, stato: 'rifiutata', errore: { tipo: 'rifiuto', messaggio: 'No.' }, creata: 1, quando: T, ...x });
const vista = (r, x = {}) => vistaAttesa(r, { letto: true, nomi, ...x });
const campi = v => v.righe.map(r => [r.campo, r.tuo]);
const euro = s => `${s}\u00a0€`;

/* ───────────── Che cosa è ───────────── */

test('Un ordine da salvare si riconosce da cliente, articoli e importo, senza il numero che la pagina ha inventato', () => {
  const ordine = { id: '1043', n: 1043, t: T, channel: 'online', customer: 'c1', lines: [{ pid: 'p1', qty: 2, price: 10 }, { pid: 'p2', qty: 1, price: 5 }], discount: 3, shipping: 6.5, pay: 'pending', fulfil: 'unfulfilled', method: 'Standard delivery', events: [] };
  const v = vista(attesa('orders', 'ordini', { id: '1043', nome: '#1043', operazione: 'crea', dopo: ordine }));
  assert.equal(v.titolo, 'ordini · Anna Prova');
  assert.equal(v.cosa, 'Nuovo record');
  assert.equal(v.quando, '27 dic 2026, 11:05', 'l’ora del cambio nella pagina');
  assert.deepEqual(v.intestazioni, ['Campo', 'Valore']);
  assert.deepEqual(campi(v), [['canale', 'online'], ['cliente', 'Anna Prova'], ['articoli', '2 × Tazza, 1 × Piatto'], ['totale', euro('28,50')], ['pagamento', 'in sospeso'], ['modalità', 'Consegna standard']]);
  assert.ok(!JSON.stringify(v).includes('1043'), 'il numero può essere già di un altro ordine');
  // Al banco il cliente può non esserci; un articolo che non si trova più non diventa un codice.
  const banco = vista(attesa('orders', 'ordini', { operazione: 'crea', dopo: { ...ordine, channel: 'shop', customer: undefined, lines: [{ pid: 'px', qty: 1, price: 4 }], discount: 0, shipping: 0 } }));
  assert.equal(banco.titolo, 'ordini · Cliente al banco');
  assert.deepEqual(campi(banco).slice(0, 3), [['canale', 'cassa'], ['articoli', '1 voce'], ['totale', euro('4,00')]]);
});

test('Il numero vero resta quando si cambia o si annulla un ordine', () => {
  const prima = { id: 'o1', n: 4121, channel: 'online', customer: 'c1', lines: [{ pid: 'p1', qty: 1, price: 10 }], discount: 0, shipping: 0, pay: 'paid' };
  assert.equal(vista(attesa('orders', 'ordini', { id: 'o1', nome: '#4121', campi: ['fulfil'], prima: { ...prima, fulfil: 'unfulfilled' }, dopo: { ...prima, fulfil: 'packed' } })).titolo, 'ordini · #4121');
  const annullo = vista(attesa('orders', 'ordini', { id: 'o1', nome: '#4121', operazione: 'elimina', prima }));
  assert.deepEqual([annullo.titolo, annullo.cosa], ['ordini · #4121', 'Annullo'], 'un ordine non si elimina mai: si annulla');
  assert.deepEqual(campi(annullo).at(-2), ['totale', euro('10,00')]);
});

test('Resi, spese, fatture, carte regalo, richieste e trattative: chi, che cosa e quanto', () => {
  const nuova = (elenco, etichetta, dopo) => vista(attesa(elenco, etichetta, { id: dopo.id, nome: dopo.id, operazione: 'crea', dopo }));
  const reso = nuova('returns', 'resi', { id: 'R-nuovo-1', order: 'o1', pid: 'p1', qty: 1, reason: 'Taglia sbagliata', refund: 10, step: 0 });
  assert.equal(reso.titolo, 'resi · ordine #4121');
  assert.deepEqual(campi(reso), [['ordine', '#4121'], ['articolo', 'Tazza'], ['quantità', '1'], ['motivo', 'Taglia sbagliata'], ['rimborso', euro('10,00')]]);
  const spesa = nuova('expenses', 'spese', { id: 'exp-1', date: '2026-12-20', supplier: 'Tipografia Esempio', category: 'imballaggi', amount: 1240.5, vat: null, receipt: '', note: '' });
  assert.equal(spesa.titolo, 'spese · Tipografia Esempio');
  assert.deepEqual(campi(spesa), [['fornitore', 'Tipografia Esempio'], ['importo', euro('1.240,50')], ['categoria', 'Imballaggi'], ['data', '20 dic 2026']]);
  const fattura = nuova('invoices', 'fatture', { id: 'inv-1', status: 'draft', stockist: 's1', to: { nome: 'Bottega Esempio', indirizzo: 'Via di Prova 1' }, lines: [{ desc: 'Tazze', qty: 10, price: 8 }], total: 80, due: '2027-01-26' });
  assert.equal(fattura.titolo, 'fatture · Bottega Esempio');
  assert.deepEqual(campi(fattura), [['destinatario', 'Bottega Esempio'], ['articoli', '10 × Tazze'], ['totale', euro('80,00')], ['scadenza del pagamento', '26 gen 2027']]);
  assert.equal(nuova('invoices', 'fatture', { id: 'inv-2', stockist: 's1', lines: [], total: 0 }).titolo, 'fatture · Bottega Esempio');
  const carta = nuova('giftcards', 'carte regalo', { id: 'g1', last4: 'K7Q2', initial: 50, balance: 50, customer: 'c1', active: true });
  assert.equal(carta.titolo, 'carte regalo · Anna Prova', 'il codice inventato dalla pagina non è quello che riceverà');
  assert.deepEqual(campi(carta), [['importo', euro('50,00')], ['cliente', 'Anna Prova'], ['saldo', euro('50,00')]]);
  const richiesta = nuova('tickets', 'assistenza', { id: 'T-1043', subject: 'Etichetta storta', body: 'Come si cambia?', topic: 'Orders', status: 'open' });
  assert.equal(richiesta.titolo, 'assistenza · Etichetta storta');
  assert.ok(!JSON.stringify(richiesta).includes('T-1043'));
  const trattativa = nuova('deals', 'trattative', { id: 'd1', stockist: 's1', stage: 1, title: 'Primavera', units: 0, value: 900 });
  assert.deepEqual(campi(trattativa), [['titolo', 'Primavera'], ['rivenditore', 'Bottega Esempio'], ['valore', euro('900,00')], ['fase', 'campioni inviati']]);
  // Un record senza nome non mostra il codice provvisorio.
  assert.equal(nuova('drafts', 'bozze', { id: 'b1766', lines: [] }).titolo, 'bozze');
});

test('Un’eliminazione mostra che cosa si toglie; se intanto è cambiata, che cosa è cambiato', () => {
  const anna = { id: 'c1', name: 'Anna Prova', email: 'anna@prova.test', phone: '', city: 'Udine', note: '', tags: [] };
  const r = attesa('customers', 'clienti', { id: 'c1', nome: 'Anna Prova', operazione: 'elimina', prima: anna });
  const v = vista(r, { riga: anna });
  assert.equal(v.cosa, 'Eliminazione');
  assert.deepEqual(campi(v), [['nome', 'Anna Prova'], ['email', 'anna@prova.test'], ['città', 'Udine']], 'i campi vuoti si saltano');
  const c = vista({ ...r, stato: 'in-conflitto', errore: { tipo: 'conflitto' } }, { riga: { ...anna, note: 'cliente storica', visite: 3 }, derivati: ['visite'] });
  assert.deepEqual(c.intestazioni, ['Campo', 'Com’era', 'Nel database']);
  assert.deepEqual(c.righe, [{ campo: 'nota', tuo: '(vuoto)', database: 'cliente storica' }], 'solo ciò che è cambiato, senza i campi calcolati');
  assert.deepEqual(c.azioni, ['forza', 'scarta']);
});

/* ───────────── I valori ───────────── */

test('Degli avvisi del negozio si leggono solo quelli cambiati', () => {
  const alerts = { orders: true, stock: true, chats: true, returns: true, reviews: true, health: true, digest: true };
  const r = attesa('settings', 'impostazioni', { id: '', nome: '', campi: ['alerts'], prima: { alerts }, dopo: { alerts: { ...alerts, health: false } } });
  assert.deepEqual(vista(r, { riga: { alerts } }).righe, [{ campo: 'avvisi', tuo: 'stato del server: no', database: 'stato del server: sì' }]);
  // Se il database ne ha cambiato un altro, «Invia» non lo tocca: si legge solo il proprio. In un campo che vale tutto intero si vedono
  // tutti e due, perché inviando cambierebbero tutti e due.
  const altrove = { riga: { alerts: { ...alerts, chats: false } } };
  assert.deepEqual(vista(r, { ...altrove, aVoci: ['alerts'] }).righe, [{ campo: 'avvisi', tuo: 'stato del server: no', database: 'stato del server: sì' }]);
  assert.deepEqual(vista(r, altrove).righe, [{ campo: 'avvisi', tuo: 'conversazioni: sì, stato del server: no', database: 'conversazioni: no, stato del server: sì' }]);
  assert.equal(vista(r, { riga: { alerts } }).titolo, 'impostazioni');
});

test('Di una collezione lunga si legge quali prodotti cambiano, non due elenchi tagliati uguali', () => {
  const ids = Array.from({ length: 9 }, (_, i) => `p${i + 1}`), otto = ids.slice(0, 8);
  const r = (prima, dopo) => attesa('collections', 'collezioni', { nome: 'Inverno', campi: ['products'], prima: { products: prima }, dopo: { products: dopo } });
  const celle = (x, products) => { const { tuo, database } = vista(x, { riga: { products }, aVoci: ['products'], nomi: (k, id) => `Abito in lino ${id}` }).righe[0]; return [tuo, database]; };
  assert.deepEqual(celle(r(otto, ids), otto), ['9 voci; solo qui: Abito in lino p9', '8 voci']);
  assert.deepEqual(celle(r(ids, otto), ids), ['8 voci', '9 voci; solo qui: Abito in lino p9']);
  // Intanto il database ne ha uno in più: resta anche dopo «Invia», quindi non è una differenza.
  assert.deepEqual(celle(r(otto, ids), [...otto, 'p10']), ['10 voci; solo qui: Abito in lino p9', '9 voci']);
  assert.deepEqual(celle(r(otto, [...ids.slice(0, 6), 'p8', 'p7']), otto), ['8 voci, in un altro ordine', '8 voci']);
  assert.deepEqual(celle(r(['p1', 'p2'], ['p1', 'p2', 'p3']), ['p1', 'p2']), ['Abito in lino p1, Abito in lino p2, Abito in lino p3', 'Abito in lino p1, Abito in lino p2'], 'un elenco corto si legge per intero');
});

test('Due prodotti con lo stesso nome: tolto uno e messo l’altro non si legge come un riordino', () => {
  const r = attesa('collections', 'collezioni', { nome: 'Inverno', campi: ['products'], prima: { products: ['p2', 'p1'] }, dopo: { products: ['p2', 'p3'] } });
  for (const nomi of [{ p1: 'Abito in lino', p2: 'Gonna', p3: 'Abito in lino' }, {}]) {
    const [riga] = vista(r, { riga: { products: ['p2', 'p1'] }, aVoci: ['products'], nomi: (k, id) => nomi[id] ?? null }).righe;
    assert.doesNotMatch(riga.tuo, /altro ordine/);
    assert.match(riga.tuo, /solo qui/);
  }
});

test('Una voce partita e poi rimessa com’era si legge nella riga: è l’ultima scelta', () => {
  const alerts = { stock: true, reviews: true, chats: true };
  const r = attesa('settings', 'impostazioni', { id: '', nome: '', campi: ['alerts'], prima: { alerts }, dopo: { alerts: { ...alerts, reviews: false } }, inviato: { alerts: { ...alerts, stock: false } } });
  assert.deepEqual(vista(r, { riga: { alerts: { ...alerts, stock: false } }, aVoci: ['alerts'] }).righe, [{ campo: 'avvisi', tuo: 'scorte: sì, recensioni: no', database: 'scorte: no, recensioni: sì' }]);
});

test('Le parole dipendono dall’elenco e gli importi sono in euro', () => {
  const v = (elenco, campo, valore, riga) => mostraValore(valore, campo, { elenco, riga, nomi });
  assert.equal(v('campaigns', 'status', 'live'), 'in invio');
  assert.equal(v('pages', 'status', 'live'), 'pubblicata');
  assert.equal(v('reviews', 'status', 'pending'), 'da approvare');
  assert.equal(v('orders', 'pay', 'pending'), 'in sospeso');
  assert.equal(v('returns', 'step', 2), 'ricevuto');
  assert.equal(v('deals', 'stage', 0), 'richiesta');
  assert.equal(v('deals', 'stage', 9), '9');
  assert.equal(v('discounts', 'value', 15, { kind: 'percent' }), '15%');
  assert.equal(v('discounts', 'value', 15, { kind: 'amount' }), euro('15,00'));
  assert.equal(v('settings', 'goalMonth', 4000), euro('4.000,00'));
  assert.equal(v('staff', 'access', 'Limited'), 'Limitato');
  assert.equal(v('orders', 'customer', 'c9'), 'c9', 'un cliente che non si trova più: almeno il suo codice');
  assert.equal(v('collections', 'products', ['p1', 'p2']), 'Tazza, Piatto');
});

test('Date, numeri, elenchi e oggetti si leggono senza codici', () => {
  assert.equal(mostraValore(''), '(vuoto)');
  assert.equal(mostraValore([], 'tags'), '(vuoto)');
  assert.equal(mostraValore(true), 'sì');
  assert.equal(mostraValore(['a', 'b']), 'a, b');
  assert.equal(mostraValore('x'.repeat(100)).length, 80);
  assert.equal(mostraValore('paid', 'pay'), 'pagato');
  assert.equal(mostraValore('paid', 'note'), 'paid', 'una nota resta com’è scritta');
  assert.equal(mostraValore(['Wholesale', 'Amici'], 'tags'), 'ingrosso, Amici');
  assert.equal(mostraValore('constructor', 'pay'), 'constructor');
  assert.equal(mostraValore(Date.UTC(2026, 11, 24, 11), 'starts'), '24 dic 2026, 12:00');
  assert.equal(mostraValore('2026-12-31', 'due'), '31 dic 2026');
  assert.equal(mostraValore(12.5, 'uses'), '12,5');
  assert.equal(mostraValore(0, 'uses'), '0');
  assert.equal(mostraValore([{ t: 1 }, { t: 2 }], 'events'), '2 voci');
  assert.equal(mostraValore([{ pid: 'p1', qty: 1 }], 'lines'), '1 voce');
  assert.equal(mostraValore(['prod_1', 'prod_2'], 'products'), '2 voci');
  assert.equal(mostraValore({ name: 'Anna', live: true }), 'nome: Anna, visibile: sì');
});

test('Due valori diversi non si leggono mai uguali', () => {
  const lunga = 'Preferisce essere chiamata dopo le 18, paga in contanti, taglia 44 di giacca e 46 di pantalone.';
  const r = attesa('customers', 'clienti', { campi: ['note'], prima: { note: lunga }, dopo: { note: `${lunga} NON spedire prima di gennaio.` } });
  const [x] = vista(r, { riga: { note: `${lunga} Ha pagato.` } }).righe;
  assert.match(x.tuo, /^….*NON spedire/); assert.match(x.database, /^….*Ha pagato\.$/);
  // Righe di una fattura col solo prezzo cambiato.
  const righe = price => ({ lines: [{ desc: 'Gonne', qty: 3, price }] });
  const f = vista(attesa('invoices', 'fatture', { campi: ['lines'], prima: righe(30), dopo: righe(29.99) }), { riga: righe(25) }).righe[0];
  assert.deepEqual([f.tuo, f.database], [`3 × Gonne (${euro('29,99')})`, `3 × Gonne (${euro('25,00')})`]);
});

test('Di tanti campi cambiati si leggono prima quelli che il database ha di diverso', () => {
  const nomi8 = 'abcdefgh'.split(''), con = v => Object.fromEntries(nomi8.map(k => [k, v]));
  const v = vista(attesa('settings', 'impostazioni', { id: '', campi: nomi8, prima: con(1), dopo: con(2) }), { riga: { ...con(1), h: 9 } });
  assert.deepEqual([v.righe.length, v.righe[0].database], [6, '9']);
});

test('Spedizioni e soglie delle impostazioni: col loro nome, in euro', () => {
  const v = vista(attesa('settings', 'impostazioni', { id: '', campi: ['freeShip', 'flat', 'express'], prima: { freeShip: 0, flat: 0, express: 0 }, dopo: { freeShip: 80, flat: 7, express: 15 } }));
  assert.deepEqual(campi(v), [['spedizione gratuita oltre', euro('80,00')], ['consegna standard', euro('7,00')], ['consegna rapida', euro('15,00')]]);
});

test('Ogni campo e ogni parola hanno la voce inglese', () => {
  for (const v of [...TUTTE_LE_PAROLE, ...Object.values(CAMPI_CATALOGO)]) assert.ok(dizionari.EN.has(v), `manca l’inglese di «${v}»`);
  assert.notEqual(dizionari.EN.get('scadenza del pagamento'), dizionari.EN.get('scadenza'), 'una fattura si paga entro, uno sconto finisce');
});

/* ───────────── Stato e comandi ───────────── */

test('Una modifica di un campo: valore voluto accanto a quello del database, col suo stato', () => {
  const anna = { id: 'c1', name: 'Anna Prova', note: '' };
  const r = attesa('customers', 'clienti', { id: 'c1', nome: 'Anna Prova', campi: ['note'], prima: anna, dopo: { ...anna, note: 'A' }, stato: 'senza-risposta', errore: { tipo: 'rete', stato: 502 } });
  const v = vista(r, { riga: anna });
  assert.deepEqual([v.titolo, v.cosa, v.intestazioni], ['clienti · Anna Prova', 'Modifica di nota', ['Campo', 'Valore voluto', 'Nel database']]);
  assert.deepEqual(v.righe, [{ campo: 'nota', tuo: 'A', database: '(vuoto)' }]);
  assert.deepEqual(v.azioni, ['invia', 'scarta']);
  for (const stato of [502, 0]) assert.match(vista({ ...r, errore: { tipo: 'rete', stato } }).testo, /forse è arrivata/, 'mai «non inviata»: la richiesta può essere arrivata');
  assert.equal(vista(r, { letto: false }).righe[0].database, null, 'elenco non letto: niente valore del database');
  assert.equal(vista(r, { riga: null }).righe[0].database, '(non c’è più)');
  assert.deepEqual(vista(r, { riga: { ...anna, note: 'Z' }, esito: 'conflitto' }).azioni, ['forza', 'scarta'], 'conflitto: «Invia lo stesso»');
  assert.deepEqual(vista({ ...r, stato: 'in-conflitto', errore: { tipo: 'sparita' } }).azioni, ['scarta']);
  const tanti = Object.fromEntries('abcdefgh'.split('').map(k => [k, 1])), v8 = vista({ ...r, campi: Object.keys(tanti), prima: {}, dopo: tanti });
  assert.equal(v8.righe.length, 6);
  assert.match(v8.cosa, /altri 2$/, 'ciò che non sta nella tabella si dice');
});

test('Sugli elenchi col denaro una modifica senza risposta chiede di controllare prima di ripeterla', () => {
  const senza = { stato: 'senza-risposta', errore: { tipo: 'rete', stato: 0 } };
  for (const [elenco, etichetta] of [['orders', 'ordini'], ['returns', 'resi'], ['giftcards', 'carte regalo'], ['expenses', 'spese'], ['invoices', 'fatture']]) {
    for (const x of [{ campi: ['note'], prima: {}, dopo: { note: 'a' } }, { operazione: 'elimina', prima: { id: 'x1' } }, { operazione: 'crea', dopo: { id: 'x1' } }]) {
      assert.match(vista(attesa(elenco, etichetta, { ...senza, ...x })).testo, new RegExp(`potrebbe esserci già, controlla in ${etichetta}`), `${elenco} ${x.operazione ?? 'aggiorna'}`);
    }
  }
  assert.match(vista(attesa('pages', 'pagine', { ...senza, operazione: 'crea', dopo: { id: 'x1' } })).testo, /potrebbe esserci già/, 'e su ogni creazione');
  assert.match(vista(attesa('pages', 'pagine', { ...senza, campi: ['title'], prima: {}, dopo: { title: 'a' } })).testo, /forse è arrivata/);
});

test('Chi ha detto di no: il server o il pannello', () => {
  assert.equal(vista(attesa('customers', 'clienti', {})).testo, 'Rifiutata dal server: No.');
  assert.equal(vista(attesa('orders', 'ordini', { errore: { tipo: 'non-supportato', messaggio: 'Le scorte non bastano.' } })).testo, 'Non inviata: Le scorte non bastano.');
  assert.equal(vista(attesa('customers', 'clienti', { errore: { tipo: 'rifiuto', messaggio: '' } })).testo, 'Rifiutata dal server: errore sconosciuto.');
});

test('Un cambio in due passi fermo a metà: prima il motivo del server, poi il confronto', () => {
  const base = { campi: ['fulfil'], prima: { id: 'o1', n: 41, fulfil: 'unfulfilled' }, dopo: { id: 'o1', n: 41, fulfil: 'shipped' }, stato: 'in-conflitto', errore: { tipo: 'conflitto', messaggio: '', stato: null } };
  const r = tipo => vista(attesa('orders', 'ordini', { ...base, primaDelConflitto: { stato: 'rifiutata', errore: { tipo, messaggio: 'Manca il corriere' } } }), { riga: { id: 'o1', n: 41, fulfil: 'packed' } }).testo;
  assert.equal(r('rifiuto'), 'Rifiutata dal server: Manca il corriere. Nel database c’è un valore diverso da quello da cui eri partito: confrontali prima di inviarla.');
  assert.match(r('rete'), /^Nel database c’è/, 'il server non aveva risposto: non ha rifiutato niente');
  // Un conflitto detto dal server, con l'elenco non ancora riletto: del valore nel database non si sa niente.
  const detto = attesa('orders', 'ordini', { ...base, errore: { tipo: 'conflitto', messaggio: 'Ordine occupato', stato: 409 } });
  assert.equal(vista(detto, { letto: false }).testo, 'Rifiutata dal server: Ordine occupato.');
});

test('Un errore interno su una creazione chiede di controllare: può essere arrivata', () => {
  const nuova = stato => vista(attesa('customers', 'clienti', { operazione: 'crea', dopo: { id: 'x1', name: 'Rosa' }, errore: { tipo: 'rifiuto', messaggio: 'Errore imprevisto', stato } })).testo;
  assert.equal(nuova(500), 'Rifiutata dal server: Errore imprevisto. Un errore interno può arrivare a cose fatte: controlla in clienti prima di inviarla di nuovo.');
  assert.equal(nuova(400), 'Rifiutata dal server: Errore imprevisto.');
});

test('Una modifica che la pagina ha ancora in mano si legge e basta', () => {
  const x = { campi: ['note'], prima: { note: '' }, dopo: { note: 'A' }, stato: 'mai-partita', errore: null, baseLetta: false };
  const viva = vista(attesa('customers', 'clienti', { ...x, chiave: 'v:f1:customers:c1' }), { letto: false });
  assert.deepEqual(viva.azioni, [], 'l’elenco non è mai stato letto: non c’è niente con cui confrontarla');
  assert.match(viva.testo, /^Non inviata: il database non è ancora stato letto/);
  const ferma = vista(attesa('customers', 'clienti', { ...x, stato: 'non-inviata' }));
  assert.deepEqual(ferma.azioni, ['invia', 'scarta']);
  assert.equal(ferma.testo, 'Non inviata: il database non era ancora stato letto.');
  assert.equal(vista(attesa('customers', 'clienti', { ...x, stato: 'non-inviata', baseLetta: true })).testo, 'Non inviata: la finestra si è chiusa prima del salvataggio.');
});

test('L’invio di una campagna avverte e chiede conferma', () => {
  const c = { id: 'cmp1', name: 'Saldi', subject: 'Si parte', status: 'draft' };
  const r = attesa('campaigns', 'campagne', { id: 'cmp1', nome: 'Saldi', campi: ['status'], prima: c, dopo: { ...c, status: 'live' }, stato: 'senza-risposta', errore: { tipo: 'rete', stato: 502 } });
  const v = vista(r, { riga: c });
  assert.equal(v.conferma, true);
  assert.match(v.testo, /potrebbe esserci già, controlla in campagne.*le email partono subito verso i destinatari\.$/);
  assert.deepEqual(v.righe, [{ campo: 'stato', tuo: 'in invio', database: 'bozza' }]);
  assert.equal(vista({ ...r, campi: ['name'], dopo: { ...c, name: 'Saldi 2' } }, { riga: c }).conferma, false, 'cambiare il nome non manda niente');
  assert.equal(vista({ ...r, prima: { ...c, status: 'live' }, campi: ['name'], dopo: { ...c, status: 'live', name: 'Saldi 2' } }, { riga: c }).conferma, false);
});

test('Le righe delle altre finestre non hanno comandi', () => {
  const r = attesa('customers', 'clienti', { campi: ['note'], prima: { note: '' }, dopo: { note: 'A' } });
  assert.deepEqual(vista(r, { altrove: true }).azioni, []);
  const c = attesa('campaigns', 'campagne', { campi: ['status'], prima: { status: 'draft' }, dopo: { status: 'live' } });
  const v = vista(c, { altrove: true });
  assert.deepEqual([v.azioni, v.conferma], [[], false]);
  assert.ok(!/email/.test(v.testo), 'da qui non si invia: niente avviso sull’invio');
});

/* ───────────── Catalogo ───────────── */

test('Catalogo: prezzo, stato e scorte come nelle modifiche in blocco, col motivo per cui non parte', () => {
  const voce = { campi: { price: { prima: [10], dopo: 12.5 }, status: { prima: ['active'], dopo: 'draft' } }, movimenti: [{ id: 'm1', differenza: -2 }, { id: 'm2', differenza: 0, in_arrivo: 5 }] };
  const r = { chiave: 'a:f1:9', tipo: 'catalogo', finestra: 'f1', elenco: 'products', etichetta: 'prodotti', id: 'p1', nome: 'Tazza', stato: 'rifiutata', errore: { tipo: 'rifiuto', messaggio: 'No.' }, voce, creata: T };
  const v = vistaAttesa(r, { riga: { id: 'p1', price: 10, status: 'active' }, letto: true });
  assert.equal(v.titolo, 'prodotti · Tazza');
  assert.deepEqual(v.righe.map(x => [x.campo, x.tuo, x.database]), [['prezzo', euro('12,50'), euro('10,00')], ['stato', 'Bozza', 'Attivo'], ['scorte', '-2', null], ['in arrivo', '+5', null]]);
  assert.deepEqual([v.testo, v.azioni], ['Rifiutata dal server: No.', ['scarta']]);
  assert.match(vistaAttesa({ ...r, stato: 'in-conflitto' }, { letto: true, riga: { price: 11 } }).testo, /cambiato altrove/);
  const mancante = vistaAttesa({ ...r, errore: { tipo: 'sparita', messaggio: 'x' } }, { letto: true });
  assert.deepEqual([mancante.testo, mancante.righe[0].database, mancante.azioni], ['Il prodotto non c’è più nel catalogo: la modifica si può solo scartare.', '(non c’è più)', ['scarta']]);
  const coda = { ...r, chiave: 'c:f1:p1', stato: 'in-riprova', errore: { tipo: 'rete', messaggio: 'Il server dei dati non risponde.' } };
  const w = vistaAttesa(coda, { letto: true, riga: { price: 10 } });
  assert.deepEqual([w.testo, w.azioni], ['Il catalogo la invia da solo appena il server risponde. Il server dei dati non risponde.', []]);
});

/* ───────────── Esito di «Invia» ───────────── */

test('Ogni esito di «Invia» ha la sua frase', () => {
  const casi = { inviata: /salvata nel database/, arrivata: /ha già questo valore/, sostituita: /valore più recente/, conflitto: /un valore diverso da quello da cui eri partito/, sparita: /solo scartare/, assente: /non è più in attesa/, 'non-letto': /Riprova quando il server torna/ };
  for (const [esito, frase] of Object.entries(casi)) assert.match(fraseEsito({ esito }), frase, esito);
  assert.equal(fraseEsito({ esito: 'non-inviata', motivo: 'Nome obbligatorio.', tipo: 'rifiuto' }), 'Rifiutata dal server: Nome obbligatorio.');
  assert.equal(fraseEsito({ esito: 'non-inviata', motivo: 'Le scorte non bastano.', tipo: 'non-supportato' }), 'Non inviata: Le scorte non bastano.');
  assert.match(fraseEsito({ esito: 'non-inviata', motivo: 'server spento', tipo: 'rete' }), /Il server non ha risposto \(server spento\)/);
  assert.match(fraseEsito({ esito: 'non-inviata', motivo: 'x', tipo: 'conflitto' }), /un valore diverso da quello da cui eri partito/);
  assert.match(fraseEsito(undefined), /resta in attesa/);
  assert.equal(fraseEsito({ esito: 'non-inviata', motivo: 'Errore: riprova', tipo: 'rifiuto' }), 'Rifiutata dal server: Errore: riprova.');
  assert.match(fraseEsito({ esito: 'in-modifica' }), /Stai ancora cambiando/);
  assert.match(fraseEsito({ esito: 'in-viaggio' }), /riprova fra un minuto/);
  assert.match(fraseEsito({ esito: 'solo-qui' }), /non registra questo dato/);
  // Ciò che l'adattatore ha da dire si legge qui, non in un avviso dietro la finestra.
  assert.equal(fraseEsito({ esito: 'inviata', note: ['Cliente aggiunto senza la città.'] }), 'Modifica salvata nel database. Cliente aggiunto senza la città.');
  assert.equal(fraseEsito({ esito: 'solo-qui', note: ['Salvato solo in questo browser.'] }), 'Salvato solo in questo browser.');
});
