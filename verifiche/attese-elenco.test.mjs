// La finestra «Origine dei dati» con le sue modifiche in attesa, col motore vero (S02 dei salvataggi, UX-10): che cosa succede
// premendo «Invia» e «Scarta», dove finisce il fuoco della tastiera, che cosa si vede delle altre finestre. Banco del motore
// (banco-pannello.mjs) e pagina minima (dom-minimo.mjs); i testi delle righe sono in moduli-attese-vista.test.mjs.
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { nuovo, apri, apriElenco, avanza, statoVuoto, memoria, negozio, avvisi, cliente, nota, righe } from './banco-pannello.mjs';

beforeEach(nuovo);

const pronta = async (x = {}) => { const f = await apri(x); await avanza(3000); return f; };
const spento = r => (r.metodo === 'GET' ? null : { stato: 502 }); // il server legge ma non scrive
const con = (...nomi) => { for (const n of nomi) negozio.clienti.push(cliente(`cus_${n[0].toLowerCase()}`, n)); };
// Una nota per ogni cliente, non riuscita: resta fra le modifiche in attesa.
async function inAttesa(...nomi) {
  con(...nomi);
  const f = await pronta();
  negozio.guasto = spento;
  for (const n of nomi) { nota(f, `cus_${n[0].toLowerCase()}`, `nota di ${n}`); await avanza(2500); }
  negozio.guasto = () => null;
  avvisi.length = 0;
  const e = await apriElenco(f);
  await avanza(100);
  return { f, e };
}
const scritte = () => negozio.scritte('clienti');

/* ───────────── «Invia» ───────────── */

test('«Invia»: mentre lavora si ferma tutto, poi l’esito si legge nella finestra e la riga esce', async () => {
  const { f, e } = await inAttesa('Anna', 'Bruno');
  assert.equal(e.titolo(), 'Modifiche in attesa (2)');
  assert.deepEqual(e.righe().map(r => [r.titolo, r.campi, r.pulsanti]), [
    ['clienti · Anna Prova', [['nota', 'nota di Anna', '(vuoto)']], ['Invia', 'Scarta']], ['clienti · Bruno Prova', [['nota', 'nota di Bruno', '(vuoto)']], ['Invia', 'Scarta']],
  ]);
  negozio.ritardo = r => (r.metodo === 'GET' ? 5 : 800);
  e.pulsante('Invia').click();
  await avanza(200);
  assert.deepEqual(e.righe().map(r => r.pulsanti), [['Invio… (spento)', 'Scarta (spento)'], ['Invia (spento)', 'Scarta (spento)']], 'un invio alla volta, e la riga resta visibile');
  assert.equal(e.esito(), '');
  await avanza(4000);
  assert.equal(e.esito(), 'Modifica salvata nel database.');
  assert.deepEqual(e.righe().map(r => r.titolo), ['clienti · Bruno Prova']);
  assert.equal(e.fuoco(), 'Modifiche in attesa (1)', 'la riga è uscita: il fuoco va al titolo, non al comando di un’altra riga');
  assert.equal(negozio.clienti[0].note, 'nota di Anna');
  assert.deepEqual(avvisi.filter(a => a.da === f.nome).map(a => a.testo), [], 'niente avviso dietro la finestra');
});

test('Inviata l’ultima, la sezione resta il tempo di leggere l’esito', async () => {
  const { e } = await inAttesa('Anna');
  e.pulsante('Invia').click();
  await avanza(4000);
  assert.deepEqual([e.titolo(), e.esito(), e.righe()], ['Modifiche in attesa (0)', 'Modifica salvata nel database.', []]);
  assert.equal(e.fuoco(), 'Modifiche in attesa (0)');
});

