// Fatture ai rivenditori dell'ingrosso (stato.invoices) del pannello ↔ API /admin/fatture.
// Forma nel pannello: {id, number|null, status, stockist, to, termsDays, issued, due, paidOn, cancelledOn,
//   lines:[{desc, qty, price}], total, note, t}
// È un registro dei crediti, non un documento fiscale: niente IVA scorporata, niente invio allo SdI. Stati salvati:
// bozza, inviata, pagata, annullata; «scaduta» si calcola qui dalla scadenza (statoVisibile). Il numero (anno/progressivo)
// lo assegna il server all'invio e non si riusa; una fattura numerata non si cancella, si annulla. Le date sono giorni
// del calendario del negozio (AAAA-MM-GG), gli importi euro calcolati in centesimi. Nella demo le fatture restano nel
// browser (fattureDemo, id inv-demo-…) e i passaggi di stato li fa conStato.
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-conti.mjs. Gli stati restano id.
import { ms, campiCambiati, NonSupportato } from './motore.mjs';
import { t } from '../lingua/lingua.mjs';

const P = '/api/m/fatture';
const seg = id => encodeURIComponent(String(id));
const testo = v => String(v ?? '').trim();
const cent = v => Math.round(Number(v) * 100);
const dueDecimali = v => Number.isFinite(Number(v)) && Math.abs(Math.round(Number(v) * 100) - Number(v) * 100) < 1e-6;

export const STATI_FATTURA = ['bozza', 'inviata', 'pagata', 'annullata'];
export const MASSIMO_RIGHE = 50;

/* ───────────── Giorni del calendario ───────────── */

const utc = g => { const [a, m, d] = g.split('-').map(Number); return Date.UTC(a, m - 1, d); };
export const piuGiorni = (g, n) => new Date(utc(g) + n * 86_400_000).toISOString().slice(0, 10);
export const scadenzaDa = (g, giorni) => piuGiorni(g, Number(giorni) || 0);
export const giorniFra = (da, a) => Math.round((utc(a) - utc(da)) / 86_400_000);
// Il giorno di un istante nel calendario locale (quello del negozio, come le spese).
export const giornoDi = ts => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/* ───────────── Dal server ───────────── */

export const fatturaDaServer = f => ({
  id: f.id,
  number: f.numero || null,
  status: STATI_FATTURA.includes(f.stato) ? f.stato : 'bozza',
  stockist: f.rivenditore_id,
  to: f.destinatario || {},
  termsDays: Number(f.giorni_pagamento) || 0,
  issued: f.data_emissione || null,
  due: f.scadenza || null,
  paidOn: f.pagata_il || null,
  cancelledOn: f.annullata_il || null,
  lines: (f.righe || []).map(r => ({ desc: testo(r.descrizione), qty: Number(r.quantita) || 0, price: Number(r.prezzo) || 0 })),
  total: Number(f.totale) || 0,
  note: testo(f.nota),
  t: ms(f.creata_il) ?? 0,
});

/* ───────────── Controlli (gli stessi del server, nella lingua del pannello) ───────────── */

export const totaleRighe = (righe = []) => righe.reduce((s, r) => s + (Number(r.qty) || 0) * cent(r.price || 0), 0) / 100;

export function erroreFattura(x) {
  if (!testo(x.stockist)) return t('Scegli il rivenditore da fatturare.');
  const righe = Array.isArray(x.lines) ? x.lines : [];
  if (!righe.length) return t('Aggiungi almeno una riga.');
  if (righe.length > MASSIMO_RIGHE) return t('Una fattura può avere al massimo {n} righe.', { n: MASSIMO_RIGHE });
  for (const r of righe) {
    if (!testo(r.desc)) return t('Scrivi la descrizione di ogni riga.');
    if (testo(r.desc).length > 200) return t('La descrizione di una riga è troppo lunga.');
    if (!Number.isInteger(Number(r.qty)) || Number(r.qty) < 1 || Number(r.qty) > 100_000) return t('La quantità deve essere un numero intero da 1 in su.');
    if (!(Number(r.price) >= 0) || !dueDecimali(r.price) || Number(r.price) > 1_000_000) return t('Il prezzo non può essere negativo e ha al massimo due decimali.');
  }
  if (!(totaleRighe(righe) > 0)) return t('Il totale della fattura deve essere più di zero.');
  if (!Number.isInteger(Number(x.termsDays)) || Number(x.termsDays) < 0 || Number(x.termsDays) > 365) return t('I giorni di pagamento sono un numero intero da 0 a 365.');
  if (testo(x.note).length > 500) return t('La nota può avere al massimo 500 caratteri.');
  return '';
}
function controlla(x) {
  const errore = erroreFattura(x);
  if (errore) throw new NonSupportato(errore);
}

