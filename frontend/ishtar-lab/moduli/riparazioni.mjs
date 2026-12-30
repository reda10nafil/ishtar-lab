// Prodotti sostituiti dal kit (S02 dei salvataggi, revisione del 27/12/2026). Quando il catalogo di questa finestra non ha un
// prodotto citato da una collezione, una campagna, un ordine, una bozza, un reso o una recensione, il kit ne mette un altro al
// suo posto (window.IshtarRepairRefs, provata da fuori), così la pagina non si rompe. Il motore vedeva quella sostituzione come
// una modifica del titolare: la scriveva nel database, e due finestre con cataloghi diversi si riscrivevano a vicenda.
// Qui si annota che cosa il kit ha sostituito; vera(elenco) è l'elenco coi prodotti di prima, e ogni confronto col database usa
// quello (moduli.js, pagina). Regole pure: verifiche/moduli-riparazioni.test.mjs.

const uguali = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// Dove stanno i riferimenti in ogni elenco: `leggi` li restituisce in fila (null = la riga non ne ha), `campi` li rimette.
const prodotti = { tieni: true, leggi: x => (Array.isArray(x?.products) ? x.products : null), campi: (x, ids) => ({ products: ids }) };
const righe = { leggi: x => (Array.isArray(x?.lines) ? x.lines.map(l => l?.pid) : null), campi: (x, ids) => ({ lines: x.lines.map((l, i) => (l && l.pid !== ids[i] ? { ...l, pid: ids[i] } : l)) }) };
const uno = { leggi: x => (x && 'pid' in x ? [x.pid] : null), campi: (x, ids) => ({ pid: ids[0] }) };
const FORME = { collections: prodotti, campaigns: prodotti, orders: righe, drafts: righe, returns: uno, reviews: uno };

// I riferimenti della pagina (P) tornano quelli veri: ogni id prende il primo posto ancora libero fra quelli messi dal kit (R)
// e riprende ciò che c'era lì (O); un id che non trova posto l'ha messo il titolare. `tieni` (collezioni e campagne): un
// prodotto che il catalogo di questa finestra non conosce non si toglie mai da qui, perché la pagina non lo ha mai mostrato.
export function veri(P, O, R, tieni = false) {
  if (uguali(P, R)) return O;
  const usati = new Set();
  const esito = P.map(id => {
    const j = R.findIndex((r, i) => r === id && !usati.has(i));
    if (j < 0) return id;
    usati.add(j);
    return O[j];
  });
  if (tieni) O.forEach((id, j) => { if (id !== R[j] && !usati.has(j) && !esito.includes(id)) esito.push(id); });
  return esito;
}

export class Riparazioni {
  constructor() { this.note = new Map(); }   // elenco → Map(id della riga → { O: riferimenti veri, R: quelli messi dal kit })

  // L'elenco coi prodotti di prima; lo stesso oggetto quando il kit non ci ha sostituito niente.
  vera(k, elenco) {
    const note = this.note.get(k), f = FORME[k];
    if (!note || !Array.isArray(elenco)) return elenco;
    return elenco.map(x => {
      const n = note.get(String(x?.id)), P = n ? f.leggi(x) : null;
      return P ? { ...x, ...f.campi(x, veri(P, n.O, n.R, f.tieni)) } : x;
    });
  }

  // L'elenco riceve valori nuovi, già coi prodotti veri: le note di prima non valgono più.
  dimentica(k) { this.note.delete(k); }

  // Un giro del kit sullo stato del pannello. Prima si rimettono i prodotti veri (il catalogo ora può averli), poi si guarda
  // quali righe ne citano uno che manca, poi il kit, poi si annota che cosa ha messo. Le righe restano gli stessi oggetti.
  ripara(s, kit) {
    for (const [k, note] of this.note) {
      const f = FORME[k];
      for (const x of Array.isArray(s[k]) ? s[k] : []) {
        const n = note.get(String(x?.id)), P = n ? f.leggi(x) : null;
        if (P) Object.assign(x, f.campi(x, [...veri(P, n.O, n.R, f.tieni)]));
      }
    }
    this.note.clear();
    const presenti = new Set((s.products || []).map(p => p?.id)), prima = [];
    for (const [k, f] of Object.entries(FORME)) {
      for (const x of Array.isArray(s[k]) ? s[k] : []) {
        const O = f.leggi(x);
        if (O?.some(id => id != null && !presenti.has(id))) prima.push([k, String(x.id), [...O]]);
      }
    }
    const esito = kit(s);
    for (const [k, id, O] of prima) {
      const x = s[k].find(y => String(y?.id) === id), R = x ? FORME[k].leggi(x) : null;
      if (!R || R.length !== O.length || uguali(R, O)) continue;
      if (!this.note.has(k)) this.note.set(k, new Map());
      this.note.get(k).set(id, { O, R: [...R] });
    }
    return esito;
  }
}
