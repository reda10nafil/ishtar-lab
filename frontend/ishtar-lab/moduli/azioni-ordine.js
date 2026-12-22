// «Annulla ordine» e «Crea reso» nel piè della scheda ordine del pannello originale, solo con i dati reali.
// Il componente originale (scheda «Order #…») non si tocca: i pulsanti si aggiungono nel suo piè con le classi del
// pannello e si rimettono quando la scheda si ridisegna. Decisioni in azioni-ordine.mjs; le azioni passano dallo stato
// del pannello e le salvano gli adattatori degli ordini e dei resi (ordini.mjs).
import { wt as stato, it as cambia } from '../assets/kit-BLRx7j0_.js';
import { azioniOrdine, senzaOrdine, nuovoReso, idOrdineDaTitolo, firmaOrdine, totaleOrdine } from './azioni-ordine.mjs';
import { risolutore } from './ordini.mjs';
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-board.mjs. In italiano lo strato
// delle lingue legge «Close» del pannello come «Chiudi»: il pulsante si cerca con tutte e due le forme.
import { t, tr, soldi } from '../lingua/lingua.mjs';

const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const enc = id => encodeURIComponent(String(id));
const ICONE = {
  annulla: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg>',
  reso: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5"></path><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"></path></svg>',
};
const attesa = ms => new Promise(r => setTimeout(r, ms));
const ordineDi = id => (stato.orders || []).find(o => String(o.id) === String(id));
const numeroDi = (ordine, scheda) => scheda?.numero ?? ordine?.n ?? '';

// Finestra nello stile dei dialog del catalogo: dentro il suo controller valgono le regole di catalogo.css.
function finestra(titolo, corpo) {
  document.querySelector('.il-azioni-dialog')?.remove();
  const d = document.createElement('dialog');
  d.className = 'il-dialog modal glass il-azioni-dialog';
  d.setAttribute('aria-label', titolo);
  d.innerHTML = `<header><h2>${h(titolo)}</h2><button type="button" class="il-close btn" aria-label="${h(t('Chiudi finestra'))}">×</button></header><div class="il-dialog-body">${corpo}</div>`;
  (window.IshtarCatalog ?? document.body).append(d);
  const chiudi = () => { if (d.open) d.close(); d.remove(); };
  d.querySelector('.il-close').onclick = chiudi;
  d.addEventListener('close', () => d.remove());
  d.showModal();
  return { d, chiudi };
}

// La scheda si chiude prima di togliere l'ordine dallo stato: il componente originale lo cerca a ogni ridisegno e,
// senza ordine, si interromperebbe. Si aspetta che il pannello laterale sia uscito dal DOM (animazione di chiusura).
async function chiudiScheda(piede) {
  const drawer = piede?.closest('.drawer');
  drawer?.querySelector(`.drawer__head [aria-label="Close"], .drawer__head [aria-label="${tr('Close')}"]`)?.click();
  for (let i = 0; i < 60 && drawer?.isConnected; i++) await attesa(25);
  return !drawer?.isConnected;
}

