// Board a colonne iniettata nelle pagine del pannello (packing board degli ordini, board dei resi).
//
// Usa le classi della board dell'ingrosso (board, lane glass, lane__head, lane__list, lane__empty, dcard…): il loro foglio
// di stile è quello della pagina canali, caricato qui se manca. Le animazioni sono GSAP e Flip del kit del pannello.
//
// Regola delle transizioni: lo stato Flip si cattura PRIMA di togliere la trasformazione del trascinamento, così una
// scheda rilasciata parte dal punto in cui è stata lasciata e scivola nel suo posto, invece di tornare all'origine e
// poi volare (difetto della board dell'ingrosso). Ogni ridisegno con schede che cambiano posto passa da Flip: anche un
// salvataggio rifiutato dal server o una rilettura riportano la scheda al suo posto con un movimento, non con un salto.
// Le colonne «glass» sono contesti di sovrapposizione: quella con la scheda presa o in volo sale sopra le altre.
import { en as Flip, tn as gsap, Kt as menoMovimento, M as menu, H as soldiKit, gt as orologioKit } from '../assets/kit-BLRx7j0_.js';
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-board.mjs.
import { t, soldi as soldiLingua } from '../lingua/lingua.mjs';
import { tieniTasti } from './finestre.js';

const FOGLIO_COLONNE = '/ishtar-lab/assets/channels-BoKttra-.css';
export const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const soldi = v => { try { return soldiKit(v); } catch { return soldiLingua(Math.round(Number(v) || 0), { decimali: 0 }); } };
// Ora del pannello: quella vera con i dati reali, quella simulata della demo (che si ferma al giorno dei suoi ordini).
export const oraPannello = () => { try { const ts = orologioKit(); return Number.isFinite(ts) ? ts : Date.now(); } catch { return Date.now(); } };
export const ICONE = {
  piu: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.2"></circle><circle cx="12" cy="12" r="1.2"></circle><circle cx="19" cy="12" r="1.2"></circle></svg>',
  avanti: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"></path><path d="m13 6 6 6-6 6"></path></svg>',
};

export function caricaStiliBoard() {
  if ([...document.querySelectorAll('link[rel="stylesheet"]')].some(l => l.href.endsWith('channels-BoKttra-.css'))) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = FOGLIO_COLONNE;
  document.head.append(l);
}

// Finestra nello stile dei dialog del catalogo: dentro il suo controller valgono le regole di catalogo.css. Una sola per volta.
export function finestra(titolo, corpo, classe = '') {
  document.querySelector('.il-azioni-dialog')?.remove();
  const d = document.createElement('dialog');
  d.className = `il-dialog modal glass il-azioni-dialog ${classe}`.trim();
  d.setAttribute('aria-label', titolo);
  d.innerHTML = `<header><h2>${h(titolo)}</h2><button type="button" class="il-close btn" aria-label="${h(t('Chiudi finestra'))}">×</button></header><div class="il-dialog-body">${corpo}</div>`;
  (window.IshtarCatalog ?? document.body).append(d);
  const chiudi = () => { if (d.open) d.close(); d.remove(); };
  d.querySelector('.il-close').onclick = chiudi;
  d.addEventListener('close', () => d.remove());
  tieniTasti(d).showModal();
  return { d, chiudi };
}

