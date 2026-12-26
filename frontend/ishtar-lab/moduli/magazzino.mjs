// Magazzino nel pannello (piani, ticket 03, 23/12/2026): funzioni pure e testi per Movimenti, Riserve e Conteggio di Prodotti ›
// Inventario. La forma è in moduli/magazzino.js; test in verifiche/moduli-magazzino.test.mjs.
//
// Conteggio. Si scrive solo ciò che si è contato: una riga vuota non è zero e non si manda. Accanto al numero contato resta la
// quantità che il sistema aveva in quel momento (`prima`): se intanto una vendita l'ha cambiata, la riga va ricontata, perché
// il numero scritto parla di uno scaffale che non c'è più. La bozza sta nel browser finché non si approva; l'id del conteggio
// nasce con la bozza, così un invio ripetuto dopo una risposta persa resta lo stesso conteggio e dà lo stesso verbale.
import { t, tr, lingua, locale } from '../lingua/lingua.mjs';
import { partiNelFuso, istante } from './fuso.mjs';

const MASSIMO = 1_000_000;
export const RIGHE_PER_CONTEGGIO = 1000; // limite del server
const collatore = () => new Intl.Collator(locale(), { sensitivity: 'base', numeric: true });
const testoDi = v => String(v ?? '').toLowerCase();

/* ───────────── Conteggio ───────────── */

/** Il numero scritto a mano: null se il campo è vuoto (non contato), NaN se non è un numero intero da 0 a un milione. */
export function leggiContati(testo) {
  const s = String(testo ?? '').trim();
  if (!s) return null;
  const n = /^\d{1,7}$/.test(s) ? Number(s) : NaN;
  return n <= MASSIMO ? n : NaN;
}

/** «cnt-20261223-9f03ab»: giorno e sei cifre a caso, la forma che il server accetta. */
export function nuovoIdConteggio(ora = Date.now(), caso = crypto.getRandomValues(new Uint8Array(3))) {
  return `cnt-${new Date(ora).toISOString().slice(0, 10).replaceAll('-', '')}-${[...caso].map(b => b.toString(16).padStart(2, '0')).join('')}`;
}

export const bozzaVuota = () => ({ id: null, nota: '', righe: {} });

/** Bozza letta dal browser: tutto ciò che non ha la forma giusta vale come assente. */
export function leggiBozza(testo) {
  let b;
  try { b = JSON.parse(testo); } catch { return bozzaVuota(); }
  if (!b || typeof b !== 'object' || typeof b.righe !== 'object' || !b.righe) return bozzaVuota();
  const righe = Object.fromEntries(Object.entries(b.righe).filter(([, r]) => Number.isInteger(r?.prima) && typeof r.testo === 'string')
    .map(([k, r]) => [k, { prima: r.prima, testo: r.testo, ...(r.riconta ? { riconta: true } : {}) }]));
  return { id: /^cnt-\d{8}-[0-9a-f]{6}$/.test(b.id) ? b.id : null, nota: typeof b.nota === 'string' ? b.nota : '', righe };
}

/** Numero scritto (o cancellato) per una riga: `prima` è la quantità del sistema adesso, a ogni scrittura. */
export function segnaContati(bozza, riga, testo, nuovoId = nuovoIdConteggio) {
  const righe = { ...bozza.righe }, vuoto = !String(testo).trim(), da = righe[riga.id];
  // Cancellare il numero di una riga da ricontare non toglie il richiamo: resta da ricontare finché non si riscrive.
  if (vuoto && !da?.riconta) delete righe[riga.id];
  else righe[riga.id] = { prima: riga.giacenza, testo: String(testo), ...(vuoto ? { riconta: true } : {}) };
  return { ...bozza, id: bozza.id ?? nuovoId(), righe };
}

/** Righe da ricontare: il numero scritto si toglie (parlava di una quantità superata) e la riga resta segnata. */
export function daRicontare(bozza, chiavi) {
  const righe = { ...bozza.righe };
  for (const k of chiavi) if (righe[k]) righe[k] = { ...righe[k], testo: '', riconta: true };
  return { ...bozza, righe };
}

