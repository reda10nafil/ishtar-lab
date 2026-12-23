// Pagina «Chats» del primo pannello: casella dei clienti sui dati veri del backend, attraverso il ponte locale.
// Componenti, classi e token originali del kit; classi nuove solo `chat-*` (chat.css). I dati veri restano in memoria:
// mai nello stato dimostrativo salvato nel browser, mai nel registro delle attività del kit.
import {
  nn as modulo, wt as demo, Mt as usaDemo, d as Testata, b as Schede, t as Avatar, p as Pill, o as Vuoto, m as Ricerca, q as Icona,
  j as apriCassetto, N as apriFinestra, A as conferma, F as avviso, c as PillEvasione,
} from '../assets/kit-BLRx7j0_.js';
import {richiesta} from './api.mjs';
import {creaCasella} from './controllo.mjs';
import {
  etichettaCanale, etichettaStato, nomeContatto, quandoElenco, quandoMessaggio, soldi, statoOrdine, unisci, statoRisposta,
  testoErrore, nuovoId, oggettoRisposta, ultimaEmail, avvisoRispondiA, clienteConEmail, testoVerifica, testoCompleto, avvisoVerifica,
  verificaContatto, inviaConTasto, notaSito, pagineDaMostrare, testoPagina, riempi,
} from './casella.mjs';
import {gruppoDaServer, nelPannello, ordiniScheda, profilo} from './scheda-cliente.mjs';
import {attesaRiprova} from '../catalogo/collegamento.mjs';
import {inDemo} from '../moduli/modalita.mjs';
// Gruppo del cliente come in Clienti › People (ticket 20), con le soglie scelte in Segments.
import {infoClienti} from '../moduli/clienti-valore.js';
import {CHIAVE_SOGLIE, leggiSoglie} from '../moduli/clienti-valore.mjs';
// Testi scritti in inglese con tr() (fase 2, lingue): l'italiano sta in lingua/testi/chat.mjs; i {segnaposto} li riempie riempi().
import {tr} from '../lingua/lingua.mjs';

const React = modulo();
const {useState, useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore, Fragment} = React;
const h = React.createElement;
const CANALI = ['telegram', 'email', 'sito', 'whatsapp', 'instagram', 'messenger'];
const MASSIMO_RISPOSTA = 4000;

// Conversazione sullo schermo, letta dall'indirizzo come fa il router del kit: #/chats/<open|closed>/<id>.
function vista() {
  const parti = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(p => { try { return decodeURIComponent(p); } catch { return p; } });
  if (parti[0] !== 'chats') return {chat: false, id: null};
  const scheda = ['open', 'closed'].includes(parti[1]);
  return {chat: true, id: scheda ? parti[2] ?? null : null};
}

// Registro dei messaggi in fondo (gli ultimi messaggi sono sullo schermo) e ultima conversazione aperta (fuoco al ritorno).
let registroInFondo = true, ultimaAperta = null;

const casella = window.IshtarChats ?? creaCasella({
  richiesta,
  nuovoId,
  ambiente: {
    adesso: () => Date.now(),
    // Con la demo «uscita» la pagina sta dietro la finestra di accesso: nessuno la vede, niente «letta».
    visibile: () => document.visibilityState === 'visible' && Boolean(demo.signedIn) && !inDemo(),
    inPrimoPiano: () => document.hasFocus(),
    vista: () => ({id: vista().id, inFondo: registroInFondo}),
    avviso: (testo, opzioni) => avviso(testo, opzioni),
  },
});

// Letture: nella pagina dettaglio ogni 5 s ed elenco ogni 10 s; altrove solo i conteggi (badge del menu) ogni 30 s.
// Mai con la pagina nascosta o con la demo non ancora «entrata»; con errori, attesa crescente come il catalogo.
if (!window.IshtarChats) {
  window.IshtarChats = casella;
  let timer = 0, giro = 0, errori = 0, inCorso = false, ancora = false;
  const ciclo = async () => {
    clearTimeout(timer);
    if (inCorso) { ancora = true; return; }
    if (document.visibilityState !== 'visible') return;
    if (!demo.signedIn || inDemo()) { timer = setTimeout(ciclo, 5000); return; }
    const sullaPagina = vista().chat;
    inCorso = true;
    let ok = true;
    try {
      ok = sullaPagina ? await casella.aggiorna({elenco: giro++ % 2 === 0, dettaglio: true}) : await casella.aggiorna({conteggi: true});
    } finally {
      inCorso = false;
    }
    errori = ok ? 0 : errori + 1;
    // Risposte rapide non lette prima (backend spento all'apertura della pagina): si rileggono quando il server risponde.
    if (ok && sullaPagina && casella.istantanea().rapide.errore) casella.caricaRapide();
    if (ancora) { ancora = false; ciclo(); return; }
    timer = setTimeout(ciclo, errori ? attesaRiprova(errori - 1) : sullaPagina ? 5000 : 30000);
  };
  const subito = () => { giro = 0; ciclo(); };
  let eraSullaPagina = vista().chat;
  addEventListener('hashchange', () => { const ora = vista().chat; if (ora && !eraSullaPagina) subito(); eraSullaPagina = ora; });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') subito(); });
  addEventListener('focus', () => casella.segnaLetta());
  addEventListener('online', subito);
  // Badge del menu (Chats): conversazioni aperte con messaggi non letti, più quelle con una risposta non riuscita mentre lo
  // schermo mostrava altro (il segno resta finché non si aprono).
  let badge = -1;
  casella.iscrivi(() => {
    const {elenco, esiti} = casella.istantanea();
    const n = (elenco.conteggi.non_lette | 0) + Object.keys(esiti).length;
    if (n === badge) return;
    badge = n;
    window.IshtarChatBadge = n;
    dispatchEvent(new Event('ishtar:chat-badge'));
  });
  // Risposte non partite o rifiutate: chiudendo la scheda andrebbero perse, il browser chiede conferma.
  addEventListener('beforeunload', e => { if (casella.inAttesa()) { e.preventDefault(); e.returnValue = ''; } });
  subito();
}

