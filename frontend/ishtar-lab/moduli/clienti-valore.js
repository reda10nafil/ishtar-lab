// Customers › Segments come nel riferimento (fase 4, 21/12/2026), più i segmenti per People e per la scheda cliente.
//
// Il bundle dei clienti (tools/bundle-fase4.mjs) lascia nella scheda Segments un contenitore vuoto
// `[data-il-segmenti]` sopra «Where they live»; qui si disegnano: soglie, cinque schede (seg-card glass del pannello)
// con regola, numero e quota della spesa, l'elenco del gruppo scelto con «Scrivi al gruppo» e i giorni dall'ultimo
// ordine. È l'ex riquadro «Spesa e rischio di abbandono», assorbito. Un clic su un cliente apre la sua scheda laterale
// sopra Segments (#/customers/segments/<id>, registrata nel bundle).
// «Scrivi al gruppo» non invia nulla: prepara una bozza per il programma di posta (copia nascosta, solo chi ha dato il
// consenso alle email) oppure copia gli indirizzi.
// People e la scheda del cliente (bundle) leggono da qui segmento, etichette dei chip e avviso sul carico.
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-clienti.mjs. Nomi, email e città
// sono dati; importi con il formato del pannello (soldi di board.js), date relative con quello del kit (G) e tr().
import { wt as stato, ot as statisticheKit, tn as gsap, Kt as menoMovimento, G as quandoKit } from '../assets/kit-BLRx7j0_.js';
import { h, soldi, oraPannello } from './board.js';
import { allineaPollice } from './vista-board.js';
import { inizialiDi, tintaDi } from './board-ordini.mjs';
import {
  CHIAVE_SOGLIE, OPZIONI_VIP, OPZIONI_GIORNI, SEGMENTO, leggiSoglie, righeClienti, segmentiPerId, quadroClienti,
  destinatari, collegamentoBozza, avvisoCarico,
} from './clienti-valore.mjs';
import { caricoClienti } from './clienti.mjs';
import { mostraEsclusi } from './consensi.js';
import { tieniTasti } from './finestre.js';
import { t, tr, soldi as importo } from '../lingua/lingua.mjs';

const paginaSegmenti = () => /^#\/customers\/segments(\/|$)/.test(location.hash);
const percento = q => `${Math.round(q * 100)}%`;
const leggi = () => { try { return leggiSoglie(localStorage.getItem(CHIAVE_SOGLIE)); } catch { return leggiSoglie(null); } };
const scrivi = s => { try { localStorage.setItem(CHIAVE_SOGLIE, JSON.stringify(s)); } catch { /* spazio non disponibile */ } };
const PASSO = 24;
// Icone del pannello (stessi tratti del kit: mail, copy).
const ICONA = {
  mail: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>',
  copia: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/></svg>',
};

function statistiche(c) {
  try { return statisticheKit(c); } catch { return { orders: 0, spent: 0 }; }
}
const quando = ts => { try { return tr(quandoKit(ts)); } catch { return ''; } };
const righeOra = () => righeClienti(stato.customers || [], stato.orders || [], statistiche);

// ── Per il bundle (People e scheda del cliente) ──

// id del cliente → { segmento: {id, etichetta, tono, punto…}, datati: ordini con data nello stato }.
export function infoClienti() {
  const righe = righeOra();
  const per = segmentiPerId(righe, oraPannello(), leggi());
  return new Map(righe.map(r => [r.id, { segmento: SEGMENTO[per.get(r.id)], datati: r.datati }]));
}

// Chip di People: «Tutti» più i cinque gruppi, nell'ordine del riferimento.
export function chipClienti() {
  return { all: t('Tutti'), vip: SEGMENTO.vip.titolo, abituali: SEGMENTO.abituali.titolo, nuovi: SEGMENTO.nuovi.titolo, rischio: SEGMENTO.rischio.titolo, ingrosso: SEGMENTO.ingrosso.titolo };
}

// Avviso se il database ha più clienti di quelli letti (solo nei dati reali; oggi non succede: vedi clienti.mjs).
export function avvisoClienti() {
  return window.IshtarModuli?.modalita === 'reale' ? avvisoCarico(caricoClienti()) : '';
}

// ── Segments ──

function selettore(nome, etichetta, opzioni, attivo, testo) {
  return `<div class="il-valore__soglia"><span>${h(etichetta)}</span><div class="seg" role="group" aria-label="${h(etichetta)}" data-soglia="${nome}"><span class="seg__thumb"></span>`
    + opzioni.map(v => `<button type="button" data-valore="${v}" aria-pressed="${v === attivo}">${h(testo(v))}</button>`).join('')
    + '</div></div>';
}

const pillola = s => `<span class="pill pill--${s.tono}${s.punto ? '' : ' pill--plain'}">${h(s.titolo)}</span>`;