/** Chiavi delle righe contate la cui giacenza è cambiata da quando si sono contate (e non è già quella contata). */
export const cambiateIntanto = (bozza, righe) => righe.filter(r => {
  const b = bozza.righe[r.id], n = leggiContati(b?.testo);
  return Number.isInteger(n) && r.giacenza !== b.prima && r.giacenza !== n;
}).map(r => r.id);

/** Confronto fra contato e sistema: prima le differenze (dalla più grande), poi le righe uguali. */
export function confronto(bozza, righe) {
  const c = collatore(), contate = [];
  let sbagliate = 0;
  for (const riga of righe) {
    const n = leggiContati(bozza.righe[riga.id]?.testo);
    if (n === null) continue;
    if (Number.isNaN(n)) { sbagliate++; continue; }
    contate.push({ riga, prima: bozza.righe[riga.id].prima, contata: n, differenza: n - bozza.righe[riga.id].prima });
  }
  contate.sort((a, b) => Math.abs(b.differenza) - Math.abs(a.differenza) || c.compare(a.riga.prodotto ?? '', b.riga.prodotto ?? ''));
  return {
    contate, sbagliate, totale: righe.length, daRicontare: righe.filter(r => bozza.righe[r.id]?.riconta).length,
    diverse: contate.filter(x => x.differenza).length, differenza: contate.reduce((s, x) => s + x.differenza, 0),
  };
}

/** Corpo per il server: solo le righe contate. */
export const corpoConteggio = (bozza, contate) => ({
  id: bozza.id, ...(bozza.nota.trim() ? { nota: bozza.nota.trim() } : {}),
  righe: contate.map(x => ({ articolo_id: x.riga.articolo_id, deposito_id: x.riga.deposito_id, contata: x.contata, prima: x.prima })),
});

/** Verbale da tenere e da esportare: la risposta del server con i nomi degli articoli contati. */
export function verbaleDa(risposta, contate, nota) {
  const nomi = new Map(contate.map(x => [`${x.riga.articolo_id}@${x.riga.deposito_id}`, x.riga]));
  return {
    id: risposta.id, chi: risposta.chi, quando: risposta.quando, nota: String(nota ?? '').trim(),
    contati: risposta.contati, cambiati: risposta.cambiati, differenza: risposta.differenza,
    righe: risposta.righe.map(r => {
      const x = nomi.get(`${r.articolo_id}@${r.deposito_id}`) ?? {};
      return { sku: x.sku ?? '', prodotto: x.prodotto ?? '', variante: x.variante ?? '', deposito: x.deposito ?? '', prima: r.prima, contata: r.contata };
    }),
  };
}

/** Verbale di un conteggio fatto coi dati demo: stessa forma, senza server. */
export function verbaleDemo(bozza, contate, chi, quando) {
  return verbaleDa({
    id: bozza.id, chi, quando, contati: contate.length, cambiati: contate.filter(x => x.differenza).length, differenza: contate.reduce((s, x) => s + x.differenza, 0),
    righe: contate.map(x => ({ articolo_id: x.riga.articolo_id, deposito_id: x.riga.deposito_id, prima: x.prima, contata: x.contata })),
  }, contate, bozza.nota);
}

export function leggiVerbale(testo) {
  try { const v = JSON.parse(testo); return v && typeof v.id === 'string' && Array.isArray(v.righe) && v.righe.length ? v : null; } catch { return null; }
}

