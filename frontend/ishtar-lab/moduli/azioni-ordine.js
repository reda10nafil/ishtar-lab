// «Annulla ordine» e «Rimborsa» (un reso con il rimborso alla fine) nel piè della scheda ordine del pannello originale,
// solo con i dati reali. «Avvia un reso» dalla pagina Resi (ticket 11, passaggio C): chiede l'ordine, poi la stessa
// finestra del reso; con i dati reali passa dal server come «Rimborsa», con la demo cambia solo lo stato del browser.
// Il motivo si sceglie da un elenco fisso più «Altro» con testo libero (resi-elenco.mjs).
// Il componente originale (scheda «Order #…») non si tocca: i pulsanti si aggiungono nel suo piè con le classi del
// pannello e si rimettono quando la scheda si ridisegna. Decisioni in azioni-ordine.mjs; le azioni passano dallo stato
// del pannello e le salvano gli adattatori degli ordini e dei resi (ordini.mjs).
import { wt as stato, it as cambia } from '../assets/kit-BLRx7j0_.js';
import { azioniOrdine, senzaOrdine, nuovoReso, idOrdineDaTitolo, firmaOrdine, totaleOrdine, ordiniRendibili, cercaOrdine, righeDemo, prossimoIdReso, DESTINAZIONI, destinazioneProposta } from './azioni-ordine.mjs';
import { risolutore } from './ordini.mjs';
import { MOTIVI, testoMotivo, motivoDi } from './resi-elenco.mjs';
import { oraPannello } from './board.js';
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-board.mjs. In italiano lo strato
// delle lingue legge «Close» del pannello come «Chiudi»: il pulsante si cerca con tutte e due le forme.
import { t, tr, soldi, data } from '../lingua/lingua.mjs';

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
  // Aperta sopra una scheda: senza questo Esc e Tab li prende la scheda sotto (si chiude lei e la finestra resta).
  d.addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Tab') e.stopPropagation(); });
  d.showModal();
  return { d, chiudi };
}

