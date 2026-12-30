// Modifiche in attesa (S02 dei salvataggi, UX-10, 27/12/2026). Ogni modifica che il server dei dati del negozio non ha ancora
// confermato resta su questo computer (IndexedDB «ishtar-attese») dopo una chiusura, un crash o un riavvio, e si vede in
// «Origine dei dati» finché il server non ha il valore voluto o il titolare la invia o la scarta. Qui le regole pure, senza
// DOM né IndexedDB (verifiche/moduli-attese.test.mjs). Archivio in attese-archivio.js, finestre e lucchetti in attese.js,
// testo delle righe in attese-vista.mjs, elenco della finestra «Origine dei dati» in attese-elenco.js.
//
// Un record per modifica, tre famiglie riconoscibili dalla chiave:
//   v:<finestra>:<elenco>:<id>  modifica viva dei moduli: la pagina l'ha fatta e il motore non l'ha ancora vista confermata
//                               («mai partita», o «partita» col passo in volo). Si ricalcola dalle differenze fra la copia
//                               del server e lo stato della pagina (diffPagina → aggiornaVive; in moduli.js aggiornaDiario).
//   c:<finestra>:<idProdotto>   voce della coda del catalogo (pendingWrites) così com'è: parte da sola, si mostra e basta.
//   a:<finestra>:<n>            modifica in attesa: un passo non riuscito, o la modifica viva di una finestra chiusa.
//                               Esce quando il database ha già il valore voluto (riconcilia), con «Invia» o con «Scarta».
// Ogni finestra scrive solo i suoi record; quelli di una finestra chiusa li adotta una finestra viva (adotta).
// Decisioni del consulente su delega del titolare (27/12/2026) nella issue 02 della mappa .scratch/salvataggi-desktop.
import { copia, uguali, differenzeElenco, tipoErrore, RIMANDA } from './motore.mjs';

export { fraseAttese } from './motore.mjs';
import { t } from '../lingua/lingua.mjs';

/* ───────────── Chiavi e famiglie ───────────── */

export const chiaveViva = (finestra, elenco, id) => `v:${finestra}:${elenco}:${id ?? ''}`;
export const chiaveCoda = (finestra, id) => `c:${finestra}:${id}`;
export const chiaveAttesa = (finestra, n) => `a:${finestra}:${n}`;
export const famiglia = r => ({ v: 'viva', c: 'coda', a: 'attesa' }[String(r?.chiave ?? '')[0]] ?? null);

// Un adattatore entra nel diario solo se i suoi passi scrivono davvero sul server. Il registro delle attività (sistema.mjs)
// li accetta tutti senza scrivere niente: flag esplicito `nonScrive`. Un elenco senza crea, aggiorna ed elimina (ordini
// annullati) si legge e basta. `fuoriDiario`: scrive, ma non sono dati da conservare (gli avvisi segnati come letti: se il
// server non risponde tornano da leggere, che è già la verità; consulente, 27/12/2026).
export const scrive = a => !!a && !a.nonScrive && !a.fuoriDiario && !!(a.crea || a.aggiorna || a.elimina);

// Un passo del motore entra nel diario se è una decisione del titolare: non i campi che la pagina cambia da sola (`derivati`
// dell'adattatore: cronologia, date, conteggi, che il server ricalcola), non un'operazione che l'elenco non ha, non una riga
// tolta come conseguenza di un'altra modifica (`conseguenza`: la bozza diventata ordine, che conferma l'ordine).
// Un campo a voci solo riordinato (la spunta tolta e rimessa a un prodotto) non è una decisione: il server guarda solo quali ci
// sono (pianoProdotti in admin/catalogo/collezioni/lib/regole.ts), l'ordine non si salva.
const soloRiordino = (x, y) => { const a = voci(x), b = voci(y); return !!a && !!b && !vociDiverse(a, b).length; };
const campiVeri = (a, prima, dopo) => diversi(prima || {}, dopo || {}).filter(k => !a.derivati?.includes(k) && !(a.aVoci?.includes(k) && soloRiordino(prima?.[k], dopo?.[k])));
export const daRegistrare = (a, p, stato) => scrive(a) && !!(p.tipo === 'crea' ? a.crea : p.tipo === 'aggiorna' ? a.aggiorna : a.elimina)
  && !(p.tipo === 'aggiorna' && !campiVeri(a, p.prima, p.dopo).length) && !(p.tipo === 'elimina' && a.conseguenza?.(p.prima, stato));

// Nome di un record da mostrare nell'elenco: il numero per un ordine (il suo `code` è il codice sconto usato), le ultime cifre
// per una carta regalo, altrimenti il primo campo che di solito lo identifica.
export function nomeRiga(riga) {
  if (!riga || typeof riga !== 'object') return '';
  if (typeof riga.n === 'number') return `#${riga.n}`;
  if (riga.last4) return `•• ${riga.last4}`;
  for (const k of ['name', 'title', 'nome', 'titolo', 'code', 'number', 'subject', 'supplier', 'vendor', 'email']) {
    const v = riga[k];
    if (typeof v === 'string' && v.trim()) return v.trim().slice(0, 80);
    if (typeof v === 'number') return String(v);
  }
  return riga.id === undefined || riga.id === null ? '' : String(riga.id);
}

// Vuoto e assente valgono uguale, come nel catalogo (collegamento.mjs): null, undefined.
const ug = (a, b) => uguali(a ?? null, b ?? null);
const diversi = (a = {}, b = {}) => [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].filter(k => !ug(a?.[k], b?.[k]));
// Campi di una modifica: quelli scelti, o tutte le differenze fra prima e dopo (record scritti prima di `campi`).
export const campiDi = r => (r.campi?.length ? r.campi : diversi(r.prima || {}, r.dopo || {}));
const rigaDi = (tipo, valore, id) => (tipo === 'oggetto' ? (valore ?? undefined) : (Array.isArray(valore) ? valore : []).find(x => String(x?.id) === String(id)));
const idPasso = (a, p) => (a.tipo === 'oggetto' ? '' : String((p.dopo ?? p.prima)?.id));
// Quando la pagina ha scelto quel valore: decide quale di due modifiche dello stesso campo è l'ultima.
const quandoDi = r => r.quando ?? r.creata ?? 0;

