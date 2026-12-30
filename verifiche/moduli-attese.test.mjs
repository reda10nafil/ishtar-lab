// S02 dei salvataggi (UX-10): modifiche in attesa che restano sul computer finché il server dei dati del negozio non le
// conferma. Regole pure di moduli/attese.mjs e rilettura sicura (ribasa) di moduli/motore.mjs. Il testo delle righe è in
// moduli-attese-vista.test.mjs, il giro intero nel browser in tools/prove-schermo/prova-salvataggi.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  chiaveViva, chiaveCoda, chiaveAttesa, famiglia, scrive, nomeRiga, diffPagina, aggiornaVive, segnaPartita, dopoPasso, statoDaErrore,
  confronta, riconcilia, inAttesa, orfane, adotta, applicaAttesa, allineaCoda, attesaDaScarto, daMostrare,
  fraseAttese, Diario,
  partitoAltro,
} from '../frontend/ishtar-lab/moduli/attese.mjs';
import { testoSalvataggio } from '../frontend/ishtar-lab/moduli/motore.mjs';
import { ribasa, RIMANDA, NonSupportato, differenzeElenco, piano } from '../frontend/ishtar-lab/moduli/motore.mjs';
import { registraModifica, svuotaCoda } from '../frontend/ishtar-lab/catalogo/collegamento.mjs';
import { registro } from '../frontend/ishtar-lab/moduli/sistema.mjs';
import { annullati } from '../frontend/ishtar-lab/moduli/ordini.mjs';

const F = 'f1';
const clienti = { chiave: 'customers', etichetta: 'clienti', crea() {}, aggiorna() {}, elimina() {} };
const impostazioni = { chiave: 'settings', etichetta: 'impostazioni', tipo: 'oggetto', aggiorna() {} };
const anna = { id: 'c1', name: 'Anna Prova', note: '', tags: [] };
const bruno = { id: 'c2', name: 'Bruno Esempio', note: 'vecchia', tags: ['vip'] };
const mappa = registri => new Map(registri.map(r => [r.chiave, r]));
const errore = (stato, messaggio = 'no') => Object.assign(Error(messaggio), { stato });

test('chiavi e famiglie dei record', () => {
  assert.equal(chiaveViva(F, 'customers', 'c1'), 'v:f1:customers:c1');
  assert.equal(chiaveViva(F, 'settings', ''), 'v:f1:settings:');
  assert.equal(chiaveCoda(F, 'p9'), 'c:f1:p9');
  assert.equal(chiaveAttesa(F, 'x1'), 'a:f1:x1');
  assert.deepEqual(['v:a', 'c:a', 'a:a', 'z:a', undefined].map(k => famiglia({ chiave: k })), ['viva', 'coda', 'attesa', null, null]);
});

test('nel diario solo gli adattatori che scrivono davvero sul server', () => {
  assert.equal(scrive(clienti), true);
  assert.equal(scrive(registro), false, 'il registro delle attività accetta i passi senza scrivere: flag nonScrive');
  assert.equal(scrive(annullati), false, 'ordini annullati: solo lettura');
  assert.equal(nomeRiga({ id: 'x', name: ' Anna ' }), 'Anna');
  assert.equal(nomeRiga({ id: 'x', code: 'SCONTO10' }), 'SCONTO10');
  assert.equal(nomeRiga({ id: 7 }), '7');
  // Un ordine si chiama col suo numero, non col codice sconto usato; una carta regalo con le ultime cifre.
  assert.equal(nomeRiga({ id: 'ord_x', n: 4121, code: 'WELCOME10' }), '#4121');
  assert.equal(nomeRiga({ id: 'g1', last4: 'K7Q2' }), '•• K7Q2');
});

test('differenze della pagina: modifica, creazione, eliminazione, oggetto e ombre', () => {
  const server = new Map([['customers', [anna, bruno]], ['settings', { goal: 10, store: { name: 'N' } }]]);
  const stato = { customers: [{ ...anna, note: 'ciao' }, { id: 'c3', name: 'Carla' }], settings: { goal: 11, store: { name: 'N' } }, log: [{ id: 'l1' }] };
  const { voci, elenchi } = diffPagina({ adattatori: [clienti, impostazioni, registro], server, stato });
  assert.deepEqual([...elenchi].sort(), ['customers', 'settings']);
  const per = (elenco, id) => voci.find(v => v.elenco === elenco && v.id === id);
  assert.deepEqual(per('customers', 'c1'), { elenco: 'customers', etichetta: 'clienti', baseLetta: true, id: 'c1', operazione: 'aggiorna', prima: anna, dopo: { ...anna, note: 'ciao' }, campi: ['note'] });
  assert.equal(per('customers', 'c2').operazione, 'elimina');
  assert.equal(per('customers', 'c3').operazione, 'crea');
  assert.deepEqual(per('settings', '').campi, ['goal']);
  // Elenco mai letto (server spento all'apertura): la base è la copia del browser, baseLetta falso.
  const ombre = new Map([['customers', JSON.stringify([anna])]]);
  const o = diffPagina({ adattatori: [clienti], server: new Map(), ombre, stato: { customers: [{ ...anna, note: 'offline' }] } });
  assert.equal(o.voci.length, 1);
  assert.equal(o.voci[0].baseLetta, false);
  assert.equal(diffPagina({ adattatori: [clienti], server: new Map(), stato: { customers: [] } }).voci.length, 0, 'né letto né ombra: niente');
});

test('record vivi: «mai partita», niente scritture inutili, la pagina tornata indietro li toglie', () => {
  const server = new Map([['customers', [anna, bruno]]]);
  const d1 = diffPagina({ adattatori: [clienti], server, stato: { customers: [{ ...anna, note: 'ciao' }, bruno] } });
  const p1 = aggiornaVive(new Map(), d1, { finestra: F, ora: 1, pagina: '#/customers' });
  assert.equal(p1.metti.length, 1);
  assert.equal(p1.metti[0].chiave, 'v:f1:customers:c1');
  assert.equal(p1.metti[0].stato, 'mai-partita');
  assert.equal(p1.metti[0].pagina, '#/customers');
  const registri = mappa(p1.metti);
  assert.deepEqual(aggiornaVive(registri, d1, { finestra: F, ora: 2 }), { metti: [], togli: [] }, 'stessa modifica: niente da scrivere');
  const d2 = diffPagina({ adattatori: [clienti], server, stato: { customers: [anna, bruno] } });
  assert.deepEqual(aggiornaVive(registri, d2, { finestra: F, ora: 3 }), { metti: [], togli: ['v:f1:customers:c1'] });
  // Elenco non confrontato (non reale in questo momento): i suoi record vivi restano.
  assert.deepEqual(aggiornaVive(registri, { voci: [], elenchi: new Set() }, { finestra: F, ora: 4 }), { metti: [], togli: [] });
});

