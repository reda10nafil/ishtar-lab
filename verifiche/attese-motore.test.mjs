// Modifiche in attesa col motore vero (S02 dei salvataggi, UX-10): i casi trovati dalle revisioni indipendenti del 27/12/2026,
// che a schermo dipendono dai millisecondi. Ogni prova apre una o più finestre del pannello sul banco (banco-pannello.mjs:
// moduli.js, attese.js e gli adattatori veri; kit, disco, lucchetti e server finti, tempo virtuale).
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { nuovo, apri, avanza, attendi, statoVuoto, disco, memoria, negozio, avvisi, cliente, ordine, bozza, prodotto, nota, notaDi, sulDisco, inMemoria, righe, avvisiDi, tempo } from './banco-pannello.mjs';

beforeEach(nuovo);

// Finestra aperta coi dati letti.
const pronta = async (x = {}) => { const f = await apri(x); await avanza(3000); return f; };
const crea = (f, elenco, riga, hash) => { f.cambia(s => { s[elenco] = [...s[elenco], riga]; }); if (hash) f.window.location.hash = hash; };
const clienteNuovo = (id, name, x = {}) => ({ id, name, email: `${id}@prova.test`, phone: '', city: '', since: 1, priorOrders: 0, priorSpent: 0, consent: false, note: '', tags: [], ...x });
const vendita = (n, prezzo, x = {}) => ({ id: String(n), n, t: 1, channel: 'shop', lines: [{ pid: 'p1', qty: 1, price: prezzo }], discount: 0, shipping: 0, pay: 'paid', fulfil: 'collected', method: 'Cash', events: [{ t: 1, what: 'Order created' }], ...x });
const cassaPiena = () => { negozio.cassa = { mancanti: [], prodotti: [{ id: 'p1', titolo: 'Prodotto p1', taglie: [{ offerte: [{ id: 'of1', prezzo: 50, disponibili: 9 }] }] }] }; };
const spenta = r => (r.metodo === 'GET' ? null : { stato: 502 }); // il server legge ma non scrive
const invia = (f, r, forza) => attendi(f.moduli.inviaAttesa(r.chiave, forza));
const primaRiga = f => righe(f)[0];

/* ───────────── 1. Creazione rifiutata con la sua scheda aperta ───────────── */

test('Una creazione rifiutata con la scheda aperta non riparte da sola e non tocca i record arrivati intanto', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'));
  const f = await pronta({ hash: '#/customers/people' });
  negozio.ritardo = r => (r.metodo === 'GET' ? 5 : 800);
  negozio.guasto = r => (r.metodo === 'POST' && r.via === '/api/m/clienti' ? { stato: 502, prima: true } : null);
  crea(f, 'customers', clienteNuovo('c1', 'Bruna'), '#/customers/people/c1');
  await avanza(600);
  // Mentre la richiesta è in volo: una nota sulla scheda, e dal sito arrivano un cliente e un ordine.
  nota(f, 'c1', 'richiamare');
  negozio.clienti.push(cliente('cus_sito', 'Carla')); negozio.ordini.push(ordine('ord_sito', 60));
  await avanza(20000);
  assert.deepEqual(negozio.scritte().map(x => x.split(' {')[0]), ['POST clienti'], 'una sola richiesta: niente seconda creazione, eliminazioni o annullamenti');
  assert.equal(negozio.ordini[0].annullato, false);
  assert.ok(f.stato.customers.some(c => c.id === 'cus_sito') && !f.stato.customers.some(c => c.id === 'c1'));
  assert.equal(f.window.location.hash, '#/customers/people', 'la scheda provvisoria è chiusa');
  assert.deepEqual(sulDisco(), [['customers', 'crea', 'senza-risposta']]);
  assert.equal(primaRiga(f).dopo.note, 'richiamare', 'con ciò che la pagina aveva alla fine');
});

test('Il testo scritto dopo una creazione rifiutata, prima della rilettura, resta nella modifica in attesa', async () => {
  const f = await pronta();
  negozio.guasto = r => (r.metodo === 'POST' ? { stato: 502, prima: true } : null);
  negozio.ritardo = r => (r.metodo === 'GET' ? 1500 : 500);
  const nome = testo => f.cambia(s => { s.collections = s.collections.map(c => (c.id === 'g1' ? { ...c, name: testo } : c)); });
  crea(f, 'collections', { id: 'g1', name: 'Capi', desc: '', products: [], live: false });
  await avanza(500); nome('Capispalla');
  await avanza(700); nome('Capispalla inverno 2027');
  await avanza(20000);
  assert.deepEqual(righe(f).map(r => [r.operazione, r.dopo.name]), [['crea', 'Capispalla inverno 2027']]);
  assert.equal(negozio.scritte().length, 1);
  assert.deepEqual(sulDisco(), [['collections', 'crea', 'senza-risposta']]);
});

/* ───────────── 2-4. Riletture ───────────── */

test('Una nota scritta mentre si salva un ordine arriva al database: gli elenchi collegati non la coprono', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna')); negozio.ordini.push(ordine('ord_a', 41));
  const f = await pronta();
  negozio.ritardo = () => 400;
  f.cambia(s => { s.orders = s.orders.map(o => ({ ...o, fulfil: 'packed' })); });
  await avanza(900);
  nota(f, 'cus_a', 'taglia 42');
  await avanza(20000);
  assert.equal(negozio.clienti[0].note, 'taglia 42');
  assert.equal(notaDi(f, 'cus_a'), 'taglia 42');
  assert.deepEqual(sulDisco(), []);
});

test('Una modifica fatta prima che finisca la prima lettura resta in attesa, e si dice', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'));
  const prima = await pronta(), stato = prima.stato;
  prima.chiudi();
  negozio.ritardo = r => (r.via === '/api/m/clienti' ? 4000 : 5);
  const f = await apri({ stato });
  await avanza(500);
  nota(f, 'cus_a', 'taglia 42');
  await avanza(50);
  assert.deepEqual(sulDisco(), [['customers', 'aggiorna', 'mai-partita']], 'subito sul disco');
  assert.deepEqual(righe(f).map(r => r.campi), [['note']], 'e subito fra le modifiche da mostrare');
  assert.equal(f.moduli.chipEl.dataset.attese, '1', 'e nel conto della pillola');
  await avanza(10000);
  assert.deepEqual(sulDisco(), [['customers', 'aggiorna', 'non-inviata']]);
  assert.equal(notaDi(f, 'cus_a'), '', 'la pagina mostra il database');
  assert.equal(negozio.scritte().length, 0, 'non parte da sola');
  assert.ok(avvisiDi(f).some(x => x.includes('1 modifica in attesa')));
  assert.equal((await attendi(f.moduli.inviaAttesa(primaRiga(f).chiave))).esito, 'inviata');
  assert.equal(negozio.clienti[0].note, 'taglia 42');
});

test('Lo stesso se la prima lettura non riesce: la modifica fatta mentre si leggeva non si perde', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'));
  const prima = await pronta(), stato = prima.stato;
  prima.chiudi();
  negozio.spento = true; negozio.ritardo = () => 1000;
  const f = await apri({ stato });
  await avanza(300);
  nota(f, 'cus_a', 'taglia 42');
  await avanza(3000);
  assert.deepEqual(righe(f).map(r => [r.elenco, r.campi]), [['customers', ['note']]]);
  assert.ok(avvisiDi(f).some(x => x.startsWith('Non salvato (clienti)')));
  negozio.spento = false; negozio.ritardo = () => 5;
  await avanza(60000);
  assert.deepEqual(sulDisco(), [['customers', 'aggiorna', 'non-inviata']]);
  assert.equal(negozio.scritte().length, 0);
});

test('Una lettura ripetuta e lenta non copre ciò che si salva intanto: la creazione parte una volta sola', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'));
  const f = await pronta();
  negozio.guasto = r => (r.metodo === 'GET' ? { stato: 502, prima: true } : null);
  await attendi(f.moduli.rileggi([f.moduli.adattatori.find(a => a.chiave === 'customers')]));
  negozio.guasto = () => null;
  negozio.ritorno = r => (r.via === '/api/m/clienti' && r.metodo === 'GET' ? 3000 : 5); // risponde tardi con ciò che ha letto prima
  await avanza(5200);
  crea(f, 'customers', clienteNuovo('c1', 'Bruna'));
  await avanza(30000);
  assert.deepEqual(negozio.scritte().map(x => x.split(' {')[0]), ['POST clienti']);
  assert.equal(negozio.clienti.length, 2);
  assert.deepEqual(sulDisco(), []);
});

test('Una finestra ferma, con riletture lente che si sovrappongono, non riscrive il valore di prima', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna')); negozio.ordini.push(ordine('ord_a', 41));
  negozio.carte.push({ id: 'gc_1', codice: 'AAAA1111', importo_iniziale: 100, saldo: 100, creata_il: '2026-12-01T00:00:00Z', stato: 'attiva' });
  const A = await pronta(), B = await pronta();
  // B ha gli ordini lenti da leggere: la prima rilettura finisce dopo la seconda.
  let lente = 0;
  negozio.ritorno = r => (r.da === B.nome && r.via === '/api/m/ordini/ord_a' && ++lente === 1 ? 4000 : 5);
  A.cambia(s => { s.orders = s.orders.map(o => ({ ...o, fulfil: 'packed' })); });
  nota(A, 'cus_a', 'taglia 42');
  await avanza(1500);
  A.cambia(s => { s.giftcards = s.giftcards.map(g => ({ ...g, balance: 80 })); });
  await avanza(30000);
  assert.deepEqual(negozio.scritte('movimenti'), ['POST carte-regalo/gc_1/movimenti {"importo":-20,"nota":"Saldo corretto dal pannello Ishtar Lab"}']);
  assert.equal(negozio.carte[0].saldo, 80);
  assert.equal(B.stato.giftcards[0].balance, 80);
  assert.equal(notaDi(B, 'cus_a'), 'taglia 42');
});

test('Due ordini segnati di fila in una finestra si vedono tutti e due nell’altra', async () => {
  negozio.ordini.push(ordine('ord_a', 41), ordine('ord_b', 42));
  const A = await pronta(), B = await pronta();
  const prepara = id => A.cambia(s => { s.orders = s.orders.map(o => (o.id === id ? { ...o, fulfil: 'packed' } : o)); });
  prepara('ord_a'); await avanza(1500); prepara('ord_b');
  await avanza(20000);
  assert.deepEqual(B.stato.orders.map(o => o.fulfil), ['packed', 'packed']);
});

