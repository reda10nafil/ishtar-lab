// Contenuto della pagina «Invoices» (pagina-fatture.js, gruppo Money del menu; fino al 21/12/2026 era la scheda ospite
// Analytics › Invoices, i vecchi indirizzi portano qui): fatture ai rivenditori dell'ingrosso con indicatori
// (da incassare, scadute, incassato a 30 giorni, giorni medi), registro filtrabile, conti dei rivenditori, documento
// stampabile e finestra per creare o modificare una bozza.
// Registro dei crediti, non documento fiscale (lo dice ogni documento). Nessun invio reale: «Segna inviata» assegna il
// numero e basta, niente email né solleciti. Nei dati reali le fatture le carica e le salva l'adattatore (fatture.mjs);
// nella demo restano nel browser e i passaggi di stato li fa conStato. Le fatture non entrano nel conto economico.
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-conti.mjs; importi e date con
// gli aiuti di lingua/lingua.mjs. Righe e destinatari delle fatture sono dati: non si traducono.
import { wt as stato, it as cambia, tn as gsap, Kt as menoMovimento } from '../assets/kit-BLRx7j0_.js';
import { h, oraPannello } from './board.js';
import {
  erroreFattura, totaleRighe, statoVisibile, giorniRitardo, indicatoriFatture, contiRivenditori, filtraFatture, conStato,
  fattureDemo, soloDemo, giornoDi, giorniFra, scadenzaDa, MASSIMO_RIGHE,
} from './fatture.mjs';
import { t, soldi, giorno as giornoCalendario } from '../lingua/lingua.mjs';

const FILTRO = 'ishtar:fatture-filtro';
const FILTRI = [['', t('Tutte')], ['bozza', t('Bozze')], ['inviata', t('Inviate')], ['scaduta', t('Scadute')], ['pagata', t('Pagate')], ['annullata', t('Annullate')]];
const PILL = { bozza: ['plain', t('Bozza')], inviata: ['info', t('Inviata')], scaduta: ['bad', t('Scaduta')], pagata: ['good', t('Pagata')], annullata: ['plain', t('Annullata')] };
const ICONE = {
  attesa: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"></circle><path d="M12 7.5V12l3 2"></path></svg>',
  ritardo: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 21 19.5H3z"></path><path d="M12 10v4M12 17v.5"></path></svg>',
  cassa: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="6.5" width="17" height="11" rx="2"></rect><circle cx="12" cy="12" r="2.5"></circle></svg>',
  tempo: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14" rx="2"></rect><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"></path></svg>',
  piu: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>',
  meno: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"></path></svg>',
  cerca: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 4 4"></path></svg>',
  vuota: '<svg class="ico ico--lg" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.5h8l3 3v14h-11z"></path><path d="M9 11h6M9 14.5h6M9 18h3"></path></svg>',
};

const eur = v => soldi(v);
const dataLeggibile = g => giornoCalendario(g);
const oggi = () => giornoDi(oraPannello());
// Plurali: chi chiama passa già le due frasi tradotte, con {n} dentro.
const quanti = (n, uno, molti) => (n === 1 ? uno : molti);
const giorni = n => quanti(n, t('{n} giorno', { n }), t('{n} giorni', { n }));
const pill = s => `<span class="pill pill--${PILL[s][0]}">${PILL[s][1]}</span>`;
const nomeNumero = f => (f.number ? t('N. {numero}', { numero: f.number }) : t('Bozza'));

function leggiFiltro() {
  try {
    const f = JSON.parse(sessionStorage.getItem(FILTRO) || '{}');
    return { stato: FILTRI.some(([k]) => k === f.stato) ? f.stato : '', testo: typeof f.testo === 'string' ? f.testo.slice(0, 80) : '' };
  } catch { return { stato: '', testo: '' }; }
}
const scriviFiltro = f => { try { sessionStorage.setItem(FILTRO, JSON.stringify(f)); } catch { /* spazio non disponibile */ } };

// Nella demo le fatture del database (fat_…) non restano mai; senza fatture proprie della demo si creano quelle
// dimostrative dai rivenditori della demo.
function preparaStato(moduli) {
  if (moduli.modalita === 'reale') {
    if (!Array.isArray(stato.invoices)) cambia(s => { s.invoices = []; });
    return;
  }
  const attuali = Array.isArray(stato.invoices) ? stato.invoices : [];
  const proprie = soloDemo(attuali);
  if (proprie.length) {
    if (proprie.length !== attuali.length) cambia(s => { s.invoices = proprie; });
    return;
  }
  const demo = fattureDemo(Array.isArray(stato.stockists) ? stato.stockists : [], oraPannello());
  cambia(s => { s.invoices = demo; });
}