test('una scrittura «mai partita» non abbassa mai un record «partita»', () => {
  const server = new Map([['customers', [anna]]]);
  const passo = { tipo: 'aggiorna', prima: anna, dopo: { ...anna, note: 'A' } };
  const partita = segnaPartita(new Map(), { finestra: F, adattatore: clienti, passo, ora: 5, pagina: '#/customers' });
  assert.equal(partita.stato, 'partita', 'con salvaOra il passo arriva prima del microtask: il record nasce qui');
  assert.deepEqual(partita.inviato, passo.dopo);
  assert.equal(partita.tentativi, 1);
  const registri = mappa([partita]);
  const stesso = diffPagina({ adattatori: [clienti], server, stato: { customers: [{ ...anna, note: 'A' }] } });
  assert.deepEqual(aggiornaVive(registri, stesso, { finestra: F, ora: 6 }), { metti: [], togli: [] });
  const ancora = diffPagina({ adattatori: [clienti], server, stato: { customers: [{ ...anna, note: 'AB' }] } });
  const r = aggiornaVive(registri, ancora, { finestra: F, ora: 7 }).metti[0];
  assert.equal(r.stato, 'partita');
  assert.deepEqual(r.inviato, passo.dopo, 'il valore in volo resta noto');
  assert.equal(r.dopo.note, 'AB');
  const tornata = diffPagina({ adattatori: [clienti], server, stato: { customers: [anna] } });
  assert.deepEqual(aggiornaVive(registri, tornata, { finestra: F, ora: 8 }).togli, [], 'in volo non si toglie');
});

test('esito di un passo arrivato o rimandato', () => {
  const passo = { tipo: 'aggiorna', prima: anna, dopo: { ...anna, note: 'A' } };
  const partita = segnaPartita(new Map(), { finestra: F, adattatore: clienti, passo, ora: 1 });
  const ok = dopoPasso(mappa([partita]), { finestra: F, adattatore: clienti, passo, esito: true, attuale: [passo.dopo], ora: 2, n: 'x' });
  assert.deepEqual(ok, { metti: [], togli: ['v:f1:customers:c1'] });
  // La pagina l'ha cambiato ancora durante l'invio: resta il resto, a partire dal valore appena salvato.
  const cambiata = { ...partita, dopo: { ...anna, note: 'AB' } };
  const resto = dopoPasso(mappa([cambiata]), { finestra: F, adattatore: clienti, passo, esito: true, attuale: [cambiata.dopo], ora: 2, n: 'x' });
  assert.equal(resto.togli.length, 0);
  assert.equal(resto.metti[0].stato, 'mai-partita');
  assert.deepEqual(resto.metti[0].prima, passo.dopo);
  assert.deepEqual(resto.metti[0].campi, ['note']);
  assert.equal('inviato' in resto.metti[0], false);
  for (const esito of [RIMANDA, new NonSupportato('no')]) {
    const r = dopoPasso(mappa([partita]), { finestra: F, adattatore: clienti, passo, esito, attuale: [passo.dopo], ora: 2, n: 'x' });
    assert.equal(r.metti.length, 1);
    assert.equal(r.metti[0].stato, 'mai-partita', 'resta viva: nessuna modifica in attesa');
    assert.deepEqual(r.togli, []);
  }
});

test('passo fallito: diventa una modifica in attesa, con lo stato dal tipo di errore', () => {
  const passo = { tipo: 'aggiorna', prima: anna, dopo: { ...anna, note: 'A', tags: ['vip'] } };
  const partita = segnaPartita(new Map(), { finestra: F, adattatore: clienti, passo, ora: 1, pagina: '#/customers' });
  for (const [stato, atteso] of [[0, 'senza-risposta'], [502, 'senza-risposta'], [504, 'senza-risposta'], [409, 'in-conflitto'], [412, 'in-conflitto'], [422, 'rifiutata'], [403, 'rifiutata']]) {
    const r = dopoPasso(mappa([partita]), { finestra: F, adattatore: clienti, passo, esito: errore(stato, 'motivo'), attuale: [passo.dopo], ora: 3, n: 'n1' });
    assert.deepEqual(r.togli, ['v:f1:customers:c1'], `${stato}: la modifica in attesa copre tutto il record vivo`);
    assert.equal(r.metti.length, 1);
    const a = r.metti[0];
    assert.equal(a.chiave, 'a:f1:n1');
    assert.equal(a.stato, atteso, String(stato));
    assert.deepEqual(a.errore, { tipo: stato === 409 || stato === 412 ? 'conflitto' : [0, 502, 504].includes(stato) ? 'rete' : 'rifiuto', messaggio: 'motivo', stato });
    assert.deepEqual(a.campi, ['note', 'tags']);
    assert.equal(a.pagina, '#/customers');
    assert.equal(a.creata, 1);
  }
  assert.equal(statoDaErrore('rete'), 'senza-risposta');
  // Durante l'invio la pagina ha cambiato di nuovo la nota: in attesa resta solo l'etichetta, la nota parte col giro dopo.
  const ora = [{ ...passo.dopo, note: 'B' }];
  const r = dopoPasso(mappa([partita]), { finestra: F, adattatore: clienti, passo, esito: errore(502), attuale: ora, ora: 3, n: 'n2' });
  const attesa = r.metti.find(x => famiglia(x) === 'attesa'), viva = r.metti.find(x => famiglia(x) === 'viva');
  assert.deepEqual(attesa.campi, ['tags']);
  assert.equal(viva.stato, 'mai-partita');
  assert.deepEqual(r.togli, []);
});

