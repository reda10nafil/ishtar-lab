// Ticket 07 (UX-03): salvataggi con rete assente, conflitti e successo parziale. Regole pure del motore (motore.mjs);
// il giro intero nel browser sta in tools/prove-schermo/prova-rete-assente.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tipoErrore, disfaFalliti, testoSalvataggio, differenzeElenco, piano, NonSupportato } from '../frontend/ishtar-lab/moduli/motore.mjs';

const errore = stato => Object.assign(Error(`Errore ${stato}`), { stato });

test('tipo di errore: rete, conflitto, rifiuto, non supportato', () => {
  for (const s of [0, 502, 503, 504]) assert.equal(tipoErrore(errore(s)), 'rete', String(s));
  for (const s of [409, 412]) assert.equal(tipoErrore(errore(s)), 'conflitto', String(s));
  for (const s of [400, 401, 403, 404, 413, 422, 500]) assert.equal(tipoErrore(errore(s)), 'rifiuto', String(s));
  assert.equal(tipoErrore(new NonSupportato('no')), 'non-supportato');
  assert.equal(tipoErrore(Error('senza stato')), 'rifiuto');
  assert.equal(tipoErrore(undefined), 'rifiuto');
});

test('disfa solo i passi falliti: creazione sparisce, modifica torna, eliminazione rimessa al suo posto', () => {
  const prima = [{ id: 'a', nome: 'Anna', note: '' }, { id: 'b', nome: 'Bruno' }, { id: 'c', nome: 'Carla' }];
  const dopo = [{ id: 'a', nome: 'Anna', note: 'VIP' }, { id: 'c', nome: 'Carla' }, { id: 'd', nome: 'Dario' }];
  const passi = piano(differenzeElenco(prima, dopo));
  assert.deepEqual(passi.map(p => p.tipo), ['elimina', 'aggiorna', 'crea']);
  // eliminazione e creazione fallite, modifica arrivata
  assert.deepEqual(disfaFalliti(dopo, passi, [false, true, false], { prima }),
    [{ id: 'a', nome: 'Anna', note: 'VIP' }, { id: 'b', nome: 'Bruno' }, { id: 'c', nome: 'Carla' }]);
  // tutto fallito: di nuovo come prima
  assert.deepEqual(disfaFalliti(dopo, passi, [false, false, false], { prima }), prima);
  // tutto arrivato: niente cambia, e il valore è una copia
  const tutto = disfaFalliti(dopo, passi, [true, true, true], { prima });
  assert.deepEqual(tutto, dopo); assert.notEqual(tutto, dopo);
});

test('eliminazione fallita con un nuovo in cima (il kit aggiunge i clienti in testa): torna fra gli stessi vicini', () => {
  const prima = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const dopo = [{ id: 'n' }, { id: 'a' }, { id: 'c' }];
  const passi = piano(differenzeElenco(prima, dopo));
  assert.deepEqual(disfaFalliti(dopo, passi, passi.map(() => false), { prima }), prima);
  // creazione arrivata, eliminazione no: il nuovo resta in cima, «b» torna fra «a» e «c»
  assert.deepEqual(disfaFalliti(dopo, passi, passi.map(p => p.tipo === 'crea'), { prima }), [{ id: 'n' }, { id: 'a' }, { id: 'b' }, { id: 'c' }]);
  // eliminati il primo e l'ultimo: tornano in testa e in coda
  const due = [{ id: 'b' }];
  const passiDue = piano(differenzeElenco(prima, due));
  assert.deepEqual(disfaFalliti(due, passiDue, passiDue.map(() => false), { prima }), prima);
});

