// Orders › Returns come nel riferimento (ticket 11, passaggio C, 22/12/2026), senza DOM né rete
// (verifiche/moduli-resi-elenco.test.mjs). Lo usa il bundle degli ordini, riscritto con tools/bundle-t11.mjs (funzione
// `ne`, prima e dopo in tools/bundle-t11/resi.*.js), e la finestra «Avvia un reso» di azioni-ordine.js.
//
// - Motivi del reso come elenco fisso più «Altro» (proposta 35). Nel database il motivo resta un testo (`nota` del reso,
//   500 caratteri): un motivo dell'elenco si salva con la sua etichetta italiana, «Altro» con il testo libero. In lettura
//   un testo uguale a un'etichetta (italiana o inglese) è quel motivo; ogni altro testo, compresi i resi già salvati con
//   testo libero, è «Altro» con quel testo come dettaglio.
// - Riquadri: resi negli ultimi 30 giorni con la percentuale sugli ordini dello stesso periodo, rimborsato negli ultimi
//   30 giorni, motivo più frequente di sempre (proposte 30-32).
// - Elenco con filtro Aperti / Tutti, stato del reso con i nomi della board (proposta 39), pannello dei motivi con le
//   barre e il totale di sempre (36), dettaglio di un reso (38).
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-board.mjs. Le costanti si calcolano
// all'import: la lingua resta la stessa per tutta la visita.
import { t, tIn, data } from '../lingua/lingua.mjs';

const GIORNO = 864e5;
const soldi = v => Math.round((Number(v) || 0) * 100) / 100 || 0;

// `alias`: i motivi dei quattro resi di esempio del kit (dati demo, in inglese), letti come il motivo dell'elenco più
// vicino; il testo originale non si mostra, perché nella demo italiana resterebbe in inglese.
export const MOTIVI = [
  { id: 'taglia', chiave: 'Taglia sbagliata', alias: ['Ordered the wrong size'] },
  { id: 'difetto', chiave: 'Difettoso o danneggiato', alias: ['Glass jar cracked in transit', 'Wick tunnelled on first burn'] },
  { id: 'diverso', chiave: 'Diverso dalla foto o dalla descrizione' },
  { id: 'sbagliato', chiave: 'Arrivato l’articolo sbagliato' },
  { id: 'ripensato', chiave: 'Non piace più', alias: ['Scent too strong for a small room'] },
  { id: 'ritardo', chiave: 'Arrivato in ritardo' },
  { id: 'altro', chiave: 'Altro' },
].map(m => ({ ...m, etichetta: t(m.chiave) }));
const ALTRO = MOTIVI.find(m => m.id === 'altro');

const pulito = s => String(s ?? '').trim().replace(/\s+/g, ' ').replace(/[.!]+$/, '').toLowerCase();
// Testo → motivo dell'elenco (etichetta italiana o inglese, o un alias), oppure null.
const PER_TESTO = new Map(MOTIVI.flatMap(m => [m.chiave, tIn('en', m.chiave), ...(m.alias || [])].map(x => [pulito(x), m])));

// Motivo letto da un reso: {id, etichetta, dettaglio}. «dettaglio» è il testo libero di «Altro» (vuoto se non c'è).
export function motivoDi(testo) {
  const grezzo = String(testo ?? '').trim();
  const m = PER_TESTO.get(pulito(grezzo));
  if (m && m.id !== 'altro') return { id: m.id, etichetta: m.etichetta, dettaglio: '' };
  return { id: 'altro', etichetta: ALTRO.etichetta, dettaglio: m ? '' : grezzo };
}

// Testo da salvare per un motivo scelto nella finestra: l'etichetta italiana, o il testo libero per «Altro».
export function testoMotivo(id, libero = '') {
  const m = MOTIVI.find(x => x.id === id);
  if (!m) throw new Error(t('Scegli il motivo del reso.'));
  if (m.id !== 'altro') return m.chiave;
  const testo = String(libero ?? '').trim().slice(0, 500);
  if (!testo) throw new Error(t('Scrivi il motivo del reso.'));
  return testo;
}

// Stato del reso: le fasi della board dei resi (board-resi.mjs), con il tono della pillola.
const STATI = [
  { etichetta: t('Richiesto'), tono: 'warn', azione: t('Approva'), icona: 'check' },
  { etichetta: t('In viaggio'), tono: 'info', azione: t('Segna ricevuto'), icona: 'box' },
  { etichetta: t('Ricevuto'), tono: 'accent', azione: t('Rimborsa'), icona: 'cash' },
  { etichetta: t('Rimborsato'), tono: 'good', azione: '', icona: '' },
];
// Data piena (giorno, mese, anno), non relativa: nella demo i resi sono datati dopo l'orologio del pannello e la data
// relativa del kit li darebbe tutti «Oggi».
export const dataPiena = ts => (Number(ts) ? data(Number(ts), { day: 'numeric', month: 'long', year: 'numeric' }) : '—');