test('una modifica già in attesa non si registra due volte finché la pagina non torna al database', () => {
  const passo = { tipo: 'aggiorna', prima: anna, dopo: { ...anna, note: 'A' } };
  const partita = segnaPartita(new Map(), { finestra: F, adattatore: clienti, passo, ora: 1 });
  const r = dopoPasso(mappa([partita]), { finestra: F, adattatore: clienti, passo, esito: errore(0), attuale: [passo.dopo], ora: 2, n: 'x' });
  const registri = mappa(r.metti);
  // Risposta interrotta alla chiusura della finestra: la pagina ha ancora la nota, il server no.
  const d = diffPagina({ adattatori: [clienti], server: new Map([['customers', [anna]]]), stato: { customers: [passo.dopo] } });
  assert.deepEqual(aggiornaVive(registri, d, { finestra: F, ora: 3 }), { metti: [], togli: [] });
  // La stessa riga con un altro valore è una modifica nuova: si registra.
  const altra = diffPagina({ adattatori: [clienti], server: new Map([['customers', [anna]]]), stato: { customers: [{ ...anna, note: 'B' }] } });
  assert.equal(aggiornaVive(registri, altra, { finestra: F, ora: 3 }).metti.length, 1);
  // Creazione ed eliminazione fallite: coperte allo stesso modo.
  const nuovo = { id: 'tmp1', name: 'Nuovo' };
  const c = dopoPasso(new Map(), { finestra: F, adattatore: clienti, passo: { tipo: 'crea', dopo: nuovo }, esito: errore(502), attuale: [nuovo], ora: 1, n: 'c' });
  const dc = diffPagina({ adattatori: [clienti], server: new Map([['customers', []]]), stato: { customers: [nuovo] } });
  assert.deepEqual(aggiornaVive(mappa(c.metti), dc, { finestra: F, ora: 2 }), { metti: [], togli: [] });
});

test('per ogni campo resta in attesa solo l’ultimo valore scelto', () => {
  const vecchia = { chiave: 'a:f1:v', tipo: 'moduli', finestra: F, elenco: 'customers', id: 'c1', operazione: 'aggiorna', campi: ['note', 'tags'], prima: anna, dopo: { ...anna, note: 'A', tags: ['x'] }, stato: 'senza-risposta', creata: 1 };
  const altra = { ...vecchia, chiave: 'a:f1:w', id: 'c2' }, altraFinestra = { ...vecchia, chiave: 'a:f2:v', finestra: 'f2' };
  const registri = mappa([vecchia, altra, altraFinestra]);
  // La pagina salva una nota nuova sulla stessa riga: la nota vecchia esce, le etichette restano.
  const passo = { tipo: 'aggiorna', prima: anna, dopo: { ...anna, note: 'B' } };
  const ok = dopoPasso(registri, { finestra: F, adattatore: clienti, passo, esito: true, attuale: [passo.dopo], ora: 2, n: 'n' });
  assert.deepEqual([ok.togli, ok.metti.map(r => [r.chiave, r.campi])], [[], [['a:f1:v', ['tags']]]]);
  // Anche una modifica nuova che non riesce sostituisce quella vecchia sugli stessi campi.
  const no = dopoPasso(registri, { finestra: F, adattatore: clienti, passo: { ...passo, dopo: { ...anna, note: 'C', tags: ['y'] } }, esito: errore(502), attuale: [{ ...anna, note: 'C', tags: ['y'] }], ora: 3, n: 'n2' });
  assert.deepEqual(no.metti.map(r => r.chiave), ['a:f1:n2']);
  assert.deepEqual(no.togli, ['a:f1:v']);
  // Una seconda eliminazione non riuscita non raddoppia la prima.
  const el = { ...vecchia, chiave: 'a:f1:e', operazione: 'elimina', campi: [], dopo: null };
  const due = dopoPasso(mappa([el]), { finestra: F, adattatore: clienti, passo: { tipo: 'elimina', prima: anna }, esito: errore(502), attuale: [], ora: 3, n: 'n4' });
  assert.deepEqual([due.metti.map(r => r.chiave), due.togli], [['a:f1:n4'], ['a:f1:e']]);
  // Riga eliminata nel database: niente resta in attesa per lei.
  const via = dopoPasso(registri, { finestra: F, adattatore: clienti, passo: { tipo: 'elimina', prima: anna }, esito: true, attuale: [], ora: 4, n: 'n3' });
  assert.deepEqual(via, { metti: [], togli: ['a:f1:v'] });
});

test('creazione ed eliminazione fallite restano in attesa', () => {
  const nuovo = { id: 'tmp1', name: 'Nuovo' };
  const crea = { tipo: 'crea', dopo: nuovo };
  const r1 = dopoPasso(new Map(), { finestra: F, adattatore: clienti, passo: crea, esito: errore(422, 'email già usata'), attuale: [{ ...nuovo, name: 'Nuovo Cliente' }], ora: 1, n: 'c' });
  assert.equal(r1.metti[0].operazione, 'crea');
  assert.equal(r1.metti[0].dopo.name, 'Nuovo Cliente', 'con i valori più recenti della pagina');
  assert.equal(dopoPasso(new Map(), { finestra: F, adattatore: clienti, passo: crea, esito: errore(422), attuale: [], ora: 1, n: 'c' }).metti.length, 0, 'tolta dalla pagina durante l’invio: niente da tenere');
  const elimina = { tipo: 'elimina', prima: bruno };
  const r2 = dopoPasso(new Map(), { finestra: F, adattatore: clienti, passo: elimina, esito: errore(503), attuale: [anna], ora: 1, n: 'e' });
  assert.equal(r2.metti[0].operazione, 'elimina');
  assert.deepEqual(r2.metti[0].prima, bruno);
  const imp = { tipo: 'aggiorna', prima: { goal: 1 }, dopo: { goal: 2 } };
  const r3 = dopoPasso(new Map(), { finestra: F, adattatore: impostazioni, passo: imp, esito: errore(0), attuale: { goal: 2 }, ora: 1, n: 's' });
  assert.equal(r3.metti[0].id, '');
  assert.deepEqual(r3.metti[0].campi, ['goal']);
});

