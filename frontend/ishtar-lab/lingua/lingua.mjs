// Lingue del pannello: italiano e inglese (fase 2 del rifacimento, 21/12/2026). Ogni schermata tutta in una lingua.
//
// Due porte, un solo dizionario per area (lingua/testi/*.mjs):
// - t('testo italiano {segnaposto}', valori): per i moduli aggiunti scritti in italiano (moduli/, catalogo/,
//   connettori/). In italiano restituisce il testo; in inglese la voce di EN. La chiave è la frase italiana stessa.
// - tr('English text'): per i testi nati in inglese (bundle del pannello originale, chat/, le righe inglesi dei moduli).
//   In inglese restituisce il testo; in italiano la voce di IT, poi le REGOLE (frasi con numeri), poi i pezzi separati
//   da « · », « › », « — ».
// I dati di clienti e prodotti non si traducono mai: chi traduce testi che possono contenere dati passa `protetto`
// (lo strato del pannello lo costruisce dallo stato, vedi strato.js).
//
// La lingua si sceglie in Settings › Appearance e vale per il dispositivo (localStorage 'ishtar:lingua'). Lo script del
// primo disegno di index.html la mette in globalThis.__ilLingua (e __ilLocale per i formati dei bundle) prima di ogni
// modulo; il cambio ricarica la pagina, quindi la lingua non cambia mai durante una visita. Senza quello script
// (test in Node) vale l'italiano, la lingua in cui sono scritti i moduli.
import * as comuni from './testi/comuni.mjs';
import { fusoAttivo, giornoUtc } from '../moduli/fuso.mjs';
import * as pannelloIndex from './testi/pannello-index.mjs';
import * as pannelloKit from './testi/pannello-kit.mjs';
import * as pannelloPagineA from './testi/pannello-pagine-a.mjs';
import * as pannelloPagineB from './testi/pannello-pagine-b.mjs';
import * as moduliBoard from './testi/moduli-board.mjs';
import * as moduliConti from './testi/moduli-conti.mjs';
import * as moduliClienti from './testi/moduli-clienti.mjs';
import * as moduliDati from './testi/moduli-dati.mjs';
import * as catalogo from './testi/catalogo.mjs';
import * as connettori from './testi/connettori.mjs';
import * as chat from './testi/chat.mjs';

export const AREE = { comuni, pannelloIndex, pannelloKit, pannelloPagineA, pannelloPagineB, moduliBoard, moduliConti, moduliClienti, moduliDati, catalogo, connettori, chat };
export const LINGUE = ['it', 'en'];
export const CHIAVE = 'ishtar:lingua';
export const NOMI = { it: 'Italiano', en: 'English' };

const EN = new Map();   // frase italiana → inglese (t)
const IT = new Map();   // frase inglese → italiano (tr)
const REGOLE = [];      // [espressione, sostituzione] per le frasi inglesi con numeri o nomi dentro
for (const area of Object.values(AREE)) {
  for (const [k, v] of Object.entries(area.EN || {})) if (!EN.has(k)) EN.set(k, v);
  for (const [k, v] of Object.entries(area.IT || {})) if (!IT.has(k)) IT.set(k, v);
  for (const r of area.REGOLE || []) REGOLE.push(r);
}
// REGOLE_ULTIME: regole larghe che valgono solo se nessun'altra regola di nessuna area ha riconosciuto il testo.
for (const area of Object.values(AREE)) for (const r of area.REGOLE_ULTIME || []) REGOLE.push(r);
export const dizionari = { EN, IT, REGOLE };

/** Testi che non hanno trovato traduzione (chiave → dove), per il giro di copertura. */
export const mancanti = new Map();

export const lingua = () => (globalThis.__ilLingua === 'en' ? 'en' : 'it');
export const locale = () => (lingua() === 'it' ? 'it-IT' : 'en-GB');

/** Lingua salvata per il dispositivo, o null se non è mai stata scelta. */
export function linguaSalvata(archivio) {
  try { const v = archivio?.getItem(CHIAVE); return LINGUE.includes(v) ? v : null; } catch { return null; }
}
export function salvaLingua(archivio, valore) {
  if (!LINGUE.includes(valore)) return false;
  try { archivio?.setItem(CHIAVE, valore); return true; } catch { return false; }
}

