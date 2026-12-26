import { consigliata, daImportare, domandaScollega, escapeHtml, faQualcosa, htmlCampi, htmlEsempi, htmlPassi, htmlRiepilogo, modoAccesso, nomeTipo, partiEsito, testoControllo, testoEsito, valoriConPrefisso } from "./viste.mjs";
import { t, lingua, locale, dizionari } from "../lingua/lingua.mjs";
import { scritturaVietata } from "../moduli/modalita.mjs";
import { fusoAttivo } from "../moduli/fuso.mjs";

// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/connettori.mjs.
const categories = { social: t("Social"), messaggi: t("Messaggi"), spedizioni: t("Spedizioni"), pagamenti: t("Pagamenti"), contabilita: t("Contabilità"), email: t("Email"), negozi: t("Negozi online"), ai: t("IA"), analisi: t("Analisi") };
const statusLabels = { non_collegato: t("Non collegato"), da_collegare: t("Da completare"), collegato: t("Collegato"), errore: t("Da sistemare") };

// Testi del server in inglese → italiano del pannello. Ciò che manca nella mappa resta com'è (i testi nuovi sono già in italiano).
// Con il pannello in inglese le mappe non si usano: i testi inglesi del server restano com'erano e quelli italiani passano da
// t() se hanno la voce in lingua/testi/connettori.mjs (dalServer).
const descrizioni = {
  instagram: "Pubblica contenuti e rispondi a commenti e messaggi diretti.",
  facebook: "Gestisci Pagine, Messenger, cataloghi e tag prodotto di Instagram.",
  tiktok: "Pubblica video e leggi i risultati dei contenuti.",
  pinterest: "Pubblica pin e collega il catalogo prodotti.",
  google: "YouTube, Merchant Center e statistiche del sito con un unico accesso.",
  linkedin: "Pubblica aggiornamenti aziendali e trova nuovi partner.",
  x: "Pubblica post e leggi le interazioni.",
  whatsapp: "Conversazioni con i clienti e notifiche degli ordini.",
  telegram: "Bot per i messaggi dei clienti: le chat private arrivano nella casella Chat. Usalo solo per questo.",
  chat_sito: "Finestra di chat per il sito del negozio: i messaggi arrivano in Chat e le risposte tornano nella stessa finestra. I messaggi passano da un progetto Supabase dedicato, così questo computer non è mai esposto a Internet.",
  casella_email: "Indirizzo email del negozio: le email dei clienti arrivano in Chat e le risposte partono nello stesso filo. Funziona con Gmail, Aruba, Libero, Register.it, iCloud e Yahoo; Outlook e Microsoft 365 non sono ancora supportati.",
  sendcloud: "Etichette, tracciamento e resi con Poste, BRT, GLS e altri corrieri.",
  stripe: "Pagamenti online, rimborsi e pagamenti in negozio.",
  "fatture-in-cloud": "Fatture ai clienti e documenti dei fornitori.",
  brevo: "Email transazionali, campagne e SMS.",
  resend: "Email transazionali per conferme, inviti e avvisi.",
  shopify: "Importa prodotti, scorte, clienti e ordini da un negozio Shopify.",
  woocommerce: "Importa prodotti, scorte, clienti e ordini da un sito WordPress.",
  anthropic: "Assistente IA per vendite, clienti e testi dei prodotti.",
  plausible: "Statistiche del sito rispettose della privacy.",
};
const etichette = {
  "Application ID": "ID applicazione", "Application secret key": "Chiave segreta dell'applicazione", "Bot token": "Token del bot", "Project URL": "URL del progetto",
  "Secret key": "Chiave segreta", "Name shown to visitors": "Nome mostrato ai visitatori", "Email address": "Indirizzo email",
  "Sender name": "Nome mittente", "Username": "Nome utente", "IMAP server": "Server IMAP", "IMAP port": "Porta IMAP", "SMTP server": "Server SMTP",
  "SMTP port": "Porta SMTP", "Sender check server": "Server di verifica mittente",
};
const nomi = { "Site chat": "Chat del sito", "Shop mailbox": "Casella email del negozio", "Google and YouTube": "Google e YouTube", "Test service": "Servizio di prova", "Local only": "Solo locale" };
const aiuti = {
  "From the service's developer dashboard": "Dalla console sviluppatori del servizio",
  "From @BotFather": "Da @BotFather",
  "Leave empty to use the email address": "Lascia vuoto per usare l'indirizzo email",
  "Signs the replies in the chat window": "Firma le risposte nella finestra di chat",
  "The address customers write to": "L'indirizzo a cui scrivono i clienti",
  "Shown to customers next to the address": "Mostrato ai clienti accanto all'indirizzo",
  "The chat project's address, in Supabase under Project Settings": "Indirizzo del progetto chat, in Supabase › Project Settings",
  "Project Settings → API Keys: the secret key, never the publishable one": "Project Settings → API Keys: la chiave segreta, mai quella pubblicabile",
  "465 (SSL) or 587 (STARTTLS)": "465 (SSL) oppure 587 (STARTTLS)",
  "Gmail, iCloud and Yahoo: an app password (needs two-step verification). Aruba, Libero and Register.it: the mailbox password": "Gmail, iCloud e Yahoo: una password per le app (serve la verifica in due passaggi). Aruba, Libero e Register.it: la password della casella",
  "Optional: the name your mail server writes in Authentication-Results, to tell customers' real addresses from forged ones": "Facoltativo: il nome che il tuo server di posta scrive in Authentication-Results, per distinguere gli indirizzi veri dei clienti da quelli falsi",
  "The test value is in the project README": "Il valore di prova è nel README del progetto",
};
const errori = {
  "Credentials rejected by the service": "Credenziali rifiutate dal servizio",
  "Service unreachable": "Servizio non raggiungibile",
  "This service has no connection test": "Questo servizio non ha una prova di collegamento",
  "Too many requests: try again shortly": "Troppe richieste: riprova tra poco",
  "Sign in to the service first": "Accedi prima al servizio",
  "Service not set up yet": "Servizio non ancora configurato",
  "Renewal failed: sign in again": "Rinnovo non riuscito: accedi di nuovo",
  "Invalid address": "Indirizzo non valido: scrivilo completo, per esempio https://tuosito.it",
  "The site must use https": "Il sito deve usare https:// (non http://)",
  "Use a site address without credentials, query or fragment": "Usa l'indirizzo del sito senza nome utente, parametri (?…) o frammenti (#…)",
  "A public site is required, not an internal address": "Serve un sito pubblico su Internet, non un indirizzo della rete locale",
  "Enter a valid email address": "Scrivi un indirizzo email valido",
  "Enter only the server name, for example imap.gmail.com": "Scrivi solo il nome del server, per esempio imap.gmail.com",
  "Ports are numbers, for example 993": "Le porte sono numeri, per esempio 993",
  // Esiti della prova dei canali della casella Chat (backend: modules/conversazioni/canali)
  "The mail server can't be reached": "Il server di posta non è raggiungibile",
  "The mail server is busy: try again later": "Il server di posta è occupato: riprova più tardi",
  "The mailbox refused the username or password": "La casella ha rifiutato nome utente o password",
  "The server's security certificate is not valid": "Il certificato di sicurezza del server non è valido",
  "Login not offered by the server": "Il server non offre l'accesso",
  "This server is not reachable on the public internet": "Questo server non è raggiungibile da Internet",
  "Run the latest chat SQL on the project": "Esegui sul progetto l'ultimo SQL della chat",
  "The chat project refused the secret key": "Il progetto della chat ha rifiutato la chiave segreta",
  "The name shown to visitors can be at most 100 characters": "Il nome mostrato ai visitatori può avere al massimo 100 caratteri",
  "The site chat can't be reached": "La chat del sito non è raggiungibile",
  "The site chat is not responding: try again shortly": "La chat del sito non risponde: riprova tra poco",
  "The site chat refused the request": "La chat del sito ha rifiutato la richiesta",
  "Telegram can't be reached": "Telegram non è raggiungibile",
  "Telegram is limiting requests: try again shortly": "Telegram sta limitando le richieste: riprova tra poco",
  "Telegram refused the bot token": "Telegram ha rifiutato il token del bot",
};
const inglese = lingua() === "en";
// Testo del server nato in italiano (guide, note, etichette, uso…): in inglese la voce di EN, se c'è; altrimenti com'è.
const dalServer = (testo) => (inglese && testo && dizionari.EN.has(testo) ? t(testo) : testo);
const it = (mappa, testo) => (inglese ? dalServer(testo) : (testo && mappa[testo]) || (testo && testo.replace(/^The service responded with error (\d+)$/, "Il servizio ha risposto con errore $1").replace(/^Fill in the (.+) field$/, "Compila il campo $1")) || testo);
const traduciCampo = (c) => (inglese
  ? { ...c, etichetta: dalServer(c.etichetta), aiuto: dalServer(c.aiuto), ...(c.opzioni ? { opzioni: c.opzioni.map((o) => ({ ...o, etichetta: dalServer(o.etichetta) })) } : {}) }
  : { ...c, etichetta: etichette[c.etichetta] || c.etichetta, aiuto: it(aiuti, c.aiuto) });
