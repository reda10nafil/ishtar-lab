// Tastiera nelle finestre del pannello (piani, ticket 07, UX-05, 26/12/2026): regole pure, provate in
// verifiche/moduli-finestre.test.mjs; le usa finestre.js. Le finestre del bundle (scheda laterale, «Nuovo codice», ricerca
// rapida) si dichiarano modali ma lasciavano uscire il Tab verso la pagina sotto; gli errori dei campi si vedevano ma non
// erano legati al campo; il menu «Nuovo» chiuso con Esc lasciava il fuoco nel vuoto.

/**
 * Dove va il fuoco al Tab in una finestra modale. `n`: elementi raggiungibili col Tab nella finestra, in ordine; `i`: quello
 * che ha il fuoco (-1 se il fuoco è fuori dalla finestra o sulla finestra stessa). Torna l'indice da mettere a fuoco, -1 per
 * tenere il fuoco sulla finestra (nessun elemento raggiungibile), null per lasciar fare al browser (non si è a un capo).
 */
export function prossimo(n, i, indietro) {
  if (n <= 0) return -1;
  if (i < 0 || i >= n) return indietro ? n - 1 : 0;
  if (!indietro && i === n - 1) return 0;
  if (indietro && i === 0) return n - 1;
  return null;
}

/**
 * Quale finestra comanda il Tab, fra quelle modali aperte in ordine di pagina: quella che contiene il fuoco, altrimenti
 * l'ultima visibile (la più in alto). `strati`: [{visibile, conFuoco}]. -1 se nessuna è visibile.
 */
export function scegliStrato(strati) {
  const conFuoco = strati.findIndex(s => s.visibile && s.conFuoco);
  if (conFuoco >= 0) return conFuoco;
  for (let i = strati.length - 1; i >= 0; i--) if (strati[i].visibile) return i;
  return -1;
}

/**
 * Pulsanti di scelta: il Tab si ferma su uno solo per gruppo, quello scelto o, se nessuno lo è, il primo. `voci`:
 * [{gruppo: nome del gruppo o null se non è un pulsante di scelta, scelto}]. Torna, per ogni voce, se il Tab ci si ferma.
 */
export function fermateTab(voci) {
  const scelti = new Set(voci.filter(v => v.gruppo && v.scelto).map(v => v.gruppo)), visti = new Set();
  return voci.map(v => {
    if (!v.gruppo) return true;
    if (scelti.has(v.gruppo)) return v.scelto;
    if (visti.has(v.gruppo)) return false;
    visti.add(v.gruppo); return true;
  });
}

/** aria-describedby con `id` aggiunto o tolto, senza toccare gli altri riferimenti. Null se non resta niente. */
export function descritto(attuale, id, acceso) {
  const parti = (attuale ?? '').split(/\s+/).filter(x => x && x !== id);
  if (acceso) parti.push(id);
  return parti.length ? parti.join(' ') : null;
}