// Campi a voci (`aVoci` dell'adattatore): gli avvisi del negozio stanno tutti in `alerts`, i prodotti di una collezione tutti in
// `products`, ma ogni voce è una scelta a sé. Presi come un valore solo, due avvisi spenti uno dopo l'altro a server spento si
// sostituivano, e il primo spariva senza che nessuno lo dicesse (controllo del 30/12/2026). Un oggetto ha una voce per chiave, un
// elenco una per id (c'è o non c'è).
const voci = v => (Array.isArray(v) ? new Map(v.map(x => [String(x), x])) : v && typeof v === 'object' ? new Map(Object.entries(v)) : null);
const vociDiverse = (a, b) => [...new Set([...a.keys(), ...b.keys()])].filter(x => !ug(a.get(x), b.get(x)));
// Le voci che la modifica decide in un suo campo, o null se il campo vale tutto intero. Anche quelle partite (`inviato`) e poi rimesse
// com'erano: il server può averle scritte, e l'ultima scelta è di rimetterle. Contando solo prima e dopo, un ripensamento a richiesta in
// volo spariva se la finestra si chiudeva (30/12/2026).
function scelteDi(k, prima, dopo, aVoci, inviato) {
  const da = aVoci?.includes(k) ? voci(prima?.[k]) : null, a = da && voci(dopo?.[k]), volo = a && voci(inviato?.[k]);
  const sue = a ? [...new Set([...vociDiverse(da, a), ...(volo ? vociDiverse(da, volo) : [])])] : [];
  return sue.length ? { da, a, sue } : null;
}
// Quelle voci sopra un altro valore dello stesso campo: il resto rimane com'è lì.
function conVoci(base, { a }, sue) {
  const m = voci(base) ?? new Map();
  for (const x of sue) if (a.has(x)) m.set(x, a.get(x)); else m.delete(x);
  return copia(Array.isArray(base) ? [...m.values()] : Object.fromEntries(m));
}
// Il valore che il database avrebbe dopo «Invia», partendo da quello che ha adesso: nei campi a voci cambiano solo le sue.
export function volutoSu(r, k, base, aVoci = []) {
  const s = scelteDi(k, r.prima, r.dopo, aVoci, r.inviato);
  return s && voci(base) ? conVoci(base, s, s.sue) : r.dopo?.[k];
}

/* ───────────── Modifiche vive (moduli) ───────────── */

// Differenze della pagina rispetto alla base di ogni elenco: la copia del server per gli elenchi letti, la copia del browser
// per quelli mai letti (server spento all'apertura: «ombre», baseLetta = false). `elenchi`: quelli confrontati.
export function diffPagina({ adattatori, server, ombre = new Map(), stato }) {
  const voci = [], elenchi = new Set();
  for (const a of adattatori) {
    if (!scrive(a)) continue;
    const k = a.chiave, letto = server.has(k);
    if (!letto && !ombre.has(k)) continue;
    let base;
    if (letto) base = server.get(k);
    else { try { base = JSON.parse(ombre.get(k)); } catch { continue; } }
    elenchi.add(k);
    const comune = { elenco: k, etichetta: a.etichetta || k, baseLetta: letto, ...(a.aVoci ? { aVoci: a.aVoci } : {}) };
    const ora = stato?.[k];
    if (a.tipo === 'oggetto') {
      const campi = campiVeri(a, base, ora);
      if (campi.length) voci.push({ ...comune, id: '', operazione: 'aggiorna', prima: copia(base) ?? null, dopo: copia(ora) ?? null, campi });
      continue;
    }
    const d = differenzeElenco(base || [], Array.isArray(ora) ? ora : []);
    for (const x of d.rimossi) if (!a.conseguenza?.(x, stato)) voci.push({ ...comune, id: String(x.id), operazione: 'elimina', prima: copia(x), dopo: null, campi: [] });
    for (const c of d.cambiati) {
      const campi = campiVeri(a, c.prima, c.dopo);
      if (campi.length) voci.push({ ...comune, id: String(c.dopo.id), operazione: 'aggiorna', prima: copia(c.prima), dopo: copia(c.dopo), campi });
    }
    for (const x of d.nuovi) voci.push({ ...comune, id: String(x.id), operazione: 'crea', prima: null, dopo: copia(x), campi: [] });
  }
  return { voci, elenchi };
}

// Una modifica in attesa copre una differenza della pagina se è la stessa riga, la stessa operazione e gli stessi valori. Di un campo
// a voci contano le scelte, non il risultato: aggiungere p4 a «p1, p2» e togliere p3 da «p1, p2, p3, p4» danno lo stesso elenco.
function stesseScelte(r, v, k) {
  const sue = scelteDi(k, v.prima, v.dopo, v.aVoci), gia = sue && scelteDi(k, r.prima, r.dopo, v.aVoci, r.inviato);
  return sue ? !!gia && sue.sue.every(x => gia.sue.includes(x) && ug(gia.a.get(x), sue.a.get(x))) : ug(r.dopo?.[k], v.dopo?.[k]);
}
export const coperta = (r, v) => r.elenco === v.elenco && String(r.id) === String(v.id) && r.operazione === v.operazione
  && (v.operazione === 'aggiorna' ? v.campi.every(k => (r.campi || []).includes(k) && stesseScelte(r, v, k)) : v.operazione === 'elimina' || ug(r.dopo, v.dopo));

const SOSTANZA = ['operazione', 'campi', 'prima', 'dopo', 'baseLetta', 'stato', 'inviato'];
const stessaSostanza = (a, b) => SOSTANZA.every(k => uguali(a?.[k] ?? null, b?.[k] ?? null));