// Passaggi ammessi: bozza → inviata → pagata; pagata → inviata (correzione); inviata → annullata. '' = ammesso.
export function transizioneFattura(da, a) {
  if (da === a) return t('La fattura è già in questo stato.');
  if (da === 'annullata') return t('Una fattura annullata non si può cambiare.');
  if (a === 'bozza') return t('Una fattura inviata non torna bozza.');
  if (da === 'bozza') return a === 'inviata' ? '' : a === 'annullata' ? t('Una bozza non si annulla: eliminala.') : t('Prima segna la fattura come inviata.');
  if (da === 'inviata') return '';
  return a === 'inviata' ? '' : t('Prima segna la fattura come non pagata.');
}

/* ───────────── Stato visibile, indicatori, conti ───────────── */

export const statoVisibile = (f, oggi) => (f.status === 'inviata' && f.due && f.due < oggi ? 'scaduta' : f.status);
export const giorniRitardo = (f, oggi) => (statoVisibile(f, oggi) === 'scaduta' ? giorniFra(f.due, oggi) : 0);

const somma = elenco => ({ totale: elenco.reduce((s, f) => s + cent(f.total), 0) / 100, numero: elenco.length });
// Emesse: inviate (anche scadute) o pagate. Bozze e annullate non sono crediti né fatturato.
const emessa = f => f.status === 'inviata' || f.status === 'pagata';

// Termini di pagamento delle fatture emesse, dal più corto al più lungo (uguali se sono tutti gli stessi): li dice la
// scheda «Giorni medi di incasso», come «terms are 14» nel riferimento.
function termini(elenco) {
  const giorni = elenco.filter(emessa).map(f => Number(f.termsDays)).filter(n => Number.isInteger(n) && n >= 0);
  if (!giorni.length) return null;
  const da = Math.min(...giorni), a = Math.max(...giorni);
  return { da, a };
}

export function indicatoriFatture(elenco = [], oggi) {
  const aperte = elenco.filter(f => f.status === 'inviata');
  const pagate = elenco.filter(f => f.status === 'pagata' && f.paidOn);
  const inizio30 = piuGiorni(oggi, -30);
  const tempi = pagate.filter(f => f.issued).map(f => Math.max(0, giorniFra(f.issued, f.paidOn)));
  const inRitardo = aperte.filter(f => statoVisibile(f, oggi) === 'scaduta');
  // Rivenditori con fatture scadute: se è uno solo, la scheda «Scadute» ne dice il nome (D12, come il riferimento).
  const chi = new Map(inRitardo.map(f => [f.stockist, testo(f.to?.nome)]));
  return {
    daIncassare: somma(aperte),
    scadute: { ...somma(inRitardo), rivenditori: chi.size, nome: chi.size === 1 ? [...chi.values()][0] || null : null },
    incassato30: somma(pagate.filter(f => f.paidOn > inizio30 && f.paidOn <= oggi)),
    giorniMedi: tempi.length ? Math.round(tempi.reduce((s, n) => s + n, 0) / tempi.length) : null,
    termini: termini(elenco),
    bozze: elenco.filter(f => f.status === 'bozza').length,
  };
}

// Conto di ogni rivenditore con fatture emesse (D12): quante, quanto fatturato, quanto deve ancora e quanto è scaduto.
// Saldo 0 = «Saldato». Prima chi deve di più, poi per fatturato e nome.
export function contiRivenditori(elenco = [], oggi) {
  const conti = new Map();
  for (const f of elenco) {
    if (!emessa(f)) continue;
    const c = conti.get(f.stockist) ?? { stockist: f.stockist, nome: testo(f.to?.nome) || t('Rivenditore'), numero: 0, fatturato: 0, aperto: 0, scaduto: 0 };
    c.numero += 1;
    c.fatturato += cent(f.total);
    if (f.status === 'inviata') c.aperto += cent(f.total);
    if (statoVisibile(f, oggi) === 'scaduta') c.scaduto += cent(f.total);
    conti.set(f.stockist, c);
  }
  return [...conti.values()]
    .map(c => ({ ...c, fatturato: c.fatturato / 100, aperto: c.aperto / 100, scaduto: c.scaduto / 100 }))
    .sort((a, b) => b.aperto - a.aperto || b.fatturato - a.fatturato || a.nome.localeCompare(b.nome));
}

/* ───────────── Indirizzo della scheda (D11) ───────────── */

