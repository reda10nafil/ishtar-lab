// Magazzino nel pannello (piani, ticket 03, 23/12/2026): Movimenti, Riserve e Conteggio, accanto alle Scorte di Prodotti ›
// Inventario (moduli/prodotti.js). Componenti e classi sono quelli del pannello; conti e testi in moduli/magazzino.mjs.
//
// Dati reali: si legge e si scrive direttamente su /api/m/magazzino, come ricevute.js, senza passare dallo stato del pannello:
// storico e riserve non servono ad altre pagine. Dopo un conteggio si rilegge il catalogo, così le scorte tornano uguali
// dappertutto. Prima di ogni lettura partono le modifiche ancora in coda, altrimenti l'ultimo clic non ci sarebbe.
// Dati demo: nessuna chiamata. Il conteggio lavora sulle scorte del browser; storico e riserve dicono perché sono vuoti.
import { conferma, finestra, h } from './board.js';
import { quandoRecensione } from './recensioni.mjs';
import { ID_PROPRIETARIO } from './sistema.mjs';
import { scarica } from './scarica.js';
import { data } from '../lingua/lingua.mjs';
import {
  TESTI as T, RIGHE_PER_CONTEGGIO, bozzaVuota, cambiateIntanto, cercaRighe, confronto, conSegno, conteggioDi, corpoConteggio, csvVerbale,
  daRicontare, inOrdine, leggiBozza, leggiContati, leggiVerbale, motivoMovimento, nomeDi, notaLeggibile, notaRiserva, nuovaRiserva,
  quantitaMossa, rigaCercata, righeDemo, segnaContati, verbaleDa, verbaleDemo,
} from './magazzino.mjs';

const PAGINA = 50;
const BOZZA = 'ishtar:conteggio', VERBALE = 'ishtar:conteggio-verbale';
const dalBrowser = k => { try { return localStorage.getItem(k); } catch { return null; } };
const nelBrowser = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* spazio non disponibile: la bozza resta finché la pagina è aperta */ } };

const api = (via, metodo, corpo) => window.IshtarModuli.apiServer(`/api/m/magazzino${via}`, metodo, corpo);
const salvaCoda = async () => { await window.IshtarCatalog?.inAttesa?.(); };
export const modalita = () => (window.IshtarModuli?.modalita === 'reale' ? 'reale' : 'demo');

