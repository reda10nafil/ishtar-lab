// Piani, ticket 07: guardia GSAP nel kit. All'uscita da una pagina il kit anima `.card, .kpi, .lane, .glass`; in una
// pagina che non ne ha (Clienti in «Dati reali» con l'elenco vuoto) GSAP scriveva in console «GSAP target not found».
// La coppia anima solo se c'è qualcosa; il cambio di pagina sta nel terzo tween e non dipende da questo.
// Coda della Dashboard (ANA-05): anche vuota dice di quando sono gli ordini letti (IlC.vuoto di moduli/cruscotto.js).
// Il test legge il kit solo per contare: non stampa mai il suo contenuto (contiene un indirizzo email).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MODIFICHE_P07 } from '../tools/bundle-p07.mjs';

const leggi = f => readFileSync(new URL('../frontend/ishtar-lab/assets/' + f, import.meta.url), 'utf8');
const [[prima, dopo]] = MODIFICHE_P07['kit-BLRx7j0_.js'];

test('kit servito: la guardia c\'è una volta e il tween senza guardia non c\'è più', () => {
  const testo = leggi('kit-BLRx7j0_.js');
  assert.equal(testo.split(dopo).length - 1, 1, 'tween con la guardia');
  assert.equal(testo.split(prima).length - 1, 1, 'il tween di prima resta solo dentro quello con la guardia');
});

test('la guardia anima solo se la pagina ha elementi, con gli stessi parametri di prima', () => {
  const chiamate = [];
  const J = { to: (bersaglio, opzioni) => chiamate.push([bersaglio.length, opzioni]) };
  const esegui = a => new Function('J', 'a', 'nl', `return ${dopo.replace(/,$/, '')}`)(J, a, 0.2);
  esegui([]);
  assert.equal(chiamate.length, 0, 'pagina senza card: nessun tween, quindi nessun avviso di GSAP');
  esegui([{}, {}]);
  assert.deepEqual(chiamate, [[2, { opacity: 0, y: 8, scale: 0.985, duration: 0.2, ease: 'power2.in', stagger: 0.008, overwrite: true }]]);
});

test('coda vuota della Dashboard: il sottotitolo viene da coda().vuoto, non più dal testo fisso', () => {
  const [[via, nuovo]] = MODIFICHE_P07['home-Cg7QG5Xk.js'];
  const testo = leggi('home-Cg7QG5Xk.js');
  assert.equal(testo.split(nuovo).length - 1, 1);
  assert.equal(testo.split(via).length - 1, 0);
  assert.equal(testo.split('Everything is out of the door').length - 1, 0, 'il testo fisso non resta altrove nel bundle');
});

test('stato del server (OPS-10): interruttore della fonte «salute» e riquadro in Dati, una volta sola', () => {
  const testo = leggi('settings-FLOWvINR.js');
  const [[, interruttore], [, riquadro]] = MODIFICHE_P07['settings-FLOWvINR.js'];
  assert.equal(testo.split(interruttore).length - 1, 1);
  assert.equal(testo.split('[`health`,').length - 1, 1, 'un solo interruttore «health»');
  assert.equal(testo.split(riquadro).length - 1, 1);
  assert.equal(testo.split('IlIm.Salute').length - 1, 1, 'il riquadro una volta, prima dell’attività');
  assert.ok(testo.indexOf('IlIm.Salute') < testo.indexOf('IlIm.Attivita'));
});

test('modulo Negozio: riprende i valori salvati quando cambiano da fuori, una volta sola (UX-03)', () => {
  const testo = leggi('settings-FLOWvINR.js');
  const [prima, dopo] = MODIFICHE_P07['settings-FLOWvINR.js'].at(-1);
  assert.equal(testo.split(dopo).length - 1, 1, 'effetto aggiunto una volta');
  assert.equal(testo.split(prima).length - 1, 1, 'il testo di prima resta solo dentro quello nuovo');
  assert.equal(testo.split('IlDi.salvatiNegozio(').length - 1, 1, 'dipende dai valori salvati e da nient\'altro');
  // Riprende gli stessi campi con cui il modulo si apre: stesso oggetto di useState, più gli errori azzerati.
  const apertura = /\[n,r\]=\(0,E\.useState\)\((\{store:e\.store,[^}]*\})\)/.exec(testo)?.[1];
  assert.ok(apertura, 'valori di apertura del modulo');
  assert.ok(dopo.includes(`r(${apertura}),o([])`), 'riprende gli stessi campi dell’apertura');
});

test('Aiuto: la scheda «Come si contano i numeri» sotto le domande, nella stessa colonna, una volta sola (ANA-01)', () => {
  const testo = leggi('help-CflCBVmm.js');
  for (const [prima, dopo] of MODIFICHE_P07['help-CflCBVmm.js']) {
    assert.equal(testo.split(dopo).length - 1, 1, 'modifica presente una volta');
    assert.equal(testo.split(prima).length - 1, 0, 'il testo di prima non resta da solo');
  }
  assert.equal(testo.split('IlAi.Indicatori').length - 1, 1, 'la scheda una volta');
  // Colonna di sinistra: uno stack con la scheda delle domande e poi la scheda dei numeri; a destra lo stack di prima.
  const griglia = testo.indexOf('className:`help-grid`'), faq = testo.indexOf('className:`faq`'), numeri = testo.indexOf('IlAi.Indicatori'),
    modulo = testo.indexOf('(0,x.jsx)(T,{})');
  assert.ok(griglia < faq && faq < numeri && numeri < modulo, 'griglia, domande, numeri, modulo del ticket');
  assert.ok(testo.slice(griglia, faq).includes('className:`stack`'), 'colonna di sinistra in uno stack');
  // La voce passata è quella delle domande: stesso aspetto, stessa animazione.
  assert.match(testo, /function w\(\{f:t,open:n,onToggle:r\}\)\{[^]*?className:`faq__item\$\{n\?` is-open`:``\}`/);
  assert.ok(testo.includes('(0,x.jsx)(IlAi.Indicatori,{Voce:w})'));
});