test('Un salvataggio fatto altrove mentre la finestra si sta aprendo si vede anche lì', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna')); negozio.ordini.push(ordine('ord_a', 41));
  const A = await pronta();
  negozio.ritorno = r => (r.da !== A.nome && r.via === '/api/m/ordini/ord_a' ? 2000 : 5);
  const B = await apri();
  await avanza(300);
  nota(A, 'cus_a', 'taglia 42');
  await avanza(20000);
  assert.equal(notaDi(B, 'cus_a'), 'taglia 42');
});

/* ───────────── 5. «Invia» ───────────── */

test('«Invia» non rimette un valore più vecchio sopra uno salvato nel frattempo', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'));
  const f = await pronta();
  negozio.guasto = r => (r.metodo === 'POST' ? { stato: 502, prima: true } : null);
  nota(f, 'cus_a', 'taglia 42');
  await avanza(5000);
  negozio.guasto = () => null; negozio.ritardo = () => 700;
  const esito = f.moduli.inviaAttesa(primaRiga(f).chiave);
  await avanza(100);
  nota(f, 'cus_a', 'taglia 44, chiama lunedì');
  await avanza(20000);
  assert.equal((await esito).esito, 'sostituita');
  assert.equal(negozio.clienti[0].note, 'taglia 44, chiama lunedì');
  assert.equal(notaDi(f, 'cus_a'), 'taglia 44, chiama lunedì');
  assert.deepEqual(sulDisco(), []);
});

test('«Invia» non tocca le altre righe dell’elenco cambiate intanto', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'), cliente('cus_b', 'Bruna'));
  const f = await pronta();
  negozio.guasto = r => (r.metodo === 'POST' ? { stato: 502, prima: true } : null);
  nota(f, 'cus_a', 'taglia 42');
  await avanza(5000);
  negozio.guasto = () => null; disco.latenza = 400;
  const esito = f.moduli.inviaAttesa(primaRiga(f).chiave);
  for (let i = 0; i < 12; i++) { await avanza(60); nota(f, 'cus_b', `scrivo ${i}`); }
  await avanza(20000);
  assert.equal((await esito).esito, 'inviata');
  assert.deepEqual(negozio.clienti.map(c => c.note), ['taglia 42', 'scrivo 11']);
  assert.deepEqual(f.stato.customers.map(c => c.note), ['taglia 42', 'scrivo 11']);
});

test('«Invia» di una modifica più vecchia non toglie quella più recente sullo stesso campo: diventa un conflitto', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'));
  negozio.guasto = r => (r.metodo === 'POST' ? { stato: 502, prima: true } : null);
  const A = await pronta(), B = await pronta();
  nota(A, 'cus_a', 'vecchia'); await avanza(3000);
  nota(B, 'cus_a', 'nuova'); await avanza(3000);
  A.chiudi(); await avanza(10000);
  negozio.guasto = () => null;
  assert.deepEqual(righe(B).map(r => r.dopo.note), ['vecchia', 'nuova']);
  assert.equal((await attendi(B.moduli.inviaAttesa(righe(B)[0].chiave))).esito, 'inviata');
  await avanza(2000);
  assert.equal(negozio.clienti[0].note, 'vecchia');
  assert.deepEqual(righe(B).map(r => [r.dopo.note, r.stato]), [['nuova', 'in-conflitto']]);
  assert.equal((await attendi(B.moduli.inviaAttesa(primaRiga(B).chiave))).esito, 'conflitto', 'serve un secondo clic');
  assert.equal((await attendi(B.moduli.inviaAttesa(primaRiga(B).chiave, true))).esito, 'inviata');
  assert.equal(negozio.clienti[0].note, 'nuova');
  assert.deepEqual(sulDisco(), []);
});

/* ───────────── 6-7. Prodotti che il catalogo di questa finestra non ha ───────────── */

test('Una collezione cambiata altrove con un prodotto che qui non c’è ancora non si riscrive mai', async () => {
  negozio.prodotti = [prodotto('p1'), prodotto('p2')];
  negozio.collezioni.push({ id: 'pcol_1', titolo: 'Inverno', descrizione: '', visibile: true, prodotti: [{ id: 'p1' }] });
  negozio.ordini.push(ordine('ord_a', 41)); negozio.clienti.push(cliente('cus_a', 'Anna'));
  const A = await pronta({ catalogo: true }), B = await pronta({ catalogo: true });
  // Il prodotto nuovo nasce fuori da queste due finestre; la collezione lo riceve in A, che di B sa solo «salvato».
  negozio.prodotti.push(prodotto('p9'));
  A.cambia(s => { s.products = [...s.products, { id: 'p9', name: 'Nuovo' }]; s.collections = [{ ...s.collections[0], products: ['p1', 'p9'] }]; });
  await avanza(6000);
  assert.deepEqual(B.stato.collections[0].products.length, 2);
  // B fa altro: segna un ordine, scrive una nota, rilegge il catalogo. La collezione non deve partire.
  B.cambia(s => { s.orders = s.orders.map(o => ({ ...o, fulfil: 'packed' })); });
  await avanza(6000);
  nota(B, 'cus_a', 'x');
  await avanza(30000);
  assert.deepEqual(negozio.scritture.filter(r => r.via.includes('collezioni')).map(r => [r.da, r.corpo.prodotti]), [[A.nome, ['p1', 'p9']]]);
  assert.deepEqual(negozio.collezioni[0].prodotti.map(p => p.id), ['p1', 'p9']);
  assert.deepEqual(inMemoria(B), [], 'niente modifiche inventate nel diario');
  const n = negozio.letture.length;
  await avanza(60000);
  assert.ok(negozio.letture.length - n < 60, `le due finestre non si rileggono a vicenda senza fine (${negozio.letture.length - n} letture in un minuto)`);
});

test('Cambiando una collezione restano i prodotti che il catalogo di questa finestra non conosce', async () => {
  negozio.prodotti = [prodotto('p1'), prodotto('p2')];
  negozio.collezioni.push({ id: 'pcol_1', titolo: 'Inverno', descrizione: '', visibile: true, prodotti: [{ id: 'p1' }, { id: 'ignoto' }] });
  const f = await pronta({ catalogo: true });
  f.cambia(s => { s.collections = [{ ...s.collections[0], products: [...s.collections[0].products, 'p2'] }]; });
  await avanza(3000);
  assert.deepEqual(negozio.collezioni[0].prodotti.map(p => p.id), ['p1', 'ignoto', 'p2']);
  f.cambia(s => { s.collections = [{ ...s.collections[0], products: ['p2'] }]; });
  await avanza(3000);
  assert.deepEqual(negozio.collezioni[0].prodotti.map(p => p.id).sort(), ['ignoto', 'p2'], 'un id sconosciuto non si toglie mai da qui');
});

/* ───────────── 8. Il diario non resta indietro ───────────── */

test('Una spesa confermata non torna «mai partita» se la pagina cambia prima della rilettura', async () => {
  negozio.spese.push({ id: 'sp_0', data: '2026-12-01', fornitore: 'Enel', categoria: 'altro', importo: 10, iva: null, ricevuta: false, nota: null });
  const f = await pronta(), stato = f.stato;
  negozio.ritardo = r => (r.metodo === 'GET' && r.via === '/api/m/spese' ? 2000 : 5);
  crea(f, 'expenses', { id: 'exp-1', date: '2026-12-02', supplier: 'Tipografia', category: 'altro', amount: 30, vat: null, receipt: false, file: null, note: '', t: 1 });
  await avanza(800);
  f.cambia(s => { s.expenses = s.expenses.map(x => (x.id === 'sp_0' ? { ...x, note: 'bolletta' } : x)); });
  await avanza(50);
  assert.deepEqual(sulDisco(), [['expenses', 'aggiorna', 'mai-partita']], 'solo la nota appena scritta');
  f.chiudi({ crash: true });
  negozio.ritardo = () => 5;
  const g = await apri({ stato });
  await avanza(5000);
  assert.deepEqual(righe(g).map(r => r.operazione), ['aggiorna']);
  assert.equal(negozio.spese.length, 2);
});

test('Un valore riscritto mentre un altro passo dello stesso giro è in volo resta sul disco', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'), cliente('cus_b', 'Bruna'));
  const f = await pronta(), stato = f.stato;
  negozio.ritardo = r => (r.metodo === 'POST' ? 1000 : 5);
  f.cambia(s => { s.customers = s.customers.map(c => ({ ...c, note: 'prima' })); });
  await avanza(800); // il primo cliente è in volo, il secondo aspetta
  nota(f, 'cus_b', 'dopo');
  await avanza(700); // ora è in volo il secondo, col valore di prima
  f.chiudi({ crash: true });
  const g = await apri({ stato });
  await avanza(5000);
  assert.deepEqual(righe(g).map(r => [r.id, r.dopo.note]), [['cus_b', 'dopo']]);
});

/* ───────────── 9. Creazioni: il numero provvisorio può essere già di un altro record ───────────── */

test('Vendite non riuscite con lo stesso numero provvisorio: nessuna fa sparire le altre e si inviano tutte', async () => {
  cassaPiena(); negozio.ordini.push(ordine('ord_a', 41));
  const f = await pronta();
  negozio.guasto = spenta;
  crea(f, 'orders', vendita(42, 50)); await avanza(5000);
  crea(f, 'orders', vendita(42, 50, { method: 'Card' })); await avanza(5000); // la cassa conta dal numero più alto: lo stesso
  assert.deepEqual(righe(f).map(r => [r.operazione, r.id, r.dopo.method]), [['crea', '42', 'Cash'], ['crea', '42', 'Card']]);
  negozio.guasto = () => null;
  crea(f, 'orders', vendita(42, 50)); await avanza(5000);
  assert.equal(negozio.ordini.length, 2, 'la terza è nel database');
  assert.equal(righe(f).length, 2, 'e non fa sparire le prime due');
  for (const r of righe(f)) assert.equal((await invia(f, r)).esito, 'inviata');
  assert.deepEqual(negozio.ordini.map(o => o.corpo?.metodo), [undefined, 'contanti', 'contanti', 'carta']);
  assert.equal(new Set(f.stato.orders.map(o => o.id)).size, 4);
  assert.deepEqual(sulDisco(), []);
});

