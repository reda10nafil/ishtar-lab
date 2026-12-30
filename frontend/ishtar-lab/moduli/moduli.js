// Modalità «dati reali»: i moduli del pannello originale leggono e scrivono nel database Ishtar Lab tramite il ponte
// locale (/api/m/…). Le pagine restano quelle originali: qui si sostituiscono solo i dati e si traducono le azioni in
// chiamate alle API. In modalità «demo» il pannello mostra i dati dimostrativi del browser come prima.
import { wt as stato, it as cambia, F as avvisoKit } from '../assets/kit-BLRx7j0_.js';
import { MODALITA, FOTO_DEMO, copia, uguali, differenzeElenco, piano, chiaviPronte, NonSupportato, RIMANDA, cambiateIntanto, ribasa, conPasso, valoriDemo, disfaFalliti, testoSalvataggio, tipoErrore, eScrittura, elencoPulito, esitoDopo, campiCambiati } from './motore.mjs';
import { FINESTRA, diario, nuovoN, annuncia, ascolta, adottaOrfane, tutteLeAttese, controllaFinestre } from './attese.js';
import { diffPagina, daRegistrare, aggiornaVive, segnaPartita, dopoPasso, riconcilia, inAttesa, inConflitto, famiglia, scrive, daMostrare, confronta, adotta, traduci, idLibero, applicaAttesa, chiaveViva, nomeRiga, partitoAltro, VIAGGIO, coperta } from './attese.mjs';
import { sezioneAttese } from './attese-elenco.js';
import { Riparazioni } from './riparazioni.mjs';
import { modalitaDati, scritturaVietata } from './modalita.mjs';
import { tieniTasti, installaTastiera } from './finestre.js';
import { dalServer } from '../lingua/server.mjs';
import { sfasamento, riallineaDemo } from './demo-date.mjs';
import { fusoDi } from './impostazioni.mjs';
import { confermaEliminazione } from './recensioni.mjs';
import { fusoValido } from './fuso.mjs';
import { scorda } from './ordini.mjs';
import ADATTATORI from './elenco.mjs';
import { installaGuardie } from './guardie.js';
import { installaAzioniOrdine } from './azioni-ordine.js';
import { installaBoardOrdini } from './board-ordini.js';
import { installaBoardResi } from './board-resi.js';
import { installaClientiValore } from './clienti-valore.js';
import { installaRecensioni } from './recensioni.js';
import { installaFinanza } from './finanza.js';
import { installaFatture } from './fatture.js';
import { installaNavigazione } from './navigazione.js';
import { installaSuoni } from './suoni.js';
import { installaSelettoreLingua } from '../lingua/selettore.js';
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-board.mjs.
import { t } from '../lingua/lingua.mjs';

const ALIAS = 'ishtar:alias-id';

