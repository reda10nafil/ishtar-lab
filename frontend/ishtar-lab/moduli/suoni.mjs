// Suoni dei clic (ticket 14, 21/12/2026 notte): logica pura, senza DOM né audio, provata in verifiche/moduli-suoni.test.mjs.
// Il titolare ricorda «una goccia che cade» a ogni clic, con una voce nelle impostazioni per spegnerla. Nel codice di
// Ishtar Lab non c'era: il suono è nuovo e sintetizzato (suoni.js), nessun file copiato.

/** Chiave in localStorage: vale per questo dispositivo, come il tema. */
export const CHIAVE = 'ishtar:suoni';
/** Clic più ravvicinati di così non suonano due volte (niente raffiche sovrapposte). */
export const INTERVALLO_MIN = 70;

/** Accesi se non sono stati spenti: è il valore predefinito, anche quando l'archivio non si può leggere. */
export function suoniAttivi(archivio) {
  try { return archivio?.getItem(CHIAVE) !== 'spenti'; } catch { return true; }
}

/** Salva la scelta e la restituisce; se l'archivio non scrive, la scelta vale fino al ricaricamento. */
export function impostaSuoni(archivio, attivi) {
  const valore = !!attivi;
  try { archivio?.setItem(CHIAVE, valore ? 'attivi' : 'spenti'); } catch { /* archivio pieno o bloccato */ }
  return valore;
}

/** Vero se dall'ultimo suono è passato abbastanza tempo. */
export function puoSuonare(ora, ultimo, intervallo = INTERVALLO_MIN) {
  return ultimo == null || ora - ultimo >= intervallo;
}

/** Elementi che suonano al clic: pulsanti, link, schede, voci, interruttori, scelte e schede delle board. */
export const SELETTORE_CLIC = [
  'button', 'a[href]', 'summary', 'label', 'select',
  '[role="button"]', '[role="tab"]', '[role="switch"]', '[role="radio"]', '[role="checkbox"]',
  '[role="menuitem"]', '[role="option"]', '[role="link"]',
  'input[type="checkbox"]', 'input[type="radio"]', 'input[type="button"]', 'input[type="submit"]',
  '.dcard', '[data-clic]',
].join(', ');

const NON_TESTO = new Set(['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file', 'image']);

/** Vero per i campi in cui si scrive: lì il clic non suona. */
export function eCampoDiTesto(el) {
  if (!el) return false;
  if (el.isContentEditable) return true;
  const tag = String(el.tagName || '').toLowerCase();
  if (tag === 'textarea') return true;
  if (tag === 'input') return !NON_TESTO.has(String(el.type || 'text').toLowerCase());
  return false;
}