// Primo numero nei termini del rivenditore («Net 30», «30 giorni»), se plausibile.
const giorniDaTermini = termini => { const n = Number(/(\d{1,3})/.exec(String(termini ?? ''))?.[1]); return Number.isInteger(n) && n <= 365 ? n : null; };
const destinatarioDa = r => ({ nome: r?.name ?? '', referente: r?.contact || null, email: null, partita_iva: null, indirizzo: null, citta: r?.town || null, cap: null, paese: 'it' });

/* ───────────── Pezzi di HTML ───────────── */

function htmlNonLetto() {
  return `<section class="card il-fin__non-letto"><div class="empty"><span class="empty__icon">${ICONE.attesa}</span><b>${t('Fatture non ancora disponibili')}</b>
    <p>${t('Le fatture non sono ancora state lette dal database. Compaiono appena la lettura riesce; se resta così, controlla che il server sia acceso e che il tuo ruolo possa vedere le fatture.')}</p></div></section>`;
}

const aperte = n => quanti(n, t('{n} fattura aperta', { n }), t('{n} fatture aperte', { n }));

function htmlIndicatori(k) {
  const aperteN = k.daIncassare.numero, ritardo = k.scadute.numero, pagate = k.incassato30.numero, bozze = k.bozze;
  return `<div class="kpis il-fin__kpis">
    <div class="kpi" style="--kc: var(--warn)"><div class="kpi__label">${t('Da incassare')}<span class="kpi__ico">${ICONE.attesa}</span></div>
      <span class="kpi__value">${eur(k.daIncassare.totale)}</span><div class="kpi__foot"><span>${aperteN ? aperte(aperteN) : t('nessuna fattura aperta')}</span></div></div>
    <div class="kpi" style="--kc: var(--bad)"><div class="kpi__label">${t('Scadute')}<span class="kpi__ico">${ICONE.ritardo}</span></div>
      <span class="kpi__value${ritardo ? ' il-fin__negativo' : ''}">${eur(k.scadute.totale)}</span><div class="kpi__foot"><span>${ritardo ? quanti(ritardo, t('{n} fattura in ritardo', { n: ritardo }), t('{n} fatture in ritardo', { n: ritardo })) : t('nessun ritardo')}</span></div></div>
    <div class="kpi" style="--kc: var(--good)"><div class="kpi__label">${t('Incassato in 30 giorni')}<span class="kpi__ico">${ICONE.cassa}</span></div>
      <span class="kpi__value">${eur(k.incassato30.totale)}</span><div class="kpi__foot"><span>${quanti(pagate, t('{n} fattura pagata', { n: pagate }), t('{n} fatture pagate', { n: pagate }))}</span></div></div>
    <div class="kpi" style="--kc: var(--ch-wholesale)"><div class="kpi__label">${t('Giorni medi di incasso')}<span class="kpi__ico">${ICONE.tempo}</span></div>
      <span class="kpi__value">${k.giorniMedi == null ? '—' : giorni(k.giorniMedi)}</span><div class="kpi__foot"><span>${t('dall’emissione al pagamento')}${bozze ? ` · ${quanti(bozze, t('{n} bozza', { n: bozze }), t('{n} bozze', { n: bozze }))}` : ''}</span></div></div>
  </div>`;
}

function htmlScadenza(f, g) {
  if (!f.due) return '<span class="muted">—</span>';
  const vis = statoVisibile(f, g);
  if (vis === 'scaduta') { const n = giorniRitardo(f, g); return `${h(dataLeggibile(f.due))}<small class="il-fin__negativo">${quanti(n, t('{n} giorno di ritardo', { n }), t('{n} giorni di ritardo', { n }))}</small>`; }
  if (vis === 'inviata') { const n = giorniFra(g, f.due); return `${h(dataLeggibile(f.due))}<small class="muted">${n === 0 ? t('scade oggi') : quanti(n, t('fra {n} giorno', { n }), t('fra {n} giorni', { n }))}</small>`; }
  return `<span class="muted">${h(dataLeggibile(f.due))}</span>`;
}

function azioneRapida(f, g, dis) {
  const vis = statoVisibile(f, g);
  if (vis === 'bozza') return `<button type="button" class="btn btn--sm" data-invia${dis}>${t('Segna inviata')}</button>`;
  if (vis === 'inviata' || vis === 'scaduta') return `<button type="button" class="btn btn--sm" data-pagata${dis}>${t('Segna pagata')}</button>`;
  return `<button type="button" class="btn btn--sm btn--ghost" data-apri>${t('Apri')}</button>`;
}

// Totale dell'elenco mostrato, senza le annullate (non sono crediti).
function piede(elenco) {
  const valide = elenco.filter(f => f.status !== 'annullata');
  const annullate = elenco.length - valide.length;
  const n = elenco.length;
  const totale = eur(valide.reduce((s, f) => s + Math.round(f.total * 100), 0) / 100);
  return `${quanti(n, t('{n} fattura', { n }), t('{n} fatture', { n }))} · ${t('totale {importo}', { importo: totale })}${annullate ? ` (${quanti(annullate, t('{n} annullata esclusa', { n: annullate }), t('{n} annullate escluse', { n: annullate }))})` : ''}`;
}

