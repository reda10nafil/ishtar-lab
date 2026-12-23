// Navigazione aggiunta nella fase 1 del rifacimento (21/12/2026): vecchi indirizzi di Analytics verso le pagine Money,
// scorrimento del menu fino alla voce corrente, e i bundle del pannello modificati da tools/modifica-bundle.mjs.
// Nessuna rete, nessun browser: i bundle si leggono come testo (senza stamparli: il kit contiene un indirizzo email).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { indirizzoNuovo, scorrimentoMenu } from '../frontend/ishtar-lab/moduli/navigazione.mjs';
import { MODIFICHE, applicaModifiche } from '../tools/bundle-fase1.mjs';
import { MODIFICHE_T11 } from '../tools/bundle-t11.mjs';
import { MODIFICHE_T18 } from '../tools/bundle-t18.mjs';
import { MODIFICHE_T24 } from '../tools/bundle-t24.mjs';
import { superata } from './aiuto-bundle.mjs';

const ASSETS = new URL('../frontend/ishtar-lab/assets/', import.meta.url);
const servito = nome => readFileSync(new URL(nome, ASSETS), 'utf8');

test('vecchi indirizzi di Analytics: Finance → Finances › Profit & loss, Invoices → Invoices', () => {
  assert.equal(indirizzoNuovo('#/analytics/finance'), '#/finances/overview');
  assert.equal(indirizzoNuovo('#analytics/finance'), '#/finances/overview');
  assert.equal(indirizzoNuovo('#/analytics/finance/'), '#/finances/overview');
  assert.equal(indirizzoNuovo('#/analytics/finance?x=1'), '#/finances/overview');
  assert.equal(indirizzoNuovo('#/analytics/invoices'), '#/invoices');
  assert.equal(indirizzoNuovo('#/analytics/invoices/abc'), '#/invoices');
});