/** k: gli stessi pezzi del kit che riceve creaProdotti (moduli/prodotti.js). */
export function creaMagazzino(k) {
  const { R, L } = k;
  const j = R.jsx, js = R.jsxs;
  const chi = email => nomeDi(email, k.stato().staff);
  const quando = ts => quandoRecensione(Date.parse(ts), k.ora());
  const correnti = () => k.stato().products.filter(p => p.status !== 'archived');

  // ─── Pezzi comuni ───
  const Bottone = ({ icona, testo, tipo = '', ...altro }) => js('button', { type: 'button', className: `btn btn--sm ${tipo}`.trim(), ...altro, children: [icona ? j(k.Icona, { name: icona }) : null, testo] });

  const Cerca = ({ valore, cambia, etichetta = T.cerca, campo, ...altro }) => js('div', { className: 'inwrap', children: [
    j(k.Icona, { name: 'search' }),
    j('input', { ref: campo, className: 'input', type: 'search', autoComplete: 'off', value: valore, placeholder: etichetta, 'aria-label': etichetta, onChange: e => cambia(e.target.value), ...altro }),
  ] });

  /** Articolo come nelle altre tabelle; se il prodotto è nel catalogo porta alla sua scheda. */
  function Articolo({ x, collega = true, nota }) {
    const p = x.sku ? k.stato().products.find(q => q.sku === x.sku) : null;
    const dentro = [
      p ? j(k.Miniatura, { pid: p.id, size: 'sm' }, 'm') : null,
      js('span', { className: 'cell__text', children: [
        j('b', { translate: 'no', children: x.prodotto || x.sku || '—' }),
        j('small', { translate: 'no', children: [x.sku, x.variante].filter(Boolean).join(' · ') }),
        nota ? j('small', { className: 'il-mag__riconta', children: nota }) : null,
      ] }, 't'),
    ];
    return p && collega
      ? j('a', { className: 'cell il-prod__nome', href: `#/products/catalogue/${p.id}`, title: x.prodotto, children: dentro })
      : j('span', { className: 'cell il-prod__nome', title: x.prodotto, children: dentro });
  }

  const Tabella = ({ classe, colonne, righe }) => j('div', { className: 'table-wrap', children: js('table', { className: `table table--stack inv-table il-mag__tabella ${classe}`, children: [
    j('thead', { children: j('tr', { children: colonne.map(([nome, destra]) => j('th', { className: destra ? 'r' : undefined, children: nome }, nome)) }) }),
    j('tbody', { children: righe }),
  ] }) });

  const Altri = ({ n, totale, carica }) => (n < totale ? js('div', { className: 'more-row il-mag__altri', children: [
    j('span', { className: 'muted', children: T.altri(n, totale) }), j(Bottone, { testo: T.mostraAltri, onClick: carica }),
  ] }) : null);

  const Attesa = () => j('p', { className: 'muted il-mag__attesa', role: 'status', children: T.attesa });
  const Errore = ({ titolo, testo, riprova }) => j(k.Vuoto, { icon: 'alert', title: titolo, body: testo, children: j(Bottone, { testo: T.riprova, onClick: riprova }) });
  const differenza = n => j('b', { className: n > 0 ? 'il-mag__su' : n < 0 ? 'bad' : 'muted', children: conSegno(n) });

  function Scheda({ titolo, sotto, comandi, children }) {
    const rif = L.useRef(null);
    k.usaEntrata(rif, e => k.entraSchede(k.trova(e, '.card')), []);
    return j('div', { ref: rif, children: js('section', { className: 'card card--flush il-mag', children: [
      js('div', { className: 'chead', children: [js('div', { className: 'chead__text', children: [j('h2', { children: titolo }), j('p', { children: sotto })] }), comandi ?? null] }),
      children,
    ] }) });
  }

  function usaRitardo(valore, ms = 300) {
    const [fermo, ferma] = L.useState(valore);
    L.useEffect(() => { const x = setTimeout(() => ferma(valore), ms); return () => clearTimeout(x); }, [valore]);
    return fermo;
  }

  /** Elenco letto a pagine dal server. Una risposta superata da una ricerca più recente si butta; le righe di un altro `gruppo`
   *  (riserve attive o liberate) non si mostrano mentre arrivano quelle giuste. */
  const VUOTO = { voci: null, totale: 0, errore: '', dati: {}, gruppo: '' };
  function usaElenco(via, campo, dipende, gruppo = '') {
    const [tutto, metti] = L.useState(VUOTO);
    const s = tutto.gruppo === gruppo ? tutto : VUOTO;
    const giro = L.useRef(0);
    const leggi = async prima => {
      const mio = ++giro.current;
      try {
        if (!prima.length) await salvaCoda();
        const d = await api(via(prima.length));
        if (mio === giro.current) metti({ voci: [...prima, ...d[campo]], totale: d.conteggio, errore: '', dati: d, gruppo });
      } catch (e) { if (mio === giro.current) metti(x => ({ ...x, voci: prima, errore: e.message, gruppo })); }
    };
    L.useEffect(() => { leggi([]); return () => { giro.current++; }; }, dipende);
    return { ...s, rileggi: () => leggi([]), altri: () => leggi(s.voci) };
  }

  // ─── Movimenti ───
  const SoloReali = ({ titolo, sotto, testo, icona }) => j(Scheda, { titolo, sotto, children: j(k.Vuoto, { icon: icona, title: T.soloReali, body: testo }) });

  function MovimentiReali({ cerca, scrivi }) {
    const [tipo, scegli] = L.useState('');
    const q = usaRitardo(cerca.trim());
    const e = usaElenco(da => `/movimenti?limit=${PAGINA}&offset=${da}${q ? `&q=${encodeURIComponent(q)}` : ''}${tipo ? `&tipo=${tipo}` : ''}`, 'movimenti', [q, tipo]);
    const c = T.colonneMovimenti;
    return js(Scheda, { titolo: T.movimenti, sotto: T.movimentiSotto, children: [
      js('div', { className: 'il-mag__barra', children: [j(Cerca, { valore: cerca, cambia: scrivi }), j(k.Seg, { label: T.tipo, value: tipo, onChange: scegli, options: T.tipi })] }),
      e.voci === null ? j(Attesa, {})
        : e.errore && !e.voci.length ? j(Errore, { titolo: T.movimentiErrore, testo: e.errore, riprova: e.rileggi })
          : !e.voci.length ? j(k.Vuoto, { icon: 'list', title: T.nessunMovimento, body: T.nessunMovimentoTesto(q || tipo) })
            : js(R.Fragment, { children: [
              j(Tabella, { classe: 'il-mag__movimenti', colonne: [[c.prodotto], [c.quando], [c.cosa], [c.quantita, true], [c.differenza, true], [c.chi]],
                righe: e.voci.map(m => j(Movimento, { m }, `${m.id}|${m.articolo_id}|${m.deposito}`)) }),
              j(Altri, { n: e.voci.length, totale: e.totale, carica: e.altri }),
            ] }),
    ] });
  }

  function Movimento({ m }) {
    const c = T.colonneMovimenti, x = quantitaMossa(m), nota = notaLeggibile(m.nota), conta = conteggioDi(m);
    // La nota «In arrivo +24 (ora 24)» ripete le due colonne accanto: si mostra solo se sono i pezzi sugli scaffali a muoversi.
    const testo = x.arrivo && !nota.propria ? '' : nota.testo;
    // «Altro» non dice niente quando il server ha scritto che cos'è stato: un ordine preparato, una vendita in cassa.
    const parlante = m.motivo === 'altro' && m.tipo !== 'conteggio' && testo && !nota.propria;
    return js('tr', { children: [
      j('td', { children: j(Articolo, { x: m }) }),
      j('td', { 'data-label': c.quando, children: j('span', { className: 'il-mag__quando', children: quando(m.quando) }) }),
      j('td', { 'data-label': c.cosa, children: js('span', { className: 'il-mag__due', children: [
        j('b', { children: parlante ? testo : motivoMovimento(m) }), testo && !parlante ? j('small', { translate: nota.propria ? 'no' : undefined, title: testo, children: testo }) : null,
        conta ? j('small', { translate: 'no', children: conta }) : null,
      ] }) }),
      j('td', { className: 'r', 'data-label': c.quantita, children: js('span', { className: 'il-mag__due', children: [
        j('span', { children: `${x.prima} → ${x.dopo}` }), x.arrivo ? j('small', { children: T.inArrivo }) : null,
      ] }) }),
      j('td', { className: 'r', 'data-label': c.differenza, children: differenza(x.differenza) }),
      j('td', { 'data-label': c.chi, children: j('span', { className: 'il-mag__chi', translate: 'no', title: chi(m.chi), children: chi(m.chi) }) }),
    ] });
  }

  const Movimenti = p => (p.modo === 'reale' ? j(MovimentiReali, p) : j(SoloReali, { titolo: T.movimenti, sotto: T.movimentiSotto, testo: T.movimentiDemo, icona: 'list' }));

  // ─── Riserve ───
  function RiserveReali() {
    const [quali, scegli] = L.useState('attive'), [cerca, scrivi] = L.useState(''), [occupato, occupa] = L.useState(false);
    const q = usaRitardo(cerca.trim());
    const e = usaElenco(da => `/riserve?limit=${PAGINA}&offset=${da}&stato=${quali}${q ? `&q=${encodeURIComponent(q)}` : ''}`, 'riserve', [quali, q], quali);
    const attive = quali === 'attive', c = T.colonneRiserve, scadute = attive ? e.dati.scadute ?? 0 : 0;
    // Una scrittura alla volta; comunque finisca si rilegge, perché l'elenco può essere cambiato anche altrove.
    const scriviSu = async (lavoro, fatto) => {
      occupa(true);
      try { k.avvisa(fatto(await lavoro())); } catch (x) { k.avvisa(x.message, { warn: true }); } finally { occupa(false); e.rileggi(); }
    };
    const libera = async r => {
      if (await conferma({ titolo: T.confermaTitolo, testo: T.confermaTesto(r.quantita, r.prodotto || r.sku), si: T.libera })) await scriviSu(() => api(`/riserve/${encodeURIComponent(r.id)}`, 'DELETE'), () => T.liberata(r.prodotto || r.sku));
    };
    const aggiungi = async () => {
      occupa(true);
      let righe;
      try { await salvaCoda(); righe = (await api('?tutte=1')).righe; } catch (x) { k.avvisa(x.message, { warn: true }); return; } finally { occupa(false); }
      const corpo = await chiediRiserva(inOrdine(righe.filter(r => r.disponibili > 0)));
      const riga = corpo && righe.find(r => r.articolo_id === corpo.articolo_id && r.deposito_id === corpo.deposito_id);
      if (corpo) await scriviSu(() => api('/riserve', 'POST', corpo), () => T.messaDaParte(corpo.quantita, riga.prodotto || riga.sku));
    };
    return js(Scheda, { titolo: T.riserve, sotto: attive ? T.riserveSotto(e.dati.unita ?? 0) : T.rilasciateSotto,
      comandi: js('div', { className: 'il-mag__comandi', children: [
        scadute ? j(Bottone, { icona: 'undo', testo: T.liberaScadute(scadute), disabled: occupato, onClick: () => scriviSu(() => api('/riserve/scadute', 'POST', {}), d => T.liberate(d.rilasciate, d.rimaste)) }) : null,
        j(Bottone, { icona: 'plus', testo: T.mettiDaParte, tipo: 'btn--primary', disabled: occupato, onClick: aggiungi }),
      ] }),
      children: [
        js('div', { className: 'il-mag__barra', children: [j(Cerca, { valore: cerca, cambia: scrivi }), j(k.Seg, { label: T.statoRiserve, value: quali, onChange: scegli, options: T.statiRiserve })] }),
        e.voci === null ? j(Attesa, {})
          : e.errore && !e.voci.length ? j(Errore, { titolo: T.riserveErrore, testo: e.errore, riprova: e.rileggi })
            : !e.voci.length ? j(k.Vuoto, { icon: 'box', title: q ? T.nienteTrovato : attive ? T.nessunaRiserva : T.nessunaLiberata, body: q ? T.nessunMovimentoTesto(q) : attive ? T.nessunaRiservaTesto : T.nessunaLiberataTesto })
              : js(R.Fragment, { children: [
                j(Tabella, { classe: 'il-mag__riserve',
                  colonne: attive ? [[c.prodotto], [c.pezzi, true], [c.per], [c.dal], [c.scade], [c.azioni, true]] : [[c.prodotto], [c.pezzi, true], [c.per], [c.liberata], [c.perche]],
                  righe: e.voci.map(r => (attive ? j(RigaRiserva, { r, occupato, libera }, r.id) : j(RigaLiberata, { r }, r.id))) }),
                j(Altri, { n: e.voci.length, totale: e.totale, carica: e.altri }),
              ] }),
      ] });
  }

  function PerChi({ r }) {
    const ordine = r.ordine ? (k.stato().orders ?? []).find(o => String(o.n ?? o.id) === String(r.ordine)) : null, nota = notaRiserva(r);
    return js('span', { className: 'il-mag__due', children: r.origine === 'ordine'
      ? [ordine ? j('a', { className: 'linkbtn', href: `#/orders/all/${encodeURIComponent(ordine.id)}`, children: T.ordine(r.ordine) }, 'o') : j('b', { children: T.ordine(r.ordine) }, 'o')]
      : [nota ? j('b', { translate: 'no', title: nota, children: nota }, 'n') : j('b', { children: T.aMano }, 'n'), r.creata_da ? j('small', { translate: 'no', children: chi(r.creata_da) }, 'c') : null] });
  }

  function RigaRiserva({ r, occupato, libera }) {
    const c = T.colonneRiserve, aMano = r.origine === 'manuale';
    return js('tr', { children: [
      j('td', { children: j(Articolo, { x: r }) }),
      j('td', { className: 'r', 'data-label': c.pezzi, children: r.quantita }),
      j('td', { 'data-label': c.per, children: j(PerChi, { r }) }),
      j('td', { 'data-label': c.dal, children: quando(r.creata_il) }),
      j('td', { 'data-label': c.scade, children: r.scaduta ? j('span', { className: 'pill pill--warn', title: data(r.scade_il), children: T.scaduta }) : r.scade_il ? data(r.scade_il) : j('span', { className: 'muted', children: aMano ? T.senzaScadenza : T.conOrdine }) }),
      j('td', { className: 'r', 'data-label': aMano ? c.azioni : undefined, children: aMano ? j(Bottone, { testo: T.libera, 'aria-label': T.liberaDi(r.prodotto || r.sku), disabled: occupato, onClick: () => libera(r) }) : null }),
    ] });
  }

  function RigaLiberata({ r }) {
    const c = T.colonneRiserve;
    return js('tr', { children: [
      j('td', { children: j(Articolo, { x: r }) }),
      j('td', { className: 'r', 'data-label': c.pezzi, children: r.quantita }),
      j('td', { 'data-label': c.per, children: j(PerChi, { r }) }),
      j('td', { 'data-label': c.liberata, children: js('span', { className: 'il-mag__due', children: [j('span', { children: r.rilascio ? quando(r.rilascio.quando) : '—' }), r.rilascio ? j('small', { translate: 'no', children: chi(r.rilascio.chi) }) : null] }) }),
      j('td', { 'data-label': c.perche, children: T.motiviRilascio[r.rilascio?.motivo] ?? '—' }),
    ] });
  }

  const Riserve = p => (p.modo === 'reale' ? j(RiserveReali, {}) : j(SoloReali, { titolo: T.riserve, sotto: T.riserveSotto(0), testo: T.riserveDemo, icona: 'box' }));

  // ─── Conteggio ───
  function Conteggio({ modo, bozza, metti }) {
    const reale = modo === 'reale';
    const [passo, vai] = L.useState('conta'), [foglio, mettiFoglio] = L.useState({ righe: null, errore: '' }), [occupato, occupa] = L.useState(false);
    const [verbale, mettiVerbale] = L.useState(() => leggiVerbale(dalBrowser(`${VERBALE}:${modo}`)));
    const viva = L.useRef(true), adesso = L.useRef(bozza);
    adesso.current = bozza; // dopo un'attesa vale ciò che è scritto ora, non com'era partendo
    L.useEffect(() => { viva.current = true; leggi(); return () => { viva.current = false; }; }, []);

    // Il foglio appena letto e la bozza senza i numeri superati: ciò che è cambiato mentre si contava va ricontato.
    async function leggi() {
      try {
        if (reale) await salvaCoda();
        const righe = inOrdine(reale ? (await api('?tutte=1')).righe : righeDemo(correnti()));
        if (!viva.current) return null;
        const pulita = daRicontare(adesso.current, cambiateIntanto(adesso.current, righe));
        mettiFoglio({ righe, errore: '' }); metti(pulita);
        return { righe, pulita };
      } catch (e) { if (viva.current) mettiFoglio(x => ({ ...x, errore: e.message })); return null; }
    }

    async function confronta() {
      occupa(true);
      const letto = await leggi();
      occupa(false);
      if (letto && confronto(letto.pulita, letto.righe).contate.length) vai('confronto');
    }

    async function approva(contate) {
      const corpo = corpoConteggio(bozza, contate);
      occupa(true);
      try {
        const nuovo = reale ? verbaleDa(await api('/conteggio', 'POST', corpo), contate, bozza.nota) : nellaDemo(contate);
        nelBrowser(`${VERBALE}:${modo}`, nuovo); metti(bozzaVuota()); mettiVerbale(nuovo); vai('verbale');
        k.avvisa(T.registrato);
        if (reale) await window.IshtarCatalog?.leggi?.().catch(() => window.IshtarCatalog.load()); // il conteggio è già scritto: se la rilettura non riesce la rifà il catalogo
      } catch (e) {
        // Niente è stato scritto: le righe in conflitto si ricontano, le altre restano pronte.
        const conflitti = new Map((e.dati?.conflitti ?? []).map(c => [`${c.articolo_id}@${c.deposito_id}`, c.attuale]));
        if (conflitti.size) {
          mettiFoglio(x => ({ ...x, righe: x.righe.map(r => (Number.isInteger(conflitti.get(r.id)) ? { ...r, giacenza: conflitti.get(r.id) } : r)) }));
          metti(daRicontare(bozza, conflitti.keys()));
        }
        k.avvisa(e.message, { warn: true });
      } finally { if (viva.current) occupa(false); }
    }

    function nellaDemo(contate) {
      const prodotti = new Map(k.stato().products.map(p => [p.id, p])), diverse = contate.filter(x => x.differenza);
      const nuovo = verbaleDemo(bozza, contate, k.stato().staff?.find(x => x.id === ID_PROPRIETARIO)?.email ?? '', k.ora());
      k.muta(() => { for (const x of diverse) prodotti.get(x.riga.articolo_id).stock = x.contata; k.registra(`counted ${contate.length} ${contate.length === 1 ? 'product' : 'products'}`, 'box', 'products/inventory'); });
      return nuovo;
    }

    if (passo === 'verbale' && verbale) return j(Verbale, { v: verbale, nuovo: () => { vai('conta'); leggi(); } });
    if (!foglio.righe) return j(Scheda, { titolo: T.conteggio, sotto: T.contaSotto, children: foglio.errore ? j(Errore, { titolo: T.foglioErrore, testo: foglio.errore, riprova: leggi }) : j(Attesa, {}) });
    const c = confronto(bozza, foglio.righe);
    if (passo === 'confronto' && c.contate.length) return j(Confronto, { c, bozza, metti, occupato, torna: () => vai('conta'), approva: () => approva(c.contate) });
    return j(Foglio, { righe: foglio.righe, c, bozza, metti, occupato, errore: foglio.errore, confronta, ultimo: verbale ? () => vai('verbale') : null });
  }

  function Foglio({ righe, c, bozza, metti, occupato, errore, confronta, ultimo }) {
    const [cerca, scrivi] = L.useState(''), [filtro, filtra] = L.useState('tutti'), [quante, mostra] = L.useState(PAGINA * 2);
    const [, ridisegna] = L.useState(0);
    const rif = L.useRef(null), ricerca = L.useRef(null), vaiA = L.useRef(null);
    // Scrivendo la prima cifra una riga non è più «da contare»: resta comunque lì finché non si cambia filtro.
    const trattenute = L.useRef(new Set());
    const stato = r => (bozza.righe[r.id]?.riconta ? 'riconta' : leggiContati(bozza.righe[r.id]?.testo) === null ? 'mancano' : 'contati');
    const scelto = filtro === 'riconta' && !c.daRicontare && !trattenute.current.size ? 'tutti' : filtro;
    const passa = r => scelto === 'tutti' || trattenute.current.has(r.id) || stato(r) === scelto || (scelto === 'mancano' && stato(r) === 'riconta');
    const visibili = cercaRighe(righe.filter(passa), cerca), mostrate = visibili.slice(0, quante);
    const piuDepositi = new Set(righe.map(r => r.deposito_id)).size > 1;
    const campo = id => rif.current?.querySelector(`[data-riga="${CSS.escape(id)}"]`);
    L.useEffect(() => { if (vaiA.current) { const e = campo(vaiA.current); vaiA.current = null; e?.focus(); e?.select(); } });

    const scegliFiltro = f => { trattenute.current.clear(); filtra(f); };
    const segna = (r, testo) => { trattenute.current.add(r.id); metti(segnaContati(bozza, r, testo)); };
    // Lettore di codici: SKU e Invio portano al numero, Invio dopo il numero riporta alla ricerca. A mano si scende di riga.
    const cercato = e => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const r = rigaCercata(righe, e.currentTarget.value);
      if (!r) { if (e.currentTarget.value.trim()) k.avvisa(T.nienteTrovato, { warn: true }); return; }
      trattenute.current.add(r.id); vaiA.current = r.id;
      if (r.sku) scrivi(r.sku);
      ridisegna(n => n + 1);
    };
    const scritto = (e, i) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (cerca) { ricerca.current?.focus(); ricerca.current?.select(); return; }
      const dopo = campo(mostrate[i + 1]?.id ?? ''); dopo?.focus(); dopo?.select();
    };
    const scarta = () => { const prima = bozza; trattenute.current.clear(); metti(bozzaVuota()); k.avvisa(T.svuotato, { undo: () => metti(prima) }); };
    const t = T.colonneConta, contati = c.contate.length + c.sbagliate, iniziato = contati > 0 || c.daRicontare > 0;

    return js(Scheda, { titolo: T.conteggio, sotto: iniziato ? T.contati(contati, c.totale) : T.contaSotto,
      comandi: js('div', { className: 'il-mag__comandi', children: [
        iniziato ? j(Bottone, { testo: T.svuota, tipo: 'btn--ghost', disabled: occupato, onClick: scarta }) : ultimo ? j(Bottone, { icona: 'file', testo: T.ultimo, onClick: ultimo }) : null,
        j(Bottone, { icona: 'check', testo: T.confronta, tipo: 'btn--primary', disabled: occupato || !c.contate.length || c.sbagliate > 0, onClick: confronta }),
      ] }),
      children: !righe.length ? j(k.Vuoto, { icon: 'box', title: T.nienteTrovato, body: T.nessunArticolo }) : js('div', { ref: rif, children: [
        js('div', { className: 'il-mag__barra', children: [
          j(Cerca, { valore: cerca, cambia: scrivi, etichetta: T.cercaSku, campo: ricerca, onKeyDown: cercato }),
          j(k.Seg, { label: T.mostra, value: scelto, onChange: scegliFiltro, options: T.filtri(righe.length, contati, c.daRicontare) }),
        ] }),
        j('p', { className: 'il-mag__aiuto', children: T.contaAiuto }),
        c.sbagliate || errore ? j('p', { className: 'il-mag__aiuto bad', role: 'alert', children: errore || T.sbagliati(c.sbagliate) }) : null,
        mostrate.length ? j(Tabella, { classe: 'il-mag__foglio', colonne: [[t.prodotto], ...(piuDepositi ? [[t.deposito]] : []), [t.contati, true]], righe: mostrate.map((r, i) => {
          const b = bozza.righe[r.id];
          return js('tr', { children: [
            j('td', { children: j(Articolo, { x: r, collega: false, nota: b?.riconta ? T.riconta : '' }) }),
            piuDepositi ? j('td', { 'data-label': t.deposito, translate: 'no', children: r.deposito }) : null,
            j('td', { className: 'r', 'data-label': t.contati, children: j('input', { className: `input il-mag__campo${Number.isNaN(leggiContati(b?.testo)) ? ' is-bad' : ''}`, 'data-riga': r.id, inputMode: 'numeric', autoComplete: 'off',
              value: b?.testo ?? '', 'aria-label': T.contatiDi(`${r.prodotto || r.sku}${piuDepositi ? `, ${r.deposito}` : ''}`), 'aria-invalid': Number.isNaN(leggiContati(b?.testo)) || undefined, onChange: e => segna(r, e.target.value), onKeyDown: e => scritto(e, i) }) }),
          ] }, r.id);
        }) }) : j(k.Vuoto, { icon: 'search', title: T.nienteTrovato, body: T.nienteTrovatoTesto }),
        j(Altri, { n: mostrate.length, totale: visibili.length, carica: () => mostra(n => n + PAGINA * 2) }),
      ] }),
    });
  }

  const RigaConfronto = ({ x, prima, contata }) => { const t = T.colonneConfronto; return js('tr', { children: [
    j('td', { children: j(Articolo, { x, collega: false }) }), j('td', { className: 'r', 'data-label': t.sistema, children: prima }),
    j('td', { className: 'r', 'data-label': t.contati, children: contata }), j('td', { className: 'r', 'data-label': t.differenza, children: differenza(contata - prima) }),
  ] }); };
  const colonneConfronto = () => { const t = T.colonneConfronto; return [[t.prodotto], [t.sistema, true], [t.contati, true], [t.differenza, true]]; };

  function Confronto({ c, bozza, metti, occupato, torna, approva }) {
    const troppi = c.contate.length > RIGHE_PER_CONTEGGIO;
    return js(Scheda, { titolo: T.confronto, sotto: T.confrontoSotto(c),
      comandi: js('div', { className: 'il-mag__comandi', children: [
        j(Bottone, { testo: T.torna, disabled: occupato, onClick: torna }),
        j(Bottone, { icona: 'check', testo: occupato ? T.registro : T.approva(c.diverse), tipo: 'btn--primary', disabled: occupato || troppi, onClick: approva }),
      ] }),
      children: [
        c.daRicontare || troppi ? j('p', { className: 'il-mag__aiuto warn', role: 'status', children: troppi ? T.troppi : T.daRicontare(c.daRicontare) }) : null,
        js('label', { className: 'field il-mag__nota', children: [j('span', { children: T.nota }), j('input', { className: 'input', maxLength: 300, autoComplete: 'off', value: bozza.nota, disabled: occupato, onChange: e => metti({ ...bozza, nota: e.target.value }) })] }),
        j(Tabella, { classe: 'il-mag__confronto', colonne: colonneConfronto(), righe: c.contate.map(x => j(RigaConfronto, { x: x.riga, prima: x.prima, contata: x.contata }, x.riga.id)) }),
      ] });
  }

  function Verbale({ v, nuovo }) {
    const esporta = () => { scarica(csvVerbale(v, chi), T.nomeFile(v)); k.avvisa(T.scaricato); };
    return js(Scheda, { titolo: T.verbale, sotto: j('span', { translate: 'no', children: T.verbaleSotto(v, quando(v.quando), chi(v.chi)) }),
      comandi: js('div', { className: 'il-mag__comandi', children: [j(Bottone, { testo: T.nuovo, onClick: nuovo }), j(Bottone, { icona: 'download', testo: T.scarica, tipo: 'btn--primary', onClick: esporta })] }),
      children: [
        js('p', { className: 'il-mag__aiuto', children: [T.confrontoSotto({ contate: v.righe, diverse: v.cambiati, differenza: v.differenza }), v.nota ? js('span', { translate: 'no', children: [' · ', v.nota] }) : null] }),
        j(Tabella, { classe: 'il-mag__confronto', colonne: colonneConfronto(), righe: v.righe.map((r, i) => j(RigaConfronto, { x: r, prima: r.prima, contata: r.contata }, `${r.sku}|${r.deposito}|${i}`)) }),
      ] });
  }

  /** La bozza del conteggio sta qui sopra le viste: il selettore ne mostra il numero e cambiando vista non si perde. */
  function usaBozza(modo) {
    const chiave = `${BOZZA}:${modo}`;
    const [bozza, tieni] = L.useState(() => leggiBozza(dalBrowser(chiave)));
    const metti = b => { tieni(b); nelBrowser(chiave, Object.keys(b.righe).length || b.nota ? b : null); };
    return [bozza, metti, Object.values(bozza.righe).filter(r => leggiContati(r.testo) !== null).length];
  }

  return { Movimenti, Riserve, Conteggio, usaBozza };
}