function htmlSchede(q, scelto) {
  return q.segmenti.map(s => `<button type="button" class="seg-card glass il-seg" data-seg="${s.id}" aria-pressed="${s.id === scelto}" style="--sc:${s.colore}">
      ${pillola(s)}
      <span class="seg-card__n"><span>${s.conteggio}</span></span>
      <small class="il-seg__regola">${h(s.regola)}</small>
      <small class="il-seg__spesa"><b>${h(soldi(s.speso))}</b> · ${h(t('{percento} della spesa', { percento: percento(s.quota) }))}</small>
    </button>`).join('');
}

function htmlMembro(m) {
  const ultimo = m.ultimo == null
    ? (m.ordini ? t('ultimo ordine non registrato') : t('nessun ordine ancora'))
    : t('ultimo {quando}', { quando: quando(m.ultimo) });
  const ordini = m.ordini === 1 ? t('{n} ordine', { n: m.ordini }) : t('{n} ordini', { n: m.ordini });
  return `<a class="il-seg__membro" href="#/customers/segments/${encodeURIComponent(m.id)}">
      <span class="av" style="background:var(--t${tintaDi(m.id)})" aria-hidden="true">${h(inizialiDi(m.nome))}</span>
      <span class="cell__text"><b>${h(m.nome)}</b><small>${h(ordini)} · ${h(ultimo)}</small></span>
      <b class="il-seg__speso">${h(soldi(m.speso))}</b></a>`;
}

function htmlGruppo(s, quanti, totale) {
  const persone = s.conteggio === 1 ? t('{n} persona', { n: s.conteggio }) : t('{n} persone', { n: s.conteggio });
  const membri = s.membri.slice(0, quanti);
  const corpo = s.conteggio
    ? `<div class="il-seg__membri">${membri.map(htmlMembro).join('')}</div>`
      + (s.conteggio > membri.length ? `<div class="more-row"><span class="muted">${h(t('{n} di {totale}', { n: membri.length, totale: s.conteggio }))}</span><button type="button" class="btn btn--sm" data-altri>${h(t('Mostra altri {n}', { n: Math.min(PASSO, s.conteggio - membri.length) }))}</button></div>` : '')
    : `<p class="muted il-valore__vuoto">${h(totale ? t('Nessun cliente in questo gruppo.') : t('Nessun cliente ancora: i gruppi si riempiono con i primi clienti e i primi ordini.'))}</p>`;
  return `<div class="chead"><div class="chead__text"><h2>${h(s.titolo)} · ${h(persone)}</h2><p>${h(s.regola)}</p></div>
      <button type="button" class="btn btn--primary" data-scrivi ${s.conteggio ? '' : 'disabled'}>${ICONA.mail}${h(t('Scrivi al gruppo'))}</button></div>
    ${corpo}`;
}

function htmlFasce(q) {
  const massimo = Math.max(1, ...q.fasce.map(f => f.conteggio));
  return `<div class="chead"><div class="chead__text"><h2>${h(t('Giorni dall’ultimo ordine'))}</h2>
      <p>${h(t('Clienti che hanno ordinato, senza i rivenditori. A rischio: {n} ({importo}, {percento} della spesa).', { n: q.rischio.conteggio, importo: soldi(q.rischio.speso), percento: percento(q.rischio.quota) }))}</p></div></div>
    <div class="il-valore__fasce" role="list" aria-label="${h(t('Clienti per giorni dall’ultimo ordine'))}">${q.fasce.map(f => `<div class="il-valore__fascia" role="listitem">
      <small>${h(f.etichetta)}</small><span class="seg-card__bar"><i style="transform:scaleX(${f.conteggio / massimo})"></i></span><b>${f.conteggio}</b></div>`).join('')}</div>`;
}