test('Un conflitto si dice, si vede il valore attuale e il fuoco non va su «Invia lo stesso»', async () => {
  const { e } = await inAttesa('Anna');
  negozio.clienti[0].note = 'scritta altrove';
  e.pulsante('Invia').click();
  await avanza(3000);
  assert.match(e.esito(), /^Non inviata: nel database c’è un valore diverso da quello da cui eri partito/);
  assert.deepEqual(e.righe().map(r => [r.campi, r.pulsanti]), [[[['nota', 'nota di Anna', 'scritta altrove']], ['Invia lo stesso', 'Scarta']]]);
  assert.equal(e.fuoco(), 'Modifiche in attesa (1)', 'un Invio di troppo coprirebbe ciò che ha scritto un altro');
  assert.deepEqual(negozio.clienti[0].note, 'scritta altrove');
  e.pulsante('Invia lo stesso').click();
  await avanza(4000);
  assert.equal(negozio.clienti[0].note, 'nota di Anna');
  assert.equal(e.esito(), 'Modifica salvata nel database.');
});

test('Un rifiuto si legge col suo motivo, nell’esito e nella riga, e il fuoco resta su «Invia»', async () => {
  const { e } = await inAttesa('Anna', 'Bruno');
  negozio.guasto = r => (r.metodo === 'GET' ? null : { stato: 400, messaggio: 'Nota troppo lunga.' });
  e.pulsante('Invia', 1).click();
  await avanza(4000);
  assert.equal(e.esito(), 'Rifiutata dal server: Nota troppo lunga.');
  const bruno = e.righe().findIndex(r => r.titolo === 'clienti · Bruno Prova');
  assert.equal(e.righe()[bruno].testo, 'Rifiutata dal server: Nota troppo lunga. Apri la pagina');
  assert.equal(e.righe().length, 2);
  assert.equal(e.doc.activeElement.textContent, 'Invia');
  assert.equal(e.doc.activeElement.closest('li').querySelector('b').textContent, 'clienti · Bruno Prova');
});

test('Col server spento «Invia» lo dice e la modifica resta', async () => {
  const { f, e } = await inAttesa('Anna');
  negozio.spento = true;
  e.pulsante('Invia').click();
  await avanza(8000);
  assert.match(e.esito(), /^Il database non risponde: la modifica resta in attesa/);
  assert.equal(righe(f).length, 1);
  assert.deepEqual(scritte().filter(x => x.includes('nota di Anna')).length, 1, 'solo il tentativo di prima');
  assert.ok(e.doc.activeElement !== e.pulsante('Scarta'), 'mai sul comando che la butta via');
});

test('Se il titolare va altrove durante l’invio, il fuoco non gli viene ripreso', async () => {
  const { e } = await inAttesa('Anna', 'Bruno');
  negozio.ritardo = r => (r.metodo === 'GET' ? 5 : 800);
  e.pulsante('Invia').click();
  await avanza(100);
  e.chiudi.focus();
  await avanza(4000);
  assert.equal(e.doc.activeElement, e.chiudi);
});

/* ───────────── Secondo clic ───────────── */

test('«Scarta» chiede un secondo clic; una rilettura in mezzo non lo azzera', async () => {
  const { f, e } = await inAttesa('Anna');
  e.pulsante('Scarta').click();
  await avanza(100);
  assert.match(e.esito(), /premi di nuovo per confermare/);
  assert.equal(righe(f).length, 1);
  f.window.dispatchEvent(new Event('ishtar:letture')); // una rilettura rifà l'elenco
  await avanza(100);
  assert.deepEqual(e.righe()[0].pulsanti, ['Invia', 'Scarta davvero']);
  assert.equal(e.fuoco(), 'Scarta davvero');
  e.pulsante('Scarta davvero').click();
  await avanza(500);
  assert.deepEqual([righe(f), e.righe(), e.esito()], [[], [], 'Modifica scartata.']);
  assert.equal(negozio.clienti[0].note, '');
});

