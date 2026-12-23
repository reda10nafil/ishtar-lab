// Contenuto della pagina «Invoices» (pagina-fatture.js, gruppo Money del menu; fino al 21/12/2026 era la scheda ospite
// Analytics › Invoices, i vecchi indirizzi portano qui): fatture ai rivenditori dell'ingrosso con indicatori
// (da incassare, scadute, incassato a 30 giorni, giorni medi), registro filtrabile, conti dei rivenditori, documento
// stampabile e finestra per creare o modificare una bozza.
// Dal 22/12/2026 (T12, passaggio B, D9-D12): «Nuova fattura» nella testata della pagina; filtri e ricerca sopra la card;
// tabella con il referente sotto il rivenditore, date corte e scadenza su una riga, «Segna pagata» come sola azione
// rapida (sparisce quando la card è stretta, le azioni restano nella scheda), schede sotto i 560 px di card; la scheda
// della fattura è il pannello laterale del kit con indirizzo #/invoices/<numero> (pagina-fatture.js), che chiede qui
// documento, azioni e passaggi; conti di tutti i rivenditori con fatture emesse («Saldato» a saldo zero).
// Registro dei crediti, non documento fiscale (lo dice ogni documento). Nessun invio reale: «Segna inviata» assegna il
// numero e basta, niente email né solleciti. Nei dati reali le fatture le carica e le salva l'adattatore (fatture.mjs);
// nella demo restano nel browser e i passaggi di stato li fa conStato. Le fatture non entrano nel conto economico.
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-conti.mjs; importi e date con
// gli aiuti di lingua/lingua.mjs. Righe e destinatari delle fatture sono dati: non si traducono.
import { wt as stato, it as cambia, tn as gsap, Kt as menoMovimento, It as vai } from '../assets/kit-BLRx7j0_.js';
import { h, oraPannello } from './board.js';
import {
  erroreFattura, totaleRighe, statoVisibile, giorniRitardo, indicatoriFatture, contiRivenditori, filtraFatture, conStato,
  fattureDemo, soloDemo, giornoDi, giorniFra, scadenzaDa, chiaveFattura, trovaPerChiave, opzioniDataCorta, MASSIMO_RIGHE,
} from './fatture.mjs';
import { t, soldi, giorno as giornoCalendario } from '../lingua/lingua.mjs';
import { ragioneDaStampare } from './impostazioni.mjs';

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
// Senza anno se è quello del pannello (D10): «28 ott», «30 dic 2025».
const dataCorta = (g, oggiG = oggi()) => (g ? giornoCalendario(g, opzioniDataCorta(g, oggiG)) : '—');
const TESTATA = '[data-il-azione="nuova-fattura"]';
const fuocoPerso = () => !document.activeElement || document.activeElement === document.body;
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

const inviate = n => quanti(n, t('{n} fattura inviata', { n }), t('{n} fatture inviate', { n }));
const emesse = n => quanti(n, t('{n} fattura', { n }), t('{n} fatture', { n }));

// Termini nella scheda «Giorni medi di incasso», come «terms are 14» nel riferimento.
function termini(k) {
  if (!k) return t('dall’emissione al pagamento');
  if (k.da !== k.a) return t('in media; pagamento da {da} a {a} giorni', k);
  if (!k.da) return t('in media; pagamento immediato');
  return quanti(k.da, t('in media; pagamento a {n} giorno', { n: k.da }), t('in media; pagamento a {n} giorni', { n: k.da }));
}