// In volo contano sia i campi voluti adesso sia quelli che stanno viaggiando: se la pagina torna al valore di prima mentre il
// nuovo è già partito, l'ultima decisione è quella.
const campiInVolo = (campi, prima, inviato) => [...new Set([...campi, ...(inviato ? diversi(prima || {}, inviato) : [])])];

// Record vivi da scrivere e da togliere per le differenze attuali. Un record «partita» resta «partita» (col valore che sta
// viaggiando in `inviato`) anche se la pagina lo cambia ancora: una scrittura «mai partita» non lo abbassa mai. Un record
// vivo che non è più fra le differenze esce (la pagina è tornata al valore del database), tranne se è in volo.
// `fallite`: creazioni appena non riuscite e ancora nella pagina («elenco:id» → chiave della modifica in attesa). Finché la
// rilettura non le toglie, ciò che il titolare ci scrive va nella modifica in attesa, non in una seconda creazione.
// `quando` è l'ora della scelta: cambia solo se cambia uno dei campi della modifica. Un altro campo della stessa riga può cambiare
// da solo (il sito aggiorna la newsletter), e la modifica più vecchia sembrava la più recente: inviandola toglieva l'altra.
const stessaScelta = (e, v) => (v.operazione === 'aggiorna' && e.dopo ? v.campi.every(k => ug(e.dopo[k], v.dopo?.[k])) : ug(e.dopo, v.dopo));
export function aggiornaVive(registri, { voci, elenchi }, { finestra, ora, pagina = '', fallite = new Map() }) {
  const metti = [], togli = [], viste = new Set();
  const inAttesaQui = [...registri.values()].filter(r => famiglia(r) === 'attesa' && r.tipo === 'moduli' && r.finestra === finestra);
  for (const v of voci) {
    const chiave = chiaveViva(finestra, v.elenco, v.id), e = registri.get(chiave), partita = e?.stato === 'partita';
    const fallita = v.operazione === 'crea' ? registri.get(fallite.get(`${v.elenco}:${v.id}`)) : null;
    if (fallita) {
      if (!ug(fallita.dopo, v.dopo)) metti.push({ ...fallita, dopo: v.dopo, nome: nomeRiga(v.dopo), quando: ora, aggiornata: ora });
      continue;
    }
    // Già fra quelle in attesa con gli stessi valori: non si registra due volte. Succede quando un passo è appena fallito e la
    // pagina non è ancora tornata ai valori del database (fra la rilettura non riuscita e il ripristino, o alla chiusura). Non
    // quella tornata viva con «Invia»: dietro una uguale perdeva la sua chiave, e un rifiuto si leggeva «hai salvato altro».
    if (!partita && !e?.daAttesa && inAttesaQui.some(r => coperta(r, v))) continue;
    viste.add(chiave);
    const inviato = partita ? e.inviato ?? null : null;
    const r = {
      chiave, tipo: 'moduli', finestra, elenco: v.elenco, etichetta: v.etichetta, id: v.id, nome: nomeRiga(v.dopo ?? v.prima), pagina: e?.pagina || pagina,
      operazione: v.operazione, campi: v.operazione === 'aggiorna' ? campiInVolo(v.campi, v.prima, inviato) : v.campi, prima: v.prima, dopo: v.dopo, baseLetta: v.baseLetta,
      stato: partita ? 'partita' : 'mai-partita', ...(partita ? { inviato } : {}), ...(e?.daAttesa ? { daAttesa: e.daAttesa } : {}), errore: null,
      creata: e?.creata ?? ora, quando: e && stessaScelta(e, v) ? quandoDi(e) : ora, aggiornata: ora, tentativi: e?.tentativi ?? 0,
    };
    if (e && stessaSostanza(e, r)) continue;
    metti.push(r);
  }
  for (const e of registri.values()) {
    if (famiglia(e) !== 'viva' || e.finestra !== finestra || !elenchi.has(e.elenco) || viste.has(e.chiave)) continue;
    if (e.stato !== 'partita') togli.push(e.chiave);
    else if (e.operazione === 'aggiorna' && !ug(e.dopo, e.prima)) metti.push({ ...e, dopo: copia(e.prima), campi: campiInVolo([], e.prima, e.inviato), quando: ora, aggiornata: ora });
  }
  return { metti, togli };
}

// Prima di un passo del motore (invia): il record diventa «partita» col valore che sta per partire. Con salvaOra() il passo
// può arrivare prima del record scritto da cambiato(): allora nasce qui. La pagina può aver già cambiato di nuovo la riga dopo
// che il giro ha deciso i suoi passi: `dopo` resta il suo ultimo valore, ciò che viaggia sta in `inviato`.
export function segnaPartita(registri, { finestra, adattatore: a, passo: p, ora, pagina = '' }) {
  const id = idPasso(a, p), chiave = chiaveViva(finestra, a.chiave, id), e = registri.get(chiave);
  const prima = p.tipo === 'crea' ? null : copia(p.prima) ?? null, inviato = p.tipo === 'elimina' ? null : copia(p.dopo) ?? null;
  const dopo = p.tipo === 'elimina' ? null : e ? copia(e.dopo) ?? null : inviato;
  const operazione = p.tipo === 'aggiorna' && dopo === null ? 'elimina' : p.tipo;
  return {
    chiave, tipo: 'moduli', finestra, elenco: a.chiave, etichetta: a.etichetta || a.chiave, id, nome: nomeRiga(dopo ?? prima), pagina: e?.pagina || pagina,
    operazione, campi: operazione === 'aggiorna' ? campiInVolo(campiVeri(a, prima, dopo), prima, inviato).filter(k => !a.derivati?.includes(k)) : [], prima, dopo, baseLetta: true,
    stato: 'partita', inviato, ...(e?.daAttesa ? { daAttesa: e.daAttesa } : {}), errore: null, creata: e?.creata ?? ora, quando: e ? quandoDi(e) : ora, aggiornata: ora, tentativi: (e?.tentativi ?? 0) + 1,
  };
}

