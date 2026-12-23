// Verdetto di una prova a schermo (piani, ticket 02, 23/12/2026). `esegui.mjs` esce con 0 anche quando l'esito elenca dei
// falliti: qui si legge l'esito. Regole pure, provate in verifiche/prove-schermo.test.mjs.
const pieno = x => (Array.isArray(x) ? x.length > 0 : x && typeof x === 'object' ? Object.keys(x).length > 0 : Number(x) > 0 || (typeof x === 'string' && x !== ''));
const corto = x => JSON.stringify(x)?.slice(0, 300) ?? String(x);
// Chiavi che, piene, vogliono sempre dire che qualcosa non va, comunque sia scritta la prova.
const GUAI = ['falliti', 'fallite', 'no', 'errori', 'inattese', 'eccezione'];

/**
 * Problemi di un esito. `ammessi`: espressione che riconosce gli errori voluti dalla prova (per esempio un 503 finto).
 * `controlli` può essere un elenco di «ok …»/«NO …», di [nome, passato] o di ['ok'|'NO', nome].
 */
export function problemiDi(esito, { ammessi = null } = {}) {
  if (!esito || typeof esito !== 'object') return [`nessun esito leggibile: ${corto(esito)}`];
  const guai = [];
  for (const k of GUAI) {
    const v = Array.isArray(esito[k]) && ammessi ? esito[k].filter(x => !ammessi.test(typeof x === 'string' ? x : JSON.stringify(x))) : esito[k];
    if (pieno(v)) guai.push(`${k}: ${corto(v)}`);
  }
  for (const c of Array.isArray(esito.controlli) ? esito.controlli : []) if ((typeof c === 'string' && /^NO\b/.test(c)) || (Array.isArray(c) && (c[0] === 'NO' || c[1] === false))) guai.push(`controllo: ${corto(c)}`);
  return guai;
}

/** `giro`: {codice, scaduta, esito: ultimo esito della prova, testo: coda di ciò che ha stampato}. Senza esito non è mai ok. */
export function verdetto(prova, giro) {
  if (giro.scaduta) return { ok: false, problemi: ['tempo scaduto'] };
  if (giro.codice !== 0) return { ok: false, problemi: [`si è fermata (codice ${giro.codice}): ${(giro.testo ?? '').trim().slice(-300)}`] };
  const problemi = problemiDi(giro.esito, prova);
  if (!problemi.length || (giro.esito && typeof giro.esito === 'object')) {
    try {
      for (const [cosa, passa] of Object.entries(prova.attesi?.(giro.esito) ?? {})) if (passa !== true) problemi.push(`atteso: ${cosa}`);
    } catch (e) { problemi.push(`esito in una forma diversa dal solito: ${e.message}`); }
  }
  return { ok: !problemi.length, problemi: [...new Set(problemi)] };
}

/** Ogni file di prova sta fra quelle che si lanciano o fra quelle lasciate fuori con un motivo. */
export function dimenticate(file, prove, fuori) {
  const note = new Set([...prove.flatMap(p => p.file ?? []), ...Object.keys(fuori)]);
  return file.filter(f => !note.has(f));
}
