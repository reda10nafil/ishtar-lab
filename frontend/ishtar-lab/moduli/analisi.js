// Analytics › Sales e Analytics › Traffic (ticket 13, passaggio A, 23/12/2026): le due schede, disegnate con i componenti
// del pannello originale che il bundle `analytics` passa a creaAnalisi() (tools/bundle-t13.mjs). I conti sono in
// moduli/vendite.mjs; qui c'è solo la forma. Classi originali (kpis, kpi, card, chead, an__split, an__two, prev, legend,
// sources, page-row, table) più le poche nuove `il-an__…` di moduli/moduli.css.
//
// Sales: riga «Periodo» (30 giorni / 90 giorni / 12 mesi, predefinito 90) sopra tutto ciò che cambia con lei: quattro
// indicatori (ricavi, ordini, scontrino medio, pezzi) col confronto sul periodo prima di uguale durata, ricavi impilati per
// canale (giorni, settimane o mesi), quota dei canali con legenda, descrizione a parole per i lettori di schermo. Sotto,
// con il loro periodo scritto nel sottotitolo: tabella dei 12 mesi (mese in corso «finora», colonna dell'anno prima solo
// se un mese ha dati di un anno prima) e prodotti più redditizi dei 30 giorni (stato vuoto del kit se non ce ne sono).
// Nei dati reali la tabella fissa della demo non entra mai; nella demo una riga dice che i mesi prima di ottobre sono
// totali mensili distribuiti.
//
// Traffic: riga «Periodo» 7 / 30 / 90 giorni; nella demo visite, confronto e fonti simulati come prima (formula del kit e
// valori fissi del bundle originale), più ordini online,
// conversione (ordini online sulle visite, non tutti i canali) e ricavo per visita. Nei dati reali le visite non sono
// misurate: «—» al posto dei numeri che le usano, una riga che lo dice, stato vuoto al posto del grafico e delle fonti.
// La mappa «Quando si compra» viene dagli ordini (vera in tutte e due le modalità) e dice il picco a parole.
import { data } from '../lingua/lingua.mjs';
import { piuGiorni, stessaOraPiuGiorni } from './fuso.mjs';
import {
  vendite, meseMese, piuRedditizi, mappaAcquisti, ricavoOrdine, finestra, INTERVALLI, INTERVALLO_PREDEFINITO, CANALI, TESTI as T,
} from './vendite.mjs';
import { creaAggiornato } from './aggiornato.js';

const giornoBreve = ms => data(ms, { day: 'numeric', month: 'short' }).replace('.', '');
const giornoPieno = ms => data(ms, { day: 'numeric', month: 'short', year: 'numeric' }).replace('.', '');
const reale = () => globalThis.IshtarModuli?.modalita === 'reale';
const COLORI_KPI = ['var(--ch-online)', 'var(--ch-shop)', 'var(--ch-wholesale)', '#e9774f'];

/**
 * k: { R (runtime jsx del kit), L (React), stato () => stato del kit, ora () => orologio del pannello, canali, colori,
 *      tabella (totali mensili della demo), prodotto (pid → prodotto), visite (n → visite simulate degli ultimi n giorni),
 *      Impilato, Area, Calore, Divisa, Seg, Delta, Numero, Icona, Miniatura, Vuoto,
 *      fmt: {soldi, compatto, decimali, perc, num}, anima: {usa, carte, righe, barre, trova} }
 */