const usaCasella = () => useSyncExternalStore(casella.iscrivi, casella.istantanea);

function usaLarghezza() {
  const leggi = () => (innerWidth >= 1280 ? 'tre' : innerWidth > 760 ? 'due' : 'una');
  const [larghezza, cambia] = useState(leggi);
  useEffect(() => {
    const segui = () => cambia(leggi());
    addEventListener('resize', segui);
    return () => removeEventListener('resize', segui);
  }, []);
  return larghezza;
}

// Altezza della casella: fino in fondo alla finestra, così la scrittura resta in vista. Sotto resta lo spazio che il pannello
// lascia già in fondo a ogni pagina (anche quello della barra del telefono): la pagina non scorre.
function usaAltezza(ref, chiave) {
  useLayoutEffect(() => {
    const misura = () => {
      const el = ref.current;
      if (!el) return;
      let sopra = 0;
      for (let n = el; n; n = n.offsetParent) sopra += n.offsetTop;
      const main = el.closest('.main');
      const sotto = main ? parseFloat(getComputedStyle(main).paddingBottom) || 0 : 24;
      el.style.height = `${Math.max(420, Math.floor(innerHeight - sopra - sotto))}px`;
    };
    misura();
    document.fonts?.ready.then(misura);
    addEventListener('resize', misura);
    return () => removeEventListener('resize', misura);
  }, [chiave]);
}

const nomeCliente = c => [c?.nome, c?.cognome].filter(Boolean).join(' ') || c?.email || tr('Customer');

function PaginaChats({sub, params}) {
  usaDemo(); // ridisegna quando la demo entra o esce
  const s = usaCasella();
  const dimostrativa = inDemo();
  const entrata = Boolean(demo.signedIn) && !dimostrativa;
  const id = params?.[0] ?? null;
  const scheda = sub === 'closed' ? 'closed' : 'open';
  const larghezza = usaLarghezza();
  const ref = useRef(null);
  usaAltezza(ref, `${larghezza} ${entrata}`);
  // Con la demo «uscita» la pagina non legge nulla: i dati veri non stanno nemmeno dietro la finestra di accesso.
  useEffect(() => { if (entrata) casella.filtra({stato: scheda === 'closed' ? 'chiuse' : 'aperte'}); }, [scheda, entrata]);
  useEffect(() => { casella.apri(entrata ? id : null); }, [id, entrata]);
  useEffect(() => () => casella.apri(null), []);
  useEffect(() => {
    const {rapide} = casella.istantanea();
    if (entrata && (!rapide.caricate || rapide.errore)) casella.caricaRapide();
  }, [entrata]);
  const testata = h(Testata, {title: tr('Chats'), sub: tr('Customer messages from your channels, with their orders alongside.')},
    !dimostrativa && h('button', {type: 'button', className: 'btn', onClick: apriRapide}, h(Icona, {name: 'reply'}), tr('Quick replies')));
  if (dimostrativa) return h(Fragment, null, testata, h('section', {className: 'card'},
    h(Vuoto, {icon: 'chat', title: tr('No chats in Demo data'), body: tr('Conversations are real messages from customers, so they only show in Real data.')},
      h('button', {type: 'button', className: 'btn', onClick: () => window.IshtarModuli?.finestra()}, tr('Data source')))));
  if (!entrata) return testata;
  const {aperte, chiuse} = s.elenco.conteggi;
  const colonne = [];
  if (larghezza !== 'una' || !id) colonne.push(h(Elenco, {key: 'elenco', s, scheda, id, larghezza}));
  if (larghezza !== 'una' || id) colonne.push(h(Conversazione, {key: 'conv', s, scheda, id, larghezza}));
  if (larghezza === 'tre') colonne.push(h('aside', {key: 'scheda', className: 'card chat__scheda', 'aria-label': tr('Customer')}, h(SchedaCliente, {idConversazione: id})));
  return h(Fragment, null,
    testata,
    h(Schede, {page: 'chats', sub: scheda, counts: {open: aperte, closed: chiuse}}),
    h('div', {className: `chat chat--${larghezza}`, ref}, colonne));
}