test('confronto col database: arrivata, pulita, conflitto, sparita', () => {
  const r = { operazione: 'aggiorna', campi: ['note'], prima: { id: 'c1', note: '' }, dopo: { id: 'c1', note: 'A' } };
  assert.equal(confronta(r, { id: 'c1', note: 'A' }), 'arrivata');
  assert.equal(confronta(r, { id: 'c1', note: '' }), 'pulita');
  assert.equal(confronta(r, { id: 'c1', note: null }), 'pulita', 'vuoto, null e assente sono lo stesso valore');
  assert.equal(confronta({ ...r, prima: { id: 'c1' } }, { id: 'c1', note: null }), 'pulita', 'assente e null valgono uguale');
  assert.equal(confronta(r, { id: 'c1', note: 'Altrove' }), 'conflitto');
  assert.equal(confronta(r, undefined), 'sparita');
  assert.equal(confronta({ ...r, inviato: { id: 'c1', note: 'A0' } }, { id: 'c1', note: 'A0' }), 'pulita', 'il valore già partito vale come partenza');
  const due = { operazione: 'aggiorna', campi: ['note', 'tags'], prima: { note: '', tags: [] }, dopo: { note: 'A', tags: ['x'] } };
  assert.equal(confronta(due, { note: 'A', tags: [] }), 'pulita', 'un campo arrivato, l’altro da inviare');
  assert.equal(confronta({ operazione: 'crea', dopo: { id: 't' } }, undefined), 'pulita');
  assert.equal(confronta({ operazione: 'crea', dopo: { id: 't' } }, { id: 't', name: 'x' }), 'pulita', 'un id provvisorio può essere di un altro record: da solo non prova che la creazione sia arrivata');
  assert.equal(confronta({ operazione: 'elimina', prima: bruno }, undefined), 'arrivata');
  assert.equal(confronta({ operazione: 'elimina', prima: bruno }, { ...bruno }), 'pulita');
  assert.equal(confronta({ operazione: 'elimina', prima: bruno }, { ...bruno, note: 'cambiata' }), 'conflitto');
  // Il server toglie gli spazi e scrive minuscole posta e codici: ciò che è arrivato non deve sembrare cambiato da altri.
  const scritta = { operazione: 'aggiorna', campi: ['note', 'email'], prima: { note: '', email: 'a@x.it' }, dopo: { note: 'taglia 42 ', email: 'Nuova@X.it' } };
  assert.equal(confronta(scritta, { note: 'taglia 42', email: 'nuova@x.it' }), 'arrivata');
  assert.equal(confronta(scritta, { note: 'TAGLIA 42', email: 'nuova@x.it' }), 'conflitto', 'nelle note le maiuscole contano');
  // Campi che cambia solo il server o la pagina (derivati dell'adattatore): non fanno un conflitto e non bastano da soli.
  const ordineTolto = { operazione: 'elimina', prima: { id: 'o1', pay: 'paid', events: [1] } };
  assert.equal(confronta(ordineTolto, { id: 'o1', pay: 'paid', events: [1, 2] }), 'conflitto');
  assert.equal(confronta(ordineTolto, { id: 'o1', pay: 'paid', events: [1, 2] }, { derivati: ['events'] }), 'pulita');
  const imp = { operazione: 'aggiorna', campi: ['goal'], prima: { goal: 1 }, dopo: { goal: 2 } };
  assert.equal(confronta(imp, { goal: 2, store: {} }), 'arrivata');
});

test('campi a voci: ogni avviso, o prodotto di una collezione, è una scelta a sé', () => {
  const tutti = { stock: true, chats: true, reviews: true }, a = { aVoci: ['alerts', 'products'] };
  const spento = { operazione: 'aggiorna', campi: ['alerts'], prima: { alerts: tutti }, dopo: { alerts: { ...tutti, stock: false } } };
  assert.equal(confronta(spento, { alerts: tutti }, a), 'pulita');
  assert.equal(confronta(spento, { alerts: { ...tutti, reviews: false } }, a), 'pulita', 'un altro avviso cambiato altrove non è un conflitto');
  assert.equal(confronta(spento, { alerts: { ...tutti, stock: false, reviews: false } }, a), 'arrivata');
  assert.equal(confronta(spento, { alerts: { ...tutti, reviews: false } }), 'conflitto', 'senza dichiararlo il campo vale tutto intero');
  assert.deepEqual(applicaAttesa({ alerts: { ...tutti, reviews: false }, goal: 1 }, spento, { tipo: 'oggetto', ...a }), { alerts: { stock: false, chats: true, reviews: false }, goal: 1 });
  const spunta = { operazione: 'aggiorna', id: 'k', campi: ['products'], prima: { products: ['p1', 'p2'] }, dopo: { products: ['p2', 'p3'] } }; // tolto p1, aggiunto p3
  assert.equal(confronta(spunta, { products: ['p1', 'p2', 'p4'] }, a), 'pulita');
  assert.equal(confronta(spunta, { products: ['p2', 'p4', 'p3'] }, a), 'arrivata');
  assert.deepEqual(applicaAttesa([{ id: 'k', products: ['p1', 'p2', 'p4'] }], spunta, a), [{ id: 'k', products: ['p2', 'p4', 'p3'] }]);
  // Un elenco solo riordinato non ha voci diverse: vale tutto intero, e non sembra arrivato.
  const ordine = { ...spunta, dopo: { products: ['p2', 'p1'] } };
  assert.equal(confronta(ordine, { products: ['p1', 'p2'] }, a), 'pulita');
  assert.deepEqual(applicaAttesa([{ id: 'k', products: ['p1', 'p2'] }], ordine, a), [{ id: 'k', products: ['p2', 'p1'] }]);
});

test('riconciliazione: la modifica più recente, già nel database, toglie alle vecchie ciò che copre', () => {
  const r = (n, quando, campi, prima, dopo) => ({ chiave: `a:f1:${n}`, tipo: 'moduli', finestra: F, elenco: 'customers', operazione: 'aggiorna', id: 'c1', stato: 'non-inviata', quando, campi, prima, dopo });
  const vecchia = r(1, 10, ['note', 'phone'], { note: 'A', phone: '' }, { note: 'B', phone: '333' }), nuova = r(2, 20, ['note'], { note: 'B' }, { note: 'A' });
  const conta = (registri, riga) => { const e = riconcilia(new Map(registri.map(x => [x.chiave, x])), { finestra: F, elenco: 'customers', righe: [{ id: 'c1', ...riga }], ora: 30 }); return [e.togli, e.metti.map(x => [x.chiave, x.campi])]; };
  assert.deepEqual(conta([vecchia, nuova], { note: 'A', phone: '' }), [['a:f1:2'], [['a:f1:1', ['phone']]]], 'resta solo il telefono');
  assert.deepEqual(conta([{ ...vecchia, campi: ['note'] }, nuova], { note: 'A', phone: '' }), [['a:f1:1', 'a:f1:2'], []]);
  // Se nel database c'è il valore vecchio, la scelta più recente resta da inviare.
  assert.deepEqual(conta([{ ...vecchia, campi: ['note'] }, nuova], { note: 'B', phone: '' }), [['a:f1:1'], []]);
});

