// Conti del contrasto della prova di accessibilità (piani, ticket 07, UX-05): rapporto WCAG, testo grande, PNG letto senza
// librerie, misura di un testo sui punti di due catture, indicatore del fuoco.
import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { rapporto, componi, grande, richiesto, percentile, esadecimale, leggiPng, misuraTesto, stimaInvisibile, misuraFuoco } from '../tools/prove-schermo/contrasto-conti.mjs';

const vicino = (a, b, d = 0.01) => assert.ok(Math.abs(a - b) <= d, `${a} non è ${b}`);

test('rapporto di contrasto come nelle WCAG', () => {
  vicino(rapporto([255, 255, 255], [0, 0, 0]), 21);
  vicino(rapporto([0, 0, 0], [255, 255, 255]), 21);
  vicino(rapporto([120, 120, 120], [120, 120, 120]), 1);
  vicino(rapporto([0x77, 0x77, 0x77], [255, 255, 255]), 4.48);   // il grigio classico appena sotto 4,5
  vicino(rapporto([0x76, 0x76, 0x76], [255, 255, 255]), 4.54);
});

test('colore con l’alfa sopra uno sfondo', () => {
  assert.deepEqual(componi([255, 255, 255, 0.5], [0, 0, 0]), [127.5, 127.5, 127.5]);
  assert.deepEqual(componi([10, 20, 30], [0, 0, 0]), [10, 20, 30]);
  assert.deepEqual(componi([10, 20, 30, 0], [1, 2, 3]), [1, 2, 3]);
});

test('testo grande: 24 px, o 18,66 px in grassetto', () => {
  assert.equal(grande(24, 400), true); assert.equal(grande(23.9, 400), false);
  assert.equal(grande(18.66, 700), true); assert.equal(grande(18.66, 600), false); assert.equal(grande(18, 700), false);
  assert.equal(richiesto(14, 400), 4.5); assert.equal(richiesto(28, 400), 3);
  assert.equal(percentile([5, 1, 3, 2, 4], 50), 3); assert.equal(percentile([], 50), null);
  assert.equal(esadecimale([255, 0, 16.4]), '#ff0010');
});

// PNG fatto a mano: righe con i cinque filtri, compresso con zlib. Il CRC non viene letto.
const png = (w, h, bpp, righe) => {
  const pezzo = (tipo, dati) => { const b = Buffer.alloc(12 + dati.length); b.writeUInt32BE(dati.length, 0); b.write(tipo, 4, 'latin1'); dati.copy(b, 8); return b; };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = bpp === 4 ? 6 : 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), pezzo('IHDR', ihdr), pezzo('IDAT', deflateSync(Buffer.concat(righe))), pezzo('IEND', Buffer.alloc(0))]);
};
// Codifica una riga con un filtro, data la riga di sopra (come farebbe un codificatore).
const filtra = (f, riga, sopra, bpp) => {
  const out = Buffer.alloc(riga.length + 1); out[0] = f;
  for (let i = 0; i < riga.length; i++) {
    const a = i >= bpp ? riga[i - bpp] : 0, b = sopra[i], c = i >= bpp ? sopra[i - bpp] : 0;
    const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    const pred = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
    out[i + 1] = (riga[i] - pred) & 255;
  }
  return out;
};

test('PNG letto senza librerie: RGB e RGBA, tutti i filtri', () => {
  for (const bpp of [3, 4]) {
    const w = 4, h = 5, grezze = Array.from({ length: h }, (_, y) => Buffer.from(Array.from({ length: w * bpp }, (_, i) => (y * 53 + i * 31 + 7) & 255)));
    const righe = grezze.map((r, y) => filtra(y % 5, r, y ? grezze[y - 1] : Buffer.alloc(w * bpp), bpp));
    const { w: lw, h: lh, d } = leggiPng(png(w, h, bpp, righe));
    assert.deepEqual([lw, lh], [w, h]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4, q = x * bpp;
      assert.deepEqual([...d.subarray(o, o + 4)], [grezze[y][q], grezze[y][q + 1], grezze[y][q + 2], bpp === 4 ? grezze[y][q + 3] : 255]);
    }
  }
  assert.throws(() => leggiPng(Buffer.from('ciao, non sono un png')));
});

// Due «catture» 40×10: sfondo grigio; nella prima un rettangolo di testo bianco (le lettere) da x=5 a 30, y=2-7.
const catture = (testo = [255, 255, 255], sfondo = [60, 60, 60], sfumato = false) => {
  const w = 40, h = 10, con = new Uint8Array(w * h * 4), senza = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = (y * w + x) * 4, s = sfumato ? [Math.round(x * 6), 60, 60] : sfondo;
    senza.set([...s, 255], k);
    con.set([...(x >= 5 && x < 30 && y >= 2 && y < 8 ? testo : s), 255], k);
  }
  return { w, con, senza };
};

test('testo pieno: colore calcolato sopra lo sfondo misurato', () => {
  const { w, con, senza } = catture();
  const m = misuraTesto(con, senza, w, { rects: [[0, 0, 40, 10]], colore: [255, 255, 255, 1], opacita: 1 });
  assert.equal(m.stato, 'misurato'); assert.equal(m.metodo, 'colore');
  vicino(m.rapporto, rapporto([255, 255, 255], [60, 60, 60]));
  assert.deepEqual(m.sfondo, [60, 60, 60]); assert.equal(m.punti, 25 * 6);
  // Testo semitrasparente: conta il colore composto, non quello pieno.
  const mezzo = misuraTesto(con, senza, w, { rects: [[0, 0, 40, 10]], colore: [255, 255, 255, 0.5], opacita: 1 });
  vicino(mezzo.rapporto, rapporto(componi([255, 255, 255, 0.5], [60, 60, 60]), [60, 60, 60]));
});