function Elenco({s, scheda, id, larghezza}) {
  const {righe, filtri, caricato, errore, totale, quante} = s.elenco;
  const [q, cambiaQ] = useState(filtri.q);
  useEffect(() => {
    const attesa = setTimeout(() => casella.filtra({q}), 300);
    return () => clearTimeout(attesa);
  }, [q]);
  // A una colonna, tornando dalla conversazione («Back»), il fuoco va sulla sua riga invece di perdersi.
  useEffect(() => {
    if (larghezza !== 'una' || !ultimaAperta) return;
    const righeDom = [...document.querySelectorAll('.chat-riga')];
    (righeDom.find(r => r.dataset.id === ultimaAperta) ?? document.querySelector('.chat__strumenti input'))?.focus();
  }, []);
  const adesso = Date.now();
  let corpo;
  if (!caricato && errore) corpo = h(Vuoto, {icon: 'alert', title: tr('Chats are offline'), body: `${errore} ${tr('Trying again…')}`});
  else if (!caricato) corpo = h('p', {className: 'chat-carica', role: 'status'}, tr('Loading chats…'));
  else if (!righe.length) {
    corpo = filtri.q || filtri.canale
      ? h(Vuoto, {icon: 'search', title: tr('No chats match'), body: tr('Try another name or word.')})
      : scheda === 'closed'
        ? h(Vuoto, {icon: 'chat', title: tr('No closed chats')})
        : h(Vuoto, {icon: 'chat', title: tr('No open chats'), body: tr("When a customer writes to the shop's Telegram bot, mailbox or site chat, the chat appears here.")});
  } else {
    corpo = h('ul', {className: 'chat__righe'}, righe.map(r => h(Riga, {key: r.id, r, scheda, attiva: r.id === id, adesso, esito: s.esiti[r.id]})));
  }
  return h('section', {className: 'card card--flush chat__elenco', 'aria-label': tr('Conversations')},
    h('div', {className: 'chat__strumenti'},
      // Il ponte accetta parametri fino a 200 caratteri.
      h(Ricerca, {value: q, onChange: v => cambiaQ(v.slice(0, 200)), placeholder: tr('Search chats')}),
      h('select', {className: 'select chat__canale', value: filtri.canale, 'aria-label': tr('Channel'), onChange: e => casella.filtra({canale: e.target.value})},
        h('option', {value: ''}, tr('All channels')),
        CANALI.map(c => h('option', {key: c, value: c}, etichettaCanale(c))))),
    caricato && errore && h('p', {className: 'chat-avviso', role: 'alert'}, riempi(tr('Not updated: {errore}'), {errore})),
    h('div', {className: 'chat__scorri'}, corpo,
      totale > righe.length && quante < 200 && h('div', {className: 'more-row'},
        h('button', {type: 'button', className: 'btn btn--sm', onClick: () => casella.altre()}, riempi(tr('Show more ({n} of {totale})'), {n: righe.length, totale})))));
}

function Riga({r, scheda, attiva, adesso, esito}) {
  const nome = nomeContatto(r);
  const classi = ['chat-riga', attiva && 'is-on', r.non_letti > 0 && 'is-nuova'].filter(Boolean).join(' ');
  return h('li', null, h('a', {className: classi, 'data-id': r.id, href: `#/chats/${scheda}/${encodeURIComponent(r.id)}`, 'aria-current': attiva ? 'page' : undefined},
    h(Avatar, {name: nome}),
    h('span', {className: 'chat-riga__testo'},
      h('span', {className: 'chat-riga__su'}, h('b', null, nome), h('time', {dateTime: r.ultimo_messaggio_il}, quandoElenco(r.ultimo_messaggio_il, adesso))),
      h('span', {className: 'chat-riga__su'},
        // Di chi è l'ultimo messaggio lo dice il server, in ogni stato della chat (chiusa, riaperta, invio fallito).
        h('small', {className: 'chat-riga__estratto'}, r.ultima_direzione === 'uscita' ? riempi(tr('You: {testo}'), {testo: r.estratto}) : r.estratto),
        r.non_letti > 0 && h('span', {className: 'badge chat-riga__nuovi', 'aria-label': r.non_letti === 1 ? tr('1 unread') : riempi(tr('{n} unread'), {n: r.non_letti})}, r.non_letti)),
      h('span', {className: 'chat-riga__info'},
        h('small', null, etichettaCanale(r.canale)),
        r.stato === 'in_attesa' && h('small', null, `· ${tr('Waiting')}`),
        esito && h('small', {className: `chat-stato chat-stato--${esito.stato === 'incerto' ? 'warn' : 'bad'}`},
          `· ${esito.stato === 'incerto' ? tr('Reply not confirmed') : tr('Reply not sent')}`)))));
}

function Conversazione({s, scheda, id, larghezza}) {
  if (!id) return h('section', {className: 'card chat__conv chat__conv--vuota'}, h(Vuoto, {icon: 'chat', title: tr('Pick a chat'), body: tr('Choose a conversation to read and reply.')}));
  const {aperta} = s;
  const indietro = h('a', {className: 'btn btn--sm', href: `#/chats/${scheda}`}, h(Icona, {name: 'back'}), tr('Back to chats'));
  if (aperta.id === id && aperta.mancante) {
    return h('section', {className: 'card chat__conv chat__conv--vuota'}, h(Vuoto, {icon: 'chat', title: tr('Chat not found'), body: tr('It may have been removed.')}, indietro));
  }
  const dati = aperta.id === id ? aperta.dati : null;
  const riga = s.elenco.righe.find(r => r.id === id);
  const conv = dati?.conversazione ?? riga;
  if (!conv) {
    return h('section', {className: 'card chat__conv chat__conv--vuota'},
      aperta.errore ? h(Vuoto, {icon: 'alert', title: tr('Chats are offline'), body: `${aperta.errore} ${tr('Trying again…')}`}) : h('p', {className: 'chat-carica', role: 'status'}, tr('Loading the chat…')));
  }
  return h(Aperta, {key: id, s, scheda, id, conv, dati, larghezza});
}