// Arrivo di un reso: il pezzo torna in vendita o si scarta. La chiama il bundle principale (tools/bundle-t23.mjs) al passo
// «Segna ricevuto», da elenco, scheda e board. Restituisce la scelta, o null se la finestra si chiude senza scegliere.
function scegliDestinazione(reso) {
  const prodotto = (stato.products || []).find(p => String(p.id) === String(reso.pid))?.name || t('Prodotto');
  const proposta = destinazioneProposta(motivoDi(reso.reason).id);
  return new Promise(risolvi => {
    const { d, chiudi } = finestra(t('Il reso {numero} è arrivato: dove va il pezzo?', { numero: reso.id }), `
      <p><b>${h(prodotto)}</b> × ${h(reso.qty)}${reso.reason ? ` · ${h([motivoDi(reso.reason).etichetta, motivoDi(reso.reason).dettaglio].filter(Boolean).join(': '))}` : ''}</p>
      <p>${h(t('Se si può rivendere torna fra le scorte. Se è rovinato o incompleto scartalo: non torna in giacenza.'))}</p>
      <p class="il-help">${h(t('Il cliente viene rimborsato in tutti e due i casi.'))}</p>
      <footer><button type="button" class="btn" data-indietro>${h(t('Torna indietro'))}</button>${[...DESTINAZIONI].reverse().map(x => `<button type="button" class="btn${x.id === proposta ? ' btn--primary' : ''}" data-dest="${x.id}">${h(x.etichetta)}</button>`).join('')}</footer>`);
    let scelta = null;
    d.addEventListener('close', () => risolvi(scelta));
    d.querySelector('[data-indietro]').onclick = chiudi;
    for (const b of d.querySelectorAll('[data-dest]')) b.onclick = () => { scelta = b.dataset.dest; chiudi(); };
    d.querySelector(`[data-dest="${proposta}"]`).focus();
  });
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

  // Demo: il reso entra solo nello stato del browser, col numero dopo l'ultimo, e si apre la sua scheda.
  function creaResoDemo(id, riga, quantita, motivo, dest) {
    const ordine = ordineDi(id);
    if (!ordine) return;
    const reso = nuovoReso({ ordine, riga, quantita, motivo, dest, ora: oraPannello(), id: prossimoIdReso(stato.returns || []) });
    delete reso.rid;
    cambia(s => {
      s.returns = [...(s.returns || []), reso];
      // Al banco il reso nasce ricevuto: la scorta si muove adesso, come al passo «Segna ricevuto».
      const p = reso.dest === 'rimetti' && (s.products || []).find(x => String(x.id) === String(reso.pid));
      if (p) p.stock += reso.qty;
    });
    moduli.avviso(t('Reso {reso} creato per l’ordine #{numero}.', { reso: reso.id, numero: numeroDi(ordine) }));
    location.hash = `#/orders/returns/${encodeURIComponent(reso.id)}`;
  }

  async function creaReso(id, scheda, riga, quantita, motivo, dest) {
    const ordine = ordineDi(id);
    if (!ordine) return;
    const reso = nuovoReso({ ordine, riga, quantita, motivo, dest, ora: Date.now(), id: `R-nuovo-${crypto.randomUUID().slice(0, 8)}` });
    cambia(s => { s.returns = [...(s.returns || []), reso]; });
    await moduli.salvaOra();
    if (!moduli.alias.has(reso.id)) return;
    const creato = (stato.returns || []).find(r => r.ref === reso.id || r.id === reso.id);
    const numero = numeroDi(ordine, scheda);
    if (reso.step === 2) {
      moduli.avviso(t('Reso registrato per la vendita #{numero}: ora conferma il rimborso.', { numero }));
      if (creato) location.hash = `#/orders/returns/${encodeURIComponent(creato.id)}`;
      return;
    }
    moduli.avviso(creato?.id?.startsWith('R-') && creato.id !== reso.id
      ? t('Reso {reso} creato per l’ordine #{numero}: approvalo dalla pagina Resi.', { reso: creato.id, numero })
      : t('Reso creato per l’ordine #{numero}: approvalo dalla pagina Resi.', { numero }));
  }

  function finestraReso(id, scheda, righe, { demo = false, avvio = false } = {}) {
    const numero = numeroDi(ordineDi(id), scheda);
    const cassa = ordineDi(id)?.channel === 'shop';
    const scelta = righe.length > 1
      ? `<label class="il-field il-full"><span>${h(t('Prodotto'))}</span><select name="riga">${righe.map((r, i) => `<option value="${i}">${h(t('{prodotto} · fino a {n}', { prodotto: r.titolo, n: r.max }))}</option>`).join('')}</select></label>`
      : `<p>${h(righe[0].max === 1
        ? t('{prodotto} · si può rendere {n} pezzo.', { prodotto: righe[0].titolo, n: righe[0].max })
        : t('{prodotto} · si possono rendere fino a {n} pezzi.', { prodotto: righe[0].titolo, n: righe[0].max }))}</p>`;
    const titolo = cassa ? t('Reso della vendita #{numero}', { numero }) : avvio ? t('Reso dell’ordine #{numero}', { numero }) : t('Rimborso dell’ordine #{numero}', { numero });
    const { d, chiudi } = finestra(titolo, `
      <form novalidate><p>${h(avvio ? t('Scegli il prodotto, la quantità e il motivo del reso.') : t('Il rimborso passa da un reso: scegli il prodotto e la quantità da rendere.'))}</p>${scelta}
        <div class="il-form-grid">
          <label class="il-field"><span>${h(t('Quantità'))}</span><input name="quantita" type="number" inputmode="numeric" min="1" max="${righe[0].max}" step="1" value="1" required></label>
          <label class="il-field"><span>${h(t('Motivo'))}</span><select name="motivo" required><option value="">${h(t('Scegli il motivo'))}</option>${MOTIVI.map(m => `<option value="${h(m.id)}">${h(m.etichetta)}</option>`).join('')}</select></label>
          <label class="il-field il-full" data-altro hidden><span>${h(t('Racconta il motivo'))}</span><input name="altro" maxlength="500" autocomplete="off"></label>
          ${cassa ? `<label class="il-field il-full"><span>${h(t('Dove va il pezzo'))}</span><select name="dest">${DESTINAZIONI.map(x => `<option value="${x.id}">${h(x.etichetta)}</option>`).join('')}</select></label>` : ''}
        </div>
        <p class="il-help">${h(cassa ? `${t('Al banco il pezzo è già tornato: il reso si registra come ricevuto, poi confermi il rimborso.')}${demo ? ` ${t('Con i dati demo resta solo in questo browser.')}` : ''}` : demo ? t('Il reso si apre come richiesta: poi lo approvi, lo segni ricevuto e lo rimborsi dalla sua scheda. Con i dati demo resta solo in questo browser.') : t('Il reso si apre nel database come richiesta: poi lo approvi, lo segni ricevuto e lo rimborsi dalla pagina Resi.'))}</p>
        <p class="il-form-error" role="alert"></p>
        <footer><button type="button" class="btn" data-indietro>${h(t('Torna indietro'))}</button><button type="submit" class="btn btn--primary">${h(t('Crea reso'))}</button></footer>
      </form>`);
    const form = d.querySelector('form');
    const quanti = form.elements.quantita;
    const campoAltro = form.querySelector('[data-altro]');
    form.elements.riga?.addEventListener('change', e => { quanti.max = String(righe[Number(e.target.value)].max); });
    form.elements.motivo.addEventListener('change', e => {
      campoAltro.hidden = e.target.value !== 'altro';
      if (!campoAltro.hidden) form.elements.altro.focus();
      if (form.elements.dest && !sceltaMia) form.elements.dest.value = destinazioneProposta(e.target.value);
    });
    let sceltaMia = false;
    form.elements.dest?.addEventListener('change', () => { sceltaMia = true; });
    d.querySelector('[data-indietro]').onclick = chiudi;
    form.onsubmit = e => {
      e.preventDefault();
      const riga = righe[Number(form.elements.riga?.value ?? 0)];
      let motivo;
      try {
        motivo = testoMotivo(form.elements.motivo.value, form.elements.altro.value);
        nuovoReso({ ordine: { id }, riga, quantita: quanti.value, motivo, ora: 0, id: 'prova' });
      } catch (err) { d.querySelector('.il-form-error').textContent = err.message; return; }
      chiudi();
      const dest = form.elements.dest?.value;
      if (demo) creaResoDemo(id, riga, quanti.value, motivo, dest);
      else creaReso(id, scheda, riga, quanti.value, motivo, dest);
    };
    quanti.focus();
  }

  // «Avvia un reso»: prima l'ordine (tra quelli spediti, con l'elenco dei più recenti), poi la finestra del reso. Con i
  // dati reali le righe le dà la scheda letta ora dal server, come per «Rimborsa».
  const reale = () => moduli.modalita === 'reale' && moduli.reali.has('orders') && moduli.reali.has('returns');
  function avviaReso() {
    const ordini = ordiniRendibili(stato.orders || [], stato.returns || []);
    const nome = c => (stato.customers || []).find(x => String(x.id) === String(c))?.name;
    const voci = ordini.slice(0, 200).map(o => `<option value="#${h(o.n ?? o.id)}">${h([nome(o.customer), data(o.t)].filter(Boolean).join(' · '))}</option>`).join('');
    const corpo = ordini.length
      ? `<form novalidate><p>${h(t('Scrivi il numero dell’ordine da cui parte il reso: si può rendere un ordine spedito o consegnato, o una vendita della cassa, senza un altro reso aperto.'))}</p>
        <label class="il-field il-full"><span>${h(t('Ordine'))}</span><input name="ordine" list="il-ordini-rendibili" autocomplete="off" placeholder="${h(t('Per esempio #{numero}', { numero: ordini[0].n ?? ordini[0].id }))}" required></label>
        <datalist id="il-ordini-rendibili">${voci}</datalist>
        <p class="il-form-error" role="alert"></p>
        <footer><button type="button" class="btn" data-indietro>${h(t('Torna indietro'))}</button><button type="submit" class="btn btn--primary">${h(t('Avanti'))}</button></footer></form>`
      : `<p>${h(t('Nessun ordine da cui partire: servono ordini spediti o consegnati, o vendite della cassa, senza un reso già aperto.'))}</p>
        <footer><button type="button" class="btn btn--primary" data-indietro>${h(t('Chiudi'))}</button></footer>`;
    const { d, chiudi } = finestra(t('Avvia un reso'), corpo);
    d.querySelector('[data-indietro]').onclick = chiudi;
    const form = d.querySelector('form');
    if (!form) return;
    const errore = testo => { d.querySelector('.il-form-error').textContent = testo; };
    form.onsubmit = async e => {
      e.preventDefault();
      const ordine = cercaOrdine(ordini, form.elements.ordine.value);
      if (!ordine) { errore(t('Nessun ordine da rendere con questo numero, oppure ha già un reso aperto.')); return; }
      if (!reale()) {
        const righe = righeDemo(ordine, stato.returns || [], pid => (stato.products || []).find(p => String(p.id) === String(pid))?.name);
        if (!righe.length) { errore(t('In questo ordine non resta niente da rendere.')); return; }
        chiudi();
        finestraReso(ordine.id, null, righe, { demo: true, avvio: true });
        return;
      }
      const invia = form.querySelector('[type="submit"]');
      invia.disabled = true;
      let scheda = null;
      try { scheda = (await moduli.apiServer(`/api/m/ordini/${enc(ordine.id)}`)).ordine; } catch (err) { errore(t('Ordine non letto dal database: {errore}', { errore: err.message })); invia.disabled = false; return; }
      const a = azioniOrdine({ scheda, ordine, risolvi: risolvi() });
      invia.disabled = false;
      if (a.resoAperto) { errore(t('Questo ordine ha già un reso aperto.')); return; }
      if (!a.reso.length) { errore(t('In questo ordine non resta niente da rendere.')); return; }
      chiudi();
      finestraReso(ordine.id, scheda, a.reso, { avvio: true });
    };
    form.elements.ordine.focus();
  }
  window.addEventListener('ishtar:avvia-reso', avviaReso);
  window.IshtarReso = { ricevi: scegliDestinazione };
  // Il pulsante «Avvia un reso» della pagina Resi (bundle degli ordini) si vede solo con questo modulo caricato.
  document.documentElement.dataset.ilAvviaReso = '';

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
    if (a.reso.length) nuovi.push(pulsante(t('Rimborsa'), 'reso', 'btn btn--ghost', () => finestraReso(id, scheda, a.reso)));
    box.replaceChildren(...nuovi);
  }

  function aggiorna() {
    for (const piede of document.querySelectorAll('.drawer__foot')) {
      // L'id viene dalla testata della scheda (`data-il-ordine`, tools/bundle-t11.mjs): il titolo mostra il numero. Senza
      // quel bundle (ripristina) il titolo ha ancora l'id.
      const drawer = piede.closest('.drawer');
      const id = drawer?.querySelector('[data-il-ordine]')?.dataset.ilOrdine || idOrdineDaTitolo(drawer?.querySelector('.drawer__head h2')?.textContent);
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
