// Contenuto della pagina «Finances» (pagina-finanze.js, gruppo Money del menu), una vista per scheda:
// overview (Profit & loss: periodo, indicatori, grafico «Entrate e uscite», «Dove sono andati», estratto con CSV),
// payouts (accrediti: nessun sistema di pagamento collegato) ed expenses (registro delle spese).
// Fino al 21/12/2026 era la scheda ospite Analytics › Finance; i vecchi indirizzi portano qui (index.html, navigazione.js).
// Il 22/12/2026 (T12) rifatta sul riferimento: «Registra spesa» sta nella testata della pagina (pagina-finanze.js chiama
// IshtarModuli.pagine.finanze.nuova), il periodo è una riga sopra gli indicatori, la riga del registro apre la modifica
// (con Elimina e Duplica) e la pillola della ricevuta cambia la spunta. Dal 23/12 (T23) la ricevuta si allega davvero,
// dalla graffetta della riga o dalla finestra: allora la pillola apre il file (ricevute.js). Decisioni D1-D8 nel ticket
// .scratch/riferimento-esterno/issues/12-finanze-fatture-fase6.md.
// I conti li fa finanza.mjs sugli ordini, sui resi e sulle spese dello stato. Le spese (stato.expenses) nei dati reali
// le carica e le salva l'adattatore (spese.mjs); nella demo restano nel browser (spese dimostrative exp-demo-…).
// Nessun dato dei fornitori di pagamento: commissioni e versamenti entrano solo come spese registrate.
// Il costo del venduto (D6) si stima solo con i dati reali: nella demo le righe degli ordini hanno prezzi del pannello
// originale (8-48 €) e i prodotti quelli del catalogo, e la stima verrebbe più grande delle vendite.
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-conti.mjs; importi e date con
// gli aiuti di lingua/lingua.mjs.
import { wt as stato, it as cambia, tn as gsap, Kt as menoMovimento } from '../assets/kit-BLRx7j0_.js';
import { h, oraPannello } from './board.js';
import {
  contoEconomico, serieMensile, periodo, precedente, variazione, costoVenduto, righeEstratto, csvEstratto, scalaEntrateUscite,
} from './finanza.mjs';
import { CATEGORIE_SPESA, nomeCategoria, coloreCategoria, filtraSpese, speseDemo, erroreSpesa, spese as adattatoreSpese } from './spese.mjs';
import { grandezza, eImmagine } from './ricevute.mjs';
import { tieniTasti } from './finestre.js';
import { scegliFile, preparaFile, inviaFile, togliFile, leggiFile } from './ricevute.js';
import { t, soldi, data, giorno as giornoCalendario, locale, lingua } from '../lingua/lingua.mjs';

const FILTRO = 'ishtar:finanza-filtro';
const PERIODI = ['mese', '3mesi', '12mesi'];
const ICONE = {
  cassa: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="6.5" width="17" height="11" rx="2"></rect><circle cx="12" cy="12" r="2.5"></circle></svg>',
  spesa: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z"></path><path d="M9 8.5h6M9 12h6"></path></svg>',
  saldo: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18.5h16"></path><path d="M6.5 15 11 10l3 3 4.5-5.5"></path></svg>',
  attesa: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"></circle><path d="M12 7.5V12l3 2"></path></svg>',
  piu: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>',
  cerca: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 4 4"></path></svg>',
  scarica: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11"></path><path d="m7.5 10.5 4.5 4.5 4.5-4.5"></path><path d="M5 19.5h14"></path></svg>',
  graffetta: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m19 11.8-6.6 6.6a4.2 4.2 0 0 1-6-6l7.2-7.2a2.8 2.8 0 0 1 4 4l-7.2 7.2a1.4 1.4 0 0 1-2-2l6.5-6.5"></path></svg>',
  vuota: '<svg class="ico ico--lg" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z"></path><path d="M9 8.5h6M9 12h4"></path></svg>',
  grafico: '<svg class="ico ico--lg" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19.5h16"></path><path d="M7 16v-5M12 16V7M17 16v-3"></path></svg>',
  banca: '<svg class="ico ico--lg" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9.5 12 4.5l8.5 5"></path><path d="M5.5 10v7M10 10v7M14 10v7M18.5 10v7"></path><path d="M3.5 19.5h17"></path></svg>',
};

