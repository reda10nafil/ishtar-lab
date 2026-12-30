// Coda del catalogo col catalogo vero (S02 dei salvataggi, UX-10): scorte, prezzi e stati cambiati nella pagina Prodotti restano
// sul computer finché il database non li ha, anche chiudendo la finestra. Stesso banco del motore (banco-pannello.mjs).
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { nuovo, apri, avanza, attendi, statoVuoto, disco, memoria, negozio, avvisi, prodotto, righe, avvisiDi, tempo } from './banco-pannello.mjs';
import { vistaAttesa } from '../frontend/ishtar-lab/moduli/attese-vista.mjs';

beforeEach(nuovo);

const apriCatalogo = (x = {}) => apri({ hash: '#/products/catalogue', catalogo: true, moduli: false, ...x });
const pronta = async (x = {}) => { const f = await apriCatalogo(x); await avanza(2000); return f; };
const cambia = (f, id, campi) => f.cambia(s => { const p = s.products.find(x => x.id === id); Object.assign(p, typeof campi === 'function' ? campi(p) : campi); });
const inPagina = (f, id) => f.stato.products.find(p => p.id === id);
const nelDatabase = id => negozio.prodotti.find(p => p.id === id);
const sulDisco = () => [...disco.dati.values()].map(r => [r.id, r.stato, Object.keys(r.voce.campi).join() || r.voce.movimenti.map(m => m.differenza).join()]).sort();
const vista = (f, i = 0) => { const r = righe(f)[i]; return r && vistaAttesa(r, { letto: false }); };
const modifiche = () => negozio.scritture.filter(r => r.via === '/api/catalogo' && r.corpo.modifica).map(r => r.corpo.modifica);
const scrive = r => r.metodo !== 'GET';
const con = (...ids) => { negozio.prodotti = ids.map(id => prodotto(id)); };

/* ───────────── Ciò che il server rifiuta ───────────── */

test('Una modifica rifiutata resta anche se si chiude mentre le altre si stanno salvando', async () => {
  con('p1', 'p2', 'p3', 'p4');
  const f = await pronta();
  negozio.ritardo = r => (scrive(r) ? 500 : 5);
  negozio.guasto = r => (r.corpo?.modifica?.id === 'p1' ? { stato: 400, messaggio: 'Prezzo fuori dal listino.' } : null);
  for (const id of ['p1', 'p2', 'p3', 'p4']) cambia(f, id, { price: 20 });
  await avanza(1000);
  f.chiudi({ crash: true });
  await avanza(1000);
  assert.deepEqual(sulDisco().map(x => x.slice(0, 2)), [['p1', 'rifiutata'], ['p2', 'in-coda'], ['p3', 'in-coda'], ['p4', 'in-coda']]);
  const g = await pronta();
  await avanza(5000);
  assert.deepEqual(['p2', 'p3', 'p4'].map(id => nelDatabase(id).price), [20, 20, 20]);
  assert.equal(nelDatabase('p1').price, 10);
  assert.deepEqual(righe(g).map(r => [r.id, r.stato, r.voce.campi.price.dopo]), [['p1', 'rifiutata', 20]]);
  assert.match(vista(g).testo, /Prezzo fuori dal listino\./);
  assert.deepEqual(vista(g).azioni, ['scarta']);
});

test('Un valore riscritto mentre il primo viene rifiutato parte da solo e non lascia una riga vuota', async () => {
  const f = await pronta();
  negozio.ritardo = r => (scrive(r) ? 500 : 5);
  cambia(f, 'p1', { price: 0 }); // il server lo rifiuta
  await avanza(500);
  cambia(f, 'p1', { price: 12 });
  await avanza(5000);
  assert.equal(nelDatabase('p1').price, 12);
  assert.deepEqual(righe(f), []);
  assert.deepEqual(sulDisco(), []);
});

test('Una variazione già ricevuta, con la risposta persa, non viene dichiarata rifiutata insieme a quella dopo', async () => {
  const f = await pronta();
  let prima = true;
  negozio.guasto = r => (scrive(r) && prima ? ((prima = false), { stato: 502, dopo: true }) : null);
  cambia(f, 'p1', p => ({ stock: p.stock + 3 }));
  await avanza(400);
  assert.equal(nelDatabase('p1').stock, 8, 'il +3 è arrivato, la risposta no');
  nelDatabase('p1').stock = 0; // intanto si vende tutto da un’altra parte
  cambia(f, 'p1', p => ({ stock: p.stock - 1 }));
  await avanza(10000);
  assert.equal(nelDatabase('p1').stock, 0);
  assert.deepEqual(righe(f).map(r => r.voce.movimenti.map(m => m.differenza)), [[-1]], 'in attesa solo il −1');
  assert.equal(inPagina(f, 'p1').stock, 0, 'la pagina torna ai valori del database');
});