test('testo trasparente o sotto un antenato semitrasparente: dai punti, colonna peggiore', () => {
  // Sfondo che va dal grigio scuro al rosso: a destra il bianco contrasta meno.
  const { w, con, senza } = catture([255, 255, 255], null, true);
  const m = misuraTesto(con, senza, w, { rects: [[0, 0, 40, 10]], colore: [0, 0, 0, 0], opacita: 1, trasparente: true });
  assert.equal(m.metodo, 'punti');
  // Colonne di 24 px: x 0-23 e x 24-47. Nella seconda (lettere da x 24 a 29, sfondo più chiaro) il 90° percentile prende le
  // lettere più nette, x 24 (sfondo 144); la seconda colonna è la peggiore e vince lei.
  vicino(m.rapporto, rapporto([255, 255, 255], [144, 60, 60]));
  assert.ok(m.rapporto < rapporto([255, 255, 255], [36, 60, 60]));
  assert.deepEqual(m.sfondo, [144, 60, 60]);
  const c = catture();
  const op = misuraTesto(c.con, c.senza, c.w, { rects: [[0, 0, 40, 10]], colore: [255, 255, 255, 1], opacita: 0.5 });
  assert.equal(op.metodo, 'punti');
});

test('dai punti: una colonna con pochi punti, il bordo di una lettera tagliata, non decide', () => {
  // Lettere bianche nette da x=2 a 45 (due colonne piene da 132 punti) e otto punti grigi a x=48-49 nella terza colonna: i
  // bordi sfumati di una lettera tagliata dalla pillola (automazioni spente, 26/12). Prima decidevano loro: 1,2 invece di 9.
  const w = 60, h = 10, con = new Uint8Array(w * h * 4), senza = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = (y * w + x) * 4, lettera = x >= 2 && x < 46 && y >= 2 && y < 8, bordo = x >= 48 && x < 50 && y >= 3 && y < 7;
    senza.set([60, 60, 60, 255], k);
    con.set([...(lettera ? [255, 255, 255] : bordo ? [80, 80, 80] : [60, 60, 60]), 255], k);
  }
  const m = misuraTesto(con, senza, w, { rects: [[0, 0, 60, 10]], colore: [0, 0, 0, 0], opacita: 1, trasparente: true });
  assert.equal(m.metodo, 'punti');
  vicino(m.rapporto, rapporto([255, 255, 255], [60, 60, 60]));
});

test('testo coperto o uguale allo sfondo: invisibile, poi stimato dal colore', () => {
  const { w, senza } = catture();
  assert.equal(misuraTesto(senza, senza, w, { rects: [[0, 0, 40, 10]], colore: [255, 255, 255, 1] }).stato, 'invisibile');
  // Grigio 60 su grigio 60: la stima dice 1:1. Bianco: lo sfondo mediano è 60 e la stima lo vede alto.
  vicino(stimaInvisibile(senza, w, { rects: [[0, 0, 40, 10]], colore: [60, 60, 60, 1] }).rapporto, 1);
  assert.deepEqual(stimaInvisibile(senza, w, { rects: [[0, 0, 40, 10]], colore: [255, 255, 255, 1] }).sfondo, [60, 60, 60]);
  assert.equal(stimaInvisibile(senza, w, { rects: [[0, 0, 40, 10]], colore: [0, 0, 0, 0], trasparente: true }), null);
});

test('fuoco: conta l’anello di questo elemento, non quello dei vicini', () => {
  const w = 30, h = 20, vuoto = () => { const d = new Uint8Array(w * h * 4); for (let i = 0; i < d.length; i += 4) d.set([40, 40, 40, 255], i); return d; };
  const prima = vuoto(), con = vuoto(), dopo = vuoto();
  // Anello bianco di 2 px attorno a un elemento 20×10 in (5, 5), solo nella cattura col fuoco.
  for (let y = 3; y < 17; y++) for (let x = 3; x < 27; x++) if (y < 5 || y >= 15 || x < 5 || x >= 25) con.set([255, 255, 255, 255], (y * w + x) * 4);
  // L'anello del vicino precedente invade il riquadro in alto a sinistra, solo in «prima».
  for (let x = 0; x < 8; x++) prima.set([255, 255, 255, 255], (2 * w + x) * 4);
  const m = misuraFuoco(prima, con, dopo, w, [1, 1, 28, 18]);
  assert.equal(m.forti, 24 * 14 - 20 * 10);
  assert.ok(m.forti >= m.servono);
  // Solo uno sfondo appena più chiaro: cambia ma non basta.
  const tenue = vuoto(); for (let y = 5; y < 15; y++) for (let x = 5; x < 25; x++) tenue.set([52, 52, 52, 255], (y * w + x) * 4);
  const d = misuraFuoco(vuoto(), tenue, vuoto(), w, [1, 1, 28, 18]);
  assert.equal(d.forti, 0); assert.equal(d.cambiati, 200);
});
