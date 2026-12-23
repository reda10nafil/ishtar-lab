// Regole del confronto fra due catture (piani, ticket 02, 23/12/2026). Pure: provate in verifiche/prove-schermo.test.mjs.

/** Punti diversi fra due immagini RGBA grandi uguali: un canale che cambia oltre la tolleranza conta. Riquadro [x, y, x2, y2]. */
export function diversita(a, b, larghezza, tolleranza = 16) {
  if (a.length !== b.length) return { punti: Infinity, riquadro: null };
  let punti = 0, x1 = Infinity, y1 = Infinity, x2 = -1, y2 = -1;
  for (let i = 0; i < a.length; i += 4) {
    if (Math.abs(a[i] - b[i]) <= tolleranza && Math.abs(a[i + 1] - b[i + 1]) <= tolleranza && Math.abs(a[i + 2] - b[i + 2]) <= tolleranza) continue;
    const n = i / 4, x = n % larghezza, y = (n - x) / larghezza;
    punti++; x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y);
  }
  return { punti, riquadro: punti ? [x1, y1, x2, y2] : null };
}

/**
 * Verdetto dell'intero giro. `viste`: nomi attesi; `esiti[nome]`: {punti, riquadro}, {misure: 'cambiate'}, {senza: true} se
 * manca la cattura di riferimento, {errore} se la vista non si è aperta. Senza riferimento non è mai «uguale».
 */
export function giudizio(viste, esiti, massimo = 20) {
  const r = { uguali: [], cambiate: [], senzaRiferimento: [], nonAperte: [] };
  for (const nome of viste) {
    const e = esiti[nome];
    if (!e || e.errore) r.nonAperte.push(nome);
    else if (e.senza) r.senzaRiferimento.push(nome);
    else if (e.misure || !(e.punti <= massimo)) r.cambiate.push(nome);
    else r.uguali.push(nome);
  }
  return { ...r, stato: r.nonAperte.length ? 'non-aperte' : r.cambiate.length ? 'cambiate' : r.senzaRiferimento.length || !viste.length ? 'senza-riferimento' : 'uguali' };
}