// Un testo che comincia come una formula, in un foglio di calcolo verrebbe eseguito: nomi e note li scrivono le persone.
const cella = (v, separatore) => {
  let s = String(v ?? '');
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /["\n\r]/.test(s) || s.includes(separatore) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Il verbale in CSV: una riga per articolo contato, anche quando torna, con chi, quando, nota e codice del conteggio. */
export function csvVerbale(v, nomeDi = x => x) {
  const separatore = lingua() === 'it' ? ';' : ',';
  const d = partiNelFuso(v.quando), due = n => String(n).padStart(2, '0'), quando = `${d.anno}-${due(d.mese)}-${due(d.giorno)} ${due(d.ora)}:${due(d.minuto)}`;
  const linee = [TESTI.verbaleColonne, ...v.righe.map(r => [v.id, quando, nomeDi(v.chi), r.sku, r.prodotto, r.variante, r.deposito, r.prima, r.contata, r.contata - r.prima, v.nota])];
  return `﻿${linee.map(l => l.map(x => cella(x, separatore)).join(separatore)).join('\r\n')}\r\n`;
}

/* ───────────── Righe da mostrare ───────────── */

/** Ricerca nel foglio: codice, nome o variante. */
export const cercaRighe = (righe, testo) => {
  const s = testoDi(testo).trim();
  return s ? righe.filter(r => [r.sku, r.prodotto, r.variante].some(v => testoDi(v).includes(s))) : righe;
};

/** Riga giusta quando si legge un codice a barre o si scrive uno SKU intero, altrimenti l'unica trovata. */
export function rigaCercata(righe, testo) {
  const s = testoDi(testo).trim();
  if (!s) return null;
  const esatta = righe.filter(r => testoDi(r.sku) === s), trovate = cercaRighe(righe, s);
  return esatta.length === 1 ? esatta[0] : trovate.length === 1 ? trovate[0] : null;
}

/** Foglio del conteggio dai prodotti della demo: la stessa forma delle righe del server. */
export const righeDemo = prodotti => prodotti.map(p => ({
  id: `${p.id}@demo`, articolo_id: p.id, deposito_id: 'demo', deposito: '', sku: p.sku ?? '', prodotto: p.name, variante: [p.size, p.color].filter(Boolean).join(' · '),
  giacenza: Math.max(0, Number(p.stock) || 0), prodotto_id: p.id,
}));

/** Ordine del foglio: per nome, così si cammina lungo lo scaffale e non si salta da una riga all'altra. */
export const inOrdine = righe => { const c = collatore(); return [...righe].sort((a, b) => c.compare(a.prodotto ?? '', b.prodotto ?? '') || c.compare(a.sku ?? '', b.sku ?? '')); };

const NOTE = [
  [/^Opening stock$/, () => t('Scorta iniziale')],
  [/^Sale #(\d+) on the till$/, m => t('Vendita n. {n} in cassa', { n: m[1] })],
  [/^Sale #(\d+) voided: back in stock$/, m => t('Vendita n. {n} annullata: merce rientrata', { n: m[1] })],
  [/^Order #(\d+) packed$/, m => t('Ordine n. {n} preparato', { n: m[1] })],
  [/^Order #(\d+) unpacked$/, m => t('Ordine n. {n} rimesso da preparare', { n: m[1] })],
  [/^Return R-(\d+), order #(\d+)$/, m => t('Reso R-{r} dell’ordine n. {n}', { r: m[1], n: m[2] })],
  [/^In arrivo ([+-]?\d+) \(ora (\d+)\)$/, m => t('In arrivo {n} (ora {ora})', { n: m[1], ora: m[2] })],
];

/** Nota di un movimento: le frasi che scrive il server si leggono nella lingua del pannello, quelle delle persone restano com'erano. */
export function notaLeggibile(nota) {
  if (!nota) return { testo: '', propria: false };
  let propria = false;
  const testo = String(nota).split(' · ').map(pezzo => {
    for (const [re, frase] of NOTE) { const m = re.exec(pezzo); if (m) return frase(m); }
    propria = true;
    return pezzo;
  }).join(' · ');
  return { testo, propria };
}

const MOTIVI = {
  rifornimento: t('Rifornimento'), reso: t('Reso'), danneggiato: t('Danneggiato'), smarrito: t('Smarrito'), rettifica: t('Rettifica'), altro: t('Altro'),
};
/** Che cosa è successo: un conteggio, oppure il motivo della correzione. */
export const motivoMovimento = m => (m.tipo === 'conteggio' ? t('Conteggio') : MOTIVI[m.motivo] ?? t('Rettifica'));

/** Codice del conteggio da cui viene un movimento («cnt-20261223-9f03ab»), o null. */
export const conteggioDi = m => /^(cnt-\d{8}-[0-9a-f]{6})-/.exec(String(m?.id ?? ''))?.[1] ?? null;

/** Che quantità si è mossa: quella sugli scaffali o, se è rimasta ferma, la merce in arrivo. */
export const quantitaMossa = m => (!m.differenza && Number.isInteger(m.in_arrivo_dopo)
  ? { prima: m.in_arrivo_prima, dopo: m.in_arrivo_dopo, differenza: m.in_arrivo_dopo - m.in_arrivo_prima, arrivo: true }
  : { prima: m.prima, dopo: m.dopo, differenza: m.differenza, arrivo: false });

export const conSegno = n => (n > 0 ? `+${n.toLocaleString(locale())}` : n < 0 ? `−${Math.abs(n).toLocaleString(locale())}` : '0');

/** Chi ha fatto: il nome dello staff se l'email è fra le sue, altrimenti ciò che ha scritto il server. */
export function nomeDi(chi, staff = []) {
  const s = String(chi ?? '').trim();
  if (!s) return '—';
  return (Array.isArray(staff) ? staff : []).find(x => testoDi(x?.email) === testoDi(s))?.name || (s.includes('@') ? s : tr(s));
}

/* ───────────── Riserve ───────────── */

/** Fine del giorno scelto («2026-12-31» → le 23:59:59 di quel giorno nel fuso del negozio), o null se non si è scelta una data. */
export function scadenzaDa(giorno) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(giorno ?? ''));
  return m ? new Date(istante({ anno: Number(m[1]), mese: Number(m[2]), giorno: Number(m[3]), ora: 23, minuto: 59, secondo: 59 })).toISOString() : null;
}

/** Controlla il modulo «Metti da parte»: il corpo da mandare, oppure lancia il motivo. */
export function nuovaRiserva({ riga, quantita, giorno, nota }, adesso = Date.now()) {
  if (!riga) throw Error(t('Scegli l’articolo da mettere da parte.'));
  const n = leggiContati(quantita);
  if (!(n > 0)) throw Error(t('La quantità è un numero intero, da uno in su.'));
  if (n > riga.disponibili) throw Error(riga.disponibili === 1 ? t('Ne resta uno solo disponibile.') : t('Ne restano {n} disponibili.', { n: riga.disponibili }));
  const scade = scadenzaDa(giorno);
  if (scade && Date.parse(scade) <= adesso) throw Error(t('La data è già passata.'));
  return { articolo_id: riga.articolo_id, deposito_id: riga.deposito_id, quantita: n, ...(scade ? { scade_il: scade } : {}), ...(String(nota ?? '').trim() ? { descrizione: String(nota).trim() } : {}) };
}

/** Nota di una riserva: quella che il server mette da solo non dice niente in più e non si mostra. */
export const notaRiserva = r => (r.descrizione && r.descrizione !== 'Manual reservation' ? r.descrizione : '');

const pezzi = n => (n === 1 ? t('1 pezzo') : t('{n} pezzi', { n }));

export const TESTI = {
  viste: contati => [
    { id: 'scorte', label: t('Scorte') }, { id: 'movimenti', label: t('Movimenti') }, { id: 'riserve', label: t('Riserve') },
    { id: 'conteggio', label: contati ? t('Conteggio · {n}', { n: contati }) : t('Conteggio') },
  ],
  vista: t('Che cosa guardare del magazzino'),
  pezzi,
  attesa: t('Lettura dal database…'),
  riprova: t('Riprova'),
  altri: (n, totale) => t('{n} di {totale}', { n, totale }),
  mostraAltri: t('Mostra altri'),
  cerca: t('Cerca per nome o SKU'),
  soloReali: t('Si vede con i dati reali'),
  // Movimenti
  movimenti: t('Movimenti'),
  movimentiSotto: t('Carichi, scarichi e rettifiche, dal più recente'),
  movimentiDi: nome => t('Movimenti di {nome}', { nome }),
  tipi: [{ id: '', label: t('Tutti') }, { id: 'correzione', label: t('Variazioni') }, { id: 'conteggio', label: t('Conteggi') }],
  tipo: t('Tipo di movimento'),
  colonneMovimenti: { quando: t('Quando'), prodotto: t('Prodotto'), cosa: t('Che cosa'), quantita: t('Prima e dopo'), differenza: t('Differenza'), chi: t('Chi') },
  inArrivo: t('in arrivo'),
  nessunMovimento: t('Nessun movimento'),
  nessunMovimentoTesto: cerca => (cerca ? t('Niente corrisponde a questa ricerca.') : t('Vendite, resi, rifornimenti e correzioni compaiono qui da soli.')),
  movimentiDemo: t('Lo storico sta nel database del negozio: nei dati demo non se ne tiene uno.'),
  movimentiErrore: t('Movimenti non letti'),
  // Riserve
  riserve: t('Riserve'),
  riserveSotto: n => (n ? t('{pezzi} da parte: restano sugli scaffali ma non si vendono', { pezzi: pezzi(n) }) : t('Merce sugli scaffali che non si vende ad altri')),
  rilasciateSotto: t('Riserve scadute o tolte a mano, con chi e quando'),
  statiRiserve: [{ id: 'attive', label: t('Attive') }, { id: 'rilasciate', label: t('Liberate') }],
  statoRiserve: t('Quali riserve'),
  mettiDaParte: t('Metti da parte'),
  liberaScadute: n => (n === 1 ? t('Libera la scaduta') : t('Libera le {n} scadute', { n })),
  colonneRiserve: { prodotto: t('Prodotto'), pezzi: t('Pezzi'), per: t('Per chi'), dal: t('Dal'), scade: t('Fino al'), azioni: t('Azioni'), liberata: t('Liberata'), perche: t('Perché') },
  ordine: n => (n ? t('Ordine n. {n}', { n }) : t('Un ordine')),
  aMano: t('Messa da parte a mano'),
  conOrdine: t('Segue l’ordine'),
  senzaScadenza: t('Senza scadenza'),
  scaduta: t('Scaduta'),
  libera: t('Libera'),
  liberaDi: nome => t('Libera la riserva di {nome}', { nome }),
  motiviRilascio: { scaduta: t('Scaduta'), a_mano: t('Tolta a mano') },
  nessunaRiserva: t('Niente da parte'),
  nessunaRiservaTesto: t('Gli ordini da preparare tengono da parte la loro merce da soli. Per una vendita concordata a voce usa Metti da parte.'),
  nessunaLiberata: t('Nessuna riserva liberata'),
  nessunaLiberataTesto: t('Qui restano quelle scadute e quelle tolte a mano.'),
  riserveDemo: t('Le riserve stanno nel database del negozio: nei dati demo non ce ne sono.'),
  riserveErrore: t('Riserve non lette'),
  confermaTitolo: t('Liberare questa riserva?'),
  confermaTesto: (n, nome) => (n === 1 ? t('1 pezzo di {nome} torna in vendita.', { nome }) : t('{n} pezzi di {nome} tornano in vendita.', { n, nome })),
  indietro: t('Torna indietro'),
  liberata: nome => t('Riserva di {nome} liberata', { nome }),
  liberate: (n, rimaste) => {
    const fatte = n === 1 ? t('1 riserva scaduta liberata') : t('{n} riserve scadute liberate', { n });
    return rimaste ? `${fatte}. ${rimaste === 1 ? t('Una non si è liberata: riprova fra poco.') : t('{n} non si sono liberate: riprova fra poco.', { n: rimaste })}` : fatte;
  },
  messaDaParte: (n, nome) => (n === 1 ? t('1 pezzo di {nome} messo da parte', { nome }) : t('{n} pezzi di {nome} messi da parte', { n, nome })),
  articolo: t('Articolo'),
  scegliArticolo: t('Scegli l’articolo'),
  liberi: n => (n === 1 ? t('1 disponibile') : t('{n} disponibili', { n })),
  nienteDisponibile: t('Nessun articolo ha pezzi disponibili da mettere da parte.'),
  quantita: t('Quantità'),
  finoAl: t('Fino al (facoltativo)'),
  nota: t('Nota (facoltativa)'),
  scadenzaAiuto: t('Passato quel giorno la merce torna in vendita da sola. Senza data resta da parte finché non la liberi.'),
  // Conteggio
  conteggio: t('Conteggio'),
  contaSotto: t('Scrivi quanti pezzi trovi. Ciò che lasci vuoto resta com’è.'),
  contaAiuto: t('La quantità del sistema compare dopo, nel confronto, così non influenza chi conta. Con un lettore di codici a barre: leggi lo SKU, scrivi il numero, Invio.'),
  cercaSku: t('Cerca o leggi uno SKU'),
  mostra: t('Mostra'),
  filtri: (tutti, contati, riconta) => [
    { id: 'tutti', label: t('Tutti {n}', { n: tutti }) }, { id: 'mancano', label: t('Da contare {n}', { n: tutti - contati }) }, { id: 'contati', label: t('Contati {n}', { n: contati }) },
    ...(riconta ? [{ id: 'riconta', label: t('Da ricontare {n}', { n: riconta }) }] : []),
  ],
  colonneConta: { prodotto: t('Prodotto'), sku: 'SKU', deposito: t('Magazzino'), contati: t('Contati') },
  contatiDi: nome => t('Pezzi contati di {nome}', { nome }),
  riconta: t('Le scorte sono cambiate mentre contavi: riconta'),
  contati: (n, totale) => (n === 1 ? t('1 articolo contato su {totale}', { totale }) : t('{n} articoli contati su {totale}', { n, totale })),
  svuota: t('Scarta il conteggio'),
  svuotato: t('Conteggio scartato'),
  confronta: t('Confronta con il sistema'),
  sbagliati: n => (n === 1 ? t('Un numero non è valido: serve un intero, da zero in su.') : t('{n} numeri non sono validi: servono interi, da zero in su.', { n })),
  troppi: t('Si registrano al massimo {n} articoli per volta: approva questi e poi continua.', { n: RIGHE_PER_CONTEGGIO }),
  nienteTrovato: t('Nessun articolo'),
  nienteTrovatoTesto: t('Cambia ricerca o filtro.'),
  nessunArticolo: t('Il catalogo non ha ancora articoli da contare.'),
  confronto: t('Confronto'),
  confrontoSotto: c => {
    const contati = c.contate.length === 1 ? t('1 articolo contato') : t('{n} articoli contati', { n: c.contate.length });
    if (!c.diverse) return `${contati} · ${t('tutto torna')}`;
    return `${contati} · ${c.diverse === 1 ? t('1 da correggere') : t('{n} da correggere', { n: c.diverse })} · ${t('{n} pezzi in tutto', { n: conSegno(c.differenza) })}`;
  },
  daRicontare: n => (n === 1 ? t('Un articolo è cambiato mentre contavi: non entra in questo conteggio finché non lo riconti.') : t('{n} articoli sono cambiati mentre contavi: non entrano in questo conteggio finché non li riconti.', { n })),
  colonneConfronto: { prodotto: t('Prodotto'), sistema: t('Nel sistema'), contati: t('Contati'), differenza: t('Differenza') },
  torna: t('Torna a contare'),
  approva: n => (n ? (n === 1 ? t('Approva e correggi 1 articolo') : t('Approva e correggi {n} articoli', { n })) : t('Approva il conteggio')),
  registro: t('Registrazione…'),
  registrato: t('Conteggio registrato'),
  verbale: t('Verbale'),
  verbaleSotto: (v, quando, chi) => t('{quando} · {chi} · conteggio {id}', { quando, chi, id: v.id }),
  scarica: t('Scarica il verbale'),
  scaricato: t('Verbale scaricato in CSV'),
  nuovo: t('Nuovo conteggio'),
  ultimo: t('Ultimo verbale'),
  verbaleColonne: [t('Conteggio'), t('Quando'), t('Chi'), 'SKU', t('Prodotto'), t('Variante'), t('Magazzino'), t('Nel sistema'), t('Contati'), t('Differenza'), t('Nota')],
  nomeFile: v => `${t('conteggio')}-${v.id.slice(4)}.csv`,
  foglioErrore: t('Foglio del conteggio non letto'),
};
