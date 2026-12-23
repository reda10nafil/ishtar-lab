// Distinta dell'ordine (ticket 24, 23/12/2026): il pulsante «Distinta» della scheda ordine diceva soltanto «inviata alla
// stampante del laboratorio», e non stampava niente. Ora apre la stampa del browser con il foglio da mettere nel pacco: che
// cosa c'è dentro e a chi va, senza prezzi. Stesse classi del documento delle fatture (il-fat-doc, moduli.css).
import { t, data } from '../lingua/lingua.mjs';
import { stampaDocumento } from './stampa.js';

const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pezzi = n => (n === 1 ? t('1 pezzo') : t('{n} pezzi', { n }));

/**
 * ordine: quello del pannello (lines, method, note, address dai dati reali); cliente: la sua scheda o niente;
 * prodotto: id → prodotto del catalogo; negozio: impostazioni del negozio (nome e indirizzo).
 */
export function htmlDistinta(ordine, { cliente, prodotto = () => null, negozio = {} } = {}) {
  const righe = (ordine.lines || []).map(r => {
    const p = prodotto(r.pid);
    const sotto = [p?.sku, p?.size].filter(x => x && x !== '—').map(h).join(' · ');
    return `<li><span class="il-fin__cella"><b>${h(p?.name ?? r.titolo ?? t('Prodotto'))}</b>${sotto ? `<small>${sotto}</small>` : ''}</span><b class="amt">× ${h(r.qty)}</b></li>`;
  }).join('');
  const indirizzo = Array.isArray(ordine.address) && ordine.address.length ? ordine.address : [cliente?.city].filter(Boolean);
  const nome = ordine.shipTo || cliente?.name || (ordine.channel === 'shop' ? t('Cliente al banco') : t('Cliente non indicato'));
  const totale = (ordine.lines || []).reduce((s, r) => s + (Number(r.qty) || 0), 0);
  return `<article class="il-fat-doc il-distinta">
    <header class="il-fat-doc__testa"><div><b class="il-fat-doc__venditore">${h(negozio.store || 'Ishtar Lab')}</b>${negozio.address ? `<p>${h(negozio.address)}</p>` : ''}</div>
      <div class="il-fat-doc__dati"><small class="muted">${t('Distinta')}</small><b>#${h(ordine.n || ordine.id)}</b><dl><dt>${t('Ordine del')}</dt><dd>${h(data(ordine.t))}</dd></dl></div></header>
    <section class="il-fat-doc__a"><small class="muted">${ordine.channel === 'shop' ? t('Venduto a') : t('Destinatario')}</small><b>${h(nome)}</b>${indirizzo.length ? `<p>${indirizzo.map(h).join('<br>')}</p>` : ''}${ordine.channel !== 'shop' && ordine.metodo ? `<p class="muted">${h(ordine.metodo)}</p>` : ''}</section>
    <ul class="il-fat-doc__righe">${righe}</ul>
    <div class="il-fat-doc__totale"><span>${t('In tutto')}</span><b class="amt">${h(pezzi(totale))}</b></div>
    ${ordine.note ? `<p class="il-fat-doc__nota">${h(ordine.note)}</p>` : ''}
  </article>`;
}

/** Chiamata dal bundle principale (tools/bundle-t24.mjs). Il metodo di consegna passa dal traduttore del pannello. */
export const stampaDistinta = (ordine, dati) => stampaDocumento(htmlDistinta({ ...ordine, metodo: globalThis.IshtarTr?.(ordine.method) ?? ordine.method }, dati));
