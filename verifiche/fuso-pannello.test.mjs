// Il pannello conta nel fuso del negozio (piani, ticket 07, voce UX-06). Il computer dei test sta a Kiritimati (UTC+14), il
// negozio a New York (UTC−5, −4 d'estate): un conto che usasse ancora l'ora del computer darebbe un altro giorno, un'altra
// ora o un altro mese. Le date vere sono scritte in UTC. L'istante di riferimento, ORA, è lunedì 30 novembre 2026 alle
// 23:30 a New York: a Kiritimati è già martedì 1 dicembre, alle 18:30.
// In fondo un controllo sul codice: fuori da moduli/fuso.mjs nessun conto del calendario con l'ora del computer.
process.env.TZ = 'Pacific/Kiritimati';
globalThis.__ilFuso = 'America/New_York';
globalThis.__ilLingua = 'it';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const L = await import('../frontend/ishtar-lab/lingua/lingua.mjs');
const V = await import('../frontend/ishtar-lab/moduli/vendite.mjs');
const Fa = await import('../frontend/ishtar-lab/moduli/fatture.mjs');
const Fi = await import('../frontend/ishtar-lab/moduli/finanza.mjs');
const M = await import('../frontend/ishtar-lab/moduli/magazzino.mjs');
const O = await import('../frontend/ishtar-lab/moduli/offerte.mjs');
const Ob = await import('../frontend/ishtar-lab/moduli/obiettivo.mjs');
const S = await import('../frontend/ishtar-lab/moduli/spese.mjs');
const R = await import('../frontend/ishtar-lab/moduli/recensioni.mjs');
const D = await import('../frontend/ishtar-lab/moduli/demo-date.mjs');
const C = await import('../frontend/ishtar-lab/chat/casella.mjs');
const F = await import('../frontend/ishtar-lab/moduli/fuso.mjs');

const ORA = Date.parse('2026-12-01T04:30:00Z');
const MEZZANOTTE_30 = Date.parse('2026-11-30T05:00:00Z'); // 30 novembre, 00:00 a New York
const ordine = (id, quando, prezzo = 10) => ({ id, t: Date.parse(quando), channel: 'online', lines: [{ pid: 'p1', price: prezzo, qty: 1 }] });
// Le 00:30 del 30 (oggi a New York), le 23:30 del 29 (ieri a New York, ma già il 30 a Roma e a Kiritimati), le 23:45 del 30.
const OGGI_PRESTO = ordine('a', '2026-11-30T05:30:00Z', 10);
const IERI_TARDI = ordine('b', '2026-11-30T04:30:00Z', 20);
const DOPO_OROLOGIO = ordine('c', '2026-12-01T04:45:00Z', 40);

test('il computer è a Kiritimati, il negozio a New York', () => {
  assert.equal(new Date(ORA).getTimezoneOffset(), -840);
  assert.equal(F.fusoAttivo(), 'America/New_York');
});

test('date e ore scritte: nel fuso del negozio; i giorni del calendario restano quelli scritti', () => {
  assert.equal(L.ora(ORA), '23:30');
  assert.equal(L.data(ORA, { day: 'numeric', month: 'short' }), '30 nov');
  assert.equal(L.data(ORA, { weekday: 'long' }), 'lunedì');
  assert.equal(L.giorno('2026-12-01'), '1 dic 2026');
});

test('vendite: oggi, giorni, mesi e ore partono dalla mezzanotte di New York', () => {
  assert.equal(V.finestra('30', ORA).secchi.at(-1).da, MEZZANOTTE_30);
  assert.equal(V.finestra('12m', ORA).secchi.at(-1).da, Date.parse('2026-11-01T04:00:00Z')); // 1 novembre, ancora ora legale
  assert.equal(V.finestra('90', ORA).secchi.at(-1).da, MEZZANOTTE_30); // il 30 novembre è lunedì
  const oggi = V.finestra('oggi', ORA, [7, 19]);
  assert.equal(oggi.secchi[0].da, Date.parse('2026-11-30T12:00:00Z')); // le 7 a New York
  assert.equal(oggi.secchi.length, 12);
  const stato = { orders: [OGGI_PRESTO, IERI_TARDI, DOPO_OROLOGIO], returns: [] };
  assert.equal(V.ricaviOggi(stato, ORA), 10);
  const obiettivo = V.obiettivoMese(stato, ORA, {});
  assert.equal(obiettivo.giorni, 30);
  assert.equal(obiettivo.mancano, 0);
  assert.equal(obiettivo.mese, Date.parse('2026-11-01T04:00:00Z'));
});

test('mappa degli acquisti: giorno della settimana e fascia oraria di New York', () => {
  const mappa = V.mappaAcquisti({ orders: [OGGI_PRESTO, IERI_TARDI] }, ORA);
  assert.equal(mappa.valori[0][0], 1); // lunedì, fra le 0 e le 3
  assert.equal(mappa.valori[6][7], 1); // domenica, fra le 21 e le 24
  assert.equal(mappa.righe[0], 'lun');
});

test('fatture, conti, riserve, offerte e obiettivo: giorno e mese di New York', () => {
  assert.equal(Fa.giornoDi(ORA), '2026-11-30');
  const mese = Fi.periodo('mese', ORA);
  assert.equal(mese.da, Date.parse('2026-11-01T04:00:00Z'));
  assert.equal(mese.a, Date.parse('2026-12-01T05:00:00Z'));
  assert.equal(Fi.giornoSpesa('2026-12-01'), Date.parse('2026-12-01T05:00:00Z'));
  assert.equal(M.scadenzaDa('2026-12-31'), '2027-01-01T04:59:59.000Z');
  assert.equal(O.fineDopo(ORA, 1), Date.parse('2026-12-02T04:59:59Z'));
  assert.equal(Ob.giorniDelMese(ORA), 30);
});