test('Un prezzo rifiutato e una variazione di scorte della stessa modifica: ognuno per conto suo', async () => {
  const f = await pronta();
  negozio.guasto = r => (r.corpo?.modifica?.campi.price ? { stato: 400, messaggio: 'Prezzo fuori dal listino.' } : null);
  cambia(f, 'p1', p => ({ price: 99, stock: p.stock + 2 }));
  await avanza(5000);
  assert.equal(nelDatabase('p1').stock, 7, 'le scorte si salvano');
  assert.equal(nelDatabase('p1').price, 10);
  assert.deepEqual(righe(f).map(r => [Object.keys(r.voce.campi), r.voce.movimenti.length]), [[['price'], 0]]);
});

/* ───────────── Prodotti che mancano ───────────── */

test('La modifica a un prodotto nato in un’altra finestra si riprende e si salva', async () => {
  const f = await pronta(), g = await pronta();
  negozio.prodotti.push(prodotto('nuovo', { name: 'Cappotto lungo' }));
  await attendi(f.catalogo.leggi());
  assert.equal(inPagina(g, 'nuovo'), undefined);
  cambia(f, 'nuovo', { price: 77 });
  await avanza(60);
  f.chiudi({ crash: true });
  await attendi(g.catalogo.adottaCoda());
  await avanza(6000);
  assert.equal(nelDatabase('nuovo').price, 77);
  assert.deepEqual(righe(g), []);
  assert.deepEqual(sulDisco(), []);
  assert.ok(avvisiDi(g).some(x => x.includes('rimaste da una finestra chiusa: «Cappotto lungo»')), 'si dice quale prodotto è cambiato');
});

test('La modifica a un prodotto che non c’è più resta, si dice perché e si può solo scartare', async () => {
  con('p1', 'p2');
  const f = await pronta();
  cambia(f, 'p2', { price: 30 });
  await avanza(60);
  f.chiudi({ crash: true });
  con('p1');
  const g = await pronta();
  await avanza(8000);
  assert.deepEqual(righe(g).map(r => [r.id, r.nome, r.stato]), [['p2', 'Prodotto p2', 'rifiutata']]);
  assert.match(vista(g).testo, /non c’è più nel catalogo/);
  assert.deepEqual(vista(g).azioni, ['scarta']);
  assert.deepEqual(modifiche(), [], 'niente richieste per un prodotto che non c’è');
});

test('Lo stesso per una modifica ancora in coda in questa finestra', async () => {
  con('p1', 'p2');
  const f = await pronta();
  negozio.guasto = r => (scrive(r) ? { stato: 502 } : null);
  cambia(f, 'p2', { price: 30 });
  await avanza(1000);
  con('p1');
  await attendi(f.catalogo.leggi());
  negozio.guasto = () => null;
  await avanza(40000);
  assert.deepEqual(righe(f).map(r => [r.id, r.nome, r.stato, r.voce.campi.price.dopo]), [['p2', 'Prodotto p2', 'rifiutata', 30]]);
  assert.deepEqual(sulDisco(), [['p2', 'rifiutata', 'price']]);
});

/* ───────────── Server spento ───────────── */

test('Riaprendo a server spento la modifica di prima si vede, e parte da sola quando il server risponde', async () => {
  const f = await pronta();
  negozio.spento = true;
  cambia(f, 'p1', { price: 15 });
  await avanza(1000);
  f.chiudi();
  const g = await pronta({ stato: f.stato });
  assert.deepEqual(righe(g).map(r => [r.id, r.voce.campi.price.dopo]), [['p1', 15]], 'si vede anche a catalogo non letto');
  assert.deepEqual(vista(g).azioni, [], 'parte da sola: niente pulsanti');
  negozio.spento = false;
  await avanza(40000);
  assert.equal(nelDatabase('p1').price, 15);
  assert.deepEqual(righe(g), []);
  assert.deepEqual(sulDisco(), []);
  assert.ok(avvisiDi(g).some(x => x.includes('rimaste da una finestra chiusa: «Prodotto p1»')));
});

test('Col database spento a lungo la modifica resta in coda; se l’errore è solo suo finisce fra quelle da guardare', async () => {
  con('p1', 'p2');
  const f = await pronta();
  negozio.guasto = () => ({ stato: 500, messaggio: 'errore interno' });
  cambia(f, 'p1', { price: 15 });
  await avanza(300000);
  assert.deepEqual(righe(f).map(r => r.stato), ['in-riprova'], 'cinque minuti di errori di tutto il server non la scartano');
  negozio.guasto = () => null;
  await avanza(40000);
  assert.equal(nelDatabase('p1').price, 15);
  // Adesso il catalogo si legge, ma il salvataggio di p2 dà sempre errore: dopo qualche tentativo non blocca più gli altri.
  negozio.guasto = r => (r.corpo?.modifica?.id === 'p2' ? { stato: 500, messaggio: 'errore interno' } : null);
  cambia(f, 'p2', { price: 16 }); cambia(f, 'p1', { price: 17 });
  await avanza(300000);
  assert.equal(nelDatabase('p1').price, 17);
  assert.deepEqual(righe(f).map(r => [r.id, r.stato]), [['p2', 'rifiutata']]);
});

