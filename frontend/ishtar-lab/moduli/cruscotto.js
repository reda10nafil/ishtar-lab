// Dashboard (ticket 13, passaggio B, 23/12/2026): i pezzi della home che il bundle `home` prende da qui, disegnati con i
// componenti del pannello originale che il bundle passa a creaCruscotto() (tools/bundle-t13.mjs). I conti sono in
// moduli/vendite.mjs; qui c'è solo la forma. Classi originali (card hero, hero__…, chips, chip--ch, live-pane__goal) più le
// poche nuove `il-cr__…` di moduli/moduli.css. Il resto della pagina è quello del bundle (lo tocca il ticket 16).
//
// Eroe: il riquadro grande. Oggi / 7 giorni / 30 giorni / 6 mesi / 12 mesi; totale, variazione, grafico, barra dei canali e
// linea tratteggiata del periodo prima seguono l'intervallo e i canali accesi. I chip dei canali sono la legenda della barra
// (importo e quota) e il pulsante «Periodo prima» quella della linea; se i dati non coprono il periodo prima il pulsante è
// spento e la pagina dice «niente da confrontare prima».
// Obiettivo: anello del mese (obiettivo del giorno × giorni del mese), incassato, quanto serve al giorno, mese prima.
// riquadri(): i quattro numeri sotto il grafico, con gli stessi conti del grafico. Nei dati reali le visite non sono
// misurate: conversione «—», nessuna linea inventata per i clienti di ritorno. (La linea del kit parte da 1: la conversione,
// pochi centesimi, gli va data in punti base o resta piatta.)
import { data } from '../lingua/lingua.mjs';
import {
  vendite, canaliAccesi, obiettivoMese, conversioneSette, variazione, INTERVALLI_CRUSCOTTO, CANALI, TESTI, TESTI_CRUSCOTTO as T,
} from './vendite.mjs';

const reale = () => globalThis.IshtarModuli?.modalita === 'reale';
const nomeMese = ms => data(ms, { month: 'long' });
const maiuscola = s => s.charAt(0).toUpperCase() + s.slice(1);
const nonNumero = v => (v === null ? NaN : v); // la pillola del kit non si disegna con NaN

/**
 * k: { R (runtime jsx del kit), L (React), stato () => stato del kit, ora () => orologio del pannello, canali, colori,
 *      tabella (totali mensili della demo), visite (n → visite simulate degli ultimi n giorni),
 *      Impilato, Divisa, Anello, Seg, Delta, Numero, Icona, Vuoto, fmt: {soldi, compatto, decimali, perc} }
 */
export function creaCruscotto(k) {
  const { R, L, fmt } = k;
  const j = R.jsx, js = R.jsxs;
  const opzioni = () => ({ reale: reale(), tabella: k.tabella });

  function Eroe() {
    const [id, scegli] = L.useState('7');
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
      js('div', { className: 'hero__head', children: [
        js('div', { className: 'hero__fig', children: [
          j('span', { className: 'hero__label', children: T.titolo[id] }),
          js('div', { className: 'hero__num', children: [
            j(k.Numero, { value: a.totale, format: fmt.decimali, className: 'hero__value', duration: 0.9 }),
            a.variazione === null ? null : j(k.Delta, { v: a.variazione }),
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
            height: innerWidth >= 1280 ? 412 : innerWidth > 760 ? 280 : 230,
          }),
        ] }),
    ] });
  }

  function Obiettivo({ rif }) {
    const m = obiettivoMese(k.stato(), k.ora(), k.stato().settings?.goal, opzioni());
    const riga = (nome, valore) => js('div', { children: [j('dt', { children: nome }), j('dd', { children: valore })] }, nome);
    const quota = Math.floor(m.quota * 100) / 100; // il 100% solo quando è raggiunto davvero
    return js('div', { className: 'live-pane__goal il-cr__obiettivo', ref: rif, children: [
      j(k.Anello, { value: m.quota, size: 76, stroke: 8, children: j('b', { children: m.obiettivo ? fmt.perc(Math.min(9.99, quota)) : '—' }) }),
      js('div', { className: 'il-cr__mese', children: [
        j('b', { children: T.obiettivoDi(nomeMese(m.mese)) }),
        j('small', { children: `${T.mancano(m.mancano)} · ${T.oggi(fmt.soldi(m.oggi.ricavi), m.oggi.ordini)}` }),
      ] }),
      j('a', { className: 'ibtn ibtn--sm', href: '#/settings/store', 'aria-label': T.cambiaObiettivo, title: T.cambiaObiettivo, children: j(k.Icona, { name: 'edit' }) }),
      js('dl', { className: 'il-cr__righe', children: [
        riga(T.incassato, m.obiettivo ? T.suObiettivo(fmt.soldi(m.incassato), fmt.soldi(m.obiettivo)) : fmt.soldi(m.incassato)),
        m.obiettivo ? riga(T.ritmo, m.raggiunto ? T.raggiunto : fmt.soldi(Math.ceil(m.ritmo))) : riga(T.obiettivo, T.senzaObiettivo),
        riga(T.mesePrima(maiuscola(nomeMese(m.mesePrima.da))), m.mesePrima.ricavi === null ? '—' : fmt.soldi(m.mesePrima.ricavi)),
      ] }),
    ] });
  }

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

  return { Eroe, Obiettivo, riquadri, reale, variazione, testi: { nonMisurate: TESTI.nonMisurateBreve, visite: TESTI.visiteVuote, spuntoTitolo: T.spuntoTitolo, spuntoTesto: T.spuntoTesto } };
}