// Piede visibile anche sul telefono (il kit lo nasconde sotto i 760 px): qui dice il nome del rivenditore in ritardo.
function htmlIndicatori(k) {
  const aperteN = k.daIncassare.numero, ritardo = k.scadute.numero, pagate = k.incassato30.numero;
  const piedeScadute = !ritardo ? t('nessun ritardo')
    : k.scadute.nome ? h(k.scadute.nome)
      : `${quanti(ritardo, t('{n} fattura in ritardo', { n: ritardo }), t('{n} fatture in ritardo', { n: ritardo }))} · ${t('{n} rivenditori', { n: k.scadute.rivenditori })}`;
  return `<div class="kpis il-fin__kpis il-fin__indicatori">
    <div class="kpi" style="--kc: var(--warn)"><div class="kpi__label">${t('Da incassare')}<span class="kpi__ico">${ICONE.attesa}</span></div>
      <span class="kpi__value">${eur(k.daIncassare.totale)}</span><div class="kpi__foot"><span>${aperteN ? inviate(aperteN) : t('nessuna fattura aperta')}</span></div></div>
    <div class="kpi" style="--kc: var(--bad)"><div class="kpi__label">${t('Scadute')}<span class="kpi__ico">${ICONE.ritardo}</span></div>
      <span class="kpi__value${ritardo ? ' il-fin__negativo' : ''}">${eur(k.scadute.totale)}</span><div class="kpi__foot"><span>${piedeScadute}</span></div></div>
    <div class="kpi" style="--kc: var(--good)"><div class="kpi__label">${t('Incassato in 30 giorni')}<span class="kpi__ico">${ICONE.cassa}</span></div>
      <span class="kpi__value">${eur(k.incassato30.totale)}</span><div class="kpi__foot"><span>${quanti(pagate, t('{n} fattura pagata', { n: pagate }), t('{n} fatture pagate', { n: pagate }))}</span></div></div>
    <div class="kpi" style="--kc: var(--ch-wholesale)"><div class="kpi__label">${t('Giorni medi di incasso')}<span class="kpi__ico">${ICONE.tempo}</span></div>
      <span class="kpi__value">${k.giorniMedi == null ? '—' : giorni(k.giorniMedi)}</span><div class="kpi__foot"><span>${termini(k.termini)}</span></div></div>
  </div>`;
}

// Scadenza su una riga (D10): «scade il 27 nov», «6 giorni di ritardo», «pagata il 20 ott».
function htmlScadenza(f, g) {
  const vis = statoVisibile(f, g);
  if (vis === 'scaduta') { const n = giorniRitardo(f, g); return `<span class="il-fin__negativo">${quanti(n, t('{n} giorno di ritardo', { n }), t('{n} giorni di ritardo', { n }))}</span>`; }
  if (vis === 'inviata' && f.due) return giorniFra(g, f.due) === 0 ? t('scade oggi') : t('scade il {giorno}', { giorno: h(dataCorta(f.due, g)) });
  if (vis === 'pagata' && f.paidOn) return t('pagata il {giorno}', { giorno: h(dataCorta(f.paidOn, g)) });
  if (vis === 'annullata' && f.cancelledOn) return `<span class="muted">${t('annullata il {giorno}', { giorno: h(dataCorta(f.cancelledOn, g)) })}</span>`;
  return '<span class="muted">—</span>';
}

// Sola azione rapida come nel riferimento: «Segna pagata» sulle inviate e scadute. Le altre stanno nella scheda.
const azioneRapida = (f, g, dis) => (['inviata', 'scaduta'].includes(statoVisibile(f, g))
  ? `<button type="button" class="btn btn--sm" data-pagata${dis}>${t('Segna pagata')}</button>` : '');

// Totale dell'elenco mostrato, senza le annullate (non sono crediti).
function piede(elenco) {
  const valide = elenco.filter(f => f.status !== 'annullata');
  const annullate = elenco.length - valide.length;
  const totale = eur(valide.reduce((s, f) => s + Math.round(f.total * 100), 0) / 100);
  return `${emesse(elenco.length)} · ${t('totale {importo}', { importo: totale })}${annullate ? ` (${quanti(annullate, t('{n} annullata esclusa', { n: annullate }), t('{n} annullate escluse', { n: annullate }))})` : ''}`;
}

