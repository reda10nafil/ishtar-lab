// Quantità, prezzi e stato dei prodotti cambiati in «Dati demo»: restano in questo browser (ticket 24, 23/12/2026).
// Prima finivano nel catalogo vero, mentre il pannello diceva che in demo niente si salva. Lo strato tiene, per ogni
// prodotto, solo i campi diversi dal database; si somma ai prodotti letti dal server e non entra mai nella coda dei salvataggi.
// Regole pure, provate in verifiche/moduli-demo-catalogo.test.mjs.
export const CHIAVE_STRATO = 'ishtar:catalogo-demo';
const CAMPI = ['stock', 'price', 'cost', 'status', 'incoming', 'reorder'];
const PREDEFINITI = { status: 'draft', incoming: 0, reorder: 5 };
const valore = (p, k) => p?.[k] ?? PREDEFINITI[k];

export const applicaStrato = (prodotti, strato) =>
  prodotti.map(p => (strato?.[p.id] ? { ...p, ...Object.fromEntries(Object.entries(strato[p.id]).filter(([k]) => CAMPI.includes(k))) } : p));

/** Strato nuovo dopo una modifica: `server` è il prodotto del database, `campi` i valori che si vedono. */
export function registraStrato(strato, server, campi) {
  const diversi = Object.fromEntries(CAMPI.filter(k => k in campi && campi[k] !== valore(server, k)).map(k => [k, campi[k]]));
  const nuovo = { ...strato };
  if (Object.keys(diversi).length) nuovo[server.id] = diversi; else delete nuovo[server.id];
  return nuovo;
}

export function leggiStrato(memoria = globalThis.localStorage) {
  try { const s = JSON.parse(memoria.getItem(CHIAVE_STRATO) || '{}'); return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; } catch { return {}; }
}
export function salvaStrato(strato, memoria = globalThis.localStorage) {
  try { if (Object.keys(strato).length) memoria.setItem(CHIAVE_STRATO, JSON.stringify(strato)); else memoria.removeItem(CHIAVE_STRATO); } catch { /* spazio del browser non disponibile */ }
}