const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function api(path, method = 'GET', body) {
  if (scritturaVietata(path, method)) throw Error(t('In «Dati demo» niente si salva nel database: passa a «Dati reali».'));
  let r;
  try {
    r = await fetch(path, { method, headers: { 'X-Ishtar-Local': '1', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  } catch { throw Object.assign(Error(t('Server Ishtar Lab non raggiungibile')), { stato: 0 }); }
  // Risposta che si interrompe, o riuscita ma illeggibile: vale come nessuna risposta (0). La modifica può essere arrivata: dirla
  // rifiutata, o salvata, sarebbe falso (riverifica del 30/12/2026).
  const aMeta = () => Object.assign(Error(t('La risposta del server si è interrotta')), { stato: 0 });
  let testo;
  try { testo = await r.text(); } catch { throw aMeta(); }
  let dati = {};
  // Le pagine d'errore del ponte sono HTML: se ne tiene solo il messaggio.
  try { dati = testo ? JSON.parse(testo) : {}; } catch { if (r.ok) throw aMeta(); dati = { message: /<p>Message: ([^<]*)/.exec(testo)?.[1] || t('Errore {stato}', { stato: r.status }) }; }
  if (!r.ok) throw Object.assign(Error(dalServer(dati.message) || t('Richiesta non riuscita ({stato})', { stato: r.status })), { stato: r.status, dati });
  return dati;
}

const leggi = k => { try { return localStorage.getItem(k); } catch { return null; } };
// Alias scritti nel browser da tutte le finestre: [id del pannello, id del database, finestra, quando].
const aliasScritti = () => { try { return JSON.parse(leggi(ALIAS) || '[]').filter(Array.isArray); } catch { return []; } };
const scrivi = (k, v) => { try { localStorage.setItem(k, v); } catch { /* spazio del browser non disponibile */ } };

// Elenchi che esistono solo coi dati reali (adattatori con soloReale, es. gli ordini annullati del conto economico,
// T12 D14): non entrano nella copia della demo e in demo si tolgono dallo stato, anche se il browser li ha conservati
// da una sessione coi dati reali; altrimenti il denaro vero finirebbe nei conti della demo.
const SOLO_REALI = ADATTATORI.filter(a => a.soloReale).map(a => a.chiave);

// Coi dati reali ogni sostituzione di prodotti del kit si annota, anche quando la chiede il catalogo (riparazioni.mjs).
const riparazioni = new Riparazioni(), riparaKit = window.IshtarRepairRefs;
if (riparaKit) window.IshtarRepairRefs = s => (s === stato && modalitaDati() === 'reale' ? riparazioni.ripara(s, riparaKit) : riparaKit(s));

class ModuliReali {
  constructor() {
    this.server = new Map();   // chiave → ultima copia letta dal server (forma del pannello)
    this.reali = new Set();    // chiavi attualmente sostituite dai dati del database
    this.applicando = false;
    this.inCorso = null;
    this.errore = '';
    // Ticket 07: ora dell'ultima lettura riuscita di ogni elenco (i riquadri dicono «aggiornato alle…»), elenchi già reali
    // la cui ultima lettura non è riuscita, letture da ripetere finché riescono, e la copia degli elenchi mai letti (server
    // spento all'avvio) per accorgersi se una pagina li cambia: quelle modifiche non si possono salvare e lo si dice.
    this.lettoAlle = new Map();
    this.nonAggiornati = new Set();
    this.daRileggere = new Set();
    this.tentativi = 0;
    this.ombre = new Map();
    this.avvisatiOmbra = new Set();
    // S02 dei salvataggi: com'era all'apertura ogni elenco non ancora letto (JSON), per riconoscere ciò che il titolare cambia
    // mentre la prima lettura è in corso; le letture numerate, e per ogni elenco il numero dell'ultima applicata o dell'ultima
    // scrittura (una lettura partita prima non si applica più: carica).
    // I passi confermati che la rilettura non ha ancora riportato (`arrivati`: copia del server con quei passi) e le creazioni
    // appena non riuscite ancora nella pagina (`fallite`: «elenco:id» → chiave della modifica in attesa) servono al diario.
    this.basi = new Map();
    this.arrivati = new Map();
    this.fallite = new Map();
    this.orologio = 0;
    this.versioni = new Map();
    // S01b dei salvataggi (UX-03): giri di salvataggio numerati, con gli elenchi toccati e per ognuno l'esito (passi arrivati,
    // scritture partite) e gli errori del giro. Le frasi di successo delle pagine li leggono con confermato() (esiti.mjs).
    this.giri = 0;
    this.esitiGiri = [];
    // S02 dei salvataggi (UX-10): elenchi salvati da un'altra finestra, da rileggere qui; modifiche in attesa prese
    // all'apertura da finestre chiuse, da dire con un avviso quando tutti gli elenchi sono letti (attese.js, attese.mjs).
    this.daRileggereAltrove = new Set();
    this.prese = new Map(); // chiave → quando
    this.viaggi = new Set();
    // «Invia» di una modifica in attesa: gli invii in corso per chiave, e chi ascolta gli avvisi degli adattatori mentre partono.
    this.invii = new Map();
    this.detti = 0; // avvisi dati dagli adattatori, per confermato()
    this.ascolti = new Set();
    this.daAvvisare = 0;
    this.inApertura = false;
  }
  get adattatori() { return ADATTATORI; }
  get modalita() { return modalitaDati(); }

  // Un elenco come sta nella pagina, coi prodotti veri al posto di quelli messi dal kit. Ogni confronto con la copia del server,
  // ogni invio e ogni ripristino usano questo; nella pagina i valori entrano da posa().
  pagina(k) { return riparazioni.vera(k, stato[k]); }
  vista(chiavi) { return Object.fromEntries(chiavi.map(k => [k, this.pagina(k)])); }
  posa(s, valori) {
    for (const [k, v] of Object.entries(valori)) { s[k] = copia(v); riparazioni.dimentica(k); }
    window.IshtarRepairRefs?.(s);
  }

  avviso(testo, errore = false) { setTimeout(() => avvisoKit(testo, errore ? { warn: true } : {}), 0); }

  // Copia dei dati dimostrativi prima di sostituirli: serve per tornare alla demo. Ogni elenco entra nella copia la
  // prima volta che diventa reale (prima di quel momento lo stato contiene ancora i suoi dati demo); poi non cambia più.
  salvaDemo(chiavi) {
    let foto = {};
    try { foto = JSON.parse(leggi(FOTO_DEMO) || '{}'); } catch { foto = {}; }
    let aggiunte = 0;
    for (const k of chiavi) if (!SOLO_REALI.includes(k) && foto[k] === undefined && stato[k] !== undefined && !this.reali.has(k)) { foto[k] = copia(stato[k]); aggiunte++; }
    if (aggiunte) scrivi(FOTO_DEMO, JSON.stringify(foto));
  }

  togliSoloReali() {
    if (SOLO_REALI.some(k => stato[k] !== undefined)) cambia(s => { for (const k of SOLO_REALI) delete s[k]; });
    let foto = {};
    try { foto = JSON.parse(leggi(FOTO_DEMO) || '{}'); } catch { return; }
    if (SOLO_REALI.some(k => k in foto)) { for (const k of SOLO_REALI) delete foto[k]; scrivi(FOTO_DEMO, JSON.stringify(foto)); }
  }

  // Date della demo in pari con il suo orologio (demo-date.mjs): una volta sola, sui dati salvati prima di questa correzione.
  raddrizzaDemo() {
    let foto = {};
    try { foto = JSON.parse(leggi(FOTO_DEMO) || '{}'); } catch { return; }
    if (!sfasamento(foto)) return;
    this.applica(riallineaDemo(Object.fromEntries(Object.keys(foto).filter(k => stato[k] !== undefined).map(k => [k, copia(stato[k])])), foto));
    scrivi(FOTO_DEMO, JSON.stringify(riallineaDemo(foto)));
  }

  // Dati del server nello stato del pannello. Un record creato da una pagina conserva nel pannello l'id provvisorio che
  // la pagina gli ha dato (le schede aperte lo tengono in memoria): l'alias lo lega all'id del database, che si usa
  // soltanto nelle chiamate alle API. Sempre in un passo solo: i valori si calcolano e si mettono senza attese in mezzo.
  applica(valori) {
    this.applicando = true;
    try { cambia(s => this.posa(s, valori)); } finally { this.applicando = false; }
    // I dati del server nella pagina non passano da cambiato(): le modifiche vive si rimettono in pari qui.
    this.aggiornaDiario();
  }

  // La scheda di un record che sta per uscire dalla pagina (creazione non riuscita) si chiude prima, tornando all'elenco, e
  // le si lascia il tempo di smontarsi. Prima lo faceva applica(), rimandando di 60 ms i valori appena letti: il giro dopo
  // partiva in quel vuoto, confrontava la pagina vecchia con la copia nuova del server, rimandava la creazione ed eliminava i
  // clienti e gli ordini arrivati intanto dal sito (S02 dei salvataggi, revisione del 27/12/2026). Vero se ha aspettato.
  async lasciaSchede(ids) {
    const nome = p => { try { return decodeURIComponent(p.split('?')[0]); } catch { return p; } };
    const parti = location.hash.split('/'), i = parti.findIndex(p => p && ids.includes(nome(p)));
    if (i < 1) return false;
    const prima = location.href;
    history.replaceState(history.state, '', parti.slice(0, i).join('/'));
    window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL: prima, newURL: location.href }));
    await new Promise(r => setTimeout(r, 60));
    return true;
  }

  // S02 dei salvataggi (UX-10, consulente 27/12/2026): le modifiche vive (differenze fra la copia del server, o del browser
  // per gli elenchi mai letti, e la pagina) nel diario di questa finestra, su questo computer. Dopo ogni cambio della pagina
  // (raggruppate per giro del ciclo degli eventi: aggiornaDiarioPresto), dopo ogni lettura e alla fine di ogni giro (applica).
  aggiornaDiario() {
    if (this.modalita !== 'reale') return Promise.resolve();
    const d = diffPagina({ adattatori: ADATTATORI, server: new Map([...this.server, ...this.arrivati]), ombre: this.basi, stato: this.vista(ADATTATORI.map(a => a.chiave)) });
    return this.registra(aggiornaVive(diario.registri, d, { finestra: FINESTRA, ora: Date.now(), pagina: location.hash, fallite: this.fallite }));
  }

  // Ogni record porta con sé gli id del database dei record creati da questa finestra che cita: chi lo prenderà dopo una
  // chiusura non li conosce (prendiUna).
  registra({ metti = [], togli = [] }) { return diario.scrivi({ metti: metti.map(r => this.conAlias(r)), togli }); }
  conAlias({ alias, ...r }) {
    const testo = this.alias.size ? JSON.stringify([r.id, r.prima, r.dopo, r.inviato]) : '';
    const suoi = testo ? [...this.alias].filter(([l]) => testo.includes(JSON.stringify(l))) : [];
    return suoi.length ? { ...r, alias: suoi } : r;
  }

  aggiornaDiarioPresto() {
    if (this.diarioInArrivo) return;
    this.diarioInArrivo = true;
    queueMicrotask(() => { this.diarioInArrivo = false; this.aggiornaDiario(); });
  }

  // Prima di mettere nella pagina i dati appena letti: le modifiche vive degli elenchi letti per la prima volta (fatte su dati
  // vecchi, mentre il server rispondeva o era spento) e quelle delle righe che il database non ha più (ribasa, `caduti`)
  // diventano in attesa. La pagina mostrerà i valori del database; la modifica resta nell'elenco di «Origine dei dati».
  parcheggia(primaVolta, caduti) {
    const metti = [], togli = [], ora = Date.now();
    for (const r of diario.registri.values()) {
      if (famiglia(r) !== 'viva' || r.finestra !== FINESTRA || r.stato === 'partita') continue;
      if (primaVolta.includes(r.elenco)) metti.push(inAttesa(r, { finestra: FINESTRA, n: nuovoN(), ora }));
      else if (r.operazione === 'aggiorna' && caduti.some(([k, ids]) => k === r.elenco && ids.includes(String(r.id)))) {
        metti.push(inAttesa(r, { finestra: FINESTRA, n: nuovoN(), ora, stato: 'in-conflitto', errore: { tipo: 'sparita', messaggio: '', stato: null } }));
      } else continue;
      togli.push(r.chiave);
    }
    // La pagina passa ai valori del database: si dice dove sono finite le modifiche (statoLetture → avvisaAttese).
    this.daAvvisare += metti.length;
    return this.registra({ metti, togli });
  }

  // Dopo una lettura riuscita: le modifiche in attesa che il database ha già escono, quelle che non si possono più inviare
  // così come sono diventano «in conflitto» (attese.mjs, riconcilia).
  // Una modifica presa da una finestra chiusa (`prese`) si confronta solo con una lettura partita dopo la sua ultima scrittura:
  // quella finestra può aver salvato un altro valore a lettura già partita, e la nota rimessa com'era sembrerebbe arrivata
  // (sparita in silenzio, riverifica del 30/12/2026). Finché non c'è, l'elenco si rilegge.
  riconciliaLetti(chiavi, lettaDa = Infinity) {
    const metti = [], togli = [], ora = Date.now();
    const vecchia = r => (this.prese.get(r.chiave)?.scritta ?? -1) >= lettaDa;
    const inViaggio = r => this.inViaggio(r, ora);
    for (const k of chiavi) {
      const a = ADATTATORI.find(x => x.chiave === k);
      if (!a || !this.server.has(k)) continue;
      const r = riconcilia(diario.registri, { finestra: FINESTRA, elenco: k, righe: this.server.get(k), tipo: a.tipo, derivati: a.derivati, aVoci: a.aVoci, ora, vecchia, inViaggio });
      metti.push(...r.metti); togli.push(...r.togli);
      if (r.rimandate.length) this.rileggiAltrove([k]);
      if (r.viaggi.length) this.rileggiDopoViaggio(k);
    }
    return this.registra({ metti, togli });
  }

  // Modifica presa da una finestra chiusa mentre una sua richiesta, con un altro valore, era in volo: per un minuto può ancora
  // arrivare, e una lettura che trova già il valore voluto non basta a dirla salvata (attese.mjs, partitoAltro). Passato il minuto
  // si rilegge l'elenco.
  rileggiDopoViaggio(k) {
    if (this.viaggi.has(k)) return;
    this.viaggi.add(k);
    setTimeout(() => { this.viaggi.delete(k); this.rileggiAltrove([k]); }, VIAGGIO + 1000);
  }
  inViaggio(r, ora = Date.now()) { return this.prese.has(r.chiave) && ora - this.prese.get(r.chiave).alle < VIAGGIO && partitoAltro(r); }

  // Modifiche in attesa di finestre chiuse: all'apertura (insieme alla prima lettura, così si vedono anche a server lento o
  // spento), quando un'altra finestra dice che si chiude e ogni 30 secondi (una finestra bloccata non lo dice). Si
  // confrontano col database solo dopo una lettura fresca dei loro elenchi: la copia di questa finestra può essere vecchia, e
  // una modifica che sembra già arrivata uscirebbe dall'elenco senza esserlo.
  async prendiOrfane() {
    if (this.modalita !== 'reale') return;
    let prese = [];
    // Un disco lentissimo può confermare dopo che si è rinunciato: quelle modifiche si confrontano e si dicono allora.
    try { prese = await adottaOrfane('moduli', r => this.prendiUna(r), tardi => this.dopoPresa(tardi)); } catch (e) { diario.errore(e); return; }
    await this.dopoPresa(prese);
  }
  async dopoPresa(prese) {
    const elenchi = ADATTATORI.filter(a => this.reali.has(a.chiave) && prese.some(r => r.elenco === a.chiave));
    if (elenchi.length) await this.rileggi(elenchi);
    const n = prese.filter(r => diario.registri.has(r.chiave)).length;
    if (this.inApertura) this.daAvvisare += n;
    else if (n) this.avvisaDopo(() => (n === 1 ? t('1 modifica in attesa arrivata da una finestra chiusa: la trovi in «Origine dei dati».') : t('{n} modifiche in attesa arrivate da una finestra chiusa: le trovi in «Origine dei dati».', { n })));
  }

  // Una modifica di una finestra chiusa, con gli id come li chiama questa: quelli provvisori di quella finestra diventano
  // quelli del database (li portava il record; quelli nati un attimo prima del crash sono nel browser) e poi quelli di qui.
  prendiUna(r) {
    const scritti = aliasScritti(), creazione = r.operazione === 'crea';
    const suoi = new Map([...scritti.filter(x => x[2] === r.finestra), ...(r.alias ?? [])].map(([l, d]) => [l, d]));
    const miei = new Map([...this.alias].map(([l, d]) => [d, l]));
    let nuovo = adotta(r, FINESTRA, nuovoN());
    // Creazione in volo alla chiusura, ma il database aveva già risposto col suo id: è arrivata. Resta in attesa solo ciò che
    // il titolare ci aveva scritto dopo.
    const nata = creazione && r.stato === 'partita' && scritti.some(x => x[0] === String(r.id) && x[2] === r.finestra && x[3] >= (r.creata ?? 0));
    if (nata) {
      if (uguali(r.dopo, r.inviato)) return false;
      nuovo = { ...nuovo, operazione: 'aggiorna', prima: r.inviato, campi: campiCambiati(r.inviato ?? {}, r.dopo ?? {}), stato: 'non-inviata', errore: null };
      delete nuovo.inviato;
    }
    // `scritta`: l'ultima scrittura della finestra chiusa, mai nel futuro (l'orologio del computer può tornare indietro). Non si rilegge dal
    // record: dopo un «Invia» non riuscito l'ha scritto questa finestra, e la rilettura buona passava per vecchia.
    this.prese.set(nuovo.chiave, { alle: Date.now(), scritta: Math.min(r.aggiornata ?? r.creata ?? 0, Date.now()) });
    return this.conAlias(traduci(nuovo, id => { if (creazione && !nata && id === String(r.id)) return id; const d = suoi.get(id) ?? id; return miei.get(d) ?? d; }));
  }

  // All'apertura l'avviso aspetta la prima lettura e la ripresa delle finestre chiuse; mai sopra quello delle letture non
  // riuscite, che dice già che cosa non va.
  avvisaAttese() {
    if (this.inApertura || !this.daAvvisare || this.errore) return;
    this.daAvvisare = 0;
    this.avvisaDopo(() => {
      const n = daMostrare(diario.registri, FINESTRA).length;
      return n === 1 ? t('1 modifica in attesa: la trovi in «Origine dei dati».') : n ? t('{n} modifiche in attesa: le trovi in «Origine dei dati».', { n }) : '';
    });
  }

  // Ogni avviso del kit chiude il precedente: questi e quello del catalogo sui prodotti ripresi si aspettano a vicenda, il tempo di
  // leggerli (avvisoAlle, anche in catalogo.js). La frase si compone quando si dice.
  avvisaDopo(frase) {
    setTimeout(() => {
      const testo = frase();
      if (testo) { this.avvisoAlle = Date.now(); this.avviso(testo, true); }
    }, Math.max(0, (window.IshtarCatalog?.avvisoAlle ?? 0) + 4500 - Date.now()));
  }

  // Messaggi delle altre finestre (attese.js): un salvataggio fatto di là si rilegge qui; una finestra chiusa può avere
  // lasciato modifiche in attesa (il suo lucchetto cade quando la pagina è davvero chiusa: si guarda poco dopo).
  messaggio(m) {
    if (this.modalita !== 'reale') return;
    if (m.tipo === 'salvato') {
      this.rileggiAltrove(m.elenchi);
      if (m.scorte || m.catalogo) window.IshtarCatalog?.rileggiAltrove?.();
    } else if (m.tipo === 'chiusa') {
      // Anche una finestra ricaricata lo dice, e riprende da sola le sue modifiche appena riaperta: le altre aspettano 4 secondi.
      setTimeout(() => { this.prendiOrfane(); window.IshtarCatalog?.adottaCoda?.(); }, 4000);
    }
  }

  // Un'altra finestra ha salvato: questa rilegge quegli elenchi, così non riscrive al giro dopo i valori di prima (caso f
  // della prova `salvataggi`). Non entra in fermo(): le frasi di successo non la aspettano. La prima rilettura parte subito,
  // le successive al più ogni 2 secondi: di là si può salvare a ogni tasto, e l'ultima lettura viene comunque dopo l'ultimo
  // salvataggio. Durante l'apertura si tiene da parte: la prima lettura può essere partita prima di quel salvataggio.
  rileggiAltrove(chiavi = []) {
    for (const k of chiavi) this.daRileggereAltrove.add(k);
    if (this.timerAltrove || this.inApertura || !this.daRileggereAltrove.size) return;
    this.timerAltrove = setTimeout(async () => {
      this.timerAltrove = null; this.altroveAlle = Date.now();
      const giro = ADATTATORI.filter(a => this.daRileggereAltrove.has(a.chiave) && this.reali.has(a.chiave));
      this.daRileggereAltrove.clear();
      if (this.modalita !== 'reale' || !giro.length) return;
      try { await this.rileggi(giro); } catch { /* la prossima rilettura la riprende */ }
    }, Math.max(150, (this.altroveAlle ?? 0) + 2000 - Date.now()));
  }

  // «Invia» di una modifica in attesa (attese-elenco.js). Rilettura fresca di quell'elenco e confronto a tre vie
  // (attese.mjs, confronta): il database ha già il valore → esce; è cambiato → «in conflitto», e serve un secondo clic
  // («Invia lo stesso», forza) perché il primo non sovrascrive mai un valore cambiato; altrimenti la modifica torna nella
  // pagina (solo i suoi campi) e parte col giro normale del motore. Dopo la rilettura niente attese: il record si riguarda
  // adesso (intanto il titolare può aver salvato un valore più recente) e la pagina si cambia nello stesso passo.
  // Restituisce { esito, motivo, note }: se il passo non riesce la modifica è di nuovo in attesa, con la stessa chiave (dopoPasso);
  // `note`: ciò che gli adattatori hanno da dire (una fattura salvata ma non segnata inviata), che dietro la finestra non si legge.
  // Un solo invio alla volta per modifica: un secondo clic (finestra chiusa e riaperta, disco lento) riceve l'esito del primo.
  // Prima una vendita rifiutata tornava con la stessa chiave e il clic in fila la mandava ancora (riverifica del 30/12/2026).
  inviaAttesa(chiave, forza = false) {
    let invio = this.invii.get(chiave);
    if (!invio) this.invii.set(chiave, invio = this.inviaUna(chiave, forza).finally(() => this.invii.delete(chiave)));
    return invio;
  }
  async inviaUna(chiave, forza) {
    const chiesta = diario.registri.get(chiave), k = chiesta?.elenco, a = ADATTATORI.find(x => x.chiave === k);
    if (chiesta?.tipo !== 'moduli' || famiglia(chiesta) !== 'attesa') return { esito: 'assente' };
    if (this.modalita !== 'reale' || !a || !this.reali.has(k)) return { esito: 'non-letto' };
    const rigaDi = id => (a.tipo === 'oggetto' ? this.server.get(k) : (this.server.get(k) || []).find(x => String(x?.id) === String(id)));
    // «Invia lo stesso» vale contro il valore del database che la riga mostra adesso, non contro uno arrivato dopo.
    const vista = copia(rigaDi(chiesta.id));
    // Ciò che la pagina ha appena cambiato della stessa riga è più recente: parte prima (rileggi aspetta il motore fermo), poi si
    // riguarda. Senza, una nota riscritta mentre l'elenco si rileggeva era coperta da quella vecchia, senza un avviso.
    const daSalvare = () => chiesta.operazione !== 'crea' && diario.registri.has(chiaveViva(FINESTRA, k, String(chiesta.id)));
    for (let volte = 0; volte === 0 || daSalvare(); volte++) {
      if (volte === 5) return { esito: 'in-modifica' };
      let riletti = new Set();
      try { riletti = await this.rileggi([a]); } catch { /* come una lettura non riuscita */ }
      if (!riletti.has(k)) return { esito: 'non-letto' };
    }
    const r = diario.registri.get(chiave), riga = rigaDi(chiesta.id), ora = Date.now();
    // Uscita intanto: il database ha già il valore, oppure la pagina ha salvato un valore più recente (attese.mjs, sostituite).
    if (!r) return { esito: confronta(chiesta, riga, a) === 'arrivata' ? 'arrivata' : 'sostituita' };
    const esito = confronta(r, riga, a);
    // Vale anche se il database ha ancora il valore di partenza: la richiesta vecchia, arrivando per ultima, coprirebbe questa.
    if (esito !== 'sparita' && this.inViaggio(r, ora)) { this.rileggiDopoViaggio(k); return { esito: 'in-viaggio' }; }
    if (esito === 'arrivata') { this.registra({ togli: [chiave] }); return { esito }; }
    const accettato = forza && confronta({ ...r, prima: vista ?? r.prima }, riga, a) !== 'conflitto';
    if (esito === 'sparita' || (esito === 'conflitto' && !accettato)) {
      if (r.stato !== 'in-conflitto' || r.errore?.tipo !== esito) this.registra({ metti: [inConflitto(r, esito, ora)] });
      return { esito };
    }
    // Una creazione torna con un id che nessun altro usa: quello provvisorio può essere già di un altro record.
    const occupato = id => [...(this.pagina(k) || []), ...(this.server.get(k) || [])].some(x => String(x?.id) === id) || this.alias.has(id) || [...this.alias.values()].includes(id);
    const id = r.operazione === 'crea' ? idLibero(String(r.id), occupato) : r.id;
    const viva = { ...r, id, chiave: chiaveViva(FINESTRA, k, id), stato: 'mai-partita', prima: r.operazione === 'crea' ? null : copia(riga), dopo: r.dopo && id !== r.id ? { ...copia(r.dopo), id } : copia(r.dopo), baseLetta: true, errore: null, aggiornata: ora, daAttesa: chiave };
    delete viva.inviato; delete viva.primaDelConflitto;
    let nuovo;
    // Le voci della modifica si riconoscono dal suo valore di partenza e da ciò che era partito, non da quello che il database ha adesso.
    try { nuovo = applicaAttesa(this.pagina(k), { ...viva, prima: r.prima, inviato: r.inviato }, { tipo: a.tipo, aVoci: a.aVoci }); } catch { return { esito: 'in-modifica' }; }
    // Il valore vivo è la riga della pagina com'è adesso, coi campi della modifica sopra. Con la riga intera di allora, se intanto
    // era cambiato un altro campo, la modifica sembrava fatta ora (`quando`) e toglieva quelle più recenti (attese.mjs, sostituite).
    if (r.operazione === 'aggiorna') viva.dopo = copia(a.tipo === 'oggetto' ? nuovo : nuovo.find(x => String(x?.id) === String(id)));
    // La modifica torna viva (stessa scrittura che toglie quella in attesa: se la finestra si chiude adesso non si perde) e la
    // pagina la riceve come una modifica fatta a mano. Il clic su «Invia» vale come conferma per eliminare una recensione.
    this.registra({ metti: [viva], togli: [chiave] });
    if (k === 'reviews' && r.operazione === 'elimina') confermaEliminazione(id);
    const note = [], giroPrima = this.giri, pulito = this.confermato(k, true);
    this.ascolti.add(note);
    cambia(s => this.posa(s, { [k]: nuovo }));
    const riuscita = await pulito;
    this.ascolti.delete(note);
    if (k === 'reviews') confermaEliminazione(null);
    const tornata = diario.registri.get(chiave);
    if (tornata) return { esito: 'non-inviata', motivo: tornata.errore?.messaggio || '', tipo: tornata.errore?.tipo, note };
    // Nessuna scrittura partita (campi che stanno solo in questo browser, etichette che il database non registra): non è salvata.
    if (this.esitiGiri.find(g => g.n > giroPrima && g.elenchi.has(k))?.elenchi.get(k).scritture === 0) return { esito: 'solo-qui', note };
    if (riuscita || viva.operazione === 'crea' || confronta(viva, rigaDi(id), a) === 'arrivata') return { note, esito: 'inviata' };
    // Non riuscita, ma la stessa scelta è ancora nel diario, insieme a un'altra voce cambiata intanto: non l'ha sostituita nessuno.
    const ancora = diario.mie(FINESTRA).some(x => x.tipo === 'moduli' && coperta(x, { ...viva, aVoci: a.aVoci }));
    return { note, esito: ancora ? 'in-modifica' : 'sostituita' };
  }

  scartaAttesa(chiave) { return this.registra({ togli: [chiave] }); }

  // Per l'elenco in «Origine dei dati» (attese-elenco.js): il nome di un record citato da una modifica (cliente, prodotto, ordine,
  // rivenditore), com'è adesso nella pagina o nel database, e i campi di un elenco che non contano nel confronto.
  nomeDi(k, id) {
    const di = elenco => (Array.isArray(elenco) ? elenco : []).find(x => String(x?.id) === String(id));
    // Anche il record può essere ancora in attesa: il cliente nuovo di un ordine nuovo, tutti e due non salvati.
    const x = di(stato[k]) ?? di(this.server.get(k)) ?? [...diario.registri.values()].find(r => r.elenco === k && r.operazione === 'crea' && String(r.id) === String(id))?.dopo;
    return x ? nomeRiga(x) : null;
  }
  etichettaDi(k) { return ADATTATORI.find(a => a.chiave === k)?.etichetta; }
  regoleDi(k) { const a = ADATTATORI.find(a => a.chiave === k); return { derivati: a?.derivati ?? [], aVoci: a?.aVoci ?? [] }; }

  // Alias id pannello → id database, conservati nel browser: una scheda riaperta dopo un ricaricamento li ritrova. Ogni
  // finestra tiene i suoi e li aggiunge a quelli scritti dalle altre (prima li sovrascriveva: le modifiche in attesa di quei
  // record non ritrovavano più il loro).
  get alias() { return (this._alias ??= new Map(aliasScritti().map(([l, d]) => [l, d]))); }
  aggiungiAlias(locale, remoto) {
    if (!locale || !remoto || locale === remoto) return;
    const l = String(locale), d = String(remoto);
    this.alias.set(l, d);
    scrivi(ALIAS, JSON.stringify([...aliasScritti().filter(x => !(x[0] === l && x[2] === FINESTRA)), [l, d, FINESTRA, Date.now()]].slice(-500)));
  }
  verso(v, locale) {
    if (!this.alias.size) return v;
    // Verso il server solo i campi che portano un id: gli id provvisori degli ordini sono numeri, e una nota o un CAP uguali al numero
    // di una vendita («10121») arrivavano nel database come id dell'ordine (riverifica del 30/12/2026).
    if (!locale) return JSON.parse(JSON.stringify(v, (k, x) => (typeof x === 'string' && (k === 'id' || k.endsWith('_id')) && this.alias.get(x)) || x));
    let testo = JSON.stringify(v);
    for (const [l, r] of this.alias) testo = testo.split(JSON.stringify(r)).join(JSON.stringify(l));
    return JSON.parse(testo);
  }
  // API usata dagli adattatori per scrivere: id del pannello sostituiti con quelli del database in percorso e corpo.
  apiServer = (path, method, body) => {
    const [percorso, query] = path.split('?');
    const p = percorso.split('/').map(seg => { const d = decodeURIComponent(seg); return this.alias.has(d) ? encodeURIComponent(this.alias.get(d)) : seg; }).join('/');
    return api(p + (query !== undefined ? '?' + query : ''), method, body === undefined ? undefined : this.verso(body, false));
  };

  // Copia su disco (redx/backup/browser) di tutto ciò che il pannello salva nel browser: demo, preferenze, alias.
  async copiaBrowser() {
    const dati = { salvato: new Date().toISOString(), chiavi: {} };
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (/^(lumelle|ishtar):/.test(k)) dati.chiavi[k] = localStorage.getItem(k);
    }
    // S02 dei salvataggi: anche le modifiche in attesa di tutte le finestre (IndexedDB), così una copia su disco le conserva. Se il
    // disco non le dà, la copia si fa lo stesso ma lo dice.
    this.copiaSenzaAttese = false;
    try { dati.attese = await tutteLeAttese(); } catch { dati.attese = []; this.copiaSenzaAttese = true; }
    const esito = await api('/api/backup/stato-browser', 'POST', dati);
    scrivi('ishtar:ultima-copia-browser', String(Date.now()));
    return esito.salvato;
  }

  async avvia() {
    this.chip();
    // Una copia al giorno, in silenzio: protegge i dati dimostrativi e le preferenze del browser. Non dai browser guidati da un
    // programma (navigator.webdriver, le prove a schermo): ognuna ha un profilo vuoto e faceva la sua «copia del giorno» della
    // demo di partenza; il 26/12 un giro di prove aveva fatto uscire così tutte le copie dei giorni prima (S01a dei
    // salvataggi). Il pulsante «Salva copia dei dati del browser» resta, anche lì.
    if (!navigator.webdriver && Date.now() - Number(leggi('ishtar:ultima-copia-browser') || 0) > 864e5) this.copiaBrowser().catch(() => {});
    if (this.modalita !== 'reale') { this.togliSoloReali(); this.raddrizzaDemo(); this.controllaFuso(); return; }
    // S02: da adesso ogni modifica entra nel diario, anche prima che gli elenchi siano letti (basi). Insieme alla prima lettura
    // si prendono le modifiche lasciate da finestre chiuse (questa compresa, prima di un riavvio o di un crash) e si
    // ascoltano le altre finestre; poi un controllo ogni 30 secondi (attese.js).
    for (const a of ADATTATORI) if (scrive(a)) this.basi.set(a.chiave, JSON.stringify(this.pagina(a.chiave) ?? null));
    this.inApertura = true;
    ascolta(m => this.messaggio(m));
    const riprese = this.prendiOrfane();
    // Due volte: dopo un ricaricamento il lucchetto della pagina di prima può cadere un attimo dopo.
    try { await this.carica(ADATTATORI); await riprese; await this.prendiOrfane(); } finally { this.inApertura = false; }
    this.avvisaAttese();
    this.rileggiAltrove();
    controllaFinestre(() => { this.prendiOrfane(); window.IshtarCatalog?.adottaCoda?.(); });
  }

  // Fuso del negozio (ticket 07, UX-06). Il pannello conta giorni, settimane, mesi e ore nel fuso di Settings › Store, come
  // il server, non in quello del computer (moduli/fuso.mjs). index.html lo legge prima del primo disegno dall'ultima volta
  // (uno per i dati reali, uno per la demo), perché il kit fissa «oggi» quando parte. Se il negozio ne ha un altro (prima
  // visita, fuso cambiato qui o da un altro dispositivo) lo si ricorda e la pagina si riapre: coi dati reali solo dopo aver
  // finito di salvare e solo se il database l'ha accettato; nella demo quando il kit ha salvato lo stato nel browser.
  fusoDiverso() {
    const fuso = fusoDi(stato.settings);
    return fusoValido(fuso) && fuso !== globalThis.__ilFuso ? fuso : null;
  }

  controllaFuso(attesa = 0) {
    if (this.riaprendo || !this.fusoDiverso()) return;
    clearTimeout(this.timerFuso);
    this.timerFuso = setTimeout(() => { this.timerFuso = null; this.allineaFuso().catch(() => { /* resta il fuso di prima fino al prossimo ricaricamento */ }); }, attesa);
  }

  async allineaFuso() {
    const modo = this.modalita;
    if (this.riaprendo || (modo === 'reale' && !this.reali.has('settings'))) return;
    if (modo === 'reale') await this.salvaOra();
    const fuso = this.fusoDiverso();
    if (!fuso || this.modalita !== modo || (modo === 'reale' && !this.reali.has('settings'))) return;
    const chiave = `ishtar:fuso-${modo}`;
    scrivi(chiave, fuso);
    // Spazio del browser non scrivibile: riaprire non cambierebbe niente. Catalogo con modifiche in coda: vale dalla prossima apertura.
    if (leggi(chiave) !== fuso || (modo === 'reale' && await window.IshtarCatalog?.inAttesa?.())) return;
    // Mai due volte di seguito: se dopo la riapertura il fuso fosse ancora diverso, la pagina resta com'è.
    try {
      if (Date.now() - Number(sessionStorage.getItem('ishtar:fuso-riaperto') || 0) < 1e4) return;
      sessionStorage.setItem('ishtar:fuso-riaperto', String(Date.now()));
    } catch { return; }
    this.riaprendo = true;
    location.reload();
  }

  // Legge dal server gli elenchi indicati; un gruppo diventa reale solo quando tutti i suoi elenchi sono stati letti.
  // Un elenco che la pagina ha cambiato dopo la sua base non si copre con la lettura: diventa le righe del database con sopra
  // le sole modifiche della pagina (ribasa), che partono col giro dopo. La base è ciò che il giro ha inviato (`inviati`) o,
  // per chiunque altro, l'ultima copia del server: prima un elenco riletto perché ne era stato salvato un altro copriva ciò
  // che il titolare ci aveva appena scritto. Un elenco mai letto non ha base: le modifiche fatte intanto vanno in attesa.
  // `falliti`: id delle creazioni non riuscite, la cui scheda si chiude prima. `valido()`, per le letture chieste da fuori di
  // un giro (rileggi): se dopo le letture dice di no non si applica niente e si restituisce null.
  // Restituisce gli elenchi in pari col server: quelli applicati adesso e quelli che nel frattempo ha applicato una lettura
  // partita dopo questa. Una lettura partita prima della fine di una scrittura non si applica mai.
  async carica(adattatori, { falliti = [], inviati = new Map(), valido = () => true } = {}) {
    scorda();   // ordini, bozze e resi dividono le loro letture per 3 secondi (ordini.mjs): fra una lettura e l'altra mai
    const partenza = ++this.orologio, lettaDa = Date.now(), letti = new Map(), superate = new Set();
    const esiti = await Promise.allSettled(adattatori.map(async a => [a.chiave, this.verso(await a.carica(api), true)]));
    if (this.modalita !== 'reale') return new Set(); // passati alla demo mentre il server rispondeva
    if (!valido()) return null;
    esiti.forEach((e, i) => {
      if (e.status === 'fulfilled') letti.set(e.value[0], e.value[1]);
      else this.motivoLettura = e.reason?.message || t('Server Ishtar Lab non raggiungibile');
    });
    const daMettere = () => {
      for (const k of [...letti.keys()]) if ((this.versioni.get(k) ?? 0) > partenza) { letti.delete(k); superate.add(k); }
      const altri = [...this.reali].filter(k => superate.has(k) || !adattatori.some(a => a.chiave === k));
      const pronte = chiaviPronte(ADATTATORI, new Set([...letti.keys(), ...altri]));
      return [...letti.keys()].filter(k => pronte.has(k));
    };
    // Escono dalla pagina, e la loro scheda si chiude prima: le creazioni non riuscite, e quelle fatte su un elenco che si
    // legge adesso per la prima volta.
    const leggeOra = new Set(daMettere().filter(k => !this.reali.has(k)));
    const nuoveQui = [...diario.registri.values()].filter(r => famiglia(r) === 'viva' && r.finestra === FINESTRA && r.operazione === 'crea' && leggeOra.has(r.elenco)).map(r => r.id);
    if (await this.lasciaSchede([...falliti, ...nuoveQui])) {
      if (this.modalita !== 'reale') return new Set();
      if (!valido()) return null;
    }
    // Da qui in poi niente attese: ciò che si calcola sulla pagina entra nella pagina nello stesso passo.
    this.aggiornaDiario();
    const nuove = daMettere(), vista = this.vista(nuove), valori = {}, caduti = [], ora = Date.now();
    const basi = new Map(nuove.filter(k => this.reali.has(k)).map(k => [k, inviati.has(k) ? inviati.get(k) : this.server.get(k)]));
    const intanto = cambiateIntanto(nuove, basi, vista), primaVolta = nuove.filter(k => !this.reali.has(k));
    this.salvaDemo(nuove);
    for (const k of nuove) {
      if (intanto.has(k)) {
        const { tipo, aVoci } = ADATTATORI.find(a => a.chiave === k) ?? {};
        const r = ribasa(letti.get(k), basi.get(k), vista[k], { tipo, aVoci, prima: this.server.get(k) });
        valori[k] = r.valore;
        if (r.caduti.length) caduti.push([k, r.caduti]);
        this.ancora = true;
      } else valori[k] = letti.get(k);
    }
    // Le modifiche vive degli elenchi letti per la prima volta e delle righe cadute diventano in attesa prima che la pagina
    // riceva i valori del database (altrimenti aggiornaDiario le toglierebbe come tornate indietro).
    if (primaVolta.length || caduti.length) this.parcheggia(primaVolta, caduti);
    for (const k of nuove) {
      this.server.set(k, copia(letti.get(k)));
      this.arrivati.delete(k);
      this.versioni.set(k, partenza);
      this.reali.add(k);
      this.lettoAlle.set(k, ora);
      this.nonAggiornati.delete(k); this.ombre.delete(k); this.basi.delete(k); this.avvisatiOmbra.delete(k);
    }
    if (nuove.length) this.applica(valori);
    this.riconciliaLetti(nuove, lettaDa);
    // Letture non riuscite, o gruppo non completo: si ripetono finché riescono. Un elenco già reale resta coi valori letti
    // l'ultima volta; uno mai letto mostra i dati che il browser aveva salvato (forse reali di un'altra volta, forse demo).
    const mancati = adattatori.filter(a => !nuove.includes(a.chiave) && !superate.has(a.chiave));
    for (const { chiave: k } of mancati) {
      if (this.reali.has(k)) this.nonAggiornati.add(k);
      else if (!this.ombre.has(k)) {
        if (!this.basi.has(k)) this.basi.set(k, JSON.stringify(this.pagina(k) ?? null));
        this.ombre.set(k, this.basi.get(k));
      }
    }
    if (mancati.length) { this.rileggiPoi(mancati); this.controllaOmbre(); }
    else if (!this.daRileggere.size && !this.nonAggiornati.size && !this.ombre.size) this.tentativi = 0;
    if (nuove.includes('settings')) this.controllaFuso();
    this.statoLetture();
    // I testi disegnati dai bundle (il sottotitolo della coda nella Dashboard) cambiano solo con lo stato: dopo una lettura
    // fallita lo stato resta com'era, quindi si chiede un giro di disegno senza salvare niente (applica non fa partire invii).
    if (mancati.length && !nuove.length) this.applica({});
    if (mancati.length && !this.avvisato) { this.avvisato = true; this.avviso(this.errore, true); }
    return new Set([...nuove, ...superate]);
  }

  // Unica porta per le letture chieste da fuori di un giro di salvataggio (rilettura dopo un errore, altra finestra, «Invia»,
  // ripresa di una finestra chiusa, spese, ingrosso). Aspetta che il motore sia fermo; se mentre legge parte un giro butta la
  // lettura e la rifà. Se la pagina intanto è cambiata va bene: le sue modifiche restano sopra i valori letti e partono dopo.
  async rileggi(adattatori) {
    for (let i = 0; i < 5; i++) {
      await this.fermo();
      if (this.modalita !== 'reale') return new Set();
      const n = this.giri, riletti = await this.carica(adattatori, { valido: () => this.giri === n && !this.inCorso });
      if (!riletti) continue;
      if (this.ancora && !this.inCorso) { this.ancora = false; this.cambiato(); }
      return riletti;
    }
    this.rileggiPoi(adattatori);   // il titolare sta salvando senza sosta: più tardi
    return new Set();
  }

  // Origine dei dati per il chip e per i riquadri (ticket 07): quali elenchi non sono mai stati letti, quali non sono
  // aggiornati. Prima diceva «mostrano ancora i dati demo» anche per elenchi coi dati reali di prima.
  statoLetture() {
    const nome = a => a.etichetta || a.chiave;
    const mai = ADATTATORI.filter(a => !this.reali.has(a.chiave) && this.ombre.has(a.chiave)).map(nome);
    const vecchi = ADATTATORI.filter(a => this.nonAggiornati.has(a.chiave)).map(nome);
    const motivo = this.motivoLettura || t('Server Ishtar Lab non raggiungibile');
    this.errore = [
      mai.length ? t('Non letti dal database ({motivo}): {elenco}. Mostrano i dati salvati in questo browser, che possono essere vecchi: le modifiche fatte qui restano in attesa.', { motivo, elenco: mai.join(', ') }) : '',
      vecchi.length ? t('Non aggiornati ({motivo}): {elenco}. Mostrano gli ultimi valori letti dal database.', { motivo, elenco: vecchi.join(', ') }) : '',
    ].filter(Boolean).join(' ');
    this.chip();
    window.dispatchEvent(new CustomEvent('ishtar:letture'));
    this.avvisaAttese();
  }

  // Letture non riuscite: si ripetono finché riescono, dopo 5, 10, 20 e 40 secondi e poi ogni minuto (ticket 07). Le
  // scritture fallite invece non ripartono mai da sole. Se intanto la pagina ha cambiato un elenco, la sua modifica resta
  // e parte col salvataggio successivo, come durante un salvataggio (cambiateIntanto).
  rileggiPoi(adattatori) {
    for (const a of adattatori) this.daRileggere.add(a);
    if (this.timerRilettura) return;
    const attesa = Math.min(60000, 5000 * 2 ** this.tentativi);
    this.tentativi = Math.min(this.tentativi + 1, 4);
    this.timerRilettura = setTimeout(async () => {
      this.timerRilettura = null;
      const giro = [...this.daRileggere];
      this.daRileggere.clear();
      if (this.modalita !== 'reale' || !giro.length) return;
      try { await this.rileggi(giro); } catch { this.rileggiPoi(giro); }
    }, attesa);
  }

  // Una pagina ha cambiato lo stato: si inviano al server le differenze dei soli elenchi reali.
  cambiato() {
    if (this.applicando || this.modalita !== 'reale') return;
    // S02: la modifica entra subito nel diario di questa finestra (su questo computer), prima dei 300 ms dell'invio.
    this.aggiornaDiarioPresto();
    if (this.ombre.size) this.controllaOmbre();
    if (!this.reali.size) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { this.timer = null; this.invia(); }, 300);
  }

  // Un elenco mai letto (server spento all'avvio) cambiato da una pagina: la modifica non può arrivare al database, e la prima
  // lettura riuscita rimette i valori veri. Si dice subito, una volta per elenco (ticket 07): prima non si diceva niente. Dal
  // S02 resta fra quelle in attesa; non ci restano gli avvisi segnati come letti (fuoriDiario), e del registro delle attività
  // non si dice niente: quelle voci le scrive il server da solo.
  controllaOmbre() {
    clearTimeout(this.timerOmbre);
    this.timerOmbre = setTimeout(() => {
      for (const [k, prima] of this.ombre) {
        if (this.avvisatiOmbra.has(k) || JSON.stringify(this.pagina(k) ?? null) === prima) continue;
        this.avvisatiOmbra.add(k);
        const a = ADATTATORI.find(x => x.chiave === k), elenco = a?.etichetta || k;
        if (a?.nonScrive) continue;
        this.avviso(scrive(a) ? t('Non salvato ({elenco}): il database non è ancora stato letto perché il server non risponde. La modifica resta fra quelle in attesa, in «Origine dei dati»: quando il server torna la puoi inviare.', { elenco })
          : t('Non salvato ({elenco}): il database non è ancora stato letto perché il server non risponde. Riprova quando il server torna.', { elenco }), true);
      }
    }, 300);
  }

  async invia() {
    if (this.inCorso) { this.ancora = true; return; }
    const giro = { n: ++this.giri, toccati: new Set(), elenchi: new Map(), errori: false, finito: false };
    this.esitiGiri.push(giro);
    if (this.esitiGiri.length > 30) this.esitiGiri.shift();
    this.inCorso = (async () => {
      const toccati = [];
      const inviati = new Map();
      this.aggiornaDiario();
      for (const a of ADATTATORI) {
        if (!this.reali.has(a.chiave)) continue;
        const prima = this.server.get(a.chiave), dopo = copia(this.pagina(a.chiave));
        if (a.tipo === 'oggetto') {
          if (!uguali(prima, dopo)) { toccati.push([a, [{ tipo: 'aggiorna', prima, dopo }]]); inviati.set(a.chiave, dopo); }
          continue;
        }
        const passi = piano(differenzeElenco(prima, dopo));
        if (passi.length) { toccati.push([a, passi]); inviati.set(a.chiave, dopo); }
      }
      if (!toccati.length) return;
      for (const [a] of toccati) giro.toccati.add(a.chiave);
      const daRileggere = new Set(), falliti = [], esitiDi = new Map(), nuoveAttese = [];
      const contesto = { api: this.apiServer, stato, avviso: testo => { this.detti++; for (const note of this.ascolti) note.push(testo); this.avviso(testo); }, server: this.server, idServer: id => this.alias.get(String(id)) ?? id };
      for (const [a, passi] of toccati) {
        // Un elenco i cui passi sono tutti rimandati (RIMANDA) non si rilegge: la pagina tiene il valore che sta scrivendo.
        // Esito di ogni passo: true (arrivato), RIMANDA (resta nella pagina, non è nel database) o l'errore.
        // Ogni elenco ha la sua api, che conta le scritture partite (S01b): un passo arrivato senza scritture non è pulito.
        let rimandati = 0, scritture = 0;
        const esiti = [];
        const ctx = { ...contesto, api: (percorso, metodo, corpo) => { if (eScrittura(metodo)) scritture++; return this.apiServer(percorso, metodo, corpo); } };
        for (const p of passi) {
          // S02 (consulente, 27/12/2026): prima di ogni passo il record diventa «partita» ed è scritto sul disco prima che la
          // richiesta parta; dopo, il passo arrivato esce, quello non riuscito resta fra le modifiche in attesa (dopoPasso).
          // Fuori i passi che non sono decisioni da conservare (attese.mjs, daRegistrare).
          const nelDiario = daRegistrare(a, p, stato), id = a.tipo === 'oggetto' ? '' : String((p.dopo ?? p.prima)?.id);
          const daAttesa = !!diario.registri.get(chiaveViva(FINESTRA, a.chiave, id))?.daAttesa;
          if (nelDiario) await this.registra({ metti: [segnaPartita(diario.registri, { finestra: FINESTRA, adattatore: a, passo: p, ora: Date.now(), pagina: location.hash })] });
          let esito = true;
          const primaDi = scritture;
          try {
            // `nasce`: come nasce la riga sul server, per i campi che la creazione non porta (il saldo di una carta appena emessa, un
            // ordine portato avanti prima che la creazione arrivi). La riga in `inviati` è la stessa: il resto parte col giro dopo.
            // Un passo rimandato non è partito: la base della rilettura di quella riga resta quella del server.
            if (p.tipo === 'crea') { if (a.crea) { this.aggiungiAlias(p.dopo.id, await a.crea(p.dopo, ctx)); if (a.nasce) Object.assign(p.dopo, a.nasce(p.dopo)); } else throw new NonSupportato(t('Non si possono aggiungere {elenco} da qui nei dati reali.', { elenco: a.etichetta || a.chiave })); }
            else if (p.tipo === 'aggiorna') { if (!a.aggiorna) throw new NonSupportato(t('Modifica di {elenco} non disponibile nei dati reali.', { elenco: a.etichetta || a.chiave })); if (await a.aggiorna(p.prima, p.dopo, ctx) === RIMANDA) { if (daAttesa) throw new NonSupportato(t('Manca un valore obbligatorio.')); rimandati++; esito = RIMANDA; const v = inviati.get(a.chiave); if (Array.isArray(v)) v[v.indexOf(p.dopo)] = copia(p.prima); } }
            else if (p.tipo === 'elimina') { if (a.elimina) await a.elimina(p.prima, ctx); else throw new NonSupportato(t('Eliminazione di {elenco} non disponibile nei dati reali.', { elenco: a.etichetta || a.chiave })); }
            // «Invia» di un valore che l'adattatore accetta senza scriverlo (la città di un cliente): non è salvato, e una modifica già in
            // attesa non esce mai perché il pannello non la può salvare. I campi che stanno solo in questo browser invece sono a posto.
            if (daAttesa && !a.nelBrowser && p.tipo === 'aggiorna' && scritture === primaDi) throw new NonSupportato(t('Il database non ha salvato niente: questo valore da qui non si può cambiare.'));
          } catch (e) {
            if (p.tipo === 'crea') falliti.push(String(p.dopo.id));
            esito = e ?? Error(t('errore sconosciuto'));
          }
          esiti.push(esito);
          if (esito === true) this.arrivati.set(a.chiave, conPasso(this.arrivati.get(a.chiave) ?? this.server.get(a.chiave), p, { tipo: a.tipo }));
          if (nelDiario) {
            const r = dopoPasso(diario.registri, { finestra: FINESTRA, adattatore: a, passo: p, esito, attuale: this.pagina(a.chiave), ora: Date.now(), n: nuovoN() });
            if (r.attesa) { nuoveAttese.push([a.chiave, r.attesa, r.metti.find(x => x.chiave === r.attesa)]); if (p.tipo === 'crea') this.fallite.set(`${a.chiave}:${id}`, r.attesa); }
            this.registra(r);
          }
        }
        esitiDi.set(a.chiave, { a, passi, esiti, scritture });
        giro.elenchi.set(a.chiave, { pulito: elencoPulito(esiti, scritture), scritture });
        if (esiti.some(x => x !== true && x !== RIMANDA)) giro.errori = true;
        if (rimandati === passi.length) continue;
        daRileggere.add(a);
        for (const nome of a.rileggi || []) { const d = ADATTATORI.find(x => x.chiave === nome); if (d && this.reali.has(nome)) daRileggere.add(d); }
      }
      // Una lettura di questi elenchi partita prima di adesso può avere i valori di prima delle scritture: non si applica più.
      for (const a of daRileggere) this.versioni.set(a.chiave, ++this.orologio);
      // Le altre finestre aperte rileggono gli elenchi arrivati al database (rileggiAltrove), così non riscrivono i valori di
      // prima. Un giro senza scritture (campi che restano nel browser) non lo dice: farebbe rileggere le finestre a vicenda.
      const salvati = [...esitiDi.values()].filter(e => e.scritture > 0 && e.esiti.some(x => x === true)).map(e => e.a);
      if (salvati.length) annuncia({ tipo: 'salvato', elenchi: [...new Set(salvati.flatMap(a => [a.chiave, ...(a.rileggi || [])]))], scorte: salvati.some(a => a.scorte) });
      if (!daRileggere.size) return;
      const riletti = await this.carica([...daRileggere], { falliti, inviati });
      // Rilettura non riuscita (server spento, ticket 07): la copia del server diventa ciò che è arrivato davvero, così ciò
      // che è salvato non riparte, e nel pannello si disfano le scritture fallite, così niente sembra salvato senza esserlo.
      // Prima la copia del server diventava lo stato attuale, scritture fallite comprese: sparivano senza essere salvate.
      // La rilettura si ripete finché riesce (carica → rileggiPoi).
      this.aggiornaDiario();
      const torna = {};
      for (const a of daRileggere) {
        const k = a.chiave, e = esitiDi.get(k);
        if (!e || !this.reali.has(k) || riletti.has(k)) continue;
        const opzioni = { tipo: a.tipo, prima: this.server.get(k) };
        this.server.set(k, disfaFalliti(inviati.get(k), e.passi, e.esiti.map(x => x === true), opzioni));
        this.arrivati.delete(k);
        if (e.esiti.every(x => x === true || x === RIMANDA)) continue;
        torna[k] = disfaFalliti(copia(this.pagina(k)), e.passi, e.esiti.map(x => x === true || x === RIMANDA), opzioni);
      }
      this.fallite.clear();
      if (Object.keys(torna).length) this.applica(torna);
      // Un avviso per elenco con scritture fallite, scritto dopo la rilettura: dice quante sono arrivate, perché le altre
      // no e che cosa mostra adesso il pannello (prima diceva «Ripristinati i valori del database» anche senza rileggere).
      // S02: l'avviso dice anche quante modifiche restano davvero fra quelle in attesa dopo la rilettura (con la risposta persa
      // il database ha già il valore e la modifica esce: niente frase).
      for (const { a, esiti } of esitiDi.values()) {
        const errori = esiti.filter(x => x !== true && x !== RIMANDA), elenco = a.etichetta || a.chiave, riletto = riletti.has(a.chiave);
        if (!errori.length) continue;
        const sue = nuoveAttese.filter(([k]) => k === a.chiave), resta = sue.filter(([, c]) => diario.registri.has(c)).length;
        // Risposte perse, e la rilettura trova tutto nel database: è salvato, e dirlo «non salvato» sarebbe falso.
        const righe = this.server.get(a.chiave), riga = id => (a.tipo === 'oggetto' ? righe : righe.find(x => String(x?.id) === String(id)));
        if (riletto && sue.length === errori.length && errori.every(e => tipoErrore(e) === 'rete') && sue.every(([, , x]) => confronta(x, riga(x.id), a) === 'arrivata')) {
          this.avviso(t('Il server non ha risposto, ma la modifica è già nel database ({elenco}).', { elenco }));
          annuncia({ tipo: 'salvato', elenchi: [a.chiave, ...(a.rileggi || [])], scorte: !!a.scorte });
        } else this.avviso(testoSalvataggio({ elenco, totale: esiti.length, errori, riletto, resta }), true);
      }
      // Ordini, cassa e resi cambiano le scorte sul server: il catalogo si rilegge.
      // A coda vuota, e se non riesce riprova da solo (catalogo.js, rileggiAltrove).
      if ([...daRileggere].some(a => a.scorte)) window.IshtarCatalog?.rileggiAltrove?.();
    })();
    try { await this.inCorso; } finally {
      giro.finito = true;
      this.inCorso = null;
      this.fallite.clear();
      if (this.ancora) { this.ancora = false; this.invia(); }
    }
  }

  // Salvataggio immediato, per i pulsanti che devono dire l'esito (azioni-ordine.js): attende il giro già in corso, poi
  // invia le differenze. Gli errori li segnala invia() con il suo avviso e il valore del database torna nello stato.
  async salvaOra() {
    clearTimeout(this.timer); this.timer = null;
    while (this.inCorso) { try { await this.inCorso; } catch { /* già segnalato */ } }
    await this.invia();
    while (this.inCorso) { try { await this.inCorso; } catch { /* già segnalato */ } }
  }

  // Frase di successo di una pagina coi dati reali (S01b, esiti.mjs): true solo se il primo giro partito dopo questa chiamata
  // che ha toccato l'elenco è pulito (motore.mjs, esitoDopo) e intanto nessun adattatore ha avvisato (`detti`): ogni avviso del kit chiude
  // il precedente, e «… scheduled for 13 Jan» copriva dopo un decimo di secondo «salvata come bozza: non viene programmata» (30/12/2026).
  // `ancheConAvviso`: per «Invia», che l'avviso lo mostra accanto all'esito. Si aspetta il giro normale del motore, 300 ms dopo l'ultima
  // modifica della pagina (cambiato()), e la sua fine. Salvare subito (salvaOra) faceva partire il giro prima delle ultime
  // modifiche della pagina, che ne chiedevano un secondo mentre il primo era in volo: con una creazione rifiutata da un
  // server lento partivano due richieste uguali (prova del 27/12, cliente nuovo con la risposta trattenuta 2 s).
  async confermato(chiave, ancheConAvviso = false) {
    const dopo = this.giri, detti = this.detti;
    await new Promise(r => setTimeout(r, 0));
    if (this.modalita !== 'reale' || !this.reali.has(chiave)) return false;
    await this.fermo();
    return esitoDopo(this.esitiGiri, dopo, chiave) === 'pulito' && (ancheConAvviso || this.detti === detti);
  }

  // Motore fermo: nessun giro in corso né in attesa del timer di cambiato(). Un giro che finisce con «ancora» ne fa partire
  // subito un altro (invia), quindi fra un giro e il successivo inCorso non resta mai vuoto.
  async fermo() {
    while (this.timer || this.inCorso) {
      if (this.inCorso) { try { await this.inCorso; } catch { /* già segnalato */ } }
      else await new Promise(r => setTimeout(r, 50));
    }
  }

  // Passaggio fra dati reali e dimostrativi. Tornando alla demo si rimettono i dati del browser salvati prima: tutti quelli
  // della copia, non solo gli elenchi letti in questa sessione. Col server spento (o prima che risponda) lo stato conserva i
  // dati reali dell'ultima volta, e la demo li mostrava come suoi (ticket 24, trovato il 23/12/2026 durante il 18).
  async imposta(modalita) {
    const daReale = this.modalita === 'reale';
    // Prima di uscire dai dati reali si finisce di salvare: in demo le scritture sono ferme (modalita.mjs).
    if (daReale && modalita === 'demo') {
      await this.salvaOra();
      if (await window.IshtarCatalog?.inAttesa?.()) {
        this.avviso(t('Ci sono modifiche ai prodotti non ancora salvate: riprova quando il server risponde.'), true);
        return false;
      }
    }
    scrivi(MODALITA, modalita);
    if (modalita === 'demo') {
      let foto = {};
      try { foto = JSON.parse(leggi(FOTO_DEMO) || '{}'); } catch { foto = {}; }
      if (sfasamento(foto)) { foto = riallineaDemo(foto); scrivi(FOTO_DEMO, JSON.stringify(foto)); }
      const valori = valoriDemo(foto, this.reali, SOLO_REALI, daReale);
      this.reali.clear(); this.server.clear(); riparazioni.note.clear();
      clearTimeout(this.timerRilettura); this.timerRilettura = null;
      clearTimeout(this.timerAltrove); this.timerAltrove = null;
      this.daRileggere.clear(); this.daRileggereAltrove.clear(); this.nonAggiornati.clear(); this.ombre.clear(); this.basi.clear(); this.arrivati.clear(); this.avvisatiOmbra.clear(); this.lettoAlle.clear();
      this.tentativi = 0; this.errore = '';
      window.dispatchEvent(new CustomEvent('ishtar:letture'));
      if (Object.keys(valori).length) this.applica(valori);
      this.togliSoloReali();
      this.chip();
      this.avviso(t('Il pannello mostra i dati dimostrativi del browser. Le modifiche non vengono salvate nel database.'));
    } else {
      await this.carica(ADATTATORI);
      this.avviso(t('Il pannello usa i dati reali del database Ishtar Lab.'));
    }
    // Il catalogo si rilegge: lo strato della demo entra o esce.
    await window.IshtarCatalog?.leggi?.().catch(() => window.IshtarCatalog.load());
    return true;
  }

  // Dopo «Ripristina i dati demo» delle Impostazioni (ticket 24): il pannello originale rimette i suoi dati di partenza, qui si
  // tolgono i prodotti cambiati nel browser e la vecchia copia della demo. La pagina si riapre quando lo stato è salvato.
  demoRipristinata() {
    if (this.modalita !== 'demo') return;
    window.IshtarCatalog?.azzeraDemo?.();
    try { localStorage.removeItem(FOTO_DEMO); } catch { /* spazio del browser non disponibile */ }
    setTimeout(() => location.reload(), 1500);
  }

  // Indicatore dell'origine dei dati (ticket 08, 22/12/2026). Prima era un chip fisso in basso a destra e copriva importi
  // e pulsanti di tabelle e schede a ogni larghezza. Ora sta nella barra in alto, prima di «N online», con la forma della
  // pillola `.live` del pannello; sul telefono la barra non ha posto e sta nella testata del foglio «Altro».
  chip() {
    let el = this.chipEl;
    if (!el) {
      el = this.chipEl = document.createElement('button');
      el.type = 'button';
      el.className = 'live il-modalita';
      el.onclick = () => this.finestra();
      el.append(document.createElement('i'), document.createElement('span'));
      el.firstChild.setAttribute('aria-hidden', 'true');
      let attesa = null;
      const posa = () => { if (!attesa) attesa = setTimeout(() => { attesa = null; this.posaChip(); }, 60); };
      new MutationObserver(posa).observe(document.body, { childList: true, subtree: true });
      window.addEventListener('resize', posa);
    }
    const reale = this.modalita === 'reale';
    // S02: quante modifiche aspettano il server dei dati del negozio (solo coi dati reali); data-modo resta com'era.
    const attese = reale ? daMostrare(diario.registri, FINESTRA).length : 0;
    el.dataset.modo = reale ? (this.errore ? 'parziale' : 'reale') : 'demo';
    if (attese) el.dataset.attese = String(attese); else delete el.dataset.attese;
    const testo = reale ? (this.errore ? t('Dati reali · parziale') : t('Dati reali')) : t('Dati demo');
    el.lastChild.textContent = attese ? `${testo} · ${t('{n} in attesa', { n: attese })}` : testo;
    const titolo = reale ? (this.errore || t('Ordini, clienti e gli altri moduli collegati leggono e salvano nel database.')) : t('I moduli mostrano dati dimostrativi del browser.');
    el.title = attese ? `${titolo} ${attese === 1 ? t('1 modifica in attesa: apri per vederla.') : t('{n} modifiche in attesa: apri per vederle.', { n: attese })}` : titolo;
    this.posaChip();
  }

  posaChip() {
    const el = this.chipEl;
    if (!el) return;
    let dove = null;
    let prima = null;
    if (matchMedia('(min-width: 761px)').matches) {
      dove = document.querySelector('.top .tools');
      prima = dove?.firstElementChild ?? null;
    } else {
      const foglio = [...document.querySelectorAll('.drawer')].find(d => d.querySelector('.allpages'));
      dove = foglio?.querySelector('.drawer__head') ?? null;
      prima = dove?.querySelector(':scope > button') ?? null;
    }
    if (!dove) { el.remove(); return; }
    if (el.parentElement !== dove || (prima && prima !== el && el.nextElementSibling !== prima)) dove.insertBefore(el, prima === el ? el.nextElementSibling : prima);
  }

  finestra() {
    document.querySelector('.il-modalita-dialog')?.remove();
    const reale = this.modalita === 'reale';
    const d = document.createElement('dialog');
    d.className = 'il-dialog modal glass il-modalita-dialog';
    d.setAttribute('aria-label', t('Origine dei dati'));
    const elenco = ADATTATORI.map(a => `<li>${h(a.etichetta || a.chiave)}: ${h(this.reali.has(a.chiave) ? t('database') : t('demo del browser'))}</li>`).join('');
    d.innerHTML = `<header><h2>${h(t('Origine dei dati'))}</h2><button type="button" class="il-close btn" aria-label="${h(t('Chiudi'))}">×</button></header>
      <div class="il-dialog-body"><p>${reale ? t('Ora il pannello usa i <b>dati reali</b> del database: ciò che crei o modifichi viene salvato. Gli elenchi vuoti si riempiono con ordini, clienti e altri dati veri.') : t('Ora il pannello mostra i <b>dati dimostrativi</b> salvati nel browser: utili per provare, ma non vengono salvati nel database.')}</p>
      ${this.errore ? `<p class="il-form-error" role="alert">${h(this.errore)}</p>` : ''}
      <section class="il-attese" data-attese hidden></section>
      <details><summary>${h(t('Moduli'))}</summary><ul>${elenco}</ul><p class="il-help">${h(t('I prodotti arrivano sempre dal database. In demo quantità, prezzi e stato cambiano solo in questo browser.'))}</p></details>
      <footer><button type="button" class="btn" data-copia>${h(t('Salva copia dei dati del browser'))}</button><button type="button" class="btn btn--primary" data-passa>${h(reale ? t('Mostra i dati demo') : t('Usa i dati reali'))}</button></footer></div>`;
    // Dentro il catalogo, come le altre finestre dei moduli (board.js, finanza.js): testata, piede e misure sono le sue regole.
    (window.IshtarCatalog ?? document.body).append(d);
    sezioneAttese(d.querySelector('[data-attese]'), this);
    d.querySelector('.il-close').onclick = () => { d.close(); d.remove(); };
    // Esc la chiude senza toglierla dalla pagina: l'esito di un «Invia» in corso finiva scritto lì dentro, dove nessuno lo leggeva.
    d.addEventListener('close', () => d.remove());
    d.querySelector('[data-copia]').onclick = async e => { e.target.disabled = true; try { const nome = await this.copiaBrowser(); this.avviso(this.copiaSenzaAttese ? t('Copia salvata in backup/browser/{nome}, ma senza le modifiche in attesa: questo computer non le fa leggere.', { nome }) : t('Copia salvata in backup/browser/{nome}', { nome }), this.copiaSenzaAttese); } catch (err) { this.avviso(t('Copia non salvata: {errore}', { errore: err.message }), true); } finally { e.target.disabled = false; } };
    // L'orologio del pannello (data di oggi o 30 ottobre della demo) si fissa all'avvio: dopo il cambio si ricarica.
    d.querySelector('[data-passa]').onclick = async e => { e.target.disabled = true; const fatto = await this.imposta(reale ? 'demo' : 'reale'); d.close(); d.remove(); if (fatto) setTimeout(() => location.reload(), 900); };
    tieniTasti(d).showModal();
  }
}

