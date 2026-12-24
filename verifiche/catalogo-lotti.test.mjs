// Ticket 05 dei piani: lotti CSV nel pannello (IMP-02, IMP-04, IMP-10). Impronta del file, resoconto riga per riga
// sicuro nei fogli di calcolo, testi degli esiti e dell'annullamento; vuoto, zero e «non disponibile» nelle importazioni.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { improntaFile, esitoCsv, nomeFileEsito, riepilogoLotto, annullabile, valoriRiga, testoAnnullamento, pesoLeggibile } from '../frontend/ishtar-lab/catalogo/lotti.mjs';
import { prodottoDaRiga, nonDisponibile } from '../frontend/ishtar-lab/catalogo/importa.mjs';

const conLingua = async (l, fn) => { const prima = globalThis.__ilLingua; globalThis.__ilLingua = l; try { return await fn(); } finally { globalThis.__ilLingua = prima; } };

test('impronta: SHA-256 dei byte del file, uguale a quella di node', async () => {
  const byte = new TextEncoder().encode('\uFEFFSKU;Nome\r\nA-1;Gonna\r\n');
  assert.equal(await improntaFile(byte.buffer), createHash('sha256').update(byte).digest('hex'));
  assert.match(await improntaFile(new Uint8Array(0).buffer), /^[0-9a-f]{64}$/);
});

const dettaglio = {
  lotto: { id: 'lcsv_01ABCDEF', nome_file: 'listino fornitore.csv' },
  righe: [
    { riga: 2, sku: 'A-1', esito: 'creato', prodotto_id: 'prod_1', valori: { name: 'Gonna' }, annullamento: { esito: 'rimosso', motivo: 'rimosso' } },
    { riga: 3, sku: 'B-1', esito: 'aggiornato', prodotto_id: 'prod_2', valori: { campi: { price: { prima: 100, dopo: 120 }, 'custom.taglia_eu': { prima: null, dopo: '42' } }, scorte: { prima: 5, dopo: 8 } },
      annullamento: { esito: 'in parte', ripristinati: ['stock'], lasciati: [{ campo: 'price', motivo: 'cambiato' }] } },
    { riga: 4, sku: '=HYPERLINK("x")', esito: 'errore', motivo: 'Categoria non riconosciuta' },
    { riga: 5, sku: 'C;1', esito: 'invariato', motivo: 'prezzo non disponibili nel file: restano come sono' },
  ],
};

test('resoconto CSV: una riga per riga del file, celle sicure nei fogli di calcolo, valori prima → dopo', async () => {
  await conLingua('it', () => {
    const testo = esitoCsv(dettaglio, k => ({ price: 'prezzo', stock: 'scorte', 'custom.taglia_eu': 'Taglia EU' }[k] ?? k));
    assert.ok(testo.startsWith('\uFEFF'), 'BOM per Excel');
    const righe = testo.slice(1).trimEnd().split('\r\n');
    assert.equal(righe.length, 5);
    assert.equal(righe[0], 'Riga;SKU;Esito;Motivo;Prodotto;Valori (prima → dopo);Annullamento');
    assert.equal(righe[1], '2;A-1;creato;;prod_1;;prodotto tolto');
    assert.equal(righe[2], '3;B-1;aggiornato;;prod_2;"prezzo: 100 → 120; Taglia EU: vuoto → 42; scorte: 5 → 8";"ripristinati: scorte; lasciati: prezzo (cambiato dopo l’importazione)"');
    assert.ok(righe[3].startsWith(`4;"'=HYPERLINK(""x"")";errore;Categoria non riconosciuta`), righe[3]);
    assert.ok(righe[4].startsWith('5;"C;1";invariato;'), 'separatore dentro la cella tra virgolette');
  });
  await conLingua('en', () => {
    const testo = esitoCsv(dettaglio);
    const righe = testo.slice(1).trimEnd().split('\r\n');
    assert.equal(righe[0], 'Row,SKU,Result,Reason,Product,Values (before → after),Undo', 'in inglese la virgola');
    assert.ok(righe[3].includes('Category not recognised') || righe[3].includes('Categoria non riconosciuta'));
    assert.ok(righe[1].endsWith(',product removed'));
  });
});

test('resoconto: nessun dato personale, solo quello che il server manda (il costo lo toglie lui senza margini)', async () => {
  await conLingua('it', () => {
    const testo = esitoCsv({ lotto: { id: 'lcsv_1' }, righe: [{ riga: 2, sku: 'X', esito: 'aggiornato', valori: { campi: { price: { prima: 1, dopo: 2 } } } }] });
    assert.doesNotMatch(testo, /@|cost|creato_da|C:\\/);
  });
});

