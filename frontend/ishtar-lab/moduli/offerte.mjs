// Conti di Sconti e Campagne (ticket 19, 23/12/2026): quanto ha portato e quanto è costato ogni codice, in che stato è,
// quanto rende una campagna legata a un codice. Nessun DOM: i componenti sono in moduli/offerte.js.
//
// Le vendite di un codice vengono dagli ordini del pannello (`code`, e `codes` se l'ordine ne ha più di uno) con la stessa
// regola di Vendite e Dashboard: valore dell'ordine meno i rimborsi, ordini rimborsati per intero esclusi. Gli utilizzi
// della tabella sono quelli di sempre, contati dal negozio: per questo colonne e riquadri scrivono il loro periodo.
import { t, data } from '../lingua/lingua.mjs';
import { ricavoOrdine, valoreOrdine } from './vendite.mjs';

const GIORNO = 864e5;
export const GIORNI = 120;
const cent = v => Math.round((Number(v) || 0) * 100);
const euro = c => Math.round(c) / 100;
const chiave = codice => String(codice ?? '').trim().toUpperCase();
const inizioGiorno = ms => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const breve = ms => data(ms, { day: 'numeric', month: 'short' }).replace('.', '');
/** Giorni di calendario da `ora` a `quando`: 0 oggi, negativi se è passato. */
export const giorniA = (quando, ora) => Math.round((inizioGiorno(quando) - inizioGiorno(ora)) / GIORNO);

// ─── Vendite con un codice ──────────────────────────────────────────────────────────────────────────────────────────
/** Codici di un ordine con quanto ha tolto ognuno: [{code, amount}]. */
export const codiciOrdine = o => (Array.isArray(o?.codes) && o.codes.length ? o.codes : o?.code ? [{ code: o.code, amount: o.discount }] : []);

/** Ordini con un codice fra `da` e `a` (compresi), senza quelli rimborsati per intero. */
function conCodice(stato, da, a) {
  const resi = stato?.returns || [];
  return (stato?.orders || []).flatMap(o => {
    if (!(o?.t >= da && o.t <= a)) return [];
    const codici = codiciOrdine(o);
    if (!codici.length) return [];
    const valore = cent(valoreOrdine(o)), ricavo = cent(ricavoOrdine(o, resi));
    return valore > 0 && ricavo === 0 ? [] : [{ codici, valore, ricavo, sconto: cent(o.discount) }];
  });
}

/**
 * Uso dei codici negli ultimi `giorni` fino a `ora`: {ordini, vendite, sconto, quota, da, perCodice}. Un ordine con più
 * codici conta una volta sola nei totali; fra i codici si divide in proporzione allo sconto di ognuno. `quota` è lo sconto
 * sul prezzo pieno di quegli ordini (null senza ordini); `da` è il primo giorno coperto se gli ordini partono dopo.
 */
export function usoCodici(stato = {}, ora, giorni = GIORNI) {
  const inizio = inizioGiorno(ora) - (giorni - 1) * GIORNO;
  const tot = { ordini: 0, vendite: 0, sconto: 0, pieno: 0 };
  const perCodice = new Map();
  for (const o of conCodice(stato, inizio, ora)) {
    tot.ordini += 1; tot.vendite += o.ricavo; tot.sconto += o.sconto; tot.pieno += o.valore + o.sconto;
    const somma = o.codici.reduce((s, c) => s + cent(c.amount), 0);
    for (const c of o.codici) {
      const x = perCodice.get(chiave(c.code)) ?? { ordini: 0, vendite: 0, sconto: 0 };
      x.ordini += 1;
      x.vendite += o.ricavo * (somma > 0 ? cent(c.amount) / somma : 1 / o.codici.length);
      x.sconto += cent(c.amount);
      perCodice.set(chiave(c.code), x);
    }
  }
  for (const x of perCodice.values()) { x.vendite = euro(x.vendite); x.sconto = euro(x.sconto); }
  const primo = (stato.orders || []).reduce((m, o) => (o?.t > 0 && o.t < m ? o.t : m), Infinity);
  return {
    ordini: tot.ordini, vendite: euro(tot.vendite), sconto: euro(tot.sconto), quota: tot.pieno > 0 ? tot.sconto / tot.pieno : null,
    da: Number.isFinite(primo) && primo > inizio + GIORNO ? primo : null, perCodice,
  };
}
export const usoDi = (uso, codice) => uso.perCodice.get(chiave(codice)) ?? { ordini: 0, vendite: 0, sconto: 0 };

