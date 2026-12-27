// Modalità «dati reali»: i moduli del pannello originale leggono e scrivono nel database Ishtar Lab tramite il ponte
// locale (/api/m/…). Le pagine restano quelle originali: qui si sostituiscono solo i dati e si traducono le azioni in
// chiamate alle API. In modalità «demo» il pannello mostra i dati dimostrativi del browser come prima.
import { wt as stato, it as cambia, F as avvisoKit } from '../assets/kit-BLRx7j0_.js';
import { MODALITA, FOTO_DEMO, copia, uguali, differenzeElenco, piano, chiaviPronte, NonSupportato, RIMANDA, cambiateIntanto, valoriDemo, disfaFalliti, testoSalvataggio, eScrittura, elencoPulito, esitoDopo } from './motore.mjs';
import { modalitaDati, scritturaVietata } from './modalita.mjs';
import { tieniTasti, installaTastiera } from './finestre.js';
import { dalServer } from '../lingua/server.mjs';
import { sfasamento, riallineaDemo } from './demo-date.mjs';
import { fusoDi } from './impostazioni.mjs';
import { fusoValido } from './fuso.mjs';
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
  const testo = await r.text();
  let dati = {};
  // Le pagine d'errore del ponte sono HTML: se ne tiene solo il messaggio.
  try { dati = testo ? JSON.parse(testo) : {}; } catch { dati = { message: /<p>Message: ([^<]*)/.exec(testo)?.[1] || t('Errore {stato}', { stato: r.status }) }; }
  if (!r.ok) throw Object.assign(Error(dalServer(dati.message) || t('Richiesta non riuscita ({stato})', { stato: r.status })), { stato: r.status, dati });
  return dati;
}

const leggi = k => { try { return localStorage.getItem(k); } catch { return null; } };
const scrivi = (k, v) => { try { localStorage.setItem(k, v); } catch { /* spazio del browser non disponibile */ } };

