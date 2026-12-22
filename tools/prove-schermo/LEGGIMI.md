# Prove a schermo (Playwright)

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
- Attenzione: `page.goto` verso un altro frammento della stessa pagina non ricarica. Per un'apertura vera passare prima da `about:blank`.

Dopo le prove: browser chiuso, `.playwright-mcp/` vuota.