test('«Invia» di una richiesta di assistenza col numero già usato ne apre una nuova e non tocca l’altra', async () => {
  const f = await pronta(), richiesta = subject => ({ id: 'T-1043', t: 1, subject, body: subject, topic: 'Products', status: 'open' });
  negozio.guasto = spenta;
  crea(f, 'tickets', richiesta('Prima')); await avanza(5000);
  negozio.guasto = () => null;
  crea(f, 'tickets', { ...richiesta('Seconda'), status: 'open' }); await avanza(5000);
  assert.deepEqual(righe(f).map(r => r.dopo.subject), ['Prima']);
  assert.equal((await invia(f, primaRiga(f))).esito, 'inviata');
  assert.deepEqual(negozio.scritte('assistenza').map(x => x.split(' {')[0]), ['POST assistenza/richieste', 'POST assistenza/richieste', 'POST assistenza/richieste']);
  assert.deepEqual(negozio.richieste.map(r => r.oggetto).sort(), ['Prima', 'Seconda']);
});

/* ───────────── 10. Gli id dei record creati da un'altra finestra ───────────── */

test('Una modifica a un cliente creato da una finestra chiusa si invia da un’altra, sull’id del database', async () => {
  const A = await pronta(), B = await pronta();
  crea(A, 'customers', clienteNuovo('c1', 'Bruna')); await avanza(3000);
  const [{ id }] = negozio.clienti;
  assert.notEqual(id, 'c1');
  negozio.guasto = spenta;
  nota(A, 'c1', 'taglia 42'); await avanza(3000);
  A.chiudi(); await avanza(10000);
  assert.deepEqual(righe(B).map(r => [r.id, r.stato]), [[id, 'senza-risposta']], 'non «sparita»: B conosce quel cliente con l’id del database');
  negozio.guasto = () => null;
  assert.equal((await invia(B, primaRiga(B))).esito, 'inviata');
  assert.equal(negozio.clienti[0].note, 'taglia 42');
  assert.deepEqual(sulDisco(), []);
});

test('Un ordine in attesa per un cliente creato dalla stessa finestra cita il cliente giusto anche da un’altra', async () => {
  cassaPiena();
  const A = await pronta(), B = await pronta();
  crea(A, 'customers', clienteNuovo('c1', 'Bruna')); await avanza(3000);
  negozio.guasto = spenta;
  crea(A, 'orders', vendita(42, 50, { customer: 'c1' })); await avanza(3000);
  A.chiudi({ crash: true }); await avanza(40000);
  negozio.guasto = () => null;
  assert.equal((await invia(B, primaRiga(B))).esito, 'inviata');
  assert.equal(negozio.ordini[0].corpo.cliente_id, negozio.clienti[0].id);
});

test('Due finestre che creano clienti nello stesso momento non si cancellano gli id a vicenda', async () => {
  const A = await pronta(), B = await pronta();
  crea(A, 'customers', clienteNuovo('c1', 'Anna')); await avanza(3000);
  crea(B, 'customers', clienteNuovo('c2', 'Bruna')); await avanza(3000);
  crea(A, 'customers', clienteNuovo('c3', 'Carla')); await avanza(3000);
  const scritti = JSON.parse(memoria.get('ishtar:alias-id')).map(([l]) => l).sort();
  assert.deepEqual(scritti, ['c1', 'c2', 'c3']);
});

test('Una creazione arrivata al database un attimo prima di un crash non torna in attesa', async () => {
  const f = await pronta(), stato = f.stato;
  negozio.ritorno = r => (r.metodo === 'POST' ? 500 : 5);
  crea(f, 'customers', clienteNuovo('c1', 'Bruna'));
  await avanza(400);
  assert.deepEqual(sulDisco(), [['customers', 'crea', 'partita']]);
  disco.guasto = 'disco occupato'; // la risposta arriva, ma l'esito non si riesce più a scrivere
  await avanza(500);
  f.chiudi({ crash: true });
  disco.guasto = null; negozio.ritorno = () => 5;
  const g = await apri({ stato });
  await avanza(5000);
  assert.deepEqual(sulDisco(), []);
  assert.deepEqual(righe(g), []);
  assert.equal(negozio.clienti.length, 1);
});

/* ───────────── 12. Una bozza trasformata in ordine è una decisione sola ───────────── */

const trasforma = f => f.cambia(s => {
  const [d] = s.drafts;
  s.drafts = [];
  s.orders = [...s.orders, vendita(902, 50, { channel: 'online', customer: 'cus_a', lines: d.lines, fulfil: 'unfulfilled', events: [{ t: 1, what: `Converted from draft ${d.id}` }] })];
});

test('Una bozza trasformata in ordine, e il pannello chiuso prima dell’invio: una sola modifica in attesa, che la conferma', async () => {
  cassaPiena();
  negozio.clienti.push(cliente('cus_a', 'Anna')); negozio.bozze.push(bozza('ord_b', 901, { cliente_id: 'cus_a' }));
  const prima = await pronta();
  trasforma(prima);
  await avanza(100);
  prima.chiudi({ crash: true });
  const f = await apri({ stato: prima.stato });
  await avanza(5000);
  assert.deepEqual(righe(f).map(r => [r.elenco, r.operazione]), [['orders', 'crea']], 'non anche «eliminazione» della bozza: inviata per prima la cancellerebbe');
  assert.equal((await invia(f, primaRiga(f))).esito, 'inviata');
  assert.deepEqual([negozio.bozze.length, negozio.ordini.length], [0, 1]);
  assert.deepEqual(sulDisco(), []);
});

test('Una bozza trasformata in ordine e non riuscita è una sola modifica in attesa, e si invia', async () => {
  cassaPiena();
  negozio.clienti.push(cliente('cus_a', 'Anna')); negozio.bozze.push(bozza('ord_b', 901, { cliente_id: 'cus_a' }));
  const f = await pronta();
  negozio.guasto = spenta;
  trasforma(f);
  await avanza(5000);
  assert.deepEqual(righe(f).map(r => [r.elenco, r.operazione]), [['orders', 'crea']]);
  assert.deepEqual(f.stato.drafts.map(d => d.id), ['D-901'], 'la bozza torna nella pagina: il database l’ha ancora');
  negozio.guasto = () => null;
  assert.equal((await invia(f, primaRiga(f))).esito, 'inviata');
  assert.ok(!negozio.scritte().some(x => x.startsWith('DELETE')), 'la bozza non si elimina mai');
  assert.deepEqual([negozio.bozze.length, negozio.ordini.length], [0, 1]);
  assert.deepEqual([f.stato.drafts.length, f.stato.orders.length], [0, 1]);
  assert.deepEqual(sulDisco(), []);
});

/* ───────────── 13. Ciò che il pannello rifiuta ───────────── */

test('Una vendita già in attesa non esce se è il pannello a rifiutarla: resta col motivo e poi si invia', async () => {
  cassaPiena();
  const f = await pronta();
  negozio.guasto = spenta;
  crea(f, 'orders', vendita(42, 50)); await avanza(5000);
  negozio.guasto = () => null;
  const { chiave, creata } = primaRiga(f);
  negozio.cassa.mancanti = ['Manca il magazzino.'];
  const no = await invia(f, primaRiga(f));
  assert.equal(no.esito, 'non-inviata');
  assert.match(no.motivo, /La cassa non può ancora vendere: Manca il magazzino\./);
  assert.deepEqual(righe(f).map(r => [r.chiave, r.creata, r.errore.tipo]), [[chiave, creata, 'non-supportato']]);
  assert.deepEqual(f.stato.orders, [], 'la pagina non mostra una vendita che non c’è');
  negozio.cassa.mancanti = [];
  assert.equal((await invia(f, primaRiga(f))).esito, 'inviata');
  assert.equal(negozio.ordini.length, 1);
  assert.deepEqual(sulDisco(), []);
});

test('Una vendita che il pannello rifiuta subito si dice ma non resta in attesa (consulente, 27/12/2026: limite noto)', async () => {
  negozio.cassa.mancanti = ['Manca il magazzino.'];
  const f = await pronta();
  crea(f, 'orders', vendita(42, 50)); await avanza(5000);
  assert.ok(avvisiDi(f).some(x => x.includes('La cassa non può ancora vendere')));
  assert.deepEqual(sulDisco(), []);
});

test('Una recensione da eliminare, col server che non risponde, si elimina poi con «Invia»', async () => {
  negozio.recensioni.push({ id: 'rec_1', nome: 'Anna', voto: 1, titolo: '', testo: 'no', stato: 'pubblicata', creata_il: '2026-12-01T10:00:00Z' }, { id: 'rec_2', nome: 'Bruna', voto: 5, titolo: '', testo: 'sì', stato: 'pubblicata', creata_il: '2026-12-02T10:00:00Z' });
  const f = await pronta();
  const { confermaEliminazione } = await import(`${new URL('../frontend/ishtar-lab/moduli/recensioni.mjs', import.meta.url).href}?f=${f.nome}`);
  negozio.guasto = spenta;
  confermaEliminazione('rec_1');
  f.cambia(s => { s.reviews = s.reviews.filter(r => r.id !== 'rec_1'); });
  await avanza(5000);
  assert.deepEqual(righe(f).map(r => [r.elenco, r.operazione]), [['reviews', 'elimina']]);
  negozio.guasto = () => null;
  assert.equal((await invia(f, primaRiga(f))).esito, 'inviata');
  assert.deepEqual(negozio.recensioni.map(r => r.id), ['rec_2']);
  // La conferma vale una volta: un'altra riga che sparisce non cancella niente.
  f.cambia(s => { s.reviews = []; });
  await avanza(5000);
  assert.deepEqual(negozio.recensioni.map(r => r.id), ['rec_2']);
});

/* ───────────── 14. Campi che cambia solo la pagina, valori che il server riscrive ───────────── */

