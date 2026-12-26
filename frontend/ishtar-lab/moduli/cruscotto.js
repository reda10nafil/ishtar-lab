// Dashboard (ticket 13 passaggio B e ticket 16, 23/12/2026): i pezzi della home che il bundle `home` prende da qui,
// disegnati con i componenti del pannello originale che il bundle passa a creaCruscotto() (tools/bundle-t13.mjs e
// bundle-t16.mjs). I conti sono in moduli/vendite.mjs; qui c'è solo la forma. Classi originali (card hero, hero__…, chips,
// chip--ch, live-pane__…, funnel, table--stack) più le poche nuove `il-cr__…` di moduli/moduli.css.
//
// Eroe: il riquadro grande. In cima tre numeri fissi (oggi finora, ultimi 7 giorni, ordini di oggi), sotto Oggi / 7 giorni /
// 30 giorni / 6 mesi / 12 mesi (parte da 30 giorni: i 7 sono già in cima); totale, variazione, grafico, barra dei canali e
// linea tratteggiata del periodo prima seguono l'intervallo e i canali accesi. I chip dei canali sono la legenda della barra
// (importo e quota) e il pulsante «Periodo prima» quella della linea; se i dati non coprono il periodo prima il pulsante è
// spento e la pagina dice «niente da confrontare prima».
// Adesso: visitatori simulati nella demo (lo stesso contatore della barra in alto, moduli/presenze.js); con «Dati reali» le
// visite non sono misurate e resta uno stato vuoto. Dentro c'è l'Obiettivo: anello del mese (Impostazioni › Negozio),
// incassato, quanto serve al giorno, mese prima.
// Ultimi: tabella degli ultimi ordini arrivati, con le classi della tabella di Orders.
// riquadri(): i quattro numeri sotto il grafico, con gli stessi conti del grafico. Nei dati reali le visite non sono
// misurate: conversione «—», nessuna linea inventata per i clienti di ritorno. (La linea del kit parte da 1: la conversione,
// pochi centesimi, gli va data in punti base o resta piatta.)
// coda(), venduti(), spunto(), attivita(): dati e testi per le parti rimaste nel bundle.
import { data, locale, tr } from '../lingua/lingua.mjs';
import {
  vendite, canaliAccesi, obiettivoMese, conversioneSette, conversioneGiorni, numeriInCima, ultimiOrdini, codaPreparazione,
  piuVenduti, spunto, valoreOrdine, variazione, INTERVALLI_CRUSCOTTO, CANALI, TESTI, TESTI_CRUSCOTTO as T,
} from './vendite.mjs';
import { usaPresenze } from './presenze.js';
import { rigaAttivita } from './attivita.js';
import { creaAggiornato } from './aggiornato.js';
import { letturaAttuale, testoLettura } from './letture.mjs';
import { daRiordinare } from './prodotti.mjs';

const reale = () => globalThis.IshtarModuli?.modalita === 'reale';
const nomeMese = ms => data(ms, { month: 'long' });
const maiuscola = s => s.charAt(0).toUpperCase() + s.slice(1);
const nonNumero = v => (v === null ? NaN : v); // la pillola del kit non si disegna con NaN

/**
 * k: { R (runtime jsx del kit), L (React), stato () => stato del kit, ora () => orologio del pannello, canali, colori,
 *      tabella (totali mensili della demo), visite (n → visite simulate degli ultimi n giorni),
 *      Impilato, Divisa, Anello, Seg, Delta, Numero, Icona, Vuoto, Linea, Miniatura, Avatar, Canale, Pagamento, Evasione,
 *      cliente (id → cliente), quando (ms → «3 h fa»), apri (id → scheda dell'ordine), pulsa e gira (animazioni del kit),
 *      fmt: {soldi, compatto, decimali, perc, num} }
 */