test('riconciliazione dopo una lettura: esce ciò che il database ha già, il resto si marca', () => {
  const base = { tipo: 'moduli', finestra: F, elenco: 'customers', operazione: 'aggiorna', campi: ['note'], prima: anna, stato: 'senza-risposta' };
  const arrivata = { ...base, chiave: 'a:f1:1', id: 'c1', dopo: { ...anna, note: 'A' } };
  const pulita = { ...base, chiave: 'a:f1:2', id: 'c2', prima: bruno, dopo: { ...bruno, note: 'B' } };
  const altrove = { ...base, chiave: 'a:f1:3', id: 'c3', prima: { id: 'c3', note: '' }, dopo: { id: 'c3', note: 'C' } };
  const sparita = { ...base, chiave: 'a:f1:4', id: 'c4', prima: { id: 'c4', note: '' }, dopo: { id: 'c4', note: 'D' } };
  const viva = { ...base, chiave: 'v:f1:customers:c1', id: 'c1', dopo: { ...anna, note: 'X' }, stato: 'mai-partita' };
  const altra = { ...arrivata, chiave: 'a:f2:1', finestra: 'f2' };
  const righe = [{ ...anna, note: 'A' }, bruno, { id: 'c3', note: 'cambiata altrove' }];
  const r = riconcilia(mappa([arrivata, pulita, altrove, sparita, viva, altra]), { finestra: F, elenco: 'customers', righe, ora: 9 });
  assert.deepEqual(r.togli, ['a:f1:1']);
  assert.deepEqual(r.metti.map(x => [x.chiave, x.stato, x.errore.tipo]), [['a:f1:3', 'in-conflitto', 'conflitto'], ['a:f1:4', 'in-conflitto', 'sparita']]);
  const gia = r.metti.map(x => x);
  assert.deepEqual(riconcilia(mappa(gia), { finestra: F, elenco: 'customers', righe, ora: 10 }), { metti: [], togli: [], rimandate: [], viaggi: [] }, 'già marcate: niente da riscrivere');
  // Una lettura partita prima dell'ultima scrittura di chi l'ha lasciata non dice niente di quella modifica.
  assert.deepEqual(riconcilia(mappa([arrivata, pulita]), { finestra: F, elenco: 'customers', righe, ora: 11, vecchia: x => x.chiave === arrivata.chiave }), { metti: [], togli: [], rimandate: [arrivata.chiave], viaggi: [] });
});

test('modifica viva che diventa in attesa (ombra letta, riga caduta)', () => {
  const viva = { chiave: 'v:f1:settings:', tipo: 'moduli', finestra: F, elenco: 'settings', id: '', stato: 'partita', inviato: { goal: 3 }, baseLetta: false };
  const a = inAttesa(viva, { finestra: F, n: 'o1', ora: 4 });
  assert.equal(a.chiave, 'a:f1:o1');
  assert.equal(a.stato, 'non-inviata');
  assert.equal('inviato' in a, false);
  assert.equal(a.baseLetta, false);
  assert.equal(inAttesa(viva, { finestra: F, n: 'o2', ora: 4, stato: 'in-conflitto', errore: { tipo: 'sparita' } }).errore.tipo, 'sparita');
});

test('finestre chiuse: orfane e adozione', () => {
  const tutte = [{ chiave: 'v:f1:customers:c1', finestra: 'f1' }, { chiave: 'v:f2:customers:c1', finestra: 'f2', stato: 'partita' }, { chiave: 'a:f3:9', finestra: 'f3', stato: 'rifiutata' }, { chiave: 'c:f4:p1', finestra: 'f4' }];
  assert.deepEqual(orfane(tutte, new Set(['f1', 'f3']), 'f1').map(r => r.finestra), ['f2', 'f4']);
  assert.deepEqual(orfane(tutte, null, 'f1').map(r => r.finestra), ['f2', 'f3', 'f4'], 'senza Web Locks: una sola finestra');
  const presa = adotta(tutte[1], 'f9', 'k1');
  assert.equal(presa.chiave, 'a:f9:k1');
  assert.equal(presa.finestra, 'f9');
  assert.equal(presa.stato, 'senza-risposta', 'era in volo: forse è arrivata');
  assert.equal(adotta({ ...tutte[1], stato: 'mai-partita' }, 'f9', 'k2').stato, 'non-inviata');
  assert.equal(adotta(tutte[2], 'f9', 'k3').stato, 'rifiutata', 'una modifica già in attesa resta com’è');
  assert.equal(adotta(tutte[3], 'f9', 'k4'), null, 'le voci del catalogo le prende il catalogo');
});

test('«Invia»: la modifica rimessa nello stato', () => {
  const r = { operazione: 'aggiorna', id: 'c1', campi: ['note'], prima: anna, dopo: { ...anna, note: 'A', name: 'Vecchio nome' } };
  const elenco = [{ ...anna, name: 'Nome nuovo' }, bruno];
  const dopo = applicaAttesa(elenco, r);
  assert.deepEqual(dopo[0], { ...anna, name: 'Nome nuovo', note: 'A' }, 'solo i campi della modifica');
  assert.deepEqual(elenco[0].note, '', 'l’elenco di partenza non cambia');
  assert.deepEqual(applicaAttesa(elenco, { operazione: 'crea', id: 't', dopo: { id: 't' } })[0], { id: 't' });
  assert.deepEqual(applicaAttesa(elenco, { operazione: 'elimina', id: 'c2', prima: bruno }).map(x => x.id), ['c1']);
  assert.throws(() => applicaAttesa([bruno], r), /non c’è più/);
  assert.deepEqual(applicaAttesa({ goal: 1, store: 'x' }, { operazione: 'aggiorna', campi: ['goal'], dopo: { goal: 5 } }, { tipo: 'oggetto' }), { goal: 5, store: 'x' });
});

