// File della ricevuta di una spesa (T23, 23/12/2026): scelta, invio, lettura e rimozione. Nei dati reali il file va
// nell'archivio del server (/api/m/spese/:id/ricevuta) e si apre solo da lì; nella demo resta in questo browser
// (IndexedDB «ishtar-ricevute-demo») e non arriva mai al server. Regole in ricevute.mjs, pagina in finanza.js.
import { ACCETTA_RICEVUTA, erroreRicevuta, tipoRicevuta } from './ricevute.mjs';
import { t } from '../lingua/lingua.mjs';

const percorso = id => `/api/m/spese/${encodeURIComponent(String(id))}/ricevuta`;

/* ───────────── Demo: file nel browser ───────────── */

function archivioDemo(modo, lavoro) {
  return new Promise((si, no) => {
    const apri = indexedDB.open('ishtar-ricevute-demo', 1);
    apri.onupgradeneeded = () => apri.result.createObjectStore('file');
    apri.onerror = () => no(apri.error);
    apri.onsuccess = () => {
      const db = apri.result;
      const giro = db.transaction('file', modo);
      const richiesta = lavoro(giro.objectStore('file'));
      giro.oncomplete = () => { db.close(); si(richiesta.result); };
      giro.onerror = giro.onabort = () => { db.close(); no(giro.error); };
    };
  });
}

/* ───────────── Scelta e controllo ───────────── */

// Apre la scelta del file del sistema; null se la persona ci ripensa.
export function scegliFile() {
  return new Promise(risolvi => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: ACCETTA_RICEVUTA });
    input.addEventListener('change', () => risolvi(input.files?.[0] ?? null));
    input.addEventListener('cancel', () => risolvi(null));
    input.click();
  });
}

// Il file pronto da allegare; se non va bene lancia il motivo, nella lingua del pannello.
export async function preparaFile(file) {
  const inizio = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const errore = erroreRicevuta({ size: file.size, inizio });
  if (errore) throw Error(errore);
  return { name: String(file.name || t('ricevuta')).slice(0, 200), type: tipoRicevuta(inizio), size: file.size, blob: file };
}

const inBase64 = blob => new Promise((si, no) => {
  const lettore = new FileReader();
  lettore.onload = () => si(String(lettore.result).split(',')[1] ?? '');
  lettore.onerror = () => no(lettore.error);
  lettore.readAsDataURL(blob);
});

/* ───────────── Invio, lettura, rimozione ───────────── */

export async function inviaFile(moduli, id, file) {
  if (moduli.modalita === 'reale') await moduli.apiServer(percorso(id), 'POST', { nome: file.name, contenuto: await inBase64(file.blob) });
  else await archivioDemo('readwrite', s => s.put(new Blob([file.blob], { type: file.type }), String(id)));
}

export async function togliFile(moduli, id) {
  if (moduli.modalita === 'reale') await moduli.apiServer(percorso(id), 'DELETE');
  else await archivioDemo('readwrite', s => s.delete(String(id)));
}

export async function leggiFile(moduli, id, tipo) {
  if (moduli.modalita !== 'reale') {
    const blob = await archivioDemo('readonly', s => s.get(String(id)));
    if (!blob) throw Error(t('Il file non è più in questo browser: allegalo di nuovo.'));
    return blob;
  }
  let r;
  try { r = await fetch(percorso(moduli.alias.get(String(id)) ?? id), { headers: { 'X-Ishtar-Local': '1' } }); } catch { throw Error(t('Server Ishtar Lab non raggiungibile')); }
  if (!r.ok) throw Error(r.status === 404 ? t('Il file non è più nell’archivio.') : t('Errore {stato}', { stato: r.status }));
  return new Blob([await r.arrayBuffer()], { type: tipo });
}
