// Piccoli completamenti delle pagine originali nella modalità «dati reali», nello stile glass del pannello.
// Il database parte vuoto: alcune finestre originali danno per scontato che esista già un elemento (per esempio
// «New deal» usa il primo rivenditore). Qui si intercetta solo quel caso e si offre di crearlo.
import { wt as stato } from '../assets/kit-BLRx7j0_.js';
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-board.mjs. Il pulsante «New deal»
// del pannello in italiano si legge «Nuova trattativa» (strato delle lingue): si riconoscono tutte e due le forme.
import { t, tr } from '../lingua/lingua.mjs';
import { tieniTasti } from './finestre.js';

const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function finestraRivenditore(moduli) {
  document.querySelector('.il-rivenditore-dialog')?.remove();
  const d = document.createElement('dialog');
  d.className = 'il-dialog modal glass il-rivenditore-dialog';
  d.setAttribute('aria-label', t('Aggiungi rivenditore'));
  d.innerHTML = `<header><h2>${h(t('Aggiungi rivenditore'))}</h2><button type="button" class="il-close btn" aria-label="${h(t('Chiudi'))}">×</button></header>
    <div class="il-dialog-body"><p>${h(t('Per creare una trattativa serve almeno un rivenditore (negozio che vende i tuoi prodotti).'))}</p>
    <form class="formgrid"><label class="field"><span>${h(t('Nome del negozio'))}</span><input class="input" name="nome" required minlength="2" maxlength="120"></label>
    <label class="field"><span>${h(t('Città'))}</span><input class="input" name="citta" maxlength="120"></label>
    <label class="field"><span>${h(t('Referente'))}</span><input class="input" name="referente" maxlength="120"></label>
    <label class="field"><span>${h(t('Email'))}</span><input class="input" name="email" type="email" maxlength="200"></label>
    <p class="il-form-error" role="alert"></p>
    <footer><button type="submit" class="btn btn--primary">${h(t('Salva rivenditore'))}</button></footer></form></div>`;
  document.body.append(d);
  const chiudi = () => { d.close(); d.remove(); };
  d.querySelector('.il-close').onclick = chiudi;
  d.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const dati = Object.fromEntries(new FormData(e.target));
    const corpo = Object.fromEntries(Object.entries(dati).map(([k, v]) => [k, String(v).trim()]).filter(([, v]) => v));
    const errore = d.querySelector('.il-form-error'), pulsante = e.target.querySelector('[type=submit]');
    pulsante.disabled = true;
    try {
      await moduli.apiServer('/api/m/ingrosso/rivenditori', 'POST', corpo);
      chiudi();
      await moduli.rileggi(moduli.adattatori.filter(a => a.gruppo === 'ingrosso'));
      moduli.avviso(t('Rivenditore «{nome}» salvato. Ora puoi creare la trattativa.', { nome: corpo.nome }));
    } catch (err) { errore.textContent = err.message; pulsante.disabled = false; }
  };
  tieniTasti(d).showModal();
  d.querySelector('input[name=nome]').focus();
}

export function installaGuardie(moduli) {
  document.addEventListener('click', e => {
    if (moduli.modalita !== 'reale' || !moduli.reali.has('stockists')) return;
    const b = e.target.closest?.('button');
    if (!b || !/^#\/channels\/wholesale/.test(location.hash)) return;
    if (['New deal', tr('New deal')].includes(b.textContent.trim()) && !(stato.stockists || []).length) {
      e.preventDefault();
      e.stopImmediatePropagation();
      finestraRivenditore(moduli);
    }
  }, true);
}