function htmlRegistro(tutte, filtro, g, occupato) {
  const dis = occupato ? ' disabled' : '';
  const conteggi = Object.fromEntries(FILTRI.map(([k]) => [k, k ? tutte.filter(f => statoVisibile(f, g) === k).length : tutte.length]));
  const chip = FILTRI.filter(([k]) => k !== 'annullata' || conteggi.annullata || filtro.stato === 'annullata')
    .map(([k, testo]) => `<button type="button" class="chip" data-filtro="${k}" aria-pressed="${filtro.stato === k}">${testo}<span class="badge">${conteggi[k]}</span></button>`).join('');
  const strumenti = `<div class="otools"><div class="chips il-fin__periodi il-fat__filtri" role="group" aria-label="${t('Stato della fattura')}">${chip}</div>
    <div class="toolbar"><label class="inwrap">${ICONE.cerca}<input class="input" type="search" name="cerca" placeholder="${t('Rivenditore o numero')}" aria-label="${t('Cerca per rivenditore o numero')}" value="${h(filtro.testo)}" maxlength="80"></label></div></div>`;
  const elenco = filtraFatture(tutte, filtro, g);
  let corpo;
  if (!tutte.length) {
    corpo = `<div class="empty"><span class="empty__icon">${ICONE.vuota}</span><b>${t('Nessuna fattura')}</b>
      <p>${t('Fattura ai rivenditori la merce consegnata all’ingrosso: qui segui cosa devono e cosa è in ritardo.')}</p><button type="button" class="btn btn--sm btn--primary" data-nuova${dis}>${ICONE.piu}${t('Nuova fattura')}</button></div>`;
  } else if (!elenco.length) {
    corpo = `<div class="empty"><span class="empty__icon">${ICONE.vuota}</span><b>${t('Nessuna fattura con questi filtri')}</b><p>${t('Prova un altro stato o togli la ricerca.')}</p><button type="button" class="btn btn--sm" data-tutte>${t('Mostra tutte')}</button></div>`;
  } else {
    const righe = elenco.map(f => `<tr class="il-fat__riga" data-id="${h(f.id)}" tabindex="0" aria-label="${h(`${nomeNumero(f)}, ${f.to?.nome || t('rivenditore')}, ${eur(f.total)}`)}">
      <td data-label="${t('Numero')}"><b class="il-fat__numero">${f.number ? h(f.number) : `<span class="muted">${t('Bozza')}</span>`}</b></td>
      <td data-label="${t('Rivenditore')}"><span class="il-fin__cella"><b>${h(f.to?.nome || '—')}</b>${f.to?.citta ? `<small class="muted">${h(f.to.citta)}</small>` : ''}</span></td>
      <td data-label="${t('Emessa')}" class="muted">${h(dataLeggibile(f.issued))}</td>
      <td data-label="${t('Scadenza')}"><span class="il-fin__cella">${htmlScadenza(f, g)}</span></td>
      <td class="r amt" data-label="${t('Importo')}">${eur(f.total)}</td>
      <td data-label="${t('Stato')}">${pill(statoVisibile(f, g))}</td>
      <td class="r il-fin__azioni">${azioneRapida(f, g, dis)}</td></tr>`).join('');
    corpo = `<div class="table-wrap"><table class="table table--stack il-fat__tabella"><thead><tr><th>${t('Numero')}</th><th>${t('Rivenditore')}</th><th>${t('Emessa')}</th><th>${t('Scadenza')}</th><th class="r">${t('Importo')}</th><th>${t('Stato')}</th><th class="r"><span class="il-fin__nascosto">${t('Azioni')}</span></th></tr></thead>
      <tbody>${righe}</tbody></table></div><p class="il-fin__piede muted">${piede(elenco)}</p>`;
  }
  return `<section class="card card--flush il-fat__registro"${occupato ? ' aria-busy="true"' : ''}><div class="chead"><div class="chead__text"><h2>${t('Fatture ai rivenditori')}</h2><p>${t('Registro dei crediti dell’ingrosso: non è un documento fiscale.')}</p></div>
      <button type="button" class="btn btn--sm btn--primary" data-nuova${dis}>${ICONE.piu}${t('Nuova fattura')}</button></div>
    ${strumenti}<div aria-live="polite">${corpo}</div></section>`;
}