// ─── Stato di un codice ─────────────────────────────────────────────────────────────────────────────────────────────
/**
 * attivo | programmato | pausa | finito | esaurito. Nei dati reali vale lo stato del server (`state`); quando manca (demo,
 * codice appena creato) si guardano date, limite e interruttore.
 */
export function faseCodice(c, ora) {
  const esaurito = c.limit > 0 && c.uses >= c.limit;
  const scaduto = Number.isFinite(c.ends) && c.ends < ora;
  if (scaduto) return 'finito';
  if (esaurito) return 'esaurito';
  if (c.state === 'terminato') return 'finito';
  if (!c.active) return 'pausa';
  return c.state === 'programmato' || (!c.state && c.starts > ora) ? 'programmato' : 'attivo';
}
const TONI_CODICE = { attivo: 'good', programmato: 'info', pausa: 'plain', finito: 'plain', esaurito: 'warn' };
export const statoCodice = (c, ora) => {
  const fase = faseCodice(c, ora);
  return { fase, tono: TONI_CODICE[fase], nome: TESTI.fasi[fase], data: TESTI.dataCodice(c, fase, ora) };
};
/** Un codice finito o esaurito non si riaccende: ne serve uno nuovo. */
export const codiceFinito = (c, ora) => ['finito', 'esaurito'].includes(faseCodice(c, ora));

// ─── Campagne ───────────────────────────────────────────────────────────────────────────────────────────────────────
// Offerta collegata alle campagne della demo: i dati di partenza del pannello non hanno codice, budget né durata.
const OFFERTE_DEMO = {
  m1: { code: 'AUTUMN15', budget: 950, giorni: 19 },
  m2: { code: 'SALTWATER10', budget: 620, giorni: 14 },
  m4: { budget: 400, giorni: 21 },
  m6: { code: 'SUMMERSALT', budget: 1100, giorni: 4 },
};
/** Codice, budget e fine di una campagna: i suoi, o quelli di partenza della demo per ciò che non è stato toccato. */
export function offertaDi(c, reale = false) {
  const demo = reale ? undefined : OFFERTE_DEMO[c?.id];
  const di = (campo, valore) => (c && campo in c ? c[campo] : valore) ?? null;
  return { code: di('code', demo?.code), budget: di('budget', demo?.budget), ends: di('ends', demo ? fineDopo(c.date, demo.giorni) : undefined) };
}

/** Per i filtri: attive (in invio, o inviate con l'offerta ancora aperta), in arrivo (bozze e programmate), finite. */
export function faseCampagna(c, ora, reale = false) {
  if (c.status === 'live') return 'attive';
  if (c.status !== 'sent') return 'arrivo';
  const { ends } = offertaDi(c, reale);
  return ends && ends > ora ? 'attive' : 'finite';
}
export const conteggiCampagne = (campagne = [], ora, reale = false) =>
  campagne.reduce((n, c) => { n.all += 1; n[faseCampagna(c, ora, reale)] += 1; return n; }, { all: 0, attive: 0, arrivo: 0, finite: 0 });

const partita = c => c.status === 'sent' || c.status === 'live';
/** Periodo in cui le vendite col codice si attribuiscono alla campagna: da quando parte alla fine dell'offerta (o a ora). */
const periodo = (c, ora, ends) => [c.date, Math.min(ora, ends ?? ora)];

/**
 * Quello che ha reso una campagna: {ordini, vendite, ritorno}. Vale l'incasso registrato con la campagna (demo); se non
 * c'è, le vendite col suo codice nel suo periodo (nei dati reali è l'unica fonte). null se non è partita o non si può
 * sapere: zero sarebbe falso. `ritorno` (vendite sul budget) solo con un budget.
 */
export function resaCampagna(c, stato = {}, ora, reale = false) {
  const { code, budget, ends } = offertaDi(c, reale);
  if (!partita(c) || c.date > ora || (!code && !(c.revenue > 0))) return null;
  const [da, a] = periodo(c, ora, ends);
  const x = c.revenue > 0 ? { ordini: Number(c.orders) || 0, vendite: c.revenue } : usoDi(usoCodici(entro(stato, da, a), a, 36500), code);
  return { ordini: x.ordini, vendite: x.vendite, ritorno: budget > 0 ? x.vendite / budget : null };
}
const entro = (stato, da, a) => ({ orders: (stato.orders || []).filter(o => o.t >= da && o.t <= a), returns: stato.returns });

