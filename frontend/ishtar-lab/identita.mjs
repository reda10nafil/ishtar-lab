// Aggiorna soltanto identita dimostrative note; non modifica il catalogo o gli ID.
const OWNER_NAME = "Reda Zahloul";
const OWNER_EMAIL = "ralreda54@gmail.com";
const staffIds = ["noor", "tomasz", "adaeze", "lucia", "kenji", "freya"];

export function normalizeIshtarIdentity(state) {
  if (!state || typeof state !== "object") return { changed: false };
  let changed = false;
  const substitutions = [];
  function set(object, key, value) {
    if (object[key] !== value) { object[key] = value; changed = true; }
  }
  for (const member of state.staff || []) {
    const index = staffIds.indexOf(member.id);
    if (index < 0) continue;
    const email = String(member.email || "");
    const oldDemo = /@[^@\s]*candle\.[^\s]+$/i.test(email);
    const neutralDemo = /@example\.invalid$/i.test(email);
    if (!oldDemo && !neutralDemo && !(index === 0 && email === OWNER_EMAIL)) continue;
    const name = index === 0 ? OWNER_NAME : "Collaboratore Demo " + index;
    if (oldDemo && member.name && member.name !== name) {
      substitutions.push([member.name, name]);
      const first = member.name.split(" ")[0];
      if (first.length > 2) substitutions.push([first, index === 0 ? "Reda" : "Collaboratore Demo " + index]);
    }
    set(member, "name", name);
    set(member, "email", index === 0 ? OWNER_EMAIL : "collaboratore.demo." + index + "@example.invalid");
  }
  const settings = state.settings;
  if (settings && /@[^@\s]*candle\.[^\s]+$/i.test(String(settings.email || ""))) {
    set(settings, "email", OWNER_EMAIL);
    set(settings, "store", "Ishtar Hub");
    if (settings.phone === "01273 555 0148") set(settings, "phone", "");
    if (String(settings.address || "").startsWith("14 Kensington Gardens")) set(settings, "address", "");
    if (settings.vatNo === "GB 318 4420 61") set(settings, "vatNo", "");
    if (String(settings.announcement || "").startsWith("Free UK postage")) set(settings, "announcement", "Catalogo Ishtar Hub");
  }
  // Collezioni dimostrative: i nomi erano già del negozio, le descrizioni parlavano ancora di candele (ticket 24). Cambiano solo
  // se sono quelle di partenza; in italiano come i nomi: sono dati, il traduttore del pannello non li tocca.
  const DESCRIZIONI = {
    "Salt, fennel and driftwood — the scents that started it": "I capi da cui partire",
    "Warm, smoky and slow, for the dark months": "Capi e accessori per lei",
    "Fig, rhubarb and bergamot from the walled garden": "Capi e accessori per lui",
    "Small, wrapped and ready to post": "Borse, cinture e piccoli dettagli da regalare",
    "Trimmers, snuffers and matches": "Per tenere in ordine pelle e tessuti",
  };
  for (const c of Array.isArray(state.collections) ? state.collections : []) {
    if (!c || !Object.hasOwn(DESCRIZIONI, c.desc)) continue;
    // Due collezioni della demo si chiamavano «Selezione Ishtar»: la seconda erano gli attrezzi.
    if (c.desc === "Trimmers, snuffers and matches" && c.name === "Selezione Ishtar") set(c, "name", "Cura dei capi");
    set(c, "desc", DESCRIZIONI[c.desc]);
  }
  // Corrieri degli ordini dimostrativi: erano quelli inglesi del pannello originale, nel metodo e nella cronologia (ticket 24).
  const CORRIERI = [[/Royal Mail Tracked 48/g, "Standard delivery"], [/DPD next day/g, "Express delivery"], [/Parcelforce 48 · pallet/g, "Pallet delivery"]];
  const senzaCorriere = testo => CORRIERI.reduce((s, [re, nuovo]) => s.replace(re, nuovo), testo);
  for (const o of Array.isArray(state.orders) ? state.orders : []) {
    if (typeof o?.method === "string") set(o, "method", senzaCorriere(o.method));
    for (const e of Array.isArray(o?.events) ? o.events : []) if (typeof e?.what === "string") set(e, "what", senzaCorriere(e.what));
  }
  function visit(value) {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) { value.forEach(visit); return; }
    for (const [key, item] of Object.entries(value)) {
      if (typeof item === "string" && ["what", "text", "message", "body", "title"].includes(key)) {
        let next = item;
        for (const [from, to] of substitutions) next = next.split(from).join(to);
        set(value, key, next);
      } else if (typeof item === "object") visit(item);
    }
  }
  for (const key of ["log", "notices", "orders", "drafts", "returns", "tickets"]) visit(state[key]);
  return { changed };
}
