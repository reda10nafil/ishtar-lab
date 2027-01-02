// Segmenti dei clienti come nel riferimento, senza DOM (verifiche/moduli-clienti-valore.test.mjs).
//
// Fase 4 (21/12/2026, Decisioni, domanda 3): ogni cliente sta in un solo gruppo, con la precedenza
// Ingrosso → VIP → Nuovi → A rischio → Abituali; i gruppi sommano «Tutti». Soglia VIP predefinita 500 €, a rischio
// dopo 45 giorni; le soglie le sceglie chi usa il pannello e restano nel browser (chiave CHIAVE_SOGLIE).
// - Ingrosso: rivenditore (campo `stockist` della demo, oppure etichetta Stockist/Wholesale/Rivenditore dei dati reali).
// - VIP: spesa ≥ soglia (la stessa cifra della colonna Spent, domanda 4), anche se non ordina da tempo.
// - Nuovi: cliente da 30 giorni o meno, oppure nessun ordine ancora.
// - A rischio: ultimo ordine con data da `giorni` giorni o più.
// - Abituali: tutti gli altri. Chi ha solo ordini precedenti senza data resta qui con «ultimo ordine non registrato»
//   (domanda 5): non diventa a rischio da solo.
// Ordini e spesa vengono dalla funzione del pannello (ot del kit) che usa la tabella People, così chip, colonna e
// schede non si contraddicono. L'ultimo ordine è la data più alta tra gli ordini del cliente.
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-clienti.mjs; importi con soldi().
import { riceveCampagne } from './consensi.mjs';
import { t, soldi } from '../lingua/lingua.mjs';

export const CHIAVE_SOGLIE = 'ishtar:soglie-clienti';
export const SOGLIE_PREDEFINITE = Object.freeze({ vip: 500, giorni: 45 });
export const OPZIONI_VIP = [200, 300, 500, 900];
export const OPZIONI_GIORNI = [30, 45, 60, 90];
export const GIORNI_NUOVI = 30;
const GIORNO = 864e5;

const euro = v => soldi(v, { decimali: 0 });
// Ordine delle schede come nel riferimento (VIP, Regular, New, At risk, Wholesale); la precedenza è in classifica().
// titolo: chip e schede (plurale); etichetta: pillola della riga e della scheda del cliente (singolare).
// tono: classe pill--<tono> del pannello; colore: --sc della scheda (stessa famiglia di colori della pillola).
export const SEGMENTI = [
  { id: 'vip', titolo: t('VIP'), etichetta: t('VIP'), tono: 'accent', punto: true, colore: 'var(--sig)', icona: 'star',
    regola: s => t('Spesa da {soglia} in su', { soglia: euro(s.vip) }) },
  { id: 'abituali', titolo: t('Abituali'), etichetta: t('Abituale'), tono: 'info', punto: true, colore: 'var(--info)', icona: 'heart',
    regola: s => t('Ordine negli ultimi {giorni} giorni', { giorni: s.giorni }) },
  { id: 'nuovi', titolo: t('Nuovi'), etichetta: t('Nuovo'), tono: 'good', punto: true, colore: 'var(--good)', icona: 'sparkle',
    regola: () => t('Cliente da {giorni} giorni o meno, o senza ordini', { giorni: GIORNI_NUOVI }) },
  { id: 'rischio', titolo: t('A rischio'), etichetta: t('A rischio'), tono: 'warn', punto: true, colore: 'var(--warn)', icona: 'hourglass',
    regola: s => t('Nessun ordine da {giorni} giorni o più', { giorni: s.giorni }) },
  { id: 'ingrosso', titolo: t('Ingrosso'), etichetta: t('Ingrosso'), tono: 'plain', punto: false, colore: 'var(--muted)', icona: 'store',
    regola: () => t('Rivenditori e conti dei negozi') },
];
export const SEGMENTO = Object.fromEntries(SEGMENTI.map(s => [s.id, s]));