// Finestra di conferma nello stile dei dialog del pannello (il-dialog modal glass, come azioni-ordine.js).
// `prudente`: azione che non si può disfare, il fuoco parte da «Torna indietro».
export function conferma({ titolo, testo, nota = '', si, no = t('Torna indietro'), campo = null, prudente = false }) {
  return new Promise(risolvi => {
    document.querySelector('.il-board-dialog')?.remove();
    const d = document.createElement('dialog');
    d.className = 'il-dialog modal glass il-azioni-dialog il-board-dialog';
    d.setAttribute('aria-label', titolo);
    const input = campo ? `<label class="il-field il-full"><span>${h(campo.etichetta)}</span><input name="valore" type="${campo.tipo || 'text'}" inputmode="decimal" step="${campo.passo || 'any'}" min="${campo.min ?? ''}" max="${campo.max ?? ''}" value="${h(campo.valore ?? '')}" required></label>` : '';
    d.innerHTML = `<header><h2>${h(titolo)}</h2><button type="button" class="il-close btn" aria-label="${h(t('Chiudi finestra'))}">×</button></header>
      <div class="il-dialog-body"><form novalidate><p>${h(testo)}</p>${input}${nota ? `<p class="il-help">${h(nota)}</p>` : ''}<p class="il-form-error" role="alert"></p>
      <footer><button type="button" class="btn" data-no>${h(no)}</button><button type="submit" class="btn btn--primary">${h(si)}</button></footer></form></div>`;
    (window.IshtarCatalog ?? document.body).append(d);
    let esito = false;
    const form = d.querySelector('form');
    const chiudi = () => { if (d.open) d.close(); d.remove(); };
    d.addEventListener('close', () => { d.remove(); risolvi(esito); });
    d.querySelector('.il-close').onclick = chiudi;
    d.querySelector('[data-no]').onclick = chiudi;
    form.onsubmit = e => {
      e.preventDefault();
      if (campo) {
        const v = form.elements.valore.value;
        const errore = campo.controlla?.(v);
        if (errore) { d.querySelector('.il-form-error').textContent = errore; return; }
        esito = { valore: v };
      } else esito = true;
      chiudi();
    };
    tieniTasti(d).showModal();
    (form.elements.valore ?? d.querySelector(prudente ? '[data-no]' : '[type=submit]')).focus();
  });
}