if (!window.IshtarModuli) {
  const moduli = new ModuliReali();
  window.IshtarModuli = moduli;
  installaGuardie(moduli);
  installaAzioniOrdine(moduli);
  installaBoardOrdini(moduli);
  installaBoardResi(moduli);
  installaClientiValore();
  installaRecensioni(moduli);
  installaFinanza(moduli);
  installaFatture(moduli);
  installaNavigazione();
  installaSuoni();
  installaSelettoreLingua();
  installaTastiera();
  window.addEventListener('ishtar:legacy-change', () => { moduli.cambiato(); moduli.controllaFuso(1500); });
  // S02: il chip conta le modifiche in attesa; un errore dell'archivio sul disco si dice, una volta, e non si ingoia.
  window.addEventListener('ishtar:attese', () => moduli.chip());
  window.addEventListener('ishtar:attese-errore', e => moduli.avviso(t('Le modifiche in attesa non si possono salvare su questo computer ({motivo}): non chiudere il pannello finché non sono salvate nel database.', { motivo: e.detail?.messaggio || t('errore sconosciuto') }), true));
  // Modalità cambiata in un'altra finestra: questa mostrerebbe i dati di prima e si crederebbe nell'altra. Si riapre.
  window.addEventListener('storage', e => { if (e.key === MODALITA && e.newValue !== e.oldValue) location.reload(); });
  // Chiudendo o ricaricando con un salvataggio in corso o appena chiesto (i 300 ms prima dell'invio) il browser chiede
  // conferma: altrimenti l'ultima modifica si perderebbe senza dirlo (ticket 07). Il catalogo ha la sua (catalogo.js).
  window.addEventListener('beforeunload', e => { if (moduli.inCorso || moduli.timer) { e.preventDefault(); e.returnValue = ''; } });
  const via = () => moduli.avvia().catch(e => moduli.avviso(t('Dati reali non caricati: {errore}', { errore: e.message }), true));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', via); else via();
}