test('catalogo: coda nel diario e parti rifiutate', () => {
  const coda = new Map([['p1', { campi: { reorder: { prima: [5], dopo: 8, inviato: true } }, movimenti: [] }]]);
  const r1 = allineaCoda(new Map(), { finestra: F, coda, nome: () => 'Giacca', ora: 1 });
  assert.equal(r1.metti[0].chiave, 'c:f1:p1');
  assert.equal(r1.metti[0].voce.campi.reorder.inviato, true, 'i segni di invio restano');
  const registri = mappa(r1.metti);
  assert.deepEqual(allineaCoda(registri, { finestra: F, coda, ora: 2 }), { metti: [], togli: [] });
  assert.equal(allineaCoda(registri, { finestra: F, coda, stato: 'in-riprova', ora: 3 }).metti[0].stato, 'in-riprova');
  assert.deepEqual(allineaCoda(registri, { finestra: F, coda: new Map(), ora: 4 }), { metti: [], togli: ['c:f1:p1'] });
  const scarto = attesaDaScarto({ finestra: F, n: 's1', scarto: { id: 'p1', nome: 'Giacca', motivo: 'Valore cambiato', conflitto: true, parte: { campi: { reorder: { prima: [5], dopo: 8 } }, movimenti: [] } }, ora: 5 });
  assert.equal(scarto.chiave, 'a:f1:s1');
  assert.equal(scarto.stato, 'in-conflitto');
  assert.equal(scarto.pagina, '#/products/catalogue/p1', 'la riga apre il prodotto');
  // Un prodotto che il catalogo non ha più: niente da confrontare e niente pagina da aprire.
  const mancante = attesaDaScarto({ finestra: F, n: 's2', scarto: { id: 'p1', nome: 'Giacca', motivo: 'Non c’è più', mancante: true, parte: { campi: {}, movimenti: [] } }, ora: 5 });
  assert.deepEqual([mancante.errore.tipo, mancante.pagina, mancante.stato], ['sparita', '', 'rifiutata']);
  // Il motivo del salvataggio sospeso sta nella riga, e una riga identica non si riscrive.
  const ferma = allineaCoda(registri, { finestra: F, coda, stato: 'in-riprova', motivo: 'Il server non risponde.', ora: 6 }).metti[0];
  assert.equal(ferma.errore.messaggio, 'Il server non risponde.');
  assert.deepEqual(allineaCoda(mappa([ferma]), { finestra: F, coda, stato: 'in-riprova', motivo: 'Il server non risponde.', ora: 7 }), { metti: [], togli: [] });
});

test('catalogo: la parte rifiutata di un invio resta intera per l’elenco, il resto parte', async () => {
  const coda = new Map();
  registraModifica(coda, 'p1', { price: 10, stock: 5 }, { price: 12, stock: 8 }, () => 'm1');
  let n = 0;
  const r = await svuotaCoda({ coda, prodotto: () => ({ sku: 'S', name: 'Giacca' }), invia: async () => {
    if (n++ === 0) throw Object.assign(Error('Valore cambiato'), { stato: 412, conflitti: [{ campo: 'price' }] });
    return { product: { id: 'p1' } };
  } });
  assert.deepEqual(r.scartati, [{ id: 'p1', nome: 'Giacca', motivo: 'Valore cambiato', conflitto: true, parte: { campi: { price: { prima: [10, 12], dopo: 12 } }, movimenti: [] } }]);
  assert.equal(r.salvati.length, 1, 'le scorte partono lo stesso');
  assert.equal(coda.size, 0);
});

test('elenco da mostrare', () => {
  const registri = mappa([
    { chiave: 'v:f1:customers:c1', finestra: F, creata: 1 },
    { chiave: 'a:f1:2', finestra: F, creata: 3 },
    { chiave: 'a:f1:1', finestra: F, creata: 2 },
    { chiave: 'c:f1:p1', finestra: F, stato: 'in-coda', creata: 1 },
    { chiave: 'c:f1:p2', finestra: F, stato: 'in-riprova', creata: 4 },
    { chiave: 'a:f2:1', finestra: 'f2', creata: 1 },
  ]);
  assert.deepEqual(daMostrare(registri, F).map(r => r.chiave), ['a:f1:1', 'a:f1:2', 'c:f1:p2']);
  assert.equal(fraseAttese(1), 'La modifica resta fra quelle in attesa, in «Origine dei dati».');
  assert.equal(fraseAttese(3), 'Le 3 modifiche restano fra quelle in attesa, in «Origine dei dati».');
  // La frase entra nell'avviso solo se la modifica resta davvero (consulente, 27/12/2026).
  const e502 = Object.assign(Error('x'), { stato: 502 });
  assert.equal(testoSalvataggio({ elenco: 'clienti', totale: 1, errori: [e502], riletto: true, resta: 1 }),
    'Non salvato (clienti): il server non risponde. Il pannello mostra i valori del database. La modifica resta fra quelle in attesa, in «Origine dei dati».');
  assert.equal(testoSalvataggio({ elenco: 'clienti', totale: 1, errori: [e502], riletto: true }), 'Non salvato (clienti): il server non risponde. Il pannello mostra i valori del database.');
});