function Aperta({s, scheda, id, conv, dati, larghezza}) {
  const nome = nomeContatto(dati?.identita ?? conv);
  const chiusa = conv.stato === 'chiusa';
  const [testo, cambiaTesto] = useState(() => casella.bozza(id));
  const area = useRef(null), sezione = useRef(null);
  // A una colonna l'elenco sparisce: il fuoco va sulla conversazione, che il lettore di schermo annuncia per nome.
  useEffect(() => {
    ultimaAperta = id;
    if (larghezza === 'una') sezione.current?.focus({preventScroll: true});
  }, []);
  // Testo corrente anche fra due eventi dello stesso giro (doppio clic, Invio e clic insieme): React lo ridisegna dopo,
  // e senza questo il secondo evento manderebbe lo stesso testo come seconda risposta.
  const attuale = useRef(testo);
  const scrivi = valore => { attuale.current = valore; cambiaTesto(valore); casella.bozza(id, valore); };
  const manda = () => {
    const daInviare = attuale.current;
    if (!daInviare.trim() || chiusa) return;
    scrivi('');
    casella.rispondi(id, daInviare);
    area.current?.focus();
  };
  const inserisci = aggiunta => {
    const corrente = attuale.current, el = area.current;
    const inizio = el?.selectionStart ?? corrente.length, fine = el?.selectionEnd ?? corrente.length;
    const nuovo = (corrente.slice(0, inizio) + aggiunta + corrente.slice(fine)).slice(0, MASSIMO_RISPOSTA);
    scrivi(nuovo);
    requestAnimationFrame(() => { const p = Math.min(nuovo.length, inizio + aggiunta.length); el?.focus(); el?.setSelectionRange(p, p); });
  };
  const riprendi = id_client => {
    const ripreso = casella.scarta(id_client);
    if (ripreso) scrivi((attuale.current ? `${attuale.current}\n${ripreso}` : ripreso).slice(0, MASSIMO_RISPOSTA));
  };
  const messaggi = dati ? unisci(dati.messaggi, s.inSospeso, id, s.rimandate) : [];
  const adesso = Date.now();
  // Risposte da sistemare (non partite, rifiutate o non confermate): la chiusura chiede conferma e la chat chiusa lo dice.
  const daSistemare = messaggi.filter(m => ['riprova', 'rimanda', 'modifica'].includes(statoRisposta(m, adesso, conv.canale)?.azione)).length;
  const inviando = s.inSospeso.some(r => r.conversazione_id === id && r.fase === 'invio');
  // Email: la risposta continua il filo dell'ultima email del cliente e va sempre a chi l'ha mandata.
  const email = conv.canale === 'email';
  const ultima = email ? ultimaEmail(messaggi) : null;
  const rispondiA = email ? avvisoRispondiA(ultima, dati?.identita?.recapito) : null;
  const chiudi = async () => {
    if (daSistemare) {
      const una = daSistemare === 1;
      const si = await conferma({title: tr('Close this chat?'), ok: tr('Close'),
        body: una ? riempi(tr('A reply to {nome} was not sent or not confirmed. Close the chat anyway?'), {nome})
          : riempi(tr('{n} replies to {nome} were not sent or not confirmed. Close the chat anyway?'), {n: daSistemare, nome})});
      if (!si) return;
    }
    casella.cambiaStato(id, 'chiusa');
  };
  return h('section', {className: 'card card--flush chat__conv', ref: sezione, tabIndex: -1, 'aria-label': riempi(tr('Chat with {nome}'), {nome})},
    h('header', {className: 'chat__testa'},
      larghezza === 'una' && h('a', {className: 'ibtn ibtn--flat', href: `#/chats/${scheda}`, 'aria-label': tr('Back')}, h(Icona, {name: 'back'})),
      h(Avatar, {name: nome}),
      h('span', {className: 'cell__text chat__chi'}, h('b', null, nome),
        h('small', null, [etichettaCanale(conv.canale), etichettaStato(conv.stato), conv.oggetto].filter(Boolean).join(' · '))),
      h('span', {className: 'chat__azioni'},
        larghezza !== 'tre' && h('button', {type: 'button', className: 'btn btn--sm', 'aria-label': tr('Customer'), onClick: () => apriCassetto({title: tr('Customer'), body: () => h(SchedaCliente, {idConversazione: id})})},
          h(Icona, {name: 'user'}), h('span', {className: 'chat-etichetta'}, tr('Customer'))),
        chiusa
          ? h('button', {type: 'button', className: 'btn btn--sm', 'aria-label': tr('Reopen chat'), onClick: () => casella.cambiaStato(id, 'aperta')}, h(Icona, {name: 'refresh'}), h('span', {className: 'chat-etichetta'}, tr('Reopen')))
          // Mentre una risposta parte la chat non si chiude: un esito negativo finirebbe fra le chiuse senza che nessuno lo veda.
          : h('button', {type: 'button', className: 'btn btn--sm', 'aria-label': tr('Close chat'), disabled: !dati || inviando, onClick: chiudi}, h(Icona, {name: 'check'}), h('span', {className: 'chat-etichetta'}, tr('Close'))))),
    s.aperta.errore && dati && h('p', {className: 'chat-avviso', role: 'alert'}, riempi(tr('Not updated: {errore}'), {errore: s.aperta.errore})),
    dati ? h(Registro, {messaggi, conversazione_id: id, canale: conv.canale, riprendi, chiusa, adesso})
      : s.aperta.errore ? h(Vuoto, {icon: 'alert', title: tr('Chats are offline'), body: `${s.aperta.errore} ${tr('Trying again…')}`})
        : h('p', {className: 'chat-carica', role: 'status'}, tr('Loading messages…')),
    chiusa
      ? h('div', {className: 'chat-chiusa'}, h('span', null, daSistemare ? tr('This chat is closed and has replies that were not sent. Reopen it to retry.') : tr('This chat is closed.')),
        h('button', {type: 'button', className: 'btn btn--sm', onClick: () => casella.cambiaStato(id, 'aperta')}, tr('Reopen')))
      : h(Fragment, null,
        h(Rapide, {righe: s.rapide.righe, errore: s.rapide.errore, inserisci}),
        email && dati && h('div', {className: 'chat-email'},
          rispondiA && h('p', {className: 'chat-avviso', role: 'note'}, rispondiA),
          h('p', {className: 'chat-email__oggetto'}, `${tr('Subject:')} `, h('b', null, oggettoRisposta(ultima?.email?.oggetto ?? conv.oggetto)))),
        h('form', {className: 'chat-scrivi', onSubmit: e => { e.preventDefault(); manda(); }},
          h('textarea', {
            ref: area, className: 'textarea chat-scrivi__testo', value: testo, maxLength: MASSIMO_RISPOSTA, rows: 1, disabled: !dati,
            placeholder: riempi(tr('Reply to {nome}…'), {nome: nome.split(/\s+/)[0]}), 'aria-label': riempi(tr('Reply to {nome}'), {nome}), 'aria-keyshortcuts': email ? 'Control+Enter Meta+Enter' : 'Enter',
            onChange: e => scrivi(e.target.value),
            onKeyDown: e => { if (inviaConTasto(e, email)) { e.preventDefault(); manda(); } },
          }),
          h('button', {type: 'submit', className: 'btn btn--primary', disabled: !dati || !testo.trim(), title: email ? tr('Send (Ctrl+Enter)') : undefined}, h(Icona, {name: 'send'}), tr('Send'))),
        testo.length > MASSIMO_RISPOSTA - 500 && h('small', {className: 'chat-conta', 'aria-live': 'polite'}, `${testo.length} / ${MASSIMO_RISPOSTA}`)));
}