// Filtri a chip (con conteggio) e ricerca, sopra la card come nel riferimento.
function htmlStrumenti(tutte, filtro, g) {
  const conteggi = Object.fromEntries(FILTRI.map(([k]) => [k, k ? tutte.filter(f => statoVisibile(f, g) === k).length : tutte.length]));
  const chip = FILTRI.filter(([k]) => k !== 'annullata' || conteggi.annullata || filtro.stato === 'annullata')
    .map(([k, testo]) => `<button type="button" class="chip" data-filtro="${k}" aria-pressed="${filtro.stato === k}">${testo}<span class="badge">${conteggi[k]}</span></button>`).join('');
  return `<div class="toolbar il-fin__strumenti il-fat__strumenti"><div class="chips il-fat__filtri" role="group" aria-label="${t('Stato della fattura')}">${chip}</div>
    <label class="inwrap">${ICONE.cerca}<input class="input" type="search" name="cerca" placeholder="${t('Rivenditore o numero')}" aria-label="${t('Cerca per rivenditore o numero')}" value="${h(filtro.testo)}" maxlength="80"></label></div>`;
}

function htmlRegistro(tutte, filtro, g, occupato) {
  const dis = occupato ? ' disabled' : '';
  const elenco = filtraFatture(tutte, filtro, g);
  let corpo;
  if (!tutte.length) {
    corpo = `<div class="empty"><span class="empty__icon">${ICONE.vuota}</span><b>${t('Nessuna fattura')}</b>
      <p>${t('Fattura ai rivenditori la merce consegnata all’ingrosso: qui segui cosa devono e cosa è in ritardo.')}</p><button type="button" class="btn btn--sm btn--primary" data-nuova${dis}>${ICONE.piu}${t('Nuova fattura')}</button></div>`;
  } else if (!elenco.length) {
    corpo = `<div class="empty"><span class="empty__icon">${ICONE.vuota}</span><b>${t('Nessuna fattura con questi filtri')}</b><p>${t('Prova un altro stato o togli la ricerca.')}</p><button type="button" class="btn btn--sm" data-tutte>${t('Mostra tutte')}</button></div>`;
  } else {
    const righe = elenco.map(f => {
      const vis = statoVisibile(f, g);
      const sotto = f.to?.referente || f.to?.citta;
      return `<tr class="is-click il-fat__riga il-fat__riga--${vis}" data-id="${h(f.id)}" tabindex="0" aria-label="${h(`${nomeNumero(f)}, ${f.to?.nome || t('rivenditore')}, ${eur(f.total)}, ${PILL[vis][1]}`)}">
      <td class="il-fat__c-num"><b class="il-fat__numero">${f.number ? h(f.number) : `<span class="muted">${t('Bozza')}</span>`}</b></td>
      <td class="il-fat__c-riv"><span class="il-fin__cella"><b>${h(f.to?.nome || '—')}</b>${sotto ? `<small class="muted">${h(sotto)}</small>` : ''}</span></td>
      <td class="il-fat__c-emessa muted">${h(dataCorta(f.issued, g))}</td>
      <td class="il-fat__c-scad">${htmlScadenza(f, g)}</td>
      <td class="r amt il-fat__c-imp">${eur(f.total)}</td>
      <td class="il-fat__c-stato">${pill(vis)}</td>
      <td class="r il-fat__c-azione">${azioneRapida(f, g, dis)}</td></tr>`;
    }).join('');
    corpo = `<div class="table-wrap"><table class="table il-fat__tabella"><thead><tr><th class="il-fat__c-num">${t('Numero')}</th><th class="il-fat__c-riv">${t('Rivenditore')}</th><th class="il-fat__c-emessa">${t('Emessa')}</th><th class="il-fat__c-scad">${t('Scadenza')}</th><th class="r il-fat__c-imp">${t('Importo')}</th><th class="il-fat__c-stato">${t('Stato')}</th><th class="r il-fat__c-azione"><span class="il-fin__nascosto">${t('Azioni')}</span></th></tr></thead>
      <tbody>${righe}</tbody></table></div><p class="il-fin__piede muted">${piede(elenco)}</p>`;
  }
  return `<section class="card card--flush il-fat__registro"${occupato ? ' aria-busy="true"' : ''}><div class="chead"><div class="chead__text"><h2>${t('Fatture ai rivenditori')}</h2><p>${t('Registro dei crediti dell’ingrosso: non è un documento fiscale.')}</p></div></div>
    <div aria-live="polite">${corpo}</div></section>`;
}