test('diario: in memoria subito, nell’archivio a lotti in serie, errori segnalati e mai ingoiati', async () => {
  const scritte = [], errori = [];
  let fallisci = false, aperte = 0, maxAperte = 0;
  const archivio = {
    async tutte() { return []; },
    async scrivi(metti, togli) {
      aperte++; maxAperte = Math.max(maxAperte, aperte);
      await new Promise(r => setTimeout(r, 5));
      aperte--;
      if (fallisci) throw Error('disco pieno');
      scritte.push([metti.map(r => r.chiave), togli]);
    },
  };
  let cambi = 0;
  const d = new Diario(archivio, { errore: e => errori.push(e.message), cambiati: () => cambi++ });
  const r = { chiave: 'a:f1:1', finestra: F, voce: { x: 1 } };
  const p1 = d.scrivi({ metti: [r] });
  assert.equal(d.registri.get('a:f1:1').voce.x, 1, 'in memoria subito');
  r.voce.x = 2;
  assert.equal(d.registri.get('a:f1:1').voce.x, 1, 'una copia, non l’oggetto della pagina');
  const p2 = d.scrivi({ metti: [{ chiave: 'a:f1:2', finestra: F }] });
  assert.equal(p1, p2, 'cambi chiesti insieme: un solo lotto');
  await p1;
  assert.deepEqual(scritte, [[['a:f1:1', 'a:f1:2'], []]]);
  // Durante una scrittura: il cambio aspetta e parte nel lotto dopo, con l'ultimo valore di ogni chiave.
  const p3 = d.scrivi({ metti: [{ chiave: 'a:f1:3', finestra: F }] });
  await new Promise(r => setTimeout(r, 1));
  const p4 = d.scrivi({ togli: ['a:f1:1'] });
  const p5 = d.scrivi({ metti: [{ chiave: 'a:f1:4', finestra: F }], togli: ['a:f1:2'] });
  const p6 = d.scrivi({ togli: ['a:f1:4'] });
  assert.notEqual(p3, p4);
  assert.equal(p4, p6);
  await Promise.all([p3, p4, p5, p6]);
  assert.deepEqual(scritte.slice(1), [[['a:f1:3'], []], [[], ['a:f1:1', 'a:f1:2', 'a:f1:4']]]);
  assert.equal(maxAperte, 1, 'una scrittura alla volta');
  assert.deepEqual([...d.registri.keys()], ['a:f1:3']);
  fallisci = true;
  await d.scrivi({ metti: [{ chiave: 'a:f1:5', finestra: F }] });
  assert.deepEqual(errori, ['disco pieno']);
  fallisci = false;
  await d.scrivi({ metti: [{ chiave: 'a:f1:6', finestra: F }] });
  assert.deepEqual(scritte.at(-1), [['a:f1:5', 'a:f1:6'], []], 'la catena continua dopo un errore e ritenta ciò che non era arrivato');
  assert.equal(cambi, 8);
  assert.deepEqual(d.mie(F).map(x => x.chiave), ['a:f1:3', 'a:f1:5', 'a:f1:6']);
  await d.scrivi({});
  assert.equal(cambi, 8, 'niente da scrivere: niente avvisi');
});

// Rilettura sicura (consulente, 27/12/2026): i cinque casi richiesti, più l'oggetto delle impostazioni.
test('ribasa: una riga creata altrove resta e non diventa mai un’eliminazione', () => {
  const letti = [anna, { id: 'c9', name: 'Altrove' }], base = [anna], attuale = [{ ...anna, note: 'mia' }];
  const { valore, caduti } = ribasa(letti, base, attuale);
  assert.deepEqual(valore.map(x => x.id), ['c1', 'c9']);
  assert.deepEqual(caduti, []);
  const passi = piano(differenzeElenco(letti, valore));
  assert.deepEqual(passi.map(p => p.tipo), ['aggiorna'], 'il giro dopo manda solo la modifica della pagina');
});

test('ribasa: un campo cambiato altrove resta se la pagina ne ha toccato un altro', () => {
  const letti = [{ ...anna, note: 'altrove' }], base = [anna], attuale = [{ ...anna, name: 'Anna Nuova' }];
  assert.deepEqual(ribasa(letti, base, attuale).valore, [{ ...anna, note: 'altrove', name: 'Anna Nuova' }]);
});

test('ribasa: sullo stesso campo vince la pagina', () => {
  const letti = [{ ...anna, note: 'altrove' }], base = [anna], attuale = [{ ...anna, note: 'mia' }];
  assert.deepEqual(ribasa(letti, base, attuale).valore, [{ ...anna, note: 'mia' }]);
});

test('ribasa: di un campo a voci restano della pagina solo quelle che ha cambiato', () => {
  const aVoci = ['alerts', 'products'], tutti = { stock: true, chats: true, reviews: true };
  // «chat» spento altrove; dalla pagina è partito «scorte» spento, e intanto si è spento «recensioni».
  const partito = { alerts: { ...tutti, stock: false } }, pagina = { alerts: { ...tutti, stock: false, reviews: false } }, prima = { alerts: tutti };
  assert.deepEqual(ribasa({ alerts: { stock: false, chats: false, reviews: true } }, partito, pagina, { tipo: 'oggetto', aVoci, prima }).valore.alerts, { stock: false, chats: false, reviews: false });
  // Il passo di «scorte» non è riuscito: la scelta resta nella pagina.
  assert.deepEqual(ribasa({ alerts: { ...tutti, chats: false } }, partito, pagina, { tipo: 'oggetto', aVoci, prima }).valore.alerts, { stock: false, chats: false, reviews: false });
  // Senza le voci il campo è uno solo, e vince la pagina.
  assert.deepEqual(ribasa({ alerts: { stock: false, chats: false, reviews: true } }, partito, pagina, { tipo: 'oggetto', prima }).valore.alerts, pagina.alerts);
  const c = products => [{ id: 'c', products }];
  assert.deepEqual(ribasa(c(['p1', 'p3', 'p9']), c(['p1', 'p2', 'p3']), c(['p1', 'p2', 'p3', 'p4']), { tipo: 'elenco', aVoci, prima: c(['p1', 'p2']) }).valore, c(['p1', 'p3', 'p9', 'p4']));
});

test('ribasa: una riga tolta altrove e non toccata sparisce senza ripartire come creazione', () => {
  const letti = [anna], base = [anna, bruno], attuale = [anna, bruno];
  const { valore, caduti } = ribasa(letti, base, attuale);
  assert.deepEqual(valore.map(x => x.id), ['c1']);
  assert.deepEqual(caduti, []);
  assert.equal(piano(differenzeElenco(letti, valore)).length, 0);
  // Toccata dalla pagina: cade lo stesso, e la sua modifica resta fra quelle in attesa.
  assert.deepEqual(ribasa(letti, base, [anna, { ...bruno, note: 'mia' }]).caduti, ['c2']);
});

test('ribasa: una creazione rifiutata non riparte, una non ancora inviata resta', () => {
  const nuovo = { id: 'tmp1', name: 'Nuovo' }, dopo = { id: 'tmp2', name: 'Dopo' };
  const letti = [anna], base = [nuovo, anna], attuale = [dopo, nuovo, anna];
  const { valore } = ribasa(letti, base, attuale);
  assert.deepEqual(valore.map(x => x.id), ['tmp2', 'c1'], 'tmp1 era partita (nella base) e il database non l’ha: cade');
  assert.deepEqual(piano(differenzeElenco(letti, valore)).map(p => p.tipo), ['crea'], 'parte solo la creazione fatta dopo');
  // Una riga tolta dalla pagina resta tolta: parte l'eliminazione.
  assert.deepEqual(ribasa([anna, bruno], [anna, bruno], [anna]).valore.map(x => x.id), ['c1']);
});