// Bozza per il programma di posta, nello stile dei dialog del pannello (come conferma() di board.js). Nessun invio.
function scriviAlGruppo(s) {
  document.querySelector('.il-seg-dialog')?.remove();
  const { indirizzi, esclusi } = destinatari(s.membri);
  const d = document.createElement('dialog');
  d.className = 'il-dialog modal glass il-azioni-dialog il-seg-dialog';
  d.setAttribute('aria-label', t('Scrivi a {gruppo}', { gruppo: s.titolo }));
  const persone = s.conteggio === 1 ? t('{n} persona', { n: s.conteggio }) : t('{n} persone', { n: s.conteggio });
  const consenso = indirizzi.length
    ? t('{n} con il consenso alle email', { n: indirizzi.length }) + (esclusi ? ` · ${t('{n} esclusi (senza consenso o senza email)', { n: esclusi })}` : '')
    : t('Nessuno in questo gruppo ha dato il consenso alle email.');
  d.innerHTML = `<header><h2>${h(t('Scrivi a {gruppo}', { gruppo: s.titolo }))}</h2><button type="button" class="il-close btn" aria-label="${h(t('Chiudi finestra'))}">×</button></header>
    <div class="il-dialog-body"><form novalidate>
      <p>${h(persone)} · ${h(consenso)}</p>
      <p class="il-help">${h(t('Ishtar Lab non invia email: la bozza si apre nel tuo programma di posta, con gli indirizzi in copia nascosta.'))}</p>
      <label class="il-field il-full"><span>${h(t('Oggetto'))}</span><input name="oggetto" type="text" maxlength="200"></label>
      <label class="il-field il-full"><span>${h(t('Messaggio'))}</span><textarea name="testo" rows="5" maxlength="1500"></textarea></label>
      <p class="il-form-error" role="alert"></p>
      <footer><button type="button" class="btn" data-no>${h(t('Annulla'))}</button>
        <button type="button" class="btn" data-copia ${indirizzi.length ? '' : 'disabled'}>${ICONA.copia}${h(t('Copia indirizzi'))}</button>
        <a class="btn btn--primary" data-bozza role="button">${ICONA.mail}${h(t('Apri la bozza'))}</a></footer>
    </form></div>`;
  (window.IshtarCatalog ?? document.body).append(d);
  const form = d.querySelector('form');
  const errore = d.querySelector('.il-form-error');
  const bozza = d.querySelector('[data-bozza]');
  const aggiorna = () => {
    const url = collegamentoBozza({ indirizzi, oggetto: form.elements.oggetto.value, testo: form.elements.testo.value });
    if (url) { bozza.href = url; bozza.removeAttribute('aria-disabled'); bozza.tabIndex = 0; errore.textContent = ''; return; }
    bozza.removeAttribute('href');
    bozza.setAttribute('aria-disabled', 'true');
    bozza.tabIndex = -1;
    errore.textContent = indirizzi.length ? t('Troppi indirizzi per una sola bozza: copiali e incollali in copia nascosta.') : '';
  };
  const chiudi = () => { if (d.open) d.close(); d.remove(); };
  d.addEventListener('close', () => d.remove());
  d.querySelector('.il-close').onclick = chiudi;
  d.querySelector('[data-no]').onclick = chiudi;
  form.addEventListener('input', aggiorna);
  form.onsubmit = e => e.preventDefault();
  bozza.addEventListener('click', e => { if (!bozza.href) { e.preventDefault(); return; } setTimeout(chiudi, 0); });
  d.querySelector('[data-copia]').onclick = async () => {
    try {
      await navigator.clipboard.writeText(indirizzi.join(', '));
      errore.textContent = t('{n} indirizzi copiati.', { n: indirizzi.length });
    } catch {
      errore.textContent = t('Non riesco a copiare: il browser non lo permette.');
    }
  };
  aggiorna();
  tieniTasti(d).showModal();
  form.elements.oggetto.focus();
}