// opzioni: {nome, etichetta, leggi() → colonne [{id,titolo,vuota,icona,conteggio,valore,nascosti,schede:[{id,colonna,…}]}],
//   corpo(scheda) → HTML interno della scheda, descrivi(scheda) → testo per i lettori di schermo,
//   ammessa(id, verso) → {ok, motivo, conferma}, sposta(id, verso, esito, {annullo}) → Promise<boolean|void> (cambia lo stato),
//   apri(id), avvisa(testo), altreVoci(id) → voci in più del menu della scheda [{label, icon, run}]}
// Facoltative (ticket 11, passaggio B; la board dei resi non le chiede e resta com'era):
//   colonne[].significato → riga sotto il nome della colonna; colonne[].altri → indirizzo di «e altri N» (diventa un
//   collegamento) e altri(idColonna) chiamata al clic; indice: true → riga coi nomi delle colonne sopra la board, visibile
//   solo quando la board scorre (a 820 e 390 si vedono due colonne o una: la riga dice che esistono le altre e ci porta);
//   attenua: true → la scheda appena spostata resta leggermente attenuata, come nel riferimento.
// Restituisce {radice, aggiorna, distruggi, vai(id, verso, {annullo})}: radice è la board, o con `indice` il suo involucro.
export function creaBoard(opzioni) {
  const { nome, etichetta, leggi, corpo, descrivi, ammessa, sposta, apri, avvisa = () => {}, altreVoci = () => [], altri = () => {}, indice = false, attenua = false } = opzioni;
  caricaStiliBoard();
  const griglia = document.createElement('div');
  griglia.className = 'board il-board';
  griglia.dataset.board = nome;
  griglia.setAttribute('aria-label', etichetta);
  let radice = griglia;
  let nomi = null;
  let osservatore = null;
  if (indice) {
    radice = document.createElement('div');
    radice.className = 'il-board-wrap';
    radice.dataset.board = nome;
    nomi = document.createElement('nav');
    nomi.className = 'chips il-board__indice';
    nomi.setAttribute('aria-label', t('Colonne della board'));
    nomi.addEventListener('click', e => {
      const b = e.target.closest('button[data-col]');
      const lane = b && griglia.querySelector(`:scope > .lane[data-col="${b.dataset.col}"]`);
      if (!lane) return;
      const sx = lane.getBoundingClientRect().left - griglia.getBoundingClientRect().left + griglia.scrollLeft - (parseFloat(getComputedStyle(griglia).scrollPaddingLeft) || 0);
      griglia.scrollTo({ left: Math.max(0, sx), behavior: anima() ? 'smooth' : 'auto' });
    });
    radice.append(nomi, griglia);
    let inCoda = false;
    const inSeguito = () => {
      if (inCoda) return;
      inCoda = true;
      setTimeout(() => { inCoda = false; segnaVisibili(); }, 80);
    };
    griglia.addEventListener('scroll', inSeguito, { passive: true });
    // Cambio di larghezza (finestra, menu ridotto): le colonne in vista cambiano anche senza scorrimento.
    osservatore = typeof ResizeObserver === 'function' ? new ResizeObserver(inSeguito) : null;
    osservatore?.observe(griglia);
  }
  griglia.addEventListener('click', e => {
    const a = e.target.closest('a[data-altri]');
    if (a && griglia.contains(a)) altri(a.dataset.altri);
  });
  const schede = new Map();   // id → elemento della scheda
  const firme = new WeakMap(); // elemento → firma del contenuto disegnato
  let colonne = [];
  let firmaDisposizione = '';
  let statoInAttesa = null;   // stato Flip catturato prima di uno spostamento (trascinamento, tasti, menu)
  let presa = null;           // id della scheda che si sta trascinando
  let cliccoDopoPresa = false;
  const anima = () => !menoMovimento();

  function corsia(col) {
    let s = griglia.querySelector(`:scope > .lane[data-col="${col.id}"]`);
    if (!s) {
      s = document.createElement('section');
      s.className = 'lane glass';
      s.dataset.col = col.id;
      s.innerHTML = '<header class="lane__head"><b></b><span class="badge"></span><small class="muted"></small></header><div class="lane__list"></div>';
      griglia.append(s);
    }
    s.setAttribute('aria-label', col.titolo);
    s.querySelector('.lane__head b').textContent = col.titolo;
    s.querySelector('.lane__head .badge').textContent = String(col.conteggio);
    s.querySelector('.lane__head small').textContent = col.valore != null ? soldi(col.valore) : '';
    // Riga di significato sotto il nome (facoltativa).
    let sig = s.querySelector(':scope > .il-lane__significato');
    if (col.significato) {
      if (!sig) { sig = document.createElement('p'); sig.className = 'il-lane__significato muted'; s.querySelector('.lane__head').after(sig); }
      sig.textContent = col.significato;
    } else sig?.remove();
    return s;
  }

  // Riga coi nomi delle colonne (con `indice`): un chip per colonna col contatore; premuto = colonna in vista.
  function disegnaNomi() {
    if (!nomi) return;
    const firma = JSON.stringify(colonne.map(c => [c.id, c.titolo, c.conteggio]));
    if (nomi.dataset.firma !== firma) {
      nomi.dataset.firma = firma;
      nomi.innerHTML = colonne.map(c => `<button type="button" class="chip" data-col="${h(c.id)}" aria-pressed="false">${h(c.titolo)}<span class="badge">${h(c.conteggio)}</span></button>`).join('');
    }
    segnaVisibili();
  }
  function segnaVisibili() {
    if (!nomi) return;
    const b = griglia.getBoundingClientRect();
    for (const chip of nomi.querySelectorAll('button[data-col]')) {
      const r = griglia.querySelector(`:scope > .lane[data-col="${chip.dataset.col}"]`)?.getBoundingClientRect();
      const visibile = r && r.width > 0 && Math.min(r.right, b.right) - Math.max(r.left, b.left) >= r.width * 0.5;
      chip.setAttribute('aria-pressed', String(Boolean(visibile)));
    }
  }

  function scheda(sc) {
    let el = schede.get(String(sc.id));
    if (!el) {
      el = document.createElement('article');
      el.className = 'dcard';
      el.tabIndex = 0;
      el.dataset.id = String(sc.id);
      el.dataset.flipId = `${nome}-${sc.id}`;
      el.addEventListener('pointerdown', e => prendi(e, el));
      el.addEventListener('click', e => {
        if (cliccoDopoPresa) { cliccoDopoPresa = false; return; }
        const b = e.target.closest('button');
        if (b?.dataset.avanti != null) { e.stopPropagation(); passo(el.dataset.id, +1); return; }
        if (b?.dataset.menu != null) { e.stopPropagation(); apriMenu(b, el.dataset.id); return; }
        if (!b) apri?.(el.dataset.id);
      });
      el.addEventListener('keydown', e => {
        if (e.target !== el) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); passo(el.dataset.id, +1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); passo(el.dataset.id, -1); }
        else if (e.key === 'Enter') { e.preventDefault(); apri?.(el.dataset.id); }
      });
      schede.set(String(sc.id), el);
    }
    const firma = JSON.stringify(sc);
    if (firme.get(el) !== firma && presa !== String(sc.id)) {
      el.innerHTML = corpo(sc);
      el.setAttribute('aria-label', t('{descrizione}. Frecce destra e sinistra per spostarlo tra le colonne.', { descrizione: descrivi(sc) }));
      el.dataset.col = sc.colonna;
      firme.set(el, firma);
    }
    return el;
  }

  function aggiorna() {
    colonne = leggi();
    const disposizione = JSON.stringify(colonne.map(c => [c.id, c.conteggio, c.valore, c.nascosti, c.schede]));
    if (disposizione === firmaDisposizione && !statoInAttesa) return;
    firmaDisposizione = disposizione;
    const tutte = [...schede.values()];
    const stato = statoInAttesa ?? (anima() && tutte.length && griglia.isConnected ? Flip.getState(tutte) : null);
    statoInAttesa = null;
    const vive = new Set();
    for (const col of colonne) {
      const lista = corsia(col).querySelector('.lane__list');
      const voluti = col.schede.map(sc => { vive.add(String(sc.id)); return scheda(sc); });
      // Ordine e appartenenza: si spostano i nodi esistenti (stessa scheda, nessun lampeggio).
      voluti.forEach((el, i) => { if (lista.children[i] !== el) lista.insertBefore(el, lista.children[i] ?? null); });
      for (const extra of [...lista.children].slice(voluti.length)) if (!extra.classList.contains('dcard') || !vive.has(extra.dataset.id)) extra.remove();
      if (!col.schede.length) lista.insertAdjacentHTML('beforeend', `<div class="lane__empty">${h(col.vuota)}</div>`);
      if (col.nascosti > 0) {
        const piu = h(t('e altri {n}', { n: col.nascosti }));
        lista.insertAdjacentHTML('beforeend', col.altri
          ? `<a class="lane__more linkbtn il-lane__altri" href="${h(col.altri)}" data-altri="${h(col.id)}">${piu}</a>`
          : `<p class="lane__more muted">${piu}</p>`);
      }
    }
    for (const [id, el] of schede) if (!vive.has(id)) { el.remove(); schede.delete(id); }
    disegnaNomi();
    if (!stato) griglia.querySelectorAll('.lane.il-volo').forEach(l => { if (!l.querySelector('.dcard.is-drag')) l.classList.remove('il-volo'); });
    if (stato) {
      const presenti = [...schede.values()];
      Flip.from(stato, {
        targets: presenti,
        duration: 0.5,
        ease: 'expo.out',
        absolute: false,
        prune: true,
        onStart() { for (const el of presenti) if (el.style.transform) el.closest('.lane')?.classList.add('il-volo'); },
        onComplete() { griglia.querySelectorAll('.lane.il-volo').forEach(l => { if (!l.querySelector('.dcard.is-drag')) l.classList.remove('il-volo'); }); },
        onEnter: els => gsap.fromTo(els, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.3, ease: 'power2.out', clearProps: 'opacity,transform' }),
      });
    }
  }

  // Spostamento chiesto da tasti, freccia della scheda o menu: Flip parte dal posto attuale.
  function passo(id, delta) {
    const el = schede.get(String(id));
    const i = colonne.findIndex(c => c.id === el?.dataset.col);
    const verso = colonne[i + delta]?.id;
    if (!verso) return;
    vaiA(id, verso);
  }

  async function vaiA(id, verso, statoGiaPreso = null, extra = {}) {
    const esito = ammessa(id, verso);
    if (!esito.ok) { if (esito.motivo) avvisa(esito.motivo); return false; }
    const prima = statoGiaPreso ?? (anima() ? Flip.getState([...schede.values()]) : null);
    const fatto = await sposta(id, verso, esito, extra);
    if (fatto === false) return false;
    // Se nel frattempo un altro ridisegno ha già mosso la scheda, lo stato vecchio non serve più.
    statoInAttesa = esito.conferma && !statoGiaPreso ? null : prima;
    aggiorna();
    // Con `attenua` la scheda appena spostata resta leggermente attenuata finché non se ne sposta un'altra.
    if (attenua) for (const [k, el] of schede) el.classList.toggle('il-appena', k === String(id));
    if (griglia.isConnected) schede.get(String(id))?.focus({ preventScroll: true });
    return true;
  }

  function apriMenu(bottone, id) {
    const el = schede.get(String(id));
    const voci = colonne.map(c => {
      const qui = c.id === el?.dataset.col;
      const ok = qui || ammessa(id, c.id).ok;
      return ok ? { label: `${c.titolo}${qui ? '  ✓' : ''}`, icon: c.icona, run: () => { if (!qui) vaiA(id, c.id); } } : null;
    }).filter(Boolean);
    try { menu(bottone, [...voci, ...altreVoci(id)], { align: 'end', label: t('Sposta in') }); } catch { passo(id, +1); }
  }

  // Trascinamento con il puntatore: col mouse parte dopo 5 px, col dito dopo una pressione di 260 ms (prima si scorre).
  function prendi(e, el) {
    if (e.button !== 0 || e.target.closest('button')) return;
    const id = el.dataset.id;
    const x0 = e.clientX, y0 = e.clientY, tocco = e.pointerType !== 'mouse';
    let attiva = false, sopra = null, sottoPuntatore = null, timer = null, scorre = false;
    const scorrimento0 = griglia.scrollLeft;
    // La colonna sotto il puntatore; sotto o sopra una colonna corta vale la colonna della stessa striscia verticale,
    // finché il puntatore resta all'altezza della board (con un margine), così il rilascio non dipende dall'altezza.
    const corsiaDi = (x, y) => {
      el.style.pointerEvents = 'none';
      const c = document.elementFromPoint(x, y)?.closest('.il-board .lane');
      el.style.pointerEvents = '';
      if (c && griglia.contains(c)) return c;
      const b = griglia.getBoundingClientRect();
      if (y < b.top - 40 || y > b.bottom + 80) return null;
      return [...griglia.querySelectorAll(':scope > .lane')].find(l => { const r = l.getBoundingClientRect(); return x >= r.left && x <= r.right; }) ?? null;
    };
    const evidenzia = c => {
      griglia.querySelectorAll('.lane.is-over').forEach(l => { if (l !== c) l.classList.remove('is-over'); });
      if (c) c.classList.add('is-over');
    };
    const inizia = () => {
      attiva = true;
      presa = id;
      cliccoDopoPresa = true;
      try { el.setPointerCapture(e.pointerId); } catch { /* puntatore già rilasciato */ }
      el.classList.add('is-drag');
      el.closest('.lane')?.classList.add('il-volo');
      if (anima()) gsap.to(el, { scale: 1.03, rotation: 1.2, duration: 0.2, ease: 'power2.out' });
    };
    if (tocco) timer = setTimeout(inizia, 260);
    const muovi = ev => {
      const dx = ev.clientX - x0, dy = ev.clientY - y0;
      if (!attiva) {
        if (tocco) {
          if (scorre) { griglia.scrollLeft = scorrimento0 - dx; return; }
          if (Math.hypot(dx, dy) <= 8) return;
          clearTimeout(timer);
          // Board più larga dello spazio (tablet, telefono): un gesto orizzontale partito su una scheda sposta la board.
          // La scheda lascia al browser solo lo scorrimento verticale (touch-action: pan-y del foglio originale),
          // che serve al trascinamento dopo la pressione lunga; quello orizzontale lo fa questa funzione.
          if (Math.abs(dx) > Math.abs(dy) && griglia.scrollWidth > griglia.clientWidth + 1) {
            scorre = true;
            cliccoDopoPresa = true;
            griglia.style.scrollSnapType = 'none';
            griglia.scrollLeft = scorrimento0 - dx;
            return;
          }
          fine();
          return;
        }
        if (Math.hypot(dx, dy) < 5) return;
        inizia();
      }
      ev.preventDefault();
      gsap.set(el, { x: dx, y: dy });
      const c = corsiaDi(ev.clientX, ev.clientY);
      const verso = c?.dataset.col;
      sottoPuntatore = verso && verso !== el.dataset.col ? verso : null;
      const valida = sottoPuntatore && ammessa(id, verso).ok ? c : null;
      if (valida !== sopra) { sopra = valida; evidenzia(valida); }
    };
    const lascia = async () => {
      clearTimeout(timer);
      fine();
      // Fine del gesto orizzontale: tornando l'aggancio il browser porta la board alla colonna più vicina.
      // Il clic che il browser può generare a fine gesto non apre la scheda; se non arriva, il tocco dopo vale di nuovo.
      if (scorre) { griglia.style.scrollSnapType = ''; setTimeout(() => { cliccoDopoPresa = false; }, 350); return; }
      if (!attiva) return;
      evidenzia(null);
      el.classList.remove('is-drag');
      presa = null;
      // Rilasciata su una colonna non ammessa: si spiega perché (verso resta quella colonna, esito il rifiuto).
      const verso = sopra?.dataset.col ?? sottoPuntatore;
      const esito = verso ? ammessa(id, verso) : { ok: false };
      if (esito.ok && !esito.conferma) {
        const stato = anima() ? Flip.getState([...schede.values()]) : null; // prima di togliere la trasformazione
        gsap.set(el, { clearProps: 'transform' });
        if (await vaiA(id, verso, stato)) return;
      }
      // Rilascio fuori posto, spostamento da confermare o rifiutato: la scheda torna al suo posto.
      gsap.to(el, {
        x: 0, y: 0, scale: 1, rotation: 0, duration: anima() ? 0.35 : 0, ease: 'power3.out', clearProps: 'transform',
        onComplete: () => el.closest('.lane')?.classList.remove('il-volo'),
      });
      if (esito.ok && esito.conferma) vaiA(id, verso);
      else if (verso && esito.motivo) avvisa(esito.motivo);
    };
    const fine = () => {
      removeEventListener('pointermove', muovi);
      removeEventListener('pointerup', lascia);
      removeEventListener('pointercancel', lascia);
    };
    addEventListener('pointermove', muovi, { passive: false });
    addEventListener('pointerup', lascia);
    addEventListener('pointercancel', lascia);
  }

  function distruggi() {
    gsap.killTweensOf([...schede.values()]);
    osservatore?.disconnect();
    radice.remove();
    schede.clear();
    firmaDisposizione = '';
  }

  return { radice, aggiorna, distruggi, vai: (id, verso, extra = {}) => vaiA(id, verso, null, extra) };
}