export function installaAzioniOrdine(moduli) {
  const firme = new WeakMap(); // riquadro dei pulsanti → firma dell'ordine da cui sono stati calcolati
  const attivo = id => id && moduli.modalita === 'reale' && moduli.reali.has('orders') && moduli.reali.has('returns') && Boolean(ordineDi(id));
  const risolvi = () => risolutore(window.IshtarCatalog?.ready ? window.IshtarCatalog.data?.products : stato.products);

  async function annulla(piede, id, scheda) {
    const ordine = ordineDi(id);
    if (!ordine) return;
    const numero = numeroDi(ordine, scheda);
    if (!(await chiudiScheda(piede))) { moduli.avviso(t('Chiudi la scheda dell’ordine e riprova.'), true); return; }
    cambia(s => { s.orders = senzaOrdine(s.orders, id); });
    await moduli.salvaOra();
    const annullato = !(moduli.server.get('orders') || []).some(o => String(o.id) === String(id));
    if (annullato) moduli.avviso(scheda?.canale === 'cassa' ? t('Vendita #{numero} annullata.', { numero }) : t('Ordine #{numero} annullato.', { numero }));
  }

  function confermaAnnullo(piede, id, scheda) {
    const cassa = scheda.canale === 'cassa';
    const numero = numeroDi(ordineDi(id), scheda);
    const titolo = cassa ? t('Annullare la vendita #{numero}?', { numero }) : t('Annullare l’ordine #{numero}?', { numero });
    const { d, chiudi } = finestra(titolo, `
      <p>${h(cassa ? t('La vendita della cassa viene annullata nel database e la merce torna in magazzino.') : t('L’ordine viene annullato nel database e le scorte riservate tornano disponibili.'))}</p>
      <p class="il-help">${h(t('Totale {importo}', { importo: soldi(totaleOrdine(ordineDi(id))) }))}${scheda.cliente?.nome ? ` · ${h([scheda.cliente.nome, scheda.cliente.cognome].filter(Boolean).join(' '))}` : ''}. ${h(t('L’annullo non si può disfare.'))}</p>
      <footer><button type="button" class="btn" data-indietro>${h(t('Torna indietro'))}</button><button type="button" class="btn btn--primary" data-conferma>${h(cassa ? t('Annulla vendita') : t('Annulla ordine'))}</button></footer>`);
    d.querySelector('[data-indietro]').onclick = chiudi;
    d.querySelector('[data-conferma]').onclick = () => { chiudi(); annulla(piede, id, scheda); };
  }

  async function creaReso(id, scheda, riga, quantita, motivo) {
    const ordine = ordineDi(id);
    if (!ordine) return;
    const reso = nuovoReso({ ordine, riga, quantita, motivo, ora: Date.now(), id: `R-nuovo-${crypto.randomUUID().slice(0, 8)}` });
    cambia(s => { s.returns = [...(s.returns || []), reso]; });
    await moduli.salvaOra();
    if (!moduli.alias.has(reso.id)) return;
    const creato = (stato.returns || []).find(r => r.ref === reso.id || r.id === reso.id);
    const numero = numeroDi(ordine, scheda);
    moduli.avviso(creato?.id?.startsWith('R-') && creato.id !== reso.id
      ? t('Reso {reso} creato per l’ordine #{numero}: approvalo dalla pagina Resi.', { reso: creato.id, numero })
      : t('Reso creato per l’ordine #{numero}: approvalo dalla pagina Resi.', { numero }));
  }

  function finestraReso(id, scheda, righe) {
    const numero = numeroDi(ordineDi(id), scheda);
    const scelta = righe.length > 1
      ? `<label class="il-field il-full"><span>${h(t('Prodotto'))}</span><select name="riga">${righe.map((r, i) => `<option value="${i}">${h(t('{prodotto} · fino a {n}', { prodotto: r.titolo, n: r.max }))}</option>`).join('')}</select></label>`
      : `<p>${h(righe[0].max === 1
        ? t('{prodotto} · si può rendere {n} pezzo.', { prodotto: righe[0].titolo, n: righe[0].max })
        : t('{prodotto} · si possono rendere fino a {n} pezzi.', { prodotto: righe[0].titolo, n: righe[0].max }))}</p>`;
    const { d, chiudi } = finestra(t('Reso per l’ordine #{numero}', { numero }), `
      <form novalidate>${scelta}
        <div class="il-form-grid">
          <label class="il-field"><span>${h(t('Quantità'))}</span><input name="quantita" type="number" inputmode="numeric" min="1" max="${righe[0].max}" step="1" value="1" required></label>
          <label class="il-field"><span>${h(t('Motivo (facoltativo)'))}</span><input name="motivo" maxlength="500" autocomplete="off"></label>
        </div>
        <p class="il-help">${h(t('Il reso si apre nel database come richiesta: poi lo approvi, lo segni ricevuto e lo rimborsi dalla pagina Resi.'))}</p>
        <p class="il-form-error" role="alert"></p>
        <footer><button type="button" class="btn" data-indietro>${h(t('Torna indietro'))}</button><button type="submit" class="btn btn--primary">${h(t('Crea reso'))}</button></footer>
      </form>`);
    const form = d.querySelector('form');
    const quanti = form.elements.quantita;
    form.elements.riga?.addEventListener('change', e => { quanti.max = String(righe[Number(e.target.value)].max); });
    d.querySelector('[data-indietro]').onclick = chiudi;
    form.onsubmit = e => {
      e.preventDefault();
      const riga = righe[Number(form.elements.riga?.value ?? 0)];
      try {
        nuovoReso({ ordine: { id }, riga, quantita: quanti.value, motivo: form.elements.motivo.value, ora: 0, id: 'prova' });
      } catch (err) { d.querySelector('.il-form-error').textContent = err.message; return; }
      chiudi();
      creaReso(id, scheda, riga, quanti.value, form.elements.motivo.value);
    };
    quanti.focus();
  }

  function pulsante(testo, icona, classe, azione) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = classe;
    b.innerHTML = `${ICONE[icona]}${h(testo)}`;
    b.onclick = azione;
    return b;
  }

  // Pulsanti dalla scheda letta ora dal server. Una risposta arrivata dopo un'altra lettura o con la scheda già chiusa
  // non si usa. Senza risposta (server non raggiungibile) nessun pulsante: si riprova al prossimo cambiamento.
  async function carica(box, piede, id, firma) {
    box.replaceChildren();
    let scheda = null;
    try { scheda = (await moduli.apiServer(`/api/m/ordini/${enc(id)}`)).ordine; } catch { return; }
    if (!box.isConnected || box.dataset.ordine !== id || firme.get(box) !== firma) return;
    const a = azioniOrdine({ scheda, ordine: ordineDi(id), risolvi: risolvi() });
    const nuovi = [];
    if (a.annulla) nuovi.push(pulsante(scheda.canale === 'cassa' ? t('Annulla vendita') : t('Annulla ordine'), 'annulla', 'btn btn--ghost', () => confermaAnnullo(piede, id, scheda)));
    if (a.reso.length) nuovi.push(pulsante(t('Crea reso'), 'reso', 'btn btn--ghost', () => finestraReso(id, scheda, a.reso)));
    box.replaceChildren(...nuovi);
  }

  function aggiorna() {
    for (const piede of document.querySelectorAll('.drawer__foot')) {
      const id = idOrdineDaTitolo(piede.closest('.drawer')?.querySelector('.drawer__head h2')?.textContent);
      let box = piede.querySelector(':scope > .il-azioni-ordine');
      if (!attivo(id)) { box?.remove(); continue; }
      // La firma cambia quando un salvataggio dell'ordine o dei suoi resi è stato riletto dal server.
      const firma = firmaOrdine(moduli.server, id);
      if (box && box.dataset.ordine === id && firme.get(box) === firma) continue;
      if (!box) { box = document.createElement('span'); box.className = 'il-azioni-ordine'; piede.prepend(box); }
      box.dataset.ordine = id;
      firme.set(box, firma);
      carica(box, piede, id, firma);
    }
  }

  let pianificato = false;
  const pianifica = () => {
    if (pianificato) return;
    pianificato = true;
    requestAnimationFrame(() => { pianificato = false; aggiorna(); });
  };
  new MutationObserver(pianifica).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('ishtar:legacy-change', pianifica);
  pianifica();
}