// Stato di una modifica in attesa dal tipo di errore del passo (motore.mjs, tipoErrore).
export const statoDaErrore = tipo => (tipo === 'rete' ? 'senza-risposta' : tipo === 'conflitto' ? 'in-conflitto' : 'rifiutata');

// Una modifica in attesa della stessa riga perde i campi che un passo ha appena portato nel database, o che una nuova modifica
// in attesa copre con un valore più recente: per ogni campo resta in attesa solo l'ultimo valore scelto, e le due cose non si
// contraddicono. Di un campo a voci escono solo quelle toccate dal passo. Una riga eliminata le toglie tutte. Restano quelle
// scelte dopo (`quando`): inviare una modifica vecchia non ne fa sparire una più recente, che dopo la rilettura risulta in
// conflitto e si decide a mano. E restano le creazioni: il loro id provvisorio può essere anche quello di un altro record (due
// vendite non riuscite hanno lo stesso numero).
function sostituite(registri, { finestra, elenco, id, campi, quando, tranne = null, ora, passo = null, aVoci = [] }) {
  const metti = [], togli = [];
  for (const r of registri.values()) {
    if (famiglia(r) !== 'attesa' || r.tipo !== 'moduli' || r.finestra !== finestra || r.elenco !== elenco || String(r.id) !== String(id) || r.chiave === tranne) continue;
    if (r.operazione === 'crea' || quandoDi(r) > quando) continue;
    if (campi === null) { togli.push(r.chiave); continue; }
    if (r.operazione !== 'aggiorna') continue;
    const suoi = campiDi(r), dopo = { ...r.dopo }, inviato = { ...r.inviato };
    let ridotte = false;
    const resta = suoi.filter(k => {
      if (!campi.includes(k)) return true;
      const s = scelteDi(k, r.prima, r.dopo, aVoci, r.inviato), t = s && scelteDi(k, passo?.prima, passo?.dopo, aVoci, passo?.inviato);
      // Un passo che riordina soltanto non sceglie nessuna voce, quindi non ne toglie.
      const sue = t ? s.sue.filter(x => !t.sue.includes(x)) : s && soloRiordino(passo?.prima?.[k], passo?.dopo?.[k]) ? s.sue : [];
      if (sue.length && sue.length < s.sue.length) {
        dopo[k] = conVoci(r.prima[k], s, sue); ridotte = true;
        if (voci(inviato[k])) inviato[k] = conVoci(r.prima[k], { a: voci(inviato[k]) }, sue);
      }
      return sue.length > 0;
    });
    if (!resta.length) togli.push(r.chiave);
    else if (ridotte || resta.length < suoi.length) metti.push({ ...r, campi: resta, dopo, ...(r.inviato ? { inviato } : {}), aggiornata: ora });
  }
  return { metti, togli };
}

// Esito di un passo: arrivato (true), rimandato (RIMANDA) o l'errore. `attuale`: valore dell'elenco nella pagina adesso.
// - arrivato: il record vivo esce; se la pagina l'ha cambiato ancora durante l'invio resta il resto, a partire dal valore
//   appena salvato.
// - rimandato o non supportato: torna «mai partita» (il valore non supportato lo toglie il motore, con il suo avviso). Non
//   se la modifica veniva dall'elenco di quelle in attesa (`daAttesa`, «Invia»): una riga già in attesa non esce mai perché il
//   pannello la rifiuta, torna con la stessa chiave e col motivo (consulente, 27/12/2026).
// - fallito: nasce una modifica in attesa coi soli campi che la pagina non ha cambiato di nuovo durante l'invio (quelli li
//   porta la modifica viva, che parte col giro dopo); il record vivo esce se la modifica in attesa lo copre tutto.
// `attesa`: la chiave della modifica in attesa nata da questo passo, se ce n'è una.
export function dopoPasso(registri, { finestra, adattatore: a, passo: p, esito, attuale, ora, n }) {
  const id = idPasso(a, p), chiave = chiaveViva(finestra, a.chiave, id), e = registri.get(chiave);
  const metti = [], togli = [], quando = e ? quandoDi(e) : ora, da = e?.daAttesa ?? null;
  const dopo = p.tipo === 'elimina' ? null : copia(p.dopo) ?? null;
  const altre = campi => { const s = sostituite(registri, { finestra, elenco: a.chiave, id, campi, quando, tranne: da, ora, passo: p, aVoci: a.aVoci }); metti.push(...s.metti); togli.push(...s.togli); };
  let viva = null;
  if (e) { viva = { ...e, stato: 'mai-partita', aggiornata: ora }; delete viva.inviato; delete viva.daAttesa; }
  if (esito === true) {
    if (p.tipo !== 'crea') altre(p.tipo === 'elimina' ? null : diversi(p.prima || {}, p.dopo || {}));
    if (!e) return { metti, togli };
    if (ug(e.dopo, dopo)) togli.push(chiave);
    else {
      const resto = e.dopo == null ? 'elimina' : dopo == null ? 'crea' : 'aggiorna';
      metti.push({ ...viva, prima: dopo, operazione: resto, campi: resto === 'aggiorna' ? campiVeri(a, dopo, e.dopo) : [] });
    }
    return { metti, togli };
  }
  let tipo = esito === RIMANDA ? 'rimanda' : tipoErrore(esito);
  // Una creazione non ha un valore nel database da confrontare: un 409 è un rifiuto, col suo motivo.
  if (tipo === 'conflitto' && p.tipo === 'crea') tipo = 'rifiuto';
  if (tipo === 'rimanda' || (tipo === 'non-supportato' && !da)) { if (viva) metti.push(viva); return { metti, togli }; }
  const riga = rigaDi(a.tipo, attuale, id);
  const comune = {
    tipo: 'moduli', finestra, elenco: a.chiave, etichetta: a.etichetta || a.chiave, id, pagina: e?.pagina || '', baseLetta: true,
    stato: statoDaErrore(tipo), errore: { tipo, messaggio: String(esito?.message ?? '').trim(), stato: esito?.stato ?? null },
    creata: e?.creata ?? ora, quando, aggiornata: ora, tentativi: e?.tentativi ?? 1,
  };
  let attesa = null, copre = true, nata = null;
  if (p.tipo === 'aggiorna') {
    const tutti = campiVeri(a, p.prima, p.dopo);
    const fermi = riga === undefined ? [] : tutti.filter(k => ug(riga?.[k], p.dopo?.[k]));
    copre = fermi.length === tutti.length;
    if (fermi.length) attesa = { ...comune, nome: nomeRiga(p.dopo), operazione: 'aggiorna', campi: fermi, prima: copia(p.prima) ?? null, dopo };
  } else if (p.tipo === 'crea') {
    if (riga !== undefined) attesa = { ...comune, nome: nomeRiga(riga), operazione: 'crea', campi: [], prima: null, dopo: copia(riga) };
  } else if (riga === undefined) {
    attesa = { ...comune, nome: nomeRiga(p.prima), operazione: 'elimina', campi: [], prima: copia(p.prima) ?? null, dopo: null };
  }
  if (attesa) {
    const nuova = { chiave: da ?? chiaveAttesa(finestra, n), ...attesa };
    // Una nuova eliminazione non riuscita sostituisce quella vecchia della stessa riga.
    if (attesa.operazione === 'aggiorna') altre(attesa.campi);
    else if (attesa.operazione === 'elimina') togli.push(...[...registri.values()].filter(r => famiglia(r) === 'attesa' && r.tipo === 'moduli' && r.finestra === finestra && r.elenco === a.chiave && String(r.id) === id && r.operazione === 'elimina').map(r => r.chiave));
    metti.push(nuova);
    nata = nuova.chiave;
  }
  if (e) { if (copre || p.tipo !== 'aggiorna') togli.push(chiave); else metti.push(viva); }
  return { metti, togli, attesa: nata };
}