test('una modifica fallita non tocca ciò che la pagina ha cambiato dopo l\'invio', () => {
  const prima = [{ id: 'a', nome: 'Anna', note: '', citta: 'Roma' }];
  const inviato = [{ id: 'a', nome: 'Anna B.', note: 'VIP', citta: 'Roma' }];
  const passi = piano(differenzeElenco(prima, inviato));
  // intanto la pagina ha riscritto la nota e cambiato la città: restano, il nome torna
  const attuale = [{ id: 'a', nome: 'Anna B.', note: 'VIP!', citta: 'Milano' }];
  assert.deepEqual(disfaFalliti(attuale, passi, [false], { prima }), [{ id: 'a', nome: 'Anna', note: 'VIP!', citta: 'Milano' }]);
  // un campo nuovo aggiunto dal passo fallito sparisce
  const conCampo = piano(differenzeElenco([{ id: 'x' }], [{ id: 'x', extra: 1 }]));
  assert.deepEqual(disfaFalliti([{ id: 'x', extra: 1 }], conCampo, [false], {}), [{ id: 'x' }]);
  // una creazione fallita sparisce anche se intanto è stata modificata
  const crea = piano(differenzeElenco([], [{ id: 'tmp1', nome: 'Nuovo' }]));
  assert.deepEqual(disfaFalliti([{ id: 'tmp1', nome: 'Nuovo, corretto' }], crea, [false], { prima: [] }), []);
});

test('elenco con un solo valore (impostazioni): tornano solo i campi del passo fallito', () => {
  const prima = { nome: 'Lumelle', fuso: 'Europe/Rome', valuta: 'EUR' }, dopo = { nome: 'Lumelle srl', fuso: 'Europe/Rome', valuta: 'EUR' };
  const passi = [{ tipo: 'aggiorna', prima, dopo }];
  assert.deepEqual(disfaFalliti(dopo, passi, [false], { tipo: 'oggetto' }), prima);
  assert.deepEqual(disfaFalliti({ ...dopo, valuta: 'CHF' }, passi, [false], { tipo: 'oggetto' }), { ...prima, valuta: 'CHF' });
  assert.deepEqual(disfaFalliti(dopo, passi, [true], { tipo: 'oggetto' }), dopo);
});

test('avviso vero: dice quante modifiche sono arrivate, perché le altre no e cosa mostra il pannello', () => {
  const elenco = 'Clienti';
  assert.equal(testoSalvataggio({ elenco, totale: 1, errori: [errore(0)], riletto: false }),
    'Non salvato (Clienti): il server non risponde. Il pannello mostra di nuovo gli ultimi valori letti dal database e li aggiorna quando il server risponde.');
  assert.equal(testoSalvataggio({ elenco, totale: 1, errori: [Object.assign(Error('Email già usata.'), { stato: 400 })], riletto: true }),
    'Non salvato (Clienti): Email già usata. Il pannello mostra i valori del database.');
  assert.equal(testoSalvataggio({ elenco, totale: 3, errori: [errore(503)], riletto: false }),
    'Salvate 2 modifiche su 3 (Clienti); le altre no: il server non risponde. Il pannello mostra di nuovo gli ultimi valori letti dal database e li aggiorna quando il server risponde.');
  assert.equal(testoSalvataggio({ elenco, totale: 2, errori: [errore(504)], riletto: true }),
    'Salvata 1 modifica su 2 (Clienti); le altre no: il server non risponde. Il pannello mostra i valori del database.');
  assert.equal(testoSalvataggio({ elenco, totale: 1, errori: [errore(412)], riletto: true }),
    'Non salvato (Clienti): nel frattempo è stato cambiato altrove. Il pannello mostra la versione del database: rifai la modifica.');
  assert.equal(testoSalvataggio({ elenco, totale: 1, errori: [new NonSupportato('Modifica di clienti non disponibile nei dati reali.')], riletto: true }),
    'Modifica di clienti non disponibile nei dati reali. Il pannello mostra i valori del database.');
  // senza rilettura non dice mai che i valori sono quelli del database
  for (const e of [errore(0), errore(400), errore(412), new NonSupportato('No.')]) {
    assert.doesNotMatch(testoSalvataggio({ elenco, totale: 1, errori: [e], riletto: false }), /valori del database\.|versione del database/);
  }
});