test('demo: orologio fermo al 30 ottobre 2026 alle 10:24 di New York; spese a mezzanotte del negozio', () => {
  assert.equal(D.ORA_DEMO, Date.parse('2026-10-30T14:24:00Z'));
  const spese = S.speseDemo(ORA);
  assert.ok(spese.length > 0);
  for (const s of spese) {
    assert.equal(F.chiaveGiorno(s.t), s.date, s.id);
    assert.equal(F.partiNelFuso(s.t).ora, 0, s.id);
    assert.ok(s.t <= ORA, s.id);
  }
});

test('recensioni e chat: «oggi» e «ieri» secondo New York', () => {
  assert.equal(R.quandoRecensione(OGGI_PRESTO.t, ORA, 'it-IT'), 'Oggi, 00:30');
  assert.equal(R.quandoRecensione(IERI_TARDI.t, ORA, 'it-IT'), 'Ieri, 23:30');
  assert.equal(C.quandoMessaggio(OGGI_PRESTO.t, ORA), '00:30');
  const ieri = C.quandoMessaggio(IERI_TARDI.t, ORA);
  assert.ok(ieri.includes('23:30') && ieri !== '23:30', ieri);
});

// ─── Nessun conto del calendario con l'ora del computer ──────────────────────────────────────────────────────────────
// Getter e setter locali di Date, `new Date(anno, mese, …)`, formati di data senza `timeZone` e giorni presi dalla data UTC
// (`toISOString().slice(0, 10)`, `split('T')[0]`), nei moduli del pannello e nei bundle serviti (il kit compreso). Il messaggio
// dice solo il file, cosa ha trovato e dove: il kit contiene un indirizzo email e il testo dei bundle non si stampa.
const RADICE = new URL('../frontend/ishtar-lab/', import.meta.url);
const CARTELLE = ['moduli', 'catalogo', 'chat', 'connettori', 'lingua', 'assets'];
const PERMESSI = {
  // Il formato zip vuole l'ora dei file nell'ora locale di chi lo apre: è il momento dell'esportazione, non un conto del negozio.
  'catalogo/xlsx.mjs': ['getHours', 'getMinutes', 'getSeconds', 'getFullYear', 'getMonth', 'getDate'],
};
// Date UTC ammesse, con il motivo: non sono il giorno del negozio.
const UTC_AMMESSE = {
  'moduli/fatture.mjs': 'somma di giorni a una data già scritta (calcolo del calendario, in UTC)',
  'moduli/magazzino.mjs': 'identificativo del conteggio, come quello del server',
};
const LOCALI = /\.(getHours|getMinutes|getSeconds|getMilliseconds|getDate|getDay|getMonth|getFullYear|setHours|setMinutes|setSeconds|setDate|setMonth|setFullYear|getTimezoneOffset)\(/g;
const COSTRUTTORE = /new Date\(\s*(?!Date\.UTC)[^(),]+,/g;
const FORMATI = /(toLocaleDateString|toLocaleTimeString)\(|new Date\([^)]*\)\.toLocaleString\(|new Intl\.DateTimeFormat\(/g;
const GIORNO_UTC = /toISOString\(\)\s*\.(?:slice|substring|substr)\(\s*0\s*,\s*10\s*\)|\.split\(\s*['"`]T['"`]\s*\)\s*\[\s*0\s*\]/g;
const nomeFormato = m => m[1] ?? (m[0].startsWith('new Intl') ? 'Intl.DateTimeFormat' : 'Date.toLocaleString');

function* file(dentro) {
  for (const voce of readdirSync(dentro, { withFileTypes: true })) {
    const percorso = join(dentro, voce.name);
    if (voce.isDirectory()) yield* file(percorso);
    else if (/\.(m?js)$/.test(voce.name)) yield percorso;
  }
}

test('fuori da moduli/fuso.mjs nessun giorno, ora o mese calcolato col fuso del computer', () => {
  const radice = RADICE.pathname.replace(/^\/([A-Za-z]:)/, '$1');
  const trovati = [];
  for (const cartella of CARTELLE) {
    for (const percorso of file(join(radice, cartella))) {
      const nome = percorso.slice(radice.length).replace(/\\/g, '/').replace(/^\//, '');
      if (nome === 'moduli/fuso.mjs') continue;
      const testo = readFileSync(percorso, 'utf8').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, m => (nome.startsWith('assets/') ? m : ''));
      const permessi = PERMESSI[nome] || [];
      for (const m of testo.matchAll(LOCALI)) if (!permessi.includes(m[1])) trovati.push(`${nome}: ${m[1]}()`);
      for (const m of testo.matchAll(COSTRUTTORE)) trovati.push(`${nome}: new Date(…, …) in posizione ${m.index}`);
      for (const m of testo.matchAll(FORMATI)) {
        // Le opzioni devono dire il fuso: quello del negozio, o UTC per un giorno del calendario scritto a mano.
        const dopo = testo.slice(m.index, m.index + 220);
        if (!/timeZone/.test(dopo)) trovati.push(`${nome}: ${nomeFormato(m)} senza timeZone in posizione ${m.index}`);
      }
      if (!UTC_AMMESSE[nome]) for (const m of testo.matchAll(GIORNO_UTC)) trovati.push(`${nome}: giorno preso dalla data UTC in posizione ${m.index}`);
    }
  }
  assert.deepEqual(trovati, []);
});
