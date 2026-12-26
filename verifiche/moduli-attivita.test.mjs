// Registro nel pannello (OPS-05, ticket 07): il rimedio di ogni codice di errore registrato dal server, il riferimento
// accanto all'azione e la riga disegnata con un runtime jsx finto (gli stessi pezzi della Dashboard e di Impostazioni › Dati).
import test from 'node:test';
import assert from 'node:assert/strict';
import { rimedioDi, cosaConRiferimento } from '../frontend/ishtar-lab/moduli/attivita.mjs';
import { rigaAttivita } from '../frontend/ishtar-lab/moduli/attivita.js';
import { voceDaServer } from '../frontend/ishtar-lab/moduli/sistema.mjs';

test('rimedio: niente per le azioni riuscite, una frase per ogni famiglia di errori', () => {
  for (const ok of [200, 201, 204, 302, 0, undefined, null, 'abc', 399]) assert.equal(rimedioDi(ok), '', String(ok));
  const frasi = {
    401: /^Accesso non valido/, 403: /^Permesso mancante.*Impostazioni › Team/, 404: /^L’oggetto non c’è più/, 410: /^L’oggetto non c’è più/,
    409: /^Qualcuno l’ha cambiato/, 412: /^Qualcuno l’ha cambiato/, 400: /^Il server non ha accettato i dati/, 422: /^Il server non ha accettato i dati/,
    413: /^File o richiesta troppo grandi/, 429: /^Troppe richieste/, 500: /stato dei servizi in Aiuto/, 503: /stato dei servizi in Aiuto/,
    418: /^Richiesta rifiutata dal server/,
  };
  for (const [codice, attesa] of Object.entries(frasi)) assert.match(rimedioDi(Number(codice)), attesa, codice);
  assert.equal(rimedioDi('412'), rimedioDi(412), 'il codice può arrivare come testo');
  // I codici davvero presenti nel registro del 25/12/2026 (sola lettura): 400, 404 e 412 hanno tutti un rimedio.
  for (const codice of [400, 404, 412]) assert.ok(rimedioDi(codice).length > 30);
});

test('riferimento: accanto all’azione solo se c’è', () => {
  assert.equal(cosaConRiferimento('Order updated', '#1023'), 'Order updated · #1023');
  assert.equal(cosaConRiferimento('Order updated', ''), 'Order updated');
  assert.equal(cosaConRiferimento('Order updated', null), 'Order updated');
});

test('riga: voce del server con riferimento e rimedio; voce riuscita senza rimedio; voce d’esempio com’era', () => {
  const R = { jsx: (tipo, props, chiave) => ({ tipo, props, chiave }) };
  const riga = rigaAttivita({ R, quando: ms => `alle ${ms}` });
  const persona = { name: 'Noor Prova' };
  const fallita = voceDaServer({ id: 'r1', quando: '2026-12-25T10:00:00Z', chi: 'x', azione: 'Failed: order updated', esito: 412, riferimento: '#1023' });
  const [cosa, chi, rimedio, ...altro] = riga(fallita, persona);
  assert.equal(cosa.tipo, 'b');
  assert.match(cosa.props.children, /^Failed: order updated · #1023$|^Non riuscito: .+ · #1023$/);
  assert.equal(chi.props.children, `Noor · alle ${Date.parse('2026-12-25T10:00:00Z')}`);
  assert.equal(rimedio.props.className, 'il-rimedio');
  assert.equal(rimedio.props['data-il-rimedio'], 412);
  assert.match(rimedio.props.children, /^Qualcuno l’ha cambiato/);
  assert.deepEqual(altro, []);

  const riuscita = voceDaServer({ id: 'r2', quando: '2026-12-25T10:00:00Z', chi: 'x', azione: 'Customer created', esito: 201, riferimento: 'Anna Prova' });
  const pezzi = riga(riuscita, persona);
  assert.equal(pezzi.length, 2, 'nessun rimedio per un’azione riuscita');
  assert.match(pezzi[0].props.children, / · Anna Prova$/);

  const esempio = riga({ id: 'l1', t: 5, who: 'noor', what: 'started a pour of Fig candles', icon: 'box' }, persona);
  assert.deepEqual(esempio.map(p => p.tipo ?? p), ['b', ' ', 'restocked Fig candles', 'small'], 'le voci d’esempio restano «Nome ha fatto questo»');
});
