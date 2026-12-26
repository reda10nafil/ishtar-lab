// Conti del contrasto (piani, ticket 07, UX-05, 26/12/2026): luminanza e rapporto delle WCAG 2.2, colore composto con l'alfa,
// lettura di un PNG senza librerie e misura di un testo sui punti di due catture della stessa vista, una con il testo e una
// col testo trasparente. Funzioni pure, provate in verifiche/contrasto-conti.test.mjs; le usa contrasto.mjs.
import { inflateSync } from 'node:zlib';

// Luminanza relativa di un colore sRGB 0-255 (WCAG 2.2, «relative luminance»).
export function luminanza([r, g, b]) {
  const f = c => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

// Rapporto di contrasto fra due colori: da 1 a 21.
export function rapporto(a, b) {
  const [chiaro, scuro] = [luminanza(a), luminanza(b)].sort((x, y) => y - x);
  return (chiaro + 0.05) / (scuro + 0.05);
}

// Un colore [r, g, b, alfa] dipinto sopra uno sfondo pieno [r, g, b].
export const componi = ([r, g, b, a = 1], [R, G, B]) => [r * a + R * (1 - a), g * a + G * (1 - a), b * a + B * (1 - a)];

// Testo grande per le WCAG: almeno 18 punti (24 px), o 14 punti (18,66 px) in grassetto. Gli basta 3:1, agli altri 4,5:1.
export const grande = (px, peso) => px >= 24 || (px >= 18.66 && peso >= 700);
export const richiesto = (px, peso) => (grande(px, peso) ? 3 : 4.5);

export function percentile(valori, p) {
  if (!valori.length) return null;
  const s = [...valori].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.round((p / 100) * (s.length - 1))))];
}

export const esadecimale = c => '#' + c.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

// PNG a 8 bit per canale, RGB o RGBA, non interlacciato: quelli che scatta Chromium. Torna {w, h, d} con d in RGBA.
export function leggiPng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('non è un PNG');
  let p = 8, w = 0, h = 0, tipo = 0;
  const idat = [];
  while (p < buf.length) {
    const n = buf.readUInt32BE(p), t = buf.toString('latin1', p + 4, p + 8);
    if (t === 'IHDR') {
      w = buf.readUInt32BE(p + 8); h = buf.readUInt32BE(p + 12); tipo = buf[p + 17];
      if (buf[p + 16] !== 8 || ![2, 6].includes(tipo) || buf[p + 20] !== 0) throw new Error('PNG non gestito: serve 8 bit, RGB o RGBA, non interlacciato');
    } else if (t === 'IDAT') idat.push(buf.subarray(p + 8, p + 8 + n));
    else if (t === 'IEND') break;
    p += 12 + n;
  }
  const bpp = tipo === 6 ? 4 : 3, riga = w * bpp, grezzo = inflateSync(Buffer.concat(idat)), d = new Uint8Array(w * h * 4);
  let prima = new Uint8Array(riga), ora = new Uint8Array(riga);
  for (let y = 0; y < h; y++) {
    const filtro = grezzo[y * (riga + 1)], s = grezzo.subarray(y * (riga + 1) + 1, (y + 1) * (riga + 1));
    for (let i = 0; i < riga; i++) {
      const sx = i >= bpp ? ora[i - bpp] : 0, su = prima[i], ss = i >= bpp ? prima[i - bpp] : 0;
      let v = s[i];
      if (filtro === 1) v += sx;
      else if (filtro === 2) v += su;
      else if (filtro === 3) v += (sx + su) >> 1;
      else if (filtro === 4) { const q = sx + su - ss, pa = Math.abs(q - sx), pb = Math.abs(q - su), pc = Math.abs(q - ss); v += pa <= pb && pa <= pc ? sx : pb <= pc ? su : ss; }
      ora[i] = v & 255;
    }
    for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, q = x * bpp; d[o] = ora[q]; d[o + 1] = ora[q + 1]; d[o + 2] = ora[q + 2]; d[o + 3] = bpp === 4 ? ora[q + 3] : 255; }
    [prima, ora] = [ora, prima];
  }
  return { w, h, d };
}

/**
 * Contrasto di un testo misurato sui punti. `con` e `senza`: RGBA della stessa vista (larghezza `w`) col testo e col testo
 * trasparente; fuori dalle lettere sono uguali, quindi i punti che cambiano sono le lettere. `voce`: {rects: [[x, y, w, h]],
 * colore: [r, g, b, alfa] del testo, opacita: prodotto delle opacità degli antenati, punti: vero se un antenato ha filtri o
 * fusioni, trasparente: vero se il testo non ha un colore pieno (trasparente o sfumato)}.
 * Sfondo: i punti sotto le lettere nella cattura senza testo. Colore del testo: quello calcolato, composto con l'alfa sopra
 * quello sfondo (metodo «colore», il 10° percentile dei punti: conta la parte peggiore di uno sfondo che cambia); se il
 * colore calcolato non basta (trasparente, sfumato, opacità o filtri sopra), dai punti stessi: colonne di 24 px, in ognuna
 * il 90° percentile (le lettere piene, non i bordi sfumati), poi la colonna peggiore (metodo «punti»). Una colonna con meno
 * di un quarto dei punti di quella mediana non decide: ha solo i bordi sfumati di una lettera tagliata (una riga che esce
 * dalla sua pillola), non il colore del testo.
 */