/* ───────────── Prima della prima lettura ───────────── */

const vecchio = (x = {}) => ({ ...statoVuoto(), products: [{ id: 'p1', name: 'Prodotto p1', sku: 'P1', stock: 5, price: 10, cost: 4, status: 'active', reorder: 3, incoming: 0, ...x }] });

test('Una modifica fatta mentre il catalogo si sta ancora leggendo si salva appena è letto', async () => {
  negozio.ritorno = r => (r.via === '/api/catalogo' && !scrive(r) ? 3000 : 5);
  const f = await apriCatalogo({ stato: vecchio() });
  await avanza(500);
  cambia(f, 'p1', p => ({ price: 21, stock: p.stock + 1 }));
  await avanza(100);
  assert.deepEqual(sulDisco(), [['p1', 'in-coda', 'price']], 'subito sul computer');
  assert.deepEqual(modifiche(), [], 'non parte prima di aver letto');
  await avanza(5000);
  assert.deepEqual([nelDatabase('p1').price, nelDatabase('p1').stock], [21, 6]);
  assert.deepEqual([inPagina(f, 'p1').price, inPagina(f, 'p1').stock], [21, 6]);
  assert.deepEqual(sulDisco(), []);
});

test('Se intanto il prezzo era cambiato altrove non si sovrascrive: resta in attesa come conflitto', async () => {
  nelDatabase('p1').price = 13; // il browser ricorda ancora 10
  negozio.ritorno = r => (r.via === '/api/catalogo' && !scrive(r) ? 2000 : 5);
  const f = await apriCatalogo({ stato: vecchio() });
  await avanza(500);
  cambia(f, 'p1', { price: 21 });
  await avanza(10000);
  assert.equal(nelDatabase('p1').price, 13);
  assert.equal(inPagina(f, 'p1').price, 13);
  assert.deepEqual(righe(f).map(r => [r.stato, r.voce.campi.price.dopo]), [['in-conflitto', 21]]);
});

test('A server spento una modifica resta in attesa, si vede e non si perde chiudendo', async () => {
  negozio.spento = true;
  const f = await pronta({ stato: vecchio() });
  cambia(f, 'p1', { price: 21 });
  await avanza(200);
  assert.deepEqual(righe(f).map(r => [r.nome, r.stato, r.voce.campi.price.dopo]), [['Prodotto p1', 'in-riprova', 21]]);
  assert.ok(avvisiDi(f).some(x => /resta in attesa e parte da sola/.test(x)), 'non si dice più «non è stata salvata»');
  f.chiudi({ crash: true });
  negozio.spento = false;
  await pronta({ stato: vecchio() });
  await avanza(3000);
  assert.equal(nelDatabase('p1').price, 21);
});

test('Una vendita dimostrativa fatta prima della lettura non entra nella coda del catalogo', async () => {
  negozio.spento = true;
  const f = await pronta({ stato: vecchio() });
  f.cambia(s => { s.orders = [...s.orders, { id: '1', n: 1, lines: [{ pid: 'p1', qty: 1 }] }]; s.products[0].stock -= 1; });
  await avanza(200);
  assert.deepEqual(sulDisco(), []);
  assert.deepEqual(avvisiDi(f).filter(x => /in attesa/.test(x)), []);
});

/* ───────────── Più finestre ───────────── */

test('Due letture che tornano in ordine inverso: vale la più recente', async () => {
  const f = await pronta();
  let lenta = true;
  negozio.ritorno = r => (!scrive(r) && lenta ? ((lenta = false), 3000) : 5);
  const prima = f.catalogo.leggi();
  await avanza(100);
  nelDatabase('p1').price = 44;
  await attendi(f.catalogo.leggi());
  await attendi(prima);
  await avanza(500);
  assert.equal(inPagina(f, 'p1').price, 44);
});

test('Un salvataggio fatto altrove mentre il catalogo si apre si vede anche qui', async () => {
  const f = await pronta();
  negozio.ritorno = r => (r.da === 'lenta' && r.via === '/api/catalogo' && !scrive(r) ? 2000 : 5);
  const g = await apriCatalogo({ nome: 'lenta', moduli: true }); // i messaggi delle altre finestre li riceve il motore
  await avanza(300);
  cambia(f, 'p1', { price: 33 });
  await avanza(8000);
  assert.equal(nelDatabase('p1').price, 33);
  assert.equal(inPagina(g, 'p1').price, 33);
});

