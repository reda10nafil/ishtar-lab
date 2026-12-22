// Selettore «Elenco / Board» nella testata di una pagina del pannello originale, con la board iniettata al posto
// dell'elenco (usato dalla packing board degli ordini e dalla board dei resi).
//
// Il componente originale non si tocca: il selettore usa le classi seg del pannello e va in testa a .phead__actions;
// scegliendo la board, un attributo sulla radice del documento nasconde l'elenco (regole in moduli.css) e la board
// compare dopo l'ancora. La vista scelta resta per la sessione della scheda del browser.
import { tn as gsap } from '../assets/kit-BLRx7j0_.js';
import { creaBoard } from './board.js';
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-board.mjs. Etichetta e nome della
// board arrivano già tradotti da chi chiama.
import { t } from '../lingua/lingua.mjs';

// Pollice di un selettore .seg del pannello sul pulsante premuto (aria-pressed="true"), come nei selettori originali.
export function allineaPollice(seg, animato = false) {
  const b = seg.querySelector('button[aria-pressed="true"]');
  const pollice = seg.querySelector('.seg__thumb');
  if (!b || !pollice || !seg.offsetWidth) return;
  const destra = seg.offsetWidth - b.offsetLeft - b.offsetWidth;
  const clip = `inset(3px ${destra}px 3px ${b.offsetLeft}px round 9px)`;
  pollice.style.opacity = '1';
  if (animato) gsap.to(pollice, { clipPath: clip, duration: 0.4, ease: 'expo.out' });
  else pollice.style.clipPath = clip;
}

// opzioni: {chiave (sessionStorage), attributo (dataset della radice), pagina() → bool, ancora() → elemento dopo cui va
//   la board (null finché la pagina non è pronta), etichetta (gruppo del selettore), nomeBoard (testo del pulsante),
//   board: opzioni di creaBoard}
export function installaVistaBoard({ chiave, attributo, pagina, ancora, etichetta, nomeBoard, board: opzioniBoard }) {
  let board = null;
  let selettore = null;
  const leggiVista = () => { try { return sessionStorage.getItem(chiave) === 'board' ? 'board' : 'elenco'; } catch { return 'elenco'; } };
  const scriviVista = v => { try { sessionStorage.setItem(chiave, v); } catch { /* spazio non disponibile */ } };

  function creaSelettore() {
    const seg = document.createElement('div');
    seg.className = 'seg il-vista';
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', etichetta);
    seg.innerHTML = `<span class="seg__thumb"></span><button type="button" data-vista="elenco">${t('Elenco')}</button><button type="button" data-vista="board">${nomeBoard}</button>`;
    seg.addEventListener('click', e => {
      const v = e.target.closest('button')?.dataset.vista;
      if (!v || v === leggiVista()) return;
      scriviVista(v);
      aggiorna(true);
    });
    return seg;
  }

  function posizionaPollice(seg, animato) {
    const v = leggiVista();
    seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vista === v)));
    allineaPollice(seg, animato);
  }

  function togliBoard() {
    board?.distruggi();
    board = null;
    delete document.documentElement.dataset[attributo];
  }

  function aggiorna(cambioVista = false) {
    const dopo = pagina() ? ancora() : null;
    const azioni = dopo ? document.querySelector('.view .phead__actions') : null;
    if (!dopo || !azioni) { selettore?.remove(); togliBoard(); return; }
    if (!selettore || !selettore.isConnected) {
      selettore = selettore ?? creaSelettore();
      azioni.prepend(selettore);
      posizionaPollice(selettore, false);
    } else if (cambioVista) posizionaPollice(selettore, true);
    if (leggiVista() !== 'board') { togliBoard(); return; }
    document.documentElement.dataset[attributo] = 'board';
    board = board ?? creaBoard(opzioniBoard);
    if (board.radice.previousElementSibling !== dopo) {
      // In una vista nuova la radice non deve portare gli stili lasciati dall'entrata interrotta della vista precedente.
      gsap.killTweensOf(board.radice);
      gsap.set(board.radice, { clearProps: 'opacity,transform' });
      dopo.after(board.radice);
    }
    board.aggiorna();
  }

  let pianificato = false;
  const pianifica = () => {
    if (pianificato) return;
    pianificato = true;
    // Timer e non requestAnimationFrame: la pianificazione deve funzionare anche con la scheda in secondo piano.
    setTimeout(() => { pianificato = false; aggiorna(); }, 30);
  };
  new MutationObserver(pianifica).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('ishtar:legacy-change', pianifica);
  window.addEventListener('hashchange', pianifica);
  window.addEventListener('resize', () => selettore?.isConnected && posizionaPollice(selettore, false));
  setInterval(() => board?.aggiorna(), 60e3); // età delle schede («5 min fa»)
  pianifica();
}
