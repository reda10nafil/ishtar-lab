// Orders › Returns come nel riferimento (ticket 11, passaggio C): motivi fissi più «Altro», riquadri, filtro Tutti /
// Aperti, stato vuoto in tre casi, pannello dei motivi, dettaglio del reso. Più «Avvia un reso» (azioni-ordine.mjs) e il
// filtro passato dalla Packing board a Tutti gli ordini (ordini-elenco.mjs). Nessun DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MOTIVI, motivoDi, testoMotivo, statoReso, aperto, riepilogoResi, motivi, FILTRI, FILTRO_PREDEFINITO, elencoResi, vuoto,
  dettaglioReso, TESTI,
} from '../frontend/ishtar-lab/moduli/resi-elenco.mjs';
import { ordiniRendibili, cercaOrdine, righeDemo, prossimoIdReso, nuovoReso } from '../frontend/ishtar-lab/moduli/azioni-ordine.mjs';
import { prendiFiltro, CHIAVE_FILTRO } from '../frontend/ishtar-lab/moduli/ordini-elenco.mjs';

const ORA = Date.UTC(2026, 9, 30, 9, 0);
const G = 864e5;
const reso = (id, extra = {}) => ({ id, order: 'o1', t: ORA - G, reason: 'Taglia sbagliata', pid: 'p1', qty: 1, step: 0, refund: 20, ...extra });
const ordine = (id, extra = {}) => ({
  id, n: Number(id.replace(/\D/g, '')) || 1, t: ORA - 2 * G, channel: 'online', customer: 'c1', fulfil: 'delivered',
  lines: [{ pid: 'p1', qty: 2, price: 20 }], ...extra,
});

test('motivi: elenco fisso con «Altro» in fondo, etichette italiane', () => {
  assert.deepEqual(MOTIVI.map(m => m.id), ['taglia', 'difetto', 'diverso', 'sbagliato', 'ripensato', 'ritardo', 'altro']);
  assert.equal(MOTIVI.at(-1).etichetta, 'Altro');
  assert.ok(MOTIVI.every(m => m.etichetta === m.chiave));
});

test('motivoDi: etichetta italiana o inglese → motivo; testo libero (anche dei resi già salvati) → Altro col testo', () => {
  assert.deepEqual(motivoDi('Taglia sbagliata'), { id: 'taglia', etichetta: 'Taglia sbagliata', dettaglio: '' });
  assert.equal(motivoDi('  wrong size. ').id, 'taglia');
  assert.equal(motivoDi('Faulty or damaged').id, 'difetto');
  // I quattro resi di esempio del kit, in inglese, vanno sul motivo più vicino senza mostrare il testo.
  assert.deepEqual(motivoDi('Ordered the wrong size'), { id: 'taglia', etichetta: 'Taglia sbagliata', dettaglio: '' });
  assert.equal(motivoDi('Glass jar cracked in transit').id, 'difetto');
  assert.equal(motivoDi('Wick tunnelled on first burn').id, 'difetto');
  assert.equal(motivoDi('Scent too strong for a small room').id, 'ripensato');
  assert.deepEqual(motivoDi('Il colore non era quello del sito'), { id: 'altro', etichetta: 'Altro', dettaglio: 'Il colore non era quello del sito' });
  assert.deepEqual(motivoDi(''), { id: 'altro', etichetta: 'Altro', dettaglio: '' });
  assert.deepEqual(motivoDi(null), { id: 'altro', etichetta: 'Altro', dettaglio: '' });
  assert.deepEqual(motivoDi('Altro'), { id: 'altro', etichetta: 'Altro', dettaglio: '' });
});

test('testoMotivo: si salva l’etichetta italiana, o il testo libero per «Altro»; senza scelta o senza testo è un errore', () => {
  assert.equal(testoMotivo('difetto'), 'Difettoso o danneggiato');
  assert.equal(testoMotivo('altro', '  Regalo doppio  '), 'Regalo doppio');
  assert.equal(testoMotivo('altro', 'x'.repeat(600)).length, 500);
  assert.throws(() => testoMotivo(''), /motivo/);
  assert.throws(() => testoMotivo('boh'), /motivo/);
  assert.throws(() => testoMotivo('altro', '   '), /motivo/);
  // Quello che si salva si rilegge come lo stesso motivo.
  for (const m of MOTIVI.filter(x => x.id !== 'altro')) assert.equal(motivoDi(testoMotivo(m.id)).id, m.id);
});