// Importi con i centesimi nel formato della lingua (soldi: €1,234.50 / 1234,50 €); il segno meno è quello tipografico.
const eur = v => soldi(v);
const meno = v => (v ? eur(-v) : eur(0));
const oggi = () => { const d = new Date(oraPannello()); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
// Plurali: chi chiama passa già le due frasi tradotte, con {n} dentro.
const quanti = (n, uno, molti) => (n === 1 ? uno : molti);
const nSpese = n => quanti(n, t('{n} spesa', { n }), t('{n} spese', { n }));
const maiuscola = s => s.charAt(0).toLocaleUpperCase(locale()) + s.slice(1);
// Date del registro corte nell'anno in corso («3 dic»), con l'anno negli altri.
const dataSpesa = testo => {
  const anno = Number(String(testo).slice(0, 4));
  return giornoCalendario(testo, anno === new Date(oraPannello()).getFullYear() ? { day: 'numeric', month: 'short' } : undefined);
};
// Tacche dell'asse: importi brevi nella lingua del pannello (2K € / €2k).
const compatto = v => new Intl.NumberFormat(locale(), { style: 'currency', currency: 'EUR', notation: 'compact', maximumFractionDigits: 1 }).format(v).replace('-', '−');
const percento = q => (q > 0 && q < 0.005 ? '<1%' : `${Math.round(q * 100)}%`);

function nomePeriodo(p) {
  if (p.mesi === 1) return data(new Date(p.da), { month: 'long', year: 'numeric' });
  const fine = new Date(p.a - 1);
  const inizio = new Date(p.da);
  const breve = d => data(d, { month: 'short' }).replace('.', '');
  return inizio.getFullYear() === fine.getFullYear()
    ? `${breve(inizio)} – ${breve(fine)} ${fine.getFullYear()}`
    : `${breve(inizio)} ${inizio.getFullYear()} – ${breve(fine)} ${fine.getFullYear()}`;
}
// Nome corto sul pulsante del periodo: «Dicembre», «Ott – Dic».
function etichettaPeriodo(p) {
  const breve = d => maiuscola(data(d, { month: 'short' }).replace('.', ''));
  return p.mesi === 1 ? maiuscola(data(new Date(p.da), { month: 'long' })) : `${breve(new Date(p.da))} – ${breve(new Date(p.a - 1))}`;
}

function leggiFiltro() {
  try {
    const f = JSON.parse(sessionStorage.getItem(FILTRO) || '{}');
    return {
      periodo: PERIODI.includes(f.periodo) ? f.periodo : 'mese',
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

// Accrediti: senza un sistema di pagamento collegato non c'è nulla di vero da mostrare (niente cifre inventate).
// L'ingrosso non passa di qui: paga con bonifico e si segue nelle fatture (D7).
function htmlVersamenti() {
  return `<section class="card il-fin__versamenti"><div class="empty"><span class="empty__icon">${ICONE.banca}</span><b>${t('Nessun sistema di pagamento collegato')}</b>
    <p>${t('Gli accrediti sono i bonifici che un sistema di pagamento con carta manda alla tua banca, al netto delle sue commissioni. Collegane uno in {pagina} (Stripe, per esempio) e ogni accredito comparirà qui con le sue vendite e commissioni. Fino ad allora, le commissioni delle carte contano solo quando le registri come spese.', { pagina: t('App') })}</p>
    <a class="btn btn--sm" href="#/apps/browse">${t('Apri {pagina}', { pagina: t('App') })}</a></div>
    <p class="il-fin__nota il-fin__ingrosso">${t('L’ingrosso paga a parte, con bonifico: lo segui in {pagina}.', { pagina: `<a href="#/invoices">${t('Fatture')}</a>` })}</p></section>`;
}

function htmlPeriodo(filtro, ora) {
  const p = periodo(filtro.periodo, ora);
  const pulsanti = PERIODI.map(k => {
    const q = periodo(k, ora);
    return `<button type="button" data-periodo="${k}" aria-pressed="${filtro.periodo === k}" title="${h(nomePeriodo(q))}">${h(etichettaPeriodo(q))}</button>`;
  }).join('');
  return `<div class="il-fin__periodo"><p class="il-fin__periodo-testo"><b>${t('Periodo')}</b><span class="muted">${h(nomePeriodo(p))} · ${t('importi IVA inclusa')}</span></p>
    <div class="seg il-fin__seg" role="group" aria-label="${t('Periodo')}"><span class="seg__thumb" aria-hidden="true"></span>${pulsanti}</div></div>`;
}

function htmlIndicatori(c, prima) {
  const v = variazione(c.trattenute, prima.trattenute);
  const delta = v == null ? '' : `<span class="delta ${v >= 0 ? 'delta--up' : 'delta--down'}">${v >= 0 ? '↑' : '↓'} ${Math.abs(Math.round(v * 100))}%</span>`;
  const pagati = c.vendite.ordiniIncassati, spese = c.spese.numero, nonPagati = c.vendite.ordiniDaIncassare;
  const ordiniPagati = quanti(pagati, t('{n} ordine pagato', { n: pagati }), t('{n} ordini pagati', { n: pagati }));
  const confronto = prima.saldo === c.saldo ? t('come nel periodo prima') : t('{importo} nel periodo prima', { importo: eur(prima.saldo) });
  return `<div class="kpis il-fin__kpis il-fin__indicatori">
    <div class="kpi" style="--kc: var(--ch-online)"><div class="kpi__label">${t('Incassi trattenuti')}<span class="kpi__ico">${ICONE.cassa}</span></div>
      <span class="kpi__value">${eur(c.trattenute)}</span>
      <div class="kpi__foot">${delta}<span>${v == null ? ordiniPagati : `${t('sul periodo prima')} · ${ordiniPagati}`}${c.rimborsi.numero ? ` · ${t('rimborsi {importo}', { importo: meno(c.rimborsi.totale) })}` : ''}</span></div></div>
    <div class="kpi" style="--kc: var(--ch-wholesale)"><div class="kpi__label">${t('Spese')}<span class="kpi__ico">${ICONE.spesa}</span></div>
      <span class="kpi__value">${eur(c.spese.totale)}</span>
      <div class="kpi__foot"><span>${nSpese(spese)}${c.spese.senzaRicevuta ? ` · ${t('{n} senza ricevuta', { n: c.spese.senzaRicevuta })}` : ''}</span></div></div>
    <div class="kpi" style="--kc: var(--warn)"><div class="kpi__label">${t('Da incassare')}<span class="kpi__ico">${ICONE.attesa}</span></div>
      <span class="kpi__value">${eur(c.vendite.daIncassare)}</span>
      <div class="kpi__foot"><span>${nonPagati ? `${quanti(nonPagati, t('{n} ordine non pagato', { n: nonPagati }), t('{n} ordini non pagati', { n: nonPagati }))} · ${t('fuori dal saldo')}` : t('nessun ordine in attesa di pagamento')}</span></div></div>
    <div class="kpi" style="--kc: ${c.saldo < 0 ? 'var(--bad)' : 'var(--good)'}"><div class="kpi__label">${t('Saldo')}<span class="kpi__ico">${ICONE.saldo}</span></div>
      <span class="kpi__value${c.saldo < 0 ? ' il-fin__negativo' : ''}">${eur(c.saldo)}</span>
      <div class="kpi__foot"><span>${c.margine == null ? confronto : `${t('margine {percento}%', { percento: Math.round(c.margine * 100) })} · ${confronto}`}</span></div></div>
  </div>`;
}

// Grafico «Entrate e uscite» (D3): incassi trattenuti sopra lo zero (--data, come le barre del kit), spese sotto (neutre),
// saldo come linea. Ultimi tre mesi, dodici con il periodo di dodici mesi. Le colonne non hanno spazio fra loro, così il
// centro di ognuna (dove passa la linea) è esatto; lo spazio lo danno i margini delle barre.
function htmlGrafico(serie) {
  const s = scalaEntrateUscite(serie);
  const tot = s.alto + s.basso;
  const pct = v => (tot ? (v / tot) * 100 : 0);
  const n = serie.length;
  const valori = m => ({ mese: m.etichetta, entrate: eur(m.entrate), uscite: meno(m.uscite), saldo: eur(m.saldo) });
  const legenda = `<div class="legend il-fin__legenda"><span><i style="background: var(--data)"></i>${t('Incassi trattenuti')}</span><span><i class="il-fin__campione-uscite"></i>${t('Spese')}</span><span><i class="il-fin__campione-saldo"></i>${t('Saldo')}</span></div>`;
  const griglia = s.tacche.map(x => `<div class="${x.valore === 0 ? 'il-fin__zero' : ''}" style="position:absolute;left:0;right:0;top:${x.pos * 100}%"><span>${h(compatto(x.valore))}</span></div>`).join('');
  const punti = serie.map((m, i) => [((i + 0.5) / n) * 100, s.zero * 100 - pct(m.saldo)]);
  const colonne = serie.map((m, i) => `<div class="bars__col il-fin__col${i === n - 1 ? ' is-hi' : ''}" data-mese="${i}" tabindex="0" aria-label="${h(t('{mese}: entrate {entrate}, uscite {uscite}, saldo {saldo}', valori(m)))}">
      <div class="il-fin__su" style="height:${pct(s.alto)}%"><i class="bars__bar" style="transform:scaleY(${s.alto && m.entrate > 0 ? m.entrate / s.alto : 0})"></i></div>
      <div class="il-fin__giu" style="height:${pct(s.basso)}%"><i class="il-fin__uscita" style="transform:scaleY(${s.basso && m.uscite > 0 ? m.uscite / s.basso : 0})"></i></div>
      <span class="bars__label">${h(m.etichetta)}</span></div>`).join('');
  const linea = s.vuota ? '' : `<svg class="il-fin__linea" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${punti.map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`).join(' ')}" vector-effect="non-scaling-stroke"></polyline></svg>
      ${punti.map(([x, y]) => `<i class="il-fin__punto" style="left:${x.toFixed(3)}%;top:${y.toFixed(3)}%"></i>`).join('')}`;
  return `<section class="card il-fin__mesi"><div class="chead"><div class="chead__text"><h2>${t('Entrate e uscite')}</h2><p>${n === 12 ? t('Ultimi dodici mesi') : t('Ultimi tre mesi')} · ${t('la linea è il saldo')}</p></div>${legenda}</div>
    <div class="bars il-fin__grafico${s.vuota ? ' il-fin__grafico--vuoto' : ''}" role="group" aria-label="${t('Entrate e uscite per mese')}">
      <div class="bars__grid">${griglia}</div>
      <div class="bars__cols">${colonne}${linea}</div>
      ${s.vuota ? `<p class="il-fin__vuoto muted">${t('Nessun incasso né spesa in questi mesi.')}</p>` : ''}
    </div></section>`;
}

// «Dove sono andati» (D4): una barra impilata e una riga per categoria, colori fissi di spese.mjs.
function htmlDove(c, p) {
  const g = c.spese.perCategoria;
  const corpo = !g.length
    ? `<div class="empty"><span class="empty__icon">${ICONE.vuota}</span><b>${t('Nessuna spesa in questo periodo')}</b><p>${t('Le spese registrate compaiono qui divise per categoria.')}</p></div>`
    : `<div class="il-fin__pila" role="img" aria-label="${h(g.map(x => `${nomeCategoria(x.id)} ${percento(x.quota)}`).join(', '))}">${g.map(x => `<i style="flex:${x.quota} 1 0;background:${coloreCategoria(x.id)}"></i>`).join('')}</div>
      <ul class="il-fin__categorie">${g.map(x => `<li><i style="background:${coloreCategoria(x.id)}"></i><span>${h(nomeCategoria(x.id))}</span><small class="muted">${percento(x.quota)}</small><b class="amt">${eur(x.totale)}</b></li>`).join('')}</ul>`;
  return `<section class="card il-fin__dove"><div class="chead"><div class="chead__text"><h2>${t('Dove sono andati')}</h2><p>${t('{importo} di spese', { importo: eur(c.spese.totale) })} · ${h(nomePeriodo(p))}</p></div></div>${corpo}</section>`;
}

// Estratto (D5): il conto del periodo, riga per riga; «Esporta CSV» scarica le stesse righe (righeEstratto).
function htmlEstratto(c, righe, reale) {
  const cella = r => {
    const valore = r.chiave === 'saldo' ? `<span class="${c.saldo < 0 ? 'il-fin__negativo' : 'il-fin__positivo'}">${eur(r.importo)}</span>` : eur(r.importo);
    const voce = r.tipo === 'categoria'
      ? `<span class="il-fin__rientro"><i class="il-fin__pallino" style="background:${coloreCategoria(r.categoria)}"></i>${h(r.voce)}</span>`
      : r.tipo === 'totale' ? `<b>${h(r.voce)}</b>` : h(r.voce);
    const classe = { totale: `il-fin__totale${r.chiave === 'saldo' ? ' il-fin__saldo' : ''}`, info: 'il-fin__info' }[r.tipo] ?? '';
    return `<tr class="${classe}"><td>${voce}${r.nota ? `<small class="muted"> · ${h(r.nota)}</small>` : ''}</td><td class="r ${r.tipo === 'totale' ? 'amt' : 'muted'}" data-label="${t('Importo')}">${valore}</td></tr>`;
  };
  return `<section class="card card--flush il-fin__conto"><div class="chead"><div class="chead__text"><h2>${t('Estratto')}</h2><p>${h(nomePeriodo(c.periodo))} · ${t('importi IVA inclusa')}</p></div>
      <button type="button" class="btn btn--sm" data-esporta>${ICONE.scarica}${t('Esporta CSV')}</button></div>
    <div class="table-wrap"><table class="table il-fin__tabella"><caption class="il-fin__nascosto">${t('Estratto di {periodo}', { periodo: h(nomePeriodo(c.periodo)) })}</caption>
      <thead><tr><th>${t('Voce')}</th><th class="r">${t('Importo')}</th></tr></thead><tbody>${righe.map(cella).join('')}</tbody></table></div>
    <p class="il-fin__nota">${t('È un saldo di cassa, non un utile: niente ammortamenti né imposte.')} ${c.spese.iva ? `${t('IVA scritta sulle spese: {importo}.', { importo: eur(c.spese.iva) })} ` : ''}${reale ? t('Il costo dei prodotti venduti è una stima dal costo d’acquisto scritto nel catalogo e non entra nel saldo: la merce comprata è già fra le spese quando la registri.') : t('Nella demo il costo dei prodotti venduti non si stima: i prezzi degli ordini dimostrativi non sono quelli del catalogo. Compare con i dati reali.')} ${reale ? t('Incassi e rimborsi vengono dai pagamenti registrati nel database, nel giorno in cui sono avvenuti; le commissioni dei pagamenti non sono collegate: entrano solo se le registri come spese.') : t('Nella demo gli incassi sono gli ordini pagati, nel giorno dell’ordine; le commissioni dei pagamenti non sono collegate: entrano solo se le registri come spese.')}</p>
  </section>`;
}

function htmlStrumenti(tutte, filtro) {
  const opzioni = [['', t('Tutte le categorie')], ...CATEGORIE_SPESA.map(c => [c.id, c.nome])]
    .map(([v, testo]) => `<option value="${v}"${filtro.categoria === v ? ' selected' : ''}>${h(testo)}</option>`).join('');
  return `<div class="toolbar il-fin__strumenti"><label class="inwrap">${ICONE.cerca}<input class="input" type="search" name="cerca" placeholder="${t('Cerca fornitore')}" aria-label="${t('Cerca per fornitore')}" value="${h(filtro.testo)}" maxlength="80"></label>
    <select class="select" name="categoria" aria-label="${t('Categoria')}">${opzioni}</select>
    <div class="chips" role="group" aria-label="${t('Ricevuta')}"><button type="button" class="chip" data-ricevuta aria-pressed="${filtro.senzaRicevuta}">${t('Senza ricevuta')}<span class="badge">${tutte.filter(s => !s.receipt).length}</span></button></div></div>`;
}

// Con il file allegato la pillola lo apre; senza, cambia la spunta (D8) e la graffetta accanto allega il file.
function htmlRicevuta(s, dis) {
  if (s.file) return `<button type="button" class="pill pill--good il-fin__ricevuta" data-apri-file title="${h(t('Apri {nome}', { nome: s.file.name }))}"${dis}>${ICONE.graffetta}${t('Allegata')}</button>`;
  return `<button type="button" class="pill ${s.receipt ? 'pill--good' : 'pill--warn'} il-fin__ricevuta" data-spunta aria-pressed="${s.receipt}" title="${s.receipt ? t('Segna la ricevuta come mancante') : t('Segna la ricevuta come presente')}"${dis}>${s.receipt ? t('Presente') : t('Manca')}</button>`
    + `<button type="button" class="ibtn ibtn--sm ibtn--flat" data-allega aria-label="${h(t('Allega la ricevuta di {fornitore}', { fornitore: s.supplier }))}" title="${t('Allega il file')}"${dis}>${ICONE.graffetta}</button>`;
}

function htmlSpese(tutte, filtro, occupato) {
  const elenco = filtraSpese(tutte, filtro);
  const dis = occupato ? ' disabled' : '';
  let corpo, titolo, sotto;
  if (!tutte.length) {
    titolo = t('Registro spese');
    sotto = t('Di ogni spesa puoi allegare la ricevuta, in PDF o in foto.');
    corpo = `<div class="empty"><span class="empty__icon">${ICONE.vuota}</span><b>${t('Nessuna spesa registrata')}</b>
      <p>${t('Affitto, merce, spedizioni, stipendi: registrale qui e il conto economico le sottrae dagli incassi.')}</p><button type="button" class="btn btn--sm btn--primary" data-nuova${dis}>${ICONE.piu}${t('Registra spesa')}</button></div>`;
  } else if (!elenco.length) {
    titolo = nSpese(0);
    sotto = t('Nessuna spesa con questi filtri');
    corpo = `<div class="empty"><span class="empty__icon">${ICONE.vuota}</span><b>${t('Nessuna spesa con questi filtri')}</b><p>${t('Prova un’altra categoria o togli la ricerca.')}</p><button type="button" class="btn btn--sm" data-tutte>${t('Mostra tutte')}</button></div>`;
  } else {
    const righe = elenco.map(s => `<tr class="is-click" data-id="${h(s.id)}">
      <td data-label="${t('Fornitore')}"><span class="il-fin__fornitore"><i class="il-fin__pallino" style="background:${coloreCategoria(s.category)}"></i><span class="il-fin__cella"><button type="button" class="il-fin__apri" data-modifica${dis}>${h(s.supplier)}</button>${s.note ? `<small class="muted il-fin__nota-riga">${h(s.note)}</small>` : ''}</span></span></td>
      <td data-label="${t('Categoria')}">${h(nomeCategoria(s.category))}</td>
      <td data-label="${t('Data')}" class="muted hide-sm">${h(dataSpesa(s.date))}</td>
      <td data-label="${t('Ricevuta')}"><span class="il-fin__ric">${htmlRicevuta(s, dis)}</span></td>
      <td class="r amt" data-label="${t('Importo')}"><span class="il-fin__cella il-fin__cella--r">${eur(s.amount)}${s.vat ? `<small class="muted">${t('IVA {importo}', { importo: eur(s.vat) })}</small>` : ''}</span></td></tr>`).join('');
    const totale = elenco.reduce((x, s) => x + Math.round(s.amount * 100), 0) / 100;
    titolo = nSpese(elenco.length);
    sotto = `${eur(totale)} · ${elenco.length === tutte.length ? t('tutte le date, dalla più recente') : t('con i filtri scelti, dalla più recente')}`;
    corpo = `<div class="table-wrap"><table class="table table--stack il-fin__registro"><thead><tr><th>${t('Fornitore')}</th><th>${t('Categoria')}</th><th>${t('Data')}</th><th>${t('Ricevuta')}</th><th class="r">${t('Importo')}</th></tr></thead>
      <tbody>${righe}</tbody></table></div><p class="il-fin__piede muted">${t('Tocca la pillola per dire se la ricevuta c’è, la graffetta per allegare il file (PDF o foto, fino a 10 MB), la riga per modificare.')}</p>`;
  }
  return `${htmlStrumenti(tutte, filtro)}<section class="card card--flush il-fin__spese"${occupato ? ' aria-busy="true"' : ''}><div class="chead"><div class="chead__text"><h2>${h(titolo)}</h2><p>${sotto}</p></div></div>
    <div aria-live="polite">${corpo}</div></section>`;
}

// Finestra nello stile dei dialog del catalogo (come azioni-ordine.js): dentro il suo controller valgono le regole di catalogo.css.
function finestra(titolo, corpo, chiusa) {
  document.querySelector('.il-fin-dialog')?.remove();
  const d = document.createElement('dialog');
  d.className = 'il-dialog modal glass il-fin-dialog';
  d.setAttribute('aria-label', titolo);
  d.innerHTML = `<header><h2>${h(titolo)}</h2><button type="button" class="il-close btn" aria-label="${t('Chiudi finestra')}">×</button></header><div class="il-dialog-body">${corpo}</div>`;
  (window.IshtarCatalog ?? document.body).append(d);
  let fatto = false;
  const fine = () => { if (fatto) return; fatto = true; d.remove(); chiusa?.(); };
  const chiudi = () => { if (d.open) d.close(); fine(); };
  d.querySelector('.il-close').onclick = chiudi;
  d.addEventListener('close', fine);
  tieniTasti(d).showModal();
  return { d, chiudi };
}

function scarica(testo, nome) {
  const url = URL.createObjectURL(new Blob([testo], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nome });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/* ───────────── Installazione ───────────── */

export function installaFinanza(moduli) {
  preparaStato(moduli);
  let sezione = null;
  let html = '';
  let occupato = false;
  let vista = 'overview';
  let serieMostrata = [];
  let cursorePrima = null;
  let osservatore = null;

  const elencoAttuale = () => (Array.isArray(stato.expenses) ? stato.expenses : []);
  const reale = () => moduli.modalita === 'reale';
  const NECESSARI = [['orders', t('ordini')], ['returns', t('resi')], ['expenses', t('spese')]];
  const mancanti = () => (reale() ? NECESSARI.filter(([k]) => !moduli.reali.has(k)).map(([, nome]) => nome) : []);
  // Dopo una finestra il fuoco torna a chi l'ha aperta; se non c'è più, al pulsante della testata (D1).
  const testata = () => document.querySelector('[data-il-azione="nuova-spesa"]');
  const torna = origine => () => { const el = origine?.isConnected ? origine : testata(); el?.focus?.(); };

  // Il ridisegno riscrive la sezione: il fuoco torna sul controllo equivalente (stessa riga, stesso tipo), se c'è ancora.
  const SEGNI = ['data-spunta', 'data-apri-file', 'data-allega', 'data-modifica', 'data-periodo', 'data-ricevuta', 'data-esporta', 'data-nuova', 'data-tutte'];
  function posizione(el) {
    if (!sezione || !el || !sezione.contains(el)) return null;
    const segno = SEGNI.find(a => el.hasAttribute(a));
    return segno ? { id: el.closest('tr[data-id]')?.dataset.id ?? null, segno, valore: el.getAttribute(segno) } : null;
  }
  function rimetti(p) {
    if (!p || !sezione) return false;
    const base = p.id ? sezione.querySelector(`tr[data-id="${CSS.escape(p.id)}"]`) : sezione;
    const el = base?.querySelector(p.valore ? `[${p.segno}="${CSS.escape(p.valore)}"]` : `[${p.segno}]`);
    if (!el || el.disabled) return false;
    el.focus();
    return true;
  }
  const fuocoPerso = () => !document.activeElement || document.activeElement === document.body;

  // Elenco rimasto nel browser e non ancora letto dal database: una modifica qui non arriverebbe al server.
  function nonLetto() {
    if (!reale() || moduli.reali.has('expenses')) return false;
    moduli.avviso(t('Le spese non sono ancora state lette dal database: nulla è stato salvato. Riprova fra poco.'), true);
    return true;
  }

  // Durante il salvataggio i pulsanti sono spenti e il fuoco cade: alla fine torna dov'era (la riga, anche dopo
  // «Salva modifiche», o la pillola) oppure, se la riga non c'è più, al pulsante della testata.
  async function salva(muta, riuscita, messaggio, ritorno = null) {
    if (nonLetto()) return false;
    let salvata = true;
    const dove = ritorno ?? posizione(document.activeElement);
    cambia(s => { s.expenses = muta([...(s.expenses || [])]); });
    if (reale()) {
      occupato = true;
      disegna();
      try { await moduli.salvaOra(); } finally { occupato = false; }
      salvata = riuscita(moduli.server.get('expenses') || []);
    }
    if (salvata && messaggio) moduli.avviso(messaggio);
    disegna();
    if (dove && fuocoPerso() && !rimetti(dove)) testata()?.focus();
    return salvata;
  }

  // File della ricevuta: prima si salva quello che è in corso, poi il file va all'archivio (nella demo resta nel browser)
  // e l'elenco si rilegge. `file` null toglie quello che c'è. Vero se è andata a buon fine.
  async function cambiaFile(id, file, messaggio, errore = t('Il file non è stato salvato: {errore}'), ritorno = null) {
    if (nonLetto()) return false;
    const dove = ritorno ?? posizione(document.activeElement);
    let riuscita = false;
    occupato = true;
    disegna();
    try {
      if (reale()) await moduli.salvaOra();
      if (file) await inviaFile(moduli, id, file); else await togliFile(moduli, id);
      if (reale()) await moduli.carica([adattatoreSpese]);
      else cambia(s => { const x = (s.expenses || []).find(v => String(v.id) === String(id)); if (x) { x.file = file ? { name: file.name, type: file.type, size: file.size } : null; x.receipt = Boolean(file); } });
      riuscita = true;
      moduli.avviso(messaggio);
    } catch (e) { moduli.avviso(errore.replace('{errore}', e.message), true); } finally { occupato = false; }
    disegna();
    if (dove && fuocoPerso() && !rimetti(dove) && !rimetti({ ...dove, segno: 'data-apri-file', valore: '' }) && !rimetti({ ...dove, segno: 'data-allega', valore: '' })) testata()?.focus();
    return riuscita;
  }

  async function scegli() {
    const scelto = await scegliFile();
    if (!scelto) return null;
    try { return await preparaFile(scelto); } catch (e) { moduli.avviso(e.message, true); return null; }
  }

  async function allega(spesa, origine) {
    const dove = posizione(origine);
    const file = await scegli();
    if (file) await cambiaFile(spesa.id, file, t('Ricevuta allegata.'), undefined, dove);
  }

  // Il file si guarda dentro il pannello: immagine o PDF. «Scarica» lo salva con il suo nome.
  async function apriFile(spesa, origine) {
    let url;
    try { url = URL.createObjectURL(await leggiFile(moduli, spesa.id, spesa.file.type)); } catch (e) { moduli.avviso(e.message, true); return; }
    const nome = h(spesa.file.name);
    const { d, chiudi } = finestra(t('Ricevuta di {fornitore}', { fornitore: spesa.supplier }), `
      <div class="il-fin__anteprima">${eImmagine(spesa.file.type) ? `<img src="${url}" alt="${nome}">` : `<iframe src="${url}" title="${nome}"></iframe>`}</div>
      <p class="il-help">${nome} · ${h(grandezza(spesa.file.size))}</p>
      <footer><button type="button" class="btn" data-indietro>${t('Chiudi')}</button><a class="btn btn--primary" href="${url}" download="${nome}">${ICONE.scarica}${t('Scarica')}</a></footer>`, () => { URL.revokeObjectURL(url); torna(origine)(); });
    d.classList.add('il-fin-dialog--file');
    d.querySelector('[data-indietro]').onclick = chiudi;
    d.querySelector('[data-indietro]').focus();
  }

  // Nuova spesa (spesa null, eventualmente da un modello: Duplica) o modifica di una registrata.
  function modulo(spesa, origine, modello = null) {
    const nuova = !spesa;
    const x = spesa ?? modello ?? { date: oggi(), supplier: '', category: 'merce', amount: '', vat: null, receipt: false, file: null, note: '' };
    const piede = nuova
      ? `<button type="button" class="btn" data-indietro>${t('Annulla')}</button><button type="submit" class="btn btn--primary">${t('Registra')}</button>`
      : `<span class="il-fin__sinistra"><button type="button" class="btn" data-elimina>${t('Elimina')}</button><button type="button" class="btn" data-duplica>${t('Duplica')}</button></span><button type="button" class="btn" data-indietro>${t('Annulla')}</button><button type="submit" class="btn btn--primary">${t('Salva modifiche')}</button>`;
    const { d, chiudi } = finestra(nuova ? t('Registra spesa') : t('Modifica spesa'), `
      <form novalidate><div class="il-form-grid">
        <label class="il-field il-full"><span>${t('Fornitore')}</span><input name="supplier" maxlength="120" autocomplete="off" value="${h(x.supplier)}" required></label>
        <label class="il-field"><span>${t('Categoria')}</span><select name="category">${CATEGORIE_SPESA.map(c => `<option value="${c.id}"${c.id === x.category ? ' selected' : ''}>${h(c.nome)}</option>`).join('')}</select></label>
        <label class="il-field"><span>${t('Data')}</span><input name="date" type="date" value="${h(x.date)}" max="2099-12-31" required></label>
        <label class="il-field"><span>${t('Importo (€, IVA inclusa)')}</span><input name="amount" type="number" inputmode="decimal" min="0.01" step="0.01" value="${x.amount === '' ? '' : h(x.amount)}" required></label>
        <label class="il-field"><span>${t('di cui IVA (€, facoltativa)')}</span><input name="vat" type="number" inputmode="decimal" min="0" step="0.01" value="${x.vat == null ? '' : h(x.vat)}"></label>
        <label class="il-field il-full"><span>${t('Nota (facoltativa)')}</span><input name="note" maxlength="500" autocomplete="off" value="${h(x.note)}"></label>
        <label class="il-full il-fin__spunta"><input name="receipt" type="checkbox"${x.receipt ? ' checked' : ''}> ${t('Ho la ricevuta o la fattura')}</label>
        <div class="il-full il-fin__file" data-file></div>
      </div>
      <p class="il-form-error" role="alert"></p>
      <footer>${piede}</footer></form>`, torna(origine));
    const form = d.querySelector('form');
    d.querySelector('[data-indietro]').onclick = chiudi;
    if (!nuova) {
      d.querySelector('[data-elimina]').onclick = () => { chiudi(); elimina(spesa, origine); };
      d.querySelector('[data-duplica]').onclick = () => { chiudi(); modulo(null, origine, { ...spesa, date: oggi(), receipt: false, file: null }); };
    }
    // Il file scelto o tolto qui vale solo quando si salva la spesa, come gli altri campi.
    let scelto = null, tolto = false;
    const riquadro = d.querySelector('[data-file]');
    function mostraFile(fuoco) {
      const c = scelto ?? (tolto ? null : x.file) ?? null;
      const spunta = form.elements.receipt;
      if (c) spunta.checked = true;
      spunta.disabled = Boolean(c);
      riquadro.innerHTML = c
        ? `<span class="il-fin__file-nome">${ICONE.graffetta}<span title="${h(c.name)}">${h(c.name)}</span><small class="muted">${h(grandezza(c.size))}</small></span>
          <span class="il-fin__file-azioni">${scelto ? '' : `<button type="button" class="btn btn--sm" data-vedi>${t('Apri')}</button>`}<button type="button" class="btn btn--sm" data-scegli>${t('Sostituisci')}</button><button type="button" class="btn btn--sm" data-leva>${t('Togli il file')}</button></span>`
        : `<button type="button" class="btn btn--sm" data-scegli>${ICONE.graffetta}${t('Allega il file')}</button><small class="muted">${t('PDF, JPG, PNG o WebP, fino a 10 MB')}</small>`;
      riquadro.querySelector('[data-scegli]').onclick = async () => {
        const file = await scegli();
        if (!file || !d.isConnected) return;
        scelto = file; tolto = false; mostraFile(true);
      };
      const leva = riquadro.querySelector('[data-leva]');
      if (leva) leva.onclick = () => { if (scelto) scelto = null; else tolto = true; if (!(x.file && !tolto)) spunta.checked = false; mostraFile(true); };
      const vedi = riquadro.querySelector('[data-vedi]');
      if (vedi) vedi.onclick = () => { chiudi(); apriFile(spesa, origine); };
      if (fuoco) riquadro.querySelector('[data-scegli]').focus();
    }
    mostraFile();
    form.onsubmit = async e => {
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
        // Il file parte dopo la spesa, che nasce con la spunta del modulo; allegandolo la spunta la mette il server.
        const voce = { ...dati, file: null, id: `exp-${Date.now()}`, t: oraPannello() };
        let id = voce.id;
        const trovata = server => { const s = server.find(v => !prima.has(String(v.id)) && v.supplier === voce.supplier && v.date === voce.date && v.amount === voce.amount); if (s) id = s.id; return Boolean(s); };
        if (await salva(l => [voce, ...l], trovata, scelto ? '' : t('Spesa registrata.')) && scelto) {
          await cambiaFile(id, scelto, t('Spesa registrata con la sua ricevuta.'), t('La spesa è registrata, ma il file no: {errore}'));
        }
      } else {
        const dove = posizione(document.activeElement);
        if (tolto && !scelto && !await cambiaFile(spesa.id, null, t('File della ricevuta tolto.'), undefined, dove)) return;
        const uguale = s => ['date', 'supplier', 'category', 'amount', 'vat', 'receipt', 'note'].every(k => (s[k] ?? null) === (dati[k] ?? null) || (k === 'note' && !s[k] && !dati[k]));
        if (uguale(elencoAttuale().find(s => String(s.id) === String(spesa.id)) ?? {}) && (scelto || tolto)) {
          if (scelto) await cambiaFile(spesa.id, scelto, t('Ricevuta allegata.'), undefined, dove);
          return;
        }
        const salvata = await salva(l => l.map(s => (String(s.id) === String(spesa.id) ? { ...s, ...dati } : s)), server => server.some(s => String(s.id) === String(spesa.id) && uguale(s)), scelto ? '' : t('Spesa aggiornata.'), dove);
        if (salvata && scelto) await cambiaFile(spesa.id, scelto, t('Spesa aggiornata, ricevuta allegata.'), t('La spesa è aggiornata, ma il file no: {errore}'), dove);
      }
    };
    form.elements[nuova && !modello ? 'supplier' : 'amount'].focus();
  }

  function elimina(spesa, origine) {
    const { d, chiudi } = finestra(t('Eliminare la spesa?'), `<p>${h(spesa.supplier)} · ${h(dataSpesa(spesa.date))} · ${h(eur(spesa.amount))}</p>
      <p class="il-help">${t('Sparisce dal registro e dal conto economico. Dal pannello non si può annullare.')}</p>
      <footer><button type="button" class="btn" data-indietro>${t('Annulla')}</button><button type="button" class="btn btn--primary" data-conferma>${t('Elimina')}</button></footer>`, torna(origine));
    d.querySelector('[data-indietro]').onclick = chiudi;
    d.querySelector('[data-conferma]').onclick = () => {
      chiudi();
      if (!reale() && spesa.file) togliFile(moduli, spesa.id).catch(() => {});
      salva(l => l.filter(s => String(s.id) !== String(spesa.id)), server => !server.some(s => String(s.id) === String(spesa.id)), t('Spesa eliminata.'));
    };
    d.querySelector('[data-indietro]').focus();
  }

  // La pillola della ricevuta cambia solo la spunta (D8), senza aprire la riga.
  function spunta(spesa) {
    const valore = !spesa.receipt;
    salva(l => l.map(s => (String(s.id) === String(spesa.id) ? { ...s, receipt: valore } : s)),
      server => server.some(s => String(s.id) === String(spesa.id) && s.receipt === valore),
      valore ? t('Ricevuta segnata come presente.') : t('Ricevuta segnata come mancante.'));
  }

  function esporta() {
    const p = periodo(leggiFiltro().periodo, oraPannello());
    const c = contoEconomico(stato, p);
    const righe = righeEstratto(c, reale() ? costoVenduto(stato, p) : null);
    const csv = csvEstratto(righe, {
      titolo: t('Estratto di {periodo}', { periodo: nomePeriodo(p) }),
      intestazione: [t('Voce'), t('Nota'), t('Importo (EUR)')],
      ...(lingua() === 'it' ? { separatore: ';', decimale: ',' } : { separatore: ',', decimale: '.' }),
    });
    const mese = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
    const nome = p.mesi === 1 ? mese(p.da) : `${mese(p.da)}_${mese(p.a - 1)}`;
    scarica(csv, `${t('estratto')}-${nome}.csv`);
    moduli.avviso(t('Estratto scaricato in CSV.'));
  }

  // Suggerimento del grafico: uno solo, nell'area delle colonne, accanto alla colonna sotto il puntatore o con il fuoco.
  // La posizione si misura: a destra della colonna se c'è posto, altrimenti a sinistra, sempre dentro il grafico (a 390
  // una colonna è larga meno del riquadro); può coprire la colonna delle tacche, non uscire dalla card.
  function suggerisci(col) {
    const m = serieMostrata[Number(col.dataset.mese)];
    const area = col.parentElement;
    const grafico = col.closest('.il-fin__grafico');
    if (!m || !area || !grafico) return;
    sezione.querySelectorAll('.il-fin__col.is-tip').forEach(x => { if (x !== col) x.classList.remove('is-tip'); });
    const [a, n] = m.chiave.split('-').map(Number);
    let tip = area.querySelector('.il-fin__tip');
    if (!tip) { tip = document.createElement('div'); tip.className = 'charttip charttip--glass il-fin__tip'; tip.setAttribute('aria-hidden', 'true'); area.append(tip); }
    tip.innerHTML = `<b>${h(maiuscola(data(new Date(a, n - 1, 1), { month: 'long', year: 'numeric' })))}</b>
      <span class="charttip__row"><i style="background: var(--data)"></i>${t('Incassi trattenuti')}<em>${eur(m.entrate)}</em></span>
      <span class="charttip__row"><i class="il-fin__campione-uscite"></i>${t('Spese')}<em>${meno(m.uscite)}</em></span>
      <span class="charttip__row"><i class="il-fin__campione-saldo"></i>${t('Saldo')}<em>${eur(m.saldo)}</em></span>`;
    col.classList.add('is-tip');
    const ra = area.getBoundingClientRect(), rc = col.getBoundingClientRect(), rg = grafico.getBoundingClientRect();
    const w = tip.offsetWidth, centro = rc.left + rc.width / 2 - ra.left;
    const minimo = rg.left - ra.left, massimo = rg.right - ra.left - w;
    let x = centro + 14;
    if (x > massimo) x = centro - 14 - w;
    tip.style.left = `${Math.round(Math.max(minimo, Math.min(x, massimo)))}px`;
  }
  function nascondi(col) {
    col.classList.remove('is-tip');
    col.parentElement?.querySelector('.il-fin__tip')?.remove();
  }

  function crea() {
    const s = document.createElement('section');
    s.className = 'il-fin an';
    s.dataset.vista = vista;
    s.setAttribute('aria-label', { overview: t('Conto economico'), payouts: t('Accrediti'), expenses: t('Spese') }[vista]);
    s.addEventListener('click', e => {
      const filtro = leggiFiltro();
      const periodoScelto = e.target.closest('[data-periodo]');
      if (periodoScelto) { if (periodoScelto.dataset.periodo !== filtro.periodo) { scriviFiltro({ ...filtro, periodo: periodoScelto.dataset.periodo }); disegna(true); } return; }
      if (e.target.closest('[data-ricevuta]')) { scriviFiltro({ ...filtro, senzaRicevuta: !filtro.senzaRicevuta }); disegna(); return; }
      if (e.target.closest('[data-tutte]')) {
        scriviFiltro({ ...filtro, categoria: '', senzaRicevuta: false, testo: '' });
        disegna();
        if (fuocoPerso()) sezione.querySelector('input[name="cerca"]')?.focus();
        return;
      }
      if (e.target.closest('[data-esporta]')) { esporta(); return; }
      const b = e.target.closest('button');
      if (b?.disabled) return;
      if (b?.matches('[data-nuova]')) { if (!nonLetto()) modulo(null, b); return; }
      const riga = e.target.closest('tr[data-id]');
      if (!riga || occupato || (b && !b.matches('[data-modifica], [data-spunta], [data-allega], [data-apri-file]'))) return;
      const spesa = elencoAttuale().find(x => String(x.id) === riga.dataset.id);
      if (!spesa || nonLetto()) return;
      if (b?.matches('[data-spunta]')) spunta(spesa);
      else if (b?.matches('[data-allega]')) allega(spesa, b);
      else if (b?.matches('[data-apri-file]')) apriFile(spesa, b);
      else modulo(spesa, riga.querySelector('[data-modifica]'));
    });
    s.addEventListener('change', e => {
      if (e.target.name === 'categoria') { scriviFiltro({ ...leggiFiltro(), categoria: e.target.value }); disegna(); }
    });
    s.addEventListener('input', e => {
      if (e.target.name !== 'cerca') return;
      scriviFiltro({ ...leggiFiltro(), testo: e.target.value.slice(0, 80) });
      disegna();
    });
    const colonna = e => e.target.closest?.('.il-fin__col');
    s.addEventListener('pointerover', e => { const col = colonna(e); if (col) suggerisci(col); });
    s.addEventListener('pointerout', e => { const col = colonna(e); if (col && !col.contains(e.relatedTarget)) nascondi(col); });
    s.addEventListener('focusin', e => { const col = colonna(e); if (col) suggerisci(col); });
    s.addEventListener('focusout', e => { const col = colonna(e); if (col) nascondi(col); });
    return s;
  }

  // Il cursore del selettore (.seg__thumb del kit) va sotto il periodo scelto; si sposta con un'animazione al cambio.
  function cursore(animato) {
    const seg = sezione?.querySelector('.il-fin__seg');
    const thumb = seg?.querySelector('.seg__thumb');
    const scelto = seg?.querySelector('button[aria-pressed="true"]');
    if (!thumb || !scelto || !scelto.offsetWidth) return;
    const ora = { x: scelto.offsetLeft, w: scelto.offsetWidth };
    Object.assign(thumb.style, { left: '0px', right: 'auto', top: `${scelto.offsetTop}px`, bottom: 'auto', height: `${scelto.offsetHeight}px`, borderRadius: '10px', opacity: '1' });
    if (animato && cursorePrima && !menoMovimento()) gsap.fromTo(thumb, { x: cursorePrima.x, width: cursorePrima.w }, { x: ora.x, width: ora.w, duration: 0.35, ease: 'expo.out' });
    else gsap.set(thumb, { x: ora.x, width: ora.w });
    cursorePrima = ora;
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
      serieMostrata = serieMensile(stato, ora, p.mesi === 12 ? 12 : 3);
      nuovo = htmlPeriodo(filtro, ora) + htmlIndicatori(c, prima)
        + `<div class="il-fin__riga">${htmlGrafico(serieMostrata)}${htmlDove(c, p)}</div>`
        + htmlEstratto(c, righeEstratto(c, reale() ? costoVenduto(stato, p) : null), reale());
    }
    if (nuovo === html) { cursore(false); return; }
    // La ricerca si riscrive a ogni tasto: fuoco e cursore restano dove erano. Gli altri controlli: rimetti().
    const attivo = document.activeElement;
    const cursoreTesto = sezione.contains(attivo) && attivo.name === 'cerca' ? [attivo.selectionStart, attivo.selectionEnd] : null;
    const ritorno = posizione(attivo);
    const primo = !html;
    html = nuovo;
    sezione.innerHTML = nuovo;
    if (cursoreTesto) {
      const campo = sezione.querySelector('input[name="cerca"]');
      campo.focus();
      campo.setSelectionRange(...cursoreTesto);
    } else rimetti(ritorno);
    osservatore?.disconnect();
    const seg = sezione.querySelector('.il-fin__seg');
    if (seg && 'ResizeObserver' in window) { osservatore = new ResizeObserver(() => cursore(false)); osservatore.observe(seg); }
    cursore(periodoCambiato);
    if ((primo || periodoCambiato) && !menoMovimento()) {
      const barre = [...sezione.querySelectorAll('.il-fin__grafico:not(.il-fin__grafico--vuoto) .bars__bar, .il-fin__grafico:not(.il-fin__grafico--vuoto) .il-fin__uscita')];
      const punti = sezione.querySelectorAll('.il-fin__punto, .il-fin__linea');
      const pila = sezione.querySelectorAll('.il-fin__pila i');
      const valori = sezione.querySelectorAll('.il-fin__kpis .kpi__value');
      if (barre.length) gsap.from(barre, { scaleY: 0, duration: 0.7, ease: 'expo.out', stagger: 0.03 });
      if (punti.length) gsap.from(punti, { opacity: 0, duration: 0.5, delay: 0.25, ease: 'power2.out', clearProps: 'opacity' });
      if (pila.length) gsap.from(pila, { scaleX: 0, transformOrigin: '0 50%', duration: 0.6, ease: 'expo.out', stagger: 0.03, clearProps: 'transform' });
      if (valori.length && periodoCambiato) gsap.from(valori, { opacity: 0, y: 4, duration: 0.35, ease: 'expo.out', stagger: 0.04, clearProps: 'opacity,transform' });
    }
  }

  // Pagina vera #/finances (pagina-finanze.js): una sezione per scheda, montata e smontata da React. nuova() è il
  // pulsante «Registra spesa» della testata (D1).
  moduli.pagine = { ...(moduli.pagine || {}), finanze: {
    monta: v => { vista = v; sezione = crea(); html = ''; cursorePrima = null; return sezione; },
    ridisegna: () => disegna(),
    smonta: () => { osservatore?.disconnect(); osservatore = null; sezione = null; html = ''; },
    nuova: origine => { if (!nonLetto()) modulo(null, origine); },
  } };
}
