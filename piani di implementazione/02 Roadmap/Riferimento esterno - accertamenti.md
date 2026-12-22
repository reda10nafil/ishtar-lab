---
title: "Riferimento esterno - accertamenti"
updated: 2026-12-21
type: accertamenti
tags: [ishtar-lab, roadmap, interfaccia, lingue, responsive]
---

# Riferimento esterno: accertamenti (Fase 0)

Fase 0 di [[Riferimento esterno - piano di rifacimento]], eseguita il 21/12/2026 con Playwright, senza codice di funzioni. Screenshot in `outputs/riferimento-accertamenti/` (`nostro/` e `riferimento/`, stessi nomi e larghezze). Il nostro pannello è stato fotografato in **«Dati demo»** (in «Dati reali» il database è quasi vuoto e le pagine sembrano vuote). Il riferimento è stato solo guardato: nessun modulo inviato.

## 1. Instradamento

Come funziona (letto nel kit `assets/kit-BLRx7j0_.js` e nel bundle `assets/index-Bjs79DLG.js`):

| Pezzo | Dove | Cosa fa |
|---|---|---|
| `To` | kit | elenco delle pagine valide: home, orders, products, customers, chats, analytics, marketing, discounts, apps, channels, settings, help |
| `wo` | kit | schede di ogni pagina, per esempio `orders: all, drafts, returns` |
| `Eo(hash)` | kit | legge l'indirizzo: **pagina sconosciuta → `home`**, **scheda sconosciuta → prima scheda della pagina** |
| `wt` | index | pagina → modulo da caricare (lazy) |
| `Dt` | index | gruppi e voci del menu laterale (Store, Sell on, Extend) con icona |
| `kt`, `gt` | index | nomi delle pagine per briciole, ricerca rapida e foglio del telefono |

Provato dal vivo: `#/finances` disegna la **Overview** con l'indirizzo che resta `#/finances` (titolo «Overview», briciola «Overview»). `#/analytics/finance` e `#/analytics/invoices` funzionano solo perché la scheda sconosciuta ricade su «Sales» e i moduli aggiunti coprono il contenuto (meccanica «scheda ospite», `moduli/scheda-ospite.js`).

**Precedente nel progetto:** la pagina **Chats** non c'era nel pannello originale (assente in `Recupero-pannello-2026-11-06/originale/.../index-Bjs79DLG.js`). È stata aggiunta dal collaboratore (PR #9–#12) modificando `To` e `wo` nel kit e `wt`, `Dt`, `kt`, `gt` nell'index; il contenuto è un modulo React vero (`chat/chat.js`) che usa i componenti del kit (Testata, Schede, Pill, Vuoto, Ricerca, Icona…). Allo stesso modo Products carica `catalogo/catalogo.js`.

**Esito:** una pagina di primo livello con voce propria nel menu è possibile, nel modo già usato per Chats. La via «ospite» su un indirizzo sconosciuto non regge: sotto resta montata la Overview, e briciola, titolo, menu ridotto e foglio del telefono andrebbero tutti rattoppati a mano.

Icone disponibili nel set originale (adatte): `wallet`, `bank`, `coins`, `cash`, `card`, `file`, `receipt` (già di Orders), `print`, `box`, `star`, `pie`.

## 2. Lingua

- `<html lang="en">`, nessun `translate="no"` né meta `notranslate`.
- **Pannello originale:** tutte le stringhe sono letterali inglesi dentro i bundle compilati (index, kit, pagine). Non c'è un file di testi. Date e numeri: `en-GB` scritto nel kit (7 volte), in home e products.
- **Moduli aggiunti:** stringhe italiane scritte nel codice (`moduli/*.js`, `connettori/`, parte di `catalogo/`), con formati misti: `it-IT` per date e valuta in recensioni, cassa e catalogo, `en-GB` per gli importi di finanza e fatture (risultato: «€1,716.00» accanto a «4 fatture aperte»), `en-GB` in tutta la chat.
- Esempi visibili di miscuglio: Analytics › Invoices a 820 px ha titolo e schede in inglese, indicatori e tabella in italiano; il pannello «App e connettori» è in italiano; la board ordini ha colonne «Da preparare / Preparati / Spediti / Consegnati» sotto «All orders / Drafts / Returns».