test('Ogni salvataggio del catalogo, da qualunque comando, si vede nelle altre finestre, senza una lettura a riga', async () => {
  con('p1', 'p2');
  const f = await pronta(), g = await pronta({ moduli: true });
  f.catalogo.strumenti();
  await avanza(1);
  await attendi(f.api('/api/catalogo', { product: { name: 'Prodotto nuovo', sku: 'N', category: 'Abiti', price: 5, stock: 1 } }));
  await avanza(3000);
  assert.ok(g.stato.products.some(p => p.name === 'Prodotto nuovo'));
  const letture = () => negozio.letture.filter(r => r.da === g.nome && r.via === '/api/catalogo').length, prima = letture();
  for (let i = 0; i < 100; i++) await attendi(f.api('/api/catalogo', { modifica: { id: 'p2', sku: 'P2', campi: { reorder: { prima: [i ? i - 1 : 3], dopo: i } }, movimenti: [] } }));
  await avanza(5000);
  assert.equal(inPagina(g, 'p2').reorder, 99, 'alla fine è in pari');
  assert.ok(letture() - prima <= 6, `${letture() - prima} letture per cento salvataggi`);
});

test('Una modifica fatta qui allo stesso prodotto mentre si riprende quella di una finestra chiusa: contano tutte e due', async () => {
  const f = await pronta(), g = await pronta();
  negozio.guasto = r => (scrive(r) && r.da === f.nome ? { stato: 502 } : null);
  cambia(f, 'p1', p => ({ stock: p.stock + 2, price: 12 }));
  await avanza(600);
  f.chiudi({ crash: true });
  disco.latenza = 300;
  const ripresa = g.catalogo.adottaCoda();
  await avanza(400);
  cambia(g, 'p1', { price: 15 });
  await attendi(ripresa);
  await avanza(10000);
  assert.equal(nelDatabase('p1').price, 15, 'la decisione più recente');
  assert.equal(nelDatabase('p1').stock, 7, 'le scorte della finestra chiusa');
  assert.deepEqual(righe(g).map(r => [r.stato, r.voce.campi.price?.dopo, r.voce.movimenti.length]), [['in-conflitto', 12, 0]], 'il prezzo di prima si decide a mano');
});

test('Due finestre chiuse con modifiche allo stesso prodotto: si salvano una dopo l’altra', async () => {
  const f = await pronta(), g = await pronta();
  cambia(f, 'p1', p => ({ stock: p.stock + 2 })); cambia(g, 'p1', { price: 14 });
  await avanza(60);
  f.chiudi({ crash: true }); g.chiudi({ crash: true });
  assert.equal(sulDisco().length, 2);
  const h = await pronta();
  await avanza(5000);
  assert.deepEqual([nelDatabase('p1').stock, nelDatabase('p1').price], [7, 14]);
  assert.deepEqual([inPagina(h, 'p1').stock, inPagina(h, 'p1').price], [7, 14]);
  assert.deepEqual(sulDisco(), []);
});

test('Una finestra che si chiude appena dopo aver ripreso una coda non la perde', async () => {
  const f = await pronta();
  cambia(f, 'p1', { price: 18 });
  await avanza(60);
  f.chiudi({ crash: true });
  negozio.spento = true;
  const g = await pronta();
  assert.equal(righe(g).length, 1);
  g.chiudi({ crash: true });
  const h = await pronta();
  assert.deepEqual(righe(h).map(r => r.voce.campi.price.dopo), [18]);
  negozio.spento = false;
  await avanza(40000);
  assert.equal(nelDatabase('p1').price, 18);
  assert.deepEqual(sulDisco(), []);
});

test('Col disco pieno la coda di una finestra chiusa resta dov’è e si riprende dopo, una volta sola', async () => {
  const f = await pronta(), g = await pronta();
  cambia(f, 'p1', p => ({ stock: p.stock + 2 }));
  await avanza(60);
  f.chiudi({ crash: true });
  disco.guasto = 'QuotaExceededError';
  await attendi(g.catalogo.adottaCoda()); await attendi(g.catalogo.adottaCoda());
  await avanza(1000);
  assert.deepEqual(modifiche(), []);
  assert.equal(sulDisco().length, 1);
  disco.guasto = null;
  await attendi(g.catalogo.adottaCoda());
  await avanza(5000);
  assert.equal(nelDatabase('p1').stock, 7);
  assert.equal(modifiche().length, 1);
  assert.deepEqual(sulDisco(), []);
});

test('In «Dati demo» la coda di una finestra chiusa non si tocca e niente parte', async () => {
  const f = await pronta();
  cambia(f, 'p1', { price: 19 });
  await avanza(60);
  f.chiudi({ crash: true });
  memoria.set('ishtar:modalita-dati', 'demo');
  const g = await pronta();
  cambia(g, 'p1', { price: 1 });
  await avanza(60000);
  assert.deepEqual(modifiche(), []);
  assert.deepEqual(sulDisco(), [['p1', 'in-coda', 'price']]);
  assert.deepEqual(righe(g), []);
});