function Registro({messaggi, conversazione_id, canale, riprendi, chiusa, adesso}) {
  const ref = useRef(null), inFondo = useRef(true), quanti = useRef(messaggi.length);
  const pagine = useMemo(() => pagineDaMostrare(messaggi), [messaggi]);
  const [nuovi, cambiaNuovi] = useState(false);
  const ultimo = messaggi.length ? messaggi[messaggi.length - 1] : null;
  const chiaveUltimo = ultimo ? `${ultimo.id ?? ultimo.id_client}:${ultimo.stato_consegna ?? ultimo.fase}` : '';
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (inFondo.current) el.scrollTop = el.scrollHeight;
    else if (messaggi.length > quanti.current) cambiaNuovi(true);
    quanti.current = messaggi.length;
  }, [messaggi.length, chiaveUltimo]);
  useEffect(() => () => { registroInFondo = true; }, []);
  // In fondo gli ultimi messaggi sono sullo schermo: solo allora «letta» (anche al ritorno in fondo).
  const segui = () => {
    const el = ref.current, prima = inFondo.current;
    inFondo.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    registroInFondo = inFondo.current;
    if (inFondo.current && !prima) { cambiaNuovi(false); casella.segnaLetta(); }
  };
  const vaiInFondo = () => {
    const el = ref.current;
    el.scrollTop = el.scrollHeight;
    inFondo.current = registroInFondo = true;
    cambiaNuovi(false);
    casella.segnaLetta();
  };
  return h('ol', {className: 'chat__registro', ref, role: 'log', 'aria-live': 'polite', 'aria-label': tr('Messages'), tabIndex: 0, onScroll: segui},
    messaggi.length ? messaggi.map(m => h(Bolla, {key: m.id ?? m.id_client, m, adesso, conversazione_id, canale, pagina: pagine.has(m.id), riprendi, chiusa}))
      : h('li', {className: 'chat-carica'}, tr('No messages yet.')),
    nuovi && h('li', {className: 'chat-nuovi'},
      h('button', {type: 'button', className: 'btn btn--sm btn--primary', onClick: vaiInFondo}, h(Icona, {name: 'arrowDown', size: 'sm'}), tr('New messages'))));
}

function Bolla({m, adesso, conversazione_id, canale, pagina, riprendi, chiusa}) {
  const [citato, cambiaCitato] = useState(false);
  const fuori = m.locale || m.direzione === 'uscita';
  const stato = statoRisposta(m, adesso, canale);
  const daPagina = pagina ? testoPagina(m.sito?.pagina) : null;
  const riprova = () => (m.id_client ? casella.riprova({id_client: m.id_client, testo: m.testo, conversazione_id}) : rimanda());
  const rimanda = async () => {
    const si = await conferma({title: tr('Send again?'), body: tr('The customer may already have this reply. Send it again as a new message?'), ok: tr('Send again')});
    if (si) casella.rimanda({testo: m.testo, conversazione_id, id_client: m.id_client});
  };
  const azioni = [];
  // In una chat chiusa nessun pulsante: il server rifiuterebbe la risposta; la riga «This chat is closed» offre Reopen.
  if (!chiusa && stato?.azione === 'riprova') azioni.push(h('button', {key: 'r', type: 'button', className: 'btn btn--sm', onClick: riprova}, h(Icona, {name: 'refresh', size: 'sm'}), tr('Retry')));
  if (!chiusa && stato?.azione === 'rimanda') azioni.push(h('button', {key: 's', type: 'button', className: 'btn btn--sm', onClick: rimanda}, tr('Send again')));
  if (!chiusa && stato?.azione === 'modifica') {
    azioni.push(h('button', {key: 'e', type: 'button', className: 'btn btn--sm', onClick: () => riprendi(m.id_client)}, h(Icona, {name: 'edit', size: 'sm'}), tr('Edit')));
    azioni.push(h('button', {key: 'd', type: 'button', className: 'btn btn--sm', onClick: () => casella.scarta(m.id_client)}, tr('Discard')));
  }
  const chi = fuori ? m.autore_nome || tr('You') : null;
  return h('li', {className: `chat-bolla ${fuori ? 'chat-bolla--fuori' : 'chat-bolla--dentro'}`},
    h('p', {className: 'chat-bolla__testo'}, citato ? testoCompleto(m) : m.testo),
    m.email?.testo_completo && h('button', {type: 'button', className: 'chat-bolla__citato', 'aria-expanded': citato, onClick: () => cambiaCitato(!citato)},
      citato ? tr('Hide quoted text') : tr('Show quoted text')),
    avvisoVerifica(m) && h('small', {className: 'chat-bolla__avviso', role: 'note'}, avvisoVerifica(m)),
    daPagina && h('small', {className: 'chat-bolla__pagina', title: m.sito.pagina}, daPagina),
    h('div', {className: 'chat-bolla__piede'},
      h('small', null, [chi, quandoMessaggio(m.quando, adesso)].filter(Boolean).join(' · ')),
      stato && h('small', {className: `chat-stato chat-stato--${stato.tono}`}, stato.testo)),
    (m.locale && m.fase === 'attesa' ? m.errore : m.tentativo?.fase === 'attesa' ? m.tentativo.errore : null) &&
      h('small', {className: 'chat-bolla__motivo'}, m.locale ? m.errore : m.tentativo.errore),
    azioni.length > 0 && h('div', {className: 'chat-bolla__azioni'}, azioni));
}

