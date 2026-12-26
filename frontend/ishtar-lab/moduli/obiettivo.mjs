// Obiettivo di vendita (ticket 16, 23/12/2026): si imposta per mese in Impostazioni › Negozio e da lì viene quello del
// giorno (menu laterale, «Vendite di oggi» del server). Funzioni pure, usate da moduli/vendite.mjs, moduli/sistema.mjs e
// dal bundle `settings`; test in verifiche/moduli-dashboard.test.mjs.
//
// Nello stato del pannello: settings.goalMonth = obiettivo del mese, settings.goal = obiettivo del giorno (€ ; 0 = nessuno).
// Vale il mese se c'è; se c'è solo quello del giorno (la demo, o un negozio impostato prima) il mese è giorno × giorni del
// mese. Il giorno ricavato dal mese non si salva mai: lo ricalcola chi legge, perché cambia fra mesi di 28 e di 31 giorni.
import { t, lingua } from '../lingua/lingua.mjs';
import { importoDa } from './ordini.mjs';
import { giorniDelMese as giorniNelFuso } from './fuso.mjs';

const positivo = v => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);
const centesimi = v => Math.round(v * 100) / 100;

export const giorniDelMese = ora => giorniNelFuso(ora); // nel fuso del negozio, come obiettivoDelGiorno del server

/** Obiettivo del mese di `ora`, in euro (0 = non impostato). */
export const mensileDi = (settings, ora) => positivo(settings?.goalMonth) || centesimi(positivo(settings?.goal) * giorniDelMese(ora));

/** Obiettivo del giorno che corrisponde a un obiettivo del mese, nel mese di `ora`. */
export const giornalieroDa = (mensile, ora) => centesimi(positivo(mensile) / giorniDelMese(ora));

/** Testo del campo in Impostazioni › Negozio: vuoto se non c'è un obiettivo, con la virgola in italiano. */
export function testoMensile(settings, ora) {
  const m = mensileDi(settings, ora);
  return m ? (lingua() === 'en' ? String(m) : String(m).replace('.', ',')) : '';
}

/** Importo scritto a mano → euro. «24.000» e «24,000» sono ventiquattromila (gruppi di tre cifre), «24,5» ventiquattro e mezzo. */
export function leggiMensile(testo) {
  const s = String(testo ?? '').replace(/[\s€'’]/g, '');
  if (!s) return 0;
  if (!/^\d[\d.,]*$/.test(s)) return NaN;
  return /^\d{1,3}([.,]\d{3})+$/.test(s) && new Set(s.match(/[.,]/g)).size === 1 ? Number(s.replace(/[.,]/g, '')) : importoDa(s);
}

const MASSIMO = 1e8; // come il server
/** Il campo è facoltativo: vuoto va bene; se è scritto dev'essere un importo sopra lo zero. */
export const mensileValido = testo => { const s = String(testo ?? '').trim(); const v = leggiMensile(s); return !s || (v > 0 && v <= MASSIMO); };

/** Le due voci delle impostazioni da salvare per il testo del campo. */
export const daSalvare = (testo, ora) => { const goalMonth = positivo(leggiMensile(testo)); return { goalMonth, goal: giornalieroDa(goalMonth, ora) }; };

/** Riga piccola sotto il campo: quanto fa al giorno, o cosa vuol dire vuoto, o cosa non va. */
export function notaCampo(testo, ora, soldi, errore) {
  if (errore) return TESTI_OBIETTIVO.sbagliato;
  const m = mensileValido(testo) ? leggiMensile(testo) : 0;
  return m > 0 ? TESTI_OBIETTIVO.alGiorno(soldi(giornalieroDa(m, ora))) : TESTI_OBIETTIVO.vuoto;
}

export const TESTI_OBIETTIVO = {
  campo: t('Obiettivo di vendita mensile (€)'),
  alGiorno: importo => t('Circa {importo} al giorno questo mese. Vuoto: nessun obiettivo.', { importo }),
  vuoto: t('Facoltativo: vuoto vuol dire nessun obiettivo.'),
  sbagliato: t('Scrivi un importo sopra lo zero, oppure lascia vuoto.'),
};