test('Gli eventi che la pagina aggiunge da sola non sono una modifica e non fanno un conflitto', async () => {
  negozio.ordini.push(ordine('ord_a', 41));
  const f = await pronta(), evento = what => f.cambia(s => { s.orders = s.orders.map(o => ({ ...o, events: [{ t: 9, what }, ...o.events] })); });
  evento('Printed'); await avanza(50);
  assert.deepEqual(sulDisco(), [], 'solo la cronologia: niente da conservare');
  negozio.guasto = spenta;
  f.cambia(s => { s.orders = s.orders.map(o => ({ ...o, fulfil: 'packed', events: [{ t: 10, what: 'Packed' }, ...o.events] })); });
  await avanza(5000);
  assert.deepEqual(righe(f).map(r => r.campi), [['fulfil']]);
  negozio.ordini[0].cronologia.unshift({ quando: '2026-12-27T10:00:00Z', titolo: 'Email inviata' });
  negozio.guasto = () => null;
  assert.equal((await invia(f, primaRiga(f))).esito, 'inviata');
  assert.equal(negozio.ordini[0].evasione, 'fulfilled');
});

test('Una nota arrivata ma con la risposta persa non resta in attesa, nemmeno con uno spazio in fondo', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'));
  const f = await pronta();
  negozio.guasto = r => (r.metodo === 'GET' ? null : { stato: 502, dopo: true });
  f.cambia(s => { s.customers = s.customers.map(c => ({ ...c, note: 'taglia 42 ', email: 'Anna.Nuova@Prova.test' })); });
  await avanza(5000);
  assert.deepEqual(negozio.clienti.map(c => [c.note, c.email]), [['taglia 42', 'anna.nuova@prova.test']]);
  assert.deepEqual(sulDisco(), []);
});

test('«Segna tutto come letto» col server che non risponde: una richiesta, un avviso, niente fra le modifiche in attesa', async () => {
  negozio.avvisi = Array.from({ length: 12 }, (_, i) => ({ chiave: `scorta:${i}`, titolo: `Avviso ${i}`, dettaglio: '', a: '/magazzino', quando: '2026-12-27T08:00:00Z', gravita: 'attesa', letto: false }));
  const f = await pronta();
  negozio.guasto = spenta;
  f.cambia(s => { s.notices = s.notices.map(n => ({ ...n, read: true })); });
  await avanza(5000);
  assert.equal(negozio.scritte('avvisi/letti').length, 1);
  assert.deepEqual(avvisiDi(f).filter(x => x.includes('avvisi')).length, 1);
  assert.ok(f.stato.notices.every(n => !n.read), 'tornano da leggere, come nel database');
  assert.deepEqual(sulDisco(), []);
});

/* ───────────── 15. Il disco non scrive o non legge ───────────── */

test('Col disco pieno le modifiche di una finestra chiusa restano dove sono, una volta sola, e si riprendono dopo', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'));
  negozio.guasto = spenta;
  const A = await pronta(), B = await pronta();
  nota(A, 'cus_a', 'taglia 42'); await avanza(3000);
  A.chiudi(); disco.guasto = 'disco pieno';
  await avanza(100000);
  assert.deepEqual(inMemoria(B), [], 'niente copie in memoria di ciò che il disco non ha scritto');
  assert.equal(sulDisco().length, 1);
  assert.equal(avvisiDi(B).filter(x => x.startsWith('Le modifiche in attesa non si possono salvare')).length, 1, 'detto una volta');
  disco.guasto = null;
  await avanza(31000);
  assert.deepEqual(righe(B).map(r => r.dopo.note), ['taglia 42']);
  assert.equal(sulDisco().length, 1);
});

test('La copia del browser contiene le modifiche in attesa; se il disco non le dà, lo dice', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'));
  const f = await pronta();
  negozio.guasto = spenta;
  nota(f, 'cus_a', 'da non perdere');
  await avanza(3000);
  negozio.guasto = () => null;
  const copie = () => negozio.scritture.filter(r => r.via === '/api/backup/stato-browser').map(r => r.corpo.attese.map(x => x.dopo?.note));
  await attendi(f.moduli.copiaBrowser());
  assert.deepEqual([copie(), f.moduli.copiaSenzaAttese], [[['da non perdere']], false]);
  disco.illeggibile = 'disco rovinato';
  await attendi(f.moduli.copiaBrowser());
  assert.deepEqual([copie()[1], f.moduli.copiaSenzaAttese], [[], true], 'la copia si fa lo stesso, ma chi la fa lo sa');
});

test('Un archivio che non si legge, o che non risponde, si dice', async () => {
  for (const guasto of ['illeggibile', 'muto']) {
    disco[guasto] = guasto === 'muto' ? true : 'archivio rovinato';
    const f = await apri();
    await avanza(9000);
    assert.equal(avvisiDi(f).filter(x => x.startsWith('Le modifiche in attesa non si possono')).length, 1, guasto);
    assert.ok(f.moduli.reali.size > 15, 'e il pannello si apre lo stesso');
    f.chiudi(); disco[guasto] = guasto === 'muto' ? false : null;
  }
});

/* ───────────── Lettura partita prima delle scritture di una finestra chiusa (riverifica del 30/12/2026) ───────────── */

// B si apre con un elenco lento; intanto A salva, poi non riesce a rimettere il valore di prima (o a eliminare ciò che ha creato) e si
// chiude. La lettura di B è partita prima: mostra il valore di prima, e la modifica sembrava già arrivata.
for (const [cosa, faiA, resta] of [
  ['una nota rimessa com’era', async (A, guasto) => { nota(A, 'cus_a', 'taglia 44'); await avanza(1000); guasto(); nota(A, 'cus_a', 'taglia 42'); await avanza(1000); }, ['aggiorna', 'cus_a']],
  ['l’eliminazione di un cliente appena creato', async (A, guasto) => { crea(A, 'customers', clienteNuovo('c1', 'Bruna')); await avanza(1000); guasto(); A.cambia(s => { s.customers = s.customers.filter(c => c.id !== 'c1'); }); await avanza(1000); }, ['elimina', 'cus_1']],
]) test(`Una finestra che si sta aprendo non perde ${cosa} da una finestra chiusa intanto`, async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna', { note: 'taglia 42' })); negozio.ordini.push(ordine('ord_a', 41));
  const A = await pronta();
  negozio.ritorno = r => (r.da !== A.nome && r.via === '/api/m/ordini/ord_a' ? 9000 : 5);
  const B = await apri();
  await avanza(500);
  await faiA(A, () => { negozio.guasto = r => (['POST', 'DELETE'].includes(r.metodo) ? { stato: 502, prima: true } : null); });
  assert.equal(righe(A).length, 1);
  A.chiudi(); negozio.guasto = () => null;
  await avanza(40000);
  assert.deepEqual(righe(B).map(r => [r.operazione, r.id]), [resta], 'resta fra le modifiche in attesa');
  assert.equal(avvisiDi(B).filter(x => /1 modifica in attesa/.test(x)).length, 1, 'e l’apertura lo dice');
  // «Invia» la porta nel database.
  assert.equal((await invia(B, primaRiga(B))).esito, 'inviata');
  assert.deepEqual(negozio.clienti.map(c => [c.id, c.note]), [['cus_a', 'taglia 42']]);
  assert.equal(sulDisco().length, 0);
});

/* ───────────── Ciò che la creazione di un cliente non portava (riverifica del 30/12/2026) ───────────── */

test('La nota scritta su un cliente nuovo prima che la creazione parta arriva nel database', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'));
  const f = await pronta();
  negozio.ritardo = r => (r.metodo === 'GET' ? 5 : 800);
  nota(f, 'cus_a', 'primo salvataggio, lento'); await avanza(400);
  crea(f, 'customers', clienteNuovo('c1', 'Dora'));
  await avanza(200);
  nota(f, 'c1', 'richiamare lunedì');
  await avanza(10000);
  const dora = negozio.clienti.find(c => c.nome === 'Dora');
  assert.equal(dora.note, 'richiamare lunedì');
  assert.deepEqual([notaDi(f, dora.id) ?? notaDi(f, 'c1'), righe(f), sulDisco()], ['richiamare lunedì', [], []]);
});

test('Le etichette scritte a mano su un cliente non si salvano, e il pannello lo dice', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'));
  const f = await pronta();
  const etichetta = (id, ...tags) => f.cambia(s => { s.customers.find(c => c.id === id).tags = tags; });
  etichetta('cus_a', 'VIP'); await avanza(3000);
  assert.deepEqual(negozio.scritte('clienti'), [], 'niente da inviare');
  assert.equal(avvisiDi(f).filter(x => /etichette non si cambiano da qui/.test(x)).length, 1);
  etichetta('cus_a', 'Stockist'); await avanza(3000);
  assert.equal(negozio.scritte('clienti').length, 1);
  assert.equal(avvisiDi(f).filter(x => /etichette non si cambiano da qui/.test(x)).length, 1, 'quella dei rivenditori si salva: niente avviso');
  etichetta('cus_a', 'Stockist', 'wholesale'); await avanza(3000);
  assert.equal(negozio.scritte('clienti').length, 1);
  assert.equal(avvisiDi(f).filter(x => /etichette non si cambiano da qui/.test(x)).length, 2, 'un altro nome della stessa etichetta non cambia niente');
});

test('L’etichetta «New», che la pagina mette da sola a ogni cliente nuovo, non fa scattare l’avviso', async () => {
  const f = await pronta();
  crea(f, 'customers', clienteNuovo('c1', 'Dora', { tags: ['New'] })); await avanza(4000);
  assert.equal(negozio.clienti.length, 1);
  assert.deepEqual([avvisiDi(f), righe(f)], [[], []]);
});

/* ───────────── Le creazioni e ciò che non portano (riverifica del 30/12/2026) ───────────── */

test('Una carta regalo appena emessa col saldo già corretto: nel database va il saldo giusto', async () => {
  negozio.pagine.push({ id: 'pag_x', titolo: 'Chi siamo', percorso: '/chi', visibile: true, updated_at: '2026-12-01T00:00:00Z' });
  const f = await pronta();
  negozio.ritardo = r => (r.metodo === 'GET' ? 300 : 1000);
  f.cambia(s => { s.pages = s.pages.map(p => ({ ...p, title: 'Noi' })); }); await avanza(350); // un salvataggio lento in corso
  crea(f, 'giftcards', { id: 'g1', last4: 'ZZZZ', initial: 50, balance: 50, issued: 1, active: true }); await avanza(300);
  f.cambia(s => { s.giftcards = s.giftcards.map(g => ({ ...g, balance: 30 })); });
  await avanza(20000);
  assert.deepEqual([negozio.carte.length, negozio.carte[0].saldo, f.stato.giftcards[0].balance, righe(f)], [1, 30, 30, []]);
});