test('stato del reso: le fasi della board, con «In viaggio» dopo l’approvazione', () => {
  assert.deepEqual([0, 1, 2, 3].map(s => statoReso(s).etichetta), ['Richiesto', 'In viaggio', 'Ricevuto', 'Rimborsato']);
  assert.deepEqual([0, 1, 2].map(s => statoReso(s).azione), ['Approva', 'Segna ricevuto', 'Rimborsa']);
  assert.equal(statoReso(3).azione, '');
  assert.equal(statoReso(undefined).etichetta, 'Richiesto');
  assert.equal(aperto(reso('R-1', { step: 2 })), true);
  assert.equal(aperto(reso('R-1', { step: 3 })), false);
});

test('riepilogo: resi e quota sugli ordini in 30 giorni (cassa compresa), rimborsato in 30 giorni, motivo più frequente di sempre', () => {
  const ordini = [
    ...Array.from({ length: 8 }, (_, i) => ordine(`o${i + 1}`, { t: ORA - (i + 1) * G })),
    ordine('o9', { t: ORA - 40 * G }),
    ordine('s1', { t: ORA - G, channel: 'shop' }),
  ];
  const resi = [
    reso('R-1', { t: ORA - 2 * G, reason: 'Difettoso o danneggiato', step: 3, refund: 30, refundT: ORA - G }),
    reso('R-2', { t: ORA - 5 * G, reason: 'Glass jar cracked in transit', step: 1 }),
    reso('R-3', { t: ORA - 50 * G, reason: 'Taglia sbagliata', step: 3, refund: 40, refundT: ORA - 45 * G }),
    reso('R-4', { t: ORA - 60 * G, reason: 'Qualcosa di strano', step: 3, refund: 10 }),
    reso('R-5', { t: ORA - 61 * G, reason: 'Un’altra storia', step: 3, refund: 10 }),
  ];
  const r = riepilogoResi(resi, { ordini, ora: ORA });
  assert.equal(r.resi, 2);
  assert.equal(r.quota, 2 / 9);
  assert.equal(r.rimborsato, 30);
  assert.equal(r.aperti, 1);
  assert.equal(r.totale, 5);
  // «Altro» ha due resi come «Difettoso», ma vince un motivo dell'elenco.
  assert.deepEqual([r.top.id, r.top.n], ['difetto', 2]);
  assert.equal(riepilogoResi([], { ordini, ora: ORA }).top, null);
  assert.equal(riepilogoResi(resi, { ordini: [], ora: ORA }).quota, 0);
  // Solo «Altro»: allora è lui il più frequente.
  assert.equal(riepilogoResi([reso('R-9', { reason: 'boh' })], { ora: ORA }).top.id, 'altro');
});

test('pannello dei motivi: dal più frequente, a parità l’ordine dell’elenco, «Altro» ultimo; barre rispetto al primo', () => {
  const m = motivi([
    reso('R-1', { reason: 'Arrivato in ritardo' }), reso('R-2', { reason: 'Taglia sbagliata' }),
    reso('R-3', { reason: 'testo libero' }), reso('R-4', { reason: 'Arrivato in ritardo' }),
  ]);
  assert.deepEqual(m.voci.map(v => [v.id, v.n]), [['ritardo', 2], ['taglia', 1], ['altro', 1]]);
  assert.deepEqual(m.voci.map(v => v.quota), [1, 0.5, 0.5]);
  assert.equal(m.totale, 4);
  assert.deepEqual(motivi([]), { voci: [], totale: 0 });
});

test('elenco: Tutti di partenza, dal più recente; Aperti senza i rimborsati; i conteggi di tutti e due', () => {
  assert.equal(FILTRO_PREDEFINITO, 'tutti');
  assert.deepEqual(FILTRI.map(f => f.id), ['tutti', 'aperti']);
  const resi = [reso('R-1', { t: ORA - 3 * G, step: 3 }), reso('R-2', { t: ORA - G, step: 0 }), reso('R-3', { t: ORA - 2 * G, step: 2 })];
  const tutti = elencoResi(resi);
  assert.deepEqual(tutti.righe.map(r => r.id), ['R-2', 'R-3', 'R-1']);
  assert.deepEqual(tutti.conteggi, { tutti: 3, aperti: 2 });
  assert.deepEqual(elencoResi(resi, 'aperti').righe.map(r => r.id), ['R-2', 'R-3']);
  assert.notEqual(tutti.righe, resi);
  assert.deepEqual(resi.map(r => r.id), ['R-1', 'R-2', 'R-3']);
});