/* ───────────── Confronto col database ───────────── */

// Come confronta il server: senza spazi ai bordi; posta, codici e indirizzi delle pagine senza maiuscole (li riscrive lui);
// vuoto e assente uguali. Altrimenti ciò che è già arrivato sembrerebbe cambiato da qualcun altro.
const norma = (k, v) => {
  if (typeof v !== 'string') return v ?? null;
  const x = v.trim();
  return x === '' ? null : ['email', 'code', 'path'].includes(k) ? x.toLowerCase() : x;
};
const stesso = (k, a, b) => uguali(norma(k, a), norma(k, b));
const partito = (r, k, v) => !!r.inviato && stesso(k, v, r.inviato[k]);
// I campi di un record tolto dalla pagina che nel database non sono più com'erano.
export const cambiatiAltrove = (r, riga, { derivati = [] } = {}) => [...new Set([...Object.keys(r.prima || {}), ...Object.keys(riga || {})])]
  .filter(k => !derivati.includes(k) && !stesso(k, r.prima?.[k], riga?.[k]) && !partito(r, k, riga?.[k]));

// Regola unica del confronto (consulente, 27/12/2026), sui soli campi della modifica, a tre vie. Per ogni campo: il database
// ha il valore voluto → arrivato; ha il valore di partenza (o quello già partito senza risposta) → da inviare; altro →
// conflitto. Esito: «arrivata» (tutti arrivati: il record esce), «pulita» (si può inviare), «conflitto», «sparita» (una
// modifica di un record che il database non ha più: rimessa nello stato diventerebbe una creazione, si può solo scartare).
// Creazione: sempre «pulita». Un record con lo stesso id non prova niente: gli id provvisori degli ordini sono numeri in fila,
// e due vendite non riuscite ne hanno uno solo (la seconda, salvata, faceva sparire la prima). Eliminazione: «arrivata» se il
// record non c'è più, «pulita» se è ancora com'era, altrimenti conflitto. `derivati`: campi che cambia solo la pagina o il
// server (vedi daRegistrare): non contano. `aVoci`: campi confrontati voce per voce, solo su quelle della modifica.
export function confronta(r, riga, { derivati = [], aVoci = [] } = {}) {
  if (r.operazione === 'crea') return 'pulita';
  if (r.operazione === 'elimina') return riga == null ? 'arrivata' : cambiatiAltrove(r, riga, { derivati }).length ? 'conflitto' : 'pulita';
  if (riga == null) return 'sparita';
  const campi = campiDi(r).filter(k => !derivati.includes(k));
  let arrivati = 0;
  for (const k of campi) {
    const v = riga[k], s = scelteDi(k, r.prima, r.dopo, aVoci, r.inviato), ora = s && voci(v);
    if (ora) {
      const inVolo = voci(r.inviato?.[k]), restano = s.sue.filter(x => !ug(ora.get(x), s.a.get(x)));
      if (restano.some(x => !ug(ora.get(x), s.da.get(x)) && !(inVolo && ug(ora.get(x), inVolo.get(x))))) return 'conflitto';
      if (!restano.length) arrivati++;
      continue;
    }
    if (stesso(k, v, r.dopo?.[k])) arrivati++;
    else if (!stesso(k, v, r.prima?.[k]) && !partito(r, k, v)) return 'conflitto';
  }
  return arrivati === campi.length ? 'arrivata' : 'pulita';
}