test('L’avviso del motore sulle modifiche in attesa non copre quello del catalogo sui prodotti ripresi', async () => {
  con('p1', 'p2');
  const f = await apriCatalogo({ moduli: true });
  await avanza(4000);
  negozio.guasto = r => (scrive(r) ? { stato: 502 } : null);
  cambia(f, 'p1', { price: 18 });
  f.cambia(s => { s.pages = [...s.pages, { id: 'g1', title: 'Chi siamo', path: '/chi-siamo', body: 'testo', status: 'draft', updated: 1 }]; });
  await avanza(1500);
  f.chiudi({ crash: true });
  negozio.guasto = () => null;
  const g = await apriCatalogo({ moduli: true });
  await avanza(15000);
  const miei = avvisi.filter(a => a.da === g.nome), prodotti = miei.find(a => a.testo.includes('«Prodotto p1»')), attesa = miei.find(a => a.testo.startsWith('1 modifica in attesa'));
  assert.ok(prodotti && attesa, JSON.stringify(miei.map(a => a.testo)));
  assert.ok(Math.abs(attesa.alle - prodotti.alle) >= 4000, 'ognuno resta leggibile, chiunque parli per primo');
  assert.deepEqual(righe(g).map(r => [r.elenco, r.operazione]), [['pages', 'crea']]);
});

/* ───────────── Lo stesso prodotto cambiato di nuovo dopo aver riaperto (riverifica del 30/12/2026) ───────────── */

// A server spento la pagina riaperta mostra ancora la modifica di prima (sta nello stato del browser): la seconda parte da lì.
for (const [cosa, partenza, prima, dopo, atteso, inviate] of [
  ['prezzo corretto due volte', {}, { price: 15 }, { price: 16 }, [16, 5, 0], 1],
  ['scorte aggiunte e poi tolte', { stock: 0 }, p => ({ stock: p.stock + 5 }), p => ({ stock: p.stock - 3 }), [10, 2, 0], 1],
  ['merce ordinata e poi ricevuta', {}, p => ({ incoming: p.incoming + 6 }), p => ({ stock: p.stock + 6, incoming: p.incoming - 6 }), [10, 11, 0], 1],
  ['prezzo cambiato e rimesso com’era', {}, { price: 15 }, { price: 10 }, [10, 5, 0], 0],
]) test(`A server spento, chiudendo e riaprendo: ${cosa}, vale l’ultima decisione`, async () => {
  Object.assign(nelDatabase('p1'), partenza);
  const f = await pronta();
  negozio.spento = true;
  cambia(f, 'p1', prima);
  await avanza(60);
  f.chiudi({ crash: true });
  const g = await pronta({ stato: f.stato });
  cambia(g, 'p1', dopo);
  await avanza(1500);
  negozio.spento = false;
  const da = modifiche().length;
  await avanza(120000);
  const leggi = p => [p.price, p.stock, p.incoming];
  assert.deepEqual(leggi(nelDatabase('p1')), atteso);
  assert.deepEqual(leggi(inPagina(g, 'p1')), atteso);
  assert.equal(modifiche().length - da, inviate, 'una modifica sola, come se la finestra non si fosse chiusa');
  assert.deepEqual([righe(g), sulDisco()], [[], []]);
});

test('Due finestre con due prezzi diversi dello stesso prodotto non si fondono: vale quello della finestra aperta, l’altro si vede', async () => {
  const f = await pronta(), g = await pronta();
  negozio.spento = true;
  cambia(f, 'p1', { price: 15 }); await avanza(1000);
  cambia(g, 'p1', { price: 16 }); await avanza(1000);
  f.chiudi({ crash: true });
  await attendi(g.catalogo.adottaCoda());
  negozio.spento = false;
  await avanza(120000);
  assert.equal(nelDatabase('p1').price, 16);
  assert.deepEqual(righe(g).map(r => [r.stato, r.voce.campi.price.dopo]), [['in-conflitto', 15]]);
});

/* ───────────── Che cosa si vede dopo un rifiuto (riverifica del 30/12/2026) ───────────── */

test('Una parte rifiutata e il resto sospeso: la pagina mostra il valore del database, e l’avviso non dice di aver riletto', async () => {
  const f = await pronta();
  nelDatabase('p1').price = 11; // cambiato altrove
  let n = 0; negozio.guasto = r => (scrive(r) && ++n >= 2 ? { stato: 502, messaggio: 'server dei dati spento' } : null);
  cambia(f, 'p1', p => ({ price: 12, stock: p.stock + 1 }));
  await avanza(3000);
  assert.deepEqual([inPagina(f, 'p1').price, inPagina(f, 'p1').stock], [11, 6], 'il prezzo del server, con la variazione ancora in coda');
  const detto = avvisiDi(f).join(' ');
  assert.match(detto, /non salvata/); assert.doesNotMatch(detto, /Catalogo ricaricato/);
  // Il titolare rimette il prezzo partendo da ciò che vede: quando il server torna è quello che resta.
  cambia(f, 'p1', { price: 13 }); negozio.guasto = () => null;
  await avanza(60000);
  assert.deepEqual([nelDatabase('p1').price, nelDatabase('p1').stock], [13, 6]);
});