const conIndirizzo = c => ({ ...c, indirizzi: [{ nome: c.nome, cognome: 'Prova', indirizzo: 'Via di Prova 1', citta: 'Torino', cap: '10121', paese: 'it', predefinito_spedizione: true }] });
const telefonico = (n, x = {}) => vendita(n, 50, { channel: 'online', customer: 'cus_a', fulfil: 'unfulfilled', pay: 'pending', method: 'Standard delivery', ...x });

test('Un ordine telefonico portato avanti prima che la creazione arrivi: nel database è preparato, e non si incassa da solo', async () => {
  cassaPiena(); negozio.clienti.push(conIndirizzo(cliente('cus_a', 'Anna')));
  const f = await pronta();
  negozio.ritardo = r => (r.metodo === 'GET' ? 5 : 800);
  crea(f, 'orders', telefonico(42)); await avanza(600);
  f.cambia(s => { s.orders = s.orders.map(o => ({ ...o, fulfil: 'packed' })); });
  await avanza(20000);
  assert.deepEqual(negozio.ordini.map(o => [o.evasione, o.pagamento]), [['fulfilled', 'not_paid']]);
  assert.deepEqual(righe(f), []);
});

test('Un ordine che il server non conferma non lascia bozze: l’ordine resta in attesa, e «Invia» non ne crea altre', async () => {
  cassaPiena(); negozio.clienti.push(conIndirizzo(cliente('cus_a', 'Anna')));
  const f = await pronta();
  const conferma = g => { negozio.guasto = r => (r.via.endsWith('/conferma') ? g : null); };
  conferma({ stato: 422, messaggio: 'Consegna non disponibile', prima: true });
  crea(f, 'orders', telefonico(42)); await avanza(6000);
  assert.deepEqual([negozio.bozze.length, righe(f).map(r => [r.operazione, r.stato])], [0, [['crea', 'rifiutata']]]);
  assert.equal((await invia(f, primaRiga(f))).esito, 'non-inviata');
  assert.equal(negozio.bozze.length, 0);
  // Senza risposta l'ordine può esserci: la bozza non si tocca, e si dice dov'è.
  conferma({ stato: 504, prima: true });
  await invia(f, primaRiga(f)); await avanza(3000);
  assert.equal(negozio.bozze.length, 1);
  assert.match(avvisiDi(f).join(' '), /rimasto come bozza D-\d+/);
  conferma(null);
  assert.equal((await invia(f, primaRiga(f))).esito, 'inviata');
  assert.equal(negozio.ordini.length, 1);
});

test('Una spesa creata per sbaglio e tolta subito dal registro non resta nel database', async () => {
  const f = await pronta();
  negozio.ritardo = () => 300;
  crea(f, 'expenses', { id: 'exp-1', date: '2026-12-02', supplier: 'Tipografia', category: 'altro', amount: 30, vat: null, receipt: false, file: null, note: '', t: 1 });
  await avanza(700); // salvata, mentre il registro si rilegge
  f.cambia(s => { s.expenses = s.expenses.filter(x => x.supplier !== 'Tipografia'); });
  await avanza(10000);
  assert.deepEqual([negozio.spese, f.stato.expenses, righe(f)], [[], [], []]);
});

test('La copia di una campagna con la data di fine non presa: una copia sola, e la data riparte da sola o resta in attesa', async () => {
  for (const sempre of [false, true]) {
    nuovo();
    negozio.campagne.push({ id: 'cmp1', nome: 'Saldi', stato: 'bozza', oggetto: 'Si parte', testo: 'Da oggi.', created_at: '2026-12-01T10:00:00Z' });
    let volte = 0;
    negozio.guasto = r => (r.via.endsWith('/offerta') && (sempre || !volte++) ? (sempre ? { stato: 400, messaggio: 'Data non valida.' } : { stato: 502 }) : null);
    const f = await pronta();
    f.cambia(s => { s.campaigns = [{ ...s.campaigns[0], id: 'c9', name: 'Saldi (copy)', ends: Date.UTC(2027, 0, 10) }, ...s.campaigns]; });
    await avanza(8000);
    assert.equal(negozio.campagne.length, 2, 'una copia sola');
    if (sempre) assert.deepEqual(righe(f).map(r => [r.elenco, r.operazione, r.stato, r.campi, r.errore.messaggio]), [['campaigns', 'aggiorna', 'rifiutata', ['ends'], 'Data non valida.']]);
    else {
      assert.equal(negozio.campagne[1].fine_il, '2027-01-10T00:00:00.000Z');
      assert.deepEqual([righe(f), avvisiDi(f)], [[], []]);
    }
  }
});

/* ───────────── Che cosa va al server e che cosa resta (riverifica del 30/12/2026) ───────────── */

test('Un testo uguale al numero provvisorio di una vendita resta com’è: si traducono solo gli id', async () => {
  cassaPiena(); negozio.clienti.push(cliente('cus_a', 'Anna')); negozio.ordini.push(ordine('ord_a', 41));
  const f = await pronta();
  crea(f, 'orders', vendita(42, 50)); await avanza(4000);
  nota(f, 'cus_a', '42'); await avanza(4000);
  assert.deepEqual([negozio.clienti[0].note, notaDi(f, 'cus_a')], ['42', '42']);
});

test('Il nome di una collezione svuotato per riscriverlo non torna indietro se intanto se ne salva un’altra', async () => {
  negozio.collezioni.push({ id: 'g_1', titolo: 'Inverno', descrizione: '', visibile: true, prodotti: [] }, { id: 'g_2', titolo: 'Estate', descrizione: '', visibile: true, prodotti: [] });
  const f = await pronta(), nome = x => f.cambia(s => { s.collections = s.collections.map(c => (c.id === 'g_1' ? { ...c, name: x } : c)); });
  f.cambia(s => { s.collections = s.collections.map(c => (c.id === 'g_1' ? { ...c, name: '' } : { ...c, live: false })); });
  await avanza(1500);
  assert.equal(f.stato.collections.find(c => c.id === 'g_1').name, '');
  nome('Capi'); await avanza(4000);
  assert.deepEqual(negozio.collezioni.map(c => [c.titolo, c.visibile]), [['Capi', true], ['Estate', false]]);
});

test('«Invia» di un valore che il database non registra lo dice, e la modifica resta col motivo', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'));
  const prima = await pronta(); prima.chiudi(); negozio.spento = true;
  const f = await apri({ stato: prima.stato }); await avanza(4000);
  f.cambia(s => { s.customers = s.customers.map(c => ({ ...c, city: 'Torino' })); }); await avanza(1000);
  negozio.spento = false; await avanza(60000);
  const e = await invia(f, primaRiga(f));
  assert.equal(e.esito, 'non-inviata');
  assert.match(e.motivo, /non ha salvato niente/);
  assert.deepEqual(righe(f).map(r => [r.campi, r.dopo.city]), [[['city'], 'Torino']]);
});

test('Un avviso del negozio spento nelle Impostazioni, col server che non risponde, resta in attesa', async () => {
  const fonti = ['scorte', 'chat', 'recensioni', 'salute'].map(id => ({ id, attiva: true })), esegui = negozio.esegui.bind(negozio);
  negozio.esegui = (via, metodo, corpo) => { if (via !== '/api/m/avvisi/preferenze') return esegui(via, metodo, corpo); if (metodo !== 'GET') for (const x of fonti) x.attiva = !corpo.disattivate.includes(x.id); return { stato: 200, corpo: { fonti } }; };
  const f = await pronta();
  negozio.guasto = r => (r.via === '/api/m/avvisi/preferenze' ? { stato: 502, prima: true } : null); // né scrive né legge
  f.cambia(s => { s.settings = { ...s.settings, alerts: { ...s.settings.alerts, stock: false } }; });
  await avanza(6000);
  assert.deepEqual([righe(f).map(r => r.campi), fonti[0].attiva], [[['alerts']], true]);
});

test('Una risposta che si interrompe a metà non è un rifiuto: la modifica arrivata esce, e l’avviso non dice «non salvato»', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'));
  const f = await pronta();
  for (const interrotta of [true, '{"id":"cus_']) {
    let n = 0;
    negozio.guasto = r => (r.metodo === 'POST' && !n++ ? { interrotta } : null);
    nota(f, 'cus_a', `prova ${interrotta}`); await avanza(5000);
    assert.deepEqual([n, negozio.clienti[0].note, notaDi(f, 'cus_a')], [1, `prova ${interrotta}`, `prova ${interrotta}`]);
    assert.deepEqual(righe(f), []);
  }
  assert.deepEqual(avvisiDi(f), Array(2).fill('Il server non ha risposto, ma la modifica è già nel database (clienti).'));
});

/* ───────────── «Invia» (riverifica del 30/12/2026) ───────────── */

test('Due «Invia» sulla stessa vendita partono una volta sola, e tutti e due hanno l’esito', async () => {
  cassaPiena();
  const f = await pronta();
  negozio.guasto = r => (r.metodo === 'POST' ? { stato: 422, messaggio: 'Cassa chiusa.' } : null);
  crea(f, 'orders', vendita(42, 50)); await avanza(4000);
  negozio.ritardo = r => (r.metodo === 'GET' ? 600 : 5);
  const r = primaRiga(f), n = negozio.scritture.length, primo = f.moduli.inviaAttesa(r.chiave);
  await avanza(300);
  const [a, b] = await attendi(Promise.all([primo, f.moduli.inviaAttesa(r.chiave)]));
  await avanza(5000);
  assert.deepEqual([a.esito, b.esito, a.motivo], ['non-inviata', 'non-inviata', 'Cassa chiusa.']);
  assert.equal(negozio.scritture.length - n, 1);
});