export const statoReso = step => STATI[Number.isInteger(step) ? step : 0] ?? STATI[0];
export const aperto = r => (Number(r?.step) || 0) < 3;

// Riquadri in testa. Gli ordini contano tutti i canali, cassa compresa (dal ticket 23 si rende anche al banco, stesso
// conto del server); un reso conta nel periodo dal giorno della richiesta, il rimborso dal giorno del rimborso (`refundT`, se c'è) o della richiesta.
export function riepilogoResi(resi = [], { ordini = [], ora = Date.now(), giorni = 30 } = {}) {
  const da = ora - giorni * GIORNO;
  const nelPeriodo = resi.filter(r => (Number(r.t) || 0) >= da);
  const ordiniPeriodo = ordini.filter(o => (Number(o.t) || 0) >= da).length;
  const rimborsato = soldi(resi.filter(r => r.step === 3 && (Number(r.refundT ?? r.t) || 0) >= da).reduce((s, r) => s + (Number(r.refund) || 0), 0));
  const elenco = motivi(resi);
  // Motivo più frequente: il primo dell'elenco fisso; «Altro» solo se non c'è nessun altro motivo.
  const top = elenco.voci.find(v => v.id !== 'altro') ?? elenco.voci[0] ?? null;
  return {
    resi: nelPeriodo.length,
    quota: ordiniPeriodo ? nelPeriodo.length / ordiniPeriodo : 0,
    rimborsato,
    aperti: resi.filter(aperto).length,
    top,
    totale: resi.length,
  };
}

// Pannello dei motivi: ogni motivo con almeno un reso, dal più frequente; a parità l'ordine dell'elenco fisso, «Altro» ultimo.
export function motivi(resi = []) {
  const conti = new Map(MOTIVI.map(m => [m.id, 0]));
  for (const r of resi) { const id = motivoDi(r.reason).id; conti.set(id, conti.get(id) + 1); }
  const posto = id => MOTIVI.findIndex(m => m.id === id);
  const voci = MOTIVI.map(m => ({ id: m.id, etichetta: m.etichetta, n: conti.get(m.id) }))
    .filter(v => v.n > 0)
    .sort((a, b) => b.n - a.n || posto(a.id) - posto(b.id));
  const massimo = Math.max(1, ...voci.map(v => v.n));
  return { voci: voci.map(v => ({ ...v, quota: v.n / massimo })), totale: resi.length };
}

export const FILTRI = [
  { id: 'tutti', etichetta: t('Tutti i resi') },
  { id: 'aperti', etichetta: t('Aperti') },
];
export const FILTRO_PREDEFINITO = 'tutti';

// Righe della tabella: dal più recente; con «aperti» solo quelli non ancora rimborsati.
export function elencoResi(resi = [], filtro = FILTRO_PREDEFINITO) {
  const righe = resi.filter(r => filtro !== 'aperti' || aperto(r)).slice().sort((a, b) => (Number(b.t) || 0) - (Number(a.t) || 0));
  return { righe, conteggi: { tutti: resi.length, aperti: resi.filter(aperto).length } };
}

// Stato vuoto, in tre casi: nessun reso, nessun reso aperto (gli altri sono rimborsati), filtro senza righe.
export function vuoto(resi = [], filtro = FILTRO_PREDEFINITO) {
  if (!resi.length) return { titolo: t('Ancora nessun reso'), testo: t('Quando un cliente rende un articolo, il reso compare qui con il motivo e il rimborso.'), avvia: true };
  if (filtro === 'aperti' && !resi.some(aperto)) return { titolo: t('Nessun reso aperto'), testo: t('Tutti i resi sono stati rimborsati.'), avvia: false };
  return { titolo: t('Nessun reso qui'), testo: t('Prova un altro filtro.'), avvia: false };
}

// Come è stata pagata una vendita della cassa (`method` scritto da ordini.mjs, metodoDa). Se non si sa non si indovina:
// chi è al banco deve ridare i soldi nel modo giusto. Il bundle usa le stesse due regole (tools/bundle-t23.mjs).
export const pagatoAlBanco = metodo => (/cash/i.test(metodo ?? '') ? 'contanti' : /card/i.test(metodo ?? '') ? 'carta' : null);