export const FASCE = [
  { id: '30', etichetta: t('Fino a 30 g'), fino: 30 },
  { id: '60', etichetta: t('31–60 g'), fino: 60 },
  { id: '90', etichetta: t('61–90 g'), fino: 90 },
  { id: 'oltre', etichetta: t('Oltre 90 g'), fino: Infinity },
];
// Ordini precedenti al periodo registrato (priorOrders) senza data: una fascia a parte, solo se ce ne sono.
const FASCIA_IGNOTA = { id: 'ignota', etichetta: t('Data non registrata') };

export function leggiSoglie(testo) {
  let v = {};
  try { v = JSON.parse(testo ?? '{}') ?? {}; } catch { v = {}; }
  return {
    vip: OPZIONI_VIP.includes(v.vip) ? v.vip : SOGLIE_PREDEFINITE.vip,
    giorni: OPZIONI_GIORNI.includes(v.giorni) ? v.giorni : SOGLIE_PREDEFINITE.giorni,
  };
}

// Stessa regola di versoServer in clienti.mjs: nei dati reali il rivenditore è l'etichetta «Stockist».
const ETICHETTA_RIVENDITORE = /^(stockist|wholesale|rivenditore)$/i;
export const èRivenditore = c => !!c?.stockist || (Array.isArray(c?.tags) && c.tags.some(x => ETICHETTA_RIVENDITORE.test(String(x).trim())));

// statistiche(c) → {orders, spent}: la funzione del pannello (ot del kit), così i numeri coincidono con People.
export function righeClienti(clienti = [], ordini = [], statistiche) {
  const date = new Map();
  for (const o of ordini) {
    const ts = Number(o?.t);
    if (!o?.customer || !Number.isFinite(ts)) continue;
    const d = date.get(o.customer) ?? { primo: ts, ultimo: ts, n: 0 };
    date.set(o.customer, { primo: Math.min(d.primo, ts), ultimo: Math.max(d.ultimo, ts), n: d.n + 1 });
  }
  return clienti.filter(Boolean).map(c => {
    const s = statistiche(c) || {};
    const d = date.get(c.id);
    const dal = Number(c.since);
    return {
      id: c.id,
      nome: c.name || c.email || t('Cliente senza nome'),
      email: c.email || '',
      consenso: riceveCampagne(c),
      rivenditore: èRivenditore(c),
      ordini: Number(s.orders) || 0,
      speso: Math.round((Number(s.spent) || 0) * 100) / 100,
      ultimo: d?.ultimo ?? null,
      primo: d?.primo ?? null,
      datati: d?.n ?? 0,
      precedenti: Number(c.priorOrders) || 0,
      dal: Number.isFinite(dal) ? dal : null,
    };
  });
}

export const giorniDa = (ts, ora) => (ts == null ? null : Math.floor((ora - ts) / GIORNO));

export function classifica(r, ora, soglie = SOGLIE_PREDEFINITE) {
  if (r.rivenditore) return 'ingrosso';
  if (r.speso >= soglie.vip) return 'vip';
  if (!r.ordini || (r.dal != null && ora - r.dal <= GIORNI_NUOVI * GIORNO)) return 'nuovi';
  const giorni = giorniDa(r.ultimo, ora);
  if (giorni != null && giorni >= soglie.giorni) return 'rischio';
  return 'abituali';
}

// id del cliente → id del segmento, per People (chip, colonna) e per la scheda del cliente.
export function segmentiPerId(righe = [], ora, soglie = SOGLIE_PREDEFINITE) {
  return new Map(righe.map(r => [r.id, classifica(r, ora, soglie)]));
}

const quota = (parte, tutto) => (tutto > 0 ? Math.round((parte / tutto) * 1000) / 1000 : 0);
const somma = (lista, f) => Math.round(lista.reduce((s, x) => s + f(x), 0) * 100) / 100;

