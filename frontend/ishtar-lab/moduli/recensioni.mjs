// Recensioni dei clienti (stato.reviews) ↔ API Ishtar Lab /admin/recensioni. Funzioni pure e adattatore
// (verifiche/moduli-recensioni.test.mjs). Il pannello modera e risponde: le recensioni non nascono qui, il testo del
// cliente non cambia. Si cancellano per sempre solo una alla volta e solo dopo la conferma (T23, 23/12/2026).
// Testi con t() (fase 2, lingue): inglese in lingua/testi/moduli-clienti.mjs. I testi delle recensioni (anche quelli
// dimostrativi) e le risposte sono dati: non si traducono.
import { ms, campiCambiati, NonSupportato, unoAllaVolta } from './motore.mjs';
import { t, locale } from '../lingua/lingua.mjs';
import { inizioGiorno, partiNelFuso, fusoAttivo } from './fuso.mjs';

const P = '/api/m/recensioni';
const seg = id => encodeURIComponent(String(id));
const testo = v => String(v ?? '').trim();

export const STATI_PANNELLO = { pending: 'in_attesa', published: 'pubblicata', hidden: 'nascosta' };
const DA_SERVER = Object.fromEntries(Object.entries(STATI_PANNELLO).map(([p, s]) => [s, p]));
const voto = v => Math.min(5, Math.max(1, Math.round(Number(v) || 1)));

export const recensioneDaServer = r => ({
  id: r.id,
  product: r.prodotto_id ?? null,
  customer: r.cliente_id ?? null,
  order: r.ordine_id ?? null,
  name: testo(r.nome) || t('Cliente'),
  rating: voto(r.voto),
  title: testo(r.titolo),
  body: String(r.testo ?? ''),
  status: DA_SERVER[r.stato] ?? 'pending',
  source: r.fonte || 'altro',
  verified: Boolean(r.acquisto_verificato),
  reply: String(r.risposta ?? ''),
  replyT: ms(r.risposta_il),
  publishedT: ms(r.pubblicata_il),
  t: ms(r.creata_il) ?? 0,
});

// Campi che il pannello può toccare: stato e risposta, con le loro date (la pagina le mostra subito, il server le riscrive).
const MODIFICABILI = new Set(['status', 'publishedT', 'reply', 'replyT']);

// Cancellazione definitiva: parte solo per la recensione appena confermata nella finestra. Una riga sparita dallo stato per
// un altro motivo (cambio di modalità, errore di una pagina) non cancella niente dal database.
let daEliminare = null;
export const confermaEliminazione = id => { daEliminare = id == null ? null : String(id); };

export const recensioni = {
  chiave: 'reviews',
  gruppo: 'recensioni',
  etichetta: t('recensioni'),
  derivati: ['publishedT', 'replyT'],
  rileggi: ['notices'],   // l'avviso «da approvare» sparisce quando la recensione si pubblica, si nasconde o si elimina
  async carica(api) {
    return ((await api(P)).recensioni || []).map(recensioneDaServer);
  },
  async crea() {
    throw new NonSupportato(t('Le recensioni arrivano dai clienti: dal pannello si pubblicano, si nascondono e si risponde.'));
  },
  // Prima i controlli, poi le chiamate: una modifica non ammessa non salva neanche la parte ammessa.
  async aggiorna(prima, dopo, { api }) {
    const cambiati = campiCambiati(prima, dopo);
    if (cambiati.some(k => !MODIFICABILI.has(k))) throw new NonSupportato(t('Il testo e il voto di una recensione restano quelli del cliente.'));
    const nuovoStato = cambiati.includes('status') ? STATI_PANNELLO[dopo.status] : null;
    if (cambiati.includes('status') && (!nuovoStato || nuovoStato === 'in_attesa')) throw new NonSupportato(t('Una recensione si pubblica o si nasconde: non torna in attesa.'));
    if (nuovoStato) await api(`${P}/${seg(prima.id)}/stato`, 'POST', { stato: nuovoStato });
    if (cambiati.includes('reply')) await api(`${P}/${seg(prima.id)}/risposta`, 'POST', { testo: testo(dopo.reply) });
  },
  async elimina(x, ctx) {
    const confermata = daEliminare === String(x.id);
    daEliminare = null;
    if (!confermata) throw new NonSupportato(t('Una recensione si elimina solo dal suo pulsante, dopo la conferma.'));
    unoAllaVolta(ctx, 'reviews', t('recensioni'));
    await ctx.api(`${P}/${seg(x.id)}`, 'DELETE');
  },
};