function htmlConti(conti) {
  const corpo = conti.length
    ? `<ul class="il-fat__conti">${conti.map(c => `<li><span class="il-fin__cella"><b>${h(c.nome)}</b><small class="muted">${aperte(c.numero)}${c.scaduto ? ` · <span class="il-fin__negativo">${t('{importo} scaduti', { importo: eur(c.scaduto) })}</span>` : ''}</small></span><span class="amt">${eur(c.aperto)}</span></li>`).join('')}</ul>`
    : `<div class="empty"><span class="empty__icon">${ICONE.cassa}</span><b>${t('Nessun credito aperto')}</b><p>${t('Quando una fattura è inviata e non pagata, il rivenditore compare qui con quanto deve.')}</p></div>`;
  return `<section class="card il-fat__conti-card"><div class="chead"><div class="chead__text"><h2>${t('Conti dei rivenditori')}</h2><p>${t('Fatture inviate e non ancora pagate')}</p></div></div>${corpo}
    <p class="il-fin__nota il-fat__fuori">${t('Le fatture non entrano nel conto economico di {pagina}: lì contano i pagamenti registrati negli ordini.', { pagina: t('Finanze') })}</p></section>`;
}

// Il documento: lo stesso nella finestra e nella stampa.
function htmlDocumento(f, g) {
  const n = stato.settings || {};
  const venditore = [n.address, n.vatNo ? t('P. IVA {numero}', { numero: n.vatNo }) : '', n.email, n.phone].filter(Boolean).map(h).join('<br>');
  const dest = f.to || {};
  const destinatario = [dest.referente ? t('Alla c.a. di {nome}', { nome: dest.referente }) : '', dest.indirizzo, [dest.cap, dest.citta].filter(Boolean).join(' '), dest.partita_iva ? t('P. IVA {numero}', { numero: dest.partita_iva }) : '', dest.email].filter(Boolean).map(h).join('<br>');
  const vis = statoVisibile(f, g);
  const righe = (f.lines || []).map(r => `<tr><td>${h(r.desc)}</td><td class="r">${h(r.qty)}</td><td class="r">${eur(Number(r.price) || 0)}</td><td class="r amt">${eur(totaleRighe([r]))}</td></tr>`).join('');
  const ritardo = giorniRitardo(f, g);
  const esito = vis === 'pagata' ? t('Pagata il {giorno}', { giorno: h(dataLeggibile(f.paidOn)) })
    : vis === 'annullata' ? t('Annullata il {giorno}', { giorno: h(dataLeggibile(f.cancelledOn)) })
    : vis === 'scaduta' ? quanti(ritardo, t('Scaduta da {n} giorno', { n: ritardo }), t('Scaduta da {n} giorni', { n: ritardo })) : '';
  return `<article class="il-fat-doc">
    <header class="il-fat-doc__testa"><div><b class="il-fat-doc__venditore">${h(n.store || 'Ishtar Lab')}</b><p>${venditore || `<span class="muted">${t('Dati del negozio da completare in {pagina}', { pagina: t('Impostazioni') })}</span>`}</p></div>
      <div class="il-fat-doc__dati"><b>${f.number ? t('Fattura {numero}', { numero: h(f.number) }) : t('Bozza di fattura')}</b>${pill(vis)}
        <dl><dt>${t('Emessa')}</dt><dd>${h(dataLeggibile(f.issued))}</dd><dt>${t('Scadenza')}</dt><dd>${h(dataLeggibile(f.due ?? (f.issued ? scadenzaDa(f.issued, f.termsDays) : null)))}</dd><dt>${t('Pagamento')}</dt><dd>${f.termsDays ? quanti(f.termsDays, t('a {n} giorno', { n: f.termsDays }), t('a {n} giorni', { n: f.termsDays })) : t('immediato')}</dd></dl></div></header>
    <section class="il-fat-doc__a"><small class="muted">${t('Fatturato a')}</small><b>${h(dest.nome || '—')}</b><p>${destinatario}</p></section>
    <table class="table il-fat-doc__righe"><thead><tr><th>${t('Descrizione')}</th><th class="r">${t('Q.tà')}</th><th class="r">${t('Prezzo')}</th><th class="r">${t('Importo')}</th></tr></thead><tbody>${righe}</tbody>
      <tfoot><tr><td colspan="3">${t('Totale da pagare')}</td><td class="r amt">${eur(f.total)}</td></tr></tfoot></table>
    ${esito ? `<p class="il-fat-doc__esito">${esito}</p>` : ''}${f.note ? `<p class="il-fat-doc__nota">${h(f.note)}</p>` : ''}
    <p class="il-fat-doc__legale">${t('Documento non valido ai fini fiscali: registro interno dei crediti verso i rivenditori.')}</p>
  </article>`;
}

