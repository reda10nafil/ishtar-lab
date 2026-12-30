// Registro delle spese (stato.expenses) del pannello ↔ API /admin/spese.
// Forma nel pannello: {id, date:"AAAA-MM-GG", supplier, category, amount, vat|null, receipt, file|null, note, t}
// Gli importi sono in euro, IVA inclusa; la data è il giorno del calendario del negozio. `receipt` è il segno
// «c'è / non c'è»; `file` ({name, type, size}) c'è solo se la ricevuta è allegata (T23): si allega e si toglie con la sua
// rotta (ricevute.js), mai con le differenze dello stato. Nella demo le spese restano nel browser (speseDemo).
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-conti.mjs. Gli id delle categorie
// non cambiano, solo il nome mostrato.
import { ms, campiCambiati, NonSupportato } from './motore.mjs';
import { t } from '../lingua/lingua.mjs';
import { partiNelFuso, istante, chiaveGiorno } from './fuso.mjs';

const P = '/api/m/spese';
const seg = id => encodeURIComponent(String(id));
const testo = v => String(v ?? '').trim();

// Categorie da negozio di moda (stesse del server, lib/regole.ts). L'ordine è quello dei menu.
export const CATEGORIE_SPESA = [
  { id: 'merce', nome: t('Merce da rivendere') },
  { id: 'affitto', nome: t('Affitto') },
  { id: 'personale', nome: t('Personale') },
  { id: 'spedizioni', nome: t('Spedizioni') },
  { id: 'imballaggi', nome: t('Imballaggi') },
  { id: 'pubblicita', nome: t('Pubblicità') },
  { id: 'software', nome: t('Software') },
  { id: 'commissioni', nome: t('Banca e pagamenti') },
  { id: 'utenze', nome: t('Utenze') },
  { id: 'consulenze', nome: t('Consulenze') },
  { id: 'altro', nome: t('Altro') },
];
const CATEGORIE = new Set(CATEGORIE_SPESA.map(c => c.id));
export const nomeCategoria = id => CATEGORIE_SPESA.find(c => c.id === id)?.nome ?? t('Altro');

// Colore di ogni categoria nei grafici e nel pallino del registro: fisso per categoria, mai per posizione, così un
// filtro non ridipinge le altre. Tre tinte dei canali (le uniche del tema per serie, provate col validatore della
// skill dataviz il 22/12) alle tre spese più grandi di un negozio; le altre neutre, riconoscibili dal nome scritto.
// I colori di stato (--good, --warn, --bad) restano riservati agli stati.
const COLORI = { merce: 'var(--ch-online)', affitto: 'var(--ch-shop)', personale: 'var(--ch-wholesale)' };
export const coloreCategoria = id => COLORI[id] ?? 'var(--muted)';

const due = v => Math.round(Number(v) * 100) / 100;
const giornoVero = testoData => {
  const [an, m, g] = testoData.split('-').map(Number);
  const d = new Date(Date.UTC(an, m - 1, g));
  return d.getUTCFullYear() === an && d.getUTCMonth() === m - 1 && d.getUTCDate() === g;
};
const dueDecimali = v => Number.isFinite(Number(v)) && Math.abs(Math.round(Number(v) * 100) - Number(v) * 100) < 1e-6;

export const spesaDaServer = s => ({
  id: s.id,
  date: testo(s.data),
  supplier: testo(s.fornitore),
  category: CATEGORIE.has(s.categoria) ? s.categoria : 'altro',
  amount: due(s.importo) || 0,
  vat: s.iva == null ? null : due(s.iva),
  receipt: Boolean(s.ricevuta),
  file: s.file ? { name: testo(s.file.nome), type: testo(s.file.tipo), size: Number(s.file.byte) || 0 } : null,
  note: testo(s.nota),
  t: ms(s.creata_il) ?? 0,
});

// Gli stessi controlli del server, prima della chiamata: un errore resta nella lingua del pannello e la pagina torna com'era.
// erroreSpesa serve anche al modulo della pagina Finance, prima di chiudere la finestra.
export function erroreSpesa(x) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(testo(x.date)) || !giornoVero(testo(x.date))) return t('Scrivi la data della spesa.');
  if (!testo(x.supplier)) return t('Scrivi il fornitore.');
  if (testo(x.supplier).length > 120) return t('Il nome del fornitore è troppo lungo.');
  if (!CATEGORIE.has(x.category)) return t('Scegli una categoria della spesa.');
  if (!(Number(x.amount) > 0) || !dueDecimali(x.amount) || Number(x.amount) > 10_000_000) return t('L\'importo deve essere più di zero, con al massimo due decimali.');
  if (x.vat != null && x.vat !== '' && (!(Number(x.vat) >= 0) || !dueDecimali(x.vat) || Number(x.vat) > Number(x.amount))) return t('L\'IVA non può superare l\'importo.');
  if (testo(x.note).length > 500) return t('La nota può avere al massimo 500 caratteri.');
  return '';
}
function controlla(x) {
  const errore = erroreSpesa(x);
  if (errore) throw new NonSupportato(errore);
}

