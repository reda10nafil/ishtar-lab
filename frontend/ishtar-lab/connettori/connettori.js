import { daImportare, escapeHtml, htmlCampi, htmlEsempi, htmlPassi, htmlRiepilogo, modoAccesso, testoEsito, valoriConPrefisso } from "./viste.mjs";

const categories = { social: "Social", messaggi: "Messaggi", spedizioni: "Spedizioni", pagamenti: "Pagamenti", contabilita: "Contabilità", email: "Email", negozi: "Negozi online", ai: "IA", analisi: "Analisi" };
const statusLabels = { non_collegato: "Non collegato", da_collegare: "Da completare", collegato: "Collegato", errore: "Da sistemare" };

// Testi del server in inglese → italiano del pannello. Ciò che manca nella mappa resta com'è (i testi nuovi sono già in italiano).
const descrizioni = {
  instagram: "Pubblica contenuti e rispondi a commenti e messaggi diretti.",
  facebook: "Gestisci Pagine, Messenger, cataloghi e tag prodotto di Instagram.",
  tiktok: "Pubblica video e leggi i risultati dei contenuti.",
  pinterest: "Pubblica pin e collega il catalogo prodotti.",
  google: "YouTube, Merchant Center e statistiche del sito con un unico accesso.",
  linkedin: "Pubblica aggiornamenti aziendali e trova nuovi partner.",
  x: "Pubblica post e leggi le interazioni.",
  whatsapp: "Conversazioni con i clienti e notifiche degli ordini.",
  telegram: "Bot per i messaggi dei clienti: le chat private arrivano nella casella Chats. Usalo solo per questo.",
  chat_sito: "Finestra di chat per il sito del negozio: i messaggi arrivano in Chats e le risposte tornano nella stessa finestra. I messaggi passano da un progetto Supabase dedicato, così questo computer non è mai esposto a Internet.",
  casella_email: "Indirizzo email del negozio: le email dei clienti arrivano in Chats e le risposte partono nello stesso filo. Funziona con Gmail, Aruba, Libero, Register.it, iCloud e Yahoo; Outlook e Microsoft 365 non sono ancora supportati.",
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
};
const it = (mappa, testo) => (testo && mappa[testo]) || (testo && testo.replace(/^The service responded with error (\d+)$/, "Il servizio ha risposto con errore $1").replace(/^Fill in the (.+) field$/, "Compila il campo $1")) || testo;
const traduciCampo = (c) => ({ ...c, etichetta: etichette[c.etichetta] || c.etichetta, aiuto: it(aiuti, c.aiuto) });
const traduci = (item) => ({
  ...item,
  descrizione: descrizioni[item.id] || item.descrizione,
  errore: it(errori, item.errore),
  campi: (item.campi || []).map(traduciCampo),
  app: item.app ? { ...item.app, campi: (item.app.campi || []).map(traduciCampo) } : null,
});