export function installaClientiValore() {
  let radice = null;
  let firma = '';
  let scelto = 'vip';
  let quanti = PASSO;
  let quadro = null;
  // I conti (clienti × ordini) si rifanno solo al montaggio, quando cambia lo stato del pannello e al clic su una soglia:
  // le altre mutazioni della pagina non ridisegnano.
  let sporco = true;

  function suClic(e) {
    const soglia = e.target.closest('.seg button[data-valore]');
    if (soglia) {
      const nome = soglia.closest('[data-soglia]').dataset.soglia;
      scrivi({ ...leggi(), [nome]: Number(soglia.dataset.valore) });
      disegna(true);
      return;
    }
    const scheda = e.target.closest('[data-seg]');
    if (scheda) {
      if (scheda.dataset.seg === scelto) return;
      scelto = scheda.dataset.seg;
      quanti = PASSO;
      disegna(false, true);
      return;
    }
    if (e.target.closest('[data-altri]')) { quanti += PASSO; disegna(); return; }
    if (e.target.closest('[data-esclusi]')) { mostraEsclusi(); return; }
    const pulsante = e.target.closest('[data-scrivi]');
    if (pulsante && quadro) preparaBozza(pulsante);
  }

  // Chi si è tolto dal link un minuto fa risulta ancora iscritto nell'elenco letto prima: coi dati reali si rilegge, e senza rilettura
  // non si prepara nessun indirizzo.
  let rileggo = false;
  async function preparaBozza(pulsante) {
    const moduli = window.IshtarModuli, gruppo = scelto;
    if (rileggo) return;
    if (moduli?.modalita === 'reale') {
      // aria-busy e non disabled: un pulsante spento perde il fuoco, e la finestra chiusa non saprebbe a chi ridarlo.
      rileggo = true;
      pulsante.setAttribute('aria-busy', 'true');
      const letti = await moduli.rileggi(moduli.adattatori.filter(a => a.chiave === 'customers')).catch(() => null);
      pulsante.removeAttribute('aria-busy');
      rileggo = false;
      if (!radice?.isConnected) return;   // intanto si è passati a un’altra pagina
      if (!letti?.has('customers')) { moduli.avviso(t('Bozza non preparata: non riesco a rileggere chi vuole ancora le email. Riprova quando il server risponde.'), true); return; }
      disegna();
      if (!pulsante.isConnected) radice.querySelector('[data-scrivi]')?.focus();
    }
    const scritto = quadro?.segmenti.find(s => s.id === gruppo);
    if (scritto) scriviAlGruppo(scritto);
  }

  function disegna(animato = false, gruppo = false) {
    sporco = false;
    const soglie = leggi();
    quadro = quadroClienti(righeOra(), { ora: oraPannello(), soglie });
    const q = quadro;
    const nuova = JSON.stringify([q, scelto, quanti]);
    if (nuova === firma && radice.childElementCount) return;
    const prima = firma;
    firma = nuova;
    const s = q.segmenti.find(x => x.id === scelto) ?? q.segmenti[0];
    const avviso = avvisoClienti();
    radice.innerHTML = `<div class="il-seg__barra">
        <p class="muted">${h(t('Ogni cliente in un gruppo solo; contano tutti gli ordini registrati, anche non pagati o rimborsati.'))}</p>
        <div class="il-valore__soglie">${selettore('vip', t('VIP da'), OPZIONI_VIP, soglie.vip, v => importo(v, { decimali: 0 }))}${selettore('giorni', t('A rischio dopo'), OPZIONI_GIORNI, soglie.giorni, v => t('{n} g', { n: v }))}${window.IshtarModuli?.modalita === 'reale' ? `<button type="button" class="btn btn--sm" data-esclusi>${h(t('Esclusi dalle email'))}</button>` : ''}</div>
      </div>
      ${avviso ? `<p class="il-seg__avviso" role="status">${h(avviso)}</p>` : ''}
      <div class="segs il-segs" role="group" aria-label="${h(t('Gruppi di clienti'))}">${htmlSchede(q, s.id)}</div>
      <section class="card il-seg__gruppo" aria-label="${h(s.titolo)}" style="--sc:${s.colore}">${htmlGruppo(s, quanti, q.totale)}</section>
      <section class="card il-seg__fasce">${htmlFasce(q)}</section>`;
    radice.querySelectorAll('.seg').forEach(seg => allineaPollice(seg, false));
    if (menoMovimento()) return;
    // Barre e schede crescono al primo disegno e quando cambia una soglia; l'elenco entra quando cambia il gruppo.
    if (animato || !prima) {
      const barre = radice.querySelectorAll('.seg-card__bar i');   // barre delle fasce; nessuna senza dati: GSAP avviserebbe
      if (barre.length) gsap.from(barre, { scaleX: 0, duration: 0.7, ease: 'expo.out', stagger: 0.04, delay: prima ? 0 : 0.2 });
    }
    const blocchi = radice.querySelectorAll('.il-seg, .il-seg__gruppo, .il-seg__fasce'); // nessuno senza clienti
    if (!prima && blocchi.length) gsap.from(blocchi, { opacity: 0, y: 10, duration: 0.5, ease: 'expo.out', stagger: 0.04, clearProps: 'opacity,transform' });
    if (gruppo) {
      const membri = radice.querySelectorAll('.il-seg__membro');
      if (membri.length) gsap.from([...membri].slice(0, 12), { opacity: 0, y: 6, duration: 0.35, ease: 'expo.out', stagger: 0.015, clearProps: 'opacity,transform' });
    }
  }

  function aggiorna() {
    const contenitore = paginaSegmenti() ? document.querySelector('.view [data-il-segmenti]') : null;
    if (!contenitore) { radice = null; firma = ''; return; }
    if (contenitore !== radice) {
      // Vista nuova: contenitore nuovo del bundle.
      radice = contenitore;
      firma = '';
      quanti = PASSO;
      radice.addEventListener('click', suClic);
      disegna();
      return;
    }
    if (sporco || !radice.childElementCount) disegna();
  }

  let pianificato = false;
  const pianifica = () => {
    if (pianificato) return;
    pianificato = true;
    setTimeout(() => { pianificato = false; aggiorna(); }, 30);
  };
  new MutationObserver(pianifica).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('ishtar:legacy-change', () => { sporco = true; pianifica(); });
  window.addEventListener('hashchange', pianifica);
  window.addEventListener('resize', () => radice?.querySelectorAll('.seg').forEach(seg => allineaPollice(seg, false)));
  pianifica();
}
