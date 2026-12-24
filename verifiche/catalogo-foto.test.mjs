// Ticket 05 dei piani, IMP-05: abbinamento delle foto dal computer ai prodotti. Lo SKU vale solo come parola intera
// (AB-1 non è AB-10), si spunta da sola solo la foto con un solo SKU, le altre si scelgono; una foto già in una scheda
// si riconosce dall'impronta nel suo indirizzo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { abbina, aggiungiFoto, baseNome, contieneNome, contieneSku, giaInScheda } from '../frontend/ishtar-lab/catalogo/foto.mjs';

const prodotti = [
  { id: 'p1', sku: 'AB-1', name: 'Borsa tote nera', photos: [] },
  { id: 'p10', sku: 'AB-10', name: 'Borsa tote bianca', photos: ['https://archivio/foto-0123456789abcdef-01J.png'] },
  { id: 'p12', sku: 'AB-1-2', name: 'Cintura', photos: [] },
  { id: 'g7', sku: 'G7', name: 'Gonna a ruota', photos: ['http://127.0.0.1:4273/brand/segnaposto-prodotto.svg'] },
];

test('SKU come parola intera, senza maiuscole: AB-1 sta in AB-1_retro, non in AB-10', () => {
  assert.equal(baseNome('C:\\Foto\\AB-1_retro.JPG'), 'AB-1_retro');
  assert.equal(contieneSku('AB-1_retro.jpg', 'AB-1'), true);
  assert.equal(contieneSku('ab-1 fronte.png', 'AB-1'), true);
  assert.equal(contieneSku('AB-10.jpg', 'AB-1'), false);
  assert.equal(contieneSku('XAB-1.jpg', 'AB-1'), false);
  assert.equal(contieneSku('AB-1.webp', 'AB-1.'), false, 'il punto dell’estensione non fa parte del nome');
  assert.equal(contieneSku('a.png', 'A'), false, 'SKU di una lettera: troppo corto per un abbinamento');
});

test('nome del prodotto come parole intere, almeno cinque lettere', () => {
  assert.equal(contieneNome('borsa-tote-nera-2.jpg', 'Borsa tote nera'), true);
  assert.equal(contieneNome('Gonna_a_ruota.png', 'Gonna a ruota'), true);
  assert.equal(contieneNome('borsa-tote-nerissima.jpg', 'Borsa tote nera'), false);
  assert.equal(contieneNome('top.jpg', 'Top'), false);
});

test('esito: esatto spuntato, ambiguo e dal nome da scegliere, già presente fermo', () => {
  assert.deepEqual(abbina({ nome: 'AB-10_fronte.jpg', impronta: 'f'.repeat(64) }, prodotti), { stato: 'esatto', prodotti: ['p10'], scelto: 'p10', spuntato: true });
  const ambiguo = abbina({ nome: 'AB-1-2.jpg' }, prodotti);
  assert.equal(ambiguo.stato, 'ambiguo', 'AB-1 e AB-1-2 compaiono tutti e due');
  assert.deepEqual([ambiguo.scelto, ambiguo.spuntato, ambiguo.prodotti.sort().join()], [null, false, 'p1,p12']);
  assert.deepEqual(abbina({ nome: 'gonna-a-ruota-retro.png' }, prodotti), { stato: 'nome', prodotti: ['g7'], scelto: 'g7', spuntato: false });
  assert.deepEqual(abbina({ nome: 'IMG_0042.jpg' }, prodotti), { stato: 'nessuno', prodotti: [], scelto: null, spuntato: false });
  assert.equal(giaInScheda('0123456789abcdef' + 'a'.repeat(48), prodotti), true);
  assert.equal(abbina({ nome: 'AB-10.jpg', impronta: '0123456789abcdef' + 'a'.repeat(48) }, prodotti).stato, 'presente');
});

test('scheda aggiornata: foto in fondo, segnaposto tolto, partendo da quelle viste', () => {
  assert.deepEqual(aggiungiFoto(prodotti[1], ['u2', 'https://archivio/foto-0123456789abcdef-01J.png']).campi.photos,
    { prima: [['https://archivio/foto-0123456789abcdef-01J.png']], dopo: ['https://archivio/foto-0123456789abcdef-01J.png', 'u2'] });
  assert.deepEqual(aggiungiFoto(prodotti[3], ['u1']).campi.photos.dopo, ['u1']);
  assert.deepEqual(aggiungiFoto(prodotti[3], ['u1']).campi.photos.prima, [['http://127.0.0.1:4273/brand/segnaposto-prodotto.svg']]);
});