test('ribasa: impostazioni (oggetto), campo per campo', () => {
  const letti = { goal: 10, currency: 'USD', store: { name: 'Altrove' } }, base = { goal: 10, currency: 'EUR', store: { name: 'N' } }, attuale = { goal: 12, currency: 'EUR', store: { name: 'N' } };
  assert.deepEqual(ribasa(letti, base, attuale, { tipo: 'oggetto' }).valore, { goal: 12, currency: 'USD', store: { name: 'Altrove' } });
});

test('un disco che non risponde non ferma i salvataggi: la scrittura scade, si dice e si ritenta', async () => {
  const scritte = [], errori = [];
  let muto = true;
  const archivio = { tutte: async () => [], scrivi: (metti, togli) => (muto ? new Promise(() => {}) : (scritte.push([metti.map(r => r.chiave), togli]), Promise.resolve())) };
  const d = new Diario(archivio, { errore: e => errori.push(e.message), scadenza: 20 });
  const t0 = Date.now();
  await d.scrivi({ metti: [{ chiave: 'a:f1:1', finestra: F }, { chiave: 'a:f1:2', finestra: F }] });
  assert.ok(Date.now() - t0 < 2000, 'non resta appesa');
  assert.deepEqual(errori, ['il disco non risponde']);
  muto = false;
  await d.scrivi({ togli: ['a:f1:2'] });
  assert.deepEqual(scritte, [[['a:f1:1'], ['a:f1:2']]], 'ritenta il record ancora valido e toglie l’altro');
});


/* ───────────── Riverifica indipendente del 30/12/2026 ───────────── */

test('L’ora di una modifica è quella della scelta: un altro campo della riga cambiato dal sito non la rinnova', () => {
  const viva = (dopo, campi = ['note']) => ({ voci: [{ elenco: 'customers', etichetta: 'clienti', id: 'c1', operazione: 'aggiorna', campi, prima: anna, dopo, baseLetta: true }], elenchi: new Set(['customers']) });
  const registri = new Map(), giro = (d, ora) => { const r = aggiornaVive(registri, d, { finestra: F, ora }); for (const k of r.togli) registri.delete(k); for (const x of r.metti) registri.set(x.chiave, x); return registri.get(chiaveViva(F, 'customers', 'c1')); };
  assert.equal(giro(viva({ ...anna, note: 'a' }), 10).quando, 10);
  assert.equal(giro(viva({ ...anna, note: 'a', consent: true }), 20).quando, 10, 'la nota è sempre quella delle 10');
  assert.equal(giro(viva({ ...anna, note: 'b', consent: true }), 30).quando, 30, 'riscritta: adesso è una scelta nuova');
});

test('Una richiesta ancora in viaggio con un altro valore: il record aspetta, anche se il database sembra a posto', () => {
  const r = { chiave: chiaveAttesa(F, 'n1'), tipo: 'moduli', finestra: F, elenco: 'customers', id: 'c1', operazione: 'aggiorna', campi: ['note'], prima: anna, dopo: { ...anna, note: '' }, inviato: { ...anna, note: 'disfatta' }, stato: 'senza-risposta', creata: 1, aggiornata: 1 };
  assert.equal(partitoAltro(r), true);
  assert.equal(partitoAltro({ ...r, inviato: r.dopo }), false, 'era partito proprio il valore voluto');
  assert.equal(partitoAltro({ ...r, inviato: undefined }), false);
  const dopo = x => riconcilia(mappa([r]), { finestra: F, elenco: 'customers', righe: [anna], ora: 5, ...x });
  assert.deepEqual(dopo({ inViaggio: () => true }), { metti: [], togli: [], rimandate: [], viaggi: [r.chiave] });
  assert.deepEqual(dopo({}).togli, [r.chiave], 'passato il minuto esce');
});

// Un disco finto: `guasto` rifiuta, `lento` risponde dopo quei millisecondi.
const discoFinto = () => ({ dati: new Map(), guasto: false, lento: 0, tutte: async () => [], async scrivi(metti, togli) { if (this.lento) await new Promise(r => setTimeout(r, this.lento)); if (this.guasto) throw Error('disco pieno'); for (const k of togli) this.dati.delete(k); for (const r of metti) this.dati.set(r.chiave, r); } });
const fra = ms => new Promise(r => setTimeout(r, ms));

test('Il disco dà errore per un momento: ciò che è rimasto indietro si riscrive da solo, senza altre modifiche', async () => {
  const disco = discoFinto(), errori = [], d = new Diario(disco, { errore: (e, scrittura) => errori.push([e.message, scrittura]), riprova: 20 });
  await d.scrivi({ metti: [{ chiave: 'v:f1:customers:c1', finestra: F }] });
  disco.guasto = true;
  await d.scrivi({ metti: [{ chiave: 'a:f1:1', finestra: F }], togli: ['v:f1:customers:c1'] });
  await fra(50);
  assert.deepEqual([...disco.dati.keys()], ['v:f1:customers:c1'], 'il disco è ancora indietro');
  assert.ok(errori.length >= 2 && errori.every(([m, s]) => m === 'disco pieno' && s === true), 'si riprova, e l’errore è di scrittura');
  disco.guasto = false;
  await fra(60);
  assert.deepEqual([...disco.dati.keys()], ['a:f1:1'], 'anche ciò che era da togliere');
  const scritte = errori.length; await fra(60);
  assert.equal(errori.length, scritte, 'in pari: niente altri tentativi');
});

test('Un disco lento conferma dopo la scadenza le modifiche prese da una finestra chiusa: entrano in memoria allora', async () => {
  const disco = discoFinto(); let cambi = 0;
  const d = new Diario(disco, { cambiati: () => { cambi++; }, scadenza: 20 });
  disco.lento = 60;
  await assert.rejects(d.prendi([{ chiave: 'a:f1:9', finestra: F }], ['a:f0:9']), /il disco non risponde/);
  assert.deepEqual([d.registri.size, cambi], [0, 0]);
  await fra(80);
  assert.deepEqual([[...d.registri.keys()], cambi], [['a:f1:9'], 1], 'adesso sono di questa finestra, e l’elenco si ridisegna');
  // Col disco che rifiuta davvero restano dov’erano.
  Object.assign(disco, { lento: 0, guasto: true });
  await assert.rejects(d.prendi([{ chiave: 'a:f1:10', finestra: F }], ['a:f0:10']), /disco pieno/);
  assert.equal(d.registri.has('a:f1:10'), false);
});