test('Un prezzo sbagliato corretto mentre la richiesta è in viaggio: si salva quello giusto e non si dice che non è riuscito', async () => {
  const f = await pronta();
  negozio.ritardo = r => (scrive(r) ? 500 : 5);
  negozio.guasto = r => (r.corpo?.modifica?.campi?.price?.dopo < 0 ? { stato: 400, messaggio: 'Prezzo non valido.' } : null);
  cambia(f, 'p1', { price: -5 }); await avanza(400);
  cambia(f, 'p1', { price: 12 }); await avanza(5000);
  assert.equal(nelDatabase('p1').price, 12);
  assert.deepEqual([avvisiDi(f), righe(f)], [[], []]);
});

test('Un prodotto che il server non riesce mai a salvare non tiene fermi gli altri per minuti', async () => {
  con('p1', 'p2');
  const f = await pronta();
  negozio.guasto = r => (r.corpo?.modifica?.id === 'p1' ? { stato: 500, messaggio: 'Errore interno.' } : null);
  cambia(f, 'p1', { price: 20 }); await avanza(400);
  for (let i = 0; i < 6; i++) { cambia(f, 'p1', p => ({ stock: p.stock + 1 })); await avanza(1500); }
  cambia(f, 'p2', { price: 30 });
  await avanza(60000);
  assert.equal(nelDatabase('p2').price, 30, 'l’altro prodotto si salva entro un minuto');
  // Ogni pezzo di p1 è fra le modifiche in attesa: niente sparisce.
  const attese = righe(f);
  assert.deepEqual([...new Set(attese.map(r => r.id))], ['p1']);
  assert.equal(attese.reduce((n, r) => n + r.voce.movimenti.reduce((a, m) => a + m.differenza, 0), 0), 6);
  assert.equal(attese.some(r => r.voce.campi.price?.dopo === 20), true);
});

/* ───────────── Disco lento, risposte a metà, riletture che non riescono (riverifica del 30/12/2026) ───────────── */

test('Chiuso il motore prima del catalogo: i due avvisi d’apertura si aspettano anche se parla per primo il motore', async () => {
  con('p1');
  const f = await apriCatalogo({ moduli: true });
  await avanza(4000);
  negozio.guasto = r => (scrive(r) ? { stato: 502 } : null);
  cambia(f, 'p1', { price: 18 });
  f.cambia(s => { s.pages = [...s.pages, { id: 'g1', title: 'Chi siamo', path: '/chi-siamo', body: 'testo', status: 'draft', updated: 1 }]; });
  await avanza(1500);
  f.chiudi({ crash: true });
  negozio.guasto = () => null; negozio.ritardo = r => (r.via === '/api/catalogo' ? 1500 : 100); // il catalogo arriva dopo gli elenchi
  const g = await apriCatalogo({ moduli: true });
  await avanza(20000);
  const alle = testo => avvisi.find(a => a.da === g.nome && a.testo.includes(testo))?.alle;
  const attesa = alle('1 modifica in attesa'), prodotti = alle('«Prodotto p1»');
  assert.ok(attesa < prodotti, 'il motore ha parlato per primo');
  assert.ok(prodotti - attesa >= 4000);
});

for (const lento of [4000, 6000, 20000]) test(`Il disco impiega ${lento / 1000} secondi a passare la coda di una finestra chiusa: la modifica si salva da qui, una volta sola`, async () => {
  const f = await pronta(), g = await pronta();
  cambia(f, 'p1', p => ({ price: 12, stock: p.stock + 3 }));
  await avanza(100); // prima dei 250 ms dell'invio
  f.chiudi({ crash: true });
  disco.latenza = modo => (modo === 'readwrite' ? lento : 2);
  g.catalogo.adottaCoda();
  await avanza(lento + 1000);
  disco.latenza = 2;
  for (let i = 0; i < 4; i++) { g.catalogo.adottaCoda(); await avanza(30000); }
  assert.deepEqual([nelDatabase('p1').price, nelDatabase('p1').stock], [12, 8]);
  assert.deepEqual([righe(g), sulDisco()], [[], []]);
});

test('Disco lento all’apertura: vale la modifica fatta per ultima, e quella di prima non sparisce', async () => {
  for (const ms of [250, 500, 2000]) {
    con('p1');
    const f = await pronta();
    cambia(f, 'p1', { price: 15 });
    await avanza(120);
    f.chiudi({ crash: true });
    disco.latenza = ms;
    const g = await apriCatalogo({ stato: f.stato });
    await avanza(1200);
    cambia(g, 'p1', { price: 16 });
    await avanza(60000);
    assert.deepEqual([nelDatabase('p1').price, inPagina(g, 'p1').price], [16, 16], `disco a ${ms} ms`);
    // Col disco lentissimo la pagina mostrava ancora 10 quando si è scritto 16: le due scelte sono alternative, e la prima si vede.
    assert.deepEqual(righe(g).map(r => [r.stato, r.voce.campi.price.dopo]), ms > 500 ? [['in-conflitto', 15]] : [], `disco a ${ms} ms`);
    disco.latenza = 2;
    await avanza(10000);
    g.chiudi();
  }
});

