// Contenuto della pagina «Finances» (pagina-finanze.js, gruppo Money del menu), una vista per scheda:
// overview (Profit & loss: indicatori, conto economico del periodo, entrate e uscite degli ultimi dodici mesi),
// payouts (versamenti: nessun sistema di pagamento collegato) ed expenses (registro delle spese).
// Fino al 21/12/2026 era la scheda ospite Analytics › Finance; i vecchi indirizzi portano qui (index.html, navigazione.js).
// I conti li fa finanza.mjs sugli ordini, sui resi e sulle spese dello stato. Le spese (stato.expenses) nei dati reali
// le carica e le salva l'adattatore (spese.mjs); nella demo restano nel browser (spese dimostrative exp-demo-…).
// Nessun dato dei fornitori di pagamento: commissioni e versamenti entrano solo come spese registrate.
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-conti.mjs; importi e date con
// gli aiuti di lingua/lingua.mjs.
import { wt as stato, it as cambia, tn as gsap, Kt as menoMovimento } from '../assets/kit-BLRx7j0_.js';
import { h, oraPannello } from './board.js';
import { contoEconomico, serieMensile, periodo, precedente } from './finanza.mjs';
import { CATEGORIE_SPESA, nomeCategoria, filtraSpese, speseDemo, erroreSpesa } from './spese.mjs';
import { t, soldi, data, giorno as giornoCalendario } from '../lingua/lingua.mjs';

const FILTRO = 'ishtar:finanza-filtro';
const PERIODI = [['mese', t('Questo mese')], ['3mesi', t('Ultimi 3 mesi')], ['12mesi', t('Ultimi 12 mesi')]];
const ICONE = {
  cassa: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="6.5" width="17" height="11" rx="2"></rect><circle cx="12" cy="12" r="2.5"></circle></svg>',
  spesa: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z"></path><path d="M9 8.5h6M9 12h6"></path></svg>',
  saldo: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18.5h16"></path><path d="M6.5 15 11 10l3 3 4.5-5.5"></path></svg>',
  attesa: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"></circle><path d="M12 7.5V12l3 2"></path></svg>',
  piu: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>',
  cerca: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 4 4"></path></svg>',
  vuota: '<svg class="ico ico--lg" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z"></path><path d="M9 8.5h6M9 12h4"></path></svg>',
  banca: '<svg class="ico ico--lg" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9.5 12 4.5l8.5 5"></path><path d="M5.5 10v7M10 10v7M14 10v7M18.5 10v7"></path><path d="M3.5 19.5h17"></path></svg>',
};