test('nome del file del resoconto, riepilogo, peso e annullabilità', async () => {
  await conLingua('it', () => {
    assert.equal(nomeFileEsito(dettaglio.lotto), 'esito-listino-fornitore-abcdef.csv');
    assert.equal(nomeFileEsito({ id: 'lcsv_1', nome_file: '../../x.CSV' }), 'esito-x-lcsv_1.csv');
    assert.equal(riepilogoLotto({ creato: 2, aggiornato: 1, errore: 1, conflitto: 1 }), '2 creati, 1 aggiornati, 0 invariati, 0 ignorati, 2 errori');
    assert.equal(pesoLeggibile(1536), '2 KB');
    assert.equal(pesoLeggibile(1.5 * 1024 * 1024), '1,5 MB');
  });
  assert.equal(annullabile({ stato: 'concluso', conteggi: { creato: 1 } }), true);
  assert.equal(annullabile({ stato: 'aperto', conteggi: { invariato: 3 } }), false, 'niente scritto, niente da annullare');
  assert.equal(annullabile({ stato: 'annullato', conteggi: { creato: 2, annullate: 1 } }), true, 'annullamento a metà');
  assert.equal(annullabile({ stato: 'annullato', conteggi: { creato: 2, annullate: 2 } }), false);
});

test('testi delle righe: valori solo per gli aggiornamenti, annullamento in una frase', async () => {
  await conLingua('it', () => {
    assert.equal(valoriRiga({ esito: 'creato', valori: { name: 'x' } }), '');
    assert.equal(valoriRiga({ esito: 'aggiornato', valori: { campi: { status: { prima: 'draft', dopo: 'published' } } } }), 'status: draft → published');
    assert.equal(testoAnnullamento(null), '');
    assert.equal(testoAnnullamento({ esito: 'lasciata', motivo: 'venduto' }), 'lasciato: venduto o riservato');
    assert.equal(testoAnnullamento({ esito: 'lasciata', motivo: 'modificato' }), 'lasciato: modificato dopo l’importazione');
    assert.equal(testoAnnullamento({ esito: 'ripristinata', ripristinati: ['price', 'stock'], lasciati: [] }), 'ripristinati: price, stock');
  });
});

test('vuoto, zero e «non disponibile» (IMP-04): prodotto esistente e prodotto nuovo', async () => {
  await conLingua('it', () => {
    for (const v of ['n/d', 'ND', 'N/A', 'non disponibile', 'Not available']) assert.equal(nonDisponibile(v), true, v);
    for (const v of ['0', '', 'nessuno', '-']) assert.equal(nonDisponibile(v), false, v);
    const mappatura = ['sku', 'name', 'category', 'price', 'cost', 'stock'], categorie = [{ name: 'Gonne' }];
    const esistente = { id: 'p1', sku: 'G-1', name: 'Gonna', category: 'Gonne', price: 100, cost: 40, stock: 5, photos: [], custom: {} };
    const leggi = (riga, vecchio = null, note = []) => ({ p: prodottoDaRiga(riga, { mappatura, categorie, esistente: vecchio, note }), note });
    // Esistente: vuoto lascia com'è, «non disponibile» lascia com'è e lo segnala, 0 scrive 0.
    let r = leggi(['G-1', 'Gonna', 'Gonne', '', 'n/d', '0'], esistente);
    assert.deepEqual([r.p.price, r.p.cost, r.p.stock], [100, 40, 0]);
    assert.deepEqual(r.note, [{ campo: 'cost', stato: 'nd' }]);
    // Nuovo: 0 è un valore vero; vuoto o «non disponibile» in una colonna associata fermano la riga.
    r = leggi(['N-1', 'Nuova', 'Gonne', '0', '0', '0']);
    assert.deepEqual([r.p.price, r.p.cost, r.p.stock], [0, 0, 0]);
    assert.throws(() => leggi(['N-1', 'Nuova', 'Gonne', '', '10', '1']), /Prezzo vuoto per un prodotto nuovo/);
    assert.throws(() => leggi(['N-1', 'Nuova', 'Gonne', '20', 'n/d', '1']), /Costo «non disponibile» per un prodotto nuovo/);
    // Colonna non associata: il prodotto nuovo parte da 0 (l'anteprima lo dice).
    const senzaCosto = prodottoDaRiga(['N-2', 'Altra', 'Gonne', '20'], { mappatura: ['sku', 'name', 'category', 'price'], categorie });
    assert.deepEqual([senzaCosto.price, senzaCosto.cost, senzaCosto.stock], [20, 0, 0]);
    // Campo personalizzato numerico: «non disponibile» tiene il valore salvato.
    const campi = [{ id: 'vita_cm', label: 'Vita (cm)', type: 'number', category: '', options: [], required: false }];
    const note = [];
    const p = prodottoDaRiga(['G-1', 'Gonna', 'Gonne', 'n/d'], { mappatura: ['sku', 'name', 'category', 'custom'], campi, categorie, campiExtra: { 3: 'vita_cm' }, esistente: { ...esistente, custom: { vita_cm: 70 } }, note });
    assert.equal(p.custom.vita_cm, 70);
    assert.deepEqual(note, [{ campo: 'vita_cm', etichetta: 'Vita (cm)', stato: 'nd' }]);
  });
});