test('La stessa nota riscritta mentre «Invia» rilegge: vale quella nuova', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'));
  for (const quando of [100, 450, 590, 610]) { // la rilettura dura 600 ms
    negozio.clienti[0].note = ''; negozio.guasto = spenta; negozio.ritardo = () => 5;
    const f = await pronta();
    nota(f, 'cus_a', 'vecchia'); await avanza(4000);
    negozio.guasto = () => null; negozio.ritardo = r => (r.metodo === 'GET' ? 600 : 300);
    const invio = f.moduli.inviaAttesa(primaRiga(f).chiave);
    await avanza(quando); nota(f, 'cus_a', 'NUOVA');
    await attendi(invio); await avanza(8000);
    assert.deepEqual([negozio.clienti[0].note, notaDi(f, 'cus_a'), righe(f)], ['NUOVA', 'NUOVA', []], `riscritta dopo ${quando} ms`);
    f.chiudi();
  }
});

test('Due modifiche in attesa sullo stesso campo: inviando la più vecchia la più recente resta, anche se il sito ha cambiato altro', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna')); negozio.guasto = spenta;
  const a = await pronta(), c = await pronta();
  nota(a, 'cus_a', 'vecchia'); await avanza(4000); nota(c, 'cus_a', 'NUOVA'); await avanza(4000);
  a.chiudi(); await avanza(10000);
  negozio.clienti[0].newsletter = true; negozio.guasto = () => null;
  assert.deepEqual(righe(c).map(r => r.dopo.note), ['vecchia', 'NUOVA']);
  await invia(c, primaRiga(c)); await avanza(5000);
  assert.deepEqual(righe(c).map(r => r.dopo.note), ['NUOVA']);
});

/* ───────────── Finestra chiusa con una richiesta in viaggio, disco che si ferma (riverifica del 30/12/2026) ───────────── */

test('Una nota cambiata e subito rimessa com’era, chiudendo col server ancora al lavoro: non resta il valore disfatto', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna', { note: 'PRIMA' }));
  const f = await pronta();
  negozio.ritardo = r => (r.metodo === 'GET' ? 5 : 2500);
  nota(f, 'cus_a', 'DOPO'); await avanza(400); nota(f, 'cus_a', 'PRIMA'); await avanza(100);
  f.chiudi({ crash: true });
  const g = await apri({ stato: f.stato }); await avanza(1000);
  assert.deepEqual([negozio.clienti[0].note, righe(g).length], ['PRIMA', 1], 'sembra a posto, ma la richiesta non è ancora arrivata');
  assert.equal((await invia(g, primaRiga(g))).esito, 'in-viaggio');
  await avanza(65000);
  assert.deepEqual([negozio.clienti[0].note, notaDi(g, 'cus_a'), righe(g).map(r => r.dopo.note)], ['DOPO', 'DOPO', ['PRIMA']]);
  assert.equal((await invia(g, primaRiga(g))).esito, 'inviata');
  assert.equal(negozio.clienti[0].note, 'PRIMA');
});

test('Se la richiesta in viaggio non arriva più, dopo un minuto la modifica esce da sola', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna', { note: 'PRIMA' }));
  const f = await pronta();
  negozio.ritardo = r => (r.metodo === 'GET' ? 5 : 800); negozio.guasto = r => (r.metodo === 'POST' ? { stato: 502, prima: true } : null);
  nota(f, 'cus_a', 'DOPO'); await avanza(400); nota(f, 'cus_a', 'PRIMA'); await avanza(100);
  f.chiudi({ crash: true });
  const g = await apri({ stato: f.stato }); await avanza(3000);
  assert.equal(righe(g).length, 1);
  await avanza(65000);
  assert.deepEqual([righe(g), sulDisco(), negozio.clienti[0].note], [[], [], 'PRIMA']);
});

test('Il disco dà errore mentre si salva una spesa, poi torna: alla riapertura non ricompare da inviare', async () => {
  const f = await pronta();
  crea(f, 'expenses', { id: 'exp-1', date: '2026-12-02', supplier: 'Tipografia', category: 'altro', amount: 30, vat: null, receipt: false, file: null, note: '', t: 1 });
  await avanza(100); disco.guasto = 'disco pieno'; await avanza(3000);
  assert.deepEqual([negozio.spese.length, sulDisco()], [1, [['expenses', 'crea', 'mai-partita']]]);
  disco.guasto = null; await avanza(20000);
  assert.deepEqual(sulDisco(), []);
  f.chiudi();
  const g = await pronta({ stato: f.stato });
  assert.deepEqual([righe(g), negozio.spese.length], [[], 1]);
});

test('L’archivio lento all’apertura non zittisce l’avviso del disco pieno', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'));
  disco.muto = true;
  const f = await apri(); await avanza(9000);
  disco.muto = false; disco.catena = Promise.resolve();
  const detti = () => avvisiDi(f).filter(x => x.startsWith('Le modifiche in attesa non si possono')).length;
  assert.equal(detti(), 1);
  negozio.guasto = spenta; disco.guasto = 'disco pieno';
  nota(f, 'cus_a', 'da non perdere'); await avanza(3000);
  assert.equal(detti(), 2);
  disco.guasto = null; await avanza(20000);
  assert.deepEqual(sulDisco(), [['customers', 'aggiorna', 'senza-risposta']]);
});

test('Se la pagina cambia ancora lo stesso record a ogni rilettura, «Invia» non copre: lo dice e la modifica resta dov’è', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'), cliente('cus_b', 'Bruno')); negozio.guasto = spenta;
  const f = await pronta();
  nota(f, 'cus_a', 'vecchia'); await avanza(4000);
  negozio.guasto = r => (r.metodo === 'POST' ? { stato: 502 } : null); // ciò che si scrive adesso non arriva: la vecchia resta la sua
  const m = f.moduli, rileggi = m.rileggi.bind(m), chiave = primaRiga(f).chiave, partite = negozio.scritte('clienti').filter(x => x.includes('vecchia')).length;
  let k = 0;
  m.rileggi = async a => { const letti = await rileggi(a); nota(f, 'cus_a', `tasto ${++k}`); return letti; };
  const r = await attendi(m.inviaAttesa(chiave));
  assert.deepEqual([r.esito, k], ['in-modifica', 5]);
  assert.equal(negozio.scritte('clienti').filter(x => x.includes('vecchia')).length, partite, 'la vecchia non è ripartita');
  m.rileggi = rileggi; negozio.guasto = () => null; await avanza(5000);
  assert.equal(notaDi(f, 'cus_a') === 'vecchia', false);
});

/* ───────────── Controllo indipendente del 30/12/2026 ───────────── */

const avviso = (f, k, v) => f.cambia(s => { s.settings = { ...s.settings, alerts: { ...s.settings.alerts, [k]: v } }; });
const conFonti = () => { negozio.fonti = ['scorte', 'chat', 'recensioni', 'salute'].map(id => ({ id, attiva: true })); };
const spente = () => negozio.fonti.filter(x => !x.attiva).map(x => x.id);
// Una collezione coi prodotti p1 e p2; nel catalogo ci sono anche p3, p4 e p9. Restituisce lo stato con cui si apre la pagina.
const conCollezione = () => {
  const ids = ['p1', 'p2', 'p3', 'p4', 'p9'];
  negozio.prodotti = ids.map(id => prodotto(id));
  negozio.collezioni.push({ id: 'pcol_x', titolo: 'Inverno', descrizione: '', visibile: true, prodotti: [{ id: 'p1' }, { id: 'p2' }] });
  return { ...statoVuoto(), products: ids.map(id => ({ id, name: `Prodotto ${id}` })) };
};
const spunta = (f, id) => f.cambia(s => { s.collections = s.collections.map(c => ({ ...c, products: c.products.includes(id) ? c.products.filter(x => x !== id) : [...c.products, id] })); });
const inCollezione = () => negozio.collezioni[0].prodotti.map(p => p.id).sort();
const fontiSpente = () => negozio.fonti.filter(x => !x.attiva).map(x => x.id);
const inviaTutte = async f => { const esiti = []; for (let i = 0; i < 4 && righe(f).length; i++) { esiti.push((await invia(f, primaRiga(f))).esito); await avanza(1000); } return esiti; };
// Modifica fatta col server che non scrive, finestra chiusa, server tornato: un'altra finestra la prende.
const lasciata = async fai => { const f = await pronta(); negozio.guasto = spenta; fai(f); await avanza(3000); f.chiudi(); negozio.guasto = () => null; await avanza(1000); return f.stato; };

test('Due avvisi del negozio spenti uno dopo l’altro a server fermo: restano tutti e due, e si salvano tutti e due', async () => {
  for (const riesce of [false, true]) { // il secondo clic trova il server fermo, oppure già tornato
    nuovo(); conFonti();
    const f = await pronta();
    negozio.guasto = spenta;
    avviso(f, 'stock', false); await avanza(4000);
    if (riesce) negozio.guasto = () => null;
    avviso(f, 'reviews', false); await avanza(4000);
    assert.deepEqual(righe(f).map(r => r.campi), riesce ? [['alerts']] : [['alerts'], ['alerts']]);
    negozio.guasto = () => null;
    assert.deepEqual(await inviaTutte(f), riesce ? ['inviata'] : ['inviata', 'inviata']);
    assert.deepEqual(fontiSpente(), ['scorte', 'recensioni']);
    assert.deepEqual([f.stato.settings.alerts.stock, f.stato.settings.alerts.reviews, f.stato.settings.alerts.chats], [false, false, true]);
  }
});

test('Lo stesso avviso cambiato due volte a server fermo: una riga sola, con l’ultima scelta', async () => {
  conFonti();
  const f = await pronta();
  negozio.guasto = spenta;
  f.cambia(s => { s.settings = { ...s.settings, alerts: { ...s.settings.alerts, stock: false, chats: false } }; }); await avanza(4000);
  avviso(f, 'stock', false); await avanza(4000);
  assert.deepEqual(righe(f).map(r => [r.dopo.alerts.stock, r.dopo.alerts.chats]), [[true, false], [false, true]], 'la prima tiene solo l’altro');
  negozio.guasto = () => null;
  await inviaTutte(f);
  assert.deepEqual(fontiSpente(), ['scorte', 'chat']);
});

test('Un avviso cambiato da un altro dispositivo non è un conflitto, e inviando il proprio non torna indietro', async () => {
  conFonti();
  const f = await pronta();
  negozio.guasto = spenta;
  avviso(f, 'stock', false); await avanza(4000);
  negozio.fonti[1].attiva = false; negozio.guasto = () => null;
  assert.equal((await invia(f, primaRiga(f))).esito, 'inviata');
  assert.deepEqual([fontiSpente(), righe(f)], [['scorte', 'chat'], []]);
});

