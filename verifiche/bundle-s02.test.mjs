// S02 dei salvataggi: id e numero di una vendita nuova nei bundle serviti (tools/bundle-s02.mjs). Se l'id provvisorio è già di
// un'altra riga della pagina, il motore prende la vendita nuova per una modifica di quella e non la salva; il numero da leggere invece
// segue quelli del database.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MODIFICHE_S02 } from '../tools/bundle-s02.mjs';

const ASSETS = new URL('../frontend/ishtar-lab/assets/', import.meta.url);
const leggi = f => readFileSync(new URL(f, ASSETS), 'utf8');
const conta = (testo, pezzo) => testo.split(pezzo).length - 1;

test('ogni coppia è applicata una volta e il testo di prima non resta', () => {
  for (const [file, coppie] of Object.entries(MODIFICHE_S02)) {
    const testo = leggi(file);
    for (const [prima, dopo] of coppie) {
      assert.equal(conta(testo, dopo), 1, `${file}: ${dopo}`);
      assert.equal(conta(testo, prima), 0, `${file}: resta ${prima}`);
    }
  }
});

test('l’id nuovo non è mai quello di una riga della pagina, e il numero segue il database', () => {
  for (const [file, stato, numeroIn] of [['channels-DYxXzfFW.js', 'H', /let n=(Math\.max\(0,\.\.\.H\.orders\.map\(.+?\)\)\+1),r=\{id:/], ['index-Bjs79DLG.js', 'O', /let i=(Math\.max\(0,\.\.\.O\.orders\.map\(.+?\)\)\+1),o=De\(n\),c=\{id:/]]) {
    const id = /\{id:(`\$\{.+?\}`),n/.exec(MODIFICHE_S02[file][0][1])[1], numero = numeroIn.exec(leggi(file))[1];
    const calcola = (formula, orders) => Function(stato, `return ${formula}`)({ orders });
    // La vendita «42» non è riuscita; quella battuta intanto ha l'id «43» e dal database il numero 42.
    const righe = [{ id: 'ord_a', n: 41 }, { id: '43', n: 42 }];
    assert.deepEqual([calcola(id, righe), calcola(numero, righe)], ['44', 43], file);
    assert.deepEqual([calcola(id, []), calcola(numero, [])], ['1', 1], `${file}: primo ordine`);
    assert.deepEqual([calcola(id, [{ id: 'ord_a', n: 7 }, { id: '9', n: 9 }]), calcola(numero, [{ id: 'ord_a', n: 7 }, { id: '9', n: 9 }])], ['10', 10], `${file}: numeri e id in pari`);
  }
});