/* ───────────── Quadro e filtri (pagina Reviews) ───────────── */

// Media e distribuzione contano solo le pubblicate, come il riepilogo del server: sono quelle che vede chi compra.
export function quadroRecensioni(elenco = []) {
  const lista = Array.isArray(elenco) ? elenco : [];
  const perStato = { pending: 0, published: 0, hidden: 0 };
  const conteggi = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let somma = 0;
  for (const r of lista) {
    if (r.status in perStato) perStato[r.status] += 1;
    if (r.status === 'published') { conteggi[voto(r.rating)] += 1; somma += voto(r.rating); }
  }
  const pubblicate = perStato.published;
  return {
    totale: lista.length,
    perStato,
    // Due decimali come il riferimento (4,40): con poche recensioni un decimale nasconde la differenza fra 4,35 e 4,44.
    media: pubblicate ? Math.round((somma / pubblicate) * 100) / 100 : null,
    pubblicate,
    distribuzione: [5, 4, 3, 2, 1].map(v => ({ voto: v, conteggio: conteggi[v], quota: pubblicate ? conteggi[v] / pubblicate : 0 })),
    conRisposta: lista.filter(r => testo(r.reply)).length,
  };
}

export function filtraRecensioni(elenco = [], { stato = 'tutte', stelle = 0 } = {}) {
  return (Array.isArray(elenco) ? elenco : [])
    .filter(r => (stato === 'tutte' || !stato || r.status === stato) && (!stelle || voto(r.rating) === stelle))
    .sort((a, b) => (b.t || 0) - (a.t || 0));
}

/* ───────────── Data della recensione, come la legge chi modera ───────────── */

const INIZIO_GIORNO = ts => inizioGiorno(ts); // nel fuso del negozio (ticket 07, UX-06)
const maiuscola = s => (s ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : s);

// «Oggi, 14:05», «Ieri, 21:00», nella settimana «Ven, 18:00», poi «25 ott» (o «25 ott 2025» se di un altro anno).
// `adesso` è l'ora del pannello (quella simulata nella demo), `loc` la lingua dei formati: funzione pura, con i test.
export function quandoRecensione(ts, adesso = Date.now(), loc = locale()) {
  if (!ts) return '';
  const timeZone = fusoAttivo();
  const ora = new Intl.DateTimeFormat(loc, { timeZone, hour: '2-digit', minute: '2-digit' }).format(ts);
  const giorni = Math.round((INIZIO_GIORNO(adesso) - INIZIO_GIORNO(ts)) / 864e5);
  if (giorni === 0) return t('Oggi, {ora}', { ora });
  if (giorni === 1) return t('Ieri, {ora}', { ora });
  if (giorni > 1 && giorni < 7) return `${maiuscola(new Intl.DateTimeFormat(loc, { timeZone, weekday: 'short' }).format(ts).replace(/\.$/, ''))}, ${ora}`;
  const stessoAnno = partiNelFuso(ts).anno === partiNelFuso(adesso).anno;
  return new Intl.DateTimeFormat(loc, stessoAnno ? { timeZone, day: 'numeric', month: 'short' } : { timeZone, day: 'numeric', month: 'short', year: 'numeric' }).format(ts);
}

/* ───────────── Demo (solo nello stato del browser) ───────────── */

// Acquisto verificato di una recensione dimostrativa, letto adesso dal suo ordine (Decisione 8, come il server con i dati
// reali): pagato sì, rimborsato o in attesa no. Così vale anche per le recensioni demo già salvate nel browser prima
// della regola, e un rimborso fatto nella demo toglie la spunta. Le recensioni del database portano già il valore del server.
export function verificataNellaDemo(recensione, ordiniPerId) {
  if (!String(recensione?.id).startsWith('rev-demo-')) return Boolean(recensione?.verified);
  return ordiniPerId?.get(recensione.order)?.pay === 'paid';
}