export function misuraTesto(con, senza, w, voce, soglia = 4) {
  const v = []; // x, r, g, b con testo, r, g, b senza
  for (const [x0, y0, lw, lh] of voce.rects) {
    for (let y = y0; y < y0 + lh; y++) for (let x = x0; x < x0 + lw; x++) {
      const k = (y * w + x) * 4;
      if (Math.abs(con[k] - senza[k]) > soglia || Math.abs(con[k + 1] - senza[k + 1]) > soglia || Math.abs(con[k + 2] - senza[k + 2]) > soglia) v.push(x, con[k], con[k + 1], con[k + 2], senza[k], senza[k + 1], senza[k + 2]);
    }
  }
  const n = v.length / 7;
  if (n < 4) return { stato: 'invisibile', punti: n };
  const canale = j => percentile(Array.from({ length: n }, (_, i) => v[i * 7 + j]), 50);
  const sfondo = [canale(4), canale(5), canale(6)];
  const pieno = !voce.trasparente && (voce.colore?.[3] ?? 0) > 0 && (voce.opacita ?? 1) >= 0.99 && !voce.punti;
  if (pieno) {
    const r = [];
    for (let i = 0; i < v.length; i += 7) { const sotto = [v[i + 4], v[i + 5], v[i + 6]]; r.push(rapporto(componi(voce.colore, sotto), sotto)); }
    return { stato: 'misurato', metodo: 'colore', rapporto: percentile(r, 10), punti: n, testo: componi(voce.colore, sfondo), sfondo };
  }
  const colonne = new Map();
  for (let i = 0; i < v.length; i += 7) {
    const c = Math.floor(v[i] / 24);
    if (!colonne.has(c)) colonne.set(c, []);
    colonne.get(c).push([rapporto([v[i + 1], v[i + 2], v[i + 3]], [v[i + 4], v[i + 5], v[i + 6]]), i]);
  }
  const mediana = percentile([...colonne.values()].map(p => p.length).filter(n => n >= 6), 50) ?? 0;
  let peggiore = null;
  for (const punti of colonne.values()) {
    if (punti.length < 6 || punti.length < 0.25 * mediana) continue;
    punti.sort((a, b) => a[0] - b[0]);
    const scelto = punti[Math.min(punti.length - 1, Math.round(0.9 * (punti.length - 1)))];
    if (!peggiore || scelto[0] < peggiore[0]) peggiore = scelto;
  }
  if (!peggiore) return { stato: 'invisibile', punti: n };
  const i = peggiore[1];
  return { stato: 'misurato', metodo: 'punti', rapporto: peggiore[0], punti: n, testo: [v[i + 1], v[i + 2], v[i + 3]], sfondo: [v[i + 4], v[i + 5], v[i + 6]] };
}

/**
 * Testo che non cambia nessun punto fra le due catture: colore uguale allo sfondo, oppure coperto da qualcosa che non prende
 * i clic. Stima dal colore calcolato sopra lo sfondo mediano dei suoi riquadri nella cattura senza testo; null se il testo è
 * trasparente (lì non c'è niente da stimare).
 */
export function stimaInvisibile(senza, w, voce) {
  if (voce.trasparente || !(voce.colore?.[3] > 0)) return null;
  const canali = [[], [], []];
  for (const [x0, y0, lw, lh] of voce.rects) for (let y = y0; y < y0 + lh; y++) for (let x = x0; x < x0 + lw; x++) { const k = (y * w + x) * 4; canali[0].push(senza[k]); canali[1].push(senza[k + 1]); canali[2].push(senza[k + 2]); }
  if (!canali[0].length) return null;
  const sfondo = canali.map(c => percentile(c, 50));
  return { rapporto: rapporto(componi(voce.colore, sfondo), sfondo), testo: componi(voce.colore, sfondo), sfondo };
}

/**
 * Indicatore del fuoco visibile (WCAG 1.4.11: almeno 3:1 con ciò che c'era prima). `prima`, `con`, `dopo`: RGBA della vista
 * col fuoco sull'elemento precedente, su questo e sul seguente; `riquadro`: [x, y, w, h] dell'elemento allargato di qualche
 * punto. Contano i punti diversi sia da `prima` sia da `dopo` (così l'anello dei vicini non vale per questo) con almeno 3:1
 * verso tutti e due. Torna quanti sono e quanti ne servono: metà del perimetro, almeno 20.
 */
export function misuraFuoco(prima, con, dopo, w, [x0, y0, lw, lh], soglia = 3) {
  let forti = 0, cambiati = 0;
  for (let y = y0; y < y0 + lh; y++) for (let x = x0; x < x0 + lw; x++) {
    const k = (y * w + x) * 4, c = [con[k], con[k + 1], con[k + 2]], a = [prima[k], prima[k + 1], prima[k + 2]], b = [dopo[k], dopo[k + 1], dopo[k + 2]];
    const diverso = q => Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) + Math.abs(q[2] - c[2]) > 12;
    if (!diverso(a) || !diverso(b)) continue;
    cambiati++;
    if (rapporto(c, a) >= soglia && rapporto(c, b) >= soglia) forti++;
  }
  return { forti, cambiati, servono: Math.max(20, Math.round(lw + lh - 16)) };
}
