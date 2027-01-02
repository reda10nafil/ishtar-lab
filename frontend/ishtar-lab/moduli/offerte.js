// Sconti e Campagne (ticket 19, 23/12/2026): i pezzi che i bundle `discounts`, `marketing` e `index` (le due finestre)
// prendono da qui (tools/bundle-t19.mjs), con i componenti e le classi del pannello originale. I conti e i testi sono in
// moduli/offerte.mjs; qui c'è solo la forma.
//
// Codici: tre riquadri in testa, vendite e sconto di ogni codice, stato con la data. Finestra del codice: ordine minimo,
// durata, nota. Campagne: codice, budget, vendite e ritorno, avanzamento dell'offerta, «Termina ora». Finestra della
// campagna: codice, budget, durata.
import {
  TESTI as T, DURATE, usoCodici, usoDi, statoCodice, codiceFinito, offertaDi, faseCampagna, conteggiCampagne, resaCampagna,
  venditeCampagne, corsaCampagna, senzaData, extraCodice, extraCampagna, copiaOfferta, codiciScelta, leggiImporto, leggiValore, faseCodice,
} from './offerte.mjs';
import { riceveCampagne } from './consensi.mjs';
import { numero } from '../lingua/lingua.mjs';

const reale = () => globalThis.IshtarModuli?.modalita === 'reale';

/**
 * k: { R (runtime jsx del kit), L (React), stato () => stato del kit, ora () => orologio del pannello } e, secondo il
 *    bundle: Icona, Numero, Barra, Pillola, conferma, muta, registra, avvisa, fmt: {soldi, interi (senza decimali), num, perc}.
 */