function Rapide({righe, errore, inserisci}) {
  if (errore && !righe.length) {
    return h('div', {className: 'chat-rapide', role: 'group', 'aria-label': tr('Quick replies')},
      h('button', {type: 'button', className: 'chip', title: errore, onClick: () => casella.caricaRapide()},
        h(Icona, {name: 'refresh', size: 'sm'}), tr('Quick replies not loaded: try again')));
  }
  return h('div', {className: 'chat-rapide', role: 'group', 'aria-label': tr('Quick replies')},
    righe.map(r => h('button', {key: r.id, type: 'button', className: 'chip', title: r.testo, onClick: () => inserisci(r.testo)}, r.titolo)),
    h('button', {type: 'button', className: 'chip chat-rapide__gestisci', onClick: apriRapide},
      h(Icona, {name: righe.length ? 'edit' : 'plus', size: 'sm'}), righe.length ? tr('Manage') : tr('Add quick reply')));
}

// Id del database di una voce del pannello: quelle create in questa visita hanno ancora l'id del browser.
const idServer = id => window.IshtarModuli?.alias?.get(String(id)) ?? id;

function gruppoCliente(cliente) {
  const suo = nelPannello(demo.customers, cliente.id, idServer);
  const info = suo && infoClienti().get(suo.id);
  if (info?.segmento) return info.segmento;
  let soglie = null;
  try { soglie = localStorage.getItem(CHIAVE_SOGLIE); } catch { /* spazio non disponibile: soglie predefinite */ }
  return gruppoDaServer(cliente, Date.now(), leggiSoglie(soglie));
}

function SchedaCliente({idConversazione}) {
  usaDemo(); // clienti e ordini del pannello arrivano anche dopo la scheda
  const s = usaCasella();
  const dati = idConversazione && s.aperta.id === idConversazione ? s.aperta.dati : null;
  const identita = dati?.identita;
  const clienteId = identita?.cliente_id ?? null;
  useEffect(() => { if (clienteId) casella.cliente(clienteId); }, [clienteId]);
  if (!idConversazione) return h('div', {className: 'chat-scheda'}, h(Vuoto, {icon: 'user', title: tr('Customer'), body: tr('The customer of the chat you open appears here, with their orders.')}));
  if (!dati) return h('div', {className: 'chat-scheda'}, h('p', {className: 'chat-carica', role: 'status'}, tr('Loading…')));
  const contatto = nomeContatto(identita);
  const canale = [etichettaCanale(identita.canale), identita.recapito].filter(Boolean).join(' · ');
  if (!clienteId) {
    return h('div', {className: 'chat-scheda'},
      h('div', {className: 'chat-scheda__testa'}, h(Avatar, {name: contatto, size: 'lg'}), h('b', null, contatto), h('small', null, canale)),
      notaSito(identita) && h('p', {className: 'chat-scheda__nota chat-scheda__nota--avviso', role: 'note'}, notaSito(identita)),
      h('p', {className: 'chat-scheda__nota'}, tr('Not linked to a shop customer.')),
      identita.canale === 'email' && identita.recapito && h(PropostaEmail, {
        key: identita.recapito, idConversazione, indirizzo: identita.recapito, verifica: verificaContatto(dati.messaggi),
      }),
      h('p', {className: 'chat-aiuto'}, tr('Link this chat to a shop customer to see their details and orders.')),
      h('button', {type: 'button', className: 'btn btn--primary', onClick: () => apriCollega(idConversazione, contatto, etichettaCanale(identita.canale))}, h(Icona, {name: 'user'}), tr('Link to customer')));
  }
  const scheda = s.schede[clienteId];
  const scollega = async nome => {
    const si = await conferma({title: riempi(tr('Unlink {nome}?'), {nome}), body: tr("The chat stays, but it will not show this customer's details and orders."), ok: tr('Unlink'), danger: true});
    if (si) casella.collega(idConversazione, null);
  };
  if (!scheda?.caricato) return h('div', {className: 'chat-scheda'}, h('p', {className: 'chat-carica', role: 'status'}, tr('Loading the customer…')));
  if (scheda.mancante) {
    return h('div', {className: 'chat-scheda'}, h(Vuoto, {icon: 'user', title: tr('This customer no longer exists.')},
      h('button', {type: 'button', className: 'btn btn--sm', onClick: () => scollega(tr('this customer'))}, tr('Unlink'))));
  }
  if (!scheda.dati) {
    return h('div', {className: 'chat-scheda'}, h(Vuoto, {icon: 'alert', title: tr('Customer not loaded'), body: scheda.errore},
      h('button', {type: 'button', className: 'btn btn--sm', onClick: () => casella.cliente(clienteId)}, tr('Try again'))));
  }
  const {cliente, ordini = []} = scheda.dati;
  const nome = nomeCliente(cliente);
  const gruppo = gruppoCliente(cliente);
  const apri = profilo(demo.customers, cliente.id, idServer);
  const adesso = Date.now();
  return h('div', {className: 'chat-scheda'},
    h('div', {className: 'chat-scheda__testa'}, h(Avatar, {name: nome, size: 'lg'}), h('b', null, nome),
      h('small', null, [cliente.citta, riempi(tr('via {canale}'), {canale})].filter(Boolean).join(' · ')),
      h('span', {className: 'chips chat-scheda__segni'},
        h(Pill, {tone: gruppo.tono, dot: gruppo.punto}, gruppo.etichetta),
        cliente.newsletter && h(Pill, {tone: 'plain', dot: false}, tr('Newsletter')))),
    h('dl', {className: 'chat-scheda__numeri'},
      h('div', null, h('dt', null, tr('Orders')), h('dd', null, cliente.ordini ?? 0)),
      h('div', null, h('dt', null, tr('Spent')), h('dd', null, soldi(cliente.speso, 'eur'))),
      h('div', null, h('dt', null, tr('Last order')), h('dd', null, cliente.ultimo_ordine ? quandoElenco(cliente.ultimo_ordine, adesso) : '—'))),
    // Sotto i numeri e non in fondo: con nota e cinque ordini a 1440 finirebbe sotto il taglio della colonna.
    apri && h('a', {className: 'btn chat-scheda__profilo', href: apri}, h(Icona, {name: 'user'}), tr('Open profile')),
    (cliente.email || cliente.telefono) && h('p', {className: 'chat-scheda__contatti'},
      cliente.email && h('a', {href: `mailto:${cliente.email}`}, h(Icona, {name: 'mail', size: 'sm'}), cliente.email),
      cliente.telefono && h('a', {href: `tel:${cliente.telefono}`}, h(Icona, {name: 'phone', size: 'sm'}), cliente.telefono)),
    cliente.note && h(Fragment, null, h('div', {className: 'section-label'}, tr('Note')), h('p', {className: 'chat-scheda__nota'}, cliente.note)),
    h('div', {className: 'section-label'}, tr('Recent orders')),
    ordini.length ? h('ul', {className: 'chat-ordini'}, ordiniScheda(ordini, demo.orders, idServer).map(o => {
      const st = o.stato && statoOrdine(o.stato);
      return h('li', {key: o.id}, h(o.href ? 'a' : 'span', {className: 'chat-ordine', href: o.href ?? undefined},
        h('span', {className: 'cell__text'}, h('b', null, o.numero != null ? `#${o.numero}` : tr('Order')), h('small', null, quandoMessaggio(o.creato_il, adesso))),
        o.evasione ? h(PillEvasione, {f: o.evasione}) : st && h(Pill, {tone: st.tono, dot: false}, st.testo),
        h('b', {className: 'chat-ordine__totale'}, soldi(o.totale, o.valuta))));
    })) : h('p', {className: 'chat-aiuto'}, tr('No orders yet.')),
    h('button', {type: 'button', className: 'btn btn--sm chat-scheda__scollega', onClick: () => scollega(nome)}, tr('Unlink')));
}

