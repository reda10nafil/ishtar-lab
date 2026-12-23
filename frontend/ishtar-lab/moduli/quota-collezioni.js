// Products › Collections (ticket 13, passaggio C, 23/12/2026): quota delle vendite e pezzi venduti per collezione negli ultimi
// 30 giorni. Il bundle `products` passa i componenti a creaQuota() (tools/bundle-t13.mjs); i conti sono `perCollezione` di
// moduli/vendite.mjs, dagli ordini del pannello (veri in demo e nei dati reali).
//
// Quota: barra sottile e una riga di testo in ogni scheda. Le collezioni possono avere prodotti in comune, quindi ogni scheda
// ha la sua barra e non c'è una barra unica divisa. Grafico: barre orizzontali dalla più venduta, un colore solo (i nomi
// lunghi non starebbero sotto colonne verticali sul telefono); il valore è scritto accanto a ogni barra.
import { perCollezione, TESTI_COLLEZIONI as T } from './vendite.mjs';

/** k: { R (runtime jsx del kit), stato () => stato del kit, ora () => orologio del pannello, Vuoto, fmt: {perc, num} } */
export function creaQuota(k) {
  const { R, fmt } = k;
  const j = R.jsx, js = R.jsxs;
  const barra = quota => j('span', { className: 'il-coll__barra', 'aria-hidden': 'true', children: j('i', { style: { width: `${Math.min(1, quota) * 100}%` } }) });

  /** Conti di tutte le schede, da fare una volta per disegno: {righe, di(id)}. */
  function calcola() {
    const { righe } = perCollezione(k.stato(), k.ora(), 30);
    const per = new Map(righe.map(r => [r.id, r]));
    return { righe, di: id => per.get(id) ?? { id, nome: '', ricavi: 0, pezzi: 0, quota: 0 } };
  }

  function Quota({ riga }) {
    return js('div', { className: 'il-coll__quota', children: [barra(riga.quota), j('small', { children: T.quota(fmt.perc(riga.quota), riga.pezzi) })] });
  }

  function Grafico({ righe }) {
    if (!righe.length) return null;
    const ordinate = [...righe].sort((a, b) => b.pezzi - a.pezzi);
    const max = ordinate[0].pezzi;
    return js('section', { className: 'card il-coll__grafico', 'aria-label': T.titolo, children: [
      j('div', { className: 'chead', children: js('div', { className: 'chead__text', children: [j('h2', { children: T.titolo }), j('p', { children: T.sotto })] }) }),
      max > 0
        ? j('ul', { className: 'il-motivi', children: ordinate.map(r => js('li', { children: [
          js('div', { className: 'il-motivi__riga', children: [j('span', { translate: 'no', children: r.nome }), j('b', { children: fmt.num(r.pezzi) })] }),
          barra(r.pezzi / max),
        ] }, r.id)) })
        : j(k.Vuoto, { icon: 'chart', title: T.vuotoTitolo, body: T.vuotoTesto }),
    ] });
  }

  return { calcola, Quota, Grafico };
}