// Conti di tutti i rivenditori con fatture emesse (D12): fatture e fatturato, saldo da incassare o «Saldato».
function htmlConti(conti) {
  const corpo = conti.length
    ? `<ul class="il-fat__conti">${conti.map(c => `<li><span class="il-fin__cella"><b>${h(c.nome)}</b><small class="muted">${emesse(c.numero)} · ${t('fatturato {importo}', { importo: eur(c.fatturato) })}</small></span>${c.aperto
      ? `<span class="il-fin__cella il-fin__cella--r"><b class="amt${c.scaduto ? ' il-fin__negativo' : ''}">${eur(c.aperto)}</b>${c.scaduto ? `<small class="il-fin__negativo">${t('{importo} scaduti', { importo: eur(c.scaduto) })}</small>` : ''}</span>`
      : `<span class="pill pill--good">${t('Saldato')}</span>`}</li>`).join('')}</ul>`
    : `<div class="empty"><span class="empty__icon">${ICONE.cassa}</span><b>${t('Nessuna fattura emessa')}</b><p>${t('Quando segni inviata una fattura, il rivenditore compare qui con il fatturato e quanto deve ancora.')}</p></div>`;
  return `<section class="card il-fat__conti-card"><div class="chead"><div class="chead__text"><h2>${t('Conti dei rivenditori')}</h2><p>${t('Quanto deve ogni rivenditore')}</p></div></div>${corpo}
    <p class="il-fin__nota il-fat__fuori">${t('Le fatture non entrano nel conto economico di {pagina}: lì contano i pagamenti registrati negli ordini.', { pagina: t('Finanze') })}</p></section>`;
}

// Il documento: lo stesso nella scheda laterale e nella stampa. Righe a elenco («4 × 66,00 €» sotto la descrizione),
// che stanno nei 480 px del pannello e nel foglio del telefono.
function htmlDocumento(f, g) {
  const n = stato.settings || {};
  const venditore = [ragioneDaStampare(n), n.address, n.vatNo ? t('P. IVA {numero}', { numero: n.vatNo }) : '', n.email, n.phone].filter(Boolean).map(h).join('<br>');
  const dest = f.to || {};
  const contatto = [dest.referente, dest.email].filter(Boolean).map(h).join(' · ');
  const indirizzo = [dest.indirizzo, [dest.cap, dest.citta].filter(Boolean).join(' '), dest.partita_iva ? t('P. IVA {numero}', { numero: dest.partita_iva }) : ''].filter(Boolean).map(h).join('<br>');
  const vis = statoVisibile(f, g);
  const righe = (f.lines || []).map(r => `<li><span class="il-fin__cella"><b>${h(r.desc)}</b><small>${h(r.qty)} × ${eur(Number(r.price) || 0)}</small></span><b class="amt">${eur(totaleRighe([r]))}</b></li>`).join('');
  const ritardo = giorniRitardo(f, g);
  const pagamento = f.termsDays ? quanti(f.termsDays, t('Pagamento a {n} giorno', { n: f.termsDays }), t('Pagamento a {n} giorni', { n: f.termsDays })) : t('Pagamento immediato');
  const esito = vis === 'pagata' ? t('pagata il {giorno}', { giorno: h(dataLeggibile(f.paidOn)) })
    : vis === 'annullata' ? t('annullata il {giorno}', { giorno: h(dataLeggibile(f.cancelledOn)) })
    : vis === 'scaduta' ? quanti(ritardo, t('{n} giorno di ritardo', { n: ritardo }), t('{n} giorni di ritardo', { n: ritardo }))
    : vis === 'inviata' && f.due ? t('scade il {giorno}', { giorno: h(dataLeggibile(f.due)) }) : '';
  return `<article class="il-fat-doc">
    <header class="il-fat-doc__testa"><div><b class="il-fat-doc__venditore">${h(n.store || 'Ishtar Lab')}</b><p>${venditore || `<span class="muted">${t('Dati del negozio da completare in {pagina}', { pagina: t('Impostazioni') })}</span>`}</p></div>
      <div class="il-fat-doc__dati"><small class="muted">${f.number ? t('Fattura') : t('Bozza di fattura')}</small>${f.number ? `<b>${h(f.number)}</b>` : ''}${pill(vis)}
        <dl><dt>${t('Emessa')}</dt><dd>${h(dataLeggibile(f.issued))}</dd><dt>${t('Scadenza')}</dt><dd>${h(dataLeggibile(f.due ?? (f.issued ? scadenzaDa(f.issued, f.termsDays) : null)))}</dd></dl></div></header>
    <section class="il-fat-doc__a"><small class="muted">${t('Fatturato a')}</small><b>${h(dest.nome || '—')}</b>${contatto ? `<p>${contatto}</p>` : ''}${indirizzo ? `<p class="muted">${indirizzo}</p>` : ''}</section>
    <ul class="il-fat-doc__righe">${righe}</ul>
    <div class="il-fat-doc__totale"><span>${t('Totale da pagare')}</span><b class="amt">${eur(f.total)}</b></div>
    <p class="il-fat-doc__termini${vis === 'scaduta' ? ' il-fat-doc__termini--ritardo' : ''}">${pagamento}${esito ? ` · ${esito}` : ''}</p>
    ${f.note ? `<p class="il-fat-doc__nota">${h(f.note)}</p>` : ''}
    <p class="il-fat-doc__legale">${t('Documento non valido ai fini fiscali: registro interno dei crediti verso i rivenditori.')}</p>
  </article>`;
}

