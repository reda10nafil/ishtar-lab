// File della ricevuta di una spesa: regole pure (test in verifiche/moduli-ricevute.test.mjs), le stesse del server
// (api/admin/spese/lib/ricevute.ts). Il tipo si legge dai primi byte, non dal nome: un file rinominato non passa.
// Testi con t(): inglese in lingua/testi/moduli-conti.mjs.
import { t, numero } from '../lingua/lingua.mjs';

export const MASSIMO_RICEVUTA = 10 * 1024 * 1024;
export const ACCETTA_RICEVUTA = '.pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp';

const scritto = (b, da, a) => String.fromCharCode(...b.slice(da, a));
export function tipoRicevuta(byte) {
  const b = Array.from(byte ?? []);
  if (scritto(b, 0, 5) === '%PDF-') return 'application/pdf';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && scritto(b, 1, 4) === 'PNG' && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return 'image/png';
  if (scritto(b, 0, 4) === 'RIFF' && scritto(b, 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

// Motivo del rifiuto prima dell'invio, vuoto se il file va bene.
export function erroreRicevuta({ size = 0, inizio } = {}) {
  if (!size) return t('Il file è vuoto.');
  if (size > MASSIMO_RICEVUTA) return t('Il file è troppo grande: al massimo 10 MB.');
  return tipoRicevuta(inizio) ? '' : t('Si possono allegare solo PDF, JPG, PNG e WebP.');
}

export function grandezza(byte) {
  const b = Number(byte) || 0;
  if (b < 1024 * 1024) return `${numero(Math.max(1, Math.round(b / 1024)))} KB`;
  return `${numero(b / 1024 / 1024, { maximumFractionDigits: 1 })} MB`;
}

export const eImmagine = tipo => String(tipo ?? '').startsWith('image/');
