// Scheda «Reviews» nella pagina Clienti: terza scheda accanto a People e Segments, voce nel menu laterale, indicatori,
// filtri, moderazione e risposta del negozio.
//
// Il pannello originale non conosce #/customers/reviews e mostra People: scheda, voce del menu, briciola e titolo
// li mette scheda-ospite.js senza toccare gli elementi di React.
// I dati sono stato.reviews: nei dati reali li carica e li salva l'adattatore (recensioni.mjs), nella demo restano nel
// browser (recensioni dimostrative ricavate dagli ordini, con id rev-demo-…).
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-clienti.mjs. Nomi, titoli, testi
// delle recensioni e risposte sono dati: non si traducono.
import { wt as stato, it as cambia, en as Flip, tn as gsap, Kt as menoMovimento } from '../assets/kit-BLRx7j0_.js';
import { conferma, h, soldi, oraPannello } from './board.js';
import { inizialiDi, tintaDi } from './board-ordini.mjs';
import { quadroRecensioni, filtraRecensioni, recensioniDemo, quandoRecensione, verificataNellaDemo, confermaEliminazione } from './recensioni.mjs';
import { installaSchedaOspite } from './scheda-ospite.js';
import { t, numero, data as dataLingua } from '../lingua/lingua.mjs';

const PERCORSO = '#/customers/reviews';
const FILTRO = 'ishtar:recensioni-filtro';
const MASSIMO_RISPOSTA = 2000;

const STELLA = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.6l-5.1 2.6 1-5.6-4.1-4 5.7-.8z"></path></svg>';
const ICONA_VUOTA = '<svg class="ico ico--lg" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 5.5h15v10h-8l-4.5 3.5v-3.5h-2.5z"></path><path d="M12 7.8l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z"></path></svg>';
// Icone dei pulsanti della scheda (tratto come le icone .ico del pannello).
const ICONA = {
  pubblica: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7.5"></path></svg>',
  nascondi: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 3.5l17 17"></path><path d="M10.4 5.6A9 9 0 0 1 12 5.5c4.6 0 7.8 3.9 8.8 6.5-.4 1-1.1 2.2-2.2 3.4M6.7 6.9C4.9 8.1 3.7 9.9 3.2 12c1 2.6 4.2 6.5 8.8 6.5 1.7 0 3.2-.5 4.5-1.3"></path><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"></path></svg>',
  rispondi: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6.5L4.5 11.5l5 5"></path><path d="M4.5 11.5h9.5a5.5 5.5 0 0 1 5.5 5.5v1"></path></svg>',
  elimina: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 7h15"></path><path d="M9.5 7V4.8h5V7"></path><path d="M6.5 7l.9 12.2h9.2L17.5 7"></path><path d="M10.2 10.5v5.2M13.8 10.5v5.2"></path></svg>',
  verificato: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l7 3v5.2c0 4.2-2.9 7.6-7 8.8-4.1-1.2-7-4.6-7-8.8V6.5z"></path><path d="M8.8 12.2l2.2 2.2 4.2-4.4"></path></svg>',
};
const PILLOLE = {
  pending: `<span class="pill pill--warn">${t('In attesa')}</span>`,
  published: `<span class="pill pill--good">${t('Pubblicata')}</span>`,
  hidden: `<span class="pill">${t('Nascosta')}</span>`,
};
const CHIP = [['tutte', t('Tutte')], ['pending', t('In attesa')], ['published', t('Pubblicate')], ['hidden', t('Nascoste')]];