// Finestra nello stile dei dialog del catalogo. Alla chiusura, se il fuoco è caduto, lo rimette `ritorno` (la riga della
// fattura o il pulsante della testata): senza, resterebbe sul body.
function finestra(titolo, corpo, classe = '', ritorno = null) {
  document.querySelector('.il-fat-dialog')?.remove();
  const d = document.createElement('dialog');
  d.className = `il-dialog modal glass il-fin-dialog il-fat-dialog ${classe}`;
  d.setAttribute('aria-label', titolo);
  d.innerHTML = `<header><h2>${h(titolo)}</h2><button type="button" class="il-close btn" aria-label="${t('Chiudi finestra')}">×</button></header><div class="il-dialog-body">${corpo}</div>`;
  (window.IshtarCatalog ?? document.body).append(d);
  const chiudi = () => { if (d.open) d.close(); d.remove(); };
  d.querySelector('.il-close').onclick = chiudi;
  d.addEventListener('close', () => { d.remove(); if (ritorno) setTimeout(() => { if (fuocoPerso()) ritorno(); }, 0); });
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

const attesa = ms => new Promise(r => setTimeout(r, ms));
// La scheda laterale del kit si chiude con un'animazione: le finestre si aprono quando non c'è più.
async function finoAChiusuraScheda() {
  for (let i = 0; i < 60 && document.querySelector('.drawer .il-fat__scheda'); i++) await attesa(25);
}

/* ───────────── Installazione ───────────── */

export function installaFatture(moduli) {
  preparaStato(moduli);
  let sezione = null;
  let html = '';
  let occupato = false;
  let ultimaAperta = null; // id della fattura dell'ultima scheda aperta: il fuoco ci torna quando la scheda si chiude

  const elencoAttuale = () => (Array.isArray(stato.invoices) ? stato.invoices : []);
  const rivenditori = () => (Array.isArray(stato.stockists) ? stato.stockists : []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const reale = () => moduli.modalita === 'reale';
  const nonLette = () => reale() && !moduli.reali.has('invoices');

  function nonLetto(anche = []) {
    if (!reale()) return false;
    const mancano = [['invoices', t('Le fatture')], ...anche].filter(([k]) => !moduli.reali.has(k));
    if (!mancano.length) return false;
    moduli.avviso(t('{elenco} non sono ancora stati letti dal database: nulla è stato salvato. Riprova fra poco.', { elenco: mancano.map(([, nome], i) => (i ? nome[0].toLowerCase() + nome.slice(1) : nome)).join(t(' e ')) }), true);
    return true;
  }

  const riga = id => (id != null && sezione ? sezione.querySelector(`tr[data-id="${CSS.escape(String(id))}"]`) : null);
  const testata = () => document.querySelector(TESTATA);
  // Il fuoco torna sulla riga della fattura, se c'è ancora, altrimenti al pulsante «Nuova fattura» della testata.
  const rimettiFuoco = id => (riga(id) ?? testata())?.focus();
  const ritornoA = id => () => rimettiFuoco(id);

  async function salva(muta, riuscita, messaggio, id = null) {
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
    if (fuocoPerso()) rimettiFuoco(id);
    return ok;
  }

  const trova = id => elencoAttuale().find(x => String(x.id) === String(id));

  // Passaggio di stato: nella demo con il numero dato qui, nei dati reali il numero lo dà il server.
  function passa(f, nuovo, giorno, messaggio) {
    let dopo;
    try { dopo = conStato(f, nuovo, giorno, elencoAttuale(), { numera: !reale() }); } catch (e) { moduli.avviso(e.message, true); return; }
    return salva(l => l.map(x => (String(x.id) === String(f.id) ? dopo : x)), server => server.some(x => String(x.id) === String(f.id) && x.status === nuovo), messaggio, f.id);
  }

  function conferma(titolo, testo, bottone, azione, id = null) {
    const { d, chiudi } = finestra(titolo, `<p>${testo}</p><footer><button type="button" class="btn" data-indietro>${t('Annulla')}</button><button type="button" class="btn btn--primary" data-conferma>${h(bottone)}</button></footer>`, '', ritornoA(id));
    d.querySelector('[data-indietro]').onclick = chiudi;
    d.querySelector('[data-conferma]').onclick = () => { chiudi(); azione(); };
    d.querySelector('[data-indietro]').focus();
  }

  const chiediInvio = f => conferma(t('Segnare la fattura come inviata?'), `${h(f.to?.nome || t('Rivenditore'))} · ${eur(f.total)}. ${quanti(f.termsDays,
    t('Riceve il numero progressivo e la scadenza a {n} giorno; poi non si potrà più modificare né eliminare, solo annullare. Nessuna email viene spedita.', { n: f.termsDays }),
    t('Riceve il numero progressivo e la scadenza a {n} giorni; poi non si potrà più modificare né eliminare, solo annullare. Nessuna email viene spedita.', { n: f.termsDays }))}`,
    t('Segna inviata'), () => passa(f, 'inviata', oggi(), t('Fattura segnata inviata.')), f.id);

  function chiediPagamento(f) {
    const { d, chiudi } = finestra(t('Segnare la fattura come pagata?'), `<form novalidate><p>${h(nomeNumero(f))} · ${h(f.to?.nome || '')} · ${eur(f.total)}</p>
      <label class="il-field"><span>${t('Giorno del pagamento')}</span><input name="giorno" type="date" value="${h(oggi())}" min="${h(f.issued ?? '')}" max="${h(oggi())}" required></label>
      <p class="il-form-error" role="alert"></p>
      <footer><button type="button" class="btn" data-indietro>${t('Annulla')}</button><button type="submit" class="btn btn--primary">${t('Segna pagata')}</button></footer></form>`, '', ritornoA(f.id));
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

  /* ── Scheda laterale (pagina-fatture.js, D11): titolo, documento, pulsanti del piede e loro azioni ── */

  const titoloScheda = f => (f.number ? t('Fattura {numero}', { numero: f.number }) : t('Bozza di fattura'));
  const sottoScheda = f => `${f.to?.nome || t('Rivenditore')} · ${f.issued ? t('emessa il {giorno}', { giorno: dataCorta(f.issued) }) : t('non ancora emessa')}`;

  function azioniScheda(f) {
    const vis = statoVisibile(f, oggi());
    // La bozza ha tre azioni sue: senza «Chiudi» (restano la X della testata ed Esc) il piede sta su una riga a 480 px.
    const a = vis === 'bozza' ? [['stampa', t('Stampa')]] : [['stampa', t('Stampa')], ['chiudi', t('Chiudi')]];
    if (vis === 'bozza') a.push(['elimina', t('Elimina bozza')], ['modifica', t('Modifica')], ['invia', t('Segna inviata'), true]);
    if (vis === 'inviata' || vis === 'scaduta') a.push(['annulla', t('Annulla fattura')], ['pagata', t('Segna pagata'), true]);
    if (vis === 'pagata') a.push(['nonpagata', t('Segna non pagata')]);
    return a.map(([tipo, etichetta, primario = false]) => ({ tipo, etichetta, primario }));
  }

  // Ogni azione (tranne la stampa) chiude prima la scheda, poi apre la sua finestra: niente finestre sopra il pannello
  // (come azioni-ordine.js). Annullando la finestra, il fuoco torna sulla riga della fattura.
  async function esegui(tipo, f, chiudiScheda) {
    if (tipo === 'stampa') { stampa(f); return; }
    ultimaAperta = f.id;
    chiudiScheda?.();
    if (tipo === 'chiudi') return;
    await finoAChiusuraScheda();
    const g = oggi();
    if (tipo === 'modifica') modulo(f);
    else if (tipo === 'invia') { if (!nonLetto()) chiediInvio(f); }
    else if (tipo === 'pagata') { if (!nonLetto()) chiediPagamento(f); }
    else if (tipo === 'nonpagata') passa(f, 'inviata', g, t('Fattura segnata di nuovo da incassare.'));
    else if (tipo === 'annulla') conferma(t('Annullare la fattura?'), `${h(nomeNumero(f))} · ${h(f.to?.nome || '')} · ${eur(f.total)}. ${t('Resta nel registro con il suo numero, ma non conta più fra i crediti. Non si può annullare l’annullamento.')}`, t('Annulla fattura'), () => passa(f, 'annullata', g, t('Fattura annullata.')), f.id);
    else if (tipo === 'elimina') conferma(t('Eliminare la bozza?'), `${h(f.to?.nome || '')} · ${eur(f.total)}. ${t('Le bozze non hanno numero: sparisce dal registro.')}`, t('Elimina'), () => salva(l => l.filter(x => String(x.id) !== String(f.id)), server => !server.some(x => String(x.id) === String(f.id)), t('Bozza eliminata.')), f.id);
  }

  // Sottotitolo della testata: rivenditori dell'ingrosso e termini di pagamento, come nel riferimento (D9).
  function sottotitoloPagina() {
    const n = rivenditori().length;
    const fine = t('quanto devono, cosa è in ritardo e i documenti da stampare.');
    if (!n) return t('Quanto ti devono i rivenditori, cosa è in ritardo e i documenti da stampare.');
    const k = indicatoriFatture(elencoAttuale(), oggi()).termini;
    const chi = quanti(n, t('{n} rivenditore dell’ingrosso', { n }), t('{n} rivenditori dell’ingrosso', { n }));
    const quando = !k ? '' : k.da !== k.a ? t('pagamento da {da} a {a} giorni', k) : !k.da ? t('pagamento immediato')
      : quanti(k.da, t('pagamento a {n} giorno', { n: k.da }), t('pagamento a {n} giorni', { n: k.da }));
    return `${chi}${quando ? `, ${quando}` : ''}: ${fine}`;
  }

  // Finestra nuova fattura / modifica bozza: righe con − e +, totale in tempo reale. Alla chiusura il fuoco torna alla
  // riga della bozza o a chi l'ha aperta (pulsante della testata).
  function modulo(fattura, origine = null) {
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
    const ritorno = fattura ? ritornoA(fattura.id) : () => (origine?.isConnected ? origine : testata())?.focus();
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
      : `<p>${t('Non c’è ancora nessun rivenditore da fatturare. Aggiungilo in {pagina}, poi torna qui.', { pagina: `${t('Canali di vendita')} › ${t('Ingrosso')}` })}</p><footer><button type="button" class="btn" data-indietro>${t('Chiudi')}</button></footer>`, '', ritorno);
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
      else salva(l => l.map(f => (String(f.id) === String(fattura.id) ? voce : f)), server => server.some(f => String(f.id) === String(fattura.id) && f.total === voce.total && f.status === voce.status), messaggio, fattura.id);
    };
    form.querySelector('[name="desc"]').focus();
  }

  // Scheda della fattura: l'indirizzo #/invoices/<chiave> la apre (pagina-fatture.js).
  function apri(f) {
    ultimaAperta = f.id;
    vai(`invoices/${chiaveFattura(f)}`);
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
      if (b?.matches('[data-nuova]')) { modulo(null, b); return; }
      const f = trova(e.target.closest('tr')?.dataset.id);
      if (!f) return;
      if (b?.matches('[data-pagata]')) { if (!nonLetto()) chiediPagamento(f); return; }
      if (!b) apri(f);
    });
    s.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr.il-fat__riga')) { e.preventDefault(); const f = trova(e.target.dataset.id); if (f) apri(f); }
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
    const filtro = leggiFiltro();
    const nuovo = nonLette() ? htmlNonLetto()
      : htmlIndicatori(indicatoriFatture(tutte, g)) + `<div class="il-fat__corpo"><div class="il-fat__colonna">${htmlStrumenti(tutte, filtro, g)}${htmlRegistro(tutte, filtro, g, occupato)}</div>${htmlConti(contiRivenditori(tutte, g))}</div>`;
    if (nuovo === html) return;
    // Il ridisegno riscrive la sezione: il fuoco torna sul controllo equivalente (ricerca col cursore, stesso filtro,
    // stessa riga o il suo «Segna pagata»).
    const attivo = document.activeElement;
    const dentro = sezione.contains(attivo);
    const cursore = dentro && attivo.name === 'cerca' ? [attivo.selectionStart, attivo.selectionEnd] : null;
    const filtroAttivo = dentro && attivo.dataset?.filtro != null ? attivo.dataset.filtro : null;
    const altro = dentro && attivo.matches('[data-tutte]') ? '[data-filtro=""]' : dentro && attivo.matches('[data-nuova]') ? '[data-nuova]' : null;
    const idRiga = dentro ? attivo.closest('tr[data-id]')?.dataset.id ?? null : null;
    const suPagata = dentro && attivo.matches('[data-pagata]');
    const primo = !html;
    html = nuovo;
    sezione.innerHTML = nuovo;
    if (cursore) { const campo = sezione.querySelector('input[name="cerca"]'); campo.focus(); campo.setSelectionRange(...cursore); }
    else if (filtroAttivo != null) sezione.querySelector(`[data-filtro="${CSS.escape(filtroAttivo)}"]`)?.focus();
    else if (altro) sezione.querySelector(altro)?.focus();
    else if (idRiga) { const r = riga(idRiga); (suPagata && r?.querySelector('[data-pagata]:not(:disabled)')) ? r.querySelector('[data-pagata]').focus() : r?.focus(); }
    if (primo && !menoMovimento()) {
      const valori = sezione.querySelectorAll('.il-fin__kpis .kpi__value');
      if (valori.length) gsap.from(valori, { opacity: 0, y: 4, duration: 0.35, ease: 'expo.out', stagger: 0.04, clearProps: 'opacity,transform' });
    }
  }

  // Esc, × o «Chiudi» della scheda riportano a #/invoices e il kit lascia il fuoco sul body: torna alla riga.
  window.addEventListener('hashchange', async () => {
    if (!sezione || ultimaAperta == null || !/^#\/invoices\/?$/.test(location.hash)) return;
    const id = ultimaAperta;
    await finoAChiusuraScheda();
    if (fuocoPerso()) rimettiFuoco(id);
  });

  // Pagina vera #/invoices (pagina-fatture.js), montata e smontata da React; la scheda laterale chiede il resto qui.
  moduli.pagine = { ...(moduli.pagine || {}), fatture: {
    monta: () => { sezione = crea(); html = ''; return sezione; },
    ridisegna: () => disegna(),
    smonta: () => { sezione = null; html = ''; },
    nuova: origine => modulo(null, origine),
    lette: () => !nonLette(),
    trova: chiave => trovaPerChiave(elencoAttuale(), chiave),
    aperta: id => { ultimaAperta = id; },
    titolo: titoloScheda,
    sottotitolo: sottoScheda,
    documento: f => htmlDocumento(f, oggi()),
    azioni: azioniScheda,
    esegui,
    testata: sottotitoloPagina,
  } };
}