test('Prodotti aggiunti e tolti da una collezione a server fermo: ogni scelta resta e arriva', async () => {
  const ids = ['p1', 'p2', 'p3', 'p4'];
  negozio.prodotti = ids.map(id => prodotto(id));
  negozio.collezioni.push({ id: 'pcol_x', titolo: 'Inverno', descrizione: '', visibile: true, prodotti: [{ id: 'p1' }, { id: 'p2' }] });
  const f = await pronta({ stato: { ...statoVuoto(), products: ids.map(id => ({ id, name: `Prodotto ${id}` })) } });
  const spunta = id => f.cambia(s => { s.collections = s.collections.map(c => ({ ...c, products: c.products.includes(id) ? c.products.filter(x => x !== id) : [...c.products, id] })); });
  negozio.guasto = spenta;
  for (const id of ['p3', 'p1', 'p4']) { spunta(id); await avanza(4000); } // due aggiunti e uno tolto
  assert.equal(righe(f).length, 3);
  negozio.guasto = () => null;
  assert.deepEqual(await inviaTutte(f), ['inviata', 'inviata', 'inviata']);
  assert.deepEqual(negozio.collezioni[0].prodotti.map(p => p.id).sort(), ['p2', 'p3', 'p4']);
});

test('Una scelta rimessa com’era a server spento toglie anche quella vecchia: «Invia» non la può più disfare', async () => {
  conFonti(); negozio.clienti.push(cliente('cus_a', 'Anna', { note: 'PRIMA' }));
  const f = await pronta();
  negozio.spento = true;
  nota(f, 'cus_a', 'DOPO'); avviso(f, 'stock', false); await avanza(100); f.chiudi({ crash: true }); // non fanno in tempo a partire
  const g = await apri({ stato: f.stato }); await avanza(4000);
  assert.deepEqual([notaDi(g, 'cus_a'), g.stato.settings.alerts.stock, righe(g).length], ['DOPO', false, 2]);
  nota(g, 'cus_a', 'PRIMA'); avviso(g, 'stock', true); await avanza(1000);
  negozio.spento = false; await avanza(60000);
  assert.deepEqual([righe(g), sulDisco()], [[], []], 'nel database c’è già l’ultima scelta');
  assert.deepEqual([notaDi(g, 'cus_a'), fontiSpente(), negozio.scritte()], ['PRIMA', [], []]);
});

test('Due scelte diverse che danno lo stesso elenco di prodotti restano due scelte', async () => {
  const ids = ['p1', 'p2', 'p3', 'p4'];
  negozio.prodotti = ids.map(id => prodotto(id));
  negozio.collezioni.push({ id: 'pcol_x', titolo: 'Inverno', descrizione: '', visibile: true, prodotti: [{ id: 'p1' }, { id: 'p2' }] });
  const spunta = (f, id) => f.cambia(s => { s.collections = s.collections.map(c => ({ ...c, products: c.products.includes(id) ? c.products.filter(x => x !== id) : [...c.products, id] })); });
  const f = await pronta({ stato: { ...statoVuoto(), products: ids.map(id => ({ id, name: `Prodotto ${id}` })) } });
  negozio.guasto = spenta; spunta(f, 'p4'); await avanza(4000); // «p1, p2» diventa «p1, p2, p4»
  negozio.spento = true; spunta(f, 'p4'); spunta(f, 'p3'); await avanza(100); f.chiudi({ crash: true });
  const g = await apri({ stato: f.stato }); await avanza(4000);
  assert.deepEqual(g.stato.collections[0].products, ['p1', 'p2', 'p4', 'p3']);
  spunta(g, 'p3'); await avanza(1000); // «p1, p2, p4, p3» torna «p1, p2, p4»
  negozio.spento = false; negozio.guasto = () => null; await avanza(60000);
  await inviaTutte(g);
  assert.deepEqual(negozio.collezioni[0].prodotti.map(p => p.id), ['p1', 'p2', 'p4'], 'p3 era stato tolto per ultimo');
});

test('«Invia» di una modifica presa da una finestra chiusa: l’esito è quello vero anche se il server risponde subito', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna', { note: 'PRIMA' }));
  for (const [guasto, esito, tipo, nelDatabase] of [[{ stato: 502, dopo: true }, 'inviata', undefined, 'DOPO'], [{ stato: 409, messaggio: 'Occupato.' }, 'non-inviata', 'rifiuto', 'PRIMA']]) {
    negozio.clienti[0].note = 'PRIMA';
    const g = await pronta({ stato: await lasciata(f => nota(f, 'cus_a', 'DOPO')) });
    negozio.ritardo = negozio.ritorno = () => 0;
    negozio.guasto = r => (r.metodo === 'POST' ? guasto : null);
    const e = await invia(g, primaRiga(g));
    assert.deepEqual([e.esito, e.tipo, negozio.clienti[0].note], [esito, tipo, nelDatabase]);
    for (const r of righe(g)) g.moduli.scartaAttesa(r.chiave);
    g.chiudi(); negozio.guasto = () => null; await avanza(1000);
  }
});

test('L’orologio del computer rimesso indietro fra due finestre non fa rileggere senza fine', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna', { note: 'PRIMA' }));
  const stato = await lasciata(f => nota(f, 'cus_a', 'DOPO'));
  tempo.ora -= 3600e3; for (const x of tempo.coda.values()) x.quando -= 3600e3;
  negozio.clienti[0].note = 'DOPO'; // intanto è arrivata
  const g = await pronta({ stato }), prima = negozio.letture.length;
  await avanza(60000);
  assert.ok(negozio.letture.slice(prima).filter(r => r.via === '/api/m/clienti').length <= 2);
  assert.deepEqual(righe(g), []);
});

test('La stessa modifica lasciata da due finestre, e il server la rifiuta: si legge il motivo', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna', { note: 'PRIMA' }));
  const a = await pronta(), b = await pronta({ stato: a.stato });
  negozio.guasto = spenta; nota(a, 'cus_a', 'DOPO'); await avanza(3000); nota(b, 'cus_a', 'DOPO'); await avanza(3000); a.chiudi(); b.chiudi();
  negozio.guasto = () => null;
  const g = await pronta({ stato: b.stato });
  assert.equal(righe(g).length, 2);
  negozio.guasto = r => (r.metodo === 'POST' ? { stato: 400, messaggio: 'Nota troppo lunga.' } : null);
  const e = await invia(g, primaRiga(g));
  assert.deepEqual([e.esito, e.motivo], ['non-inviata', 'Nota troppo lunga.']);
});

test('Una richiesta vecchia ancora in viaggio: «Invia» aspetta un minuto, se no arrivando per ultima coprirebbe il valore nuovo', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna', { note: 'PRIMA' }));
  const f = await pronta();
  let volte = 0;
  negozio.ritardo = r => (r.metodo === 'GET' ? 5 : ++volte === 1 ? 20000 : 50);
  nota(f, 'cus_a', 'SECONDA'); await avanza(400); nota(f, 'cus_a', 'TERZA'); await avanza(100); f.chiudi({ crash: true });
  const g = await apri({ stato: f.stato }); await avanza(6000);
  assert.equal((await invia(g, primaRiga(g))).esito, 'in-viaggio');
  await avanza(90000);
  assert.deepEqual([negozio.clienti[0].note, notaDi(g, 'cus_a'), primaRiga(g).stato], ['SECONDA', 'SECONDA', 'senza-risposta'], 'la vecchia è arrivata, la pagina la mostra e la nuova si può inviare');
  assert.equal((await invia(g, primaRiga(g), true)).esito, 'inviata');
  assert.deepEqual([negozio.clienti[0].note, righe(g)], ['TERZA', []]);
});

test('Una presa confermata tardi da un disco lentissimo si confronta lo stesso col database', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna', { note: 'PRIMA' }));
  const stato = await lasciata(f => nota(f, 'cus_a', 'DOPO'));
  negozio.clienti[0].note = 'DOPO';
  disco.latenza = m => (m === 'readwrite' ? 8000 : 2);
  const g = await apri({ stato }); await avanza(4000);
  disco.latenza = 2; await avanza(20000);
  assert.deepEqual([righe(g), sulDisco()], [[], []]);
});

test('Una modifica arrivata con la risposta persa si vede anche nell’altra finestra aperta', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna', { note: 'PRIMA' }));
  const f = await pronta(), g = await pronta({ stato: f.stato });
  negozio.guasto = r => (r.metodo === 'POST' ? { stato: 502, dopo: true } : null);
  nota(f, 'cus_a', 'DOPO'); await avanza(10000);
  assert.deepEqual([notaDi(f, 'cus_a'), notaDi(g, 'cus_a')], ['DOPO', 'DOPO']);
});

test('Se il salvataggio ha un avviso, la frase di successo della pagina non lo copre', async () => {
  const f = await pronta();
  const campagna = { id: 'm17', name: 'Saldi di gennaio', kind: 'Email', status: 'scheduled', date: 1768262400000, audience: 0, opens: 0, clicks: 0, orders: 0, revenue: 0, subject: 'Si parte', code: null, budget: null, ends: null };
  crea(f, 'campaigns', campagna);
  const programmata = f.moduli.confermato('campaigns'); // la pagina: «Saldi di gennaio scheduled for 13 Jan»
  assert.equal(await attendi(programmata), false);
  assert.match(avvisiDi(f).at(-1), /salvata come bozza: non viene programmata né inviata/);
  crea(f, 'customers', clienteNuovo('c1', 'Dora')); // senza niente da avvisare la frase resta
  assert.equal(await attendi(f.moduli.confermato('customers')), true);
});

