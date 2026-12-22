// Selettore della lingua in Settings › Appearance, subito sotto la scelta del tema (fase 2, 21/12/2026).
// Stesso controllo a due voci della riga «Sidebar» (`.seg` con il pollice), nomi delle lingue nella loro lingua e con
// translate="no". Vale per questo dispositivo; il cambio salva la scelta e ricarica la pagina, perché bundle e moduli
// leggono la lingua una volta sola, al primo disegno.
import { t, lingua, salvaLingua, LINGUE, NOMI } from './lingua.mjs';

function archivio() { try { return window.localStorage; } catch { return null; } }

function posaPollice(seg) {
  const pollice = seg.querySelector('.seg__thumb');
  const attivo = seg.querySelector('button[aria-pressed="true"]');
  if (!pollice || !attivo || !seg.offsetWidth) return;
  const sinistra = attivo.offsetLeft;
  const destra = seg.offsetWidth - attivo.offsetLeft - attivo.offsetWidth;
  pollice.style.opacity = '1';
  pollice.style.clipPath = `inset(3px ${destra}px 3px ${sinistra}px round 9px)`;
}

function installaRiga() {
  const temi = document.querySelector('.view .themes');
  const scheda = temi?.closest('section.set-card');
  if (!scheda || scheda.querySelector('[data-il-lingua]')) return;
  const riga = document.createElement('div');
  riga.className = 'row-set';
  riga.dataset.ilLingua = '';
  riga.style.marginTop = '10px';
  const attuale = lingua();
  const voci = LINGUE.map(l => `<button type="button" role="radio" lang="${l}" translate="no" aria-checked="${l === attuale}" aria-pressed="${l === attuale}" data-lingua="${l}">${NOMI[l]}</button>`).join('');
  riga.innerHTML = `<span class="row-set__text"><b>${t('Lingua')}</b><small>${t('Italiano o inglese, su questo dispositivo')}</small></span>`
    + `<div class="seg" role="radiogroup" aria-label="${t('Lingua')}" translate="no"><span class="seg__thumb"></span>${voci}</div>`;
  const seg = riga.querySelector('.seg');
  seg.addEventListener('click', e => {
    const b = e.target.closest('button[data-lingua]');
    if (!b || b.dataset.lingua === lingua()) return;
    seg.querySelectorAll('button').forEach(x => { const si = x === b; x.setAttribute('aria-pressed', String(si)); x.setAttribute('aria-checked', String(si)); });
    posaPollice(seg);
    if (salvaLingua(archivio(), b.dataset.lingua)) setTimeout(() => location.reload(), 220);
  });
  temi.after(riga);
  requestAnimationFrame(() => posaPollice(seg));
}

// Pulsante «IT / EN» nella barra in alto, subito prima di quello del tema (richiesta del titolare, 21/12 sera: la riga in
// Appearance da sola non si trovava). Stessa classe `.ibtn` dei pulsanti originali; mostra la lingua attuale, un clic
// passa all'altra e ricarica. Sul telefono la barra nasconde il tema e anche questo (moduli.css): lì resta Appearance.
function installaTesta() {
  const tema = document.querySelector('.ibtn--theme');
  if (!tema || tema.parentElement.querySelector('[data-il-lingua-testa]')) return;
  const attuale = lingua();
  const altra = attuale === 'it' ? 'en' : 'it';
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'ibtn il-lingua-testa';
  b.dataset.ilLinguaTesta = '';
  b.setAttribute('translate', 'no');
  b.lang = attuale;
  b.textContent = attuale.toUpperCase();
  b.setAttribute('aria-label', t('Lingua: {lingua}. Passa a {altra}', { lingua: NOMI[attuale], altra: NOMI[altra] }));
  b.dataset.tip = NOMI[altra];
  b.addEventListener('click', () => { if (salvaLingua(archivio(), altra)) location.reload(); });
  tema.before(b);
}

export function installaSelettoreLingua() {
  if (window.IshtarSelettoreLingua) return;
  window.IshtarSelettoreLingua = true;
  let attesa = null;
  const guarda = () => { if (!attesa) attesa = setTimeout(() => { attesa = null; installaRiga(); installaTesta(); }, 60); };
  new MutationObserver(guarda).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('resize', () => { const s = document.querySelector('[data-il-lingua] .seg'); if (s) posaPollice(s); });
  guarda();
}
