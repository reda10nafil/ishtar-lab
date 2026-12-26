// Parti della pagina App e connettori senza stato: HTML delle guide, dei campi e dell'anteprima di import.
// Separate dal componente per poterle provare con node --test (verifiche/connettori.test.mjs).
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/connettori.mjs.
import { t, numero, locale, data, ora } from "../lingua/lingua.mjs";
import { fusoAttivo } from "../moduli/fuso.mjs";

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
      return { etichetta: t("Accedi con {nome}", { nome: item.nome }), azione: app && !app.configurata ? "app" : "login" };
    case "automatico":
      return { etichetta: t("Collegamento automatico"), azione: app && !app.configurata ? "app" : "collega" };
    case "solo_online":
      return { etichetta: t("Login disponibile online"), azione: "online" };
    default:
      return { etichetta: t("Chiave guidata"), azione: "salva" };
  }
}

/** Collegamenti che fanno già qualcosa nel pannello (gli altri per ora verificano solo l'accesso). */
export const faQualcosa = (item) => /^(Funziona|Importa)/.test(item.uso || "");

/**
 * App consigliata in Esplora (ticket 21): la prima non ancora collegata che fa già qualcosa, nell'ordine del server
 * (prima i messaggi dei clienti, poi gli import). `perche` = il motivo scritto sulla scheda. null se non ne resta nessuna.
 */
export function consigliata(items = []) {
  const item = items.find((x) => x.id !== "demo" && x.stato === "non_collegato" && faQualcosa(x));
  if (!item) return null;
  return { item, perche: /^Funziona/.test(item.uso)
    ? t("Funziona già da questo computer: i messaggi dei clienti arrivano nelle chat del pannello.")
    : t("Funziona già da questo computer: porta qui i dati di un negozio che hai già, senza modificarlo.") };
}

/** Ultima verifica dell'accesso: non è una sincronizzazione, i messaggi e gli import hanno i loro tempi. */
export function testoControllo(quando) {
  const ms = Date.parse(quando ?? "");
  return Number.isFinite(ms) ? t("Accesso controllato il {data} alle {ora}", { data: data(ms), ora: ora(ms) }) : t("Accesso non ancora controllato");
}

/** Domanda prima di scollegare: la stessa dalla scheda e dal dialogo. */
export const domandaScollega = (item) => `${item.app
  ? t("Vuoi scollegare {nome}? L'accesso salvato sarà rimosso; l'app sviluppatore resta.", { nome: item.nome })
  : t("Vuoi scollegare {nome}? L'accesso salvato sarà rimosso.", { nome: item.nome })} ${t("I dati già importati restano nel pannello.")}`;

/** Passi numerati della guida, con il link «Apri» quando il passo ne ha uno. */
export function htmlPassi(passi = []) {
  if (!passi.length) return "";
  return `<ol class="il-con-passi">${passi
    .map((p) => {
      const link = p.link ? linkSicuro(p.link) : null;
      return `<li><span>${escapeHtml(p.testo)}</span>${link ? ` <a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">${t("Apri")} ↗</a>` : ""}</li>`;
    })
    .join("")}</ol>`;
}

