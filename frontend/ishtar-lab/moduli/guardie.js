// Piccoli completamenti delle pagine originali nella modalità «dati reali», nello stile glass del pannello.
// Il database parte vuoto: alcune finestre originali danno per scontato che esista già un elemento (per esempio
// «New deal» usa il primo rivenditore). Qui si intercetta solo quel caso e si offre di crearlo.
import { wt as stato } from '../assets/kit-BLRx7j0_.js';

const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function finestraRivenditore(moduli) {
  document.querySelector('.il-rivenditore-dialog')?.remove();
  const d = document.createElement('dialog');
  d.className = 'il-dialog modal glass il-rivenditore-dialog';
  d.setAttribute('aria-label', 'Aggiungi rivenditore');
  d.innerHTML = `<header><h2>Aggiungi rivenditore</h2><button type="button" class="il-close btn" aria-label="Chiudi">×</button></header>
    <div class="il-dialog-body"><p>Per creare una trattativa serve almeno un rivenditore (negozio che vende i tuoi prodotti).</p>
    <form class="formgrid"><label class="field"><span>Nome del negozio</span><input class="input" name="nome" required minlength="2" maxlength="120"></label>
    <label class="field"><span>Città</span><input class="input" name="citta" maxlength="120"></label>
    <label class="field"><span>Referente</span><input class="input" name="referente" maxlength="120"></label>
    <label class="field"><span>Email</span><input class="input" name="email" type="email" maxlength="200"></label>
    <p class="il-form-error" role="alert"></p>
    <footer><button type="submit" class="btn btn--primary">Salva rivenditore</button></footer></form></div>`;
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
      await moduli.carica(moduli.adattatori.filter(a => a.gruppo === 'ingrosso'));
      moduli.avviso(`Rivenditore «${corpo.nome}» salvato. Ora puoi creare la trattativa.`);
    } catch (err) { errore.textContent = err.message; pulsante.disabled = false; }
  };
  d.showModal();
  d.querySelector('input[name=nome]').focus();
}

export function installaGuardie(moduli) {
  document.addEventListener('click', e => {
    if (moduli.modalita !== 'reale' || !moduli.reali.has('stockists')) return;
    const b = e.target.closest?.('button');
    if (!b || !/^#\/channels\/wholesale/.test(location.hash)) return;
    if (b.textContent.trim() === 'New deal' && !(stato.stockists || []).length) {
      e.preventDefault();
      e.stopImmediatePropagation();
      finestraRivenditore(moduli);
    }
  }, true);
}