/** Finestra «Metti da parte»: il corpo da mandare, o null se si torna indietro. */
function chiediRiserva(righe) {
  return new Promise(risolvi => {
    const piuDepositi = new Set(righe.map(r => r.deposito_id)).size > 1;
    const nome = r => [r.prodotto || r.sku, r.variante, r.sku, piuDepositi ? r.deposito : '', T.liberi(r.disponibili)].filter(Boolean).join(' · ');
    const { d, chiudi } = finestra(T.mettiDaParte, righe.length ? `<form novalidate>
      <label class="il-field"><span>${h(T.articolo)}</span><select name="articolo" required translate="no"><option value="">${h(T.scegliArticolo)}</option>${righe.map((r, i) => `<option value="${i}">${h(nome(r))}</option>`).join('')}</select></label>
      <div class="il-form-grid il-mag__campi">
        <label class="il-field"><span>${h(T.quantita)}</span><input name="quantita" inputmode="numeric" autocomplete="off" value="1" required></label>
        <label class="il-field"><span>${h(T.finoAl)}</span><input name="giorno" type="date"></label>
        <label class="il-field il-full"><span>${h(T.nota)}</span><input name="nota" maxlength="200" autocomplete="off"></label>
      </div>
      <p class="il-help">${h(T.scadenzaAiuto)}</p><p class="il-form-error" role="alert"></p>
      <footer><button type="button" class="btn" data-indietro>${h(T.indietro)}</button><button type="submit" class="btn btn--primary">${h(T.mettiDaParte)}</button></footer>
    </form>` : `<p>${h(T.nienteDisponibile)}</p><footer><button type="button" class="btn" data-indietro>${h(T.indietro)}</button></footer>`, 'il-mag-dialog');
    let corpo = null;
    d.addEventListener('close', () => risolvi(corpo));
    d.querySelector('[data-indietro]').onclick = chiudi;
    const form = d.querySelector('form');
    if (!form) return;
    form.onsubmit = e => {
      e.preventDefault();
      const c = form.elements;
      try { corpo = nuovaRiserva({ riga: righe[c.articolo.value === '' ? -1 : Number(c.articolo.value)], quantita: c.quantita.value, giorno: c.giorno.value, nota: c.nota.value }); } catch (x) { d.querySelector('.il-form-error').textContent = x.message; return; }
      chiudi();
    };
    form.elements.articolo.focus();
  });
}
