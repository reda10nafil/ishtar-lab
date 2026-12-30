// Modifiche in attesa (S02 dei salvataggi, UX-10, 27/12/2026): questa finestra, il suo diario e le altre finestre. Lo usano
// il motore dei moduli (moduli.js) e il catalogo (catalogo.js): un solo diario per finestra, una sola catena di scritture.
//
// Ogni finestra ha un id e tiene per tutta la vita il lucchetto «ishtar-finestra:<id>» (Web Locks): il browser lo libera
// quando la finestra si chiude o si blocca, così navigator.locks.query() dice quali finestre sono vive (vede i lucchetti di
// tutte le schede dell'indirizzo). I record di una finestra chiusa li prende una finestra viva, sotto il lucchetto
// esclusivo «ishtar-attese»: una sola li prende. Senza Web Locks si fa come con una sola finestra. Il canale
// «ishtar-attese» (BroadcastChannel) dice alle altre finestre «salvato» (rileggono quegli elenchi) e «chiusa» (guardano
// subito se c'è qualcosa da prendere). Regole in attese.mjs, archivio in attese-archivio.js.
import { Diario, orfane, daVedere, entro } from './attese.mjs';
import { archivioIDB } from './attese-archivio.js';

export const FINESTRA = (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}${Math.random()}`).replace(/[^0-9a-z]/gi, '').slice(0, 12);

let contatore = 0;
export const nuovoN = () => `${Date.now().toString(36)}${(++contatore).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const archivio = archivioIDB();
// Anche una lettura del disco può non finire mai: dopo 5 secondi conta come non riuscita (le finestre chiuse si riprovano dopo).
export const tutteLeAttese = () => entro(archivio.tutte(), 5000);

// Avvisi alla pagina: elenco cambiato (chip e finestra «Origine dei dati», raggruppati per giro del ciclo degli eventi) ed
// errore dell'archivio (moduli.js lo dice al titolare). L'errore si dice una volta per le letture e una per le scritture; quello
// delle scritture di nuovo, se il disco era tornato: con un segno solo una lettura lenta all'apertura zittiva il disco pieno.
let avvisoInArrivo = false, chiestoSpazio = false;
const detti = new Set();
export const diario = new Diario(archivio, {
  riuscita: () => detti.delete(true),
  errore: (e, scrittura = false) => {
    if (detti.has(scrittura)) return;
    detti.add(scrittura);
    window.dispatchEvent(new CustomEvent('ishtar:attese-errore', { detail: { messaggio: String(e?.message || e || '') } }));
  },
  cambiati: () => {
    // Col disco quasi pieno il browser può svuotare da solo gli archivi dei siti: alla prima modifica gli si chiede di tenere
    // questo (Chrome, Edge e gli altri della stessa famiglia decidono da soli, senza domande).
    if (!chiestoSpazio) { chiestoSpazio = true; navigator.storage?.persist?.().catch(() => {}); }
    if (avvisoInArrivo) return;
    avvisoInArrivo = true;
    queueMicrotask(() => { avvisoInArrivo = false; window.dispatchEvent(new CustomEvent('ishtar:attese')); });
  },
});

const locks = globalThis.navigator?.locks;
locks?.request?.(`ishtar-finestra:${FINESTRA}`, () => new Promise(() => {})).catch(() => {});

// Id delle finestre vive; null senza Web Locks (una sola finestra), undefined se la domanda non è riuscita (meglio non
// prendere niente che prendere i record di una finestra viva).
export async function finestreVive() {
  if (!locks?.query) return null;
  try {
    const q = await locks.query();
    return new Set((q.held || []).map(l => String(l.name || '')).filter(n => n.startsWith('ishtar-finestra:')).map(n => n.slice(16)));
  } catch { return undefined; }
}

// Senza Web Locks basta una fila di questa finestra: il motore e il catalogo guardano insieme all'apertura.
let fila = Promise.resolve();
const sottoLucchetto = lavoro => (locks?.request ? locks.request('ishtar-attese', { mode: 'exclusive' }, lavoro) : (fila = fila.then(lavoro, lavoro)));

// Prende i record delle finestre chiuse di un tipo ('moduli' o 'catalogo') e li riscrive come suoi prima di lasciare il
// lucchetto. `prendi(r)` decide: il record nuovo, `null` se per ora resta dov'è (a chi potrà prenderlo), `false` se non serve
// più a nessuno (è già arrivato al database). In memoria entrano solo quando il disco li ha scritti (Diario.prendi).
export function adottaOrfane(tipo, prendi, tardi) {
  return sottoLucchetto(async () => {
    const vive = await finestreVive();
    if (vive === undefined) return [];
    const metti = [], togli = [];
    for (const r of orfane(await tutteLeAttese(), vive, FINESTRA)) {
      if (r.tipo !== tipo) continue;
      const nuovo = prendi(r);
      if (nuovo === null) continue;
      if (nuovo) metti.push(nuovo);
      togli.push(r.chiave);
    }
    if (togli.length) await diario.prendi(metti, togli, tardi);
    return metti;
  });
}

// Le modifiche in attesa delle altre finestre aperte: la finestra «Origine dei dati» le mostra senza pulsanti, perché le ha in
// mano la finestra che le ha fatte (consulente, 27/12/2026).
export async function nelleAltreFinestre() {
  const [tutte, vive] = await Promise.all([tutteLeAttese(), finestreVive()]);
  if (!vive) return [];
  return tutte.filter(r => r.finestra !== FINESTRA && vive.has(r.finestra) && daVedere(r)).sort((a, b) => (a.creata || 0) - (b.creata || 0));
}

const canale = typeof BroadcastChannel === 'function' ? new BroadcastChannel('ishtar-attese') : null;
export const annuncia = messaggio => { try { canale?.postMessage({ ...messaggio, da: FINESTRA }); } catch { /* finestra che si chiude */ } };
export const ascolta = ascoltatore => canale?.addEventListener('message', e => { if (e.data && e.data.da !== FINESTRA) ascoltatore(e.data); });
window.addEventListener('pagehide', () => annuncia({ tipo: 'chiusa' }));
// Una finestra bloccata o chiusa dal sistema non dice «chiusa»: ogni 30 secondi si guarda se ha lasciato modifiche da prendere.
// Si leggono solo i record di questo computer, mai gli elenchi dal server: la definizione «Aggiornamento» dei riquadri (nessuna
// lettura a tempo, moduli-indicatori.test.mjs) resta vera.
export const controllaFinestre = lavoro => setInterval(lavoro, 30000);

// Per le prove a schermo e per capire che cosa c'è in attesa: window.IshtarAttese.
window.IshtarAttese = { FINESTRA, diario, tutteLeAttese, finestreVive, adottaOrfane };