function htmlCampo(field, prefisso) {
  const nome = `${prefisso}${field.chiave}`;
  const etichetta = `${escapeHtml(field.etichetta)}${field.facoltativo ? ` · ${t("facoltativo")}` : ""}`;
  const aiuto = field.aiuto ? `<small>${escapeHtml(field.aiuto)}</small>` : "";
  const richiesto = !field.facoltativo && !field.impostato ? "required" : "";
  if (field.tipo === "scelta") {
    const opzioni = (field.opzioni || []).map((o) => `<option value="${escapeHtml(o.valore)}" ${o.valore === field.valore ? "selected" : ""}>${escapeHtml(o.etichetta)}</option>`).join("");
    return `<label class="il-con-field"><span>${etichetta}</span><select name="${escapeHtml(nome)}">${field.facoltativo ? `<option value="">${t("Predefinito")}</option>` : ""}${opzioni}</select>${aiuto}</label>`;
  }
  if (field.tipo === "json") {
    return `<label class="il-con-field"><span>${etichetta}</span><textarea name="${escapeHtml(nome)}" rows="4" spellcheck="false" placeholder="${escapeHtml(field.segnaposto || "")}">${escapeHtml(field.valore || "")}</textarea>${aiuto}</label>`;
  }
  const segnaposto = field.segreto && field.impostato ? t("Già salvato: lascia vuoto per mantenerlo") : field.segnaposto || "";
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

const NOMI_TIPO = { prodotti: t("Prodotti"), clienti: t("Clienti"), ordini: t("Ordini") };
const AZIONI = { nuovo: t("Nuovi"), collega: t("Da collegare"), collegato: t("Già collegati"), scarta: t("Scartati") };
const AZIONE = { nuovo: t("Nuovo"), collega: t("Da collegare"), collegato: t("Già collegato"), scarta: t("Scartato") };
// Campi confrontati e motivi degli scarti: testi fissi del server (modules/importazioni/confronto.ts), mostrati nella lingua del pannello.
const CAMPI_DIFFERENZA = { prezzo: t("prezzo"), scorte: t("scorte"), nome: t("nome") };
const MOTIVI = {
  "SKU ripetuto nel negozio": t("SKU ripetuto nel negozio"),
  "Archiviato nel negozio": t("Archiviato nel negozio"),
  "Senza email valida": t("Senza email valida"),
  "Email ripetuta nel negozio": t("Email ripetuta nel negozio"),
};
const motivo = (m) => MOTIVI[m] ?? m;

/** Nome di un tipo di dati (prodotti, clienti, ordini) nella lingua del pannello, con l'iniziale maiuscola. */
export const nomeTipo = (tipo) => NOMI_TIPO[tipo] || (tipo ? `${tipo[0].toUpperCase()}${tipo.slice(1)}` : "");

/** Riepilogo dell'anteprima: per ogni tipo quanti record sono nuovi, da collegare, già collegati o scartati. */
export function htmlRiepilogo(riepilogo) {
  const tipi = Object.entries(riepilogo?.tipi || {});
  if (!tipi.length) return `<p class="il-con-muted">${t("Nessun dato letto.")}</p>`;
  const righe = tipi
    .map(([tipo, c]) => `<div class="il-con-imp-tipo glass"><strong>${escapeHtml(NOMI_TIPO[tipo] || tipo)}</strong><span>${t("{n} letti", { n: c.totale })}</span><ul>${Object.entries(AZIONI)
      .map(([chiave, nome]) => `<li><em>${c[chiave] ?? 0}</em> ${nome}</li>`)
      .join("")}${c.con_differenze ? `<li><em>${c.con_differenze}</em> ${t("Con differenze (resta il valore di Ishtar)")}</li>` : ""}</ul></div>`)
    .join("");
  return `<div class="il-con-imp-riepilogo">${righe}</div>`;
}

const fmtNumero = (n) => (n === null || n === undefined ? "—" : numero(n, { maximumFractionDigits: 2 }));
const fmtValore = (v) => (typeof v === "number" ? fmtNumero(v) : String(v ?? "—"));

/** Tabella degli esempi di un tipo, con i motivi degli scarti e le differenze (Ishtar → negozio). */
export function htmlEsempi(tipo, voci = []) {
  if (!voci.length) return `<p class="il-con-muted">${t("Nessun esempio.")}</p>`;
  const azione = (v) => `<span class="il-con-pill ${v.azione === "nuovo" ? "collegato" : v.azione === "scarta" ? "errore" : ""}">${escapeHtml(AZIONE[v.azione] || v.azione)}</span>`;
  if (tipo === "prodotti") {
    return `<table class="il-con-imp-tab"><thead><tr><th>${t("Prodotto")}</th><th>SKU</th><th>${t("Prezzo")}</th><th>${t("Scorte")}</th><th>${t("Categoria")}</th><th></th></tr></thead><tbody>${voci
      .map((v) => `<tr><td>${escapeHtml(v.nome)}${v.differenze?.length ? `<small>${v.differenze.map((d) => `${escapeHtml(CAMPI_DIFFERENZA[d.campo] ?? d.campo)}: ${escapeHtml(fmtValore(d.ishtar))} → ${escapeHtml(fmtValore(d.negozio))}`).join(" · ")}</small>` : ""}${v.motivo ? `<small>${escapeHtml(motivo(v.motivo))}</small>` : ""}</td><td>${escapeHtml(v.sku)}${v.sku_generato ? ` <small>${t("(generato)")}</small>` : ""}</td><td>${fmtNumero(v.prezzo)}</td><td>${fmtNumero(v.scorte)}</td><td>${escapeHtml(v.categoria || v.categoria_esterna || "—")}</td><td>${azione(v)}</td></tr>`)
      .join("")}</tbody></table>`;
  }
  if (tipo === "clienti") {
    return `<table class="il-con-imp-tab"><thead><tr><th>${t("Cliente")}</th><th>${t("Email")}</th><th></th></tr></thead><tbody>${voci
      .map((v) => `<tr><td>${escapeHtml([v.nome, v.cognome].filter(Boolean).join(" ") || "—")}${v.motivo ? `<small>${escapeHtml(motivo(v.motivo))}</small>` : ""}</td><td>${escapeHtml(v.email || "—")}</td><td>${azione(v)}</td></tr>`)
      .join("")}</tbody></table>`;
  }
  return `<table class="il-con-imp-tab"><thead><tr><th>${t("Ordine")}</th><th>${t("Data")}</th><th>${t("Totale")}</th><th>${t("Righe")}</th><th></th></tr></thead><tbody>${voci
    .map((v) => `<tr><td>${escapeHtml(v.numero)}</td><td>${escapeHtml(v.data ? new Date(v.data).toLocaleDateString(locale(), { timeZone: fusoAttivo() }) : "—")}</td><td>${fmtNumero(v.totale)} ${escapeHtml(v.valuta)}</td><td>${(v.righe || []).length}</td><td>${azione(v)}</td></tr>`)
    .join("")}</tbody></table>`;
}

/** Quante voci cambiano qualcosa in Ishtar: nuove o da collegare. */
export function daImportare(riepilogo) {
  return Object.values(riepilogo?.tipi || {}).reduce((somma, c) => somma + (c.nuovo || 0) + (c.collega || 0), 0);
}

/** Conteggi dell'import («4 creati, 2 collegati, 1 saltati»), senza la frase intorno. */
export function partiEsito(esiti) {
  if (!esiti) return "";
  const parti = [t("{n} creati", { n: esiti.creati }), t("{n} collegati", { n: esiti.collegati })];
  if (esiti.saltati) parti.push(t("{n} saltati", { n: esiti.saltati }));
  return parti.join(", ");
}

/** Esito finale dell'import in una frase. */
export function testoEsito(esiti) {
  if (!esiti) return "";
  return t("Import completato: {parti}.", { parti: partiEsito(esiti) });
}