// Cliente del negozio con lo stesso indirizzo email del mittente: una proposta se è uno solo, l'elenco se sono di più.
// La conferma dice se il dominio del mittente è verificato: un indirizzo non verificato si può falsificare.
function PropostaEmail({idConversazione, indirizzo, verifica}) {
  const [esito, cambiaEsito] = useState({proposta: null, elenco: []});
  useEffect(() => {
    let valida = true;
    casella.cercaClienti(indirizzo).then(({righe}) => valida && cambiaEsito(clienteConEmail(righe, indirizzo)), () => {});
    return () => { valida = false; };
  }, [indirizzo]);
  if (!esito.elenco.length) return null;
  const collega = async cliente => {
    const nome = nomeCliente(cliente);
    const si = await conferma({title: tr('Link this chat?'), ok: tr('Link'), body: riempi(tr('{verifica}. Link this chat to {nome} ({email})?'), {verifica: testoVerifica(verifica), nome, email: cliente.email.trim()})});
    if (si) casella.collega(idConversazione, cliente.id);
  };
  if (esito.proposta) {
    return h('div', {className: 'chat-proposta'},
      h('p', null, riempi(tr('This email address belongs to {nome}'), {nome: nomeCliente(esito.proposta)})),
      h('button', {type: 'button', className: 'btn btn--sm btn--primary', onClick: () => collega(esito.proposta)}, h(Icona, {name: 'user', size: 'sm'}), tr('Link')));
  }
  return h('div', {className: 'chat-proposta'},
    h('p', null, riempi(tr('{n} customers use this email address: link the right one.'), {n: esito.elenco.length})),
    h('ul', {className: 'chat-cerca__righe'}, esito.elenco.map(c => h('li', {key: c.id},
      h('span', {className: 'cell__text'}, h('b', null, nomeCliente(c)), h('small', null, [c.telefono, c.citta].filter(Boolean).join(' · ') || c.email)),
      h('button', {type: 'button', className: 'btn btn--sm', onClick: () => collega(c)}, tr('Link'))))));
}

function apriCollega(idConversazione, contatto, canale) {
  apriFinestra({title: tr('Link to a customer'), body: chiudi => h(CercaCliente, {idConversazione, contatto, canale, chiudi})});
}

