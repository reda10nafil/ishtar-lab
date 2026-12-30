// Archivio delle modifiche in attesa (S02 dei salvataggi, 27/12/2026): IndexedDB «ishtar-attese», un solo object store
// `attese` con chiave `chiave`. Le scritture usano durability 'strict' e commit() subito dopo i put: la promessa si risolve
// quando la transazione è scritta sul disco, così una corrente che manca o una finestra chiusa nei 300 ms prima dell'invio
// non la perdono. Regole e record in attese.mjs; finestra, lucchetti e diario in attese.js.
const STORE = 'attese';

export function archivioIDB(nome = 'ishtar-attese') {
  let db = null;
  const apri = () => (db ??= new Promise((si, no) => {
    const r = indexedDB.open(nome, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: 'chiave' }); };
    r.onsuccess = () => {
      const d = r.result;
      // Un'altra finestra con una versione nuova dell'archivio: questa lascia la connessione, la prossima scrittura la riapre.
      d.onversionchange = () => { d.close(); db = null; };
      d.onclose = () => { db = null; };
      si(d);
    };
    r.onerror = () => { db = null; no(r.error); };
  }));
  const giro = async (modo, lavoro) => {
    const d = await apri();
    return new Promise((si, no) => {
      const tx = modo === 'readwrite' ? d.transaction(STORE, modo, { durability: 'strict' }) : d.transaction(STORE, modo);
      const richiesta = lavoro(tx.objectStore(STORE));
      tx.oncomplete = () => si(richiesta?.result);
      tx.onerror = () => no(tx.error);
      tx.onabort = () => no(tx.error ?? Error('transazione annullata'));
      if (modo === 'readwrite') tx.commit?.();
    });
  };
  return {
    tutte: () => giro('readonly', s => s.getAll()),
    scrivi: (metti, togli) => giro('readwrite', s => { for (const k of togli) s.delete(k); for (const r of metti) s.put(r); }),
  };
}