test('«#/apps» da solo apre Esplora, come nello script d’avvio', () => {
  for (const h of ['#/apps', '#apps', '#/apps/', '#/apps?collegato=telegram']) assert.equal(indirizzoNuovo(h), '#/apps/browse', h);
  // Lo script d'avvio, eseguito davvero: indirizzo finale, esito del login passato alla pagina, segno per il foglio di stile.
  const html = readFileSync(new URL('../frontend/ishtar-lab/index.html', import.meta.url), 'utf8');
  const [pezzo] = /var app = [\s\S]*?d\.toggleAttribute\('data-il-app'[^\n]*\n/.exec(html);
  const apri = hash => {
    const window = {}, location = { hash }; let segno;
    new Function('window', 'location', 'history', 'd', pezzo)(window, location, { replaceState: (_, __, h) => { location.hash = h; } }, { toggleAttribute: (_, si) => { segno = si; } });
    return [location.hash, window.__ilRitornoApp, segno];
  };
  assert.deepEqual(apri('#/apps'), ['#/apps/browse', undefined, true]);
  assert.deepEqual(apri('#/apps?collegato=telegram'), ['#/apps/installed', 'collegato', true]);
  assert.deepEqual(apri('#/apps?errore=accesso%20negato'), ['#/apps/browse', 'errore', true]);
  assert.deepEqual(apri('#/apps/installed'), ['#/apps/installed', undefined, true]);
  assert.deepEqual(apri('#/home'), ['#/home', undefined, false]);
});

test('gli altri indirizzi restano come sono', () => {
  for (const h of ['#/apps/browse', '#/apps/installed', '#/apps/installed?x=1', '#/appsx', '', '#/', '#/analytics', '#/analytics/sales', '#/analytics/financed', '#/finances/overview', '#/invoices', null, undefined]) {
    assert.equal(indirizzoNuovo(h), null, String(h));
  }
});

test('lo script del primo disegno in index.html ripete la stessa regola', () => {
  const html = readFileSync(new URL('../frontend/ishtar-lab/index.html', import.meta.url), 'utf8');
  assert.ok(html.includes("/^#\\/?analytics\\/(finance|invoices)(?:[/?]|$)/.exec(location.hash)"));
  assert.ok(html.includes("'#/finances/overview' : '#/invoices'"));
});

test('menu: nessuno scorrimento se la voce si vede già', () => {
  assert.equal(scorrimentoMenu({ alto: 100, basso: 140 }, [0, 500]), null);
  assert.equal(scorrimentoMenu({ alto: 300, basso: 440 }, [0, 500]), null); // 440 + 8 ≤ 500 − 22
});

test('menu: la voce sotto la sfumatura sale fino a vedersi con le sottovoci', () => {
  // menu alto 486 (1280×800), voce Apps a 636–674 nel contenuto
  const nuovo = scorrimentoMenu({ alto: 636, basso: 674 }, [0, 486]);
  assert.equal(nuovo, 674 + 8 + 22 - 486);
  assert.ok(636 - nuovo >= 0 && 674 - nuovo <= 486 - 22);
});

test('menu: una voce più alta del menu mostra il suo inizio', () => {
  const nuovo = scorrimentoMenu({ alto: 600, basso: 1400 }, [0, 486]);
  assert.equal(nuovo, 592);
});

test('menu: la voce sopra il bordo scende, mai sotto zero', () => {
  assert.equal(scorrimentoMenu({ alto: 40, basso: 80 }, [200, 486]), 32);
  assert.equal(scorrimentoMenu({ alto: 4, basso: 40 }, [200, 486]), 0);
});

test('menu dopo un cambio di misura: lo scorrimento più piccolo che mostra la voce', () => {
  // menu ridotto 492 px, Apps in fondo a 600–638: basta 638 + 8 + 22 − 492 = 176, non i 287 rimasti dal menu largo
  assert.equal(scorrimentoMenu({ alto: 600, basso: 638 }, [287, 492], { minimo: true }), 176);
  // voce in alto: il menu torna a zero
  assert.equal(scorrimentoMenu({ alto: 80, basso: 118 }, [160, 492], { minimo: true }), 0);
  // già nella posizione giusta: niente
  assert.equal(scorrimentoMenu({ alto: 80, basso: 118 }, [0, 492], { minimo: true }), null);
});

// Un testo della fase 1 che il ticket 11 riscrive di proposito (il suo «da» lo contiene per intero, o ne cambia una parte:
// il contenitore della Packing board riceve il ripiego nel passaggio B) non resta servito così com'era.
test('bundle serviti: ogni modifica della fase 1 è presente una sola volta', () => {
  for (const [nome, coppie] of Object.entries(MODIFICHE)) {
    const testo = servito(nome);
    for (const [da, a] of coppie) {
      if (superata(nome, a, MODIFICHE_T11, MODIFICHE_T18, MODIFICHE_T24)) continue;
      assert.equal(testo.split(a).length - 1, 1, `${nome}: testo nuovo «${a.slice(0, 50)}»`);
      if (!a.includes(da)) assert.equal(testo.split(da).length - 1, 0, `${nome}: testo vecchio rimasto «${da.slice(0, 50)}»`);
    }
  }
});

test('applicaModifiche rifiuta un testo assente o ripetuto e controlla la lunghezza', () => {
  assert.equal(applicaModifiche('a-b-c', [['b', 'XX']], 'prova'), 'a-XX-c');
  assert.throws(() => applicaModifiche('a-b-b', [['b', 'X']], 'prova'), /compare 2 volte/);
  assert.throws(() => applicaModifiche('a-c', [['b', 'X']], 'prova'), /compare 0 volte/);
  assert.equal(applicaModifiche('x$&y', [['$&', '$1']], 'prova'), 'x$1y'); // nessun modello di sostituzione
});

test('pagine registrate: Finances e Invoices nel gruppo Money, Settings e Help in fondo, Packing board fra le schede', () => {
  const kit = servito('kit-BLRx7j0_.js');
  const indice = servito('index-Bjs79DLG.js');
  const ordini = servito('orders-CDgLPKRx.js');
  assert.ok(kit.includes('`finances`,`invoices`,`discounts`'));
  assert.ok(kit.includes('finances:[{id:`overview`,label:`Profit & loss`},{id:`payouts`,label:`Payouts`},{id:`expenses`,label:`Expenses`}]'));
  assert.ok(kit.includes('{id:`packing`,label:`Packing board`}'));
  assert.ok(indice.includes('import(`../moduli/pagina-finanze.js`)') && indice.includes('import(`../moduli/pagina-fatture.js`)'));
  assert.ok(indice.includes('{label:`Money`,items:[{key:`finances`'));
  assert.ok(indice.includes('Ot=[...Dt.flatMap(e=>e.items),...IshtarFondo]'));
  assert.ok(ordini.includes('"data-il-packing":``'));
});

test('le pagine nuove importano il kit senza ?v=, così resta un solo modulo con un solo stato', () => {
  for (const f of ['pagina-finanze.js', 'pagina-fatture.js', 'pagina-modulo.js', 'navigazione.js']) {
    const testo = readFileSync(new URL(`../frontend/ishtar-lab/moduli/${f}`, import.meta.url), 'utf8');
    assert.ok(testo.includes("from '../assets/kit-BLRx7j0_.js'"), f);
    assert.ok(!/kit-BLRx7j0_\.js\?/.test(testo), f);
  }
});