test('stato vuoto: senza resi non dice «tutti rimborsati»; con i soli rimborsati sì; altrimenti «prova un altro filtro»', () => {
  const nessuno = vuoto([], 'aperti');
  assert.equal(nessuno.titolo, 'Ancora nessun reso');
  assert.equal(nessuno.avvia, true);
  assert.doesNotMatch(nessuno.testo, /rimborsat/);
  assert.equal(vuoto([], 'tutti').titolo, 'Ancora nessun reso');
  const rimborsati = vuoto([reso('R-1', { step: 3 })], 'aperti');
  assert.equal(rimborsati.titolo, 'Nessun reso aperto');
  assert.match(rimborsati.testo, /rimborsati/);
  assert.equal(rimborsati.avvia, false);
  assert.equal(vuoto([reso('R-1', { step: 1 })], 'altro').titolo, 'Nessun reso qui');
});

test('dettaglio: ordine col numero, cliente, articolo con quantità × prezzo della riga, rimborsato solo a fine percorso', () => {
  const ordini = [ordine('o1', { n: 4321 })];
  const clienti = [{ id: 'c1', name: 'Ada Rossi', email: 'ada@example.test', city: 'Torino' }];
  const prodotti = [{ id: 'p1', name: 'Tosca' }];
  const d = dettaglioReso(reso('R-7', { qty: 2, refund: 40, reason: 'Regalo doppio' }), { ordini, clienti, prodotti });
  assert.equal(d.numero, 'R-7');
  assert.equal(d.ordine, '4321');
  assert.equal(d.ordineId, 'o1');
  assert.equal(d.canale, 'online');
  assert.equal(d.stato.etichetta, 'Richiesto');
  assert.deepEqual(d.motivo, { id: 'altro', etichetta: 'Altro', dettaglio: 'Regalo doppio' });
  assert.deepEqual(d.articoli, [{ pid: 'p1', nome: 'Tosca', quantita: 2, prezzo: 20, totale: 40 }]);
  assert.deepEqual(d.cliente, { id: 'c1', nome: 'Ada Rossi', email: 'ada@example.test', citta: 'Torino' });
  assert.equal(d.rimborsatoIl, null);
  const fatto = dettaglioReso(reso('R-8', { step: 3, refundT: ORA }), { ordini, clienti, prodotti });
  assert.equal(fatto.rimborsatoIl, ORA);
  // Ordine del database: vale quanto è stato pagato il pezzo, con sconto e IVA, non il prezzo della riga.
  const pagato = dettaglioReso({ id: 'R-9', order: 'o9', step: 3, pid: 'p1', qty: 2, refund: 33.98, t: 1 }, { ordini: [{ id: 'o9', lines: [{ pid: 'p1', qty: 3, price: 19.99, paid: 50.9745 }] }] });
  assert.deepEqual([pagato.articoli[0].prezzo, pagato.articoli[0].totale, pagato.importo], [16.99, 33.98, 33.98]);
  // Senza ordine né prodotto: il prezzo viene dal rimborso, il nome è generico.
  const solo = dettaglioReso(reso('R-9', { order: 'sparito', pid: 'x', qty: 2, refund: 30 }));
  assert.equal(solo.ordine, 'sparito');
  assert.equal(solo.cliente, null);
  assert.deepEqual(solo.articoli[0], { pid: 'x', nome: 'Prodotto', quantita: 2, prezzo: 15, totale: 30 });
  assert.equal(dettaglioReso(null), null);
});

test('testi della pagina con i numeri al singolare e al plurale', () => {
  assert.equal(TESTI.quanti(1), '1 reso');
  assert.equal(TESTI.quanti(14), '14 resi');
  assert.equal(TESTI.sempre(43), 'Da sempre · 43 resi');
  assert.equal(TESTI.quota('1,4%'), '1,4% degli ordini');
  assert.equal(TESTI.reso('R-3'), 'Reso R-3');
});

