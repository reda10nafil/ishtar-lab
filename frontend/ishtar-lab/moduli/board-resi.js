// Board dei resi nella pagina Ordini › Returns del pannello originale: Richiesti → In viaggio → Ricevuti → Rimborsati.
//
// Selettore «Elenco / Board» e board al posto dell'elenco (vista-board.js). Ogni passo avanti usa la funzione della
// pagina Resi originale (pulsanti Approve / Mark received / Refund, esportata dal bundle principale): stessa conferma
// dell'importo al rimborso, stesse scorte al ricevimento, stesso ordine segnato rimborsato. Nei dati reali le fasi le
// salva l'adattatore dei resi (ordini.mjs → /admin/ordini/resi/:id/approva|ricevi|rimborsa); un rifiuto del server
// riporta la scheda al suo posto. Dal menu della scheda un reso non ancora ricevuto si annulla (→ /annulla).
import { wt as stato, it as cambia } from '../assets/kit-BLRx7j0_.js';
import { conferma, h, soldi, ICONE, oraPannello } from './board.js';
import { installaVistaBoard } from './vista-board.js';
import { COLONNE_RESI, colonneResi, mossaReso, annullabile } from './board-resi.mjs';
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-board.mjs.
import { t } from '../lingua/lingua.mjs';

const BUNDLE_PRINCIPALE = '/ishtar-lab/assets/index-Bjs79DLG.js';
const paginaResi = () => /^#\/orders\/returns(\/|$)/.test(location.hash);
const resoDi = id => (stato.returns || []).find(r => String(r.id) === String(id));
const PILLOLA = [
  `<span class="pill pill--warn">${t('Da approvare')}</span>`,
  `<span class="pill pill--info">${t('Pacco in arrivo')}</span>`,
  `<span class="pill pill--warn">${t('Da rimborsare')}</span>`,
  `<span class="pill pill--good">${t('Rimborsato')}</span>`,
];

// Il bundle principale è già caricato dalla pagina: l'import dinamico restituisce lo stesso modulo, senza rieseguirlo.
let avanzaOriginale = null;
async function funzioneAvanza() {
  if (!avanzaOriginale) avanzaOriginale = import(BUNDLE_PRINCIPALE).then(m => (typeof m.a === 'function' ? m.a : null)).catch(() => null);
  return avanzaOriginale;
}

function corpoScheda(sc) {
  const passo = COLONNE_RESI.findIndex(c => c.id === sc.colonna);
  const avanti = sc.azione
    ? `<button type="button" class="ibtn ibtn--sm ibtn--flat" data-avanti aria-label="${h(sc.azione)}" title="${h(sc.azione)}">${ICONE.avanti}</button>`
    : '';
  const riferimento = sc.ordine ? t('{numero} · ordine {ordine}', { numero: sc.numero, ordine: sc.ordine }) : sc.numero;
  return `<div class="dcard__top"><span class="dcard__mono" style="--t:var(--t${sc.tinta})">${h(sc.iniziali)}</span>`
    + `<span class="cell__text"><b>${h(sc.cliente)}</b><small>${h(riferimento)}</small></span>`
    + `<button type="button" class="ibtn ibtn--sm ibtn--flat" data-menu aria-haspopup="menu" aria-label="${h(t('Azioni del reso {numero}', { numero: sc.numero }))}">${ICONE.piu}</button></div>`
    + `<p class="dcard__title">${h(sc.prodotto)}${sc.quantita > 1 ? ` × ${sc.quantita}` : ''} · ${h(sc.eta)}</p>`
    + (sc.motivo ? `<p class="il-dcard__motivo muted">“${h(sc.motivo)}”</p>` : '')
    + `<div class="dcard__foot">${PILLOLA[passo] ?? ''}<span class="il-dcard__fine"><b>${h(soldi(sc.importo))}</b>${avanti}</span></div>`;
}

export function installaBoardResi(moduli) {
  const reale = () => moduli.modalita === 'reale' && moduli.reali.has('returns');

  const leggi = () => colonneResi(stato.returns || [], {
    ora: oraPannello(), ordini: stato.orders || [], clienti: stato.customers || [], prodotti: stato.products || [],
  });

  // Il passo lo fa la funzione originale; vale fatto se la fase è davvero avanzata (al rimborso si può rinunciare).
  async function sposta(id) {
    const r = resoDi(id);
    if (!r) return false;
    const prima = r.step;
    const avanza = await funzioneAvanza();
    if (!avanza) { moduli.avviso(t('Questo passo si fa dall’elenco dei resi.'), true); return false; }
    await avanza(id);
    return (resoDi(id)?.step ?? prima) > prima;
  }

  async function annulla(id) {
    const r = resoDi(id);
    if (!annullabile(r)) return;
    const si = await conferma({
      titolo: t('Annullare il reso {numero}?', { numero: r.id }),
      testo: reale() ? t('Il reso viene annullato nel database e sparisce dalla board.') : t('Il reso sparisce dalla board.'),
      nota: t('Si può solo finché il pacco non è arrivato. Per ripensarci, il cliente dovrà aprire un reso nuovo.'),
      si: t('Annulla il reso'),
    });
    if (si) cambia(s => { s.returns = (s.returns || []).filter(x => String(x.id) !== String(id)); });
  }

  installaVistaBoard({
    chiave: 'ishtar:vista-resi',
    attributo: 'ilVistaResi',
    pagina: paginaResi,
    ancora: () => document.querySelector('.view .ostats--3 ~ .toolbar'),
    etichetta: t('Vista dei resi'),
    nomeBoard: t('Board'),
    board: {
      nome: 'resi',
      etichetta: t('Board dei resi, dal cliente al magazzino'),
      leggi,
      corpo: corpoScheda,
      descrivi: sc => t('Reso {numero}, {cliente}, {prodotto}, {importo}', { numero: sc.numero, cliente: sc.cliente, prodotto: sc.prodotto, importo: soldi(sc.importo) }),
      ammessa: (id, verso) => mossaReso(resoDi(id), verso),
      sposta,
      // La scheda del reso (pagina Resi riscritta, ticket 11 passaggio C) con l'ordine collegato e il passo successivo.
      apri: id => { if (resoDi(id)) location.hash = `#/orders/returns/${encodeURIComponent(id)}`; },
      avvisa: testo => moduli.avviso(testo, true),
      altreVoci: id => (annullabile(resoDi(id)) ? [{ label: t('Annulla reso'), icon: 'close', run: () => annulla(id) }] : []),
    },
  });
}