const traduciPassi = (passi) => (inglese && passi ? passi.map((p) => ({ ...p, testo: dalServer(p.testo) })) : passi);
const traduci = (item) => ({
  ...item,
  nome: inglese ? dalServer(item.nome) : nomi[item.nome] || item.nome,
  fornitore: inglese ? dalServer(item.fornitore) : nomi[item.fornitore] || item.fornitore,
  descrizione: inglese ? dalServer(item.descrizione) : descrizioni[item.id] || item.descrizione,
  errore: it(errori, item.errore),
  campi: (item.campi || []).map(traduciCampo),
  app: item.app ? { ...item.app, campi: (item.app.campi || []).map(traduciCampo) } : null,
  guida: inglese && item.guida ? { ...item.guida, app: traduciPassi(item.guida.app), collega: traduciPassi(item.guida.collega), note: item.guida.note?.map(dalServer) } : item.guida,
});

class IshtarConnectors extends HTMLElement {
  connectedCallback() {
    this.view = "disponibili"; this.category = "tutti"; this.search = ""; this.items = []; this.busy = false;
    this.onRoute = () => this.syncRoute(); window.addEventListener("hashchange", this.onRoute);
    this.renderLoading(); this.load(); this.syncRoute();
  }
  disconnectedCallback() { window.removeEventListener("hashchange", this.onRoute); this.dialog?.close(); }
  renderLoading() { this.innerHTML = `<div class="il-con-loading" role="status">${t("Caricamento connettori…")}</div>`; }
  async request(path, method = "GET", body) {
    if (scritturaVietata(path, method)) throw new Error(t("In «Dati demo» le app non si collegano e non importano: passa a «Dati reali»."));
    const response = await fetch(path, { method, headers: { "X-Ishtar-Local": "1", ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(it(errori, data.message || data.error) || t("Richiesta non riuscita ({stato})", { stato: response.status }));
    if (data.esito && !data.esito.ok) data.esito.errore = it(errori, data.esito.errore);
    return data;
  }
  async load() {
    this.loading = true;
    try { this.items = ((await this.request("/api/connectors")).connettori || []).map(traduci); this.error = ""; }
    catch (error) { this.error = error.message || t("Backend non raggiungibile"); }
    finally { this.loading = false; this.render(); }
  }
  syncRoute() {
    const apps = /^#\/apps(?:\/|\?|$)/.test(location.hash);
    // La pagina App del pannello originale resta sotto la nostra: la nasconde il foglio di stile finché c'è questo segno
    // (ticket 21). Nascosta prima del suo primo disegno, non fa più scorrere la finestra fino in fondo.
    document.documentElement.toggleAttribute("data-il-app", apps);
    if (!apps) { this.hide(); return; }
    // Ritorno dal login di un servizio: l'esito lo ha già letto lo script d'avvio in index.html, che ha messo l'indirizzo giusto.
    const ritorno = window.__ilRitornoApp;
    if (ritorno) {
      delete window.__ilRitornoApp;
      this.toast(ritorno === "collegato" ? t("Collegamento completato") : t("Accesso non completato"), ritorno !== "collegato");
    }
    const vista = /^#\/apps\/installed(?:\?|$)/.test(location.hash) ? "installate" : "disponibili";
    if (vista !== this.view) { this.view = vista; if (!this.loading) this.render(); }
    this.show();
  }
  show() {
    const view = document.querySelector(".view"); if (!view) { setTimeout(() => this.show(), 100); return; }
    if (this.parentElement !== view) view.append(this);
    this.style.display = "block";
  }
  hide() {
    this.style.display = "none"; this.dialog?.close();
    // Ticket 08 (22/12/2026): fuori da App l'elemento torna nel body, invece di restare nascosto dentro .view con il suo
    // titolo «App e connettori» (confondeva chi cercava il titolo della pagina aperta).
    if (this.parentElement !== document.body) document.body.append(this);
  }
  toast(text, error = false) {
    const toast = document.createElement("div"); toast.className = `il-con-toast${error ? " is-error" : ""}`; toast.setAttribute("role", "status"); toast.textContent = text;
    document.body.append(toast); setTimeout(() => toast.remove(), 4200);
  }
  get visible() {
    const query = this.search.trim().toLocaleLowerCase("it");
    return this.items.filter((item) => (this.view !== "installate" || item.stato !== "non_collegato" || item.app?.configurata) && (this.category === "tutti" || item.categoria === this.category) && (!query || `${item.nome} ${item.fornitore} ${item.descrizione}`.toLocaleLowerCase("it").includes(query)));
  }
  logo(item) {
    const initials = item.nome.split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
    const hasLogo = /^[a-z-]+$/.test(item.id) && item.id !== "demo";
    const logo = hasLogo ? `/ishtar-lab/connettori/loghi/${item.id}.${["sendcloud", "fatture-in-cloud"].includes(item.id) ? "png" : "svg"}` : "";
    return `<span class="il-con-logo" aria-hidden="true">${escapeHtml(initials)}${logo ? `<img src="${logo}" alt="" loading="lazy" onerror="this.remove()">` : ""}</span>`;
  }
  /** Una sola scheda in cima a Esplora, senza ricerca né categoria scelta. */
  htmlConsigliata() {
    if (this.view !== "disponibili" || this.search.trim() || this.category !== "tutti" || this.loading || this.error) return "";
    const scelta = consigliata(this.items); if (!scelta) return "";
    const { item, perche } = scelta;
    return `<section class="il-con-consigliata glass" aria-label="${escapeHtml(t("App consigliata"))}">${this.logo(item)}<div class="il-con-title"><p class="il-con-kicker">${t("CONSIGLIATA PER INIZIARE")}</p><h2>${escapeHtml(item.nome)}</h2><p>${escapeHtml(perche)}</p></div><button type="button" class="btn btn--primary" data-open="${escapeHtml(item.id)}">${t("Collega {nome}", { nome: escapeHtml(item.nome) })}</button></section>`;
  }
  /** Verifica e scollega dalla scheda, senza aprire il dialogo. */
  async verificaDaScheda(item, button) {
    button.disabled = true;
    try {
      const { esito } = await this.request(`/api/connectors/${encodeURIComponent(item.id)}/test`, "POST", {});
      this.toast(esito?.ok ? t("Accesso a {nome} funzionante", { nome: item.nome }) : `${item.nome}: ${esito?.errore || t("Verifica non riuscita.")}`, !esito?.ok);
    } catch (error) { this.toast(error.message, true); }
    await this.load();
  }
  async scollegaDaScheda(item, button) {
    if (!confirm(domandaScollega(item))) return;
    button.disabled = true;
    try { await this.request(`/api/connectors/${encodeURIComponent(item.id)}`, "DELETE"); this.toast(t("{nome} scollegato", { nome: item.nome })); }
    catch (error) { this.toast(error.message, true); }
    await this.load();
  }
  card(item) {
    const label = item.stato === "non_collegato" && item.app?.configurata ? t("App pronta") : statusLabels[item.stato] || t("Non collegato");
    const connected = item.stato === "collegato", broken = item.stato === "errore";
    const action = connected ? t("Gestisci") : broken ? t("Da sistemare") : item.stato === "da_collegare" || item.app?.configurata ? t("Completa") : t("Collega");
    const modo = modoAccesso(item);
    const attivo = faQualcosa(item);
    // In «Collegate» la scheda dice quando è stato controllato l'accesso e permette di rifarlo o di scollegare.
    const gestione = this.view === "installate" && item.stato !== "non_collegato";
    const id = escapeHtml(item.id), nome = escapeHtml(item.nome);
    return `<article class="il-con-card glass"><header>${this.logo(item)}<div class="il-con-title"><h3>${escapeHtml(item.nome)}</h3><small>${escapeHtml(categories[item.categoria] || t("Altro"))} · ${escapeHtml(item.fornitore)}</small></div><span class="il-con-pill ${escapeHtml(item.stato === "non_collegato" && item.app?.configurata ? "da_collegare" : item.stato)}">${escapeHtml(label)}</span></header><p>${escapeHtml(item.descrizione)}</p><p class="il-con-uso ${attivo ? "is-attivo" : ""}">${escapeHtml(dalServer(item.uso || ""))}</p>${gestione ? `<p class="il-con-controllo">${escapeHtml(testoControllo(item.ultimo_controllo))}${broken && item.errore ? ` · ${escapeHtml(item.errore)}` : ""}</p>` : ""}<footer><span>${item.id === "demo" ? t("Solo prova") : escapeHtml(modo.etichetta)}${item.fase === "vendite" ? ` · ${t("per le vendite")}` : ""}</span><span class="il-con-azioni">${connected && item.importa ? `<button type="button" class="btn btn--sm" data-import="${id}">${t("Importa")}</button>` : ""}${gestione ? `<button type="button" class="btn btn--sm" data-verifica="${id}" aria-label="${escapeHtml(t("Verifica l'accesso a {nome}", { nome: item.nome }))}">${t("Verifica")}</button><button type="button" class="btn btn--sm btn--ghost il-con-danger" data-scollega="${id}" aria-label="${escapeHtml(t("Scollega {nome}", { nome: item.nome }))}">${t("Scollega")}</button>` : ""}<button type="button" class="btn btn--sm ${connected || broken ? "btn--ghost" : "btn--primary"}" data-open="${escapeHtml(item.id)}">${action}</button></span></footer></article>`;
  }
  render() {
    if (!this.isConnected) return;
    const connectedCount = this.items.filter((x) => x.stato !== "non_collegato").length;
    const categoriesUsed = Object.keys(categories).filter((k) => this.items.some((x) => x.categoria === k));
    const notice = this.error ? `<p class="il-con-alert is-error" role="alert">${escapeHtml(this.error)} <button class="btn btn--sm" data-retry>${t("Riprova")}</button></p>` : "";
    const emptyText = this.view === "installate" && !connectedCount ? t("Non hai ancora collegato app. Scegline una in Esplora.") : t("Prova a cambiare ricerca o categoria.");
    this.innerHTML = `<section class="il-connectors"><header class="il-con-heading"><div><p class="il-con-kicker">${t("ISHTAR LAB · COLLEGAMENTI")}</p><h1>${t("App e connettori")}</h1><p>${t("Collega i tuoi servizi con l'accesso al tuo account o con una procedura guidata.")} ${t("Scollegarli non cancella i dati già importati.")}</p></div><span class="il-con-count">${connectedCount === 1 ? t("{n} collegato", { n: connectedCount }) : t("{n} collegati", { n: connectedCount })}</span></header>
      ${this.htmlConsigliata()}
      <div class="il-con-toolbar"><div class="il-con-tabs" role="group" aria-label="${escapeHtml(t("Vista"))}"><button type="button" data-view="installate" aria-pressed="${this.view === "installate"}">${t("Collegate")} <em>${connectedCount}</em></button><button type="button" data-view="disponibili" aria-pressed="${this.view === "disponibili"}">${t("Esplora")}</button></div><label class="il-con-search"><span aria-hidden="true">⌕</span><input type="search" aria-label="${escapeHtml(t("Cerca app"))}" placeholder="${escapeHtml(t("Cerca app o servizi…"))}" value="${escapeHtml(this.search)}"></label></div>
      <div class="il-con-categories" role="group" aria-label="${escapeHtml(t("Categoria"))}"><button type="button" data-category="tutti" aria-pressed="${this.category === "tutti"}">${t("Tutte")}</button>${categoriesUsed.map((key) => `<button type="button" data-category="${key}" aria-pressed="${this.category === key}">${categories[key]}</button>`).join("")}</div>
      ${notice}${this.loading ? `<p class="il-con-muted" role="status">${t("Aggiorno lo stato dei servizi…")}</p>` : ""}
      ${!this.loading && !this.error && !this.visible.length ? `<div class="il-con-empty glass"><span>⌁</span><h2>${this.view === "installate" && !connectedCount ? t("Nessun servizio collegato") : t("Nessun servizio trovato")}</h2><p>${emptyText}</p></div>` : ""}
      <div class="il-con-grid">${this.visible.map((item) => this.card(item)).join("")}</div>
      <p class="il-con-footnote">${t("Ogni scheda dice cosa fa davvero il connettore. Le credenziali restano cifrate sul server di questo PC. I login che richiedono un indirizzo HTTPS si accendono da soli quando Ishtar Lab sarà online.")}</p></section>`;
    this.bind();
  }
  bind() {
    this.querySelectorAll("[data-view]").forEach((button) => button.onclick = () => { location.hash = button.dataset.view === "installate" ? "#/apps/installed" : "#/apps/browse"; });
    this.querySelectorAll("[data-category]").forEach((button) => button.onclick = () => { this.category = button.dataset.category; this.render(); });
    const search = this.querySelector(".il-con-search input"); if (search) search.oninput = () => { const at = search.selectionStart; this.search = search.value; this.render(); const next = this.querySelector(".il-con-search input"); next?.focus(); next?.setSelectionRange(at, at); };
    this.querySelectorAll("[data-open]").forEach((button) => button.onclick = () => this.open(button.dataset.open));
    this.querySelectorAll("[data-import]").forEach((button) => button.onclick = () => { const item = this.items.find((x) => x.id === button.dataset.import); if (item) this.importa(item); });
    const daScheda = (attributo, azione) => this.querySelectorAll(`[data-${attributo}]`).forEach((button) => button.onclick = () => { const item = this.items.find((x) => x.id === button.dataset[attributo]); if (item) azione.call(this, item, button); });
    daScheda("verifica", this.verificaDaScheda); daScheda("scollega", this.scollegaDaScheda);
    this.querySelector("[data-retry]")?.addEventListener("click", () => this.load());
  }
  open(id) { const item = this.items.find((x) => x.id === id); if (item) this.modal(item); }
  nuovoDialogo(classe, etichetta) {
    this.dialog?.close(); this.dialog?.remove();
    const dialog = document.createElement("dialog"); dialog.className = `il-con-dialog modal glass ${classe}`; dialog.setAttribute("aria-label", etichetta);
    document.body.append(dialog); this.dialog = dialog;
    dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
    return dialog;
  }
  copia(dialog) {
    dialog.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async (e) => { try { await navigator.clipboard.writeText(b.dataset.copy); e.currentTarget.textContent = t("Copiato"); } catch { this.toast(t("Copia non disponibile: seleziona l'indirizzo manualmente"), true); } }));
  }
  ritorno(item) { return item.indirizzo_ritorno ? `<div class="il-con-field"><span>${t("Indirizzo di ritorno da registrare nell'app")}</span><div class="il-con-copy"><code>${escapeHtml(item.indirizzo_ritorno)}</code><button type="button" class="btn btn--sm" data-copy="${escapeHtml(item.indirizzo_ritorno)}">${t("Copia")}</button></div></div>` : ""; }
  sezioneApp(item) {
    if (!item.app) return "";
    const campi = htmlCampi(item.app.campi, "app:");
    const ritornoQui = item.modo !== "automatico" ? this.ritorno(item) : "";
    const modulo = `<form class="il-con-form" data-form="app">${campi.principali}${campi.avanzati}<button type="submit" class="btn ${item.app.configurata ? "" : "btn--primary"}">${t("Salva app")}</button></form>`;
    if (item.app.configurata) {
      const id = item.app.campi.find((c) => c.chiave === "client_id")?.valore;
      return `<section class="il-con-step"><h3>1 · ${t("App sviluppatore")}</h3><p class="il-con-ok">✓ ${item.app.origine === "server" ? t("Configurata nella configurazione del server") : t("Configurata una volta per tutte")}${id ? ` · <code>${escapeHtml(id)}</code>` : ""}</p>${item.app.origine === "pannello" ? `<details class="il-con-adv"><summary>${t("Modifica l'app")}</summary>${ritornoQui}${modulo}</details>` : ""}</section>`;
    }
    return `<section class="il-con-step"><h3>1 · ${t("App sviluppatore (una volta sola)")}</h3>${htmlPassi(item.guida?.app)}${ritornoQui}${modulo}</section>`;
  }
  pulsante(item, modo) {
    if (modo.azione === "login") return `<button type="submit" class="btn btn--primary il-con-wide">${t("Accedi con {nome}", { nome: escapeHtml(item.nome) })}</button>`;
    if (modo.azione === "collega") return `<button type="submit" class="btn btn--primary il-con-wide">${t("Collega {nome}", { nome: escapeHtml(item.nome) })}</button>`;
    if (modo.azione === "online") return `<button type="submit" class="btn il-con-wide" disabled>${t("Accedi con {nome}", { nome: escapeHtml(item.nome) })} · ${t("quando Ishtar sarà online")}</button>`;
    if (modo.azione === "app") return `<button type="submit" class="btn il-con-wide" disabled>${t("Prima configura l'app (passo 1)")}</button>`;
    return `<button type="submit" class="btn btn--primary il-con-wide">${t("Salva e verifica")}</button>`;
  }
  modal(item) {
    const dialog = this.nuovoDialogo("", item.nome);
    const modo = modoAccesso(item);
    const state = item.stato === "non_collegato" && item.app?.configurata ? t("App pronta") : statusLabels[item.stato] || statusLabels.non_collegato;
    const campi = htmlCampi(item.campi, "");
    const note = (item.guida?.note || []).map((n) => `<p class="il-con-alert">${escapeHtml(n)}</p>`).join("");
    const avanzate = `${campi.avanzati}${item.ambiti?.length ? `<p class="il-con-muted">${t("Permessi richiesti: {ambiti}", { ambiti: item.ambiti.map(escapeHtml).join(", ") })}</p>` : ""}${item.modo === "automatico" ? this.ritorno(item) : ""}${item.app?.configurata && item.app.origine === "pannello" ? `<button type="button" class="btn btn--sm il-con-danger" data-forget>${t("Rimuovi l'app sviluppatore")}</button>` : ""}`;
    const passo = item.app ? "2 · " : "";
    dialog.innerHTML = `<header class="il-con-modal-head"><div><p class="il-con-kicker">${escapeHtml(categories[item.categoria] || t("Connettore"))}</p><h2>${escapeHtml(item.nome)}</h2></div><button type="button" class="btn il-con-close" aria-label="${escapeHtml(t("Chiudi"))}">×</button></header><div class="il-con-modal-body"><p>${escapeHtml(item.descrizione)}</p><div class="il-con-meta"><span class="il-con-pill ${escapeHtml(item.stato)}">${escapeHtml(state)}</span>${item.account ? `<span>${t("Account:")} <strong>${escapeHtml(item.account)}</strong></span>` : ""}${item.ultimo_controllo ? `<span>${t("Ultimo controllo: {quando}", { quando: escapeHtml(new Date(item.ultimo_controllo).toLocaleString(locale(), { timeZone: fusoAttivo() })) })}</span>` : ""}</div><p class="il-con-uso">${escapeHtml(dalServer(item.uso || ""))}</p>${item.errore ? `<p class="il-con-alert is-error" role="alert">${escapeHtml(item.errore)}</p>` : ""}${note}${item.confermato === false ? `<p class="il-con-alert">${t("Dettagli da verificare al primo collegamento con un account reale.")}</p>` : ""}
      ${this.sezioneApp(item)}
      <section class="il-con-step"><h3>${passo}${t("Collega")}</h3>${htmlPassi(item.guida?.collega)}<form class="il-con-form" data-form="collega">${campi.principali}${avanzate.trim() ? `<details class="il-con-adv"><summary>${t("Avanzate")}</summary>${avanzate}</details>` : ""}<p class="il-con-result" role="status"></p>${this.pulsante(item, modo)}</form></section>
      <div class="il-con-links"><a href="${escapeHtml(item.documentazione)}" target="_blank" rel="noopener noreferrer">${t("Documentazione")} ↗</a>${item.iscrizione ? `<a href="${escapeHtml(item.iscrizione)}" target="_blank" rel="noopener noreferrer">${t("Crea account")} ↗</a>` : ""}<span></span>${item.importa && item.stato === "collegato" ? `<button type="button" class="btn btn--sm" data-import>${t("Importa dati")}</button>` : ""}${item.stato === "collegato" || item.stato === "errore" ? `<button type="button" class="btn btn--sm" data-test>${t("Prova")}</button>` : ""}${item.stato !== "non_collegato" ? `<button type="button" class="btn btn--sm il-con-danger" data-disconnect>${t("Disconnetti")}</button>` : ""}</div></div>`;
    dialog.showModal();
    dialog.querySelector(".il-con-close").onclick = () => dialog.close();
    this.copia(dialog);
    const formApp = dialog.querySelector('[data-form="app"]');
    if (formApp) formApp.onsubmit = async (event) => { event.preventDefault(); const button = formApp.querySelector("[type=submit]"); button.disabled = true; this.result(t("Salvo l'app…"));
      try { await this.request(`/api/connectors/${encodeURIComponent(item.id)}/app`, "POST", { valori: valoriConPrefisso(new FormData(formApp), "app:") }); this.result(t("App salvata: ora puoi collegare l'account.")); await this.load(); this.reopen(item.id); }
      catch (error) { this.result(error.message, true); button.disabled = false; } };
    const form = dialog.querySelector('[data-form="collega"]');
    form.onsubmit = async (event) => { event.preventDefault(); const button = form.querySelector("[type=submit]"); if (button.disabled) return; button.disabled = true;
      const values = valoriConPrefisso(new FormData(form), "");
      try {
        if (modo.azione === "login") { this.result(t("Apro l'accesso sicuro…")); const result = await this.request(`/api/connectors/${encodeURIComponent(item.id)}/login`, "POST", { valori: values }); location.href = result.indirizzo; return; }
        this.result(modo.azione === "collega" ? t("Collego e verifico l'accesso…") : t("Salvataggio in corso…"));
        const result = await this.request(`/api/connectors/${encodeURIComponent(item.id)}${modo.azione === "collega" ? "/collega" : ""}`, "POST", { valori: values });
        this.result(result.esito?.ok ? (result.esito.account ? t("Collegamento verificato: {account}.", { account: result.esito.account }) : t("Collegamento verificato.")) : result.esito?.errore || t("Dati salvati; verifica del collegamento non riuscita."), !result.esito?.ok);
        await this.load(); if (result.esito?.ok) this.reopen(item.id);
      } catch (error) { this.result(error.message, true); }
      finally { button.disabled = false; } };
    dialog.querySelector("[data-forget]")?.addEventListener("click", async () => { if (!confirm(t("Vuoi rimuovere l'app sviluppatore di {nome}? Anche l'account collegato verrà scollegato.", { nome: item.nome }))) return; try { await this.request(`/api/connectors/${encodeURIComponent(item.id)}/app`, "DELETE"); this.toast(t("App rimossa")); await this.load(); this.reopen(item.id); } catch (error) { this.result(error.message, true); } });
    dialog.querySelector("[data-import]")?.addEventListener("click", () => this.importa(item));
    dialog.querySelector("[data-test]")?.addEventListener("click", async (event) => { const button = event.currentTarget; button.disabled = true; this.result(t("Verifica in corso…")); try { const result = await this.request(`/api/connectors/${encodeURIComponent(item.id)}/test`, "POST", {}); this.result(result.esito?.ok ? (result.esito.account ? t("Collegamento riuscito: {account}.", { account: result.esito.account }) : t("Collegamento riuscito.")) : result.esito?.errore || t("Verifica non riuscita."), !result.esito?.ok); await this.load(); } catch (error) { this.result(error.message, true); } finally { button.disabled = false; } });
    dialog.querySelector("[data-disconnect]")?.addEventListener("click", async (event) => { if (!confirm(domandaScollega(item))) return; const button = event.currentTarget; button.disabled = true; try { await this.request(`/api/connectors/${encodeURIComponent(item.id)}`, "DELETE"); dialog.close(); this.toast(t("{nome} scollegato", { nome: item.nome })); await this.load(); } catch (error) { this.result(error.message, true); button.disabled = false; } });
  }
  reopen(id) { const item = this.items.find((x) => x.id === id); if (item) { const testo = this.dialog?.querySelector(".il-con-result")?.textContent; this.modal(item); if (testo) this.result(testo); } }
  result(text, error = false) { const el = this.dialog?.querySelector(".il-con-result"); if (el) { el.textContent = text; el.classList.toggle("is-error", error); } }

  /** Import in sola lettura: scelta dei dati, anteprima con il confronto e applicazione a pezzi. */
  async importa(item) {
    const dialog = this.nuovoDialogo("il-con-imp", t("Importa da {nome}", { nome: item.nome }));
    let ultimo = "";
    try { const storico = await this.request(`/api/connectors/${encodeURIComponent(item.id)}/importa`); const l = storico.ultimi?.[0]; if (l) ultimo = t("Ultimo import: {quando} · {esito}", { quando: new Date(l.completato_il).toLocaleString(locale(), { timeZone: fusoAttivo() }), esito: partiEsito(l.riepilogo?.esiti) }); } catch { /* lo storico è facoltativo */ }
    dialog.innerHTML = `<header class="il-con-modal-head"><div><p class="il-con-kicker">${t("IMPORT IN SOLA LETTURA")}</p><h2>${t("Importa da {nome}", { nome: escapeHtml(item.nome) })}</h2></div><button type="button" class="btn il-con-close" aria-label="${escapeHtml(t("Chiudi"))}">×</button></header><div class="il-con-modal-body"><p>${t("Ishtar Lab legge dal negozio e ti mostra un'anteprima. Nel negozio non cambia nulla. I dati già presenti in Ishtar Lab non vengono modificati: i prodotti nuovi entrano in bozza, i clienti senza newsletter, gli ordini restano record esterni.")}</p>${ultimo ? `<p class="il-con-muted">${escapeHtml(ultimo)}</p>` : ""}
      <form class="il-con-form" data-form="scelta"><div class="il-con-imp-scelte">${["prodotti", "clienti", "ordini"].map((tipo) => `<label class="chip"><input type="checkbox" name="tipo" value="${tipo}" checked> ${nomeTipo(tipo)}</label>`).join("")}<label class="il-con-field il-con-imp-limite"><span>${t("Quanti per tipo")}</span><select name="limite"><option value="250">250</option><option value="500">500</option><option value="1000">1000</option></select></label></div><p class="il-con-result" role="status"></p><button type="submit" class="btn btn--primary il-con-wide">${t("Prepara l'anteprima")}</button></form><div class="il-con-imp-esito"></div></div>`;
    dialog.showModal();
    dialog.querySelector(".il-con-close").onclick = () => dialog.close();
    const form = dialog.querySelector('[data-form="scelta"]');
    form.onsubmit = async (event) => { event.preventDefault(); const button = form.querySelector("[type=submit]"); button.disabled = true; this.result(t("Leggo dal negozio: può richiedere qualche minuto…"));
      const dati = new FormData(form); const tipi = dati.getAll("tipo");
      try { const anteprima = await this.request(`/api/connectors/${encodeURIComponent(item.id)}/importa`, "POST", { tipi, limite: Number(dati.get("limite")) }); this.result(""); this.mostraAnteprima(item, anteprima); }
      catch (error) { this.result(error.message, true); }
      finally { button.disabled = false; } };
  }
  mostraAnteprima(item, a) {
    const box = this.dialog?.querySelector(".il-con-imp-esito"); if (!box) return;
    const r = a.riepilogo; const quanti = daImportare(r);
    const tipi = Object.keys(a.esempi || {});
    const campi = Object.entries(a.campi_trovati || {}).filter(([, c]) => c?.length).map(([tipo, c]) => `<p class="il-con-muted">${t("Campi trovati in {tipo}:", { tipo: escapeHtml(nomeTipo(tipo).toLowerCase()) })} ${c.map((x) => `<code>${escapeHtml(x)}</code>`).join(" ")}</p>`).join("");
    const categoria = r.senza_categoria ? `<label class="il-con-field"><span>${t("Categoria per {n} prodotti senza una categoria di Ishtar", { n: r.senza_categoria })}</span><select name="categoria"><option value="">${t("Non importarli")}</option>${(a.categorie || []).map((c) => `<option>${escapeHtml(c)}</option>`).join("")}</select></label>` : "";
    box.innerHTML = `${htmlRiepilogo(r)}${(r.avvisi || []).map((x) => `<p class="il-con-alert">${escapeHtml(x)}</p>`).join("")}${r.troncati?.length ? `<p class="il-con-alert">${t("Ci sono altri {tipi} oltre il limite: dopo questo import ripeti l'anteprima.", { tipi: escapeHtml(r.troncati.map((x) => nomeTipo(x).toLowerCase()).join(", ")) })}</p>` : ""}${r.sku_generati ? `<p class="il-con-muted">${t("{n} prodotti senza SKU nel negozio riceveranno uno SKU generato.", { n: r.sku_generati })}</p>` : ""}${campi}
      ${tipi.length ? `<div class="tabs il-con-imp-tabs" role="tablist">${tipi.map((tipo, i) => `<button type="button" role="tab" class="${i ? "" : "is-active"}" aria-selected="${i === 0}" data-tab="${escapeHtml(tipo)}">${escapeHtml(nomeTipo(tipo))}</button>`).join("")}</div><div class="il-con-imp-tabella">${htmlEsempi(tipi[0], a.esempi[tipi[0]])}</div>` : ""}
      <form class="il-con-form" data-form="applica">${categoria}<p class="il-con-result is-imp" role="status"></p><button type="submit" class="btn btn--primary il-con-wide" ${quanti ? "" : "disabled"}>${quanti ? t("Importa {n} elementi", { n: quanti }) : t("Niente da importare")}</button></form>`;
    box.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => { box.querySelectorAll("[data-tab]").forEach((x) => { x.classList.toggle("is-active", x === b); x.setAttribute("aria-selected", String(x === b)); }); box.querySelector(".il-con-imp-tabella").innerHTML = htmlEsempi(b.dataset.tab, a.esempi[b.dataset.tab]); });
    const form = box.querySelector('[data-form="applica"]');
    const stato = (testo, errore = false) => { const el = box.querySelector(".is-imp"); el.textContent = testo; el.classList.toggle("is-error", errore); };
    form.onsubmit = async (event) => { event.preventDefault(); const button = form.querySelector("[type=submit]"); button.disabled = true;
      const categoriaScelta = new FormData(form).get("categoria") || null; let esito; let giri = 0;
      try {
        do { esito = await this.request(`/api/connectors/${encodeURIComponent(item.id)}/importa/${encodeURIComponent(a.lotto)}`, "POST", { categoria: categoriaScelta }); giri += 1; stato(esito.restanti ? t("Import in corso: ne restano {n}…", { n: esito.restanti }) : t("Ultimi controlli…")); } while (esito.restanti > 0 && giri < 500);
        const esiti = esito.riepilogo?.esiti; stato(testoEsito(esiti)); button.textContent = t("Importato");
        if (esiti?.errori?.length) box.insertAdjacentHTML("beforeend", `<div class="il-con-alert"><strong>${t("Non importati:")}</strong><ul>${esiti.errori.map((e) => `<li>${escapeHtml(e)}</li>`).join("")}</ul></div>`);
        this.toast(t("Import completato"));
      } catch (error) { stato(error.message, true); button.disabled = false; }
    };
  }
}

if (!customElements.get("ishtar-connectors")) customElements.define("ishtar-connectors", IshtarConnectors);
const controller = document.createElement("ishtar-connectors"); document.body.append(controller); window.IshtarConnectors = controller;
window.addEventListener("hashchange", () => controller.syncRoute());
new MutationObserver(() => { if (/^#\/apps(?:\/|\?|$)/.test(location.hash) && !controller.isConnected) controller.show(); }).observe(document.documentElement, { childList: true, subtree: true });
window.addEventListener("focus", () => { if (/^#\/apps(?:\/|\?|$)/.test(location.hash) && !document.querySelector("dialog[open]")) controller.load(); });