function finestra(titolo, corpo, classe = '') {
  document.querySelector('.il-fat-dialog')?.remove();
  const d = document.createElement('dialog');
  d.className = `il-dialog modal glass il-fin-dialog il-fat-dialog ${classe}`;
  d.setAttribute('aria-label', titolo);
  d.innerHTML = `<header><h2>${h(titolo)}</h2><button type="button" class="il-close btn" aria-label="${t('Chiudi finestra')}">×</button></header><div class="il-dialog-body">${corpo}</div>`;
  (window.IshtarCatalog ?? document.body).append(d);
  const chiudi = () => { if (d.open) d.close(); d.remove(); };
  d.querySelector('.il-close').onclick = chiudi;
  d.addEventListener('close', () => d.remove());
  d.showModal();
  return { d, chiudi };
}

// Stampa del solo documento: una copia fuori dalle finestre, mostrata solo da @media print (moduli.css).
function stampa(f) {
  document.querySelector('.il-fat-stampa')?.remove();
  const copia = document.createElement('div');
  copia.className = 'il-fat-stampa';
  copia.innerHTML = htmlDocumento(f, oggi());
  document.body.append(copia);
  document.documentElement.classList.add('il-stampa');
  const pulisci = () => { document.documentElement.classList.remove('il-stampa'); copia.remove(); window.removeEventListener('afterprint', pulisci); };
  window.addEventListener('afterprint', pulisci);
  window.print();
}

/* ───────────── Installazione ───────────── */

