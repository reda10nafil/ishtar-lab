// Parti della pagina App e connettori senza stato: HTML delle guide, dei campi e dell'anteprima di import.
// Separate dal componente per poterle provare con node --test (verifiche/connettori.test.mjs).

export const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Solo link https verso pagine dei fornitori: altro testo resta testo. */
export function linkSicuro(indirizzo) {
  try {
    const url = new URL(indirizzo);
    return url.protocol === "https:" && !url.username && !url.password ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Come si collega adesso il servizio: etichetta breve per la scheda e azione principale del dialogo. */
export function modoAccesso(item) {
  const app = item.app;
  switch (item.modo) {
    case "login":
      return { etichetta: `Accedi con ${item.nome}`, azione: app && !app.configurata ? "app" : "login" };
    case "automatico":
      return { etichetta: "Collegamento automatico", azione: app && !app.configurata ? "app" : "collega" };
    case "solo_online":
      return { etichetta: "Login disponibile online", azione: "online" };
    default:
      return { etichetta: "Chiave guidata", azione: "salva" };
  }
}

/** Passi numerati della guida, con il link «Apri» quando il passo ne ha uno. */
export function htmlPassi(passi = []) {
  if (!passi.length) return "";
  return `<ol class="il-con-passi">${passi
    .map((p) => {
      const link = p.link ? linkSicuro(p.link) : null;
      return `<li><span>${escapeHtml(p.testo)}</span>${link ? ` <a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">Apri ↗</a>` : ""}</li>`;
    })
    .join("")}</ol>`;
}

function htmlCampo(field, prefisso) {
  const nome = `${prefisso}${field.chiave}`;
  const etichetta = `${escapeHtml(field.etichetta)}${field.facoltativo ? " · facoltativo" : ""}`;
  const aiuto = field.aiuto ? `<small>${escapeHtml(field.aiuto)}</small>` : "";
  const richiesto = !field.facoltativo && !field.impostato ? "required" : "";
  if (field.tipo === "scelta") {
    const opzioni = (field.opzioni || []).map((o) => `<option value="${escapeHtml(o.valore)}" ${o.valore === field.valore ? "selected" : ""}>${escapeHtml(o.etichetta)}</option>`).join("");
    return `<label class="il-con-field"><span>${etichetta}</span><select name="${escapeHtml(nome)}">${field.facoltativo ? '<option value="">Predefinito</option>' : ""}${opzioni}</select>${aiuto}</label>`;
  }
  if (field.tipo === "json") {
    return `<label class="il-con-field"><span>${etichetta}</span><textarea name="${escapeHtml(nome)}" rows="4" spellcheck="false" placeholder="${escapeHtml(field.segnaposto || "")}">${escapeHtml(field.valore || "")}</textarea>${aiuto}</label>`;
  }
  const segnaposto = field.segreto && field.impostato ? "Già salvato: lascia vuoto per mantenerlo" : field.segnaposto || "";
  return `<label class="il-con-field"><span>${etichetta}</span><input name="${escapeHtml(nome)}" type="${field.segreto ? "password" : "text"}" autocomplete="off" spellcheck="false" ${richiesto} placeholder="${escapeHtml(segnaposto)}" value="${escapeHtml(field.segreto ? "" : field.valore || "")}">${aiuto}</label>`;
}

/** Campi divisi: quelli principali subito, quelli tecnici in «Avanzate». `prefisso` distingue app e collegamento. */
export function htmlCampi(campi = [], prefisso = "") {
  const principali = campi.filter((c) => !c.avanzato).map((c) => htmlCampo(c, prefisso)).join("");
  const avanzati = campi.filter((c) => c.avanzato).map((c) => htmlCampo(c, prefisso)).join("");
  return { principali, avanzati };
}

/** Valori di un modulo con un prefisso, senza il prefisso. */
export function valoriConPrefisso(voci, prefisso) {
  const valori = {};
  for (const [k, v] of voci) if (k.startsWith(prefisso)) valori[k.slice(prefisso.length)] = String(v);
  return valori;
}

const NOMI_TIPO = { prodotti: "Prodotti", clienti: "Clienti", ordini: "Ordini" };
const AZIONI = { nuovo: "Nuovi", collega: "Da collegare", collegato: "Già collegati", scarta: "Scartati" };
const AZIONE = { nuovo: "Nuovo", collega: "Da collegare", collegato: "Già collegato", scarta: "Scartato" };

/** Riepilogo dell'anteprima: per ogni tipo quanti record sono nuovi, da collegare, già collegati o scartati. */
export function htmlRiepilogo(riepilogo) {
  const tipi = Object.entries(riepilogo?.tipi || {});
  if (!tipi.length) return '<p class="il-con-muted">Nessun dato letto.</p>';
  const righe = tipi
    .map(([tipo, c]) => `<div class="il-con-imp-tipo glass"><strong>${escapeHtml(NOMI_TIPO[tipo] || tipo)}</strong><span>${c.totale} letti</span><ul>${Object.entries(AZIONI)
      .map(([chiave, nome]) => `<li><em>${c[chiave] ?? 0}</em> ${nome}</li>`)
      .join("")}${c.con_differenze ? `<li><em>${c.con_differenze}</em> Con differenze (resta il valore di Ishtar)</li>` : ""}</ul></div>`)
    .join("");
  return `<div class="il-con-imp-riepilogo">${righe}</div>`;
}

const fmtNumero = (n) => (n === null || n === undefined ? "—" : Number(n).toLocaleString("it-IT", { maximumFractionDigits: 2 }));
const fmtValore = (v) => (typeof v === "number" ? fmtNumero(v) : String(v ?? "—"));

/** Tabella degli esempi di un tipo, con i motivi degli scarti e le differenze (Ishtar → negozio). */
export function htmlEsempi(tipo, voci = []) {
  if (!voci.length) return '<p class="il-con-muted">Nessun esempio.</p>';
  const azione = (v) => `<span class="il-con-pill ${v.azione === "nuovo" ? "collegato" : v.azione === "scarta" ? "errore" : ""}">${escapeHtml(AZIONE[v.azione] || v.azione)}</span>`;
  if (tipo === "prodotti") {
    return `<table class="il-con-imp-tab"><thead><tr><th>Prodotto</th><th>SKU</th><th>Prezzo</th><th>Scorte</th><th>Categoria</th><th></th></tr></thead><tbody>${voci
      .map((v) => `<tr><td>${escapeHtml(v.nome)}${v.differenze?.length ? `<small>${v.differenze.map((d) => `${escapeHtml(d.campo)}: ${escapeHtml(fmtValore(d.ishtar))} → ${escapeHtml(fmtValore(d.negozio))}`).join(" · ")}</small>` : ""}${v.motivo ? `<small>${escapeHtml(v.motivo)}</small>` : ""}</td><td>${escapeHtml(v.sku)}${v.sku_generato ? " <small>(generato)</small>" : ""}</td><td>${fmtNumero(v.prezzo)}</td><td>${fmtNumero(v.scorte)}</td><td>${escapeHtml(v.categoria || v.categoria_esterna || "—")}</td><td>${azione(v)}</td></tr>`)
      .join("")}</tbody></table>`;
  }
  if (tipo === "clienti") {
    return `<table class="il-con-imp-tab"><thead><tr><th>Cliente</th><th>Email</th><th></th></tr></thead><tbody>${voci
      .map((v) => `<tr><td>${escapeHtml([v.nome, v.cognome].filter(Boolean).join(" ") || "—")}${v.motivo ? `<small>${escapeHtml(v.motivo)}</small>` : ""}</td><td>${escapeHtml(v.email || "—")}</td><td>${azione(v)}</td></tr>`)
      .join("")}</tbody></table>`;
  }
  return `<table class="il-con-imp-tab"><thead><tr><th>Ordine</th><th>Data</th><th>Totale</th><th>Righe</th><th></th></tr></thead><tbody>${voci
    .map((v) => `<tr><td>${escapeHtml(v.numero)}</td><td>${escapeHtml(v.data ? new Date(v.data).toLocaleDateString("it-IT") : "—")}</td><td>${fmtNumero(v.totale)} ${escapeHtml(v.valuta)}</td><td>${(v.righe || []).length}</td><td>${azione(v)}</td></tr>`)
    .join("")}</tbody></table>`;
}

/** Quante voci cambiano qualcosa in Ishtar: nuove o da collegare. */
export function daImportare(riepilogo) {
  return Object.values(riepilogo?.tipi || {}).reduce((somma, c) => somma + (c.nuovo || 0) + (c.collega || 0), 0);
}

/** Esito finale dell'import in una frase. */
export function testoEsito(esiti) {
  if (!esiti) return "";
  const parti = [`${esiti.creati} creati`, `${esiti.collegati} collegati`];
  if (esiti.saltati) parti.push(`${esiti.saltati} saltati`);
  return `Import completato: ${parti.join(", ")}.`;
}