// Elenchi che esistono solo coi dati reali (adattatori con soloReale, es. gli ordini annullati del conto economico,
// T12 D14): non entrano nella copia della demo e in demo si tolgono dallo stato, anche se il browser li ha conservati
// da una sessione coi dati reali; altrimenti il denaro vero finirebbe nei conti della demo.
const SOLO_REALI = ADATTATORI.filter(a => a.soloReale).map(a => a.chiave);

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
    // S01b dei salvataggi (UX-03): giri di salvataggio numerati, con gli elenchi toccati e per ognuno l'esito (passi arrivati,
    // scritture partite) e gli errori del giro. Le frasi di successo delle pagine li leggono con confermato() (esiti.mjs).
    this.giri = 0;
    this.esitiGiri = [];
  }
  get adattatori() { return ADATTATORI; }
  get modalita() { return modalitaDati(); }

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
  // soltanto nelle chiamate alle API. Una creazione rifiutata chiude prima la scheda provvisoria tornando all'elenco.
  applica(valori, falliti = []) {
    let indirizzo = location.hash;
    for (const id of falliti) if (indirizzo.includes(`/${id}`)) indirizzo = indirizzo.slice(0, indirizzo.indexOf(`/${id}`));
    if (indirizzo !== location.hash) {
      const prima = location.href;
      history.replaceState(history.state, '', indirizzo);
      window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL: prima, newURL: location.href }));
      setTimeout(() => this.applica(valori), 60);
      return;
    }
    this.applicando = true;
    try { cambia(s => { for (const [k, v] of Object.entries(valori)) s[k] = copia(v); window.IshtarRepairRefs?.(s); }); }
    finally { this.applicando = false; }
  }

  // Alias id pannello → id database, conservati nel browser: una scheda riaperta dopo un ricaricamento li ritrova.
  get alias() {
    if (!this._alias) { try { this._alias = new Map(JSON.parse(leggi(ALIAS) || '[]')); } catch { this._alias = new Map(); } }
    return this._alias;
  }
  aggiungiAlias(locale, remoto) {
    if (!locale || !remoto || locale === remoto) return;
    this.alias.set(String(locale), String(remoto));
    scrivi(ALIAS, JSON.stringify([...this.alias].slice(-500)));
  }
  verso(v, locale) {
    if (!this.alias.size) return v;
    let testo = JSON.stringify(v);
    for (const [l, r] of this.alias) testo = locale ? testo.split(JSON.stringify(r)).join(JSON.stringify(l)) : testo.split(JSON.stringify(l)).join(JSON.stringify(r));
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
    await this.carica(ADATTATORI);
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
  // Dopo un salvataggio, un elenco che la pagina ha cambiato nel frattempo (inviati ≠ stato) non si copre con la
  // rilettura: diventa la nuova copia del server e le modifiche della pagina partono con l'invio successivo.
  async carica(adattatori, falliti, inviati) {
    const esiti = await Promise.allSettled(adattatori.map(async a => [a.chiave, this.verso(await a.carica(api), true)]));
    if (this.modalita !== 'reale') return new Set(); // passati alla demo mentre il server rispondeva
    const letti = new Map();
    esiti.forEach((e, i) => {
      if (e.status === 'fulfilled') letti.set(e.value[0], e.value[1]);
      else this.motivoLettura = e.reason?.message || t('Server Ishtar Lab non raggiungibile');
    });
    const giaReali = new Set([...this.reali].filter(k => !adattatori.some(a => a.chiave === k)));
    const pronte = chiaviPronte(ADATTATORI, new Set([...letti.keys(), ...giaReali]));
    const valori = {};
    const nuove = [...letti.keys()].filter(k => pronte.has(k));
    const intanto = cambiateIntanto(nuove, inviati, stato);
    this.salvaDemo(nuove);
    const ora = Date.now();
    for (const k of nuove) {
      this.server.set(k, copia(letti.get(k)));
      this.reali.add(k);
      this.lettoAlle.set(k, ora);
      this.nonAggiornati.delete(k); this.ombre.delete(k); this.avvisatiOmbra.delete(k);
      if (intanto.has(k)) this.ancora = true; else valori[k] = letti.get(k);
    }
    if (Object.keys(valori).length) this.applica(valori, falliti);
    // Letture non riuscite, o gruppo non completo: si ripetono finché riescono. Un elenco già reale resta coi valori letti
    // l'ultima volta; uno mai letto mostra i dati che il browser aveva salvato (forse reali di un'altra volta, forse demo).
    const mancati = adattatori.filter(a => !nuove.includes(a.chiave));
    for (const a of mancati) {
      if (this.reali.has(a.chiave)) this.nonAggiornati.add(a.chiave);
      else if (!this.ombre.has(a.chiave)) this.ombre.set(a.chiave, JSON.stringify(stato[a.chiave] ?? null));
    }
    if (mancati.length) this.rileggiPoi(mancati);
    else if (!this.daRileggere.size && !this.nonAggiornati.size && !this.ombre.size) this.tentativi = 0;
    if (nuove.includes('settings')) this.controllaFuso();
    this.statoLetture();
    // I testi disegnati dai bundle (il sottotitolo della coda nella Dashboard) cambiano solo con lo stato: dopo una lettura
    // fallita lo stato resta com'era, quindi si chiede un giro di disegno senza salvare niente (applica non fa partire invii).
    if (mancati.length && !Object.keys(valori).length) this.applica({});
    if (mancati.length && !this.avvisato) { this.avvisato = true; this.avviso(this.errore, true); }
    return new Set([...Object.keys(valori), ...intanto]);
  }

  // Origine dei dati per il chip e per i riquadri (ticket 07): quali elenchi non sono mai stati letti, quali non sono
  // aggiornati. Prima diceva «mostrano ancora i dati demo» anche per elenchi coi dati reali di prima.
  statoLetture() {
    const nome = a => a.etichetta || a.chiave;
    const mai = ADATTATORI.filter(a => !this.reali.has(a.chiave) && this.ombre.has(a.chiave)).map(nome);
    const vecchi = ADATTATORI.filter(a => this.nonAggiornati.has(a.chiave)).map(nome);
    const motivo = this.motivoLettura || t('Server Ishtar Lab non raggiungibile');
    this.errore = [
      mai.length ? t('Non letti dal database ({motivo}): {elenco}. Mostrano i dati salvati in questo browser, che possono essere vecchi, e le loro modifiche non si salvano.', { motivo, elenco: mai.join(', ') }) : '',
      vecchi.length ? t('Non aggiornati ({motivo}): {elenco}. Mostrano gli ultimi valori letti dal database.', { motivo, elenco: vecchi.join(', ') }) : '',
    ].filter(Boolean).join(' ');
    this.chip();
    window.dispatchEvent(new CustomEvent('ishtar:letture'));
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
      while (this.inCorso) { try { await this.inCorso; } catch { /* già segnalato */ } }
      const giro = [...this.daRileggere];
      this.daRileggere.clear();
      if (this.modalita !== 'reale' || !giro.length) return;
      const inviati = new Map(giro.filter(a => this.reali.has(a.chiave)).map(a => [a.chiave, this.server.get(a.chiave)]));
      try { await this.carica(giro, [], inviati); } catch { this.rileggiPoi(giro); return; }
      if (this.ancora && !this.inCorso) { this.ancora = false; this.cambiato(); }
    }, attesa);
  }

  // Una pagina ha cambiato lo stato: si inviano al server le differenze dei soli elenchi reali.
  cambiato() {
    if (this.applicando || this.modalita !== 'reale') return;
    if (this.ombre.size) this.controllaOmbre();
    if (!this.reali.size) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { this.timer = null; this.invia(); }, 300);
  }

  // Un elenco mai letto (server spento all'avvio) cambiato da una pagina: la modifica non può arrivare al database e
  // sparirà alla prima lettura riuscita. Si dice subito, una volta per elenco (ticket 07): prima non si diceva niente.
  controllaOmbre() {
    clearTimeout(this.timerOmbre);
    this.timerOmbre = setTimeout(() => {
      for (const [k, prima] of this.ombre) {
        if (this.avvisatiOmbra.has(k) || JSON.stringify(stato[k] ?? null) === prima) continue;
        this.avvisatiOmbra.add(k);
        const a = ADATTATORI.find(x => x.chiave === k);
        this.avviso(t('Non salvato ({elenco}): il database non è ancora stato letto perché il server non risponde. La modifica resta solo in questo browser e sarà sostituita dai dati del database quando il server torna.', { elenco: a?.etichetta || k }), true);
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
      for (const a of ADATTATORI) {
        if (!this.reali.has(a.chiave)) continue;
        const prima = this.server.get(a.chiave), dopo = copia(stato[a.chiave]);
        if (a.tipo === 'oggetto') {
          if (!uguali(prima, dopo)) { toccati.push([a, [{ tipo: 'aggiorna', prima, dopo }]]); inviati.set(a.chiave, dopo); }
          continue;
        }
        const passi = piano(differenzeElenco(prima, dopo));
        if (passi.length) { toccati.push([a, passi]); inviati.set(a.chiave, dopo); }
      }
      if (!toccati.length) return;
      for (const [a] of toccati) giro.toccati.add(a.chiave);
      const daRileggere = new Set(), falliti = [], esitiDi = new Map();
      const contesto = { api: this.apiServer, stato, avviso: testo => this.avviso(testo), server: this.server, idServer: id => this.alias.get(String(id)) ?? id };
      for (const [a, passi] of toccati) {
        // Un elenco i cui passi sono tutti rimandati (RIMANDA) non si rilegge: la pagina tiene il valore che sta scrivendo.
        // Esito di ogni passo: true (arrivato), RIMANDA (resta nella pagina, non è nel database) o l'errore.
        // Ogni elenco ha la sua api, che conta le scritture partite (S01b): un passo arrivato senza scritture non è pulito.
        let rimandati = 0, scritture = 0;
        const esiti = [];
        const ctx = { ...contesto, api: (percorso, metodo, corpo) => { if (eScrittura(metodo)) scritture++; return this.apiServer(percorso, metodo, corpo); } };
        for (const p of passi) {
          try {
            if (p.tipo === 'crea') { if (a.crea) this.aggiungiAlias(p.dopo.id, await a.crea(p.dopo, ctx)); else throw new NonSupportato(t('Non si possono aggiungere {elenco} da qui nei dati reali.', { elenco: a.etichetta || a.chiave })); }
            else if (p.tipo === 'aggiorna') { if (!a.aggiorna) throw new NonSupportato(t('Modifica di {elenco} non disponibile nei dati reali.', { elenco: a.etichetta || a.chiave })); if (await a.aggiorna(p.prima, p.dopo, ctx) === RIMANDA) { rimandati++; esiti.push(RIMANDA); continue; } }
            else if (p.tipo === 'elimina') { if (a.elimina) await a.elimina(p.prima, ctx); else throw new NonSupportato(t('Eliminazione di {elenco} non disponibile nei dati reali.', { elenco: a.etichetta || a.chiave })); }
            esiti.push(true);
          } catch (e) {
            if (p.tipo === 'crea') falliti.push(String(p.dopo.id));
            esiti.push(e ?? Error(t('errore sconosciuto')));
          }
        }
        esitiDi.set(a.chiave, { a, passi, esiti });
        giro.elenchi.set(a.chiave, { pulito: elencoPulito(esiti, scritture), scritture });
        if (esiti.some(x => x !== true && x !== RIMANDA)) giro.errori = true;
        if (rimandati === passi.length) continue;
        daRileggere.add(a);
        for (const nome of a.rileggi || []) { const d = ADATTATORI.find(x => x.chiave === nome); if (d && this.reali.has(nome)) daRileggere.add(d); }
      }
      if (!daRileggere.size) return;
      const riletti = await this.carica([...daRileggere], falliti, inviati);
      // Rilettura non riuscita (server spento, ticket 07): la copia del server diventa ciò che è arrivato davvero, così ciò
      // che è salvato non riparte, e nel pannello si disfano le scritture fallite, così niente sembra salvato senza esserlo.
      // Prima la copia del server diventava lo stato attuale, scritture fallite comprese: sparivano senza essere salvate.
      // La rilettura si ripete finché riesce (carica → rileggiPoi).
      const torna = {};
      for (const a of daRileggere) {
        const k = a.chiave, e = esitiDi.get(k);
        if (!e || !this.reali.has(k) || riletti.has(k)) continue;
        const opzioni = { tipo: a.tipo, prima: this.server.get(k) };
        this.server.set(k, disfaFalliti(inviati.get(k), e.passi, e.esiti.map(x => x === true), opzioni));
        if (e.esiti.every(x => x === true || x === RIMANDA)) continue;
        torna[k] = disfaFalliti(copia(stato[k]), e.passi, e.esiti.map(x => x === true || x === RIMANDA), opzioni);
      }
      if (Object.keys(torna).length) this.applica(torna, falliti);
      // Un avviso per elenco con scritture fallite, scritto dopo la rilettura: dice quante sono arrivate, perché le altre
      // no e che cosa mostra adesso il pannello (prima diceva «Ripristinati i valori del database» anche senza rileggere).
      for (const { a, esiti } of esitiDi.values()) {
        const errori = esiti.filter(x => x !== true && x !== RIMANDA);
        if (errori.length) this.avviso(testoSalvataggio({ elenco: a.etichetta || a.chiave, totale: esiti.length, errori, riletto: riletti.has(a.chiave) }), true);
      }
      // Ordini, cassa e resi cambiano le scorte sul server: il catalogo si rilegge.
      if ([...daRileggere].some(a => a.scorte)) window.IshtarCatalog?.leggi?.().catch(() => {});
    })();
    try { await this.inCorso; } finally {
      giro.finito = true;
      this.inCorso = null;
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
  // che ha toccato l'elenco è pulito (motore.mjs, esitoDopo). Si aspetta il giro normale del motore, 300 ms dopo l'ultima
  // modifica della pagina (cambiato()), e la sua fine. Salvare subito (salvaOra) faceva partire il giro prima delle ultime
  // modifiche della pagina, che ne chiedevano un secondo mentre il primo era in volo: con una creazione rifiutata da un
  // server lento partivano due richieste uguali (prova del 27/12, cliente nuovo con la risposta trattenuta 2 s).
  async confermato(chiave) {
    const dopo = this.giri;
    await new Promise(r => setTimeout(r, 0));
    if (this.modalita !== 'reale' || !this.reali.has(chiave)) return false;
    await this.fermo();
    return esitoDopo(this.esitiGiri, dopo, chiave) === 'pulito';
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
      this.reali.clear(); this.server.clear();
      clearTimeout(this.timerRilettura); this.timerRilettura = null;
      this.daRileggere.clear(); this.nonAggiornati.clear(); this.ombre.clear(); this.avvisatiOmbra.clear(); this.lettoAlle.clear();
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
    await window.IshtarCatalog?.leggi?.().catch(() => {});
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
    el.dataset.modo = reale ? (this.errore ? 'parziale' : 'reale') : 'demo';
    el.lastChild.textContent = reale ? (this.errore ? t('Dati reali · parziale') : t('Dati reali')) : t('Dati demo');
    el.title = reale ? (this.errore || t('Ordini, clienti e gli altri moduli collegati leggono e salvano nel database.')) : t('I moduli mostrano dati dimostrativi del browser.');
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
      <details><summary>${h(t('Moduli'))}</summary><ul>${elenco}</ul><p class="il-help">${h(t('I prodotti arrivano sempre dal database. In demo quantità, prezzi e stato cambiano solo in questo browser.'))}</p></details>
      <footer><button type="button" class="btn" data-copia>${h(t('Salva copia dei dati del browser'))}</button><button type="button" class="btn btn--primary" data-passa>${h(reale ? t('Mostra i dati demo') : t('Usa i dati reali'))}</button></footer></div>`;
    document.body.append(d);
    d.querySelector('.il-close').onclick = () => { d.close(); d.remove(); };
    d.querySelector('[data-copia]').onclick = async e => { e.target.disabled = true; try { const nome = await this.copiaBrowser(); this.avviso(t('Copia salvata in backup/browser/{nome}', { nome })); } catch (err) { this.avviso(t('Copia non salvata: {errore}', { errore: err.message }), true); } finally { e.target.disabled = false; } };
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
  // Modalità cambiata in un'altra finestra: questa mostrerebbe i dati di prima e si crederebbe nell'altra. Si riapre.
  window.addEventListener('storage', e => { if (e.key === MODALITA && e.newValue !== e.oldValue) location.reload(); });
  // Chiudendo o ricaricando con un salvataggio in corso o appena chiesto (i 300 ms prima dell'invio) il browser chiede
  // conferma: altrimenti l'ultima modifica si perderebbe senza dirlo (ticket 07). Il catalogo ha la sua (catalogo.js).
  window.addEventListener('beforeunload', e => { if (moduli.inCorso || moduli.timer) { e.preventDefault(); e.returnValue = ''; } });
  const via = () => moduli.avvia().catch(e => moduli.avviso(t('Dati reali non caricati: {errore}', { errore: e.message }), true));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', via); else via();
}