export function creaAnalisi(k) {
  const { R, L, fmt } = k;
  const j = R.jsx, js = R.jsxs;
  const nomeCanale = id => k.canali.find(c => c.id === id)?.name ?? id;
  // Fonte e ora dei dati (ticket 07, ANA-05): sotto il periodo per i quattro indicatori, sotto il titolo per ogni scheda.
  // Ordini dal database; visite e fonti non misurate coi dati reali.
  const Aggiornato = creaAggiornato(R, L);
  const agg = chiavi => j(Aggiornato, { chiavi });

  const rigaPeriodo = (testo, valore, cambia, opzioni, chiavi) => js('div', { className: 'il-an__periodo', children: [
    js('p', { className: 'il-an__periodo-testo', children: [j('b', { children: T.periodo }), j('span', { className: 'muted', children: testo }), agg(chiavi)] }),
    j(k.Seg, { label: T.periodo, value: valore, onChange: cambia, options: opzioni }),
  ] });

  const kpi = (i, etichetta, icona, valore, piede) => js('div', { className: 'kpi', style: { '--kc': COLORI_KPI[i] }, children: [
    js('div', { className: 'kpi__label', children: [etichetta, j('span', { className: 'kpi__ico', children: j(k.Icona, { name: icona }) })] }),
    valore,
    js('div', { className: 'kpi__foot', children: piede }),
  ] });
  const numero = (v, formato) => j(k.Numero, { value: v, format: formato, className: 'kpi__value' });
  const trattino = () => j('div', { className: 'kpi__value', children: '—' });
  const confronto = (v, testo) => (v === null || !Number.isFinite(v)
    ? [j('span', { children: T.nienteDaConfrontare })]
    : [j(k.Delta, { v }), j('span', { children: testo })]);

  function Vendite() {
    const rif = L.useRef(null);
    const [id, scegli] = L.useState(INTERVALLO_PREDEFINITO);
    const stato = k.stato(), ora = k.ora();
    const opzioni = { reale: reale(), tabella: k.tabella };
    const v = vendite(stato, id, ora, opzioni);
    const mesi = meseMese(stato, ora, opzioni);
    const migliori = piuRedditizi(stato, ora);
    const conAnno = mesi.some(r => r.annoPrima !== null);
    const f = v.finestra;
    k.anima.usa(rif, e => {
      k.anima.carte(k.anima.trova(e, '.card, .kpi'));
      k.anima.righe(k.anima.trova(e, 'tbody tr'), { stagger: 0.025, delay: 0.3 });
      k.anima.barre(k.anima.trova(e, '.prev__bar i'), { axis: 'x', delay: 0.4, stagger: 0.05 });
    });
    const serie = CANALI.map(c => ({ name: k.canali.find(x => x.id === c)?.short ?? c, color: k.colori[c], values: v.perCanale[c] }));
    const descrizione = v.picco
      ? T.descrizione(giornoBreve(f.da), giornoPieno(ora), fmt.soldi(v.totali.ricavi), v.picco.etichetta, fmt.soldi(v.picco.valore))
      : T.descrizioneVuota(giornoBreve(f.da), giornoPieno(ora));
    const prodottoMax = migliori[0]?.ricavi || 1;

    return js('div', { className: 'an il-an', ref: rif, children: [
      rigaPeriodo(`${giornoBreve(f.da)} – ${giornoPieno(ora)}`, id, scegli, INTERVALLI.map(x => ({ id: x.id, label: T.intervalli[x.id] })), ['orders']),
      js('div', { className: 'kpis', children: [
        kpi(0, T.ricavi, 'coins', numero(v.totali.ricavi, fmt.soldi), confronto(v.variazioni.ricavi, T.rispetto[id])),
        kpi(1, T.ordini, 'receipt', numero(v.totali.ordini, fmt.num), confronto(v.variazioni.ordini, T.rispetto[id])),
        kpi(2, T.medio, 'bag', numero(v.totali.medio, fmt.decimali), confronto(v.variazioni.medio, T.rispetto[id])),
        kpi(3, T.pezzi, 'box', numero(v.totali.pezzi, fmt.num), confronto(v.variazioni.pezzi, T.rispetto[id])),
      ] }),
      js('section', { className: 'card', children: [
        j('div', { className: 'chead', children: js('div', { className: 'chead__text', children: [
          j('h2', { children: T.titoloGrafico }), j('p', { children: T.sottoGrafico[f.grana] }), agg(['orders']),
        ] }) }),
        v.vuota
          ? j(k.Vuoto, { icon: 'chart', title: T.vuotaTitolo, body: T.vuotaTesto })
          : j(k.Impilato, { labels: v.etichette, series: serie, format: fmt.compatto, height: 300, upto: v.etichette.length - 1 }),
        j('p', { className: 'il-an__nascosto', children: descrizione }),
        js('div', { className: 'an__split', children: [
          j(k.Divisa, { label: T.perCanale, format: fmt.soldi, parts: v.quote.map(q => ({ name: nomeCanale(q.canale), value: q.valore, color: k.colori[q.canale] })) }),
          j('div', { className: 'legend', children: v.quote.map(q => js('span', { children: [
            j('i', { style: { background: k.colori[q.canale] } }), nomeCanale(q.canale), ' · ', fmt.soldi(q.valore), ' · ', fmt.perc(q.quota),
          ] }, q.canale)) }),
          v.storico ? j('p', { className: 'il-an__nota muted', children: T.storico }) : null,
        ] }),
      ] }),
      js('div', { className: 'an__two', children: [
        js('section', { className: 'card card--flush', children: [
          j('div', { className: 'chead', children: js('div', { className: 'chead__text', children: [j('h2', { children: T.meseTitolo }), j('p', { children: T.meseSotto }), agg(['orders'])] }) }),
          j('div', { className: 'table-wrap', children: js('table', { className: 'table table--stack il-an__mesi', children: [
            j('thead', { children: js('tr', { children: [
              j('th', { children: T.mese }), j('th', { className: 'r', children: T.ricavi }), j('th', { className: 'r', children: T.ordini }),
              j('th', { className: 'r', children: T.medio }), conAnno ? j('th', { className: 'r', children: T.annoPrima }) : null,
            ] }) }),
            j('tbody', { children: mesi.map(r => js('tr', { children: [
              js('td', { children: [j('b', { children: r.etichetta }), r.parziale ? j('small', { className: 'muted', children: ` · ${T.finora}` }) : null] }),
              j('td', { className: 'r amt', 'data-label': T.ricavi, children: fmt.soldi(r.ricavi) }),
              j('td', { className: 'r muted', 'data-label': T.ordini, children: T.contaOrdini(r.ordini) }),
              j('td', { className: 'r', 'data-label': T.medio, children: r.ordini ? fmt.decimali(r.medio) : '—' }),
              conAnno ? j('td', { className: 'r', 'data-label': T.annoPrima, children: r.annoPrima === null ? '—' : j(k.Delta, { v: r.annoPrima }) }) : null,
            ] }, r.da)) }),
          ] }) }),
        ] }),
        js('section', { className: 'card', children: [
          j('div', { className: 'chead', children: js('div', { className: 'chead__text', children: [j('h2', { children: T.redditiziTitolo }), j('p', { children: T.redditiziSotto }), agg(['orders'])] }) }),
          migliori.length
            ? j('div', { className: 'prev', children: migliori.map(x => js('div', { className: 'prev__row', children: [
              j(k.Miniatura, { pid: x.pid, size: 'sm' }),
              js('span', { className: 'cell__text', children: [
                j('b', { children: k.prodotto(x.pid)?.name ?? '—' }),
                j('span', { className: 'prev__bar', children: j('i', { style: { width: `${(x.ricavi / prodottoMax) * 100}%` } }) }),
              ] }),
              j('b', { className: 'amt', children: fmt.soldi(x.ricavi) }),
            ] }, x.pid)) })
            : j(k.Vuoto, { icon: 'chart', title: T.redditiziVuoti, body: T.redditiziVuotiTesto }),
        ] }),
      ] }),
    ] });
  }

  function Visite() {
    const rif = L.useRef(null);
    const [giorni, scegli] = L.useState('30');
    const n = Number(giorni);
    const stato = k.stato(), ora = k.ora();
    const misurate = !reale();
    const visite = misurate ? k.visite(n) : [];
    const prima = visite.map(x => Math.round(x * 0.86));
    const etichette = Array.from({ length: n }, (_, i) => giornoBreve(stessaOraPiuGiorni(ora, -(n - 1 - i))));
    const totVisite = visite.reduce((s, x) => s + x, 0);
    const da = piuGiorni(ora, -(n - 1));
    const online = (stato.orders || []).filter(o => o.channel === 'online' && o.t >= da && o.t <= ora);
    const ricaviOnline = online.reduce((s, o) => s + ricavoOrdine(o, stato.returns || []), 0);
    const mappa = mappaAcquisti(stato, ora, 90);
    const fonti = [
      { name: 'Instagram', value: 0.34, color: 'var(--ch-online)' }, { name: T.fontiNomi[0], value: 0.27, color: 'var(--ch-shop)' },
      { name: 'Newsletter', value: 0.17, color: 'var(--ch-wholesale)' }, { name: T.fontiNomi[1], value: 0.14, color: '#e9774f' },
      { name: T.fontiNomi[2], value: 0.08, color: 'var(--muted)' },
    ];
    const pagine = (stato.pages || []).filter(p => p.status === 'live' && Number(p.views) > 0).slice(0, 4);
    k.anima.usa(rif, e => {
      k.anima.carte(k.anima.trova(e, '.card, .kpi'));
      k.anima.righe(k.anima.trova(e, '.page-row'), { stagger: 0.04, delay: 0.3 });
    });

    return js('div', { className: 'an il-an', ref: rif, children: [
      rigaPeriodo(`${giornoBreve(da)} – ${giornoPieno(ora)}`, giorni, scegli, ['7', '30', '90'].map(x => ({ id: x, label: T.intervalliVisite[x] })), []),
      misurate ? null : js('p', { className: 'il-an__avviso', children: [j(k.Icona, { name: 'eye' }), j('span', { children: T.nonMisurate })] }),
      js('div', { className: 'kpis', children: [
        kpi(0, T.visite, 'eye', misurate ? numero(totVisite, fmt.num) : trattino(),
          misurate ? [j(k.Delta, { v: 0.16 }), j('span', { children: T.ultimiGiorni(n) })] : [j('span', { children: T.nonMisurateBreve })]),
        kpi(1, T.ordiniVisite, 'receipt', numero(online.length, fmt.num), [j('span', { children: T.ordiniVisiteSotto })]),
        kpi(2, T.conversione, 'activity', misurate ? numero(totVisite ? online.length / totVisite : 0, x => fmt.perc(x, 2)) : trattino(),
          [j('span', { children: misurate ? T.conversioneSotto : T.nonMisurateBreve })]),
        kpi(3, T.perVisita, 'coins', misurate ? numero(totVisite ? ricaviOnline / totVisite : 0, fmt.decimali) : trattino(),
          [j('span', { children: misurate ? T.perVisitaSotto : T.nonMisurateBreve })]),
      ] }),
      js('section', { className: 'card', children: [
        j('div', { className: 'chead', children: js('div', { className: 'chead__text', children: [
          j('h2', { children: T.visite }), j('p', { children: misurate ? T.visiteTratteggio : T.nonMisurateBreve }), agg([]),
        ] }) }),
        misurate
          ? j(k.Area, { values: visite, labels: etichette, compare: prima, compareLabel: T.visitePrima, format: fmt.num, height: 250, valueLabel: T.visite })
          : j(k.Vuoto, { icon: 'eye', title: T.visiteVuote, body: T.visiteVuoteTesto }),
      ] }),
      js('div', { className: 'an__two', children: [
        js('section', { className: 'card', children: [
          j('div', { className: 'chead', children: js('div', { className: 'chead__text', children: [
            j('h2', { children: T.acquistiTitolo }), j('p', { children: T.acquistiSotto(mappa.testoPicco) }), agg(['orders']),
          ] }) }),
          mappa.totale
            ? j(k.Calore, { rows: mappa.righe, cols: mappa.colonne, values: mappa.valori, format: T.acquistiCella, peak: mappa.picco })
            : j(k.Vuoto, { icon: 'clock', title: T.vuotaTitolo, body: T.vuotaTesto }),
        ] }),
        js('section', { className: 'card', children: [
          j('div', { className: 'chead', children: js('div', { className: 'chead__text', children: [
            j('h2', { children: T.fontiTitolo }), j('p', { children: misurate ? T.fontiSotto(n) : T.nonMisurateBreve }), agg([]),
          ] }) }),
          misurate ? j(k.Divisa, { label: T.fonti, format: x => fmt.perc(x), parts: fonti }) : null,
          misurate ? j('div', { className: 'sources', children: fonti.map(x => js('div', { className: 'sources__row', children: [
            j('i', { style: { background: x.color } }), j('span', { children: x.name }), j('b', { children: fmt.num(totVisite * x.value) }),
            j('small', { className: 'muted', children: fmt.perc(x.value) }),
          ] }, x.name)) }) : j(k.Vuoto, { icon: 'eye', title: T.visiteVuote, body: T.visiteVuoteTesto }),
          j('div', { className: 'section-label', children: T.pagineTitolo }),
          pagine.length
            ? pagine.map(p => js('div', { className: 'page-row', children: [
              js('span', { className: 'cell__text', children: [j('b', { children: p.title }), j('small', { children: p.path })] }),
              j('b', { children: fmt.num(p.views) }),
            ] }, p.id))
            : j('p', { className: 'muted il-an__nota', children: T.pagineVuote }),
        ] }),
      ] }),
    ] });
  }

  return { Vendite, Visite, finestra };
}
