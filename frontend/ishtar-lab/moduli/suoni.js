// Suoni dei clic (ticket 14, 21/12/2026 notte). Una goccia breve e leggera, sintetizzata con Web Audio (nessun file),
// al clic su pulsanti, link, schede, voci di menu, interruttori e schede delle board; mai nei campi in cui si scrive.
// L'AudioContext nasce al primo clic dell'utente (i browser bloccano l'audio prima di un gesto). Interruttore «Sounds»
// in Settings › Appearance, accanto al tema: vale per questo dispositivo (localStorage), acceso di default.
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-board.mjs.
import { suoniAttivi, impostaSuoni, puoSuonare, eCampoDiTesto, SELETTORE_CLIC } from './suoni.mjs';
import { t } from '../lingua/lingua.mjs';

const VOLUME = 0.06;
let contesto = null;
let ultimo = null;

function archivio() { try { return window.localStorage; } catch { return null; } }

function audio() {
  if (contesto) return contesto;
  const Classe = window.AudioContext || window.webkitAudioContext;
  if (!Classe) return null;
  try { contesto = new Classe(); } catch { contesto = null; }
  return contesto;
}

/** La goccia: un seno che sale di tono in fretta (la bolla che si chiude) con un attacco netto e una coda corta. */
function goccia() {
  const ctx = audio();
  if (!ctx) return false;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const ora = ctx.currentTime + 0.005;
  const osc = ctx.createOscillator();
  const vol = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(420, ora);
  osc.frequency.exponentialRampToValueAtTime(1250, ora + 0.06);
  vol.gain.setValueAtTime(0.0001, ora);
  vol.gain.exponentialRampToValueAtTime(VOLUME, ora + 0.008);
  vol.gain.exponentialRampToValueAtTime(0.0001, ora + 0.15);
  osc.connect(vol).connect(ctx.destination);
  osc.start(ora);
  osc.stop(ora + 0.17);
  osc.onended = () => { osc.disconnect(); vol.disconnect(); };
  return true;
}

function suona(forza = false) {
  if (!forza && !suoniAttivi(archivio())) return;
  const ora = performance.now();
  if (!puoSuonare(ora, ultimo)) return;
  ultimo = ora;
  window.IshtarSuoni.suonati++;
  goccia();
}

function alClic(e) {
  if (e.detail === 0) return; // clic nati da tastiera o da script: il titolare parla di clic col mouse o col dito
  const bersaglio = e.target instanceof Element ? e.target : null;
  if (!bersaglio || eCampoDiTesto(bersaglio)) return;
  if (bersaglio.closest('[data-il-suoni-interruttore]')) return; // l'interruttore suona da sé, solo quando accende
  const el = bersaglio.closest(SELETTORE_CLIC);
  if (!el || el.matches(':disabled, [aria-disabled="true"]')) return;
  suona();
}

function disegnaInterruttore(btn, acceso) {
  btn.setAttribute('aria-checked', String(acceso));
}

/** Aggiunge la riga «Suoni» («Sounds») in fondo alla scheda Appearance (riconosciuta dalla scelta del tema, non dal titolo). */
function installaRiga() {
  const scheda = document.querySelector('.view .themes')?.closest('section.set-card');
  if (!scheda || scheda.querySelector('[data-il-suoni]')) return;
  const riga = document.createElement('div');
  riga.className = 'row-set';
  riga.dataset.ilSuoni = '';
  riga.innerHTML = `<span class="row-set__text"><b>${t('Suoni')}</b><small>${t('Una goccia leggera quando clicchi, su questo dispositivo')}</small></span>`
    + `<button type="button" role="switch" class="switch" aria-label="${t('Suoni')}" data-il-suoni-interruttore><i></i></button>`;
  const btn = riga.querySelector('button');
  disegnaInterruttore(btn, suoniAttivi(archivio()));
  btn.addEventListener('click', () => {
    const acceso = impostaSuoni(archivio(), !suoniAttivi(archivio()));
    disegnaInterruttore(btn, acceso);
    if (acceso) suona(true);
  });
  scheda.appendChild(riga);
}

export function installaSuoni() {
  if (window.IshtarSuoni) return;
  window.IshtarSuoni = { suonati: 0, attivi: () => suoniAttivi(archivio()), imposta: v => impostaSuoni(archivio(), v) };
  window.addEventListener('click', alClic, true);
  let attesa = null;
  const guarda = () => { if (!attesa) attesa = setTimeout(() => { attesa = null; installaRiga(); }, 60); };
  new MutationObserver(guarda).observe(document.body, { childList: true, subtree: true });
  guarda();
}