test('Un doppio clic su «Scarta» non basta, e dopo cinque secondi si ricomincia', async () => {
  const { f, e } = await inAttesa('Anna');
  e.pulsante('Scarta').click(1);
  e.doc.activeElement.click(2);
  await avanza(100);
  assert.equal(righe(f).length, 1);
  await avanza(6000);
  assert.deepEqual([e.righe()[0].pulsanti, e.esito()], [['Invia', 'Scarta'], '']);
  e.pulsante('Scarta').click();
  await avanza(100);
  assert.equal(righe(f).length, 1, 'il primo clic di prima non conta più');
});

test('La conferma vale per una riga sola', async () => {
  const { f, e } = await inAttesa('Anna', 'Bruno');
  e.pulsante('Scarta', 0).click();
  await avanza(100);
  e.pulsante('Scarta', 1).click();
  await avanza(100);
  assert.deepEqual(e.righe().map(r => r.pulsanti[1]), ['Scarta', 'Scarta davvero']);
  assert.equal(righe(f).length, 2);
});

test('Una campagna si invia solo al secondo clic', async () => {
  negozio.campagne.push({ id: 'cmp1', nome: 'Saldi', stato: 'bozza', oggetto: 'Si parte', testo: 'Da oggi al 10 gennaio.', created_at: '2026-12-01T10:00:00Z' });
  const f = await pronta();
  negozio.guasto = r => (r.via.endsWith('/invia') ? { stato: 502 } : null);
  f.cambia(s => { s.campaigns = s.campaigns.map(c => ({ ...c, status: 'live' })); });
  await avanza(3000);
  negozio.guasto = () => null;
  const e = await apriElenco(f);
  await avanza(100);
  const partite = () => negozio.scritte('invia').length;
  assert.equal(partite(), 1);
  assert.match(e.righe()[0].testo, /le email partono subito verso i destinatari/);
  e.pulsante('Invia').click();
  await avanza(1000);
  assert.equal(partite(), 1);
  assert.match(e.esito(), /Le email partono subito/);
  e.pulsante('Invia davvero').click();
  await avanza(4000);
  assert.equal(partite(), 2);
  assert.deepEqual([negozio.campagne[0].stato, e.righe()], ['in_invio', []]);
});

/* ───────────── Che cosa si vede ───────────── */

test('Le modifiche di un’altra finestra aperta si leggono senza comandi e non contano nel titolo; chiusa quella, passano qui', async () => {
  const { f: g } = await inAttesa('Anna');
  const f = await pronta({ stato: g.stato }), e = await apriElenco(f);
  await avanza(100);
  assert.equal(e.titolo(), 'Modifiche in attesa (0)');
  assert.deepEqual(e.altrove().map(r => [r.titolo, r.campi, r.pulsanti]), [['clienti · Anna Prova', [['nota', 'nota di Anna', '(vuoto)']], []]]);
  assert.match(e.sezione.textContent, /In un’altra finestra aperta del pannello ce n’è 1/);
  g.chiudi();
  await avanza(8000);
  assert.deepEqual([e.titolo(), e.altrove(), e.righe().map(r => r.pulsanti)], ['Modifiche in attesa (1)', [], [['Invia', 'Scarta']]]);
});

test('Un elenco mai letto: la modifica si vede senza comandi, poi si può inviare', async () => {
  con('Anna');
  const prima = await pronta();
  prima.chiudi();
  negozio.spento = true;
  const f = await pronta({ stato: prima.stato });
  nota(f, 'cus_a', 'scritta senza server');
  await avanza(1000);
  const e = await apriElenco(f);
  await avanza(100);
  assert.deepEqual(e.righe().map(r => [r.titolo, r.pulsanti]), [['clienti · Anna Prova', []]]);
  assert.match(e.righe()[0].testo, /^Non inviata: il database non è ancora stato letto/);
  negozio.spento = false;
  f.window.dispatchEvent(new Event('online'));
  await avanza(40000);
  assert.deepEqual(e.righe().map(r => r.pulsanti), [['Invia', 'Scarta']]);
  assert.equal(negozio.clienti[0].note, '', 'non parte mai da sola');
});