// La modifica in attesa «in conflitto» (il valore nel database è cambiato, o il record non c'è più) ricorda com'era prima:
// se il database torna com'era, si può di nuovo inviare.
export const inConflitto = (r, tipo, ora) => ({ ...r, stato: 'in-conflitto', errore: { tipo, messaggio: '', stato: null }, primaDelConflitto: r.primaDelConflitto ?? { stato: r.stato, errore: r.errore ?? null }, aggiornata: ora });
export function senzaConflitto(r, ora) {
  const { primaDelConflitto: p, ...resto } = r;
  if (p && p.stato !== 'in-conflitto') return { ...resto, ...p, aggiornata: ora };
  // Rifiutata dal server come conflitto (409, 412) ma il valore di partenza è ancora quello: conta il motivo del server.
  const messaggio = (p?.errore ?? r.errore)?.messaggio;
  return { ...resto, stato: messaggio ? 'rifiutata' : 'non-inviata', errore: messaggio ? { tipo: 'rifiuto', messaggio, stato: null } : null, aggiornata: ora };
}

// Dopo una lettura riuscita di un elenco: le modifiche in attesa di quell'elenco che il database ha già escono; quelle che
// non si possono più inviare così come sono diventano «in conflitto», quelle che si possono di nuovo non lo sono più.
export function riconcilia(registri, { finestra, elenco, righe, tipo, derivati, aVoci, ora, vecchia = () => false, inViaggio = () => false }) {
  const rimandate = [], viaggi = [], restano = new Map(registri);
  const mie = [...registri.values()].filter(r => famiglia(r) === 'attesa' && r.tipo === 'moduli' && r.elenco === elenco && r.finestra === finestra);
  // Dalla più recente: una modifica che il database ha già toglie alle più vecchie ciò che copre, come se il suo passo fosse appena
  // riuscito. Se no, scelto «sì» e poi di nuovo «no» a server fermo, il «no» usciva perché già vero e «Invia» del «sì» rimasto lo
  // disfaceva (sedute casuali, 30/12/2026).
  for (const { chiave } of mie.sort((a, b) => quandoDi(b) - quandoDi(a))) {
    const r = restano.get(chiave);
    if (!r) continue;
    // `vecchia(r)`: la lettura è partita prima dell'ultima scrittura di chi ha lasciato la modifica (moduli.js, riconciliaLetti).
    if (vecchia(r)) { rimandate.push(chiave); continue; }
    const esito = confronta(r, rigaDi(tipo, righe, r.id), { derivati, aVoci });
    if (esito === 'arrivata') {
      // `inViaggio(r)`: la richiesta partita dalla finestra chiusa, con un altro valore, può ancora arrivare: il record aspetta.
      if (inViaggio(r)) { viaggi.push(chiave); continue; }
      restano.delete(chiave);
      const s = sostituite(restano, { finestra, elenco, id: r.id, campi: r.operazione === 'elimina' ? null : campiDi(r), quando: quandoDi(r), ora, passo: r, aVoci });
      for (const k of s.togli) restano.delete(k);
      for (const x of s.metti) restano.set(x.chiave, x);
    } else if (esito === 'pulita') { if (r.stato === 'in-conflitto') restano.set(chiave, senzaConflitto(r, ora)); }
    else if (r.stato !== 'in-conflitto' || r.errore?.tipo !== esito) restano.set(chiave, inConflitto(r, esito, ora));
  }
  return { metti: [...restano.values()].filter(r => registri.get(r.chiave) !== r), togli: [...registri.keys()].filter(k => !restano.has(k)), rimandate, viaggi };
}

// La finestra chiusa aveva in volo un valore e poi il titolare ne aveva scelto un altro (una nota cambiata e subito rimessa com'era).
// Se il server sta ancora scrivendo quando si rilegge, il database sembra già a posto e un attimo dopo prende il valore disfatto.
export const VIAGGIO = 60000;
export const partitoAltro = r => r.operazione === 'aggiorna' && !!r.inviato && campiDi(r).some(k => !stesso(k, r.inviato[k], r.dopo?.[k]));

// Una modifica viva di un elenco appena letto per la prima volta (era un'ombra) o di un record che il database non ha più
// (ribasa, `caduti`): la pagina mostra ora i valori del database, la modifica diventa in attesa.
export function inAttesa(r, { finestra, n, ora, stato = 'non-inviata', errore = null }) {
  const nuovo = { ...r, chiave: chiaveAttesa(finestra, n), finestra, stato, errore, aggiornata: ora };
  delete nuovo.inviato;
  return nuovo;
}

/* ───────────── Finestre chiuse ───────────── */

// Record di finestre chiuse (nessun lucchetto vivo). Senza Web Locks (`vive` null) ogni altra finestra conta come chiusa.
export const orfane = (tutte, vive, mia) => (tutte || []).filter(r => r?.finestra && r.finestra !== mia && !vive?.has(r.finestra));

// Record di una finestra chiusa preso da questa finestra. Una modifica viva diventa in attesa: «non inviata» se non era
// partita, «senza risposta» se era in volo (il confronto conta il valore partito, `inviato`, come già in viaggio). Le voci
// della coda del catalogo le prende il catalogo (catalogo.js), una sola voce per prodotto: qui null.
export function adotta(r, mia, n) {
  const f = famiglia(r);
  if (f === 'coda' || !f) return null;
  const nuovo = { ...r, chiave: chiaveAttesa(mia, n), finestra: mia };
  delete nuovo.daAttesa; delete nuovo.alias;
  if (f === 'viva') {
    nuovo.stato = r.stato === 'partita' ? 'senza-risposta' : 'non-inviata';
    nuovo.errore = r.stato === 'partita' ? { tipo: 'rete', messaggio: '', stato: null } : null;
  }
  return nuovo;
}