/** Vendite col codice di più campagne: ogni ordine una volta sola, anche se due campagne usano lo stesso codice. */
export function venditeCampagne(campagne = [], stato = {}, ora, reale = true) {
  const periodi = campagne.filter(partita).map(c => ({ ...offertaDi(c, reale), c })).filter(x => x.code)
    .map(x => ({ codice: chiave(x.code), periodo: periodo(x.c, ora, x.ends) }));
  return euro((stato.orders || []).reduce((s, o) => (codiciOrdine(o).some(k => periodi.some(p => p.codice === chiave(k.code) && o.t >= p.periodo[0] && o.t <= p.periodo[1]))
    ? s + cent(ricavoOrdine(o, stato.returns || [])) : s), 0));
}

/** Una bozza vera non ha ancora un giorno d'invio: il server tiene solo quando è stata creata. */
export const senzaData = (c, reale = false) => reale && c.status === 'draft';

/** Avanzamento dell'offerta: {quota 0–1, date, testo}; null senza una fine. */
export function corsaCampagna(c, ora, reale = false) {
  const { ends } = offertaDi(c, reale);
  if (!ends) return null;
  if (senzaData(c, reale)) return { quota: 0, date: '', testo: ends > ora ? t('Fino al {data}', { data: breve(ends) }) : t('Offerta finita') };
  const durata = Math.max(1, ends - c.date);
  return { quota: Math.min(1, Math.max(0, (ora - c.date) / durata)), date: `${breve(c.date)} – ${breve(ends)}`, testo: TESTI.corsa(c, ends, ora) };
}

// ─── Campi nuovi delle finestre ─────────────────────────────────────────────────────────────────────────────────────
/** Fine dell'offerta: la sera dell'ultimo giorno, `giorni` dopo l'inizio. */
export const fineDopo = (inizio, giorni) => { const d = new Date(inizio); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + Number(giorni), 23, 59, 59).getTime(); };
/** Importo scritto a mano, con la virgola o il punto: undefined se vuoto, null se non vale. */
export function leggiImporto(testo) {
  const s = String(testo ?? '').trim().replace(/^€\s*|\s*€$/g, '');
  if (!s) return undefined;
  if (!/^\d+([.,]\d{1,2})?$/.test(s)) return null;
  const n = Number(s.replace(',', '.'));
  return n > 0 ? n : null;
}
export const DURATE = ['', '7', '14', '30', '90'];
/** Valore dello sconto: percentuali fino a 100, importi positivi. */
export const leggiValore = (tipo, testo) => { const n = tipo === 'shipping' ? 0 : leggiImporto(testo); return n === undefined || (tipo === 'percent' && n > 100) ? null : n; };

export const extraCodice = (x, ora) => ({
  ...(leggiImporto(x.minimo) ? { min: leggiImporto(x.minimo) } : {}), ...(x.durata ? { ends: fineDopo(ora, x.durata) } : {}),
  ...(String(x.nota ?? '').trim() ? { note: String(x.nota).trim() } : {}),
});
export const extraCampagna = (x, inizio) => ({
  code: x.codice || null, budget: leggiImporto(x.budget) ?? null, ends: x.durata ? fineDopo(inizio, x.durata) : null,
});
/** Una copia riparte con lo stesso codice e budget, e con la stessa durata dal nuovo inizio. */
export function copiaOfferta(c, inizio, reale = false) {
  const { code, budget, ends } = offertaDi(c, reale);
  return { code, budget, ends: ends ? fineDopo(inizio, Math.max(1, giorniA(ends, c.date))) : null };
}
/** Codici da proporre per una campagna: quelli attivi o che partiranno. */
export const codiciScelta = (sconti = [], ora) => sconti.filter(c => ['attivo', 'programmato'].includes(faseCodice(c, ora))).map(c => c.code);