const ivaVerso = v => (v == null || v === '' ? null : due(v));
const CAMPI = {
  date: x => ({ data: testo(x.date) }),
  supplier: x => ({ fornitore: testo(x.supplier) }),
  category: x => ({ categoria: x.category }),
  amount: x => ({ importo: due(x.amount) }),
  vat: x => ({ iva: ivaVerso(x.vat) }),
  receipt: x => ({ ricevuta: Boolean(x.receipt) }),
  note: x => ({ nota: testo(x.note) || null }),
};

export const spese = {
  chiave: 'expenses',
  gruppo: 'spese',
  etichetta: t('spese'),
  rileggi: [],
  async carica(api) {
    return ((await api(P)).spese || []).map(spesaDaServer);
  },
  async crea(x, { api }) {
    controlla(x);
    // L'id del database: senza, una spesa tolta o corretta prima della rilettura sembrava un'altra, e l'eliminazione si perdeva.
    return (await api(P, 'POST', Object.assign({}, ...Object.values(CAMPI).map(f => f(x))))).spesa?.id;
  },
  // Solo i campi cambiati; id e data di registrazione non si toccano.
  async aggiorna(prima, dopo, { api }) {
    const cambiati = campiCambiati(prima, dopo);
    if (cambiati.some(k => !(k in CAMPI))) throw new NonSupportato(t('Questa modifica della spesa non si può salvare.'));
    if (!cambiati.length) return;
    controlla(dopo);
    await api(`${P}/${seg(prima.id)}`, 'POST', Object.assign({}, ...cambiati.map(k => CAMPI[k](dopo))));
  },
  async elimina(x, { api }) {
    await api(`${P}/${seg(x.id)}`, 'DELETE');
  },
};

/* ───────────── Filtri (pagina Finance › Spese) ───────────── */

export function filtraSpese(elenco = [], { categoria = '', senzaRicevuta = false, testo: cerca = '' } = {}) {
  const q = testo(cerca).toLowerCase();
  return elenco
    .filter(s => (!categoria || s.category === categoria) && (!senzaRicevuta || !s.receipt) && (!q || testo(s.supplier).toLowerCase().includes(q)))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || (b.t || 0) - (a.t || 0));
}

/* ───────────── Demo ───────────── */


// Spese dimostrative degli ultimi quattro mesi fino a `ora` (orologio del pannello): ricorrenti a inizio mese e
// acquisti sparsi, sempre uguali. Restano nel browser e non arrivano mai al database.
export function speseDemo(ora) {
  const oggi = partiNelFuso(ora); // calendario del negozio (ticket 07, UX-06)
  const voci = [];
  const RICORRENTI = [
    [1, 'Affitto negozio', 'affitto', 950, true],
    [3, 'Programma di cassa', 'software', 29, true],
    [5, 'Luce e internet', 'utenze', 118.4, true],
    [10, 'Commercialista', 'consulenze', 180, false],
    [27, 'Stipendio commessa', 'personale', 1450, true],
  ];
  const SPARSE = [
    [4, 'Tessuti e accessori', 'merce', 640.5, true],
    [8, 'Corriere espresso', 'spedizioni', 86.2, true],
    [12, 'Scatole e carta velina', 'imballaggi', 74.9, false],
    [15, 'Pubblicità sui social', 'pubblicita', 120, true],
    [19, 'Grossista borse', 'merce', 1210, true],
    [22, 'Commissioni POS', 'commissioni', 23.75, false],
  ];
  for (let indietro = 3; indietro >= 0; indietro--) {
    const anno = oggi.anno, mese = oggi.mese - indietro;
    for (const [g, fornitore, categoria, importo, ricevuta] of [...RICORRENTI, ...SPARSE].sort((a, b) => a[0] - b[0])) {
      const d = istante({ anno, mese, giorno: g });
      if (d > ora) continue;
      const n = voci.length + 1;
      voci.push({
        id: `exp-demo-${n}`, date: chiaveGiorno(d), supplier: fornitore, category: categoria,
        // Piccole variazioni fisse fra un mese e l'altro, perché il grafico non sia piatto.
        amount: due(importo * (1 + ((n * 7) % 5 - 2) / 40)), vat: null, receipt: ricevuta, file: null, note: '', t: d,
      });
    }
  }
  return voci;
}