// #/invoices/<chiave>: il numero con «-» al posto di «/» (2026/0006 → 2026-0006); una bozza, che non ha numero, col suo id.
export const chiaveFattura = f => (f?.number ? testo(f.number).replace(/\//g, '-') : String(f?.id ?? ''));
export const trovaPerChiave = (elenco = [], chiave) => {
  const k = testo(chiave);
  return k ? elenco.find(f => (f.number ? chiaveFattura(f) === k : String(f.id) === k)) ?? null : null;
};
// Data corta: senza anno se è quello del pannello (D10). Opzioni per lingua.mjs › giorno().
export const opzioniDataCorta = (g, oggi) => (String(g ?? '').slice(0, 4) === String(oggi ?? '').slice(0, 4)
  ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });

// Filtro della tabella: stato visibile (scaduta compresa) e testo su destinatario e numero. Bozze in cima, poi dalla
// più recente per data di emissione e numero.
export function filtraFatture(elenco = [], { stato = '', testo: cerca = '' } = {}, oggi) {
  const q = testo(cerca).toLowerCase();
  return elenco
    .filter(f => (!stato || statoVisibile(f, oggi) === stato) && (!q || testo(f.to?.nome).toLowerCase().includes(q) || testo(f.number).includes(q)))
    .sort((a, b) => (b.status === 'bozza') - (a.status === 'bozza')
      || (a.status === 'bozza' ? (b.t || 0) - (a.t || 0) : 0)
      || String(b.issued ?? '').localeCompare(String(a.issued ?? ''))
      || String(b.number ?? '').localeCompare(String(a.number ?? '')));
}

/* ───────────── Passaggi di stato nel pannello ───────────── */

const prossimoNumero = (elenco, anno) => {
  const usati = elenco.map(f => /^(\d{4})\/(\d+)$/.exec(testo(f.number))).filter(m => m && Number(m[1]) === anno).map(m => Number(m[2]));
  return `${anno}/${String((usati.length ? Math.max(...usati) : 0) + 1).padStart(4, '0')}`;
};

// La fattura dopo il passaggio, oppure un errore con il motivo. `numera` solo nella demo: con i dati reali il numero lo
// assegna il server e arriva con la rilettura.
export function conStato(f, nuovo, giorno, elenco = [], { numera = false } = {}) {
  const errore = transizioneFattura(f.status, nuovo);
  if (errore) throw new Error(errore);
  if (nuovo === 'inviata' && f.status === 'bozza') {
    return { ...f, status: 'inviata', issued: giorno, due: scadenzaDa(giorno, f.termsDays), number: numera ? prossimoNumero(elenco, Number(giorno.slice(0, 4))) : f.number };
  }
  if (nuovo === 'pagata') {
    if (f.issued && giorno < f.issued) throw new Error(t('Il pagamento non può essere prima dell\'emissione.'));
    return { ...f, status: 'pagata', paidOn: giorno };
  }
  if (nuovo === 'annullata') return { ...f, status: 'annullata', cancelledOn: giorno };
  return { ...f, status: 'inviata', paidOn: null }; // pagata → inviata
}

/* ───────────── Adattatore ───────────── */

const righeVerso = righe => righe.map(r => ({ descrizione: testo(r.desc), quantita: Number(r.qty), prezzo: Math.round(Number(r.price) * 100) / 100 }));
const EDITABILI = {
  stockist: x => ({ rivenditore_id: x.stockist }),
  termsDays: x => ({ giorni_pagamento: Number(x.termsDays) }),
  lines: x => ({ righe: righeVerso(x.lines) }),
  note: x => ({ nota: testo(x.note) || null }),
};
const DI_STATO = ['status', 'issued', 'paidOn', 'cancelledOn'];
const DERIVATI = ['number', 'to', 'due', 'total', 't'];

function corpoStato(prima, dopo) {
  const data = dopo.status === 'pagata' ? dopo.paidOn : dopo.status === 'annullata' ? dopo.cancelledOn : prima.status === 'bozza' ? dopo.issued : null;
  return { stato: dopo.status, ...(data ? { data } : {}) };
}

export const fatture = {
  chiave: 'invoices',
  gruppo: 'fatture',
  etichetta: t('fatture'),
  rileggi: [],
  async carica(api) {
    return ((await api(P)).fatture || []).map(fatturaDaServer);
  },
  // Nasce bozza; «Salva e segna inviata» chiede anche l'invio. Se l'invio non riesce la bozza resta, e lo si dice.
  async crea(x, { api, avviso }) {
    controlla(x);
    const stato = x.status ?? 'bozza';
    if (stato !== 'bozza' && stato !== 'inviata') throw new NonSupportato(t('Una fattura nuova nasce bozza o inviata.'));
    const { fattura } = await api(P, 'POST', Object.assign({}, ...Object.values(EDITABILI).map(f => f(x))));
    if (stato === 'inviata') {
      try { await api(`${P}/${seg(fattura.id)}/stato`, 'POST', { stato: 'inviata', ...(x.issued ? { data: x.issued } : {}) }); }
      catch (e) { avviso?.(t('La bozza è salvata, ma non è stata segnata inviata: {errore}', { errore: e.message }), true); }
    }
    return fattura.id;
  },
  // Prima i campi (solo nelle bozze), poi lo stato. Numero, scadenza, totale e destinatario li calcola il server.
  async aggiorna(prima, dopo, { api }) {
    const cambiati = campiCambiati(prima, dopo);
    if (cambiati.some(k => !(k in EDITABILI) && !DI_STATO.includes(k) && !DERIVATI.includes(k))) throw new NonSupportato(t('Questa modifica della fattura non si può salvare.'));
    const statoCambiato = dopo.status !== prima.status;
    if (!statoCambiato && cambiati.some(k => DI_STATO.includes(k))) throw new NonSupportato(t('Le date della fattura cambiano solo insieme al suo stato.'));
    if (statoCambiato) {
      const errore = transizioneFattura(prima.status, dopo.status);
      if (errore) throw new NonSupportato(errore);
    }
    const campi = cambiati.filter(k => k in EDITABILI);
    if (campi.length) {
      if (prima.status !== 'bozza') throw new NonSupportato(t('Solo una bozza si può modificare: questa fattura è già numerata.'));
      controlla(dopo);
      await api(`${P}/${seg(prima.id)}`, 'POST', Object.assign({}, ...campi.map(k => EDITABILI[k](dopo))));
    }
    if (statoCambiato) await api(`${P}/${seg(prima.id)}/stato`, 'POST', corpoStato(prima, dopo));
  },
  async elimina(x, { api }) {
    if (x.status !== 'bozza') throw new NonSupportato(t('Una fattura numerata non si cancella: annullala.'));
    await api(`${P}/${seg(x.id)}`, 'DELETE');
  },
};

/* ───────────── Demo ───────────── */

// Le fatture del database (fat_…) non restano mai nella demo.
export const soloDemo = (elenco = []) => elenco.filter(f => !String(f.id).startsWith('fat_'));

const ARTICOLI = [
  ['Gonne in lino, taglie assortite', 42.5], ['Camicie in popeline bianche', 31], ['Foulard di seta stampati', 18.9],
  ['Cinture in pelle intrecciata', 24], ['Maglioni in merino', 55], ['Borse a tracolla in tela', 38.5], ['Abiti midi a fiori', 64],
];
// [giorni fa dell'emissione, giorni di pagamento, stato, giorni fa del pagamento]
const PIANO_DEMO = [[52, 30, 'pagata', 30], [27, 14, 'pagata', 14], [36, 30, 'inviata'], [20, 14, 'inviata'], [6, 14, 'inviata'], [2, 30, 'inviata'], [0, 14, 'bozza']];

// Fatture dimostrative dai rivenditori della demo, fino a `ora` (orologio del pannello): sempre uguali, nel browser.
export function fattureDemo(rivenditori = [], ora) {
  if (!rivenditori.length) return [];
  const oggi = giornoDi(ora);
  const voci = PIANO_DEMO.map(([fa, termini, stato, pagataFa], i) => {
    const r = rivenditori[i % rivenditori.length];
    const lines = [0, 1].slice(0, 1 + (i % 2)).map(k => { const [desc, price] = ARTICOLI[(i + k * 3) % ARTICOLI.length]; return { desc, qty: 4 + ((i * 3 + k) % 9), price }; });
    const issued = stato === 'bozza' ? null : piuGiorni(oggi, -fa);
    return {
      id: `inv-demo-${i + 1}`, number: null, status: stato, stockist: r.id,
      to: { nome: r.name, referente: r.contact || null, email: null, partita_iva: null, indirizzo: null, citta: r.town || null, cap: null, paese: 'it' },
      termsDays: termini, issued, due: issued ? scadenzaDa(issued, termini) : null,
      paidOn: stato === 'pagata' ? piuGiorni(oggi, -pagataFa) : null, cancelledOn: null,
      lines, total: totaleRighe(lines), note: '', t: ora - fa * 86_400_000,
    };
  });
  // Numeri in ordine di emissione, per anno.
  const numerate = voci.filter(f => f.issued).sort((a, b) => a.issued.localeCompare(b.issued));
  const usate = [];
  for (const f of numerate) { f.number = prossimoNumero(usate, Number(f.issued.slice(0, 4))); usate.push(f); }
  return voci;
}