// Importi con i centesimi nel formato della lingua (soldi: €1,234.50 / 1234,50 €); il segno meno è quello tipografico.
const eur = v => soldi(v);
const meno = v => (v ? eur(-v) : eur(0));
const dataSpesa = testo => giornoCalendario(testo);
const oggi = () => { const d = new Date(oraPannello()); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
// Plurali: chi chiama passa già le due frasi tradotte, con {n} dentro.
const quanti = (n, uno, molti) => (n === 1 ? uno : molti);

function nomePeriodo(p) {
  if (p.mesi === 1) return data(new Date(p.da), { month: 'long', year: 'numeric' });
  const fine = new Date(p.a - 1);
  const inizio = new Date(p.da);
  const breve = d => data(d, { month: 'short' }).replace('.', '');
  return inizio.getFullYear() === fine.getFullYear()
    ? `${breve(inizio)} – ${breve(fine)} ${fine.getFullYear()}`
    : `${breve(inizio)} ${inizio.getFullYear()} – ${breve(fine)} ${fine.getFullYear()}`;
}

function leggiFiltro() {
  try {
    const f = JSON.parse(sessionStorage.getItem(FILTRO) || '{}');
    return {
      periodo: PERIODI.some(([k]) => k === f.periodo) ? f.periodo : 'mese',
      categoria: CATEGORIE_SPESA.some(c => c.id === f.categoria) ? f.categoria : '',
      senzaRicevuta: f.senzaRicevuta === true,
      testo: typeof f.testo === 'string' ? f.testo.slice(0, 80) : '',
    };
  } catch { return { periodo: 'mese', categoria: '', senzaRicevuta: false, testo: '' }; }
}
const scriviFiltro = f => { try { sessionStorage.setItem(FILTRO, JSON.stringify(f)); } catch { /* spazio non disponibile */ } };

// Nei dati reali l'elenco nasce vuoto e lo riempie l'adattatore. Nella demo le spese del database (id spe_…) non
// restano mai: la copia della demo può non avere questo elenco, aggiunto dopo, e passando alla demo resterebbe quello
// reale. Senza spese proprie della demo si usano quelle dimostrative.
function preparaStato(moduli) {
  if (moduli.modalita === 'reale') {
    if (!Array.isArray(stato.expenses)) cambia(s => { s.expenses = []; });
    return;
  }
  const attuali = Array.isArray(stato.expenses) ? stato.expenses : [];
  const proprie = attuali.filter(s => !String(s.id).startsWith('spe_'));
  if (proprie.length) {
    if (proprie.length !== attuali.length) cambia(s => { s.expenses = proprie; });
    return;
  }
  const demo = speseDemo(oraPannello());
  cambia(s => { s.expenses = demo; });
}

/* ───────────── Pezzi di HTML ───────────── */

// Nei dati reali i conti si mostrano solo con ordini, resi e spese letti dal database: prima, o se la lettura non
// riesce (permesso «spese» mancante, server spento), uno zero sembrerebbe vero.
function htmlNonLetto(mancanti) {
  return `<section class="card il-fin__non-letto"><div class="empty"><span class="empty__icon">${ICONE.attesa}</span><b>${t('Conti non ancora disponibili')}</b>
    <p>${t('Mancano dal database: {elenco}. I conti compaiono appena la lettura riesce; se resta così, controlla che il server sia acceso e che il tuo ruolo possa vedere le spese.', { elenco: h(mancanti.join(', ')) })}</p></div></section>`;
}

// Versamenti: senza un sistema di pagamento collegato non c'è nulla di vero da mostrare (niente cifre inventate).
function htmlVersamenti() {
  return `<section class="card il-fin__versamenti"><div class="empty"><span class="empty__icon">${ICONE.banca}</span><b>${t('Nessun sistema di pagamento collegato')}</b>
    <p>${t('Gli accrediti sono i bonifici che un sistema di pagamento con carta manda alla tua banca, al netto delle sue commissioni. Collegane uno in {pagina} (Stripe, per esempio) e ogni accredito comparirà qui con le sue vendite e commissioni. Fino ad allora, le commissioni delle carte contano solo quando le registri come spese.', { pagina: t('App') })}</p>
    <a class="btn btn--sm" href="#/apps/browse">${t('Apri {pagina}', { pagina: t('App') })}</a></div></section>`;
}

function htmlIndicatori(c, prima) {
  const confronto = prima.saldo === c.saldo ? t('come nel periodo prima') : t('{importo} nel periodo prima', { importo: eur(prima.saldo) });
  const pagati = c.vendite.ordiniIncassati, spese = c.spese.numero, nonPagati = c.vendite.ordiniDaIncassare;
  return `<div class="kpis il-fin__kpis">
    <div class="kpi" style="--kc: var(--ch-online)"><div class="kpi__label">${t('Incassato')}<span class="kpi__ico">${ICONE.cassa}</span></div>
      <span class="kpi__value">${eur(c.vendite.incassato)}</span>
      <div class="kpi__foot"><span>${quanti(pagati, t('{n} ordine pagato', { n: pagati }), t('{n} ordini pagati', { n: pagati }))}${c.rimborsi.numero ? ` · ${t('rimborsi {importo}', { importo: meno(c.rimborsi.totale) })}` : ''}</span></div></div>
    <div class="kpi" style="--kc: var(--ch-wholesale)"><div class="kpi__label">${t('Spese')}<span class="kpi__ico">${ICONE.spesa}</span></div>
      <span class="kpi__value">${eur(c.spese.totale)}</span>
      <div class="kpi__foot"><span>${quanti(spese, t('{n} spesa', { n: spese }), t('{n} spese', { n: spese }))}${c.spese.senzaRicevuta ? ` · ${t('{n} senza ricevuta', { n: c.spese.senzaRicevuta })}` : ''}</span></div></div>
    <div class="kpi" style="--kc: ${c.saldo < 0 ? 'var(--bad)' : 'var(--good)'}"><div class="kpi__label">${t('Saldo')}<span class="kpi__ico">${ICONE.saldo}</span></div>
      <span class="kpi__value${c.saldo < 0 ? ' il-fin__negativo' : ''}">${eur(c.saldo)}</span>
      <div class="kpi__foot"><span>${c.margine == null ? confronto : `${t('{percento}% degli incassi', { percento: Math.round(c.margine * 100) })} · ${confronto}`}</span></div></div>
    <div class="kpi" style="--kc: var(--warn)"><div class="kpi__label">${t('Da incassare')}<span class="kpi__ico">${ICONE.attesa}</span></div>
      <span class="kpi__value">${eur(c.vendite.daIncassare)}</span>
      <div class="kpi__foot"><span>${nonPagati ? `${quanti(nonPagati, t('{n} ordine non pagato', { n: nonPagati }), t('{n} ordini non pagati', { n: nonPagati }))} · ${t('fuori dal saldo')}` : t('nessun ordine in attesa di pagamento')}</span></div></div>
  </div>`;
}

const riga = (voce, nota, importo, classe = '') => `<tr class="${classe}"><td>${voce}${nota ? `<small class="muted"> · ${nota}</small>` : ''}</td><td class="r ${classe.includes('il-fin__totale') ? 'amt' : 'muted'}" data-label="${t('Importo')}">${importo}</td></tr>`;

function htmlConto(c, filtro, reale) {
  const chip = PERIODI.map(([k, testo]) => `<button type="button" class="chip" data-periodo="${k}" aria-pressed="${filtro.periodo === k}">${testo}</button>`).join('');
  const nSpese = n => quanti(n, t('{n} spesa', { n }), t('{n} spese', { n }));
  const categorie = c.spese.perCategoria.map(g => riga(`<span class="il-fin__rientro">${h(nomeCategoria(g.id))}</span>`, nSpese(g.numero), meno(g.totale))).join('');
  const ordini = c.vendite.ordini, rimborsi = c.rimborsi.numero;
  return `<section class="card card--flush il-fin__conto"><div class="chead"><div class="chead__text"><h2>${t('Conto economico')}</h2><p>${h(nomePeriodo(c.periodo))} · ${t('importi IVA inclusa')}</p></div>
      <div class="chips il-fin__periodi" role="group" aria-label="${t('Periodo')}">${chip}</div></div>
    <div class="table-wrap"><table class="table il-fin__tabella"><caption class="il-fin__nascosto">${t('Conto economico di {periodo}', { periodo: h(nomePeriodo(c.periodo)) })}</caption>
      <thead><tr><th>${t('Voce')}</th><th class="r">${t('Importo')}</th></tr></thead><tbody>
      ${riga(t('Vendite del periodo'), quanti(ordini, t('{n} ordine', { n: ordini }), t('{n} ordini', { n: ordini })), eur(c.vendite.lordo))}
      ${riga(t('Non ancora pagate'), t('fuori dal saldo'), meno(c.vendite.daIncassare))}
      ${riga(`<b>${t('Incassato')}</b>`, '', eur(c.vendite.incassato), 'il-fin__totale')}
      ${riga(t('Rimborsi'), quanti(rimborsi, t('{n} rimborso fatto nel periodo', { n: rimborsi }), t('{n} rimborsi fatti nel periodo', { n: rimborsi })), meno(c.rimborsi.totale))}
      ${riga(`<b>${t('Incassi trattenuti')}</b>`, '', eur(c.trattenute), 'il-fin__totale')}
      ${categorie}
      ${riga(`<b>${t('Spese')}</b>`, nSpese(c.spese.numero), meno(c.spese.totale), 'il-fin__totale')}
      ${riga(`<b>${t('Saldo (entrate − uscite)')}</b>`, '', `<span class="${c.saldo < 0 ? 'il-fin__negativo' : 'il-fin__positivo'}">${eur(c.saldo)}</span>`, 'il-fin__totale il-fin__saldo')}
    </tbody></table></div>
    <p class="il-fin__nota">${t('È un saldo di cassa, non un utile: niente ammortamenti né imposte.')} ${c.spese.iva ? `${t('IVA scritta sulle spese: {importo}.', { importo: eur(c.spese.iva) })} ` : ''}${t('Il costo d’acquisto dei prodotti non viene sottratto da solo: la merce comprata va registrata fra le spese.')} ${reale ? t('Incassi e rimborsi vengono dai pagamenti registrati nel database, nel giorno in cui sono avvenuti; le commissioni dei pagamenti non sono collegate: entrano solo se le registri come spese.') : t('Nella demo gli incassi sono gli ordini pagati, nel giorno dell’ordine; le commissioni dei pagamenti non sono collegate: entrano solo se le registri come spese.')}</p>
  </section>`;
}

function htmlMesi(serie) {
  const massimo = Math.max(1, ...serie.flatMap(m => [m.entrate, m.uscite]));
  const altezza = v => Math.max(0, v) / massimo;
  const valori = m => ({ mese: m.etichetta, entrate: eur(m.entrate), uscite: eur(m.uscite), saldo: eur(m.saldo) });
  const descrizione = serie.map(m => t('{mese}: entrate {entrate}, uscite {uscite}, saldo {saldo}', valori(m))).join('; ');
  return `<section class="card il-fin__mesi"><div class="chead"><div class="chead__text"><h2>${t('Entrate e uscite per mese')}</h2><p>${t('Incassi trattenuti e spese degli ultimi dodici mesi')}</p></div></div>
    <div class="il-fin__barre" role="img" aria-label="${h(descrizione)}">${serie.map(m => `<div class="il-fin__mese" title="${h(t('{mese}: entrate {entrate} · uscite {uscite} · saldo {saldo}', valori(m)))}">
      <div class="il-fin__coppia"><i class="il-fin__entrate" style="transform:scaleY(${altezza(m.entrate)})"></i><i class="il-fin__uscite" style="transform:scaleY(${altezza(m.uscite)})"></i></div>
      <small>${h(m.etichetta)}</small></div>`).join('')}</div>
    <div class="legend"><span><i style="background: var(--ch-online)"></i>${t('Entrate trattenute')} · ${eur(serie.reduce((s, m) => s + m.entrate, 0))}</span><span><i style="background: var(--ch-wholesale)"></i>${t('Spese')} · ${eur(serie.reduce((s, m) => s + m.uscite, 0))}</span></div>
  </section>`;
}

function htmlSpese(tutte, filtro, occupato) {
  const elenco = filtraSpese(tutte, filtro);
  const dis = occupato ? ' disabled' : '';
  const opzioni = [['', t('Tutte le categorie')], ...CATEGORIE_SPESA.map(c => [c.id, c.nome])]
    .map(([v, testo]) => `<option value="${v}"${filtro.categoria === v ? ' selected' : ''}>${h(testo)}</option>`).join('');
  const strumenti = `<div class="otools"><div class="chips" role="group" aria-label="${t('Ricevuta')}"><button type="button" class="chip" data-ricevuta aria-pressed="${filtro.senzaRicevuta}">${t('Senza ricevuta')}<span class="badge">${tutte.filter(s => !s.receipt).length}</span></button></div>
    <div class="toolbar"><label class="inwrap">${ICONE.cerca}<input class="input" type="search" name="cerca" placeholder="${t('Fornitore')}" aria-label="${t('Cerca per fornitore')}" value="${h(filtro.testo)}" maxlength="80"></label>
      <div class="toolbar__end"><label class="sortsel"><span class="muted">${t('Categoria')}</span><select class="select" name="categoria">${opzioni}</select></label></div></div></div>`;
  let corpo;
  if (!tutte.length) {
    corpo = `<div class="empty"><span class="empty__icon">${ICONE.vuota}</span><b>${t('Nessuna spesa registrata')}</b>
      <p>${t('Affitto, merce, spedizioni, stipendi: registrale qui e il conto economico le sottrae dagli incassi.')}</p><button type="button" class="btn btn--sm btn--primary" data-nuova${dis}>${ICONE.piu}${t('Registra spesa')}</button></div>`;
  } else if (!elenco.length) {
    corpo = `<div class="empty"><span class="empty__icon">${ICONE.vuota}</span><b>${t('Nessuna spesa con questi filtri')}</b><p>${t('Prova un’altra categoria o togli la ricerca.')}</p><button type="button" class="btn btn--sm" data-tutte>${t('Mostra tutte')}</button></div>`;
  } else {
    const righe = elenco.map(s => `<tr data-id="${h(s.id)}">
      <td data-label="${t('Data')}">${h(dataSpesa(s.date))}</td>
      <td data-label="${t('Fornitore')}"><span class="il-fin__cella"><b>${h(s.supplier)}</b>${s.note ? `<small class="muted il-fin__nota-riga">${h(s.note)}</small>` : ''}</span></td>
      <td data-label="${t('Categoria')}" class="muted">${h(nomeCategoria(s.category))}</td>
      <td data-label="${t('Ricevuta')}">${s.receipt ? `<span class="pill pill--good">${t('Sì')}</span>` : `<span class="pill pill--warn">${t('Manca')}</span>`}</td>
      <td class="r amt" data-label="${t('Importo')}"><span class="il-fin__cella il-fin__cella--r">${eur(s.amount)}${s.vat ? `<small class="muted">${t('IVA {importo}', { importo: eur(s.vat) })}</small>` : ''}</span></td>
      <td class="r il-fin__azioni"><button type="button" class="btn btn--sm" data-modifica${dis}>${t('Modifica')}</button><button type="button" class="btn btn--sm" data-elimina${dis}>${t('Elimina')}</button></td></tr>`).join('');
    const totale = elenco.reduce((x, s) => x + Math.round(s.amount * 100), 0) / 100;
    const n = elenco.length;
    corpo = `<div class="table-wrap"><table class="table table--stack il-fin__registro"><thead><tr><th>${t('Data')}</th><th>${t('Fornitore')}</th><th>${t('Categoria')}</th><th>${t('Ricevuta')}</th><th class="r">${t('Importo')}</th><th class="r"><span class="il-fin__nascosto">${t('Azioni')}</span></th></tr></thead>
      <tbody>${righe}</tbody></table></div><p class="il-fin__piede muted">${quanti(n, t('{n} spesa', { n }), t('{n} spese', { n }))} · ${t('totale {importo}', { importo: eur(totale) })}</p>`;
  }
  return `<section class="card card--flush il-fin__spese"${occupato ? ' aria-busy="true"' : ''}><div class="chead"><div class="chead__text"><h2>${t('Registro spese')}</h2><p>${t('Tutte le date, dalla più recente. La ricevuta è un promemoria: nessun file viene caricato.')}</p></div>
      <button type="button" class="btn btn--sm btn--primary" data-nuova${dis}>${ICONE.piu}${t('Registra spesa')}</button></div>
    ${strumenti}<div aria-live="polite">${corpo}</div></section>`;
}

// Finestra nello stile dei dialog del catalogo (come azioni-ordine.js): dentro il suo controller valgono le regole di catalogo.css.
function finestra(titolo, corpo) {
  document.querySelector('.il-fin-dialog')?.remove();
  const d = document.createElement('dialog');
  d.className = 'il-dialog modal glass il-fin-dialog';
  d.setAttribute('aria-label', titolo);
  d.innerHTML = `<header><h2>${h(titolo)}</h2><button type="button" class="il-close btn" aria-label="${t('Chiudi finestra')}">×</button></header><div class="il-dialog-body">${corpo}</div>`;
  (window.IshtarCatalog ?? document.body).append(d);
  const chiudi = () => { if (d.open) d.close(); d.remove(); };
  d.querySelector('.il-close').onclick = chiudi;
  d.addEventListener('close', () => d.remove());
  d.showModal();
  return { d, chiudi };
}

/* ───────────── Installazione ───────────── */

export function installaFinanza(moduli) {
  preparaStato(moduli);
  let sezione = null;
  let html = '';
  let occupato = false;
  let vista = 'overview';

  const elencoAttuale = () => (Array.isArray(stato.expenses) ? stato.expenses : []);
  const reale = () => moduli.modalita === 'reale';
  const NECESSARI = [['orders', t('ordini')], ['returns', t('resi')], ['expenses', t('spese')]];
  const mancanti = () => (reale() ? NECESSARI.filter(([k]) => !moduli.reali.has(k)).map(([, nome]) => nome) : []);

  // Elenco rimasto nel browser e non ancora letto dal database: una modifica qui non arriverebbe al server.
  function nonLetto() {
    if (!reale() || moduli.reali.has('expenses')) return false;
    moduli.avviso(t('Le spese non sono ancora state lette dal database: nulla è stato salvato. Riprova fra poco.'), true);
    return true;
  }

  async function salva(muta, riuscita, messaggio) {
    if (nonLetto()) return;
    cambia(s => { s.expenses = muta([...(s.expenses || [])]); });
    if (reale()) {
      occupato = true;
      disegna();
      try { await moduli.salvaOra(); } finally { occupato = false; }
      if (riuscita(moduli.server.get('expenses') || [])) moduli.avviso(messaggio);
    } else moduli.avviso(messaggio);
    disegna();
  }

  function modulo(spesa) {
    const nuova = !spesa;
    const x = spesa ?? { date: oggi(), supplier: '', category: 'merce', amount: '', vat: null, receipt: false, note: '' };
    const { d, chiudi } = finestra(nuova ? t('Registra spesa') : t('Modifica spesa'), `
      <form novalidate><div class="il-form-grid">
        <label class="il-field"><span>${t('Data')}</span><input name="date" type="date" value="${h(x.date)}" max="2099-12-31" required></label>
        <label class="il-field"><span>${t('Categoria')}</span><select name="category">${CATEGORIE_SPESA.map(c => `<option value="${c.id}"${c.id === x.category ? ' selected' : ''}>${h(c.nome)}</option>`).join('')}</select></label>
        <label class="il-field il-full"><span>${t('Fornitore')}</span><input name="supplier" maxlength="120" autocomplete="off" value="${h(x.supplier)}" required></label>
        <label class="il-field"><span>${t('Importo (€, IVA inclusa)')}</span><input name="amount" type="number" inputmode="decimal" min="0.01" step="0.01" value="${x.amount === '' ? '' : h(x.amount)}" required></label>
        <label class="il-field"><span>${t('di cui IVA (€, facoltativa)')}</span><input name="vat" type="number" inputmode="decimal" min="0" step="0.01" value="${x.vat == null ? '' : h(x.vat)}"></label>
        <label class="il-field il-full"><span>${t('Nota (facoltativa)')}</span><input name="note" maxlength="500" autocomplete="off" value="${h(x.note)}"></label>
        <label class="il-full il-fin__spunta"><input name="receipt" type="checkbox"${x.receipt ? ' checked' : ''}> ${t('Ho la ricevuta o la fattura')}</label>
      </div>
      <p class="il-form-error" role="alert"></p>
      <footer><button type="button" class="btn" data-indietro>${t('Annulla')}</button><button type="submit" class="btn btn--primary">${nuova ? t('Registra') : t('Salva modifiche')}</button></footer></form>`);
    const form = d.querySelector('form');
    d.querySelector('[data-indietro]').onclick = chiudi;
    form.onsubmit = e => {
      e.preventDefault();
      const el = form.elements;
      const dati = {
        date: el.date.value, supplier: el.supplier.value.trim(), category: el.category.value,
        amount: el.amount.value === '' ? NaN : Number(el.amount.value), vat: el.vat.value === '' ? null : Number(el.vat.value),
        receipt: el.receipt.checked, note: el.note.value.trim(),
      };
      const errore = erroreSpesa(dati);
      if (errore) { d.querySelector('.il-form-error').textContent = errore; return; }
      chiudi();
      if (nuova) {
        const prima = new Set(elencoAttuale().map(s => String(s.id)));
        const voce = { ...dati, id: `exp-${Date.now()}`, t: oraPannello() };
        salva(l => [voce, ...l], server => server.some(s => !prima.has(String(s.id)) && s.supplier === voce.supplier && s.date === voce.date && s.amount === voce.amount), t('Spesa registrata.'));
      } else {
        const uguale = s => ['date', 'supplier', 'category', 'amount', 'vat', 'receipt', 'note'].every(k => (s[k] ?? null) === (dati[k] ?? null) || (k === 'note' && !s[k] && !dati[k]));
        salva(l => l.map(s => (String(s.id) === String(spesa.id) ? { ...s, ...dati } : s)), server => server.some(s => String(s.id) === String(spesa.id) && uguale(s)), t('Spesa aggiornata.'));
      }
      sezione?.querySelector('.il-fin__spese .chead [data-nuova]')?.focus();
    };
    form.elements[nuova ? 'supplier' : 'amount'].focus();
  }

  function elimina(spesa) {
    const { d, chiudi } = finestra(t('Eliminare la spesa?'), `<p>${h(spesa.supplier)} · ${h(dataSpesa(spesa.date))} · ${h(eur(spesa.amount))}</p>
      <p class="il-help">${t('Sparisce dal registro e dal conto economico. Dal pannello non si può annullare.')}</p>
      <footer><button type="button" class="btn" data-indietro>${t('Annulla')}</button><button type="button" class="btn btn--primary" data-conferma>${t('Elimina')}</button></footer>`);
    d.querySelector('[data-indietro]').onclick = chiudi;
    d.querySelector('[data-conferma]').onclick = () => {
      chiudi();
      salva(l => l.filter(s => String(s.id) !== String(spesa.id)), server => !server.some(s => String(s.id) === String(spesa.id)), t('Spesa eliminata.'));
    };
    d.querySelector('[data-indietro]').focus();
  }

  function crea() {
    const s = document.createElement('section');
    s.className = 'il-fin an';
    s.dataset.vista = vista;
    s.setAttribute('aria-label', { overview: t('Conto economico'), payouts: t('Accrediti'), expenses: t('Spese') }[vista]);
    s.addEventListener('click', e => {
      const filtro = leggiFiltro();
      const periodoScelto = e.target.closest('[data-periodo]');
      if (periodoScelto) { scriviFiltro({ ...filtro, periodo: periodoScelto.dataset.periodo }); disegna(true); return; }
      if (e.target.closest('[data-ricevuta]')) { scriviFiltro({ ...filtro, senzaRicevuta: !filtro.senzaRicevuta }); disegna(); return; }
      if (e.target.closest('[data-tutte]')) { scriviFiltro({ ...filtro, categoria: '', senzaRicevuta: false, testo: '' }); disegna(); return; }
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.matches('[data-nuova]')) { if (!nonLetto()) modulo(null); return; }
      const spesa = elencoAttuale().find(x => String(x.id) === b.closest('tr')?.dataset.id);
      if (!spesa) return;
      if (b.matches('[data-modifica]') && !nonLetto()) modulo(spesa);
      if (b.matches('[data-elimina]') && !nonLetto()) elimina(spesa);
    });
    s.addEventListener('change', e => {
      if (e.target.name === 'categoria') { scriviFiltro({ ...leggiFiltro(), categoria: e.target.value }); disegna(); }
    });
    s.addEventListener('input', e => {
      if (e.target.name !== 'cerca') return;
      scriviFiltro({ ...leggiFiltro(), testo: e.target.value.slice(0, 80) });
      disegna();
    });
    return s;
  }

  function disegna(periodoCambiato = false) {
    if (!sezione) return;
    const filtro = leggiFiltro();
    const ora = oraPannello();
    const mancano = mancanti();
    let nuovo;
    if (vista === 'payouts') {
      nuovo = htmlVersamenti();
    } else if (vista === 'expenses') {
      nuovo = reale() && !moduli.reali.has('expenses') ? htmlNonLetto([t('spese')]) : htmlSpese(elencoAttuale(), filtro, occupato);
    } else if (mancano.length) {
      nuovo = htmlNonLetto(mancano);
    } else {
      const p = periodo(filtro.periodo, ora);
      const c = contoEconomico(stato, p);
      const prima = contoEconomico(stato, precedente(p));
      nuovo = htmlIndicatori(c, prima) + htmlConto(c, filtro, reale()) + htmlMesi(serieMensile(stato, ora, 12));
    }
    if (nuovo === html) return;
    // La ricerca si riscrive a ogni tasto: fuoco e cursore restano dove erano.
    const attivo = document.activeElement;
    const cursore = sezione.contains(attivo) && attivo.name === 'cerca' ? [attivo.selectionStart, attivo.selectionEnd] : null;
    const primo = !html;
    html = nuovo;
    sezione.innerHTML = nuovo;
    if (cursore) {
      const campo = sezione.querySelector('input[name="cerca"]');
      campo.focus();
      campo.setSelectionRange(...cursore);
    }
    if ((primo || periodoCambiato) && !menoMovimento()) {
      const barre = sezione.querySelectorAll('.il-fin__coppia i');
      const valori = sezione.querySelectorAll('.il-fin__kpis .kpi__value');
      if (barre.length && primo) gsap.from(barre, { scaleY: 0, duration: 0.7, ease: 'expo.out', stagger: 0.015 });
      if (valori.length && periodoCambiato) gsap.from(valori, { opacity: 0, y: 4, duration: 0.35, ease: 'expo.out', stagger: 0.04, clearProps: 'opacity,transform' });
    }
  }

  // Pagina vera #/finances (pagina-finanze.js): una sezione per scheda, montata e smontata da React.
  moduli.pagine = { ...(moduli.pagine || {}), finanze: {
    monta: v => { vista = v; sezione = crea(); html = ''; return sezione; },
    ridisegna: () => disegna(),
    smonta: () => { sezione = null; html = ''; },
  } };
}
