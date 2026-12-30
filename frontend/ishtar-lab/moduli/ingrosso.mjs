// Ingrosso del pannello (stato.stockists e stato.deals) ↔ API /admin/ingrosso (rivenditori e trattative).
// Forme del pannello: stockist {id, name, town, contact, since, terms, tint}; deal {id, stockist, stage, title, units, value, t}.
// La bacheca del pannello ha quattro colonne fisse (Enquiry, Samples sent, Ordered, Shipped), le API cinque fasi
// (richiesta, trattativa, campione, accordo, perso): si legano solo le fasi con lo stesso significato.
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-dati.mjs.
import { ms, campiCambiati, NonSupportato } from './motore.mjs';
import { t } from '../lingua/lingua.mjs';

const enc = encodeURIComponent;
const testo = v => String(v ?? '').trim();

// Colonna del pannello → fase delle API. «Shipped» (3) non ha una fase: la spedizione si segue nell'ordine.
export const FASE_DA_STAGE = ['richiesta', 'campione', 'accordo'];
// Fase delle API → colonna. «trattativa» resta in Enquiry (non ci sono ancora campioni); «perso» non ha colonna
// e la trattativa non si mostra nella bacheca.
export const STAGE_DA_FASE = { richiesta: 0, trattativa: 0, campione: 1, accordo: 2 };

export function faseDi(stage) {
  if (stage === 3) throw new NonSupportato(t('Nei dati reali non c\'è la fase «Shipped»: le trattative arrivano fino a «Ordered» (accordo), la spedizione si segue nell\'ordine.'));
  const fase = FASE_DA_STAGE[stage];
  if (!fase) throw new NonSupportato(t('Questa fase della trattativa non esiste nei dati reali.'));
  return fase;
}

// Colore del monogramma (il pannello ne ha sei): stabile per id, non è un dato del rivenditore.
export const tinta = id => { let n = 0; for (const c of String(id)) n = (n * 31 + c.charCodeAt(0)) >>> 0; return (n % 6) + 1; };

export const rivenditoreDaServer = r => ({
  id: r.id,
  name: r.nome,
  town: r.citta || '',
  contact: r.referente || r.email || '',
  since: ms(r.created_at) ?? Date.now(),
  terms: r.pagamento || '',
  tint: tinta(r.id),
});

// Campi del pannello salvabili → campi delle API (il nome è sempre obbligatorio nel corpo).
const CAMPI_RIVENDITORE = { town: 'citta', contact: 'referente', terms: 'pagamento' };
const DERIVATI_RIVENDITORE = ['since', 'tint'];

export const rivenditoreVersoServer = x => ({
  nome: testo(x.name),
  ...Object.fromEntries(Object.entries(CAMPI_RIVENDITORE).map(([k, campo]) => [campo, testo(x[k])])),
});

export const trattativaDaServer = x => ({
  id: x.id,
  stockist: x.rivenditore?.id,
  stage: STAGE_DA_FASE[x.fase],
  title: x.titolo,
  units: 0,               // le API non registrano le unità
  value: Number(x.valore_stimato) || 0,
  t: ms(x.creata_il) ?? Date.now(),
});

const valore = v => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : null);

export const rivenditori = {
  chiave: 'stockists',
  gruppo: 'ingrosso',
  etichetta: t('rivenditori'),
  derivati: DERIVATI_RIVENDITORE,
  async carica(api) {
    // Tutti i rivenditori: ogni trattativa del pannello deve ritrovare il suo (la pagina ne legge il nome).
    const tutti = [];
    for (let salto = 0; ; salto += 500) {
      const d = await api(`/api/m/ingrosso/rivenditori?limit=500&offset=${salto}`);
      const parte = d.rivenditori || [];
      tutti.push(...parte);
      if (!parte.length || tutti.length >= (d.conteggio ?? tutti.length)) break;
    }
    return tutti.map(rivenditoreDaServer);
  },
  async crea(x, { api }) {
    return (await api('/api/m/ingrosso/rivenditori', 'POST', rivenditoreVersoServer(x))).rivenditore.id;
  },
  async aggiorna(prima, dopo, { api }) {
    const cambiati = campiCambiati(prima, dopo);
    const s = rivenditoreVersoServer(dopo);
    const corpo = {};
    for (const [k, campo] of Object.entries(CAMPI_RIVENDITORE)) if (cambiati.includes(k)) corpo[campo] = s[campo];
    if (!cambiati.includes('name') && !Object.keys(corpo).length) {
      if (cambiati.some(k => !DERIVATI_RIVENDITORE.includes(k))) throw new NonSupportato(t('Questa modifica del rivenditore non si può salvare nei dati reali.'));
      return;
    }
    await api(`/api/m/ingrosso/rivenditori/${enc(prima.id)}`, 'POST', { nome: s.nome, ...corpo });
  },
  // Le API rifiutano l'eliminazione di un rivenditore che ha trattative.
  async elimina(x, { api }) {
    await api(`/api/m/ingrosso/rivenditori/${enc(x.id)}`, 'DELETE');
  },
};

export const trattative = {
  chiave: 'deals',
  gruppo: 'ingrosso',
  etichetta: t('trattative all\'ingrosso'),
  derivati: ['t'],
  // Dopo una scrittura si rilegge anche l'elenco dei rivenditori, così ogni trattativa ritrova il suo.
  rileggi: ['stockists'],
  async carica(api) {
    const d = await api('/api/m/ingrosso/trattative');
    return (d.trattative || []).filter(x => x.fase in STAGE_DA_FASE && x.rivenditore?.id).map(trattativaDaServer);
  },
  async crea(x, { api }) {
    const corpo = { titolo: testo(x.title), rivenditore_id: x.stockist, valore_stimato: valore(x.value), fase: faseDi(x.stage ?? 0) };
    return (await api('/api/m/ingrosso/trattative', 'POST', corpo)).trattativa.id;
  },
  async aggiorna(prima, dopo, { api }) {
    const cambiati = campiCambiati(prima, dopo);
    const corpo = {};
    if (cambiati.includes('title')) corpo.titolo = testo(dopo.title);
    if (cambiati.includes('value')) corpo.valore_stimato = valore(dopo.value);
    if (cambiati.includes('stockist')) corpo.rivenditore_id = dopo.stockist;
    const sposta = cambiati.includes('stage');
    if (!sposta && !Object.keys(corpo).length) {
      // «t» lo cambia la pagina quando sposta una carta: si rilegge dal server. Le unità non hanno un campo nelle API.
      if (cambiati.includes('units')) throw new NonSupportato(t('Le unità delle trattative non si salvano nei dati reali.'));
      if (cambiati.some(k => k !== 't')) throw new NonSupportato(t('Questa modifica della trattativa non si può salvare nei dati reali.'));
      return;
    }
    const fase = sposta ? faseDi(dopo.stage) : null;
    if (Object.keys(corpo).length) await api(`/api/m/ingrosso/trattative/${enc(prima.id)}`, 'POST', corpo);
    if (sposta) await api(`/api/m/ingrosso/trattative/${enc(prima.id)}/sposta`, 'POST', { fase });
  },
  async elimina(x, { api }) {
    await api(`/api/m/ingrosso/trattative/${enc(x.id)}`, 'DELETE');
  },
};