test('Il server salva e la risposta si interrompe: niente «non salvata», niente doppioni', async () => {
  for (const interrotta of [true, '{"prodotto":{"id":']) {
    con('p1');
    const f = await pronta();
    let n = 0;
    negozio.guasto = r => (scrive(r) && !n++ ? { interrotta } : null);
    cambia(f, 'p1', p => ({ price: 12, stock: p.stock + 3 }));
    await avanza(60000);
    assert.ok(n >= 1);
    assert.deepEqual([nelDatabase('p1').price, nelDatabase('p1').stock, inPagina(f, 'p1').price, inPagina(f, 'p1').stock], [12, 8, 12, 8]);
    assert.deepEqual([righe(f), sulDisco()], [[], []]);
    assert.doesNotMatch(avvisiDi(f).join(' '), /non salvata/);
    f.chiudi();
  }
});

test('Una vendita alla cassa con un prodotto ancora in coda: la rilettura non cancella ciò che la pagina ha in mano', async () => {
  con('p1', 'p2');
  const f = await pronta({ moduli: true });
  await avanza(4000);
  negozio.guasto = r => (r.corpo?.modifica ? { stato: 502 } : null);
  cambia(f, 'p1', { price: 18 });
  await avanza(1000);
  await attendi(Promise.resolve(f.catalogo.rileggiAltrove()));
  await avanza(1000);
  assert.equal(inPagina(f, 'p1').price, 18);
  assert.deepEqual(righe(f).map(r => [r.id, r.stato]), [['p1', 'in-riprova']]);
  negozio.guasto = () => null;
  await avanza(60000);
  assert.deepEqual([nelDatabase('p1').price, righe(f)], [18, []]);
});

test('La rilettura dopo un salvataggio fatto altrove non riesce la prima volta: riprova da sola', async () => {
  const a = await pronta({ moduli: true }), b = await pronta({ moduli: true });
  await avanza(4000);
  let n = 0;
  negozio.guasto = r => (r.metodo === 'GET' && r.via === '/api/catalogo' && r.da === b.nome && !n++ ? { stato: 502 } : null);
  cambia(a, 'p1', { price: 12 });
  await avanza(120000);
  assert.equal(n > 1, true, 'la prima rilettura è fallita');
  assert.equal(inPagina(b, 'p1').price, 12);
});

test('A server spento, un gesto che non tocca i prodotti non dice che una modifica ai prodotti resta in attesa', async () => {
  con('p1', 'p2');
  negozio.spento = true;
  const mezzo = { id: 'p2', name: 'Prodotto p2', sku: 'P2', stock: 5, price: 10 }; // stato vecchio del browser: mancano dei campi
  const f = await apriCatalogo({ stato: { ...statoVuoto(), products: [prodotto('p1'), mezzo] } });
  await avanza(1500);
  f.cambia(s => { s.theme = 'scuro'; });
  await avanza(1500);
  assert.deepEqual([sulDisco(), avvisiDi(f).filter(x => /resta|attesa/.test(x))], [[], []]);
});

/* ───────────── Controllo indipendente del 30/12/2026 ───────────── */

// Più sessioni chiuse una dopo l'altra, ognuna con una modifica dello stesso prodotto: il server si ferma dopo la prima lettura.
// `persa`: la prima modifica arriva al database e la risposta si perde. Poi il server torna; se c'è `ultima`, la quarta modifica si fa ancora a server spento. `subito`: ogni
// finestra si blocca prima di provare a inviare.
async function sessioni(passi, { persa = false, ultima = null, subito = false } = {}) {
  let stato, f;
  const giu = { stato: 502, messaggio: 'server spento' };
  let daPerdere = persa;
  for (const passo of passi) {
    f = await pronta(stato ? { stato } : {});
    negozio.guasto = r => (daPerdere && scrive(r) ? ((daPerdere = false), { stato: 502, dopo: true }) : giu);
    cambia(f, 'p1', passo);
    await avanza(subito ? 60 : 1500);
    stato = f.stato;
    f.chiudi({ crash: subito });
    await avanza(300);
  }
  if (!ultima) negozio.guasto = () => null;
  f = await pronta({ stato });
  if (ultima) { cambia(f, 'p1', ultima); await avanza(1500); negozio.guasto = () => null; }
  await avanza(180000);
  return f;
}

test('Due sessioni a server spento, «Ordina» e poi «Ricevi»: partono nell’ordine in cui sono state fatte', async () => {
  const f = await sessioni([p => ({ incoming: p.incoming + 6 }), p => ({ stock: p.stock + 6, incoming: p.incoming - 6 })]);
  assert.deepEqual([nelDatabase('p1').stock, nelDatabase('p1').incoming], [11, 0]);
  assert.deepEqual([righe(f), sulDisco()], [[], []]);
});