test('Nella demo si dice solo quante aspettano nei dati reali', async () => {
  const { f: g } = await inAttesa('Anna', 'Bruno');
  g.chiudi();
  memoria.set('ishtar:modalita-dati', 'demo');
  const f = await pronta({ stato: statoVuoto() }), e = await apriElenco(f);
  await avanza(100);
  assert.deepEqual([e.titolo(), e.righe(), e.altrove()], ['', [], []]);
  assert.match(e.sezione.textContent, /^2 modifiche dei dati reali aspettano il database/);
});

test('Senza niente in attesa la sezione non c’è', async () => {
  const f = await pronta(), e = await apriElenco(f);
  await avanza(100);
  assert.equal(e.titolo(), null);
});

test('Un nome scritto da un cliente non diventa codice della pagina', async () => {
  negozio.clienti.push(cliente('cus_x', '<img src=x onerror=alert(1)>'));
  const f = await pronta();
  negozio.guasto = spento;
  nota(f, 'cus_x', '"><b>ciao</b>');
  await avanza(2500);
  const e = await apriElenco(f);
  await avanza(100);
  assert.equal(e.righe()[0].titolo, 'clienti · <img src=x onerror=alert(1)> Prova');
  assert.equal(e.righe()[0].campi[0][1], '"><b>ciao</b>');
  assert.equal(e.sezione.querySelectorAll('img').length, 0);
});

/* ───────────── Riverifica indipendente del 30/12/2026 ───────────── */

test('«Invia lo stesso» vale solo contro il valore che si è letto: se il database cambia ancora, si chiede di nuovo', async () => {
  const { e } = await inAttesa('Anna');
  negozio.clienti[0].note = 'scritta altrove';
  e.pulsante('Invia').click(); await avanza(3000);
  assert.deepEqual(e.righe()[0].campi, [['nota', 'nota di Anna', 'scritta altrove']]);
  negozio.clienti[0].note = 'una terza';
  e.pulsante('Invia lo stesso').click(); await avanza(3000);
  assert.equal(negozio.clienti[0].note, 'una terza', 'nessuno l’ha ancora letta: non si copre');
  assert.deepEqual(e.righe()[0].campi, [['nota', 'nota di Anna', 'una terza']]);
  e.pulsante('Invia lo stesso').click(); await avanza(3000);
  assert.deepEqual([negozio.clienti[0].note, e.righe()], ['nota di Anna', []]);
});

test('Chiusa la finestra durante l’invio, l’esito arriva come avviso', async () => {
  const { f, e } = await inAttesa('Anna');
  negozio.ritardo = r => (r.metodo === 'GET' ? 5 : 800);
  e.pulsante('Invia').click(); await avanza(200);
  e.sezione.closest('dialog').remove();
  await avanza(4000);
  assert.deepEqual(avvisi.filter(a => a.da === f.nome).map(a => a.testo), ['Modifica salvata nel database.']);
});

test('Finestra chiusa e riaperta durante l’invio: un secondo «Invia» non spedisce due volte', async () => {
  const { f, e } = await inAttesa('Anna');
  const prima = scritte().length;
  negozio.ritardo = r => (r.metodo === 'GET' ? 400 : 5);
  e.pulsante('Invia').click(); await avanza(200);
  e.sezione.closest('dialog').remove();
  const e2 = await apriElenco(f); await avanza(50);
  e2.pulsante('Invia')?.click(); await avanza(6000);
  assert.deepEqual([scritte().length - prima, negozio.clienti[0].note, e2.righe()], [1, 'nota di Anna', []]);
});