const sostituisci = (s, valori) => (valori ? s.replace(/\{(\w+)\}/g, (m, k) => (k in valori ? String(valori[k]) : m)) : s);

/** Moduli scritti in italiano: la chiave è la frase italiana, con {segnaposto}. */
export function t(chiave, valori) {
  if (lingua() === 'it') return sostituisci(chiave, valori);
  const en = EN.get(chiave);
  if (en === undefined) { if (!mancanti.has(chiave)) mancanti.set(chiave, 't'); return sostituisci(chiave, valori); }
  return sostituisci(en, valori);
}

/** Per i test e per chi deve scegliere fra due forme senza dipendere dalla lingua corrente. */
export function tIn(l, chiave, valori) { return sostituisci(l === 'en' ? (EN.get(chiave) ?? chiave) : chiave, valori); }

const haTesto = s => /[A-Za-z]{2}/.test(s);
const SEPARATORI = /( · | › | — | – )/;

/** Una frase inglese in italiano: voce esatta, regole, pezzi. `protetto(s)` → true per i dati da non tradurre. */
export function traduciDaInglese(s, protetto = () => false, profondita = 0) {
  if (typeof s !== 'string' || !haTesto(s)) return s;
  if (protetto(s)) return s;
  const esatto = IT.get(s);
  if (esatto !== undefined) return esatto;
  const nudo = s.trim();
  if (nudo !== s && nudo) {
    const n = IT.get(nudo);
    if (n !== undefined && !protetto(nudo)) return s.slice(0, s.indexOf(nudo)) + n + s.slice(s.indexOf(nudo) + nudo.length);
  }
  for (const [re, sost] of REGOLE) {
    re.lastIndex = 0;
    const m = re.exec(s);
    if (!m) continue;
    return typeof sost === 'function' ? sost(m, x => traduciDaInglese(x, protetto, profondita + 1)) : s.replace(re, sost);
  }
  if (profondita < 3 && SEPARATORI.test(s)) {
    const pezzi = s.split(SEPARATORI);
    let cambiato = false;
    const fuori = pezzi.map((p, i) => {
      if (i % 2) return p;
      const q = traduciDaInglese(p, protetto, profondita + 1);
      if (q !== p) cambiato = true;
      return q;
    });
    if (cambiato) return fuori.join('');
  }
  if (profondita === 0 && !mancanti.has(s)) mancanti.set(s, 'tr');
  return s;
}

/** Testi nati in inglese: in italiano passano dal dizionario IT. */
export function tr(s, protetto) {
  if (lingua() !== 'it') return s;
  return traduciDaInglese(s, protetto);
}

// Formati: un solo aiuto per importi, numeri e date, legato alla lingua.
const MENO = '−';
export function soldi(v, { decimali = 2, valuta = 'EUR' } = {}) {
  const n = Number(v) || 0;
  // useGrouping 'always': 5.005,74 € come 32.950,00 € (di serie l'italiano raggruppa solo da 10.000), come nel kit.
  const f = new Intl.NumberFormat(locale(), { style: 'currency', currency: valuta, minimumFractionDigits: decimali, maximumFractionDigits: decimali, useGrouping: 'always' });
  return (n < 0 ? MENO : '') + f.format(Math.abs(n));
}
export const numero = (v, opzioni) => (Number(v) || 0).toLocaleString(locale(), { useGrouping: 'always', ...opzioni });
export function data(t, opzioni = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (t === null || t === undefined || t === '') return '';
  const d = t instanceof Date ? t : new Date(t);
  // Ticket 07 (UX-06): giorno e ora nel fuso del negozio (Settings › Store), come il server, non in quello del computer.
  // Un giorno del calendario scritto a mano si passa a mezzogiorno UTC con timeZone 'UTC' (giornoUtc di moduli/fuso.mjs).
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale(), { timeZone: fusoAttivo(), ...opzioni });
}
export function ora(t, opzioni = { hour: '2-digit', minute: '2-digit' }) {
  const d = t instanceof Date ? t : new Date(t);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString(locale(), { timeZone: fusoAttivo(), ...opzioni });
}
/** Giorno «AAAA-MM-GG» del calendario, senza fusi orari. */
export function giorno(g, opzioni = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!g) return '—';
  const [a, m, d] = String(g).split('-').map(Number);
  return data(giornoUtc(a, m, d), { ...opzioni, timeZone: 'UTC' });
}