export function installaFatture(moduli) {
  preparaStato(moduli);
  let sezione = null;
  let html = '';
  let occupato = false;

  const elencoAttuale = () => (Array.isArray(stato.invoices) ? stato.invoices : []);
  const rivenditori = () => (Array.isArray(stato.stockists) ? stato.stockists : []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const reale = () => moduli.modalita === 'reale';
  const nonLette = () => reale() && !moduli.reali.has('invoices');

  function nonLetto(anche = []) {
    if (!reale()) return false;
    const mancano = [['invoices', t('Le fatture')], ...anche].filter(([k]) => !moduli.reali.has(k));
    if (!mancano.length) return false;
    moduli.avviso(t('{elenco} non sono ancora stati letti dal database: nulla è stato salvato. Riprova fra poco.', { elenco: mancano.map(([, nome]) => nome).join(t(' e ')) }), true);
    return true;
  }

  async function salva(muta, riuscita, messaggio) {
    if (nonLetto()) return false;
    cambia(s => { s.invoices = muta([...(s.invoices || [])]); });
    let ok = true;
    if (reale()) {
      occupato = true;
      disegna();
      try { await moduli.salvaOra(); } finally { occupato = false; }
      ok = riuscita(moduli.server.get('invoices') || []);
      if (ok) moduli.avviso(messaggio);
    } else moduli.avviso(messaggio);
    disegna();
    return ok;
  }

  const trova = id => elencoAttuale().find(x => String(x.id) === String(id));

  // Passaggio di stato: nella demo con il numero dato qui, nei dati reali il numero lo dà il server.
  function passa(f, nuovo, giorno, messaggio) {
    let dopo;
    try { dopo = conStato(f, nuovo, giorno, elencoAttuale(), { numera: !reale() }); } catch (e) { moduli.avviso(e.message, true); return; }
    return salva(l => l.map(x => (String(x.id) === String(f.id) ? dopo : x)), server => server.some(x => String(x.id) === String(f.id) && x.status === nuovo), messaggio);
  }

  function conferma(titolo, testo, bottone, azione) {
    const { d, chiudi } = finestra(titolo, `<p>${testo}</p><footer><button type="button" class="btn" data-indietro>${t('Annulla')}</button><button type="button" class="btn btn--primary" data-conferma>${h(bottone)}</button></footer>`);
    d.querySelector('[data-indietro]').onclick = chiudi;
    d.querySelector('[data-conferma]').onclick = () => { chiudi(); azione(); };
    d.querySelector('[data-indietro]').focus();
  }

  const chiediInvio = f => conferma(t('Segnare la fattura come inviata?'), `${h(f.to?.nome || t('Rivenditore'))} · ${eur(f.total)}. ${quanti(f.termsDays,
    t('Riceve il numero progressivo e la scadenza a {n} giorno; poi non si potrà più modificare né eliminare, solo annullare. Nessuna email viene spedita.', { n: f.termsDays }),
    t('Riceve il numero progressivo e la scadenza a {n} giorni; poi non si potrà più modificare né eliminare, solo annullare. Nessuna email viene spedita.', { n: f.termsDays }))}`,
    t('Segna inviata'), () => passa(f, 'inviata', oggi(), t('Fattura segnata inviata.')));

  function chiediPagamento(f) {
    const { d, chiudi } = finestra(t('Segnare la fattura come pagata?'), `<form novalidate><p>${h(nomeNumero(f))} · ${h(f.to?.nome || '')} · ${eur(f.total)}</p>
      <label class="il-field"><span>${t('Giorno del pagamento')}</span><input name="giorno" type="date" value="${h(oggi())}" min="${h(f.issued ?? '')}" max="${h(oggi())}" required></label>
      <p class="il-form-error" role="alert"></p>
      <footer><button type="button" class="btn" data-indietro>${t('Annulla')}</button><button type="submit" class="btn btn--primary">${t('Segna pagata')}</button></footer></form>`);
    const form = d.querySelector('form');
    d.querySelector('[data-indietro]').onclick = chiudi;
    form.onsubmit = e => {
      e.preventDefault();
      const giorno = form.elements.giorno.value;
      const errore = !/^\d{4}-\d{2}-\d{2}$/.test(giorno) ? t('Scegli il giorno del pagamento.') : f.issued && giorno < f.issued ? t('Il pagamento non può essere prima dell’emissione.') : giorno > oggi() ? t('Il pagamento non può essere nel futuro.') : '';
      if (errore) { d.querySelector('.il-form-error').textContent = errore; return; }
      chiudi();
      passa(f, 'pagata', giorno, t('Fattura segnata pagata.'));
    };
    form.elements.giorno.focus();
  }

  function dettaglio(f) {
    const g = oggi();
    const vis = statoVisibile(f, g);
    const azioni = [
      vis === 'bozza' && `<button type="button" class="btn" data-elimina>${t('Elimina bozza')}</button><button type="button" class="btn" data-modifica>${t('Modifica')}</button><button type="button" class="btn btn--primary" data-invia>${t('Segna inviata')}</button>`,
      (vis === 'inviata' || vis === 'scaduta') && `<button type="button" class="btn" data-annulla>${t('Annulla fattura')}</button><button type="button" class="btn btn--primary" data-pagata>${t('Segna pagata')}</button>`,
      vis === 'pagata' && `<button type="button" class="btn" data-nonpagata>${t('Segna non pagata')}</button>`,
    ].filter(Boolean).join('');
    const { d, chiudi } = finestra(f.number ? t('Fattura {numero}', { numero: f.number }) : t('Bozza di fattura'), `${htmlDocumento(f, g)}
      <footer class="il-fat__azioni-doc"><button type="button" class="btn" data-stampa>${t('Stampa')}</button><span class="il-fat__spazio"></span>${azioni}</footer>`, 'il-fat-dialog--doc');
    d.querySelector('footer').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.matches('[data-stampa]')) { stampa(f); return; }
      chiudi();
      if (b.matches('[data-modifica]')) modulo(f);
      else if (b.matches('[data-invia]')) chiediInvio(f);
      else if (b.matches('[data-pagata]')) chiediPagamento(f);
      else if (b.matches('[data-nonpagata]')) passa(f, 'inviata', g, t('Fattura segnata di nuovo da incassare.'));
      else if (b.matches('[data-annulla]')) conferma(t('Annullare la fattura?'), `${h(nomeNumero(f))} · ${h(f.to?.nome || '')} · ${eur(f.total)}. ${t('Resta nel registro con il suo numero, ma non conta più fra i crediti. Non si può annullare l’annullamento.')}`, t('Annulla fattura'), () => passa(f, 'annullata', g, t('Fattura annullata.')));
      else if (b.matches('[data-elimina]')) conferma(t('Eliminare la bozza?'), `${h(f.to?.nome || '')} · ${eur(f.total)}. ${t('Le bozze non hanno numero: sparisce dal registro.')}`, t('Elimina'), () => salva(l => l.filter(x => String(x.id) !== String(f.id)), server => !server.some(x => String(x.id) === String(f.id)), t('Bozza eliminata.')));
    });
    d.querySelector('[data-stampa]').focus();
  }

  // Finestra nuova fattura / modifica bozza: righe con − e +, totale in tempo reale.
  function modulo(fattura) {
    if (nonLetto([['stockists', t('I rivenditori')]])) return;
    const nuova = !fattura;
    const elencoRiv = rivenditori();
    const primo = elencoRiv[0];
    const x = fattura ?? { stockist: primo?.id ?? '', termsDays: giorniDaTermini(primo?.terms) ?? 14, lines: [{ desc: '', qty: 1, price: '' }], note: '' };
    const opzioni = elencoRiv.map(r => `<option value="${h(r.id)}"${String(r.id) === String(x.stockist) ? ' selected' : ''}>${h(r.name)}${r.town ? ` · ${h(r.town)}` : ''}</option>`).join('');
    const rigaHtml = r => `<div class="il-fat__riga-form"><label class="il-field"><span>${t('Descrizione')}</span><input name="desc" maxlength="200" autocomplete="off" value="${h(r.desc)}"></label>
      <label class="il-field"><span>${t('Q.tà')}</span><input name="qty" type="number" inputmode="numeric" min="1" step="1" value="${h(r.qty)}"></label>
      <label class="il-field"><span>${t('Prezzo (€)')}</span><input name="price" type="number" inputmode="decimal" min="0" step="0.01" value="${r.price === '' ? '' : h(r.price)}"></label>
      <span class="il-fat__importo amt" aria-label="${t('Importo della riga')}">—</span><button type="button" class="btn btn--sm il-fat__togli" data-togli aria-label="${t('Togli la riga')}">${ICONE.meno}</button></div>`;
    const { d, chiudi } = finestra(nuova ? t('Nuova fattura') : t('Modifica bozza'), elencoRiv.length ? `
      <form novalidate><div class="il-form-grid">
        <label class="il-field"><span>${t('Fatturare a')}</span><select name="stockist">${opzioni}</select></label>
        <label class="il-field"><span>${t('Pagamento a (giorni)')}</span><input name="termsDays" type="number" inputmode="numeric" min="0" max="365" step="1" value="${h(x.termsDays)}"></label>
      </div>
      <fieldset class="il-fat__righe"><legend>${t('Righe')}</legend><div data-righe>${x.lines.map(rigaHtml).join('')}</div>
        <button type="button" class="btn btn--sm" data-aggiungi>${ICONE.piu}${t('Aggiungi riga')}</button></fieldset>
      <p class="il-fat__totale-form">${t('Totale')} <b class="amt" data-totale>${eur(0)}</b></p>
      <label class="il-field il-full"><span>${t('Nota sul documento (facoltativa)')}</span><input name="note" maxlength="500" autocomplete="off" value="${h(x.note)}"></label>
      <p class="il-help">${t('Non è una fattura fiscale e non viene spedita: «{bottone}» le dà solo il numero e la scadenza.', { bottone: t('Salva e segna inviata') })}</p>
      <p class="il-form-error" role="alert"></p>
      <footer><button type="button" class="btn" data-indietro>${t('Annulla')}</button><button type="submit" class="btn" data-come="bozza">${t('Salva bozza')}</button><button type="submit" class="btn btn--primary" data-come="inviata">${t('Salva e segna inviata')}</button></footer></form>`
      : `<p>${t('Non c’è ancora nessun rivenditore da fatturare. Aggiungilo in {pagina}, poi torna qui.', { pagina: `${t('Canali di vendita')} › ${t('Ingrosso')}` })}</p><footer><button type="button" class="btn" data-indietro>${t('Chiudi')}</button></footer>`);
    d.querySelector('[data-indietro]').onclick = chiudi;
    const form = d.querySelector('form');
    if (!form) return;
    const contenitore = form.querySelector('[data-righe]');
    const leggiRighe = () => [...contenitore.querySelectorAll('.il-fat__riga-form')].map(r => ({
      desc: r.querySelector('[name="desc"]').value.trim(),
      qty: r.querySelector('[name="qty"]').value === '' ? NaN : Number(r.querySelector('[name="qty"]').value),
      price: r.querySelector('[name="price"]').value === '' ? NaN : Number(r.querySelector('[name="price"]').value),
    }));
    const aggiorna = () => {
      const righe = leggiRighe();
      contenitore.querySelectorAll('.il-fat__riga-form').forEach((el, i) => {
        const r = righe[i];
        el.querySelector('.il-fat__importo').textContent = Number.isFinite(r.qty) && Number.isFinite(r.price) ? eur(totaleRighe([r])) : '—';
        el.querySelector('[data-togli]').disabled = righe.length === 1;
      });
      form.querySelector('[data-totale]').textContent = eur(totaleRighe(righe.filter(r => Number.isFinite(r.qty) && Number.isFinite(r.price))));
      form.querySelector('[data-aggiungi]').disabled = righe.length >= MASSIMO_RIGHE;
    };
    let giorniToccati = !nuova;
    form.addEventListener('input', e => { if (e.target.name === 'termsDays') giorniToccati = true; aggiorna(); });
    form.elements.stockist.addEventListener('change', () => {
      const n = giorniDaTermini(elencoRiv.find(r => String(r.id) === form.elements.stockist.value)?.terms);
      if (!giorniToccati && n != null) form.elements.termsDays.value = n;
    });
    form.addEventListener('click', e => {
      if (e.target.closest('[data-aggiungi]')) {
        contenitore.insertAdjacentHTML('beforeend', rigaHtml({ desc: '', qty: 1, price: '' }));
        aggiorna();
        contenitore.lastElementChild.querySelector('[name="desc"]').focus();
      }
      const togli = e.target.closest('[data-togli]');
      if (togli && contenitore.children.length > 1) {
        const riga = togli.closest('.il-fat__riga-form');
        (riga.previousElementSibling ?? riga.nextElementSibling)?.querySelector('[name="desc"]')?.focus();
        riga.remove();
        aggiorna();
      }
    });
    aggiorna();
    form.onsubmit = e => {
      e.preventDefault();
      const come = e.submitter?.dataset.come === 'inviata' ? 'inviata' : 'bozza';
      const el = form.elements;
      const riv = elencoRiv.find(r => String(r.id) === el.stockist.value);
      const lines = leggiRighe().map(r => ({ ...r, price: Number.isFinite(r.price) ? Math.round(r.price * 100) / 100 : r.price }));
      const dati = { stockist: el.stockist.value, termsDays: el.termsDays.value === '' ? NaN : Number(el.termsDays.value), lines, note: el.note.value.trim() };
      const errore = erroreFattura(dati);
      if (errore) { d.querySelector('.il-form-error').textContent = errore; return; }
      let voce = nuova
        ? { id: `inv-${Date.now()}`, number: null, status: 'bozza', issued: null, due: null, paidOn: null, cancelledOn: null, t: oraPannello(), ...dati }
        : { ...fattura, ...dati };
      voce = { ...voce, to: String(voce.stockist) === String(fattura?.stockist) ? fattura.to : destinatarioDa(riv), total: totaleRighe(lines) };
      if (come === 'inviata') voce = conStato(voce, 'inviata', oggi(), elencoAttuale(), { numera: !reale() });
      chiudi();
      const prima = new Set(elencoAttuale().map(f => String(f.id)));
      const messaggio = come === 'inviata' ? t('Fattura salvata e segnata inviata.') : nuova ? t('Bozza salvata.') : t('Bozza aggiornata.');
      if (nuova) salva(l => [voce, ...l], server => server.some(f => !prima.has(String(f.id)) && String(f.stockist) === String(voce.stockist) && f.total === voce.total), messaggio);
      else salva(l => l.map(f => (String(f.id) === String(fattura.id) ? voce : f)), server => server.some(f => String(f.id) === String(fattura.id) && f.total === voce.total && f.status === voce.status), messaggio);
      sezione?.querySelector('.il-fat__registro .chead [data-nuova]')?.focus();
    };
    form.querySelector('[name="desc"]').focus();
  }

  function crea() {
    const s = document.createElement('section');
    s.className = 'il-fin il-fat an';
    s.setAttribute('aria-label', t('Fatture ai rivenditori'));
    s.addEventListener('click', e => {
      const filtro = leggiFiltro();
      const scelto = e.target.closest('[data-filtro]');
      if (scelto) { scriviFiltro({ ...filtro, stato: scelto.dataset.filtro }); disegna(); return; }
      if (e.target.closest('[data-tutte]')) { scriviFiltro({ stato: '', testo: '' }); disegna(); return; }
      const b = e.target.closest('button');
      if (b?.disabled) return;
      if (b?.matches('[data-nuova]')) { modulo(null); return; }
      const f = trova(e.target.closest('tr')?.dataset.id);
      if (!f) return;
      if (b?.matches('[data-invia]')) { if (!nonLetto()) chiediInvio(f); return; }
      if (b?.matches('[data-pagata]')) { if (!nonLetto()) chiediPagamento(f); return; }
      dettaglio(f);
    });
    s.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr.il-fat__riga')) { e.preventDefault(); const f = trova(e.target.dataset.id); if (f) dettaglio(f); }
    });
    s.addEventListener('input', e => {
      if (e.target.name !== 'cerca') return;
      scriviFiltro({ ...leggiFiltro(), testo: e.target.value.slice(0, 80) });
      disegna();
    });
    return s;
  }

  function disegna() {
    if (!sezione) return;
    const g = oggi();
    const tutte = elencoAttuale();
    const nuovo = nonLette() ? htmlNonLetto()
      : htmlIndicatori(indicatoriFatture(tutte, g)) + `<div class="il-fat__corpo">${htmlRegistro(tutte, leggiFiltro(), g, occupato)}${htmlConti(contiRivenditori(tutte, g))}</div>`;
    if (nuovo === html) return;
    const attivo = document.activeElement;
    const cursore = sezione.contains(attivo) && attivo.name === 'cerca' ? [attivo.selectionStart, attivo.selectionEnd] : null;
    const primo = !html;
    html = nuovo;
    sezione.innerHTML = nuovo;
    if (cursore) { const campo = sezione.querySelector('input[name="cerca"]'); campo.focus(); campo.setSelectionRange(...cursore); }
    if (primo && !menoMovimento()) {
      const valori = sezione.querySelectorAll('.il-fin__kpis .kpi__value');
      if (valori.length) gsap.from(valori, { opacity: 0, y: 4, duration: 0.35, ease: 'expo.out', stagger: 0.04, clearProps: 'opacity,transform' });
    }
  }

  // Pagina vera #/invoices (pagina-fatture.js), montata e smontata da React.
  moduli.pagine = { ...(moduli.pagine || {}), fatture: {
    monta: () => { sezione = crea(); html = ''; return sezione; },
    ridisegna: () => disegna(),
    smonta: () => { sezione = null; html = ''; },
  } };
}
