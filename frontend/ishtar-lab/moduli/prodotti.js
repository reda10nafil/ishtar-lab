// Prodotti (ticket 17, 23/12/2026): i pezzi di Catalogo, Inventario e scheda del prodotto che il bundle `products` prende da
// qui (tools/bundle-t17.mjs), con i componenti e le classi del pannello originale. I conti sono in moduli/prodotti.mjs e
// moduli/vendite.mjs; qui c'è solo la forma.
//
// Inventario (Scorte): la vecchia tabella del bundle, con quattro riquadri (pezzi, valore al costo e alla vendita, quasi
// finiti, esauriti con i nomi), i filtri con i conteggi, il punto di riordino modificabile e la copertura in giorni.
// Accanto alle Scorte, dal ticket 03 dei piani: Movimenti, Riserve e Conteggio (moduli/magazzino.js).
// Scheda: copertura, punto di riordino, merce in arrivo, totali di sempre e recensioni pubblicate.
//
// Le modifiche passano da `muta` del kit come quelle del prezzo: le raccoglie catalogo.js (sincronizza.mjs) e le salva nel
// database. Il punto di riordino si scrive uscendo dal campo o con Invio, mai a ogni tasto.
import { vendutiPerProdotto, pezziAlGiorno } from './vendite.mjs';
import {
  GIORNI, TESTI as T, nelFiltro, ordinaProdotti, perUrgenza, copertura, riquadriScorte, nomiInBreve, leggiRiordino,
  daRiordinare, recensioniDelProdotto, pezziInMagazzino,
} from './prodotti.mjs';
import { quandoRecensione } from './recensioni.mjs';
import { creaMagazzino, modalita } from './magazzino.js';
import { TESTI as TM } from './magazzino.mjs';
import { cambiaSelezione, svuotaSelezione, ascoltaSelezione, presenti } from './selezione.mjs';

const RECENSIONI_IN_SCHEDA = 3;

/**
 * k: { R (runtime jsx del kit), L (React), stato () => stato del kit, ora () => orologio del pannello, livello (p → out|low|ok),
 *      muta, registra, avvisa (stato, registro attività e avvisi del kit), usaEntrata, entraSchede, entraRighe, trova (animazioni),
 *      Icona, Numero, Seg, Passo, Barra, Miniatura, Vuoto, Spunta (casella del kit: label, checked, onChange),
 *      fmt: {soldi (senza decimali), decimali, perc, num} }
 */
