# Prove a schermo (Playwright)

## Da qui si comincia: lancio unico (piani, ticket 02, 23/12/2026)

Col pannello acceso, dalla radice:

- `node tools/prove-schermo/tutte.mjs --veloci` — dopo ogni modifica: console in demo e in «Dati reali», confronto delle catture, tocco.
- `node tools/prove-schermo/tutte.mjs` — tutte. Prima di chiudere un ticket; lasciarla in sottofondo, senza altri Chromium.
- `… tutte.mjs resi ordini` lancia solo le prove il cui nome comincia così; `--insieme=1` una alla volta; `--elenco` dice cosa c'è e cosa resta fuori, con il motivo.

Al massimo tre insieme, e mai due di quelle che ricaricano molto (`pesante` in `elenco.mjs`): il server del pannello apre una
connessione per ogni file, 134 a ricarica, e quattro prove insieme hanno finito quelle di Windows (pagine ferme 30 secondi,
23/12/2026). Per lo stesso motivo il lancio aspetta che le connessioni si liberino: se sembra fermo, è quello.

Esce con 0 solo se ogni prova è passata. Una prova fallita in compagnia viene rilanciata da sola: conta il secondo esito, ma il
resoconto tiene anche il primo («Passate solo da sole»). Esiti e foto in `outputs/prove-schermo/ultimo-giro/`.

- `elenco.mjs`: le prove e ciò che deve risultare da ciascuna. Una prova nuova va qui, con almeno un conteggio, oppure in `FUORI` con il
  motivo: lo pretende `verifiche/prove-schermo.test.mjs`. `verdetto.mjs` legge gli esiti, `corsie.mjs` decide cosa va insieme. Se una prova si ferma, `esegui.mjs` dice quali richieste erano senza risposta.
- `catture.mjs`: cinque viste (Dashboard, catalogo, ordini, scheda ordine, finestra) × scuro e chiaro × 1440 e 390, in «Dati demo», con
  ora ferma, catalogo inventato (`catalogo-finto.mjs`) e rete esterna chiusa. Se una vista cambia esce con 1 e mette in
  `outputs/catture-differenze/` prima | dopo | punti cambiati. Dopo un cambiamento **voluto e guardato**: `catture.mjs --accetta [vista]`.
  `--prova` cambia una vista e pretende di trovare solo quella. Il riferimento sta solo su questo PC (`outputs/catture-riferimento/`):
  il repository è pubblico, e su un altro computer va creato con `--accetta`.
- `prova-tocco.js`: telefono e tavoletta col dito, su 21 pagine. È il tocco **emulato da Chromium**, non un dito su un telefono vero.
- `prova-catalogo-gesti.js`: nuovo prodotto, foto, campi personalizzati, importazione CSV, con un server finto nel browser.
- `browser.mjs`: il Chromium nascosto. `giro-t08.js` accetta `LARGHEZZE=1920,1440` nell'ambiente per guardarne solo alcune.
- Fuori dal lancio unico restano le prove che scrivono nel database o vogliono dati preparati a parte: sono in `FUORI`.

## Storia, ticket per ticket

Script per `browser_run_code_unsafe` dell'MCP Playwright (parametro `filename`). L'MCP legge file solo dentro `redx/`, quindi restano qui.

- `giro-layout.js`: 15 pagine (dal 21/12 sera Finances, Expenses, Invoices e Packing board con i nuovi indirizzi) del pannello × 1280, 1440, 1920, 820, 390; screenshot a pagina intera e controllo automatico (scorrimento orizzontale, elementi fuori schermo, testi tagliati). Fase 0 in `outputs/riferimento-accertamenti/nostro/`; dal 21/12 sera scrive in `outputs/riferimento-fase1/giro/`, passa da solo in demo e torna su «Dati reali».
- `giro-riferimento.js`: stesse larghezze sul pannello di riferimento, sola lettura, in `outputs/riferimento-accertamenti/riferimento/`.
- `prova-lingua-runtime.js`: prova del 21/12 dello strato lingue. Con `page.route` inserisce prima dell'index un modulo che avvolge `jsx`/`jsxs` del runtime del kit e traduce testi, `title`/`label`/`sub` dei componenti, `placeholder`/`aria-label`/`title` degli elementi. Nessun file del pannello viene toccato.

- `modello-fase1.js` → `prova-fase1.js` (fase 1, 21/12): `node tools/modifica-bundle.mjs prova [--finta]` genera la prova con le modifiche ai bundle di `tools/bundle-fase1.mjs`; se i file serviti sono già modificati li lascia com'erano. Controlla menu e gruppo Money, Settings e Help fissi, menu ridotto, foglio «More», briciola, titolo, ricerca rapida, apertura diretta e vecchi indirizzi, packing board, poi 820 e 390. Passa da dati reali a demo e torna su «Dati reali». Cache del browser spenta con CDP (una rotta per ogni modulo apriva troppe connessioni e il server rispondeva ECONNREFUSED). Screenshot in `outputs/riferimento-fase1/prova/`.
- `prova-pagina-finanze.js`: primo passo della fase 1, pagina `finances` fittizia via `page.route`.
- `affianca.py`: affianca riferimento e Ishtar Lab alla stessa larghezza (`outputs/riferimento-fase1/nostro/` → `confronto/`).
- Lingue (fase 2, 21/12), tutte rimettono `ishtar:lingua` com'era:
  - `prova-lingua-decisioni.js`: prove (a), (b), (c) del ticket 02 con lo strato **prototipo** servito da `page.route`
    (non lo strato vero: per la guardia vera fa fede il test di `verifiche/lingua.test.mjs`).
  - `giro-lingua.js`: in IT e in EN apre ogni pagina e scheda del menu, tre schede laterali e ⌘K, ed elenca i testi
    visibili che sembrano dell'altra lingua (salta dati, `translate="no"` tranne su `<html>`, campi). Risultato in
    `window.__giroLingua`, da salvare con `browser_evaluate` + `filename` (`outputs/riferimento-fase2/giro-lingua*.json`).
    Va lanciato in «Dati demo» e poi in «Dati reali» (i testi del server compaiono solo lì).
  - `clic-lingua.js`: menu «Nuovo» e le sue finestre, account, notifiche, Registra spesa, nuova fattura, scheda e
    modifica di un prodotto, Personalizza campi, chip dell'Aiuto, foglio «Altro» a 390; non salva nulla (Esc).
    Risultato in `window.__clicLingua`.
  - `foto-lingue.js` → `affianca-lingue.py`: 6 pagine × 5 larghezze × 2 lingue in
    `outputs/riferimento-fase2/foto/<lingua>/`, poi le coppie affiancate in `outputs/riferimento-fase2/confronto/`.