test('Un errore del server a ordine già fatto non lo dà per bozza, e non ne crea un altro', async () => {
  for (const guasto of [{ stato: 500, dopo: true, messaggio: 'Errore interno' }, { stato: 502, dopo: true }]) {
    nuovo(); cassaPiena(); negozio.clienti.push(cliente('cus_a', 'Anna', { indirizzi: [{ nome: 'Anna', cognome: 'Prova', indirizzo: 'Via di Prova 1', citta: 'Torino', cap: '10121', paese: 'it', predefinito_spedizione: true }] }));
    const f = await pronta();
    negozio.guasto = r => (r.via.endsWith('/conferma') ? guasto : null);
    crea(f, 'orders', vendita(42, 50, { channel: 'online', customer: 'cus_a', fulfil: 'unfulfilled', method: 'Standard delivery' })); await avanza(8000);
    assert.deepEqual([negozio.ordini.length, negozio.bozze.length, righe(f)], [1, 0, []]);
    assert.match(avvisiDi(f).join(' '), /L’ordine è nel database, ma il server non ha confermato l’ultimo passo/);
    assert.doesNotMatch(avvisiDi(f).join(' '), /rimasto come bozza|Non salvato/);
  }
});

test('Un avviso spento quando le preferenze non sono mai state lette: resta in attesa, e si invia quando il server le dà', async () => {
  conFonti();
  negozio.guasto = r => (r.via.endsWith('/avvisi/preferenze') ? { stato: 500, messaggio: 'Errore interno' } : null);
  const tutti = { orders: true, stock: true, chats: true, returns: true, reviews: true, health: true, digest: true };
  const f = await pronta({ stato: { ...statoVuoto(), settings: { ...statoVuoto().settings, alerts: tutti } } });
  avviso(f, 'stock', false); await avanza(8000);
  assert.deepEqual(righe(f).map(r => [r.campi, r.dopo.alerts.stock, r.baseLetta]), [[['alerts'], false, false]]);
  assert.deepEqual(negozio.scritte(), []);
  negozio.guasto = () => null; await avanza(60000);
  assert.equal((await invia(f, primaRiga(f))).esito, 'inviata');
  assert.deepEqual([spente(), righe(f)], [['scorte'], []]);
});

test('Preferenze degli avvisi non lette alla riapertura, anche una volta sola: l’avviso non salvato resta in attesa', async () => {
  for (const [crash, unaVolta] of [[true, false], [false, false], [false, true]]) {
    nuovo(); conFonti();
    let volte = 0;
    const f = await pronta();
    avviso(f, 'stock', false); memoria.set('lumelle:data', JSON.stringify(f.stato)); await avanza(100); f.chiudi({ crash }); await avanza(500);
    negozio.guasto = r => (r.via.endsWith('/avvisi/preferenze') && (!unaVolta || !volte++) ? { stato: unaVolta ? 502 : 500, messaggio: 'Errore interno' } : null);
    const g = await apri({ stato: f.stato }); await avanza(5000);
    assert.equal(righe(g).length, 1, `chiusa ${crash ? 'per un blocco' : 'dal titolare'}, una volta ${unaVolta}`);
    negozio.guasto = () => null; await avanza(120000);
    assert.equal((await invia(g, primaRiga(g))).esito, 'inviata');
    assert.deepEqual([spente(), righe(g)], [['scorte'], []]);
  }
});

test('Un ripensamento con la richiesta in viaggio resta, anche se intanto si cambia un’altra voce e la finestra si chiude', async () => {
  const casi = [
    [f => avviso(f, 'stock', false), f => avviso(f, 'stock', true), f => avviso(f, 'reviews', false), spente, ['recensioni']],
    [f => spunta(f, 'p3'), f => spunta(f, 'p3'), f => spunta(f, 'p4'), inCollezione, ['p1', 'p2', 'p4']],
  ];
  for (const crash of [false, true]) for (const [sceglie, cambiaIdea, altro, nelDb, voluto] of casi) {
    nuovo(); conFonti();
    const f = await pronta({ stato: conCollezione() });
    negozio.ritardo = r => (r.metodo === 'GET' ? 5 : 2000);
    sceglie(f); await avanza(1000); cambiaIdea(f); await avanza(400); altro(f); await avanza(100);
    f.chiudi({ crash }); await avanza(6000); negozio.ritardo = () => 5;
    const g = await apri({ stato: f.stato }); await avanza(70000);
    assert.equal(righe(g).length, 1);
    assert.equal((await invia(g, primaRiga(g))).esito, 'inviata'); await avanza(1000);
    assert.deepEqual([nelDb(), righe(g)], [voluto, []]);
  }
});

test('La spunta tolta e rimessa a un prodotto non tocca le altre scelte in attesa sulla stessa collezione', async () => {
  const volte = [
    async f => { spunta(f, 'p1'); await avanza(150); spunta(f, 'p1'); },
    async f => { negozio.guasto = () => null; spunta(f, 'p1'); await avanza(150); spunta(f, 'p1'); },
    async f => { negozio.ritardo = r => (r.metodo === 'GET' ? 5 : 2000); spunta(f, 'p1'); await avanza(1000); spunta(f, 'p1'); await avanza(6000); },
  ];
  for (const passi of volte) {
    nuovo();
    const f = await pronta({ stato: conCollezione() });
    negozio.guasto = spenta; spunta(f, 'p3'); await avanza(4000);
    await passi(f); await avanza(6000);
    negozio.guasto = () => null; negozio.ritardo = () => 5;
    assert.ok(righe(f).length, 'p3 è ancora in attesa');
    for (const r of righe(f)) await invia(f, r);
    await avanza(1000);
    assert.deepEqual([inCollezione(), righe(f)], [['p1', 'p2', 'p3'], []]);
  }
});

test('Le voci cambiate altrove restano com’erano lì, anche se la pagina è ferma da un’ora e ne cambia altre', async () => {
  conFonti();
  const f = await pronta({ stato: conCollezione() });
  negozio.fonti[1].attiva = false; negozio.collezioni[0].prodotti = [{ id: 'p1' }, { id: 'p9' }];
  await avanza(3600e3);
  negozio.ritardo = () => 400; negozio.ritorno = () => 100;
  avviso(f, 'stock', false); spunta(f, 'p3'); await avanza(1000); avviso(f, 'reviews', false); spunta(f, 'p4'); await avanza(20000);
  assert.deepEqual([spente(), inCollezione(), righe(f)], [['scorte', 'chat', 'recensioni'], ['p1', 'p3', 'p4', 'p9'], []]);
});

test('«Invia» non riuscito mentre si cambia un’altra voce dello stesso campo: l’esito dice che la modifica resta', async () => {
  for (const guasto of [spenta, r => (r.metodo === 'GET' ? null : { stato: 400, messaggio: 'No.' })]) {
    nuovo(); conFonti();
    const f = await pronta();
    negozio.guasto = spenta; avviso(f, 'stock', false); await avanza(4000);
    negozio.guasto = guasto; negozio.ritardo = r => (r.metodo === 'GET' ? 5 : 3000);
    const esito = f.moduli.inviaAttesa(primaRiga(f).chiave); await avanza(1500); avviso(f, 'reviews', false);
    assert.equal((await attendi(esito)).esito, 'in-modifica'); await avanza(20000);
    assert.deepEqual(righe(f).map(r => [r.dopo.alerts.stock, r.dopo.alerts.reviews]), [[false, false]]);
  }
});

test('Se nemmeno la domanda «l’ordine c’è?» ha risposta, non si dice che è rimasta la bozza', async () => {
  cassaPiena(); negozio.clienti.push(cliente('cus_a', 'Anna', { indirizzi: [{ nome: 'Anna', cognome: 'Prova', indirizzo: 'Via di Prova 1', citta: 'Torino', cap: '10121', paese: 'it', predefinito_spedizione: true }] }));
  const f = await pronta();
  let volte = 0;
  negozio.guasto = r => (r.via.endsWith('/conferma') ? { stato: 500, dopo: true, messaggio: 'Errore interno' } : r.metodo === 'GET' && /\/ordini\/ord_/.test(r.via) && !volte++ ? { stato: 502 } : null);
  crea(f, 'orders', vendita(42, 50, { channel: 'online', customer: 'cus_a', fulfil: 'unfulfilled', method: 'Standard delivery' })); await avanza(8000);
  assert.ok(volte > 0, 'la domanda è partita');
  assert.deepEqual([negozio.ordini.length, negozio.bozze.length, righe(f).map(r => r.operazione)], [1, 0, ['crea']]);
  assert.match(avvisiDi(f).join(' '), /Non si sa se l’ordine è nato dalla bozza/);
  assert.doesNotMatch(avvisiDi(f).join(' '), /rimasto come bozza/);
});

test('Una carta spenta o una richiesta chiusa prima che la creazione parta: il resto segue da solo', async () => {
  negozio.clienti.push(cliente('cus_a', 'Anna'));
  const f = await pronta();
  negozio.ritardo = r => (r.metodo === 'GET' ? 100 : 1500);
  nota(f, 'cus_a', 'un altro salvataggio, lento'); await avanza(400);
  crea(f, 'giftcards', { id: 'g1', last4: 'ZZZZ', initial: 50, balance: 50, issued: 1, active: true });
  crea(f, 'tickets', { id: 't1', t: 1, subject: 'Prova', body: 'x', topic: 'Orders', status: 'open' }); await avanza(400);
  f.cambia(s => { s.giftcards = s.giftcards.map(x => ({ ...x, active: false })); s.tickets = s.tickets.map(x => ({ ...x, status: 'closed' })); });
  await avanza(30000);
  assert.deepEqual([negozio.carte.map(c => c.stato), negozio.richieste.map(r => r.stato)], [['annullata'], ['chiusa']]);
  assert.deepEqual(righe(f), []);
});

test('Una carta regalo per un cliente ancora in attesa non nasce senza destinatario', async () => {
  const f = await pronta();
  negozio.ritardo = r => (r.metodo === 'GET' ? 5 : 1500);
  negozio.guasto = spenta;
  crea(f, 'customers', clienteNuovo('c1', 'Dora Neri')); await avanza(500);
  crea(f, 'giftcards', { id: 'g1', last4: 'ZZZZ', initial: 50, balance: 50, customer: 'c1', issued: 1, active: true }); await avanza(12000);
  negozio.guasto = () => null; negozio.ritardo = () => 5;
  const carta = righe(f).find(r => r.elenco === 'giftcards');
  assert.ok(carta, 'la carta è in attesa');
  const e = await invia(f, carta);
  assert.deepEqual([e.esito, e.motivo, negozio.carte], ['non-inviata', 'Cliente non trovato', []]);
  assert.deepEqual(righe(f).map(r => r.elenco).sort(), ['customers', 'giftcards']);
});