// Gli id di un record come li chiama un'altra finestra. Un record creato da una pagina tiene lì il suo id provvisorio, e ogni
// finestra conosce solo i suoi (alias in moduli.js): `di(id)` dà l'id usato qui. Si traducono l'id del record, la pagina da cui
// viene e i soli campi che citano altri record: una nota che per caso è uguale a un id resta com'è.
const RIFERIMENTI = new Set(['id', 'customer', 'order', 'stockist', 'product', 'products', 'pid', 'ref']);
export function traduci(r, di) {
  const giro = (v, campo) => {
    if (Array.isArray(v)) return v.map(x => giro(x, campo));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, giro(x, k)]));
    return typeof v === 'string' && RIFERIMENTI.has(campo) ? di(v) : v;
  };
  const nuovo = { ...r, id: di(String(r.id)), pagina: String(r.pagina ?? '').split('/').map(di).join('/'), prima: giro(r.prima), dopo: giro(r.dopo) };
  if (r.inviato !== undefined) nuovo.inviato = giro(r.inviato);
  return nuovo;
}

/* ───────────── «Invia» ───────────── */

// Id provvisorio per rimandare una creazione: il suo se nessuno lo usa, altrimenti «<id>-2», «<id>-3»…
export function idLibero(id, occupato) {
  if (!occupato(id)) return id;
  let n = 2;
  while (occupato(`${id}-${n}`)) n++;
  return `${id}-${n}`;
}

// La modifica rimessa nel valore attuale dell'elenco: solo i suoi campi (una modifica), la riga (una creazione, sempre
// aggiunta e mai sopra un'altra), la riga tolta (un'eliminazione). Una modifica di un record che non c'è più non si rimette:
// diventerebbe una creazione. Di un campo a voci (`aVoci`) si rimettono solo quelle della modifica.
export function applicaAttesa(valore, r, { tipo, aVoci } = {}) {
  const campi = campiDi(r);
  const conCampi = x => {
    const y = copia(x) ?? {};
    for (const k of campi) { if (r.dopo?.[k] === undefined) delete y[k]; else y[k] = copia(volutoSu(r, k, y[k], aVoci)); }
    return y;
  };
  if (tipo === 'oggetto') return conCampi(valore);
  const elenco = copia(Array.isArray(valore) ? valore : []), i = elenco.findIndex(x => String(x?.id) === String(r.id));
  if (r.operazione === 'crea') { if (i >= 0) throw new Error(`id già usato: ${r.id}`); elenco.unshift(copia(r.dopo)); return elenco; }
  if (r.operazione === 'elimina') return i >= 0 ? elenco.filter((_, j) => j !== i) : elenco;
  if (i < 0) throw new Error(t('Il record non c’è più nel database.'));
  elenco[i] = conCampi(elenco[i]);
  return elenco;
}

/* ───────────── Catalogo ───────────── */

const paginaProdotto = id => `#/products/catalogue/${encodeURIComponent(id)}`;
// `motivo`: perché non parte, com'è scritto nella pagina Prodotti (server che non risponde).
const erroreRete = motivo => (motivo ? { tipo: 'rete', messaggio: motivo, stato: null } : null);
export const recordCoda = ({ finestra, id, nome = '', voce, stato = 'in-coda', motivo = '', ora, creata }) => ({
  chiave: chiaveCoda(finestra, id), tipo: 'catalogo', finestra, elenco: 'products', etichetta: t('prodotti'), id: String(id), nome: String(nome || id),
  pagina: paginaProdotto(id), voce: copia(voce), stato, errore: erroreRete(motivo), creata: creata ?? ora, aggiornata: ora,
});

// Voce della coda di una finestra chiusa, presa da questa (catalogo.js, adottaCoda): resta da parte, con una chiave sua, finché
// il catalogo è letto e qui quel prodotto non ha altre modifiche in coda (catalogo.js, riprendi). Così si vede anche a server
// spento, e due voci dello stesso prodotto non si fondono mai.
export const codaRipresa = (r, { finestra, n, ora }) => ({ ...r, chiave: `${chiaveCoda(finestra, r.id)}~${n}`, finestra, stato: 'in-coda', errore: null, ripresa: true, aggiornata: ora });

// La coda del catalogo nel diario, così com'è (flag `inviato` compresi: una ripetizione dopo una risposta persa non diventa un
// 412 e non conta due volte una variazione). `stato`: «in-coda» o «in-riprova» (salvataggio sospeso, server che non risponde).
export function allineaCoda(registri, { finestra, coda, nome = id => id, stato = 'in-coda', motivo = '', ora }) {
  const metti = [], togli = [], viste = new Set();
  for (const [id, voce] of coda || []) {
    const chiave = chiaveCoda(finestra, id), e = registri.get(chiave);
    viste.add(chiave);
    if (e && e.stato === stato && uguali(e.voce, voce) && uguali(e.errore ?? null, erroreRete(motivo))) continue;
    metti.push(recordCoda({ finestra, id, nome: nome(id), voce, stato, motivo, ora, creata: e?.creata }));
  }
  for (const e of registri.values()) if (famiglia(e) === 'coda' && e.finestra === finestra && !e.ripresa && !viste.has(e.chiave)) togli.push(e.chiave);
  return { metti, togli };
}

// Parte di una modifica del catalogo rifiutata dal server (collegamento.mjs, svuotaCoda: `parte`): resta in attesa, si può
// solo scartare (consulente, 27/12/2026); l'avviso di oggi resta. `mancante`: il prodotto non è più nel catalogo.
export const attesaDaScarto = ({ finestra, n, scarto, ora }) => ({
  chiave: chiaveAttesa(finestra, n), tipo: 'catalogo', finestra, elenco: 'products', etichetta: t('prodotti'), id: String(scarto.id), nome: String(scarto.nome || scarto.id),
  pagina: scarto.mancante ? '' : paginaProdotto(scarto.id), voce: copia(scarto.parte) ?? { campi: {}, movimenti: [] }, stato: scarto.conflitto ? 'in-conflitto' : 'rifiutata',
  errore: { tipo: scarto.mancante ? 'sparita' : scarto.conflitto ? 'conflitto' : 'rifiuto', messaggio: String(scarto.motivo ?? '').trim(), stato: scarto.conflitto ? 412 : null }, creata: ora, aggiornata: ora,
});