export function creaProdotti(k) {
  const { R, L, fmt } = k;
  const j = R.jsx, js = R.jsxs;

  /** Venduti degli ultimi 30 giorni, da calcolare una volta per disegno: {mappa, di(id)}. */
  function conti() {
    const mappa = vendutiPerProdotto(k.stato(), k.ora(), GIORNI);
    return { mappa, di: id => mappa.get(id)?.pezzi ?? 0 };
  }

  // ─── Rifornimento e punto di riordino: gli stessi nella tabella e nella scheda ───
  function riordina(p) {
    const n = daRiordinare(p);
    k.muta(() => { p.incoming += n; k.registra(`restocked ${n} ${p.name}`, 'box', 'products/inventory'); });
    k.avvisa(T.riordinato(n, p.name), { undo: () => k.muta(() => { p.incoming -= n; }) });
  }

  function ricevi(p) {
    const n = p.incoming;
    k.muta(() => { p.stock += n; p.incoming = 0; k.registra(`shelved ${n} ${p.name}`, 'box', 'products/inventory'); });
    k.avvisa(T.ricevuto(n, p.name), { undo: () => k.muta(() => { p.stock -= n; p.incoming += n; }) });
  }

  const Rifornisci = ({ p }) => (p.incoming > 0
    ? js('button', { type: 'button', className: 'btn btn--sm btn--primary', onClick: () => ricevi(p), children: [j(k.Icona, { name: 'check' }), T.ricevi(p.incoming)] })
    : js('button', { type: 'button', className: 'btn btn--sm', onClick: () => riordina(p), children: [j(k.Icona, { name: 'box' }), T.riordina] }));

  function Riordino({ p }) {
    const [testo, scrivi] = L.useState(String(p.reorder));
    // Un valore arrivato da fuori (server, annulla) sostituisce quello del campo.
    L.useEffect(() => { scrivi(String(p.reorder)); }, [p.reorder]);
    const salva = () => {
      const n = leggiRiordino(testo), prima = p.reorder;
      if (n === null) k.avvisa(T.riordinoSbagliato, { warn: true });
      if (n === null || n === prima) { scrivi(String(prima)); return; }
      k.muta(() => { p.reorder = n; k.registra(`set the reorder point of ${p.name} to ${n}`, 'box', 'products/inventory'); });
      k.avvisa(T.riordinoCambiato(p.name, n), { undo: () => k.muta(() => { p.reorder = prima; }) });
    };
    // Invio esce dal campo, e uscendo si salva: un solo punto di salvataggio.
    return j('form', { className: 'pd__priceform il-prod__riordino', onSubmit: e => { e.preventDefault(); e.currentTarget.querySelector('input').blur(); },
      children: j('input', { className: 'input', inputMode: 'numeric', autoComplete: 'off', value: testo, onChange: e => scrivi(e.target.value), onBlur: salva,
        onKeyDown: e => { if (e.key === 'Escape' && testo !== String(p.reorder)) { e.stopPropagation(); scrivi(String(p.reorder)); } }, 'aria-label': T.riordinoDi(p.name) }) });
  }

  // ─── Catalogo ───
  const Ordina = ({ valore, cambia }) => js('label', { className: 'il-prod__ordina', children: [
    j('span', { className: 'muted', children: T.ordina }),
    j('select', { className: 'select', value: valore, onChange: e => cambia(e.target.value), children: T.criteri.map(([id, nome]) => j('option', { value: id, children: nome }, id)) }),
  ] });

  // Sotto il nome nella tessera: venduti in 30 giorni e, se l'elenco mescola gli stati, che è una bozza.
  const Venduti = ({ p, pezzi, stato }) => js('small', { className: 'il-prod__venduti', children: [
    j('span', { children: T.venduti30(pezzi) }), stato === 'correnti' && p.status === 'draft' ? j('span', { children: T.bozza }) : null,
  ] });

  const sottoSku = (p, stato) => (stato === 'correnti' && p.status === 'draft' ? `${p.sku} · ${T.bozza}` : p.sku);

  // ─── Modifiche in blocco (ticket 06 dei piani, CAT-05): spunte nella vista a elenco, come nella pagina Ordini ───
  // Le tessere della griglia sono collegamenti alla scheda: non hanno una casella dentro, mostrano solo che sono scelte.
  // La finestra con anteprima, scrittura e storico è catalogo/blocco.js (window.IshtarCatalog.blocco).
  function usaSelezione() {
    const [, ridisegna] = L.useReducer(n => n + 1, 0);
    L.useEffect(() => ascoltaSelezione(ridisegna), []);
    return presenti(k.stato().products);
  }

  const SpuntaTutti = ({ mostrati, sel }) => j('th', { style: { width: 40 }, children: j(k.Spunta, { label: T.selezionaMostrati,
    checked: mostrati.length > 0 && mostrati.every(p => sel.has(p.id)),
    onChange: v => cambiaSelezione(s => { for (const p of mostrati) v ? s.add(p.id) : s.delete(p.id); }) }) });

  const SpuntaRiga = ({ p, sel }) => j('td', { className: 'hide-sm', onClick: e => e.stopPropagation(), children: j(k.Spunta, {
    label: T.seleziona(p.name), checked: sel.has(p.id), onChange: v => cambiaSelezione(s => { v ? s.add(p.id) : s.delete(p.id); }) }) });

  // Barra sopra l'elenco, solo con almeno un prodotto scelto. Dice anche quanti scelti non si vedono con i filtri di adesso.
  function Blocco({ mostrati, sel }) {
    if (!sel.size) return null;
    const visti = new Set(mostrati.map(p => p.id)), fuori = [...sel].filter(id => !visti.has(id)).length;
    const scelti = k.stato().products.filter(p => sel.has(p.id)), daConfermare = scelti.filter(p => nelFiltro(p, 'da-confermare'));
    const apri = (elenco, opzioni) => window.IshtarCatalog?.blocco?.(elenco.map(p => p.id), opzioni);
    return js('div', { className: 'bulk il-blocco', role: 'region', 'aria-label': T.prodottiSelezionati, children: [
      j('b', { children: T.selezionati(sel.size) }),
      fuori ? j('span', { className: 'muted', children: T.nonMostrati(fuori) }) : null,
      js('button', { type: 'button', className: 'btn btn--sm btn--primary', onClick: () => apri(scelti), children: [j(k.Icona, { name: 'edit' }), T.modificaInBlocco] }),
      daConfermare.length ? js('button', { type: 'button', className: 'btn btn--sm', onClick: () => apri(daConfermare, { azione: { tipo: 'conferma' } }),
        children: [j(k.Icona, { name: 'check' }), T.confermaPrezzi(daConfermare.length)] }) : null,
      j('button', { type: 'button', className: 'btn btn--sm btn--ghost', onClick: svuotaSelezione, children: T.annullaSelezione }),
    ] });
  }

  // ─── Inventario ───
  const Riquadro = ({ icona, tono, nome, valore, formato, sotto }) => js('div', { className: 'ostat glass', children: [
    j('span', { className: `ostat__ico tone--${tono}`, children: j(k.Icona, { name: icona }) }),
    js('span', { className: 'il-prod__riquadro', children: [
      valore === null ? j('span', { className: 'ostat__v', children: '—' }) : j(k.Numero, { value: valore, format: formato, className: 'ostat__v' }), j('small', { children: nome }),
      j('small', { className: 'il-prod__sotto', translate: 'no', title: sotto, children: sotto }),
    ] }),
  ] });

  const mag = creaMagazzino(k);
  // Passando da dati demo a reali si riparte da capo: niente di ciò che era a schermo vale per gli altri dati.
  const Scorte = () => { const modo = modalita(); return j(Inventario, { modo }, modo); };

  function Inventario({ modo }) {
    const [vista, vai] = L.useState('scorte'), [cerca, scrivi] = L.useState('');
    const [bozza, metti, contati] = mag.usaBozza(modo);
    const storia = p => { scrivi(p.sku); vai('movimenti'); };
    return js(R.Fragment, { children: [
      j('div', { className: 'toolbar il-mag__viste', children: j(k.Seg, { label: TM.vista, value: vista, onChange: v => { scrivi(''); vai(v); }, options: TM.viste(contati) }) }),
      vista === 'movimenti' ? j(mag.Movimenti, { modo, cerca, scrivi }) : vista === 'riserve' ? j(mag.Riserve, { modo })
        : vista === 'conteggio' ? j(mag.Conteggio, { modo, bozza, metti }) : j(Scaffali, { storia: modo === 'reale' ? storia : null, reale: modo === 'reale' }),
    ] });
  }

  function Scaffali({ storia, reale }) {
    const rif = L.useRef(null);
    const [scelto, scegli] = L.useState('all');
    const c = conti();
    const elenco = k.stato().products.filter(p => nelFiltro(p, 'correnti'));
    const r = riquadriScorte(elenco, k.livello, c.mappa, { soloVeri: reale });
    const inArrivo = elenco.filter(p => p.incoming > 0).length;
    const filtro = scelto === 'arrivo' && !inArrivo ? 'all' : scelto; // ricevuta tutta la merce, il filtro sparisce
    const righe = perUrgenza(elenco.filter(p => filtro === 'all' || (filtro === 'arrivo' ? p.incoming > 0 : k.livello(p) === filtro)), c.mappa);
    k.usaEntrata(rif, e => { k.entraSchede(k.trova(e, '.card, .ostat')); k.entraRighe(k.trova(e, 'tbody tr'), { stagger: 0.025, delay: 0.2 }); }, [filtro]);
    const t = T.colonne;

    return js('div', { ref: rif, children: [
      js('div', { className: 'ostats', children: [
        j(Riquadro, { icona: 'box', tono: 'info', nome: T.sugliScaffali, valore: r.pezzi, formato: fmt.num, sotto: T.suProdotti(r.prodotti, r.inArrivo) }),
        j(Riquadro, { icona: 'coins', tono: 'accent', nome: T.alCosto, valore: r.costo, formato: fmt.soldi,
          sotto: [r.vendita === null ? null : T.allaVendita(fmt.soldi(r.vendita)), r.daConfermare ? T.daConfermare(r.daConfermare) : null].filter(Boolean).join(' · ') }),
        j(Riquadro, { icona: 'alert', tono: 'warn', nome: T.quasiFiniti, valore: r.bassi, formato: fmt.num, sotto: T.soglia }),
        j(Riquadro, { icona: 'close', tono: 'bad', nome: T.esauriti, valore: r.esauriti.length, formato: fmt.num, sotto: nomiInBreve(r.esauriti) || T.nessunEsaurito }),
      ] }),
      js('section', { className: 'card card--flush', children: [
        js('div', { className: 'chead', children: [
          js('div', { className: 'chead__text', children: [j('h2', { children: T.scorte }), j('p', { children: T.scorteSotto })] }),
          j(k.Seg, { label: T.mostra, value: filtro, onChange: scegli, options: T.filtri(elenco.length, r.bassi, r.esauriti.length, inArrivo) }),
        ] }),
        righe.length
          ? j('div', { className: 'table-wrap', children: js('table', { className: 'table table--stack inv-table il-prod__tabella', children: [
            j('thead', { children: js('tr', { children: [
              j('th', { children: t.prodotto }), j('th', { children: t.livello }), j('th', { children: t.riordino }), j('th', { className: 'r', children: t.venduti }),
              j('th', { className: 'r', children: t.copertura }), j('th', { children: t.conteggio }), j('th', { className: 'r', children: t.rifornimento }),
            ] }) }),
            j('tbody', { children: righe.map(p => j(Riga, { p, pezzi: c.di(p.id), storia }, p.id)) }),
          ] }) })
          : j(k.Vuoto, { icon: 'check', title: T.vuoto, body: T.vuotoTesto[filtro] }),
      ] }),
    ] });
  }

  function Riga({ p, pezzi, storia }) {
    const t = T.colonne, stato = k.livello(p), dura = copertura(p, pezzi);
    const tono = dura.tipo === 'esaurito' || dura.giorni < 7 ? 'bad' : dura.giorni < 14 ? 'warn' : '';
    return js('tr', { children: [
      j('td', { children: js('a', { className: 'cell il-prod__nome', href: `#/products/catalogue/${p.id}`, title: p.name, children: [
        j(k.Miniatura, { pid: p.id, size: 'sm' }),
        js('span', { className: 'cell__text', children: [j('b', { translate: 'no', children: p.name }), j('small', { children: p.kind })] }),
      ] }) }),
      j('td', { 'data-label': t.livello, children: js('span', { className: 'inv-level', children: [
        j(k.Barra, { value: p.stock, max: Math.max(p.reorder * 2.5, p.stock), tone: stato === 'ok' ? undefined : stato }),
        j('small', { className: stato === 'ok' ? 'muted' : stato === 'low' ? 'warn' : 'bad', children: p.stock }),
      ] }) }),
      j('td', { 'data-label': t.riordino, children: j(Riordino, { p }) }),
      j('td', { className: 'r', 'data-label': t.venduti, children: pezzi }),
      j('td', { className: `r ${tono}`, 'data-label': t.copertura, title: dura.tipo === 'fermo' ? T.fermo : undefined, children: T.copertura(dura) }),
      j('td', { 'data-label': t.conteggio, children: j(k.Passo, { label: T.pezziDi(p.name), value: p.stock,
        onDec: () => k.muta(() => { p.stock = Math.max(0, p.stock - 1); }), onInc: () => k.muta(() => { p.stock++; }) }) }),
      j('td', { className: 'r', 'data-label': t.rifornimento, children: !storia ? j(Rifornisci, { p }) : js('span', { className: 'il-mag__azioni', children: [
        j(Rifornisci, { p }), j('button', { type: 'button', className: 'ibtn ibtn--sm ibtn--flat', title: TM.movimenti, 'aria-label': TM.movimentiDi(p.name), onClick: () => storia(p), children: j(k.Icona, { name: 'list' }) }),
      ] }) }),
    ] });
  }

  // ─── Scheda del prodotto ───
  const voce = (nome, sotto, comando) => js('div', { className: 'row-set', children: [
    js('span', { className: 'row-set__text', children: [j('b', { children: nome }), j('small', { children: sotto })] }), comando,
  ] });

  /** Righe della scheda sotto le scorte: punto di riordino e merce in arrivo. */
  const Rifornimento = ({ p }) => js(R.Fragment, { children: [
    voce(T.riordino, T.riordinoAiuto, j(Riordino, { p })),
    voce(T.inArrivo, p.incoming > 0 ? T.pezzi(p.incoming) : T.nienteInArrivo, j(Rifornisci, { p })),
  ] });

  const durata = p => T.dura(copertura(p, conti().di(p.id)), T.disponibili(p.stock));

  function DaSempre({ p }) {
    const x = vendutiPerProdotto(k.stato(), k.ora(), 36500).get(p.id) ?? { pezzi: 0, ricavi: 0 };
    const coppia = (nome, valore) => [j('dt', { children: nome }, `${nome}t`), j('dd', { children: valore }, `${nome}d`)];
    return js(R.Fragment, { children: [
      j('div', { className: 'section-label', children: T.daSempre }),
      j('dl', { className: 'dl', children: [
        ...coppia(T.pezziVenduti, fmt.num(x.pezzi)), ...coppia(T.ricavi, fmt.decimali(x.ricavi)),
        ...coppia(T.costoUnitario, Number.isFinite(p.cost) ? fmt.decimali(p.cost) : '—'),
      ] }),
    ] });
  }

  const Stelle = ({ voto }) => j('span', { className: 'stars il-rec__stelle', role: 'img', 'aria-label': T.stelle(voto),
    children: [1, 2, 3, 4, 5].map(i => j('i', { className: i <= voto ? '' : 'il-rec__spenta', children: j(k.Icona, { name: 'star' }) }, i)) });

  function Recensioni({ p }) {
    const { elenco, media } = recensioniDelProdotto(k.stato().reviews, p.id);
    return js(R.Fragment, { children: [
      j('div', { className: 'section-label', children: T.recensioni }),
      elenco.length
        ? js('div', { className: 'il-prod__recensioni', children: [
          j('small', { className: 'muted', children: T.mediaRecensioni(media, elenco.length) }),
          ...elenco.slice(0, RECENSIONI_IN_SCHEDA).map(r => js('article', { children: [
            j(Stelle, { voto: r.rating }), r.title ? j('b', { translate: 'no', children: r.title }) : null, j('p', { translate: 'no', children: r.body }),
            js('small', { className: 'muted', translate: 'no', children: [r.name, ' · ', quandoRecensione(r.publishedT ?? r.t, k.ora())] }),
          ] }, r.id)),
          elenco.length > RECENSIONI_IN_SCHEDA ? j('a', { className: 'linkbtn', href: '#/customers/reviews', children: T.tutteLeRecensioni }) : null,
        ] })
        : j('p', { className: 'muted il-prod__vuoto', children: T.nessunaRecensione }),
    ] });
  }

  return {
    testi: T, conti, Ordina, Venduti, Scorte, Rifornimento, DaSempre, Recensioni, nelFiltro, sottoSku, durata,
    usaSelezione, SpuntaTutti, SpuntaRiga, Blocco,
    // Scelta «Prezzi da confermare» nel filtro di stato: solo se serve, o se è quella scelta adesso.
    statoDaConfermare: (prodotti, stato) => (stato === 'da-confermare' || prodotti.some(p => nelFiltro(p, 'da-confermare')) ? [{ id: 'da-confermare', label: T.prezziDaConfermare }] : []),
    ordina: (elenco, criterio, c) => ordinaProdotti(elenco, criterio, c.mappa),
    ultimi14: id => pezziAlGiorno(k.stato(), k.ora(), id, 14),
    // Il livello si legge anche nel testo, non solo dal colore dell'etichetta.
    giacenza: p => ({ out: T.esaurito, low: T.scorteBasse(p.stock) })[k.livello(p)] ?? T.disponibili(p.stock),
    margine: p => (p.price > 0 && Number.isFinite(p.cost) ? fmt.perc(1 - p.cost / p.price) : '—'),
    sottotitolo: prodotti => { const correnti = prodotti.filter(p => nelFiltro(p, 'correnti')); return T.sottotitolo(correnti.length, correnti.filter(p => p.status === 'active').length); },
    prodottiEPezzi: prodotti => T.prodottiEPezzi(prodotti.length, pezziInMagazzino(prodotti)),
  };
}