function fasceDi(conOrdini, ora) {
  const giorni = conOrdini.map(r => giorniDa(r.ultimo, ora));
  const fasce = FASCE.map((f, i) => {
    const da = i ? FASCE[i - 1].fino : -Infinity;
    return { id: f.id, etichetta: f.etichetta, conteggio: giorni.filter(g => g != null && g > da && g <= f.fino).length };
  });
  const ignote = giorni.filter(g => g == null).length;
  return ignote ? [...fasce, { ...FASCIA_IGNOTA, conteggio: ignote }] : fasce;
}

// Membri di un gruppo, dalla spesa più alta; per ognuno i giorni dall'ultimo ordine (null: non registrato).
const membro = (r, ora) => ({ id: r.id, nome: r.nome, email: r.email, consenso: r.consenso, ordini: r.ordini, speso: r.speso, ultimo: r.ultimo, giorni: giorniDa(r.ultimo, ora) });

export function quadroClienti(righe = [], { ora = Date.now(), soglie = SOGLIE_PREDEFINITE } = {}) {
  const spesaTotale = somma(righe, r => r.speso);
  const per = new Map(SEGMENTI.map(s => [s.id, []]));
  for (const r of righe) per.get(classifica(r, ora, soglie)).push(r);
  const segmenti = SEGMENTI.map(s => {
    const dentro = [...per.get(s.id)].sort((a, b) => b.speso - a.speso || a.nome.localeCompare(b.nome));
    const speso = somma(dentro, r => r.speso);
    return {
      id: s.id, titolo: s.titolo, etichetta: s.etichetta, tono: s.tono, punto: s.punto, colore: s.colore, icona: s.icona,
      regola: s.regola(soglie), conteggio: dentro.length, speso, quota: quota(speso, spesaTotale),
      quotaPersone: quota(dentro.length, righe.length), membri: dentro.map(r => membro(r, ora)),
    };
  });
  const rischio = segmenti.find(s => s.id === 'rischio');
  return {
    totale: righe.length,
    spesaTotale,
    soglie,
    segmenti,
    rischio: { conteggio: rischio.conteggio, speso: rischio.speso, quota: rischio.quota },
    fasce: fasceDi(righe.filter(r => r.ordini > 0 && !r.rivenditore), ora),
  };
}

// Destinatari di «Scrivi al gruppo»: solo chi ha dato il consenso alle email e ha un indirizzo (nessun invio dal
// pannello: l'indirizzo va in una bozza del programma di posta). Indirizzi senza doppioni, in ordine.
export function destinatari(membri = []) {
  const visti = new Set();
  const con = [];
  for (const m of membri) {
    const email = String(m.email ?? '').trim();
    if (!m.consenso || !/^[^\s@<>,;]+@[^\s@<>,;]+$/.test(email) || visti.has(email.toLowerCase())) continue;
    visti.add(email.toLowerCase());
    con.push(email);
  }
  return { indirizzi: con, esclusi: membri.length - con.length };
}

// Bozza per il programma di posta: indirizzi in copia nascosta (nessuno vede gli altri). Oltre `massimo` caratteri
// alcuni programmi tagliano il collegamento: allora null, e il pannello offre di copiare gli indirizzi.
export function collegamentoBozza({ indirizzi = [], oggetto = '', testo = '' }, massimo = 1900) {
  if (!indirizzi.length) return null;
  const parti = [`bcc=${indirizzi.map(encodeURIComponent).join(',')}`];
  if (oggetto.trim()) parti.push(`subject=${encodeURIComponent(oggetto.trim())}`);
  if (testo.trim()) parti.push(`body=${encodeURIComponent(testo.trim())}`);
  const url = `mailto:?${parti.join('&')}`;
  return url.length <= massimo ? url : null;
}

// Avviso quando il database ha più clienti di quelli letti (oggi `tutte=1` li legge tutti: l'avviso è una guardia).
export function avvisoCarico(carico) {
  if (!carico || !(carico.totale > carico.caricati)) return '';
  return t('Mostrati {caricati} clienti su {totale}: i gruppi e i conteggi contano solo questi.', carico);
}