### Guasto della traduzione di Chrome

Il traduttore vero di Chrome non si può comandare da Playwright. Ho riprodotto il suo meccanismo: ogni nodo di testo sostituito da `<font><font>testo</font></font>`, una volta e poi con un osservatore che traduce anche il testo nuovo (come fa Chrome).

| Osservato | Dettaglio |
|---|---|
| **Numeri che si bloccano** | Il contatore «N on the shop» cambia ogni pochi secondi (23 → 24 → 26). Dopo la riscrittura resta fermo (25, 25, 25, 25, 25): React aggiorna il vecchio nodo di testo, che non è più nella pagina. Vale per contatori, totali del giorno, badge e testi dinamici della cornice |
| **Testi doppi** | Nella barra laterale compariva «€0[IT] [IT] today»: pezzi vecchi e nuovi mescolati |
| **Titoli spezzati** | I titoli `h1` sono divisi in lettere per l'animazione: il traduttore li traduce lettera per lettera («IT·O IT·r IT·d…») |
| **Frasi a pezzi** | Le frasi con numeri sono più nodi: «10 · orders · to pack» tradotti separatamente |
| Navigazione | Le pagine nuove si disegnano; nessun errore `removeChild` nei passi provati (ricerca, filtri, scheda ordine, cambio pagina). L'errore classico di React con i traduttori resta possibile quando sparisce un testo condizionale già riscritto |

**Esito:** l'ipotesi è confermata nella parte «si blocca»: con la traduzione attiva il pannello smette di aggiornare numeri e testi e i titoli diventano illeggibili. Rimedio: `translate="no"` sul documento e un selettore di lingua interno.

## 3. Layout

Giro completo: 13 pagine (originali e aggiunte) × 1280, 1440, 1920, 820, 390, più le stesse larghezze sul riferimento. Controllo automatico: nessuna pagina scorre in orizzontale; testi tagliati contati per pagina. Difetti:

| Pagina | Larghezza | Difetto | Causa |
|---|---|---|---|
| Orders › Packing board (nostra) | 1280 | La quarta colonna (Consegnati) esce a destra, tagliata; 59 nomi accorciati («Cliente Demo 1…») | 4 colonne a larghezza fissa nella griglia; nel menu largo restano ~1000 px. Nota: anche la board del riferimento a 1280 scorre in orizzontale (misurato). L'obiettivo da noi è «nessuna colonna tagliata», non copiare il riferimento |
| Orders › Packing board | 820 | Si vedono due colonne e mezza, la terza tagliata, la quarta invisibile | stessa griglia a 4 colonne; il riferimento a 820 mette **due colonne per riga** |
| Orders › Packing board | tutte | Pagina lunghissima (5.800–6.000 px): la colonna Spediti ha 38 schede in fila | nessun limite per colonna; il riferimento ha colonne di altezza contenuta (pagina ~1.550 px) |
| Returns › Board | 1280, 820 | Codici e nomi accorciati («R-224 · ordine #4321») | stessa griglia |
| Analytics › Finance | tutte | Titolo «Conto economico di ottobre 202…» tagliato; intestazione «Azioni» tagliata | cella con `overflow: hidden` troppo stretta |
| Analytics › Invoices | 820 | Tabella stretta: rivenditore, date e scadenze vanno su 3–4 righe | 7 colonne a 820 px senza impilamento |
| Analytics › Invoices | 820 | Lo «spostamento in basso» segnalato la notte non si è ripresentato in questo giro | da ricontrollare dopo il rifacimento |
| Menu laterale | 1440×900, 1280×800 | Con una pagina che apre le sottovoci, Settings e Help finiscono sotto la sfumatura e il riquadro dell'obiettivo; si raggiungono solo scorrendo il menu | menu scorrevole con maschera in basso (comportamento originale); più voci peggiorano |
| Overview | 1280, 390 | Righe accorciate nel riquadro ultimi ordini | accettabile, comportamento originale |
| Wholesale | 1280–820 | «Marlowe & Daughters» accorciato | accettabile |

Pagine originali (Overview, All orders, Customers, Products, Sales) a 1440 e 1920: nessun difetto evidente. A 1280 il menu resta largo (252 px); sotto 1280 il pannello passa da solo al menu a icone (84 px), il riferimento a 820 fa lo stesso.

**People, da vicino (1440):** la nostra pagina ha già struttura simile al riferimento (chip, ricerca, ordinamento, tabella Customer / Town / Orders / Spent / Last order). Mancano i **segmenti esclusivi** (VIP, Regular, New, At risk, Wholesale al posto di Regulars / New / Subscribed / Stockists che si sovrappongono) e la **colonna Segment** (da noi c'è Newsletter). Va completata, non rifatta da zero.

**Finances, da vicino (1440):** il riferimento ha sezione propria con schede Profit & loss / Payouts / Expenses, selettore del periodo, 4 indicatori con icona, grafico mensile «entrate, uscite, netto» e ripartizione delle spese. La nostra è una scheda di Analytics in italiano che parte con una lunga tabella.

## 4. Menu laterale

| | Riferimento | Ishtar Lab oggi |
|---|---|---|
| Gruppi | **Shop**: Dashboard, Orders (3), Products (6), Analytics, Customers · **Money**: Finances, Invoices, Discounts · **Talk**: Chats (3), Email (2), Apps · in fondo: Settings, Help center | **Store**: Overview, Orders (10), Products, Customers, Chats, Analytics, Marketing, Discounts · **Sell on**: Online shop, Shop till, Wholesale · **Extend**: Apps, Settings, Help |
| Sottovoci | nessuna nel menu: solo le schede nella pagina | la pagina aperta mostra le sue schede come sottovoci (comportamento originale del nostro pannello) |
| Telefono | barra in basso Home, Orders, Products, Chats, More | barra in basso e foglio «More» con tutte le pagine e le schede come pulsanti |

Voci aggiunte dalla notte e dove stanno:

| Voce | Dove sta | C'entra? | Proposta |
|---|---|---|---|
| Reviews | scheda e sottovoce di Customers | sì: anche il riferimento la mette in Customers | resta |
| Finance | scheda e sottovoce di **Analytics** | no: nel riferimento è **Finances**, voce propria nel gruppo Money | voce propria, icona `wallet` |
| Invoices | scheda e sottovoce di **Analytics** | no: nel riferimento è voce propria | voce propria, icona `file` |
| Packing board | **selettore «Elenco / Packing board»** dentro All orders | no: nel riferimento è una **scheda** di Orders con contatore | scheda `#/orders/packing` |
| Board dei resi | selettore «Elenco / Board» dentro Returns | il riferimento ha solo l'elenco | decidere (consulente) |
| Spesa e rischio | riquadro dentro Customers › Segments | in parte: va assorbito nei segmenti esclusivi | dentro Segments come nel riferimento |

Il foglio «More» del telefono e il menu ridotto riprendono la stessa struttura (Finance e Invoices oggi sotto Analytics anche lì).

## Screenshot più utili

- `nostro/ordini-board-1280.png` e `riferimento/ordini-packing-1440.png`: board tagliata e lunghissima contro board contenuta.
- `nostro/ordini-board-820.png` e `riferimento/ordini-packing-820.png`: tablet.
- `nostro/vista-finance-1440.png` e `riferimento/finances-1440.png`: Finance in Analytics contro sezione propria.
- `nostro/vista-invoices-820.png`: lingue mescolate e tabella stretta.
- `nostro/vista-people-1440.png` e `riferimento/clienti-people-1440.png`: People vicina al riferimento, senza segmenti esclusivi.
- `nostro/traduzione-simulata-1-cornice-ferma.png` e `nostro/traduzione-simulata-2-titoli-spezzati.png`: **simulazione** del traduttore (testo avvolto in `<font>` con il prefisso «IT·»), non la traduzione vera di Chrome. Nella seconda la cornice resta con i testi «IT·» congelati mentre la pagina torna inglese.

Nota a margine: la nostra All orders ha già colonna Items con miniature e caselle di selezione (in demo); la nota `02-ordini.md` le dava «non verificate» perché il database era vuoto.