test('dettaglio: dove torna il denaro e dove è andata la merce', () => {
  const vedi = (o, r) => { const d = dettaglioReso(reso('R-1', { order: 'o1', ...r }), { ordini: [ordine('o1', o)] }); return [d.cassa, d.dove, d.merce]; };
  assert.deepEqual(vedi({}, { step: 1 }), [false, TESTI.dove, null]);
  assert.deepEqual(vedi({}, { step: 2, dest: 'rimetti' }), [false, TESTI.dove, 'Rimessa in vendita']);
  assert.deepEqual(vedi({ channel: 'shop', method: 'Cash' }, { step: 3, dest: 'scarta' }), [true, TESTI.doveContanti, 'Scartata']);
  assert.deepEqual(vedi({ channel: 'shop', method: 'Card on the till' }, { step: 2 }), [true, TESTI.doveLettore, null]);
  // Vendita vecchia senza il metodo: non si indovina.
  assert.equal(vedi({ channel: 'shop', method: 'Shop till' }, { step: 2 })[1], TESTI.doveCassa);
  assert.equal(vedi({ channel: 'shop' }, { step: 2 })[1], TESTI.doveCassa);
});

test('Avvia un reso: ordini spediti e vendite della cassa, senza reso aperto e con qualcosa ancora da rendere, dal più recente', () => {
  const ordini = [
    ordine('o1', { t: ORA - 3 * G }),
    ordine('o2', { t: ORA - G }),
    ordine('o3', { fulfil: 'unfulfilled' }),
    ordine('o4', { t: ORA - 2 * G, channel: 'shop', fulfil: 'collected' }),
    ordine('o5'),
    ordine('o6'),
  ];
  const resi = [
    reso('R-1', { order: 'o5', step: 1 }),
    reso('R-2', { order: 'o6', step: 3, qty: 2 }),
    reso('R-3', { order: 'o1', step: 3, qty: 1 }),
  ];
  assert.deepEqual(ordiniRendibili(ordini, resi).map(o => o.id), ['o2', 'o4', 'o1']);
  assert.equal(cercaOrdine(ordini, '#2')?.id, 'o2');
  assert.equal(cercaOrdine(ordini, ' 2 ')?.id, 'o2');
  assert.equal(cercaOrdine(ordini, 'o1')?.id, 'o1');
  assert.equal(cercaOrdine(ordini, '#99'), null);
  assert.equal(cercaOrdine(ordini, ''), null);
  const righe = righeDemo(ordini[0], resi, pid => (pid === 'p1' ? 'Tosca' : ''));
  assert.deepEqual(righe, [{ rid: 'p1', pid: 'p1', titolo: 'Tosca', max: 1, prezzo: 20 }]);
  assert.deepEqual(righeDemo(ordini[5], resi), []);
  // La riga demo passa dal controllo della quantità di nuovoReso.
  assert.equal(nuovoReso({ ordine: ordini[0], riga: righe[0], quantita: 1, motivo: 'Taglia sbagliata', ora: ORA, id: 'R-4' }).refund, 20);
  assert.throws(() => nuovoReso({ ordine: ordini[0], riga: righe[0], quantita: 2, motivo: '', ora: ORA, id: 'R-4' }));
  assert.equal(prossimoIdReso([{ id: 'R-219' }, { id: 'R-224' }, { id: 'R-nuovo-1' }]), 'R-225');
  assert.equal(prossimoIdReso([]), 'R-1');
});

test('filtro dalla Packing board: si legge una volta e solo se valido', () => {
  const archivio = (valore) => {
    const m = new Map(valore === undefined ? [] : [[CHIAVE_FILTRO, valore]]);
    return { getItem: k => m.get(k) ?? null, removeItem: k => m.delete(k), m };
  };
  const a = archivio(JSON.stringify({ chip: 'done', periodo: '30' }));
  assert.deepEqual(prendiFiltro(a), { chip: 'done', periodo: '30' });
  assert.equal(a.m.has(CHIAVE_FILTRO), false);
  assert.deepEqual(prendiFiltro(a), {});
  assert.deepEqual(prendiFiltro(archivio(JSON.stringify({ chip: 'boh', periodo: '999' }))), {});
  assert.deepEqual(prendiFiltro(archivio('{rotto')), {});
  assert.deepEqual(prendiFiltro(archivio()), {});
  assert.deepEqual(prendiFiltro(null), {});
});
