// Viste della pagina App e connettori: guida, campi, modi di accesso e anteprima dell'import.
// Uso: node --test verifiche/connettori.test.mjs (dalla cartella redx).
import test from "node:test";
import assert from "node:assert/strict";
import { consigliata, daImportare, domandaScollega, escapeHtml, htmlCampi, htmlEsempi, htmlPassi, htmlRiepilogo, linkSicuro, modoAccesso, testoControllo, testoEsito, valoriConPrefisso } from "../frontend/ishtar-lab/connettori/viste.mjs";

test("azione principale secondo il modo e l'app", () => {
  assert.equal(modoAccesso({ nome: "Google", modo: "login", app: { configurata: true } }).azione, "login");
  assert.equal(modoAccesso({ nome: "Google", modo: "login", app: { configurata: false } }).azione, "app");
  assert.equal(modoAccesso({ nome: "Shopify", modo: "automatico", app: { configurata: true } }).azione, "collega");
  assert.equal(modoAccesso({ nome: "Shopify", modo: "automatico", app: { configurata: false } }).azione, "app");
  assert.equal(modoAccesso({ nome: "Instagram", modo: "solo_online", app: { configurata: true } }).azione, "online");
  assert.equal(modoAccesso({ nome: "Stripe", modo: "chiave", app: null }).azione, "salva");
  assert.equal(modoAccesso({ nome: "Google", modo: "login", app: {} }).etichetta, "Accedi con Google");
});

test("guida: testo sempre escapato e link solo https", () => {
  const html = htmlPassi([{ testo: "<b>Apri</b> la console", link: "https://console.example/app" }, { testo: "Passo", link: "javascript:alert(1)" }, { testo: "Senza link" }]);
  assert.match(html, /&lt;b&gt;Apri&lt;\/b&gt;/);
  assert.match(html, /href="https:\/\/console\.example\/app" target="_blank" rel="noopener noreferrer"/);
  assert.doesNotMatch(html, /javascript:/);
  assert.equal((html.match(/<li>/g) || []).length, 3);
  assert.equal(linkSicuro("http://x.example"), null);
  assert.equal(htmlPassi([]), "");
});

test("campi: principali e avanzati separati, segreti mai mostrati, selettori e JSON", () => {
  const { principali, avanzati } = htmlCampi([
    { chiave: "base", etichetta: "Indirizzo", segreto: false, valore: "https://x.example", tipo: "testo" },
    { chiave: "chiave", etichetta: "Chiave", segreto: true, impostato: true, valore: null, facoltativo: true },
    { chiave: "autenticazione", etichetta: "Autenticazione", segreto: false, tipo: "scelta", opzioni: [{ valore: "bearer", etichetta: "Bearer" }], valore: "bearer", facoltativo: true },
    { chiave: "mappatura", etichetta: "Mappatura", segreto: false, tipo: "json", avanzato: true, valore: '{"a":"<b>"}' },
  ], "app:");
  assert.match(principali, /name="app:base"[^>]*value="https:\/\/x\.example"/);
  assert.match(principali, /type="password"[^>]*placeholder="Già salvato: lascia vuoto per mantenerlo" value=""/);
  assert.match(principali, /<option value="bearer" selected>Bearer<\/option>/);
  assert.match(avanzati, /<textarea name="app:mappatura"[^>]*>\{&quot;a&quot;:&quot;&lt;b&gt;&quot;\}<\/textarea>/);
  assert.doesNotMatch(principali, /mappatura/);
});

test("valori del modulo separati per prefisso", () => {
  assert.deepEqual(valoriConPrefisso([["app:client_id", "c"], ["shop", "x.myshopify.com"], ["app:client_secret", "s"]], "app:"), { client_id: "c", client_secret: "s" });
  assert.deepEqual(valoriConPrefisso([["app:client_id", "c"], ["shop", "x"]], ""), { "app:client_id": "c", shop: "x" });
});

test("anteprima: riepilogo, esempi con differenze e conteggio da importare", () => {
  const riepilogo = { tipi: { prodotti: { totale: 3, nuovo: 1, collega: 1, collegato: 1, scarta: 0, con_differenze: 1 }, clienti: { totale: 2, nuovo: 1, collega: 0, collegato: 0, scarta: 1, con_differenze: 0 } } };
  const html = htmlRiepilogo(riepilogo);
  assert.match(html, /Prodotti<\/strong><span>3 letti/);
  assert.match(html, /resta il valore di Ishtar/);
  assert.equal(daImportare(riepilogo), 3);
  const tab = htmlEsempi("prodotti", [{ azione: "collega", nome: "Camicia <S>", sku: "CAM-S", prezzo: 49, scorte: 4, categoria: "Camicie", differenze: [{ campo: "prezzo", ishtar: 45, negozio: 49 }] }]);
  assert.match(tab, /Camicia &lt;S&gt;/);
  assert.match(tab, /prezzo: 45 → 49/);
  assert.match(htmlEsempi("clienti", [{ azione: "scarta", nome: "Anna", email: null, motivo: "Senza email valida" }]), /Senza email valida/);
  assert.match(htmlEsempi("ordini", [{ azione: "nuovo", numero: "#1", data: "2026-11-01T10:00:00Z", totale: 98, valuta: "EUR", righe: [{}, {}] }]), /#1<\/td><td>0?1\/11\/2026<\/td><td>98 EUR<\/td><td>2<\/td><td><span class="il-con-pill collegato">Nuovo</);
  assert.equal(testoEsito({ creati: 4, collegati: 2, saltati: 1 }), "Import completato: 4 creati, 2 collegati, 1 saltati.");
  assert.equal(escapeHtml(`"'`), "&quot;&#39;");
});

test("app consigliata: la prima non collegata che fa già qualcosa, mai la prova né chi verifica soltanto", () => {
  const items = [
    { id: "instagram", nome: "Instagram", stato: "non_collegato", uso: "Per ora verifica solo l'accesso" },
    { id: "demo", nome: "Prova", stato: "non_collegato", uso: "Funziona: prova" },
    { id: "telegram", nome: "Telegram", stato: "non_collegato", uso: "Funziona: i messaggi arrivano" },
    { id: "shopify", nome: "Shopify", stato: "non_collegato", uso: "Importa prodotti" },
  ];
  assert.equal(consigliata(items).item.id, "telegram");
  assert.match(consigliata(items).perche, /messaggi dei clienti/);
  items[2].stato = "collegato";
  assert.equal(consigliata(items).item.id, "shopify");
  assert.match(consigliata(items).perche, /senza modificarlo/);
  items[3].stato = "errore";
  assert.equal(consigliata(items), null);
  assert.equal(consigliata(undefined), null);
});

test("scheda di un'app collegata: ora del controllo e domanda prima di scollegare", () => {
  assert.match(testoControllo("2026-12-23T10:00:00Z"), /^Accesso controllato il 23 dic 2026 alle \d{2}:\d{2}$/);
  for (const x of [null, undefined, "", "ieri"]) assert.equal(testoControllo(x), "Accesso non ancora controllato");
  assert.match(domandaScollega({ nome: "Telegram", app: null }), /^Vuoi scollegare Telegram\? L'accesso salvato sarà rimosso\. I dati già importati restano nel pannello\.$/);
  assert.match(domandaScollega({ nome: "Google", app: {} }), /l'app sviluppatore resta/);
});