// ─── Testi ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const inGiorni = n => (n === 1 ? t('Ancora 1 giorno') : t('Ancora {n} giorni', { n }));
export const TESTI = {
  // Riquadri e tabella dei codici.
  ordini: t('Ordini con un codice'), vendite: t('Vendite con un codice'), regalato: t('Sconto regalato'),
  periodo: da => (da ? t('dal {data}', { data: breve(da) }) : t('ultimi {n} giorni', { n: GIORNI })),
  dopoSconto: t('al netto dello sconto'),
  quota: p => (p ? t('{p} del prezzo pieno', { p }) : t('nessun ordine con un codice')),
  colonnaVendite: t('Vendite · {n} g', { n: GIORNI }), colonnaSconto: t('Sconto · {n} g', { n: GIORNI }), stato: t('Stato del codice'),
  conta: n => (n === 1 ? t('1 ordine') : t('{n} ordini', { n })),
  fasi: { attivo: t('Attivo'), programmato: t('Programmato'), pausa: t('In pausa'), finito: t('Terminato'), esaurito: t('Esaurito') },
  dataCodice: (c, fase, ora) => {
    if (fase === 'esaurito') return t('Limite di utilizzi raggiunto');
    if (fase === 'programmato' && c.starts > ora) return t('Inizio {data}', { data: breve(c.starts) });
    if (!Number.isFinite(c.ends)) return fase === 'finito' ? '' : t('Nessuna scadenza');
    if (fase === 'finito') return t('Scaduto · {data}', { data: breve(c.ends) });
    const n = giorniA(c.ends, ora);
    return n <= 0 ? t('Scade oggi') : `${t('Scadenza {data}', { data: breve(c.ends) })}${n < 14 ? ` · ${inGiorni(n).toLowerCase()}` : ''}`;
  },
  // Finestra «Nuovo codice».
  minimo: t('Ordine minimo in € (facoltativo)'), nessunMinimo: t('Nessun minimo'), importoSbagliato: t('Scrivi un importo sopra zero, per esempio 30 o 29,90.'),
  valoreSbagliato: tipo => (tipo === 'percent' ? t('Scrivi una percentuale fra 1 e 100.') : t('Scrivi un importo sopra zero, per esempio 30 o 29,90.')),
  durata: t('Durata'), durate: { '': t('Nessuna scadenza'), 7: t('1 settimana'), 14: t('2 settimane'), 30: t('30 giorni'), 90: t('90 giorni') },
  nota: t('Nota (facoltativa)'), notaEsempio: t('Per esempio: iscritti alla newsletter'),
  // Campagne.
  filtri: n => [
    { id: 'all', label: t('Tutte {n}', { n: n.all }) }, { id: 'attive', label: t('Attive {n}', { n: n.attive }) },
    { id: 'arrivo', label: t('In programma {n}', { n: n.arrivo }) }, { id: 'finite', label: t('Finite {n}', { n: n.finite }) },
  ],
  corsa: (c, ends, ora) => {
    if (!partita(c)) { const n = giorniA(ends, c.date); return n === 1 ? t('Durerà 1 giorno') : t('Durerà {n} giorni', { n }); }
    if (ends <= ora) return t('Offerta finita');
    const n = giorniA(ends, ora);
    return n <= 0 ? t('Finisce oggi') : inGiorni(n);
  },
  avanzamento: t('Avanzamento dell’offerta'),
  daDecidere: t('invio da decidere'),
  inviaSubito: n => (n === 1 ? t('Parte subito, per 1 persona.') : t('Parte subito, per {n} persone.', { n })),
  invii: n => (n === 1 ? t('1 invio · 90 giorni') : t('{n} invii · 90 giorni', { n })),
  budget: t('Budget'), ritorno: t('Ritorno'),
  codice: t('Codice sconto'), nessunCodice: t('Nessun codice'), budgetCampo: t('Budget in € (facoltativo)'), nessunBudget: t('Nessun budget'), durataOfferta: t('Durata dell’offerta'),
  termina: t('Termina ora'), terminaTitolo: nome => t('Terminare «{nome}» adesso?', { nome }),
  terminaTesto: (code, attivo) => (code && attivo ? t('L’offerta risulta finita da ora. Il codice {codice} resta attivo: per fermarlo mettilo in pausa da Sconti.', { codice: code }) : t('L’offerta risulta finita da ora.')),
  terminata: nome => t('«{nome}» è terminata', { nome }),
  // Indicatori di Marketing nei dati reali.
  apertureNo: t('aperture non misurate'), iscritti: (n, tot) => t('{n} su {totale} clienti', { n, totale: tot }),
};