/* ───────────── Elenco in «Origine dei dati» ───────────── */

// Record da mostrare: le modifiche in attesa, le voci del catalogo che aspettano il server (salvataggio sospeso, o riprese da
// una finestra chiusa) e le modifiche fatte su un elenco mai letto (server spento all'apertura), che possono aspettare a
// lungo. Le altre modifiche vive no: durano i 300 ms prima dell'invio, o il volo della richiesta.
export const daVedere = r => famiglia(r) === 'attesa' || (famiglia(r) === 'coda' && (r.stato === 'in-riprova' || !!r.ripresa)) || (famiglia(r) === 'viva' && r.baseLetta === false);
export const daMostrare = (registri, finestra) => [...(registri?.values?.() ?? [])]
  .filter(r => r.finestra === finestra && daVedere(r))
  .sort((a, b) => (a.creata || 0) - (b.creata || 0) || String(a.chiave).localeCompare(String(b.chiave)));

/* ───────────── Diario: i record di questa finestra, in memoria e nell'archivio ───────────── */

// Una sola catena di scritture in serie: una scrittura alla volta, e i cambi chiesti mentre una è in corso partono insieme
// subito dopo (un lotto: per ogni chiave conta l'ultimo cambio), così i tasti premuti in fila non accodano una transazione
// ciascuno. La promessa di scrivi() si risolve quando il lotto che contiene i suoi cambi è nell'archivio, o quando la
// scrittura è fallita: l'errore va a `errore`, mai ingoiato in silenzio, e la catena continua. In memoria il cambio vale
// subito. L'archivio: { tutte(): Promise<record[]>, scrivi(metti, togli): Promise }.
// Un archivio che non risponde entro `scadenza` conta come non riuscito: la richiesta al server parte lo stesso, perché
// salvare nel database vale più del diario. Ciò che non è arrivato sul disco si ritenta col lotto successivo.
export const entro = (lavoro, ms) => new Promise((si, no) => {
  const fine = setTimeout(() => no(new Error(t('il disco non risponde'))), ms);
  Promise.resolve(lavoro).then(si, no).finally(() => clearTimeout(fine));
});

export class Diario {
  constructor(archivio, { errore = () => {}, riuscita = () => {}, cambiati = () => {}, scadenza = 5000, riprova = 15000 } = {}) {
    this.archivio = archivio;
    this.scadenza = scadenza;
    this.riprova = riprova;
    this.registri = new Map();
    this.catena = Promise.resolve();
    this.lotto = null;
    this.prossimi = new Map();
    this.daTogliere = new Set();
    this.errore = errore;
    this.riuscita = riuscita;
    this.cambiati = cambiati;
  }

  scrivi({ metti = [], togli = [] } = {}) {
    if (!metti.length && !togli.length) return this.lotto ?? this.catena;
    const m = metti.map(r => copia(r)), g = [...new Set(togli)].filter(k => !m.some(r => r.chiave === k));
    for (const k of g) { this.registri.delete(k); this.prossimi.delete(k); this.daTogliere.add(k); }
    for (const r of m) { this.registri.set(r.chiave, r); this.daTogliere.delete(r.chiave); this.prossimi.set(r.chiave, r); }
    const lotto = this.accoda();
    this.cambiati();
    return lotto;
  }

  // Un lotto alla volta, con tutto ciò che il disco non ha ancora. Se non riesce si riprova ogni 15 secondi finché il disco torna:
  // prima si riprovava solo alla modifica seguente, e l'ultima cosa fatta restava solo in memoria. Chiudendo ore dopo si perdeva, e
  // una spesa salvata intanto ricompariva da inviare (riverifica del 30/12/2026).
  accoda() {
    if (this.lotto) return this.lotto;
    this.lotto = this.catena.then(async () => {
      const metti = [...this.prossimi.values()], togli = [...this.daTogliere];
      this.prossimi.clear(); this.daTogliere.clear(); this.lotto = null;
      try { await entro(this.archivio.scrivi(metti, togli), this.scadenza); this.riuscita(); } catch (e) {
        // Al prossimo lotto, se intanto non è cambiato (vale l'ultimo valore in memoria).
        for (const r of metti) if (this.registri.get(r.chiave) === r) this.prossimi.set(r.chiave, r);
        for (const k of togli) if (!this.registri.has(k)) this.daTogliere.add(k);
        clearTimeout(this.timer);
        this.timer = setTimeout(() => { if (this.prossimi.size || this.daTogliere.size) this.accoda(); }, this.riprova);
        this.timer?.unref?.(); // in Node (le prove) non tiene aperto il processo
        this.errore(e, true);
      }
    });
    return this.catena = this.lotto;
  }

  // Record presi da una finestra chiusa: entrano in memoria solo quando il disco li ha scritti, altrimenti col disco pieno la
  // stessa modifica verrebbe ripresa a ogni controllo, ogni volta con una chiave nuova. Se non riesce resta dov'era. Un disco lento
  // può rispondere dopo la scadenza: i record ormai sono intestati a questa finestra, quindi entrano in memoria allora. Prima non
  // entravano più, e nessuno li mostrava né li mandava finché restava aperta (riverifica del 30/12/2026). `tardi(record)` lo dice a chi
  // li ha chiesti, che intanto ha già rinunciato: vanno ancora confrontati col database.
  async prendi(metti, togli, tardi = () => {}) {
    await (this.lotto ?? this.catena);
    let scaduta = false;
    await entro(Promise.resolve(this.archivio.scrivi(metti, togli)).then(() => {
      for (const r of metti) this.registri.set(r.chiave, copia(r));
      if (metti.length) this.cambiati();
      if (scaduta && metti.length) tardi(metti);
    }), this.scadenza).catch(e => { scaduta = true; throw e; });
  }

  mie(finestra) { return [...this.registri.values()].filter(r => r.finestra === finestra); }
}