export function creaOfferte(k) {
  const { R, L, fmt = {} } = k;
  const j = R.jsx, js = R.jsxs;

  // ─── Codici ───
  const uso = () => usoCodici(k.stato(), k.ora());
  const conteggi = () => ({ codes: k.stato().discounts.filter(c => c.active).length, gift: k.stato().giftcards.filter(c => c.active).length });

  const Riquadro = ({ icona, tono, nome, valore, formato, sotto }) => js('div', { className: 'ostat glass', children: [
    j('span', { className: `ostat__ico tone--${tono}`, children: j(k.Icona, { name: icona }) }),
    js('span', { className: 'il-prod__riquadro', children: [
      j(k.Numero, { value: valore, format: formato, className: 'ostat__v' }), j('small', { children: nome }),
      j('small', { className: 'il-prod__sotto', translate: 'no', children: sotto }),
    ] }),
  ] });
  const Riquadri = ({ uso: u }) => js('div', { className: 'ostats ostats--3 il-off__riquadri', children: [
    j(Riquadro, { icona: 'receipt', tono: 'info', nome: T.ordini, valore: u.ordini, formato: fmt.num, sotto: T.periodo(u.da) }),
    j(Riquadro, { icona: 'coins', tono: 'accent', nome: T.vendite, valore: u.vendite, formato: fmt.interi, sotto: T.dopoSconto }),
    j(Riquadro, { icona: 'tag', tono: 'warn', nome: T.regalato, valore: u.sconto, formato: fmt.interi, sotto: T.quota(u.quota === null ? '' : fmt.perc(u.quota)) }),
  ] });

  /** Le tre celle dopo «Utilizzi»: vendite, sconto dato e stato con la data. */
  function Celle({ c, uso: u }) {
    const x = usoDi(u, c.code), s = statoCodice(c, k.ora());
    return js(R.Fragment, { children: [
      j('td', { className: 'r', 'data-label': T.colonnaVendite, children: x.ordini
        ? js('span', { className: 'il-off__cifra', children: [j('b', { children: fmt.soldi(x.vendite) }), j('small', { className: 'muted', children: T.conta(x.ordini) })] })
        : j('span', { className: 'muted', children: '—' }) }),
      j('td', { className: 'r', 'data-label': T.colonnaSconto, children: x.ordini ? fmt.soldi(x.sconto) : j('span', { className: 'muted', children: '—' }) }),
      j('td', { 'data-label': T.stato, children: js('span', { className: 'il-off__stato', children: [
        j(k.Pillola, { tone: s.tono === 'plain' ? undefined : s.tono, children: s.nome }), s.data ? j('small', { className: 'muted', children: s.data }) : null,
      ] }) }),
    ] });
  }

  // ─── Finestre: campi in più, con lo stesso stato {campo: testo} ───
  const vuoto = { minimo: '', durata: '', nota: '', codice: '', budget: '' };
  const Campo = ({ nome, largo, children, errore }) => js('label', { className: `field${largo ? ' span2' : ''}`, children: [
    j('span', { children: nome }), children, errore ? j('small', { className: 'bad', role: 'alert', children: errore }) : null,
  ] });
  const Importo = ({ nome, valore, cambia, esempio, provato }) => {
    const sbagliato = leggiImporto(valore) === null;
    return j(Campo, { nome, errore: provato && sbagliato ? T.importoSbagliato : '', children: j('input', { className: `input${provato && sbagliato ? ' is-bad' : ''}`, inputMode: 'decimal', autoComplete: 'off',
      value: valore, placeholder: esempio, 'aria-invalid': provato && sbagliato ? true : undefined, onChange: e => cambia(e.target.value) }) });
  };
  const Durata = ({ nome, valore, cambia, largo }) => j(Campo, { nome, largo, children: j('select', { className: 'select', value: valore, onChange: e => cambia(e.target.value),
    children: DURATE.map(g => j('option', { value: g, children: T.durate[g] }, g)) }) });

  const CampiCodice = ({ x, scrivi, provato }) => js(R.Fragment, { children: [
    j(Importo, { nome: T.minimo, valore: x.minimo, cambia: v => scrivi({ ...x, minimo: v }), esempio: T.nessunMinimo, provato }),
    j(Durata, { nome: T.durata, valore: x.durata, cambia: v => scrivi({ ...x, durata: v }) }),
    j(Campo, { nome: T.nota, children: j('input', { className: 'input', maxLength: 120, value: x.nota, placeholder: T.notaEsempio, onChange: e => scrivi({ ...x, nota: e.target.value }) }) }),
  ] });
  const CampiCampagna = ({ x, scrivi, provato }) => js(R.Fragment, { children: [
    j(Campo, { nome: T.codice, children: js('select', { className: 'select', translate: 'no', value: x.codice, onChange: e => scrivi({ ...x, codice: e.target.value }), children: [
      j('option', { value: '', children: T.nessunCodice }), ...codiciScelta(k.stato().discounts, k.ora()).map(c => j('option', { value: c, children: c }, c)),
    ] }) }),
    j(Importo, { nome: T.budgetCampo, valore: x.budget, cambia: v => scrivi({ ...x, budget: v }), esempio: T.nessunBudget, provato }),
    j(Durata, { largo: true, nome: T.durataOfferta, valore: x.durata, cambia: v => scrivi({ ...x, durata: v }) }),
  ] });

  // ─── Campagne ───
  const resa = c => resaCampagna(c, k.stato(), k.ora(), reale());
  const nelFiltro = (c, filtro) => filtro === 'all' || faseCampagna(c, k.ora(), reale()) === filtro;
  const filtri = () => T.filtri(conteggiCampagne(k.stato().campaigns, k.ora(), reale()));

  /** Sotto le misure dell'invio: budget e ritorno, poi quanto manca alla fine. Niente, se non c'è un'offerta. */
  function Resa({ c }) {
    const o = offertaDi(c, reale()), corsa = corsaCampagna(c, k.ora(), reale());
    if (!o.budget && !corsa) return null;
    const r = resa(c);
    const voce = (nome, valore) => js('div', { children: [j('small', { children: nome }), j('b', { children: valore })] });
    return js(R.Fragment, { children: [
      o.budget ? js('div', { className: 'camp__stats il-off__resa', translate: 'no', children: [
        voce(T.budget, fmt.interi(o.budget)), voce(T.ritorno, r?.ritorno != null ? `${numero(r.ritorno, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}×` : '—'),
      ] }) : null,
      corsa ? js('div', { className: 'il-off__corsa', children: [
        j(k.Barra, { value: corsa.quota, max: 1, label: T.avanzamento }),
        js('span', { children: [j('small', { className: 'muted', children: corsa.date }), j('small', { children: corsa.testo })] }),
      ] }) : null,
    ] });
  }

  async function termina(c) {
    const { code } = offertaDi(c, reale());
    const codice = k.stato().discounts.find(x => x.code === code);
    if (!await k.conferma({ title: T.terminaTitolo(c.name), body: T.terminaTesto(code, codice && faseCodice(codice, k.ora()) === 'attivo'), ok: T.termina })) return;
    const prima = c.ends, aveva = 'ends' in c;
    k.muta(() => { c.ends = k.ora(); k.registra(`ended ${c.name} early`, 'megaphone', 'marketing/campaigns'); });
    k.avvisa(T.terminata(c.name), { undo: () => k.muta(() => { if (aveva) c.ends = prima; else delete c.ends; }) });
  }
  const Termina = ({ c }) => (c.status === 'sent' && offertaDi(c, reale()).ends > k.ora()
    ? j('button', { type: 'button', className: 'btn btn--sm', onClick: () => termina(c), children: T.termina }) : null);

  // Indicatori di Marketing: nella demo i valori di partenza, nei dati reali solo ciò che si sa davvero.
  const iscritti = demo => (reale() ? k.stato().customers.filter(riceveCampagne).length : demo);
  const reso = c => resa(c)?.vendite ?? 0;

  return {
    testi: T, uso, conteggi, Riquadri, Celle, finito: c => codiceFinito(c, k.ora()),
    vuoto, CampiCodice, CampiCampagna, valore: leggiValore, importoOk: v => leggiImporto(v) !== null,
    extraCodice: x => extraCodice(x, k.ora()), extraCampagna, copia: (c, inizio) => copiaOfferta(c, inizio, reale()),
    nelFiltro, filtri, Resa, Termina,
    ordini: c => { const r = resa(c); return r ? T.conta(r.ordini) : ''; },
    incasso: c => { const r = resa(c); return r ? fmt.interi(r.vendite) : '—'; },
    codiceDi: c => { const { code } = offertaDi(c, reale()); return code ? ` · ${code}` : ''; },
    senzaData: c => senzaData(c, reale()),
    reale, iscritti, reso, pubblico: demo => iscritti(demo),
    incassato: demo => (reale() ? venditeCampagne(k.stato().campaigns, k.stato(), k.ora()) : demo),
    piedeIscritti: demo => (reale() ? T.iscritti(iscritti(0), k.stato().customers.length) : demo),
  };
}
