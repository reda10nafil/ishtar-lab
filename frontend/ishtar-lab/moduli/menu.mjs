// Menu laterale, barra del telefono e menu «Crea» (ticket 18, 23/12/2026). Il disegno resta quello del bundle index; qui
// stanno i testi che spiegano i contatori e l'azione «Fattura».
//
// Contatori: Ordini e Chat in evidenza (qualcuno aspetta), Prodotti e Ingrosso neutri. Quello dei prodotti è lo stesso
// elenco di «Sta finendo» nella Dashboard (`ft` del kit): prodotti in vendita al punto di riordino o sotto. Le bozze ancora
// senza pezzi non contano, altrimenti il menu segnalerebbe per sempre un catalogo non ancora pubblicato.
import { t, tr } from '../lingua/lingua.mjs';

/** Che cosa conta il numero accanto a ogni voce del menu. */
export const NOTE = {
  orders: n => (n === 1 ? t('1 ordine da spedire') : t('{n} ordini da spedire', { n })),
  products: n => (n === 1 ? t('1 prodotto da riordinare') : t('{n} prodotti da riordinare', { n })),
  chats: n => (n === 1 ? t('1 chat da leggere') : t('{n} chat da leggere', { n })),
  'ch-wholesale': n => (n === 1 ? t('1 richiesta nuova') : t('{n} richieste nuove', { n })),
};

/** Spiegazione del numero, per il suggerimento del menu largo. */
export const nota = (voce, n) => (n > 0 ? NOTE[voce]?.(n) : undefined);

/** Nome della voce col numero spiegato: menu a icone (dove il contatore è solo un puntino) e lettori di schermo. */
export const nomeConNota = (voce, nome, n) => { const x = nota(voce, n); return x ? `${tr(nome)} · ${x}` : nome; };

/** Posto della pagina nel menu: decide da che lato entra la pagina nuova, quindi segue le voci come si vedono. */
export const posto = (voci, chiave, scheda = 0) => Math.max(0, voci.findIndex(v => v.key === chiave)) * 10 + Math.max(0, scheda);

const PULSANTE = '[data-il-azione="nuova-fattura"]';

/**
 * «Crea › Fattura»: apre la pagina Fatture e, quando il suo pulsante «Nuova fattura» è pronto, lo preme. Passa di lì perché
 * il modulo si registra dopo il pannello e perché alla chiusura il fuoco torni su quel pulsante. Rinuncia se intanto si
 * cambia pagina o se il pulsante non arriva.
 */
export async function nuovaFattura(vai, { trova = () => document.querySelector(PULSANTE), indirizzo = () => location.hash, attendi = ms => new Promise(f => setTimeout(f, ms)), tentativi = 150 } = {}) {
  vai('invoices');
  for (let i = 0; i < tentativi; i++) {
    await attendi(40);
    if (!/^#\/invoices\/?$/.test(indirizzo())) return false;
    const b = trova();
    if (b && !b.disabled) { b.click(); return true; }
  }
  return false;
}