// Istante 0 (recensione senza data) → nessuna data, non il 1° gennaio 1970.
const data = ts => (ts ? dataLingua(ts) : '');
const media = v => (v == null ? '—' : numero(v, { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
// Nome del negozio per «… ha risposto»: è un dato (Impostazioni), non si traduce.
const negozio = () => { const n = stato.settings?.store; return typeof n === 'string' && n.trim() ? n.trim() : ''; };
// Miniatura del prodotto con lo stesso markup del kit (.thumb: tinta, foto se c'è, iniziali).
function miniatura(p) {
  const parole = String(p?.name ?? '?').replace(/·.*/, '').split(/[\s&]+/).filter(Boolean);
  const iniziali = parole.length > 1 ? `${parole[0][0]}${parole[1][0]}` : (parole[0] ?? '?').slice(0, 2);
  const foto = p?.photo && p.photo !== 'null' ? `<img src="${h(p.photo)}" alt="" loading="lazy" onerror="this.style.display='none'">` : '';
  return `<span class="thumb thumb--sm" style="--t: var(--t${Number(p?.tint) || 1})" aria-hidden="true">${foto}<b>${h(iniziali)}</b><i></i></span>`;
}
const stelle = (v, dimensione = '') => `<span class="stars il-rec__stelle${dimensione}" role="img" aria-label="${v === 1 ? t('{n} stella su 5', { n: v }) : t('{n} stelle su 5', { n: v })}">`
  + [1, 2, 3, 4, 5].map(i => `<i class="${i <= v ? '' : 'il-rec__spenta'}">${STELLA}</i>`).join('') + '</span>';

function leggiFiltro() {
  try {
    const f = JSON.parse(sessionStorage.getItem(FILTRO) || '{}');
    return { stato: CHIP.some(([k]) => k === f.stato) ? f.stato : 'tutte', stelle: [1, 2, 3, 4, 5].includes(f.stelle) ? f.stelle : 0 };
  } catch { return { stato: 'tutte', stelle: 0 }; }
}
const scriviFiltro = f => { try { sessionStorage.setItem(FILTRO, JSON.stringify(f)); } catch { /* spazio non disponibile */ } };

// Nei dati reali l'elenco nasce vuoto e lo riempie l'adattatore: la copia della demo (salvaDemo) prende questo valore e
// non le recensioni del database. Nella demo restano solo quelle dimostrative (rev-demo-…): se la copia della demo non
// ha l'elenco, passando alla demo resterebbero quelle del database. Senza, si ricavano dagli ordini.
function preparaStato(moduli) {
  const reviews = stato.reviews;
  if (moduli.modalita === 'reale') {
    if (!Array.isArray(reviews)) cambia(s => { s.reviews = []; });
    return;
  }
  const proprie = Array.isArray(reviews) ? reviews.filter(r => String(r.id).startsWith('rev-demo-')) : [];
  if (proprie.length) {
    if (proprie.length !== reviews.length) cambia(s => { s.reviews = proprie; });
    return;
  }
  const demo = recensioniDemo(stato, oraPannello());
  cambia(s => { s.reviews = demo; });
}

/* ───────────── Pezzi di HTML ───────────── */

function htmlIndicatori(q, filtro) {
  const massimo = Math.max(1, ...q.distribuzione.map(d => d.conteggio));
  return `<div class="kpis il-rec__kpis">
    <div class="kpi" style="--kc: var(--warn)"><div class="kpi__label">${t('Voto medio')}<span class="kpi__ico">${STELLA}</span></div>
      <span class="kpi__value">${media(q.media)}</span>
      <div class="kpi__foot">${q.media == null ? `<span>${t('nessuna recensione pubblicata')}</span>` : `${stelle(Math.round(q.media))}<span>${q.pubblicate === 1 ? t('{n} pubblicata', { n: q.pubblicate }) : t('{n} pubblicate', { n: q.pubblicate })}</span>`}</div></div>
    <div class="kpi" style="--kc: var(--accent)"><div class="kpi__label">${t('Da approvare')}<span class="kpi__ico"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"></circle><path d="M12 7.5V12l3 2"></path></svg></span></div>
      <span class="kpi__value">${q.perStato.pending}</span>
      <div class="kpi__foot"><span>${q.perStato.pending ? t('in attesa di pubblicazione') : t('nessuna in attesa')} · ${t('{n} con risposta', { n: q.conRisposta })}</span></div></div>
    <div class="kpi il-rec__dist" style="--kc: var(--ch-online); --sc: var(--warn)"><div class="kpi__label">${t('Voti delle pubblicate')}</div>
      <div class="il-rec__barre" role="group" aria-label="${t('Filtra per stelle')}">${q.distribuzione.map(d => `<button type="button" class="il-rec__barra" data-stelle="${d.voto}" aria-pressed="${filtro.stelle === d.voto}" aria-label="${d.voto === 1 ? t('{voto} stella: {n} pubblicate. Mostra solo le recensioni da {voto} stella', { voto: d.voto, n: d.conteggio }) : t('{voto} stelle: {n} pubblicate. Mostra solo le recensioni da {voto} stelle', { voto: d.voto, n: d.conteggio })}">
        <small>${d.voto}${STELLA}</small><span class="seg-card__bar"><i style="transform:scaleX(${d.conteggio / massimo})"></i></span><b>${d.conteggio}</b></button>`).join('')}</div></div>
  </div>`;
}

function htmlChip(q, filtro) {
  const conteggio = { tutte: q.totale, ...q.perStato };
  return `<div class="chips il-rec__chips" role="group" aria-label="${t('Stato delle recensioni')}">${CHIP.map(([k, testo]) => `<button type="button" class="chip" data-stato="${k}" aria-pressed="${filtro.stato === k}">${testo}<span class="badge">${conteggio[k]}</span></button>`).join('')}`
    + (filtro.stelle ? `<button type="button" class="chip il-rec__via-stelle" data-togli-stelle aria-label="${t('Togli il filtro delle {n} stelle', { n: filtro.stelle })}">${filtro.stelle}${STELLA}<span aria-hidden="true">×</span></button>` : '')
    + '</div>';
}

function htmlEditore(editore) {
  return `<form class="il-rec__editor" data-editore novalidate>
      <label class="il-rec__etichetta" for="il-rec-risposta">${t('Risposta del negozio')}</label>
      <textarea class="textarea" id="il-rec-risposta" name="risposta" maxlength="${MASSIMO_RISPOSTA}" rows="3" placeholder="${t('Ringrazia, rispondi a una domanda, proponi una soluzione')}">${h(editore.testo)}</textarea>
      <div class="il-rec__piede"><small class="muted" data-conta>${editore.testo.length}/${MASSIMO_RISPOSTA}</small>
        <button type="button" class="btn btn--sm" data-annulla>${t('Annulla')}</button><button type="submit" class="btn btn--sm btn--primary">${t('Salva risposta')}</button></div>
    </form>`;
}

// Come il riferimento: chi ha risposto nel colore d'accento e il testo; in più (nostro) Modifica e Togli in fondo al riquadro.
function htmlRisposta(r, occupata, adesso) {
  if (!r.reply) return '';
  const dis = occupata ? ' disabled' : '';
  const chi = negozio();
  const quando = r.replyT ? quandoRecensione(r.replyT, adesso) : '';
  return `<div class="il-rec__risposta"><small class="il-rec__risposta-testa"><b>${chi ? t('{negozio} ha risposto', { negozio: h(chi) }) : t('Il negozio ha risposto')}</b>${quando ? `<span class="muted"> · <time datetime="${new Date(r.replyT).toISOString()}" title="${h(data(r.replyT))}">${h(quando)}</time></span>` : ''}</small>
    <p>${h(r.reply)}</p>
    <div class="il-rec__risposta-piede"><button type="button" class="btn btn--sm btn--ghost" data-azione="rispondi"${dis}>${t('Modifica')}</button><button type="button" class="btn btn--sm btn--ghost" data-azione="togli"${dis}>${t('Togli')}</button></div></div>`;
}

function htmlAzioni(r, occupata, scrivendo) {
  const dis = occupata ? ' disabled' : '';
  const pubblica = `<button type="button" class="btn btn--sm btn--primary" data-azione="pubblica"${dis}>${ICONA.pubblica}${t('Pubblica')}</button>`;
  const nascondi = `<button type="button" class="btn btn--sm" data-azione="nascondi"${dis}>${ICONA.nascondi}${t('Nascondi')}</button>`;
  // Con una risposta già scritta, «Modifica» e «Togli» stanno nel suo riquadro; mentre si scrive, «Rispondi» sparisce.
  const rispondi = r.reply || scrivendo ? '' : `<button type="button" class="btn btn--sm btn--ghost" data-azione="rispondi"${dis}>${ICONA.rispondi}${t('Rispondi')}</button>`;
  const elimina = `<button type="button" class="ibtn ibtn--sm ibtn--flat il-rec__elimina" data-azione="elimina" aria-label="${t('Elimina per sempre')}" title="${t('Elimina per sempre')}"${dis}>${ICONA.elimina}</button>`;
  return (r.status === 'pending' ? pubblica + nascondi : r.status === 'published' ? nascondi : pubblica) + rispondi + elimina;
}

function htmlScheda(r, { prodotti, clienti, ordini, editore, occupate, adesso }) {
  const prodotto = prodotti.get(r.product);
  const cliente = r.customer ? clienti.get(r.customer) : null;
  const occupata = occupate.has(String(r.id));
  const scrivendo = editore?.id === r.id;
  const nome = cliente
    ? `<a class="il-rec__nome" href="#/customers/people/${encodeURIComponent(r.customer)}">${h(r.name)}</a>`
    : `<b class="il-rec__nome">${h(r.name)}</b>`;
  const quando = quandoRecensione(r.t, adesso);
  return `<article class="card il-rec__scheda" data-id="${h(r.id)}" data-rec-stato="${h(r.status)}" data-flip-id="rec-${h(r.id)}" aria-label="${r.rating === 1 ? t('Recensione di {nome}, {n} stella', { nome: h(r.name), n: r.rating }) : t('Recensione di {nome}, {n} stelle', { nome: h(r.name), n: r.rating })}"${occupata ? ' aria-busy="true"' : ''}>
    <header class="il-rec__testa">
      <span class="av" style="background:var(--t${tintaDi(r.customer || r.id)})" aria-hidden="true">${h(inizialiDi(r.name))}</span>
      <div class="il-rec__chi">${nome}<small class="muted">${quando ? `<time datetime="${new Date(r.t).toISOString()}" title="${h(data(r.t))}">${h(quando)}</time>` : ''}${verificataNellaDemo(r, ordini) ? `<span class="il-rec__verificato">${ICONA.verificato}${t('Acquisto verificato')}</span>` : ''}</small></div>
      ${PILLOLE[r.status] ?? ''}
    </header>
    ${stelle(r.rating)}
    ${r.title ? `<b class="il-rec__titolo">${h(r.title)}</b>` : ''}
    <p class="il-rec__testo">${h(r.body)}</p>
    <div class="il-rec__prodotto">${prodotto ? `${miniatura(prodotto)}<b>${h(prodotto.name)}</b><span>${h(soldi(prodotto.price))}</span>` : `<span class="muted">${t('Prodotto non più nel catalogo')}</span>`}</div>
    ${scrivendo ? htmlEditore(editore) : htmlRisposta(r, occupata, adesso)}
    <div class="il-rec__azioni">${htmlAzioni(r, occupata, scrivendo)}</div>
  </article>`;
}

function htmlElenco(elenco, q, filtro, contesto) {
  if (!q.totale) {
    return `<div class="card empty"><span class="empty__icon">${ICONA_VUOTA}</span><b>${t('Nessuna recensione ancora')}</b>
      <p>${t('Arriveranno dal negozio online quando sarà attivo, oppure da un’importazione. Qui le pubblichi, le nascondi e rispondi.')}</p></div>`;
  }
  if (!elenco.length) {
    return `<div class="card empty"><span class="empty__icon">${ICONA_VUOTA}</span><b>${t('Nessuna recensione con questo filtro')}</b>
      <p>${t('Prova un altro stato o togli il filtro delle stelle.')}</p><button type="button" class="btn btn--sm" data-tutte>${t('Mostra tutte')}</button></div>`;
  }
  return elenco.map(r => htmlScheda(r, contesto)).join('');
}

/* ───────────── Installazione ───────────── */

export function installaRecensioni(moduli) {
  preparaStato(moduli);
  let sezione = null;
  let html = '';
  let editore = null;              // { id, testo } della risposta in scrittura
  const occupate = new Set();      // recensioni con un salvataggio in corso

  const elencoAttuale = () => (Array.isArray(stato.reviews) ? stato.reviews : []);
  const trova = id => elencoAttuale().find(r => String(r.id) === String(id));

  // Elenco rimasto nel browser e non ancora letto dal database: una modifica qui non arriverebbe al server.
  function nonLetto() {
    if (moduli.modalita !== 'reale' || moduli.reali.has('reviews')) return false;
    moduli.avviso(t('Le recensioni non sono ancora state lette dal database: nulla è stato salvato. Riprova fra poco.'), true);
    return true;
  }

  async function salva(id, muta, riuscita, messaggio) {
    if (nonLetto()) return;
    const reale = moduli.modalita === 'reale';
    cambia(s => { s.reviews = (s.reviews || []).map(r => (String(r.id) === String(id) ? muta({ ...r }) : r)); });
    if (reale) {
      occupate.add(String(id));
      disegna();
      try { await moduli.salvaOra(); } finally { occupate.delete(String(id)); }
      const salvata = (moduli.server.get('reviews') || []).find(r => String(r.id) === String(id));
      if (salvata && riuscita(salvata)) moduli.avviso(messaggio);
    } else moduli.avviso(messaggio);
    disegna();
  }

  // Cancellazione definitiva (Decisione 7): sempre con la conferma. Nel database la riga sparisce davvero, nella demo
  // sparisce da questo browser. Il fuoco torna alla recensione dopo, o alla prima.
  async function elimina(r) {
    if (nonLetto()) return;
    const reale = moduli.modalita === 'reale';
    const si = await conferma({
      titolo: t('Eliminare la recensione di {nome}?', { nome: r.name }),
      testo: r.reply ? t('Spariscono per sempre il voto, il testo del cliente e la risposta del negozio.') : t('Spariscono per sempre il voto e il testo del cliente.'),
      nota: reale
        ? t('Non si può annullare. Nel registro attività resta chi l’ha eliminata e quando, senza il testo. Se vuoi solo toglierla dal negozio, basta nasconderla.')
        : t('Non si può annullare. Se vuoi solo toglierla dal negozio, basta nasconderla.'),
      si: t('Elimina per sempre'),
      prudente: true,
    });
    const id = String(r.id);
    if (!si) { sezione?.querySelector(`.il-rec__scheda[data-id="${CSS.escape(id)}"] [data-azione="elimina"]`)?.focus(); return; }
    if (!trova(id)) return;
    const posto = [...(sezione?.querySelectorAll('.il-rec__scheda') || [])].findIndex(x => x.dataset.id === id);
    if (reale) confermaEliminazione(id);
    cambia(s => { s.reviews = (s.reviews || []).filter(x => String(x.id) !== id); });
    if (reale) {
      try { await moduli.salvaOra(); } finally { confermaEliminazione(null); }
      if (!(moduli.server.get('reviews') || []).some(x => String(x.id) === id)) moduli.avviso(t('Recensione eliminata.'));
    } else moduli.avviso(t('Recensione eliminata.'));
    disegna();
    const schede = sezione?.querySelectorAll('.il-rec__scheda') || [];
    (schede[Math.min(Math.max(posto, 0), schede.length - 1)]?.querySelector('[data-azione]') ?? sezione?.querySelector('.il-rec__chips .chip'))?.focus();
  }

  function azione(nome, id) {
    const r = trova(id);
    if (!r) return;
    const ora = oraPannello();
    if (nome === 'pubblica') salva(id, x => ({ ...x, status: 'published', publishedT: x.publishedT ?? ora }), x => x.status === 'published', t('Recensione pubblicata.'));
    else if (nome === 'nascondi') salva(id, x => ({ ...x, status: 'hidden' }), x => x.status === 'hidden', t('Recensione nascosta.'));
    else if (nome === 'rispondi') { editore = { id: r.id, testo: r.reply || '' }; disegna(); fuoco(); }
    else if (nome === 'togli') salva(id, x => ({ ...x, reply: '', replyT: null }), x => !x.reply, t('Risposta tolta.'));
    else if (nome === 'elimina') elimina(r);
  }

  function fuoco() {
    const campo = sezione?.querySelector('[data-editore] textarea');
    if (!campo) return;
    campo.focus();
    campo.setSelectionRange(campo.value.length, campo.value.length);
  }

  function crea() {
    const s = document.createElement('section');
    s.className = 'il-rec';
    s.setAttribute('aria-label', t('Recensioni dei clienti'));
    s.addEventListener('click', e => {
      const chip = e.target.closest('.il-rec__chips [data-stato]');
      const barra = e.target.closest('[data-stelle]');
      const filtro = leggiFiltro();
      if (chip) { scriviFiltro({ ...filtro, stato: chip.dataset.stato }); disegna(true); return; }
      if (barra) { const v = Number(barra.dataset.stelle); scriviFiltro({ ...filtro, stelle: filtro.stelle === v ? 0 : v }); disegna(true); return; }
      if (e.target.closest('[data-togli-stelle]')) { scriviFiltro({ ...filtro, stelle: 0 }); disegna(true); return; }
      if (e.target.closest('[data-tutte]')) { scriviFiltro({ stato: 'tutte', stelle: 0 }); disegna(true); return; }
      if (e.target.closest('[data-annulla]')) {
        const id = editore?.id;
        editore = null;
        disegna();
        sezione.querySelector(`.il-rec__scheda[data-id="${CSS.escape(String(id))}"] [data-azione="rispondi"]`)?.focus();
        return;
      }
      const b = e.target.closest('[data-azione]');
      if (b && !b.disabled) azione(b.dataset.azione, b.closest('.il-rec__scheda')?.dataset.id);
    });
    s.addEventListener('input', e => {
      if (!editore || e.target.name !== 'risposta') return;
      editore = { ...editore, testo: e.target.value };
      const conta = s.querySelector('[data-conta]');
      if (conta) conta.textContent = `${e.target.value.length}/${MASSIMO_RISPOSTA}`;
    });
    s.addEventListener('submit', e => {
      e.preventDefault();
      if (!editore) return;
      const { id } = editore;
      const testo = editore.testo.trim().slice(0, MASSIMO_RISPOSTA);
      const prima = trova(id)?.reply || '';
      if (testo !== prima && nonLetto()) return;   // l'editor resta aperto con il testo scritto
      editore = null;
      if (testo === prima) { disegna(); return; }
      salva(id, x => ({ ...x, reply: testo, replyT: testo ? oraPannello() : null }), x => (x.reply || '') === testo, testo ? t('Risposta salvata.') : t('Risposta tolta.'));
    });
    s.addEventListener('keydown', e => {
      // Esc chiude l'editor ovunque sia il fuoco al suo interno (testo, Annulla, Salva risposta).
      if (e.key === 'Escape' && e.target.closest?.('[data-editore]')) { e.preventDefault(); s.querySelector('[data-annulla]')?.click(); }
    });
    return s;
  }

  function disegna(filtroCambiato = false) {
    if (!sezione) return;
    const tutte = elencoAttuale();
    if (editore && !tutte.some(r => r.id === editore.id)) editore = null;
    const filtro = leggiFiltro();
    const q = quadroRecensioni(tutte);
    const elenco = filtraRecensioni(tutte, filtro);
    const contesto = {
      prodotti: new Map((stato.products || []).map(p => [p.id, p])),
      clienti: new Map((stato.customers || []).map(c => [c.id, c])),
      ordini: new Map((stato.orders || []).map(o => [o.id, o])),
      editore,
      occupate,
      adesso: oraPannello(),
    };
    // Come il riferimento: indicatori, chip in una riga propria, una scheda per recensione in griglia (moduli.css).
    const nuovo = `${htmlIndicatori(q, filtro)}${htmlChip(q, filtro)}
      <div class="il-rec__elenco" aria-live="polite">${htmlElenco(elenco, q, filtro, contesto)}</div>`;
    if (nuovo === html) return;
    const attivo = document.activeElement;
    const selezione = sezione.contains(attivo) && attivo.name === 'risposta' ? [attivo.selectionStart, attivo.selectionEnd] : null;
    const animare = Boolean(html) && !menoMovimento();
    const statoFlip = animare ? Flip.getState(sezione.querySelectorAll('.il-rec__scheda')) : null;
    const primo = !html;
    html = nuovo;
    sezione.innerHTML = nuovo;
    if (selezione) {
      const campo = sezione.querySelector('[data-editore] textarea');
      if (campo) { campo.focus(); campo.setSelectionRange(...selezione); }
    }
    if (statoFlip) {
      Flip.from(statoFlip, {
        targets: sezione.querySelectorAll('.il-rec__scheda'),
        duration: 0.45,
        ease: 'expo.out',
        onEnter: el => gsap.fromTo(el, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.35, ease: 'expo.out', clearProps: 'opacity,transform' }),
      });
    }
    if ((primo || filtroCambiato) && !menoMovimento()) {
      // GSAP avvisa in console quando l'elenco da animare è vuoto (nessuna barra piena, nessuna riga).
      const barre = sezione.querySelectorAll('.il-rec__barra .seg-card__bar i');
      const righe = sezione.querySelectorAll('.il-rec__scheda');
      if (barre.length) gsap.from(barre, { scaleX: 0, duration: 0.7, ease: 'expo.out', stagger: 0.03 });
      if (primo && righe.length) gsap.from(righe, { opacity: 0, y: 6, duration: 0.4, ease: 'expo.out', stagger: 0.025, clearProps: 'opacity,transform' });
    }
  }

  // Si ridisegna al montaggio, quando cambia lo stato del pannello e alle azioni della pagina: non mentre si scrive una
  // risposta (il contatore dei caratteri cambia il DOM, ma il ridisegno parte solo con un cambiamento dello stato).
  installaSchedaOspite({
    percorso: PERCORSO,
    etichetta: t('Recensioni'),
    sottotitolo: t('Quello che i clienti scrivono dei prodotti: pubblica, nascondi e rispondi.'),
    nav: '#/customers/people',
    dopo: '#/customers/segments',
    conteggio: () => quadroRecensioni(elencoAttuale()).perStato.pending,
    monta: () => { sezione = crea(); html = ''; return sezione; },
    ridisegna: () => disegna(),
    smonta: () => { sezione = null; html = ''; editore = null; },
  });
}