test('Ciò che un salvataggio non porta si legge nell’esito: l’avviso resterebbe dietro la finestra', async () => {
  const f = await pronta();
  negozio.guasto = r => (r.metodo === 'POST' ? { stato: 422, messaggio: 'Motivo.' } : null);
  f.cambia(s => { s.customers = [{ id: 'c1', name: 'Carla Prova', email: 'carla@prova.test', phone: '', city: 'Lucca', note: '', since: 1, priorOrders: 0, priorSpent: 0, consent: false, tags: ['New'] }, ...s.customers]; });
  await avanza(4000);
  negozio.guasto = () => null;
  const e = await apriElenco(f); await avanza(100);
  e.pulsante('Invia').click(); await avanza(4000);
  assert.match(e.esito(), /^Modifica salvata nel database\. .*città/);
});

test('Impostazioni che vivono solo in questo browser: la riga esce e si dice dove sono', async () => {
  const prima = await pronta(); prima.chiudi();
  negozio.spento = true;
  const f = await apri({ stato: prima.stato }); await avanza(4000);
  f.cambia(s => { s.settings = { ...s.settings, freeShip: 80 }; }); await avanza(1000);
  negozio.spento = false; f.window.dispatchEvent(new Event('online')); await avanza(60000);
  const e = await apriElenco(f); await avanza(100);
  assert.deepEqual(e.righe().map(r => r.campi.map(c => c.slice(0, 2))), [[['spedizione gratuita oltre', '80,00\u00a0€']]]);
  avvisi.length = 0;
  e.pulsante('Invia').click(); await avanza(4000);
  assert.deepEqual([e.righe(), f.stato.settings.freeShip], [[], 80]);
  assert.match(e.esito(), /browser/);
  assert.doesNotMatch(e.esito(), /salvata nel database/);
});

test('Un ordine e una carta per un cliente non ancora salvato: si legge il suo nome, e il collegamento porta all’elenco', async () => {
  const f = await pronta({ hash: '#/customers/c1' });
  negozio.guasto = spento;
  f.cambia(s => { s.customers = [{ id: 'c1', name: 'Carla Verdi', email: 'carla@prova.test', phone: '', city: '', note: '', since: 1, priorOrders: 0, priorSpent: 0, consent: false, tags: ['New'] }, ...s.customers]; });
  await avanza(3000);
  f.cambia(s => { s.giftcards = [{ id: 'g1', last4: 'ZZZZ', initial: 50, balance: 50, customer: 'c1', issued: 1, active: true }, ...s.giftcards]; });
  await avanza(3000);
  const e = await apriElenco(f); await avanza(100);
  assert.deepEqual(e.righe().map(r => r.titolo), ['clienti · Carla Verdi', 'carte regalo · Carla Verdi']);
  assert.equal(e.sezione.querySelectorAll('a[data-apri]')[0].getAttribute('href'), '#/customers');
});

test('Invio tenuto premuto su «Scarta» non conferma da solo', async () => {
  const { e } = await inAttesa('Anna');
  const tasto = (b, repeat) => { let fermato = false; const ev = { key: 'Enter', repeat, target: b, preventDefault() { fermato = true; } }; for (let x = b; x; x = x.sopra) for (const [tipo, g] of x.ascolti) if (tipo === 'keydown') g(ev); return fermato; };
  const b = e.pulsante('Scarta');
  assert.equal(tasto(b, false), false, 'il primo Invio vale');
  assert.equal(tasto(b, true), true, 'le ripetizioni no: il browser non ne fa un clic');
});

test('Una riga nata in italiano si legge in inglese se il pannello è in inglese', async () => {
  const { f } = await inAttesa('Anna');
  f.chiudi();
  const g = await pronta({ stato: f.stato, lingua: 'en' }); await avanza(6000);
  const e = await apriElenco(g); await avanza(100);
  assert.deepEqual([e.titolo(), e.righe().map(r => [r.titolo, r.pulsanti])], ['Pending changes (1)', [['customers · Anna Prova', ['Send', 'Discard']]]]);
});