- `foto-clienti.js` (fase 4, Clienti): People, Segments (anche 1100 e pagina intera) e scheda di un cliente in IT e EN a
  1920/1440/1280/1100/820/390, in «Dati demo», in `outputs/riferimento-fase4/nostro/<lingua>/`; rimette `ishtar:lingua`
  e la finestra. Poi `affianca.py --nostro outputs/riferimento-fase4/nostro/it --fuori outputs/riferimento-fase4/confronto/it
  --pagine clienti-people,clienti-segments` (idem `en`). Per passare alla demo: prima `imposta('reale')` e aspettare la
  lettura, poi `imposta('demo')`, altrimenti la demo resta vuota.
- `foto-recensioni-riferimento.js` (ticket 10, Recensioni): pagina Reviews del riferimento, sola lettura, a
  1920/1440/1280/1100/820/390 (a vista e a pagina intera), riquadro di risposta aperto e richiuso con Annulla, filtri Hidden e
  Published, in `outputs/riferimento-t10/riferimento/`.
- `foto-recensioni.js` (ticket 10): la nostra pagina Reviews in IT e EN alle stesse larghezze, in «Dati demo», in
  `outputs/riferimento-t10/nostro/<lingua>/`; misura colonne, schede fuori dal bordo e scorrimento orizzontale; apre
  l'editor della risposta, scrive e chiude con Esc (nulla si salva). Poi `affianca.py --rif outputs/riferimento-t10/riferimento
  --nostro outputs/riferimento-t10/nostro/it --fuori outputs/riferimento-t10/confronto/it --pagine clienti-reviews
  --larghezze 1920,1440,1280,1100,820,390` (idem `en`). `affianca.py` accetta da T10 `--rif` e `--larghezze`.
- `prova-recensioni-reali.js` (ticket 10): Reviews in «Dati reali» senza toccare il database. Con `page.route` le GET a
  `/api/m/recensioni` ricevono recensioni finte (prima nessuna, poi tre su prodotti veri) e ogni richiesta non GET verso
  `/api/m/` viene fermata nel browser e registrata; il server finto tiene il cambio di stato, come quello vero. Prova stato
  vuoto, spunta presa dal server, Pubblica → POST `/stato` e rilettura. Lascia il profilo su «Dati reali».
- Elenco «cosa manca» (22/12), tutti in sola lettura sul riferimento e in «Dati demo» da noi, tornano su «Dati reali»:
  - `leggi-sei-pagine-riferimento.js` e `leggi-sottopagine-riferimento.js`: Discounts, Chats, Email, Apps, Settings, Help
    center del riferimento e le loro sottopagine e finestre (aperte e chiuse con Esc), in `outputs/riferimento-elenco/riferimento/`.
  - `leggi-sei-pagine-nostre.js`: le nostre pagine corrispondenti (Sconti, Chat, Marketing, App, Impostazioni, Aiuto) e le
    loro sottopagine, in `outputs/riferimento-elenco/nostro/`.
  - `verifica-righe-elenco.js`: righe «da verificare» delle sezioni 0-3, 5, 10 (colonne degli ordini, scheda ordine,
    board, dettaglio prodotto, fattura), in `outputs/riferimento-elenco/verifiche/`.
- Ticket 11, passaggio A (22/12), Orders › Tutti gli ordini e scheda ordine:
  - `foto-ordini-riferimento.js`: Orders del riferimento e scheda della prima riga, sola lettura, a 1920/1440/1280/820/390, in
    `outputs/riferimento-t11/riferimento/`.
  - `foto-ordini.js`: la nostra pagina e la scheda del primo ordine online spedito o preparato, IT e EN, in «Dati demo», in
    `outputs/riferimento-t11/nostro/<lingua>/`; misura righe e scorrimento orizzontale. Poi `affianca.py --rif
    outputs/riferimento-t11/riferimento --nostro outputs/riferimento-t11/nostro/it --fuori outputs/riferimento-t11/confronto/it
    --pagine ordini,ordini-scheda --larghezze 1920,1440,1280,820,390` (idem `en`).
  - `prova-ordini-reali.js`: «Dati reali» senza toccare il database. Con `page.route` le GET di `/api/m/ordini` ricevono quattro
    ordini finti (`order_t11_…`, numeri 1001-1004) e un reso; se il database non ha clienti, anche `/api/m/clienti` riceve un cliente finto (`cus_t11_1`); ogni richiesta non GET verso `/api/m/` viene fermata e registrata.
    Prova che numero e mai id compaiano in elenco, ricerca, CSV (letto dal Blob, nessun file), scheda, «Rimborsa», resi, conferma
    del rimborso, scheda cliente, Home e ⌘K. Alla fine rilegge i dati veri e controlla che non resti nulla di finto (`esito.ordiniDopo`, `esito.clientiDopo`).
  - `foto-board-resi-riferimento.js` (T11, passaggi B e C): Packing board, Returns e scheda di un reso del riferimento, sola lettura,
    a 1920/1440/1280/820/390, in `outputs/riferimento-t11/riferimento/` (`packing-<w>.png`, `resi-<w>.png`, `resi-scheda-<w>.png`).
  - `foto-board-resi.js`: le stesse tre viste nostre (scheda del reso R-221), IT e EN, in «Dati demo», in
    `outputs/riferimento-t11/nostro/<lingua>/`; misura lo scorrimento orizzontale e prende il testo inglese a 1440. Poi
    `python tools/prove-schermo/affianca.py --rif outputs/riferimento-t11/riferimento --nostro outputs/riferimento-t11/nostro/it
    --fuori outputs/riferimento-t11/confronto/it --pagine packing,resi,resi-scheda --larghezze 1920,1440,1280,820,390` (idem `en`).
  - `prova-board-resi-reali.js`: Packing board e Resi in «Dati reali» senza toccare il database. Un finto server con stato dietro
    `page.route('**/api/m/**')` serve sei ordini (`order_t11_…`, numeri 1001-1006) e quattro resi (`ret_t11_…`, numeri 7-10, uno
    rimborsato col motivo libero e uno annullato) e accetta solo le scritture attese (avanza, riapri, approva, ricevi, rimborsa, crea
    reso), che registra in `scritture`; ogni altra richiesta non GET finisce in `inattese` con 503. Prova freccia e «Annulla»
    della board, riquadri e filtro dei resi, «Approva» e «Rimborsa» (con conferma) nella scheda del reso, «Avvia un reso» con un
    ordine rifiutato e uno buono. Alla fine rilegge i dati veri e conta quanto resta di finto (`esito.finti`, atteso `[0,0,0]`).
  - Passare alla demo dopo una prova in «Dati reali»: `imposta('demo')` solo quando `IshtarModuli.reali` ha già `orders` (lettura
    finita), altrimenti lo stato salvato tiene gli ordini finti e la demo li mostra.
- Attenzione: `page.goto` verso un altro frammento della stessa pagina non ricarica. Per un'apertura vera passare prima da `about:blank`.

- `giro-t08.js` (ticket 08, layout a tutte le larghezze, 22/12 sera): 14 sezioni e ogni loro scheda × 1920, 1440, 1280, 1100, 820, 390, in «Dati demo». Lingua nella riga `LINGUA` (`globalThis.__T08_LINGUA`, predefinita `it`; per l'inglese scrivere `'en'` prima di incollare il testo in `browser_run_code_unsafe`). Misura scorrimento della pagina, elementi oltre il bordo, testi coi puntini (esclusi quelli da 1 px per i lettori di schermo), contenitori che scorrono di lato, marchio e briciola tagliati, cosa copre il chip dell'origine dei dati quando non sta nella barra. Restituisce solo le viste con qualcosa da guardare. Screenshot della vista in `outputs/riferimento-t08/giro/<lingua>/`; per le catture affiancate copiarle in `outputs/riferimento-t08/nostro/<lingua>/` coi nomi del riferimento e lanciare `affianca.py --nostro … --fuori outputs/riferimento-t08/confronto/<lingua> --pagine dashboard,ordini,ordini-packing,clienti-people,finances,invoices --larghezze 1920,1440,1280,820,390`. Alla fine torna su «Dati reali» e rimette la lingua di prima.

- Ticket 12, passaggio A (22/12 sera), Finances:
  - `foto-finanze-riferimento.js`: le tre schede del riferimento e la finestra «Add expense», sola lettura, a 1920/1440/1280/820/390, in `outputs/riferimento-t12/riferimento/`.
  - `foto-finanze.js`: le nostre, IT e EN, in «Dati demo» (chi chiama passa prima alla demo dalla pagina del pannello, non da `about:blank`), in `outputs/riferimento-t12/nostro/<lingua>/`: `finances-<w>`, `finances-spesa-<w>` (finestra aperta dalla testata e chiusa con Esc), `finances-payouts-<w>`, `finances-expenses-<w>`, `finances-intera-1440`; misura scorrimento e elementi fuori bordo. Poi `python tools/prove-schermo/affianca.py --rif outputs/riferimento-t12/riferimento --nostro outputs/riferimento-t12/nostro/it --fuori outputs/riferimento-t12/confronto/it --pagine finances,finances-spesa,finances-payouts,finances-expenses --larghezze 1920,1440,1280,820,390` (idem `en`).
  - `prova-finanze-reali.js`: Expenses in «Dati reali» con spese finte e un finto server per `/api/m/spese` (ogni altra scrittura fermata): pillola della ricevuta, 403 simulato, nuova spesa dalla testata, Duplica, stato vuoto.
  - `prova-finanze-conto-reali.js`: Profit & loss in «Dati reali» con tre ordini finti su due mesi (`order_t12_…`, prodotti veri) e due spese: variazione sul mese prima, costo del venduto con la copertura, indicatori ed estratto uguali, 1440 e 390. Alla fine rilegge i dati veri (`esito.dopo.finti` = 0).
  - `foto-fatture-riferimento.js` (T12, passaggio B): Invoices del riferimento, sola lettura: elenco, scheda della fattura scaduta («5 days late») e finestra «New invoice», a 1920/1440/1280/820/390, in `outputs/riferimento-t12/riferimento/` (`invoices-<w>`, `invoices-scheda-<w>`, `invoices-nuova-<w>`).
  - `foto-fatture.js`: le nostre, IT e EN, in «Dati demo», in `outputs/riferimento-t12/nostro/<lingua>/` con gli stessi nomi: elenco, scheda della scaduta più recente (chiusa con Esc) e «Nuova fattura» dalla testata (chiusa con Esc: nulla si salva); misura lo scorrimento della pagina e della tabella, gli elementi oltre il bordo, le righe del piede della scheda e il fuoco dopo Esc. Passare alla demo con il chip o `IshtarModuli.imposta('demo')`: scrivere a mano `ishtar:modalita-dati` lascia nello stato i dati reali (0 fatture) e la prova non trova la riga scaduta. Poi `affianca.py ... --pagine invoices,invoices-scheda,invoices-nuova` come sopra (in `confronto/<lingua>/`).
  - `prova-fatture-reali.js`: Invoices in «Dati reali» con fatture e rivenditori finti e un finto server per `/api/m/fatture/<id>/stato` (ogni altra scrittura risponde 503 ed è registrata): elenco, «Segna pagata» dalla riga, 403 simulato con il valore del server, bozza segnata inviata dalla scheda (numero dal server, fuoco sulla riga, scheda riaperta col numero), collegamento diretto con le fatture lente 2 s, cambio di modalità con la scheda aperta, chiave sconosciuta. Catture in `outputs/riferimento-t12/nostro/reali/`. L'unica voce della console è il 403 simulato.
  - Giro ridotto: le variabili `globalThis.__T08_…` **non arrivano** allo script (ogni chiamata ha il suo contesto). Copiare `giro-t08.js` in `.playwright-mcp/` (unica cartella permessa oltre al progetto) cambiando le righe `LINGUA`, `DIR` e `SEZIONI`, lanciarlo con `filename` e cancellare la copia.

Dopo le prove: browser chiuso, `.playwright-mcp/` vuota.

- Ticket 05 (23/12 notte), Orders › Drafts:
  - `foto-bozze-riferimento.js`: il riferimento non ha Drafts; apre il suo «New order» a 1920/1440/1280/820/390 e lo chiude con Esc (sola lettura), in `outputs/riferimento-t05/riferimento/bozze-converti-<w>.png`. Per `bozze-<w>` e `bozze-vuoto-<w>` si copiano le catture Orders di T11 (`outputs/riferimento-t11/riferimento/ordini-<w>.png`).
  - `foto-bozze.js`: stato vuoto nei dati reali veri (`bozze-vuoto-<w>`), poi in «Dati demo» le tre bozze (`bozze-<w>`) e il foglio «Converti D-31 in ordine» (`bozze-converti-<w>`, chiuso con Esc), IT e EN, in `outputs/riferimento-t05/nostro/<lingua>/`; misura scorrimento e pulsanti del piede fuori dalla card; torna su «Dati reali». Poi `python tools/prove-schermo/affianca.py --rif outputs/riferimento-t05/riferimento --nostro outputs/riferimento-t05/nostro/it --fuori outputs/riferimento-t05/confronto/it --pagine bozze,bozze-vuoto,bozze-converti --larghezze 1920,1440,1280,820,390` (idem `en`).
  - `prova-bozze-reali.js`: «Dati reali» con due bozze finte servite da `page.route` su `/api/m/ordini/bozze` (ogni richiesta non GET fermata con 503 e registrata): sottotitolo, «da» appeso, nota vuota, nome del prodotto, piede a 1440 e 390, foglio di conversione, stato vuoto; alla fine conta le bozze rimaste (atteso 0).

- Ticket 13, passaggio A (23/12 mattina), Analytics › Sales e Traffic:
  - `foto-analisi-riferimento.js`: Sales e Traffic del riferimento, sola lettura, a 1920/1440/1280/820/390 (più `*-intera.png` a
    1440), in `outputs/riferimento-t13/riferimento/`.
  - `foto-analisi.js`: le nostre due schede in IT e EN alle stesse larghezze; sceglie la cartella dalla modalità del pannello
    (`nostro/<lingua>/` in «Dati demo», `nostro/reale-<lingua>/` in «Dati reali»); misura scorrimento ed elementi oltre il bordo.
    Poi `python tools/prove-schermo/affianca.py --rif outputs/riferimento-t13/riferimento --nostro outputs/riferimento-t13/nostro/it
    --fuori outputs/riferimento-t13/confronto/it --pagine sales,traffic --larghezze 1920,1440,1280,820,390` (idem `en`).
  - «Dati reali» con ordini finti: `page.context().route('**/api/**')` che serve `/api/m/ordini?tutte=1` e `/api/m/ordini/<id>`
    (forma di `ordineDaServer` in `moduli/ordini.mjs`) e risponde 403 a ogni richiesta non GET; poi `imposta('reale')` e
    **`page.reload()`**: l'orologio del pannello (oggi o 30 ottobre della demo) si fissa all'avvio, un `goto` allo stesso
    indirizzo con un altro frammento non ricarica. Per tornare alla demo: `imposta('demo')` con `reali.has('orders')`, poi
    `unrouteAll`.
  - Il tema chiaro non si accende scrivendo `lumelle:theme` a mano: usare il pulsante del tema.
- Ticket 13, passaggi B e C (23/12 mattina), Dashboard e Products › Collections:
  - `foto-dashboard-riferimento.js`: Dashboard e Collections del riferimento, sola lettura, alle cinque larghezze, in
    `outputs/riferimento-t13/riferimento/` (`home-<w>`, `collections-<w>`).
  - `foto-dashboard.js`: le nostre in «Dati demo» (da accendere prima), IT e EN, più a 1440 i cinque intervalli, il suggerimento,
    il tema chiaro dal suo pulsante, «Quasi finiti» con una scorta instradata e i 14 giorni di un prodotto venduto. Poi
    `affianca.py` come sopra con `--pagine home,collections,sales,traffic`.
  - `prova-cruscotto-reali.js`: passa da sola a «Dati reali» e serve ordini, impostazioni e collezioni finti con le rotte del
    contesto (ogni richiesta non GET fermata e registrata): 3 e 26 mesi, nessun ordine, obiettivo assente e 300 €, un rimborsato e
    un annullato di oggi. Attesi: `uguali: true` (totali letti a numero fermo = somma degli ordini), `scritture: []`, `errori: []`,
    `ordiniFintiDopo: 0`. Con `window.__t13SoloConti = true` nella pagina salta le foto.
  - Le foto aprono una scheda per larghezza, tutte insieme, ma scattano una alla volta e solo a pagina ferma (`scatta`): insieme il
    browser può ripetere gli stessi riquadri su tutta l'immagine. `mosse: []` = nessuna presa in movimento.
  - Dopo ogni giro: `python tools/prove-schermo/controlla-catture.py outputs/riferimento-t13` (elenca le immagini rotte da rifare).
- Ticket 16 (23/12), Dashboard come nel riferimento. **Trappola: nella demo il catalogo è quello VERO.** «Riordina», quantità, prezzi e
  stato dei prodotti fanno `POST /api/catalogo` e scrivono nel database anche in «Dati demo» (successo il 23/12: 24 pezzi in arrivo,
  poi annullati). Ogni prova che preme qualcosa deve prima mettere `page.context().route('**/api/**')` e fermare ciò che non è GET.
  - `foto-dashboard-t16.js` (demo, 40 s): IT/EN alle cinque larghezze più il tema chiaro; `misure` con `largo: false`, `fuori: []`,
    `tagliati: []`, `tabella: 0`. Poi `affianca.py --rif outputs/riferimento-t16/riferimento --nostro outputs/riferimento-t16/nostro/it
    --fuori outputs/riferimento-t16/confronto/it --pagine home --larghezze 1920,1440,1280,820,390` (idem `en`) e `controlla-catture.py`.
  - `prova-dashboard-t16.js` (demo, 40 s): riga e tastiera aprono l'ordine, «Imballato», «Riordina», ordine di «Quasi finiti» con scorte
    servite, obiettivo del mese 0 / 24.000 / vuoto. Attesi: `ripristino: true`, `errori: []`, in `scritture` solo la `POST` fermata.
  - `prova-dashboard-t16-reali.js` («Dati reali», un minuto): dati veri, poi 70 ordini finti serviti dalla prova. Attesi:
    `scritture: []`, `negozioUguale: true`, `ordiniFintiDopo: 0`, `errori: []`.
  - `giro-console.js` (ogni modalità, un minuto): 36 pagine a 1440 e 390 con errori e avvisi della console, pagine vuote e scorrimento
    orizzontale; in demo anche le foto di Impostazioni › Negozio. Attesi: `pagine: {}`, `vie: {}`, `scritture: []`. Da rifare a ogni
    ticket che tocca file comuni (`index`, kit, `moduli.css`, lingue); le foto delle Impostazioni mostrano l'email del negozio: non mandarle.
- Ticket 17 (23/12), Prodotti: Catalogo, Inventario, Collezioni e scheda. Vale la trappola del ticket 16 (catalogo vero anche in demo).
  - `foto-prodotti-riferimento.js`: il riferimento, sola lettura, in `outputs/riferimento-t17/riferimento/`.
  - `foto-prodotti.js` (demo, un minuto): IT/EN alle cinque larghezze, scheda a 1440 e 390, tema chiaro. In `daGuardare` restano solo
    i nomi lunghi accorciati nella tabella a 1280 e 820 (il nome intero è nel suggerimento). Poi `affianca.py` con `--pagine
    catalogo,scorte,collezioni` e, a parte, `--pagine scheda --larghezze 1440,390`.
  - `prova-prodotti.js` (demo, un minuto): ordine, filtri, punto di riordino, «Riordina» e «Ricevi», scheda. Le `POST` al catalogo
    ricevono una risposta finta nel browser: il database non cambia. Attesi: altre scritture nessuna, `errori: []`.
  - `prova-prodotti-reali.js` («Dati reali», un minuto): dati veri IT/EN a 1440 e 390, poi due ordini e due recensioni serviti dalla
    prova. Attesi: `scritture: []`, `errori: []`, riga finta con 3 venduti e copertura, scheda con 5 pezzi e una sola recensione.
  - `prova-soglia-ponte.py` (server vero, pochi secondi): punto di riordino con valore uguale, partenza sbagliata e negativo; con
    `--scrivi` una scrittura vera e il ripristino su un prodotto «(demo)». Ogni chiamata lascia una voce nel registro delle attività.
- Ticket 18 (23/12), menu, barra in alto e telefono. **Dopo `IshtarModuli.imposta(...)` aspettare almeno un secondo prima di cambiare
  pagina:** lo stato si salva con ritardo, e uscendo subito il browser tiene i dati della modalità di prima.
  - `chat-finte.js` (interruttore: la prima volta accende, la seconda spegne): serve chat, messaggi e risposte rapide inventati al posto
    del server e ferma ogni altra scrittura; `page.context().__chat.arriva(id, testo)` fa arrivare un messaggio. Serve anche al ticket 20.
  - `foto-menu.js` (demo, chat finte accese, 50 s): IT/EN alle cinque larghezze, «Nuovo», «Altro», tema chiaro, più le misure del menu a
    undici finestre. Attesi: `errori: []`, `tagliati: []`, `largo: false`; `sotto` pieno solo a 1366×650 e 761×900.
  - `prova-menu.js` (demo, chat finte accese, 40 s): «Nuovo» › Fattura, ricerca rapida anche da una fattura aperta (ne crea una nel
    browser), suggerimenti, verso delle pagine, numero delle chat sul telefono. Attesi: `errori: []`, `scritture` solo `…/letta`.
- Ticket 19 (23/12), sconti e campagne. Le prime due vogliono il pannello già su «Dati demo».
  - `foto-sconti.js` (un minuto): IT/EN alle cinque larghezze, finestre «Nuovo codice» e «Nuova campagna», tema chiaro. Attesi:
    `daGuardare: {}`, `errori: []`.
  - `prova-sconti.js` (50 s): gesti in demo, poi in «Dati reali» con un codice, un ordine e due campagne serviti dalla prova. Finisce su
    «Dati reali». Attesi: `errori: []`; `inviati` elenca ciò che sarebbe partito, niente arriva al server.
  - `foto-sconti-riferimento.js`: le stesse pagine del riferimento, in sola lettura.
  - `prova-date-demo.js` (mezzo minuto, profilo nuovo): demo nata dai «Dati reali» contro demo aperta per prima. Attesi: `prima: 0`,
    581 ordini uguali, diverso solo il 4138 (un'ora, cambio dell'ora).
  - `prova-sconti-ponte.py` (server vero, pochi secondi): crea, cambia ed elimina un codice e una campagna in bozza; alla fine stampa
    quanti ne restano. Lascia voci nel registro delle attività.
- Ticket 20 (23/12), Chat. Tutte con `chat-finte.js` acceso; dopo `prova-chat.js` rilanciarlo due volte per ripartire da chat pulite.
  - `prova-chat.js` (70 s): passa a «Dati demo» e fa tutti i gesti (letta, ricerca, risposta rapida, invio, «Riprova», messaggio nuovo,
    chiudi e riapri, ordine, profilo, scollega e ricollega, cassetto a 820). Attesi: `stessoId: true`, `daLeggere: 1` poi `dopo: 0`,
    in `errori` solo il 503 voluto. Resta su «Dati demo».
  - `foto-chat.js` (un minuto): IT/EN alle cinque larghezze, più testi tagliati. Attesi: `guai: {}`, `errori: []`.
  - `foto-chat-riferimento.js`: le stesse viste del riferimento, in sola lettura.

- Ticket 21 (23/12), Impostazioni, Aiuto e App. **Da qui le prove si lanciano anche da riga di comando**, dalla radice:
  `node tools/prove-schermo/esegui.mjs demo|reale tools/prove-schermo/<file>.js`. Usa un Chromium nascosto suo (il `playwright-core` del
  server MCP), con profilo vuoto già sulla modalità scelta, stampa solo l'esito e si chiude: niente da ripristinare. Più prove possono
  girare insieme, salvo quelle che scrivono nel database.
  - `prova-impostazioni.js` (`reale`, un minuto, **mai due insieme**): demo e «Dati reali» in un contesto nuovo. Le scritture sono finte
    tranne l'avviso «Chat», spento e riacceso davvero. Attesi: `si: 37`, `no: []`, in `console` solo il 503 voluto e il 404 della chat finta.
  - `foto-impostazioni.js` (`demo`, un minuto): IT/EN alle cinque larghezze, con due app collegate finte, più il tema chiaro. Attesi:
    `errori: []`; in `daGuardare` solo le schede di Impostazioni a 390, che scorrono. Negozio, Team e Avvisi mostrano l'email: non mandarle.
  - `foto-impostazioni-riferimento.js`: le stesse pagine del riferimento, in sola lettura.
  - `giro-console.js` va lanciato due volte, `demo` e `reale`, anche insieme.

- Ticket 23 (23/12), resi, recensioni e ricevute. Tutte con `esegui.mjs`; ogni scrittura si ferma prima del ponte.
  - `prova-resi.js` (`demo` e `reale`, anche insieme, mezzo minuto): scelta all'arrivo, reso di una vendita della cassa, rimborso.
    Attesi: `falliti: 0`, `inattese: []`, `errori: []`. In demo la scorta sale solo nel browser e niente parte.
  - `prova-recensioni-ricevute.js` (`demo` e `reale`): eliminazione, avviso, file della ricevuta. Attesi: `falliti: []`, `errori: []`.
  - `foto-t23.js` (`demo`, circa quattro minuti: lanciarla in background): sette stati IT/EN alle cinque larghezze, più il tema chiaro.
    Attesi: `errori: []`; in `misure` solo le schede di Ordini a 390, che scorrono. Con più di due finestre insieme Chromium è caduto.

- Ticket 24 (23/12), difetti generali. `esegui.mjs` accetta più file, eseguiti in fila sulla stessa pagina.
  - `prova-difetti-t24.js` (`demo`, un minuto): rimborsi, distinta, importi con la virgola, ricerca rapida, nuovo cliente, Esc, schede
    aperte mentre si passa ai «Dati reali». Attesi: `passate: 14`, `fallite: []`, `errori: []`. Scrive la foto della distinta.
  - `prova-demo-isolata.js` (`demo`): nessuna scrittura della demo arriva al server.
  - `foto-t24.js` (`demo`, `FASE=prima|dopo` nell'ambiente, in background): stati IT/EN alle cinque larghezze.
  - **Le prove della chat ora girano in `reale`**, perché in demo la chat è vuota per scelta:
    `node tools/prove-schermo/esegui.mjs reale tools/prove-schermo/chat-finte.js tools/prove-schermo/prova-chat.js` (idem `foto-chat.js`).
    `chat-finte.js` risponde al posto del server: cliente e ordini sono inventati, nessun invio parte.
  - `foto-menu.js`: in demo il contatore di Chat è zero; per vederlo lanciarlo in `reale` dopo `chat-finte.js`.
- Piani, ticket 01 (23/12), quadratura. `prova-quadratura.js` in `reale` mostra scheda, reso e cassa con ordini veri presi dalla copia del database; nel
  database del negozio non scrive nulla. Prima `ISHTAR_TIENI_DATI=<file fuori dal progetto> node backend/infra/prova-resi.mjs quadratura`, poi
  `DATI=<file> FOTO=<cartella> node tools/prove-schermo/esegui.mjs reale tools/prove-schermo/prova-quadratura.js`.
- Piani, ticket 03 (24/12), magazzino. `prova-magazzino.js` in `demo` (conteggio sulle scorte del browser) e in `reale` (movimenti, riserve,
  conteggio con rifiuto 412 e verbale): le risposte del magazzino sono finte e nessuna scrittura arriva al server. Foto in `outputs/piani-t03/nostro/`.
  Le scritture vere si provano su una copia del database: `node backend/infra/prova-resi.mjs magazzino`.
- Piani, ticket 04 (24/12), dati dimostrativi e campi. `prova-dimostrativi.js` in `reale` con un catalogo finto: «Prezzo da confermare» e conferma
  (anche senza costo), limiti e composizione nella scheda, modelli per categoria in Personalizza campi, riquadro «da confermare» dell'Inventario.
  Nessuna scrittura arriva al server. Le scritture vere: `node backend/infra/prova-resi.mjs dimostrativi`.
- Piani, ticket 05 (24/12), importazione ed esportazione. `prova-catalogo-gesti.js` (`catalogo`, in `reale` con catalogo, lotti, profili, foto
  ed esportazione finti) prova anche: lotto del file con ripresa e annullamento, resoconto scaricato, profili dei fornitori, foto dal computer
  abbinate per SKU (una richiesta JSON per foto), foto senza prodotto tolte solo su conferma, esportazione CSV e XLSX, il CSV esportato
  reimportato senza differenze e con una cella cambiata, la finestra ferma in «Dati demo». `prova-importa-esporta-reale.js`
  (`importa-esporta-reale`) apre la finestra con il server vero: elenchi letti dal server, CSV degli 82 prodotti veri reimportato fino
  all'anteprima («0 con modifiche»); ogni richiesta che non è GET si ferma nella prova, l'esportazione riceve le schede del GET del catalogo.
  Le scritture vere, su una copia del database: `node backend/infra/prova-resi.mjs importa-console|lotti|foto|esporta` (le foto create
  nell'archivio condiviso si tolgono alla fine).
- Piani, ticket 06 (25/12), modifiche in blocco. `prova-blocco.js` (`blocco`, in `reale` con un catalogo e i lotti finti nel browser):
  filtro «Prezzi da confermare», spunte della vista a elenco (in testa: tutti i mostrati) e segno sulle tessere, barra con i prodotti scelti
  non mostrati; anteprima completa prima di «Applica» (stato con il dimostrativo da confermare lasciato com'era, prezzo −10% ai centesimi con
  la conferma che decade, campo personalizzato valido per tutti i prodotti scelti), un rifiuto 412 su una riga con le altre che vanno avanti e
  il resoconto da scaricare, conferma in blocco dei prezzi dimostrativi (il costo solo dove è da confermare), storico in «Importa ed esporta»
  con l'annullamento, «Interrompi dopo il prodotto corrente» (una risposta tenuta ferma: finito quel prodotto, gli altri restano com'erano;
  intanto la finestra non si chiude), in «Dati demo» nessuna finestra e nessuna scrittura, inglese, larghezze da 1100 a 390. `prova-blocco-reale.js` (`blocco-reale`) fa lo stesso giro con il catalogo vero fino
  alle anteprime (conferma degli 82 prezzi, stato, prezzo) e legge lo storico dal server; ogni richiesta che non è GET si ferma nella prova.
  Le scritture vere, su una copia del database: `node backend/infra/prova-resi.mjs blocco`.
- Nota del 25/12 (ticket 06): `menu-finestre` apre undici pagine insieme. Una pagina fa 179 richieste (146 file, 33 al server) e si apre in
  circa 3 secondi; undici insieme passano dalle 6 connessioni che il browser apre verso il pannello (HTTP/1.0, una richiesta per connessione)
  e, col PC occupato da altri programmi, ci mettono 17-35 secondi, oltre i 20 dell'attesa della prova. Col PC libero passa da sola (70 s).
  Il rimedio è il server del pannello in HTTP/1.1 (piani, ticket 07), non un'attesa più lunga nella prova.
- Piani, ticket 10a (31/12-2/1), consensi alle email (CRM-02). `prova-consensi.js` (`consensi`, in `reale` con un server dei clienti finto che ha
  memoria e le regole di quello vero): iscrivere con fonte e finalità obbligatorie e la frase solo dopo la risposta, cambiare le finalità,
  togliere (con «Esc» niente cambia), riaccendere dopo la revoca, chi si è tolto dal link mentre la scheda era aperta, server spento e
  modifica in attesa, cliente nuovo con un indirizzo escluso, elenco degli esclusi, «Scrivi al gruppo», telefono, inglese, demo. In `contrasto` ci sono le due
  viste nuove (`consenso-scheda`, `consenso`). Le scritture vere, su una copia del database: `node backend/infra/prova-resi.mjs consensi`.
- Piani, ticket 07 (25-26/12), solidità, accessibilità, avvisi, versioni e stato dei servizi. Nel lancio unico:
  - `rete-assente` (`prova-rete-assente.js`, in `reale`, clienti finti): salvataggi senza rete, successo parziale, server che torna o
    spento all'apertura, cambio di pagina e chiusura con un salvataggio in attesa, ora dei dati nei riquadri (UX-03, ANA-05).
  - `salute` (`prova-salute.js`, in `reale`): stato del server vero e con risposte finte, soglie, campanella, interruttore per
    account, registro con il rimedio e il riferimento (OPS-10, OPS-05). Le scritture sono finte: al server non arriva niente.
  - `fuso` e `fuso-riapertura` (`prova-fuso.js`, `prova-fuso-riapertura.js`, in `reale` con risposte GET servite dalla prova):
    giorni e ore nel fuso del negozio da due browser lontani; la pagina che si riapre una volta sola quando il fuso cambia (UX-06).
  - `licenza-indicatori` (`prova-licenza-indicatori.js`, demo): finestra Licenza con versione e avvisi, elenco «Come si contano i
    numeri» in Aiuto, anche in inglese (UX-08, ANA-01).
  - `tastiera` (`prova-tastiera.js`, demo, 7-12 minuti): i flussi principali solo coi tasti (salto al contenuto, menu laterale,
    ricerca, scheda prodotto, nuovo codice sconto con errori, correzione e creazione, impostazioni, board con le frecce, menu
    «Nuovo», Licenza, finestra sopra una scheda). In ogni finestra il Tab gira dentro (due giri avanti, uno indietro) e alla
    chiusura il fuoco torna da dove era partito; errori, nomi e stati letti dall'albero di accessibilità di Chromium (CDP), che è
    ciò che Chromium passa ai lettori di schermo ma **non** un lettore di schermo vero. Misura anche l'anello del fuoco (almeno 3:1
    sui punti cambiati fra una fermata e le vicine, `misuraFuoco` in `contrasto-conti.mjs`) nelle finestre e in cinque pagine nei
    due temi: gli anelli deboli sono un elenco per il titolare (stili del bundle), non un errore (UX-05).
  - `contrasto` (`contrasto.mjs`, a sé, pesante, circa 6 minuti): 36 pagine e 9 finestre nei due temi, in «Dati demo» stabilizzati (le modifiche in attesa in «Dati reali», con clienti inventati)
    come le catture. Ogni testo si misura sui punti dello schermo: due foto, col testo e col testo nascosto, i punti cambiati sono
    le lettere; col colore calcolato quando il testo è pieno, dai soli punti quando è trasparente, sfumato o sotto opacità e
    filtri; dai punti decide la colonna di 24 px peggiore, ma non una con meno di un quarto dei punti della mediana (il bordo
    sfumato di una lettera tagliata); una riga tagliata coi puntini si misura nella parte visibile. Soglie AA: 4,5, e 3 per il testo grande; esenti il marchio e i controlli disattivati. Per il primo testo sotto soglia di
    ogni tipo salva un ritaglio e la regola CSS che dà il colore (CDP); salva anche l'albero di accessibilità di ogni vista e
    fallisce se un controllo o un'immagine non ha nome. Testi che non cambiano un punto: «coperti» (sotto un'immagine o un altro
    elemento, elencati a parte) o «uguali allo sfondo» (illeggibili, contano come sotto soglia). Esito e ritagli in
    `outputs/prove-07/` (fuori dal repository). `--prova` mette tre titoli finti e pretende di trovarne i due sbagliati;
    `--scuro`, `--chiaro` e i nomi delle viste restringono il giro. Conti puri in `contrasto-conti.mjs` (test in
    `verifiche/contrasto-conti.test.mjs`).
  - `accessibilita-noti.mjs`: le regole originali sotto soglia già mostrate al titolare, per tema, regola CSS e colore (64 il
    26/12, nella nota «Accessibilità - colori sotto soglia» del vault dei piani). Una regola nuova fa fallire `contrasto`; una
    sparita finisce in «risolti» e va tolta da qui. Se il titolare sceglie di portare i colori alla soglia, si svuota.
  - A mano, fuori dal lancio: `censimento-riquadri.js` elenca i riquadri e la loro riga di fonte e ora (ANA-05), in demo e in reale.
- Salvataggi e app desktop, S01a (26/12, UX-03 e OPS-02) e S02 (30/12, UX-10). Nel lancio unico:
  - `salvataggi` (`prova-salvataggi.js`, in `reale`, clienti finti con stato e catalogo vero in lettura con sopra le scritture
    accettate dalla prova, circa 3 minuti): che cosa resta di una modifica quando il pannello si chiude, il server risponde a
    metà, due finestre cambiano lo stesso cliente o la finestra si blocca. L'esito è ricavato dai fatti: scritture arrivate al
    server finto, valore dopo la riapertura, righe di «Modifiche in attesa» in «Origine dei dati» (coi pulsanti veri «Invia»,
    «Invia lo stesso» e «Scarta»), avvisi del pannello, conferma del browser. Ogni caso apre il pannello in una finestra sua
    (`window.open` da una pagina vuota, così può chiudersi da sola) e scrive dallo stato del pannello; modifica e chiusura stanno
    nello stesso `evaluate`, perché fra due chiamate di Playwright passano i 300 ms del motore. Ogni caso invia o scarta ciò che
    ha lasciato in attesa: alla fine l'archivio sul computer (IndexedDB `ishtar-attese`) dev'essere vuoto. La rete assente resta in
    `rete-assente`; riavvio del browser, server spento all'apertura, creazioni, rifiuti e altre finestre sono in `attese`.
    Fino a S01a queste modifiche si perdevano (dopo la sola conferma del browser, con un avviso o in silenzio); le attese segnate
    «(da S02)» sono diventate queste (issue 02 della mappa `.scratch/salvataggi-desktop`):

| Caso | Comportamento |
|---|---|
| a: chiusura nei 300 ms | riaprendo: «1 modifica in attesa», riga «non inviata»; «Invia» la salva |
| b1: chiusura mentre salva, il server scrive | riaprendo il database ha già il valore: niente resta in attesa |
| b2: chiusura mentre salva, il server rifiuta | riga «partita senza risposta: forse è arrivata»; qui si scarta (due clic) |
| c502, c504: il ponte non arriva al server | avviso «Non salvato … La modifica resta fra quelle in attesa», il pannello mostra il database; «Invia» la salva |
| cPersa: risposta persa dopo la scrittura | il database ha il valore: niente resta in attesa, e l'avviso dice «Il server non ha risposto, ma la modifica è già nel database» (dal 30/12) |
| e, g2: coda del catalogo, chiusura confermata o crash | riga senza pulsanti («parte da sola»); riaprendo il catalogo la invia da solo |
| f: due finestre, stesso campo | la seconda rilegge la prima prima di cambiarla; poi la prima vede il valore della seconda |
| f1: in attesa mentre un altro dispositivo cambia il campo | «Invia» rilegge e non sovrascrive: riga in conflitto coi due valori, serve «Invia lo stesso» |
| f2: due finestre, campi diversi | restano tutti e due |
| g1: crash con una modifica in coda dietro un'altra | la prima è arrivata, la seconda riga «non inviata» con «Invia» |
| g3: la stessa coda ripresa da due finestre aperte insieme | un solo invio (lucchetto del browser), tutte e due mostrano il valore |
| h: copia del browser | nessuna dalle prove, una al giorno, una col pulsante (dal 27/12 con dentro anche le modifiche in attesa) |
| ops02: «Dati reali», pagina dei dati | niente «Ripristina i dati demo» |

  - `attese` (`prova-attese.js`, in `reale`, circa 2 minuti): i casi trovati il 27/12 e il 30/12 dalle revisioni indipendenti, nel
    pannello vero. Solo alcuni casi: `ISHTAR_CASI=esc,scontrino` davanti a `node tools/prove-schermo/esegui.mjs reale …`.
    Clienti, ordini, cassa, campagne, una collezione e il catalogo vengono da un server finto con stato, che si può spegnere (502 su
    tutto), rallentare o far rifiutare; le altre letture sono quelle vere, nessuna scrittura esce dalla prova. Ogni caso ha un profilo
    suo (contesto nuovo); il riavvio usa una cartella temporanea e chiude davvero il processo del browser. Gli stessi difetti, col
    motore vero ma in tempo virtuale (chiusure in ogni istante, letture sovrapposte, disco pieno), sono in
    `verifiche/attese-motore.test.mjs`, `attese-catalogo.test.mjs` e `attese-elenco.test.mjs`: un secondo l'uno, da lanciare per primi.

| Caso di `attese` | Comportamento |
|---|---|
| apertura | senza toccare niente non resta né parte niente, anche con un prodotto che il catalogo non ha; quel prodotto resta nella collezione |
| riavvio | chiuso e riaperto il browser, la modifica c'è, non parte da sola, «Invia» la salva |
| primaLettura, spento | ciò che si cambia prima della prima lettura si vede subito e poi si invia; mai da solo |
| creazione | rifiutata con la scheda aperta mentre la pagina cambia ancora: una richiesta sola, e il cliente arrivato intanto dal sito resta (prima partivano la sua eliminazione e una seconda creazione) |
| vendite | due non riuscite con lo stesso numero provvisorio: due righe col loro importo, tutte e due si inviano; l'ordine arrivato intanto dal sito non si annulla |
| rifiuto | motivo del server nella riga e nell'esito, il fuoco resta su «Invia»; un'eliminazione dice chi si toglie |
| finestre | le righe di un'altra finestra aperta si leggono senza pulsanti; chiusa quella, passano qui |
| demo, copia | la demo dice solo quante aspettano; la copia del browser le contiene col loro valore |
| campagna | si invia solo al secondo clic |
| scorte, prezzo, catalogoSpento | variazione contata una volta con la risposta persa; prezzo rifiutato col motivo; coda visibile riaprendo a catalogo fermo |
| avvisi | due avvisi del negozio spenti di fila a server fermo: due righe, ognuna col suo avviso, e si salvano tutti e due (prima il primo spariva) |
| esc | finestra chiusa con Esc mentre «Invia» sta inviando: esce dalla pagina e l'esito si legge in un avviso |
| scontrino | in cassa, dopo una vendita battuta mentre la precedente non riusciva, il numero stampato è quello del database |

  - Dal 26/12 i browser delle prove (`navigator.webdriver` vero: `esegui.mjs`, `browser.mjs`) non mandano la copia del giorno dei
    dati del browser: prima ogni profilo vuoto ne faceva una e le copie vere uscivano da `backup/browser`. Il browser di Playwright
    MCP la manda ancora, una al giorno (profilo che resta). Il ponte tiene le ultime 30 copie più l'ultima di ognuno degli ultimi
    30 giorni (`verifiche/test_ponte_copie.py`).
- Salvataggi e app desktop, S01b (27/12, UX-03). Nel lancio unico:
  - `frasi-successo` (`prova-frasi-successo.js`, in `reale`, circa 10 minuti): coi «Dati reali» nessuna frase di successo prima
    della conferma del server dei dati del negozio; in demo le frasi partono subito, come prima. Ogni richiesta non GET è
    fermata o trattenuta dalla prova; le letture sono quelle vere (l'unica finta è la scheda di un ordine finto). Tre parti:
    Impostazioni › Negozio (risposta trattenuta 3 s poi rifiutata: nessuna «Dati del negozio salvati», resta «Non salvato»;
    trattenuta 2 s poi confermata con un 200 finto: la frase arriva dopo la risposta); l'inventario, 30 frasi dei bundle più
    quella della board degli ordini, ognuna con un gesto vero, prima in demo (frase entro tre secondi dall'ultimo gesto,
    nessuna scrittura) poi coi dati reali, con le scritture trattenute 2 s e poi rifiutate (403): nessuna frase né
    durante né dopo, il giro del motore tocca l'elenco della frase (o la coda del catalogo riceve la modifica) e la pagina
    chiede la conferma con la chiave di quell'elenco (si annota la chiave che arriva a `confermato`: una coppia con la chiave
    sbagliata farebbe sparire la frase anche quando il salvataggio riesce); con la scrittura trattenuta quella conferma deve
    essere ancora aperta (aspetta il giro, non risponde «no» perché il giro non c'era ancora) e dopo il rifiuto chiusa entro
    20 s; «Cliente nuovo» rifiutato deve mandare una sola richiesta di creazione; infine un
    giro confermato per la coda del catalogo (prezzo di un prodotto) e uno per i moduli (board degli ordini). Gli elenchi
    vuoti nel database (ordini, clienti, sconti, carte regalo, ingrosso, campagne, pagine, collezioni, team) si riempiono
    con la copia della demo, data al motore come se l'avesse letta dal server: nessuna scrittura per metterli.
  - Controllate invece che premute: la pagina App originale, nascosta dal ticket 21 (tre frasi: i suoi comandi ci sono ma
    non si vedono), e coi dati reali l'interruttore «attivo» del team, che non c'è (il server non sospende gli accessi).
    L'avviso del motore «Salvato solo in questo browser (…)» è ammesso per testo: tariffa, ritiro in negozio e barra degli
    annunci sono campi che il database non ha (consulente, 27/12).
  - Per chi la cambia: prima di ogni caso si chiudono le finestre rimaste aperte (pulsante «Chiudi») e si torna alla Home,
    perché una finestra aperta copre i pulsanti del caso dopo; i campi delle finestre si cercano dentro la finestra visibile,
    con l'etichetta presa dall'inizio («Percentuale» non deve prendere «Tipo: Sconto percentuale»); il tempo della frase in demo si conta dall'ultimo gesto (`premi`); l'unico prodotto in vendita è esaurito, quindi
    per «Nuovo ordine» la prova aggiunge prima un pezzo (in demo resta nel browser, coi dati reali con un 200 finto della
    prova). «Cliente nuovo» e «Nuovo ordine» non usano la copia finta dei clienti: con quella una creazione rifiutata
    ripartiva a ogni giro (170 richieste, tutte fermate dalla prova). Coi dati reali il database non ha clienti e senza
    cliente «Crea ordine» non crea niente: per quel caso la prova controlla che la finestra resti aperta, senza scritture né
    frase. Quattro casi coi dati reali provano solo «nessuna scrittura, nessuna frase» (`ordine-nuovo`, `carta-sospesa`,
    `campagna-invia`, `campagna-duplica`: la pagina o il server rifiutano prima di scrivere); bastano, perché altri casi
    trattengono scritture sugli stessi elenchi (consulente, 27/12).
  - Trovato dalla prova (27/12): la conferma salvava subito invece di aspettare i 300 ms del motore, e le ultime modifiche
    della pagina chiedevano un secondo giro mentre il primo era in volo; con un server lento una creazione rifiutata partiva
    due volte. Ora `confermato` aspetta il giro normale (`fermo()` in `moduli.js`): un cliente nuovo con la risposta trattenuta
    2 s manda una sola richiesta, come prima di S01b.
  - Inventario, classi e scelte nella issue 01 della mappa `.scratch/salvataggi-desktop`; l'aiuto che decide la frase è
    `moduli/esiti.mjs` (test in `verifiche/moduli-esiti.test.mjs`), le coppie dei bundle in `tools/bundle-s01b.mjs` (test in
    `verifiche/bundle-s01b.test.mjs`, con lo scanner che trova ogni chiamata all'avviso del kit nei bundle).