// Il nome del contatto lo sceglie chi scrive (su Telegram chiunque può chiamarsi come una cliente vera): la ricerca parte
// vuota, il nome è solo un suggerimento, e la conferma chiede dettagli che solo quella cliente conosce.
function CercaCliente({idConversazione, contatto, canale, chiudi}) {
  const [q, cambiaQ] = useState('');
  const [esito, cambiaEsito] = useState({righe: [], conteggio: 0, errore: null, cerca: false});
  useEffect(() => {
    if (!q.trim()) { cambiaEsito({righe: [], conteggio: 0, errore: null, cerca: false}); return undefined; }
    let valida = true;
    cambiaEsito(e => ({...e, cerca: true}));
    const attesa = setTimeout(() => casella.cercaClienti(q).then(
      ({righe, conteggio}) => valida && cambiaEsito({righe, conteggio, errore: null, cerca: false}),
      errore => valida && cambiaEsito({righe: [], conteggio: 0, errore: testoErrore(errore), cerca: false})), 300);
    return () => { valida = false; clearTimeout(attesa); };
  }, [q]);
  const scegli = async cliente => {
    const nome = nomeCliente(cliente);
    const si = await conferma({
      title: tr('Link this chat?'),
      body: riempi(cliente.email
        ? tr('«{contatto}» is the name this person set on {canale}: it does not prove who they are. Link to {nome} ({email}) only if they gave you details that only this customer knows, like their email or an order number.')
        : tr('«{contatto}» is the name this person set on {canale}: it does not prove who they are. Link to {nome} only if they gave you details that only this customer knows, like their email or an order number.'),
      {contatto, canale: canale || tr('the channel'), nome, email: cliente.email}),
      ok: tr('Link'),
    });
    if (si && await casella.collega(idConversazione, cliente.id)) chiudi();
  };
  return h('div', {className: 'chat-cerca'},
    h(Ricerca, {value: q, onChange: v => cambiaQ(v.slice(0, 120)), placeholder: tr('Email, phone or name the customer gave you')}),
    // Senza nome vero il contatto è «Customer» (nomeContatto), nella lingua del pannello: niente proposta di ricerca.
    !q.trim() && !['Customer', tr('Customer')].includes(contatto) && h('div', {className: 'chips'},
      h('button', {type: 'button', className: 'chip', onClick: () => cambiaQ(contatto.slice(0, 120))}, riempi(tr('Search «{contatto}»'), {contatto}))),
    esito.errore && h('p', {className: 'chat-avviso', role: 'alert'}, esito.errore),
    esito.conteggio > esito.righe.length && h('p', {className: 'chat-aiuto'}, riempi(tr('{n} of {totale} customers: type more to narrow the search.'), {n: esito.righe.length, totale: esito.conteggio})),
    esito.righe.length > 0 && h('ul', {className: 'chat-cerca__righe'}, esito.righe.map(c => h('li', {key: c.id},
      h('span', {className: 'cell'}, h(Avatar, {name: nomeCliente(c)}),
        h('span', {className: 'cell__text'}, h('b', null, nomeCliente(c)), h('small', null, [c.email, c.telefono, c.citta].filter(Boolean).join(' · ')))),
      h('button', {type: 'button', className: 'btn btn--sm', onClick: () => scegli(c)}, tr('Link'))))),
    !esito.cerca && q.trim() && !esito.righe.length && !esito.errore && h('p', {className: 'chat-aiuto'}, tr('No customers match.')));
}

function apriRapide() {
  casella.caricaRapide();
  apriFinestra({title: tr('Quick replies'), sub: tr('Short answers you insert above the reply box. They are never sent on their own.'), body: () => h(GestisciRapide)});
}

function GestisciRapide() {
  const s = usaCasella();
  const vuoto = {id: null, titolo: '', testo: ''};
  const [modulo, cambiaModulo] = useState(vuoto);
  const [salva, cambiaSalva] = useState(false);
  const invia = async e => {
    e.preventDefault();
    cambiaSalva(true);
    const ok = await casella.salvaRapida(modulo);
    cambiaSalva(false);
    if (ok) cambiaModulo(vuoto);
  };
  const elimina = async r => {
    const si = await conferma({title: tr('Delete this quick reply?'), body: riempi(tr('«{titolo}» will no longer appear above the reply box.'), {titolo: r.titolo}), ok: tr('Delete'), danger: true});
    if (si) casella.eliminaRapida(r.id);
  };
  return h('div', {className: 'chat-rapide-gestione'},
    s.rapide.errore && h('p', {className: 'chat-avviso', role: 'alert'}, s.rapide.errore),
    s.rapide.righe.length ? h('ul', {className: 'chat-rapide-elenco'}, s.rapide.righe.map(r => h('li', {key: r.id},
      h('span', {className: 'cell__text'}, h('b', null, r.titolo), h('small', null, r.testo)),
      h('span', {className: 'chat-rapide-elenco__azioni'},
        h('button', {type: 'button', className: 'btn btn--sm', onClick: () => cambiaModulo({id: r.id, titolo: r.titolo, testo: r.testo})}, tr('Edit')),
        h('button', {type: 'button', className: 'btn btn--sm', onClick: () => elimina(r)}, tr('Delete'))))))
      : h('p', {className: 'chat-aiuto'}, tr('No quick replies yet.')),
    h('form', {className: 'chat-rapide-modulo', onSubmit: invia},
      h('label', {className: 'field'}, h('span', null, modulo.id ? tr('Title (editing)') : tr('Title')),
        h('input', {className: 'input chat-input', value: modulo.titolo, maxLength: 60, required: true, onChange: e => cambiaModulo({...modulo, titolo: e.target.value})})),
      h('label', {className: 'field'}, h('span', null, tr('Text')),
        h('textarea', {className: 'textarea chat-rapide-modulo__testo', value: modulo.testo, maxLength: 1000, required: true, rows: 3, onChange: e => cambiaModulo({...modulo, testo: e.target.value})})),
      h('div', {className: 'chat-rapide-modulo__piede'},
        modulo.id && h('button', {type: 'button', className: 'btn', onClick: () => cambiaModulo(vuoto)}, tr('Cancel')),
        h('button', {type: 'submit', className: 'btn btn--primary', disabled: salva}, modulo.id ? tr('Save') : tr('Add')))));
}

export default function Chats(props) {
  return h(PaginaChats, props);
}