export function creaCruscotto(k) {
  const { R, L, fmt } = k;
  // La pillola del kit è verde con la freccia in su anche quando non cambia niente: una variazione che si scriverebbe «0,0%»
  // resta neutra, senza freccia (ticket 24).
  const pillola = (v, chiave) => (Number.isFinite(v) && Math.abs(v) < 5e-4
    ? R.jsx('span', { className: 'delta il-delta-pari', children: (0).toLocaleString(locale(), { style: 'percent', minimumFractionDigits: 1 }) }, chiave)
    : R.jsx(k.Delta, { v }, chiave));
  const Variazione = ({ v }) => pillola(v);
  const j = R.jsx, js = R.jsxs;
  const opzioni = () => ({ reale: reale(), tabella: k.tabella });
  // Fonte e ora dei dati di ogni riquadro (ticket 07, ANA-05): gli ordini per quasi tutti, ordini e Impostazioni per l'obiettivo.
  const Aggiornato = creaAggiornato(R, L);

  // Un numero in cima: nome, valore, variazione e a cosa si confronta; `lato` è la linea accanto.
  function Cima({ nome, valore, formato, variazione: v, su, lato }) {
    return js('div', { className: 'il-cr__numero', children: [
      j('span', { className: 'hero__label', children: nome }),
      js('div', { className: 'il-cr__valore', children: [j(k.Numero, { value: valore, format: formato, className: 'il-cr__cifra' }), lato ?? null] }),
      js('small', { className: 'muted', children: v === null ? TESTI.nienteDaConfrontare : [pillola(v, 'd'), ' ', su] }),
    ] });
  }

  function InCima() {
    const n = numeriInCima(k.stato(), k.ora(), opzioni());
    return js('div', { className: 'il-cr__cima', role: 'group', 'aria-label': T.inCima, children: [
      j(Cima, { nome: T.oggiFinora, valore: n.oggi.valore, formato: fmt.decimali, variazione: n.oggi.variazione, su: T.suSettimana }),
      j(Cima, { nome: T.ultimi7, valore: n.sette.valore, formato: fmt.decimali, variazione: n.sette.variazione, su: T.suSette }),
      j(Cima, {
        nome: T.ordiniOggi, valore: n.ordini.valore, formato: fmt.num, variazione: n.ordini.variazione, su: T.suSettimana,
        lato: n.ordini.serie.some(x => x > 0) ? j('span', { className: 'il-cr__linea', title: T.ordini14, children: j(k.Linea, { values: n.ordini.serie, w: 110, h: 34, color: 'var(--ch-online)' }) }) : null,
      }),
    ] });
  }

  function Eroe() {
    const [id, scegli] = L.useState('30');
    const [spenti, cambiaSpenti] = L.useState([]);
    const [confronta, cambiaConfronta] = L.useState(true);
    const v = vendite(k.stato(), id, k.ora(), opzioni());
    const accesi = CANALI.filter(c => !spenti.includes(c));
    const a = canaliAccesi(v, accesi);
    const linea = confronta ? a.linea : null;
    const breve = c => k.canali.find(x => x.id === c)?.short ?? c;
    const serie = CANALI.map(c => ({ name: breve(c), color: k.colori[c], values: accesi.includes(c) ? v.perCanale[c] : v.perCanale[c].map(() => 0) }));
    const parti = a.quote.filter(q => q.quota > 0).map(q => ({ name: breve(q.canale), value: q.valore, color: k.colori[q.canale] }));
    // Un canale acceso resta sempre: con uno solo il suo chip non si spegne.
    const premi = c => cambiaSpenti(s => (s.includes(c) ? s.filter(x => x !== c) : s.length < CANALI.length - 1 ? [...s, c] : s));

    return js('section', { className: 'card hero il-cr', 'aria-label': T.regione, children: [
      j(InCima, {}),
      js('div', { className: 'hero__head', children: [
        js('div', { className: 'hero__fig', children: [
          j('span', { className: 'hero__label', children: T.titolo[id] }),
          js('div', { className: 'hero__num', children: [
            j(k.Numero, { value: a.totale, format: fmt.decimali, className: 'hero__value', duration: 0.9 }),
            a.variazione === null ? null : pillola(a.variazione),
          ] }),
          j('small', { className: 'muted', children: a.variazione !== null ? T.rispetto[id] : a.linea ? T.primaVuoto : TESTI.nienteDaConfrontare }),
        ] }),
        j(k.Seg, { label: TESTI.periodo, value: id, onChange: scegli, options: INTERVALLI_CRUSCOTTO.map(x => ({ id: x.id, label: T.intervalli[x.id] })) }),
      ] }),
      js('div', { className: 'hero__chips chips', role: 'group', 'aria-label': T.canali, children: [
        ...a.quote.map(q => js('button', {
          type: 'button', className: `chip chip--ch chip--${q.canale}`, 'aria-pressed': accesi.includes(q.canale), onClick: () => premi(q.canale),
          children: [j('i', {}), breve(q.canale), j('b', { children: fmt.compatto(q.valore) }), q.quota === null ? null : j('span', { className: 'il-cr__quota', children: fmt.perc(q.quota) })],
        }, q.canale)),
        js('button', {
          type: 'button', className: 'chip chip--ch il-cr__confronto', 'aria-pressed': Boolean(linea), disabled: !a.linea,
          title: a.linea ? T.confrontoMostra : TESTI.nienteDaConfrontare, onClick: () => cambiaConfronta(x => !x),
          children: [j('i', { className: 'il-cmp' }), T.confronto],
        }, 'confronto'),
      ] }),
      v.vuota
        ? j(k.Vuoto, { icon: 'chart', title: TESTI.vuotaTitolo, body: TESTI.vuotaTesto })
        : js(R.Fragment ?? 'div', { children: [
          parti.length ? j('div', { className: 'il-cr__divisa', children: j(k.Divisa, { label: T.regione, format: fmt.soldi, parts: parti }) }) : null,
          j(k.Impilato, {
            labels: v.etichette, series: serie, format: fmt.compatto, upto: v.ultimo, compare: linea, compareLabel: T.prima[id],
            height: innerWidth >= 1600 ? 330 : innerWidth >= 1280 ? 260 : innerWidth > 760 ? 280 : 230,
          }),
        ] }),
      j(Aggiornato, { chiavi: ['orders'] }),
    ] });
  }

  function Obiettivo({ rif }) {
    const m = obiettivoMese(k.stato(), k.ora(), k.stato().settings, opzioni());
    const riga = (nome, valore) => js('div', { children: [j('dt', { children: nome }), j('dd', { children: valore })] }, nome);
    const quota = Math.floor(m.quota * 100) / 100; // il 100% solo quando è raggiunto davvero
    return js('div', { className: 'live-pane__goal il-cr__obiettivo', ref: rif, children: [
      j(k.Anello, { value: m.quota, size: 76, stroke: 8, children: j('b', { children: m.obiettivo ? fmt.perc(Math.min(9.99, quota)) : '—' }) }),
      js('div', { className: 'il-cr__mese', children: [
        j('b', { children: T.obiettivoDi(nomeMese(m.mese)) }),
        j('small', { children: `${T.mancano(m.mancano)} · ${T.oggi(fmt.soldi(m.oggi.ricavi), m.oggi.ordini)}` }),
        j(Aggiornato, { chiavi: ['orders', 'settings'] }),
      ] }),
      j('a', { className: 'ibtn ibtn--sm', href: '#/settings/store', 'aria-label': T.cambiaObiettivo, title: T.cambiaObiettivo, children: j(k.Icona, { name: 'edit' }) }),
      js('dl', { className: 'il-cr__righe', children: [
        riga(T.incassato, m.obiettivo ? T.suObiettivo(fmt.soldi(m.incassato), fmt.soldi(m.obiettivo)) : fmt.soldi(m.incassato)),
        m.obiettivo ? riga(T.ritmo, m.raggiunto ? T.raggiunto : fmt.soldi(Math.ceil(m.ritmo))) : riga(T.obiettivo, T.senzaObiettivo),
        riga(T.mesePrima(maiuscola(nomeMese(m.mesePrima.da))), m.mesePrima.ricavi === null ? '—' : fmt.soldi(m.mesePrima.ricavi)),
      ] }),
    ] });
  }

  function Adesso() {
    const { presenti, storia } = usaPresenze(L);
    const cifra = L.useRef(null), anello = L.useRef(null);
    L.useEffect(() => { if (presenti !== null) k.pulsa(cifra.current); }, [presenti]);
    L.useEffect(() => { if (anello.current) k.gira(anello.current); }, []);
    const misurate = presenti !== null;
    const passi = misurate ? [
      { nome: T.navigano, n: presenti, colore: 'var(--ch-online)' },
      { nome: T.carrelli, n: Math.round(presenti * 0.32) + 1, colore: 'var(--ch-wholesale)' },
      { nome: T.pagamento, n: Math.max(1, Math.round(presenti * 0.12)), colore: 'var(--ch-shop)' },
    ] : [];
    return js('section', { className: 'card live-pane il-cr__adesso', 'aria-label': T.adesso, children: [
      js('div', { className: 'chead', children: [
        js('div', { className: 'chead__text', children: [j('h2', { children: T.adesso }), j('p', { children: T.sulNegozio }), j(Aggiornato, { chiavi: [] })] }),
        j('a', { className: 'linkbtn', href: '#/analytics/traffic', children: T.traffico }),
      ] }),
      ...(misurate ? [
        js('div', { className: 'live-pane__big', children: [
          j('b', { ref: cifra, className: 'live-pane__num', 'aria-live': 'polite', children: presenti }),
          j('span', { className: 'muted', children: T.persone }),
          j(k.Linea, { values: storia, w: 110, h: 40, color: 'var(--ch-online)' }),
        ] }, 'cifra'),
        j('div', { className: 'funnel', children: passi.map(x => js('div', { className: 'funnel__row', children: [
          j('span', { children: x.nome }),
          j('span', { className: 'funnel__bar', children: j('i', { style: { background: x.colore, width: `${Math.max(0.06, Math.min(1, x.n / (presenti || 1))) * 100}%` } }) }),
          j('b', { children: x.n }),
        ] }, x.nome)) }, 'passi'),
        j('dl', { className: 'il-cr__righe il-cr__conversione', children: js('div', { children: [
          j('dt', { children: T.conversione30 }), j('dd', { children: fmt.perc(conversioneGiorni(k.stato(), k.ora(), k.visite(30)), 2) }),
        ] }) }, 'conversione'),
      ] : [j(k.Vuoto, { icon: 'activity', title: TESTI.visiteVuote, body: T.visiteVuoteTesto }, 'vuoto')]),
      j(Obiettivo, { rif: anello }, 'obiettivo'),
    ] });
  }

  function Ultimi() {
    const righe = ultimiOrdini(k.stato(), k.ora());
    const c = T.colonne;
    return js('section', { className: 'card card--flush il-cr__ultimi', 'aria-label': T.ultimiOrdini, children: [
      js('div', { className: 'chead', children: [
        js('div', { className: 'chead__text', children: [j('h2', { children: T.ultimiOrdini }), righe.length ? j('p', { children: T.ultimiOrdiniSotto }) : null, j(Aggiornato, { chiavi: ['orders'] })] }),
        js('a', { className: 'btn btn--sm', href: '#/orders/all', children: [T.vediTutti, j(k.Icona, { name: 'arrowR' })] }),
      ] }),
      righe.length ? j('div', { className: 'table-wrap', children: js('table', { className: 'table table--stack', children: [
        j('thead', { children: js('tr', { children: [
          j('th', { children: c.ordine }), j('th', { children: c.cliente }), j('th', { children: c.articoli }), j('th', { children: c.arrivato }),
          j('th', { children: c.canale }), j('th', { className: 'r', children: c.totale }), j('th', { children: c.stato }),
        ] }) }),
        j('tbody', { children: righe.map(o => {
          const chi = k.cliente(o.customer), altri = o.lines.length - 3;
          return js('tr', { className: 'is-click', onClick: () => k.apri(o.id), children: [
            // Il numero è un collegamento vero: si apre anche da tastiera e in un'altra scheda.
            j('td', { children: j('a', { className: 'oid', href: `#/orders/all/${o.id}`, onClick: e => { if (e.ctrlKey || e.metaKey || e.shiftKey) { e.stopPropagation(); return; } e.preventDefault(); e.stopPropagation(); k.apri(o.id); }, children: `#${o.n || o.id}` }) }),
            j('td', { 'data-label': c.cliente, children: js('span', { className: 'cell', children: [
              chi ? j(k.Avatar, { name: chi.name, size: 'sm' }) : null,
              js('span', { className: 'cell__text', children: [j('b', { children: chi?.name ?? (o.channel === 'shop' ? T.alBanco : T.senzaCliente) }), chi?.city ? j('small', { children: chi.city }) : null] }),
            ] }) }),
            j('td', { 'data-label': c.articoli, className: 'hide-sm', children: js('span', { className: 'queue__items', children: [
              ...o.lines.slice(0, 3).map((r, i) => j(k.Miniatura, { pid: r.pid, size: 'sm' }, `${r.pid}-${i}`)),
              altri > 0 ? j('span', { className: 'badge', children: `+${altri}` }, 'altri') : null,
            ] }) }),
            j('td', { className: 'muted', 'data-label': c.arrivato, children: k.quando(o.t) }),
            j('td', { 'data-label': c.canale, children: j(k.Canale, { ch: o.channel }) }),
            j('td', { className: 'r amt', 'data-label': c.totale, children: fmt.decimali(valoreOrdine(o)) }),
            // Uno stato solo, quello che dice cosa fare: il pagamento se manca o è tornato indietro, altrimenti il passo.
            j('td', { 'data-label': c.stato, children: o.pay === 'paid' ? j(k.Evasione, { f: o.fulfil }) : j(k.Pagamento, { p: o.pay }) }),
          ] }, o.id);
        }) }),
      ] }) }) : j(k.Vuoto, { icon: 'receipt', title: T.ultimiVuoti, body: T.ultimiVuotiTesto }),
    ] });
  }

  // testo: coda piena; vuoto: coda vuota (tools/bundle-p07.mjs). Tutti e due dicono di quando sono gli ordini letti.
  const coda = ordini => {
    const c = codaPreparazione(ordini), quando = testoLettura(letturaAttuale(['orders']));
    return { ...c, testo: `${T.coda(c.daPreparare, c.pronti, c.attesa)} · ${quando}`, vuoto: `${tr('Everything is out of the door')} · ${quando}` };
  };

  /** Più venduti dei 30 giorni, coi prodotti che ci sono ancora: [{p (prodotto), n (pezzi), sempre (testo)}]. */
  const venduti = () => {
    const per = new Map((k.stato().products || []).map(p => [p.id, p]));
    return piuVenduti(k.stato(), k.ora(), 30, Infinity).filter(x => per.has(x.pid)).slice(0, 5)
      .map(x => ({ p: per.get(x.pid), n: x.pezzi, sempre: T.diSempre(fmt.soldi(x.sempre)) }));
  };

  const spuntoTesti = () => {
    const s = spunto(k.stato(), k.ora());
    if (s.tipo === 'campagna') return { titolo: T.spuntoCampagna(s.nome, fmt.soldi(s.ricavi)), testo: T.spuntoCampagnaTesto(s.dopo, s.prima) };
    if (s.tipo === 'giorno') return { titolo: T.spuntoGiorno(s.giorno), testo: T.spuntoGiornoTesto(s.ordini, s.totale) };
    return { titolo: T.spuntoTitolo, testo: T.spuntoTesto };
  };

  const attivita = rigaAttivita(k);

  /** I quattro numeri: {valore, variazione, serie (null = nessuna linea), formato?}. */
  function riquadri() {
    const stato = k.stato(), ora = k.ora();
    const v = vendite(stato, '7', ora, opzioni());
    const ricavi = v.etichette.map((_, i) => CANALI.reduce((s, c) => s + v.perCanale[c][i], 0));
    const c = reale() ? null : conversioneSette(stato, ora, k.visite(14));
    return {
      ordini: { valore: v.totali.ordini, variazione: nonNumero(v.variazioni.ordini), serie: v.ordiniPerSecchio },
      medio: { valore: v.totali.medio, variazione: nonNumero(v.variazioni.medio), serie: ricavi.map((r, i) => r / (v.ordiniPerSecchio[i] || 1)) },
      conversione: c
        ? { valore: c.valore, variazione: nonNumero(c.variazione), serie: c.serie.map(x => x * 1e4), formato: x => fmt.perc(x, 2) }
        : { valore: 0, variazione: NaN, serie: null, formato: () => '—' },
      ritorno: { serie: reale() ? null : [31, 33, 30, 35, 36, 34, 38] },
    };
  }

  return {
    Eroe, Obiettivo, Adesso, Ultimi, riquadri, coda, venduti, spunto: spuntoTesti, attivita, valore: valoreOrdine, reale, variazione, Variazione, daRiordinare,
    testi: {
      ...T, nonMisurate: TESTI.nonMisurateBreve, vendutiVuoti: TESTI.redditiziVuoti, vendutiVuotiTesto: TESTI.redditiziVuotiTesto,
      pezzi: o => T.articoli((o.lines || []).reduce((s, r) => s + (Number(r.qty) || 0), 0)),
      notaDiOggi: () => T.nota(data(k.ora(), { day: 'numeric', month: 'long', year: 'numeric' })),
    },
  };
}
