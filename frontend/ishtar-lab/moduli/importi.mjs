// Importi scritti a mano nei campi del pannello originale (ticket 24, 23/12/2026): prezzo nella scheda prodotto, tariffe di
// Impostazioni › Spedizione, contanti alla cassa. Il pannello li leggeva con parseFloat, che si ferma alla virgola: «29,90»
// diventava 29. Qui valgono la virgola e il punto, con o senza separatore delle migliaia.
import { locale } from '../lingua/lingua.mjs';

/** «29,90», «29.9», «1.234,50», «€ 1,234.50» → numero; null se non è un importo da zero in su. */
export function leggiImporto(testo) {
  let s = String(testo ?? '').replace(/[€\s]/g, '');
  if (!/^\d[\d.,]*$/.test(s)) return null;
  const punto = s.lastIndexOf('.'), virgola = s.lastIndexOf(','), ultimo = Math.max(punto, virgola);
  if (ultimo >= 0) {
    const decimali = s.slice(ultimo + 1), segno = s[ultimo], altro = segno === ',' ? '.' : ',';
    const intero = s.slice(0, ultimo);
    if (/^\d{0,2}$/.test(decimali) && !intero.includes(segno)) {
      if (!/^\d+$/.test(intero) && !new RegExp(`^\\d{1,3}(\\${altro}\\d{3})+$`).test(intero)) return null;
      s = `${intero.split(altro).join('')}.${decimali}`;
    } else if (new RegExp(`^\\d{1,3}(\\${segno}\\d{3})+$`).test(s)) s = s.split(segno).join('');
    else return null;
  }
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

/** Il numero come si scrive nel campo, nella lingua del pannello: 29,90 (o 29.90 in inglese), 34. */
export const scriviImporto = n => {
  const v = Number(n) || 0;
  return v.toLocaleString(locale(), { useGrouping: false, minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 });
};