const MERCE = { rimetti: t('Rimessa in vendita'), scarta: t('Scartata') };

// Dettaglio di un reso (pannello laterale): ordine, cliente, articolo con quantità × prezzo e totale riga.
export function dettaglioReso(r, { ordini = [], clienti = [], prodotti = [] } = {}) {
  if (!r) return null;
  const o = ordini.find(x => String(x.id) === String(r.order)) ?? null;
  const c = o ? clienti.find(x => String(x.id) === String(o.customer)) ?? null : null;
  const p = prodotti.find(x => String(x.id) === String(r.pid)) ?? null;
  const riga = (o?.lines || []).find(l => String(l.pid) === String(r.pid));
  const quantita = Number(r.qty) || 0, step = Number(r.step) || 0;
  // Negli ordini del database vale quanto è stato pagato il pezzo, sconto e IVA compresi: è ciò che torna al cliente.
  const unitario = Number.isFinite(riga?.paid) && riga.qty > 0 ? riga.paid / riga.qty : riga?.price ?? (quantita ? (Number(r.refund) || 0) / quantita : 0);
  const prezzo = soldi(unitario);
  return {
    id: r.id,
    numero: String(r.id),
    ordine: o ? String(o.n || o.id) : String(r.order ?? ''),
    ordineId: o?.id ?? r.order ?? null,
    canale: o?.channel ?? null,
    quando: Number(r.t) || 0,
    rimborsatoIl: r.step === 3 ? Number(r.refundT ?? 0) || null : null,
    stato: statoReso(r.step),
    step,
    importo: soldi(r.refund),
    motivo: motivoDi(r.reason),
    // Vendita della cassa: niente viaggio, e il rimborso lo dà chi è al banco.
    cassa: o?.channel === 'shop',
    dove: o?.channel !== 'shop' ? TESTI.dove : { contanti: TESTI.doveContanti, carta: TESTI.doveLettore }[pagatoAlBanco(o.method)] ?? TESTI.doveCassa,
    // Assente nei resi di esempio ricevuti prima che la scelta esistesse: non si inventa.
    merce: step >= 2 && MERCE[r.dest] ? MERCE[r.dest] : null,
    articoli: [{ pid: r.pid, nome: p?.name || t('Prodotto'), quantita, prezzo, totale: soldi(quantita * unitario) }],
    cliente: c ? { id: c.id, nome: c.name, email: c.email || '', citta: c.city || '' } : null,
  };
}

// Testi della pagina (numeri e importi già formattati da chi chiama).
export const TESTI = {
  resi30: t('Resi, 30 giorni'),
  quota: percentuale => t('{percentuale} degli ordini', { percentuale }),
  rimborsato: t('Rimborsato'),
  aiClienti: t('tornato ai clienti in 30 giorni'),
  motivoTop: t('Motivo più frequente'),
  nessunMotivo: t('Nessun reso finora'),
  quanti: n => (n === 1 ? t('{n} reso', { n }) : t('{n} resi', { n })),
  titolo: t('Resi'),
  sottotitolo: t('Il rimborso torna sul pagamento originale'),
  ordine: t('Ordine'),
  cliente: t('Cliente'),
  motivo: t('Motivo'),
  stato: t('Stato'),
  data: t('Data del reso'),
  rimborso: t('Rimborso'),
  filtro: t('Mostra'),
  perche: t('Perché tornano indietro'),
  sempre: n => (n === 1 ? t('Da sempre · {n} reso', { n }) : t('Da sempre · {n} resi', { n })),
  avvia: t('Avvia un reso'),
  articoli: n => (n === 1 ? t('Articoli · {n} articolo', { n }) : t('Articoli · {n} articoli', { n })),
  pagamento: t('Rimborso e ordine'),
  apriOrdine: t('Apri l’ordine'),
  rimborsatoIl: t('Rimborsato il'),
  richiestoIl: t('Richiesto il'),
  dove: t('Torna sul pagamento originale'),
  doveContanti: t('Contanti dalla cassa'),
  doveLettore: t('Sulla carta, dal lettore della cassa'),
  doveCassa: t('Dalla cassa, come ha pagato il cliente'),
  merce: t('Merce'),
  apri: numero => t('Apri il reso {numero}', { numero }),
  reso: numero => t('Reso {numero}', { numero }),
  cadauno: prezzo => t('{prezzo} cadauno', { prezzo }),
  canale: t('Canale'),
  altro: t('Racconta il motivo'),
  scegli: t('Scegli il motivo'),
  chiudi: t('Chiudi'),
  senzaCliente: t('Cliente senza nome'),
};