class IshtarConnectors extends HTMLElement {
  connectedCallback() {
    this.view = "disponibili"; this.category = "tutti"; this.search = ""; this.items = []; this.busy = false;
    this.onRoute = () => this.syncRoute(); window.addEventListener("hashchange", this.onRoute);
    this.renderLoading(); this.load(); this.syncRoute();
  }
  disconnectedCallback() { window.removeEventListener("hashchange", this.onRoute); this.observer?.disconnect(); this.dialog?.close(); }
  renderLoading() { this.innerHTML = '<div class="il-con-loading" role="status">Caricamento connettori…</div>'; }
  async request(path, method = "GET", body) {
    const response = await fetch(path, { method, headers: { "X-Ishtar-Local": "1", ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(it(errori, data.message || data.error) || `Richiesta non riuscita (${response.status})`);
    if (data.esito && !data.esito.ok) data.esito.errore = it(errori, data.esito.errore);
    return data;
  }
  async load() {
    this.loading = true;
    try { this.items = ((await this.request("/api/connectors")).connettori || []).map(traduci); this.error = ""; }
    catch (error) { this.error = error.message || "Backend non raggiungibile"; }
    finally { this.loading = false; this.render(); }
  }
  syncRoute() {
    const apps = /^#\/apps(?:\/|\?|$)/.test(location.hash);
    if (apps) {
      if (/^#\/apps\/installed(?:\?|$)/.test(location.hash)) this.view = "installate";
      else if (/^#\/apps(?:\/browse)?(?:\?|$)/.test(location.hash)) this.view = "disponibili";
      const query = location.hash.split("?")[1] || ""; const params = new URLSearchParams(query);
      if (params.has("collegato") || params.has("errore")) {
        this.toast(params.has("collegato") ? "Collegamento completato" : "Accesso non completato", params.has("errore"));
        history.replaceState(null, "", location.pathname + location.search + "#/apps"); this.load();
      }
      this.show();
    } else this.hide();
  }
  show() {
    const view = document.querySelector(".view"); if (!view) { setTimeout(() => this.show(), 100); return; }
    if (this.parentElement !== view) view.append(this);
    this.style.display = "block";
    const hideOthers = () => { for (const child of view.children) if (child !== this) { if (!child.hasAttribute("data-ishtar-app-hidden")) { child.dataset.ishtarAppHidden = "1"; child.dataset.oldDisplay = child.style.display; } child.style.display = "none"; } };
    hideOthers(); this.observer?.disconnect(); this.observer = new MutationObserver(hideOthers); this.observer.observe(view, { childList: true });
  }
  hide() {
    this.observer?.disconnect();
    for (const child of document.querySelectorAll(".view > [data-ishtar-app-hidden]")) { child.style.display = child.dataset.oldDisplay || ""; delete child.dataset.oldDisplay; delete child.dataset.ishtarAppHidden; }
    this.style.display = "none"; this.dialog?.close();
  }
  toast(text, error = false) {
    const toast = document.createElement("div"); toast.className = `il-con-toast${error ? " is-error" : ""}`; toast.setAttribute("role", "status"); toast.textContent = text;
    document.body.append(toast); setTimeout(() => toast.remove(), 4200);
  }
  get visible() {
    const query = this.search.trim().toLocaleLowerCase("it");
    return this.items.filter((item) => (this.view !== "installate" || item.stato !== "non_collegato" || item.app?.configurata) && (this.category === "tutti" || item.categoria === this.category) && (!query || `${item.nome} ${item.fornitore} ${item.descrizione}`.toLocaleLowerCase("it").includes(query)));
  }
  card(item) {
    const label = item.stato === "non_collegato" && item.app?.configurata ? "App pronta" : statusLabels[item.stato] || "Non collegato";
    const connected = item.stato === "collegato", broken = item.stato === "errore";
    const initials = item.nome.split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
    const action = connected ? "Gestisci" : broken ? "Da sistemare" : item.stato === "da_collegare" || item.app?.configurata ? "Completa" : "Collega";
    const hasLogo = /^[a-z-]+$/.test(item.id) && item.id !== "demo";
    const logo = hasLogo ? `/ishtar-lab/connettori/loghi/${item.id}.${["sendcloud", "fatture-in-cloud"].includes(item.id) ? "png" : "svg"}` : "";
    const modo = modoAccesso(item);
    const attivo = /^(Funziona|Importa)/.test(item.uso || "");
    return `<article class="il-con-card glass"><header><span class="il-con-logo" aria-hidden="true">${escapeHtml(initials)}${logo ? `<img src="${logo}" alt="" loading="lazy" onerror="this.remove()">` : ""}</span><div class="il-con-title"><h3>${escapeHtml(item.nome)}</h3><small>${escapeHtml(categories[item.categoria] || "Altro")} · ${escapeHtml(item.fornitore)}</small></div><span class="il-con-pill ${escapeHtml(item.stato === "non_collegato" && item.app?.configurata ? "da_collegare" : item.stato)}">${escapeHtml(label)}</span></header><p>${escapeHtml(item.descrizione)}</p><p class="il-con-uso ${attivo ? "is-attivo" : ""}">${escapeHtml(item.uso || "")}</p><footer><span>${item.id === "demo" ? "Solo prova" : escapeHtml(modo.etichetta)}${item.fase === "vendite" ? " · per le vendite" : ""}</span><span class="il-con-azioni">${connected && item.importa ? `<button type="button" class="btn btn--sm" data-import="${escapeHtml(item.id)}">Importa</button>` : ""}<button type="button" class="btn btn--sm ${connected || broken ? "btn--ghost" : "btn--primary"}" data-open="${escapeHtml(item.id)}">${action}</button></span></footer></article>`;
  }
  render() {
    if (!this.isConnected) return;
    const connectedCount = this.items.filter((x) => x.stato !== "non_collegato").length;
    const categoriesUsed = Object.keys(categories).filter((k) => this.items.some((x) => x.categoria === k));
    const notice = this.error ? `<p class="il-con-alert is-error" role="alert">${escapeHtml(this.error)} <button class="btn btn--sm" data-retry>Riprova</button></p>` : "";
    const emptyText = this.view === "installate" && !connectedCount ? "Non hai ancora collegato app. Scegline una in Esplora." : "Prova a cambiare ricerca o categoria.";
    this.innerHTML = `<section class="il-connectors"><header class="il-con-heading"><div><p class="il-con-kicker">ISHTAR LAB · COLLEGAMENTI</p><h1>App e connettori</h1><p>Collega i tuoi servizi con l'accesso al tuo account o con una procedura guidata.</p></div><span class="il-con-count">${connectedCount} collegat${connectedCount === 1 ? "o" : "i"}</span></header>
      <div class="il-con-toolbar"><div class="il-con-tabs" role="group" aria-label="Vista"><button type="button" data-view="installate" aria-pressed="${this.view === "installate"}">Collegate <em>${connectedCount}</em></button><button type="button" data-view="disponibili" aria-pressed="${this.view === "disponibili"}">Esplora</button></div><label class="il-con-search"><span aria-hidden="true">⌕</span><input type="search" aria-label="Cerca app" placeholder="Cerca app o servizi…" value="${escapeHtml(this.search)}"></label></div>
      <div class="il-con-categories" role="group" aria-label="Categoria"><button type="button" data-category="tutti" aria-pressed="${this.category === "tutti"}">Tutte</button>${categoriesUsed.map((key) => `<button type="button" data-category="${key}" aria-pressed="${this.category === key}">${categories[key]}</button>`).join("")}</div>
      ${notice}${this.loading ? '<p class="il-con-muted" role="status">Aggiorno lo stato dei servizi…</p>' : ""}
      ${!this.loading && !this.error && !this.visible.length ? `<div class="il-con-empty glass"><span>⌁</span><h2>${this.view === "installate" && !connectedCount ? "Nessun servizio collegato" : "Nessun servizio trovato"}</h2><p>${emptyText}</p></div>` : ""}
      <div class="il-con-grid">${this.visible.map((item) => this.card(item)).join("")}</div>
      <p class="il-con-footnote">Ogni scheda dice cosa fa davvero il connettore. Le credenziali restano cifrate sul server di questo PC. I login che richiedono un indirizzo HTTPS si accendono da soli quando Ishtar Lab sarà online.</p></section>`;
    this.bind();
  }
  bind() {
    this.querySelectorAll("[data-view]").forEach((button) => button.onclick = () => { this.view = button.dataset.view; this.render(); });
    this.querySelectorAll("[data-category]").forEach((button) => button.onclick = () => { this.category = button.dataset.category; this.render(); });
    const search = this.querySelector(".il-con-search input"); if (search) search.oninput = () => { const at = search.selectionStart; this.search = search.value; this.render(); const next = this.querySelector(".il-con-search input"); next?.focus(); next?.setSelectionRange(at, at); };
    this.querySelectorAll("[data-open]").forEach((button) => button.onclick = () => this.open(button.dataset.open));
    this.querySelectorAll("[data-import]").forEach((button) => button.onclick = () => { const item = this.items.find((x) => x.id === button.dataset.import); if (item) this.importa(item); });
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
    dialog.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async (e) => { try { await navigator.clipboard.writeText(b.dataset.copy); e.currentTarget.textContent = "Copiato"; } catch { this.toast("Copia non disponibile: seleziona l'indirizzo manualmente", true); } }));
  }
  ritorno(item) { return item.indirizzo_ritorno ? `<div class="il-con-field"><span>Indirizzo di ritorno da registrare nell'app</span><div class="il-con-copy"><code>${escapeHtml(item.indirizzo_ritorno)}</code><button type="button" class="btn btn--sm" data-copy="${escapeHtml(item.indirizzo_ritorno)}">Copia</button></div></div>` : ""; }
  sezioneApp(item) {
    if (!item.app) return "";
    const campi = htmlCampi(item.app.campi, "app:");
    const ritornoQui = item.modo !== "automatico" ? this.ritorno(item) : "";
    const modulo = `<form class="il-con-form" data-form="app">${campi.principali}${campi.avanzati}<button type="submit" class="btn ${item.app.configurata ? "" : "btn--primary"}">Salva app</button></form>`;
    if (item.app.configurata) {
      const id = item.app.campi.find((c) => c.chiave === "client_id")?.valore;
      return `<section class="il-con-step"><h3>1 · App sviluppatore</h3><p class="il-con-ok">✓ Configurata ${item.app.origine === "server" ? "nella configurazione del server" : "una volta per tutte"}${id ? ` · <code>${escapeHtml(id)}</code>` : ""}</p>${item.app.origine === "pannello" ? `<details class="il-con-adv"><summary>Modifica l'app</summary>${ritornoQui}${modulo}</details>` : ""}</section>`;
    }
    return `<section class="il-con-step"><h3>1 · App sviluppatore (una volta sola)</h3>${htmlPassi(item.guida?.app)}${ritornoQui}${modulo}</section>`;
  }
  pulsante(item, modo) {
    if (modo.azione === "login") return `<button type="submit" class="btn btn--primary il-con-wide">Accedi con ${escapeHtml(item.nome)}</button>`;
    if (modo.azione === "collega") return `<button type="submit" class="btn btn--primary il-con-wide">Collega ${escapeHtml(item.nome)}</button>`;
    if (modo.azione === "online") return `<button type="submit" class="btn il-con-wide" disabled>Accedi con ${escapeHtml(item.nome)} · quando Ishtar sarà online</button>`;
    if (modo.azione === "app") return `<button type="submit" class="btn il-con-wide" disabled>Prima configura l'app (passo 1)</button>`;
    return `<button type="submit" class="btn btn--primary il-con-wide">Salva e verifica</button>`;
  }
  modal(item) {
    const dialog = this.nuovoDialogo("", item.nome);
    const modo = modoAccesso(item);
    const state = item.stato === "non_collegato" && item.app?.configurata ? "App pronta" : statusLabels[item.stato] || statusLabels.non_collegato;
    const campi = htmlCampi(item.campi, "");
    const note = (item.guida?.note || []).map((n) => `<p class="il-con-alert">${escapeHtml(n)}</p>`).join("");
    const avanzate = `${campi.avanzati}${item.ambiti?.length ? `<p class="il-con-muted">Permessi richiesti: ${item.ambiti.map(escapeHtml).join(", ")}</p>` : ""}${item.modo === "automatico" ? this.ritorno(item) : ""}${item.app?.configurata && item.app.origine === "pannello" ? '<button type="button" class="btn btn--sm il-con-danger" data-forget>Rimuovi l\'app sviluppatore</button>' : ""}`;
    const passo = item.app ? "2 · " : "";
    dialog.innerHTML = `<header class="il-con-modal-head"><div><p class="il-con-kicker">${escapeHtml(categories[item.categoria] || "Connettore")}</p><h2>${escapeHtml(item.nome)}</h2></div><button type="button" class="btn il-con-close" aria-label="Chiudi">×</button></header><div class="il-con-modal-body"><p>${escapeHtml(item.descrizione)}</p><div class="il-con-meta"><span class="il-con-pill ${escapeHtml(item.stato)}">${escapeHtml(state)}</span>${item.account ? `<span>Account: <strong>${escapeHtml(item.account)}</strong></span>` : ""}${item.ultimo_controllo ? `<span>Ultimo controllo: ${escapeHtml(new Date(item.ultimo_controllo).toLocaleString("it-IT"))}</span>` : ""}</div><p class="il-con-uso">${escapeHtml(item.uso || "")}</p>${item.errore ? `<p class="il-con-alert is-error" role="alert">${escapeHtml(item.errore)}</p>` : ""}${note}${item.confermato === false ? '<p class="il-con-alert">Dettagli da verificare al primo collegamento con un account reale.</p>' : ""}
      ${this.sezioneApp(item)}
      <section class="il-con-step"><h3>${passo}Collega</h3>${htmlPassi(item.guida?.collega)}<form class="il-con-form" data-form="collega">${campi.principali}${avanzate.trim() ? `<details class="il-con-adv"><summary>Avanzate</summary>${avanzate}</details>` : ""}<p class="il-con-result" role="status"></p>${this.pulsante(item, modo)}</form></section>
      <div class="il-con-links"><a href="${escapeHtml(item.documentazione)}" target="_blank" rel="noopener noreferrer">Documentazione ↗</a>${item.iscrizione ? `<a href="${escapeHtml(item.iscrizione)}" target="_blank" rel="noopener noreferrer">Crea account ↗</a>` : ""}<span></span>${item.importa && item.stato === "collegato" ? '<button type="button" class="btn btn--sm" data-import>Importa dati</button>' : ""}${item.stato === "collegato" || item.stato === "errore" ? '<button type="button" class="btn btn--sm" data-test>Prova</button>' : ""}${item.stato !== "non_collegato" ? '<button type="button" class="btn btn--sm il-con-danger" data-disconnect>Disconnetti</button>' : ""}</div></div>`;
    dialog.showModal();
    dialog.querySelector(".il-con-close").onclick = () => dialog.close();
    this.copia(dialog);
    const formApp = dialog.querySelector('[data-form="app"]');
    if (formApp) formApp.onsubmit = async (event) => { event.preventDefault(); const button = formApp.querySelector("[type=submit]"); button.disabled = true; this.result("Salvo l'app…");
      try { await this.request(`/api/connectors/${encodeURIComponent(item.id)}/app`, "POST", { valori: valoriConPrefisso(new FormData(formApp), "app:") }); this.result("App salvata: ora puoi collegare l'account."); await this.load(); this.reopen(item.id); }
      catch (error) { this.result(error.message, true); button.disabled = false; } };
    const form = dialog.querySelector('[data-form="collega"]');
    form.onsubmit = async (event) => { event.preventDefault(); const button = form.querySelector("[type=submit]"); if (button.disabled) return; button.disabled = true;
      const values = valoriConPrefisso(new FormData(form), "");
      try {
        if (modo.azione === "login") { this.result("Apro l'accesso sicuro…"); const result = await this.request(`/api/connectors/${encodeURIComponent(item.id)}/login`, "POST", { valori: values }); location.href = result.indirizzo; return; }
        this.result(modo.azione === "collega" ? "Collego e verifico l'accesso…" : "Salvataggio in corso…");
        const result = await this.request(`/api/connectors/${encodeURIComponent(item.id)}${modo.azione === "collega" ? "/collega" : ""}`, "POST", { valori: values });
        this.result(result.esito?.ok ? `Collegamento verificato${result.esito.account ? `: ${result.esito.account}` : ""}.` : result.esito?.errore || "Dati salvati; verifica del collegamento non riuscita.", !result.esito?.ok);
        await this.load(); if (result.esito?.ok) this.reopen(item.id);
      } catch (error) { this.result(error.message, true); }
      finally { button.disabled = false; } };
    dialog.querySelector("[data-forget]")?.addEventListener("click", async () => { if (!confirm(`Vuoi rimuovere l'app sviluppatore di ${item.nome}? Anche l'account collegato verrà scollegato.`)) return; try { await this.request(`/api/connectors/${encodeURIComponent(item.id)}/app`, "DELETE"); this.toast("App rimossa"); await this.load(); this.reopen(item.id); } catch (error) { this.result(error.message, true); } });
    dialog.querySelector("[data-import]")?.addEventListener("click", () => this.importa(item));
    dialog.querySelector("[data-test]")?.addEventListener("click", async (event) => { const button = event.currentTarget; button.disabled = true; this.result("Verifica in corso…"); try { const result = await this.request(`/api/connectors/${encodeURIComponent(item.id)}/test`, "POST", {}); this.result(result.esito?.ok ? `Collegamento riuscito${result.esito.account ? `: ${result.esito.account}` : ""}.` : result.esito?.errore || "Verifica non riuscita.", !result.esito?.ok); await this.load(); } catch (error) { this.result(error.message, true); } finally { button.disabled = false; } });
    dialog.querySelector("[data-disconnect]")?.addEventListener("click", async (event) => { if (!confirm(`Vuoi scollegare ${item.nome}? L'accesso salvato sarà rimosso${item.app ? "; l'app sviluppatore resta" : ""}.`)) return; const button = event.currentTarget; button.disabled = true; try { await this.request(`/api/connectors/${encodeURIComponent(item.id)}`, "DELETE"); dialog.close(); this.toast(`${item.nome} scollegato`); await this.load(); } catch (error) { this.result(error.message, true); button.disabled = false; } });
  }
  reopen(id) { const item = this.items.find((x) => x.id === id); if (item) { const testo = this.dialog?.querySelector(".il-con-result")?.textContent; this.modal(item); if (testo) this.result(testo); } }
  result(text, error = false) { const el = this.dialog?.querySelector(".il-con-result"); if (el) { el.textContent = text; el.classList.toggle("is-error", error); } }

  /** Import in sola lettura: scelta dei dati, anteprima con il confronto e applicazione a pezzi. */
  async importa(item) {
    const dialog = this.nuovoDialogo("il-con-imp", `Importa da ${item.nome}`);
    let ultimo = "";
    try { const storico = await this.request(`/api/connectors/${encodeURIComponent(item.id)}/importa`); const l = storico.ultimi?.[0]; if (l) ultimo = `Ultimo import: ${new Date(l.completato_il).toLocaleString("it-IT")} · ${testoEsito(l.riepilogo?.esiti).replace(/^Import completato: /, "")}`; } catch { /* lo storico è facoltativo */ }
    dialog.innerHTML = `<header class="il-con-modal-head"><div><p class="il-con-kicker">IMPORT IN SOLA LETTURA</p><h2>Importa da ${escapeHtml(item.nome)}</h2></div><button type="button" class="btn il-con-close" aria-label="Chiudi">×</button></header><div class="il-con-modal-body"><p>Ishtar Lab legge dal negozio e ti mostra un'anteprima. Nel negozio non cambia nulla. I dati già presenti in Ishtar Lab non vengono modificati: i prodotti nuovi entrano in bozza, i clienti senza newsletter, gli ordini restano record esterni.</p>${ultimo ? `<p class="il-con-muted">${escapeHtml(ultimo)}</p>` : ""}
      <form class="il-con-form" data-form="scelta"><div class="il-con-imp-scelte">${["prodotti", "clienti", "ordini"].map((t) => `<label class="chip"><input type="checkbox" name="tipo" value="${t}" checked> ${t[0].toUpperCase()}${t.slice(1)}</label>`).join("")}<label class="il-con-field il-con-imp-limite"><span>Quanti per tipo</span><select name="limite"><option value="250">250</option><option value="500">500</option><option value="1000">1000</option></select></label></div><p class="il-con-result" role="status"></p><button type="submit" class="btn btn--primary il-con-wide">Prepara l'anteprima</button></form><div class="il-con-imp-esito"></div></div>`;
    dialog.showModal();
    dialog.querySelector(".il-con-close").onclick = () => dialog.close();
    const form = dialog.querySelector('[data-form="scelta"]');
    form.onsubmit = async (event) => { event.preventDefault(); const button = form.querySelector("[type=submit]"); button.disabled = true; this.result("Leggo dal negozio: può richiedere qualche minuto…");
      const dati = new FormData(form); const tipi = dati.getAll("tipo");
      try { const anteprima = await this.request(`/api/connectors/${encodeURIComponent(item.id)}/importa`, "POST", { tipi, limite: Number(dati.get("limite")) }); this.result(""); this.mostraAnteprima(item, anteprima); }
      catch (error) { this.result(error.message, true); }
      finally { button.disabled = false; } };
  }
  mostraAnteprima(item, a) {
    const box = this.dialog?.querySelector(".il-con-imp-esito"); if (!box) return;
    const r = a.riepilogo; const quanti = daImportare(r);
    const tipi = Object.keys(a.esempi || {});
    const campi = Object.entries(a.campi_trovati || {}).filter(([, c]) => c?.length).map(([t, c]) => `<p class="il-con-muted">Campi trovati in ${escapeHtml(t)}: ${c.map((x) => `<code>${escapeHtml(x)}</code>`).join(" ")}</p>`).join("");
    const categoria = r.senza_categoria ? `<label class="il-con-field"><span>Categoria per ${r.senza_categoria} prodotti senza una categoria di Ishtar</span><select name="categoria"><option value="">Non importarli</option>${(a.categorie || []).map((c) => `<option>${escapeHtml(c)}</option>`).join("")}</select></label>` : "";
    box.innerHTML = `${htmlRiepilogo(r)}${(r.avvisi || []).map((x) => `<p class="il-con-alert">${escapeHtml(x)}</p>`).join("")}${r.troncati?.length ? `<p class="il-con-alert">Ci sono altri ${escapeHtml(r.troncati.join(", "))} oltre il limite: dopo questo import ripeti l'anteprima.</p>` : ""}${r.sku_generati ? `<p class="il-con-muted">${r.sku_generati} prodotti senza SKU nel negozio riceveranno uno SKU generato.</p>` : ""}${campi}
      ${tipi.length ? `<div class="tabs il-con-imp-tabs" role="tablist">${tipi.map((t, i) => `<button type="button" role="tab" class="${i ? "" : "is-active"}" aria-selected="${i === 0}" data-tab="${escapeHtml(t)}">${escapeHtml(t[0].toUpperCase() + t.slice(1))}</button>`).join("")}</div><div class="il-con-imp-tabella">${htmlEsempi(tipi[0], a.esempi[tipi[0]])}</div>` : ""}
      <form class="il-con-form" data-form="applica">${categoria}<p class="il-con-result is-imp" role="status"></p><button type="submit" class="btn btn--primary il-con-wide" ${quanti ? "" : "disabled"}>${quanti ? `Importa ${quanti} elementi` : "Niente da importare"}</button></form>`;
    box.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => { box.querySelectorAll("[data-tab]").forEach((x) => { x.classList.toggle("is-active", x === b); x.setAttribute("aria-selected", String(x === b)); }); box.querySelector(".il-con-imp-tabella").innerHTML = htmlEsempi(b.dataset.tab, a.esempi[b.dataset.tab]); });
    const form = box.querySelector('[data-form="applica"]');
    const stato = (testo, errore = false) => { const el = box.querySelector(".is-imp"); el.textContent = testo; el.classList.toggle("is-error", errore); };
    form.onsubmit = async (event) => { event.preventDefault(); const button = form.querySelector("[type=submit]"); button.disabled = true;
      const categoriaScelta = new FormData(form).get("categoria") || null; let esito; let giri = 0;
      try {
        do { esito = await this.request(`/api/connectors/${encodeURIComponent(item.id)}/importa/${encodeURIComponent(a.lotto)}`, "POST", { categoria: categoriaScelta }); giri += 1; stato(esito.restanti ? `Import in corso: ne restano ${esito.restanti}…` : "Ultimi controlli…"); } while (esito.restanti > 0 && giri < 500);
        const esiti = esito.riepilogo?.esiti; stato(testoEsito(esiti)); button.textContent = "Importato";
        if (esiti?.errori?.length) box.insertAdjacentHTML("beforeend", `<div class="il-con-alert"><strong>Non importati:</strong><ul>${esiti.errori.map((e) => `<li>${escapeHtml(e)}</li>`).join("")}</ul></div>`);
        this.toast("Import completato");
      } catch (error) { stato(error.message, true); button.disabled = false; }
    };
  }
}

if (!customElements.get("ishtar-connectors")) customElements.define("ishtar-connectors", IshtarConnectors);
const controller = document.createElement("ishtar-connectors"); document.body.append(controller); window.IshtarConnectors = controller;
window.addEventListener("hashchange", () => controller.syncRoute());
new MutationObserver(() => { if (/^#\/apps(?:\/|\?|$)/.test(location.hash) && !controller.isConnected) controller.show(); }).observe(document.documentElement, { childList: true, subtree: true });
window.addEventListener("focus", () => { if (/^#\/apps(?:\/|\?|$)/.test(location.hash) && !document.querySelector("dialog[open]")) controller.load(); });