test('Un prezzo arrivato con la risposta persa e rimesso com’era nella sessione dopo: resta l’ultima scelta', async () => {
  const f = await sessioni([{ price: 15 }, { price: 10 }], { persa: true });
  assert.equal(nelDatabase('p1').price, 10);
  assert.equal(inPagina(f, 'p1').price, 10);
  assert.deepEqual([righe(f), sulDisco()], [[], []]);
});

test('Un prodotto messo in vendita, con la risposta persa, e poi ritirato non resta in vendita', async () => {
  negozio.prodotti = [prodotto('p1', { status: 'draft' })];
  await sessioni([{ status: 'active' }, { status: 'draft' }], { persa: true });
  assert.equal(nelDatabase('p1').status, 'draft');
});

test('Quattro prezzi in quattro sessioni di fila: si salva l’ultimo', async () => {
  const f = await sessioni([{ price: 15 }, { price: 16 }, { price: 17 }], { ultima: { price: 18 } });
  assert.equal(nelDatabase('p1').price, 18);
  assert.deepEqual([righe(f), sulDisco()], [[], []]);
});

test('Tre sessioni che tornano al prezzo di partenza: sul computer non resta una modifica che nessuno ha più', async () => {
  const f = await sessioni([{ price: 15 }, { price: 16 }, { price: 10 }], { subito: true });
  assert.equal(nelDatabase('p1').price, 10);
  assert.deepEqual(modifiche(), [], 'niente da salvare');
  assert.deepEqual([righe(f), sulDisco()], [[], []]);
});

test('Il server dà errori e poi cade: quando torna la modifica si salva, non è rifiutata', async () => {
  for (const [campi, atteso] of [[p => ({ price: 12, stock: p.stock + 3 }), [12, 8]], [{ price: 12 }, [12, 5]]]) {
    nuovo();
    const f = await pronta();
    const inizio = tempo.ora, secondi = () => (tempo.ora - inizio) / 1000;
    // Per 25 secondi falliscono le sole scritture; poi per un minuto tutto il database; poi torna.
    negozio.guasto = r => (secondi() > 90 ? null : secondi() > 25 || scrive(r) ? { stato: 500, messaggio: 'errore interno' } : null);
    cambia(f, 'p1', campi);
    await avanza(300000);
    assert.deepEqual([nelDatabase('p1').price, nelDatabase('p1').stock], atteso);
    assert.deepEqual(righe(f), []);
  }
});

test('Il server torna e la rilettura dopo il salvataggio non riesce la prima volta: riprova da sola', async () => {
  con('p1', 'p2');
  const f = await pronta();
  let giu = true, letture = 0;
  negozio.guasto = r => (giu || (!scrive(r) && !letture++) ? { stato: 502, messaggio: 'server spento' } : null);
  cambia(f, 'p1', { price: 12 });
  await avanza(3000);
  Object.assign(nelDatabase('p2'), { price: 44, stock: 0 }); // intanto, da un altro computer
  giu = false;
  await avanza(120000);
  assert.ok(letture > 0, 'una lettura è fallita dopo il ritorno');
  assert.deepEqual([inPagina(f, 'p2').price, inPagina(f, 'p2').stock], [44, 0]);
});

test('Una modifica fatta adesso non passa per una «rimasta da una finestra chiusa»', async () => {
  const f = await pronta();
  negozio.spento = true;
  cambia(f, 'p1', { price: 15 });
  await avanza(60);
  f.chiudi({ crash: true });
  const g = await pronta({ stato: f.stato });
  cambia(g, 'p1', { price: 10 }); // rimesso com'era: non parte niente
  await avanza(1500);
  negozio.spento = false;
  await avanza(600000);
  const prima = avvisiDi(g).length;
  cambia(g, 'p1', p => ({ stock: p.stock + 1 }));
  await avanza(10000);
  assert.equal(nelDatabase('p1').stock, 6);
  assert.deepEqual(avvisiDi(g).slice(prima).filter(a => /finestra chiusa/.test(a.testo ?? a)), []);
});

test('Molti prezzi provati a server spento, il primo arrivato con la risposta persa: si salva l’ultimo', async () => {
  const f = await pronta();
  let volte = 0;
  negozio.guasto = r => (scrive(r) && !volte++ ? { stato: 502, dopo: true } : { stato: 502, messaggio: 'server spento' });
  for (let i = 1; i <= 24; i++) { cambia(f, 'p1', { price: 100 + i }); await avanza(1100); }
  assert.equal(nelDatabase('p1').price, 101);
  negozio.guasto = () => null;
  await avanza(120000);
  assert.equal(nelDatabase('p1').price, 124);
  assert.deepEqual(righe(f), []);
  assert.ok(modifiche().every(m => !m.campi.price || m.campi.price.prima.length <= 20), 'mai più valori di quanti il server ne accetta');
});