const TESTI_DEMO = {
  5: ['Qualità ottima e taglia giusta. Lo ricomprerei.', 'Arrivato in due giorni, confezione curata.', 'Tessuto morbido, colore identico alle foto.'],
  4: ['Molto bello, veste un po’ stretto: meglio una taglia in più.', 'Buon rapporto qualità-prezzo, spedizione rapida.'],
  3: ['Carino, ma il colore è più scuro che in foto.'],
  2: ['Le cuciture si sono allentate dopo pochi lavaggi.'],
  1: ['Arrivato con un difetto sulla zip: ho chiesto il reso.'],
};
const VOTI_DEMO = [5, 4, 5, 2, 5, 4, 3, 5, 1, 4, 5, 5, 4, 5, 3, 5];
const STATI_DEMO = ['pending', 'published', 'pending', 'published', 'published', 'hidden', 'published', 'pending',
  'published', 'published', 'published', 'hidden', 'published', 'published', 'published', 'published'];
const RISPOSTA_BUONA = 'Grazie per averci scelto!';
const RISPOSTA_CATTIVA = 'Ci dispiace: ti abbiamo scritto per sostituire il capo.';

// Recensioni dimostrative ricavate dagli ordini del browser, dal più recente: sempre le stesse per gli stessi dati.
// Gli id `rev-demo-…` le distinguono da quelle del database; non arrivano mai alle API.
// Acquisto verificato come nei dati reali (Decisione 8): solo se l'ordine è pagato (`pay: 'paid'`), non rimborsato né in
// attesa. La recensione da una stella («ho chiesto il reso») viene da un ordine rimborsato quando la demo ne ha uno, così
// la pagina mostra anche una recensione senza la spunta.
export function recensioniDemo(stato = {}, ora = Date.now()) {
  const prodotti = new Set((stato.products || []).map(p => p.id));
  const clienti = new Map((stato.customers || []).map(c => [c.id, c]));
  // Solo ordini di almeno tre giorni fa: una recensione arriva dopo la consegna, non poche ore dopo l'acquisto.
  const ordini = [...(stato.orders || [])].filter(o => o?.customer && clienti.has(o.customer) && (o.t || 0) <= ora - 3 * 864e5)
    .sort((a, b) => (b.t || 0) - (a.t || 0));
  const fatte = new Set();
  const usati = new Set();
  const prendi = adatto => {
    for (const o of ordini) {
      if (usati.has(o) || !adatto(o)) continue;
      const riga = (o.lines || []).find(l => prodotti.has(l.pid) && !fatte.has(`${o.customer}|${l.pid}`));
      if (!riga) continue;
      usati.add(o);
      fatte.add(`${o.customer}|${riga.pid}`);
      return { o, riga };
    }
    return null;
  };
  const out = [];
  for (let i = 0; i < VOTI_DEMO.length; i++) {
    const rating = VOTI_DEMO[i];
    const scelta = (rating === 1 && prendi(o => o.pay === 'refunded')) || prendi(o => o.pay !== 'refunded');
    if (!scelta) break;
    const { o, riga } = scelta;
    const status = STATI_DEMO[i];
    // Qualche giorno dopo l'ordine, una ogni dieci ore all'indietro da adesso: mai prima dell'ordine, mai nel futuro.
    const ts = Math.min(ora - 3600e3, Math.max((o.t || 0) + 3600e3, Math.min(ora - (i + 1) * 10 * 3600e3, (o.t || 0) + (2 + (i % 4)) * 864e5)));
    const testi = TESTI_DEMO[rating];
    const risponde = status !== 'pending' && i % 3 !== 2;
    out.push({
      id: `rev-demo-${i + 1}`, product: riga.pid, customer: o.customer, order: o.id ?? null,
      name: testo(clienti.get(o.customer)?.name) || t('Cliente'), rating, title: '', body: testi[i % testi.length],
      status, source: 'sito', verified: o.pay === 'paid',
      reply: risponde ? (rating >= 4 ? RISPOSTA_BUONA : RISPOSTA_CATTIVA) : '',
      replyT: risponde ? ts + 5 * 3600e3 : null,
      publishedT: status === 'pending' ? null : ts + 3600e3,
      t: ts,
    });
  }
  return out;
}
