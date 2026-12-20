# Recupero del primo pannello

Aggiornato: 21 novembre 2026 (Europe/Berlin).

**Connettori (21 novembre, notte):** app sviluppatore inserita una volta e conservata cifrata; pagina App e connettori con «Accedi con…», collegamento automatico (Shopify) o chiave guidata, e campi tecnici in «Avanzate». Import in sola lettura con anteprima da Shopify, WooCommerce e API personalizzata; Ishtar Lab prevale. Verificato con server finti, sul database con un negozio finto e dal vivo con un'API pubblica di test; non ancora con gli account del titolare. Dettagli nella sezione in fondo e in `piani di implementazione/02 Roadmap/Connettori - accesso semplice e import dai negozi.md`.

**Ultimo stato (21 novembre, sera):** backend v1 completato con le rotte commerciali della versione 2 (ordini, cassa, resi, bozze, evasioni, analisi, marketing, negozio online) e prerequisiti di vendita (regione Italia EUR, IVA 22%, ritiro in negozio). Il pannello originale ha la modalità «dati reali» (indicatore in basso a destra): 17 elenchi leggono e scrivono nel database tramite `frontend/ishtar-lab/moduli/` e il ponte `/api/m/…`. Backup con verifica di ripristino in `tools/backup_ishtar.py`. Connettori: solo Telegram, casella email e chat del sito hanno flussi; gli altri verificano le credenziali. Prossimi passi in `piani di implementazione/02 Roadmap/Dalla A alla Z - completare Ishtar Lab.md`.

**Stato precedente (21 novembre):** backend locale aggiornato al main GitHub `c7020bfc433c573d55f87d981e73f5c6bbcf53d8` (dopo l'unione della PR #12). Docker, API su `127.0.0.1:9273` e primo pannello su `127.0.0.1:4273` sono in esecuzione. CRM Chats e nuova pagina App e connettori sono visibili nella prima UI; la pagina legge 20 servizi dal backend e permette configurazione, test credenziali, OAuth, disconnessione, ricerca e filtri. Nessun account è stato collegato o credenziale inserita. Le operazioni di sincronizzazione/pubblicazione dipendono da implementazioni successive: vedi `piani di implementazione/02 Roadmap/Piano collegamento end-to-end.md`. Il pannello Chats è accessibile tramite ponte same-origin limitato. Database migrato e pulizia metadati eseguita dopo backup locale; dettagli e limiti in fondo a questo documento. La copia contiene overlay locali rispetto al repository upstream: non ripulire né sovrascrivere senza confrontare stato Git e stash di sicurezza.

## Obiettivo e ambito

Conservare il design del primo pannello mostrato dall’utente, originariamente aperto su `http://127.0.0.1:4173/lumelle#/home`, e adattarlo a Ishtar Lab con catalogo moda e dati dell’utente. Non sostituirlo con la seconda console Multi Outfit né con una nuova interfaccia. Catalogo e inventario sono integrati alle API; gli altri moduli conservano la UI e dati dimostrativi nel browser.

Cartella scelta: `C:/Users/reda_/Desktop/redx`. Origine: `C:/Users/reda_/Desktop/Progetti suddivisi/pannello di amministrazione del negozio`.

## File conservati e decisioni

- `frontend/`: i 32 file del pannello funzionante, copiati da `captures/lumelle/mirror` tramite il salvataggio, compresi JavaScript, CSS, icone e font. Sono i file effettivamente eseguibili, non una ricostruzione statica della foto.
- `Recupero-pannello-2026-11-06/originale/`: copia storica di 2.554 file (138,27 MiB) del progetto esistente, inclusi sorgenti, documentazione, catture, vecchi backup e Multi Outfit. Quest'ultimo rimane solo come conservazione aggiuntiva e non viene avviato.
- `Recupero-pannello-2026-11-06/MANIFEST-SALVATAGGIO.json`: elenco dei file e SHA-256, confrontati con l'origine prima e dopo la copia. Nessun file instabile o errore rilevato nella copia.
- Escluse solo dipendenze/cache rigenerabili: `node_modules`, `.cargo-target`, `.medusa` e altre directory di cache se presenti; elenco effettivo nel manifest. Nessuna dipendenza del progetto originale è necessaria per aprire il front-end recuperato.
- `verifiche/riferimento-utente.png`: immagine fornita dall'utente; `verifiche/integrita-frontend.json`: identità dei 32 file con il salvataggio.
- `avvia_pannello.py` e `Apri pannello recuperato.cmd`: server locale separato, Python standard già disponibile, porta 4273. Il server pubblica esclusivamente `frontend/`, non backup o configurazioni private.

Il salvataggio fotografa lo stato trovato oggi, non certifica com'erano i file prima delle modifiche dell'altro assistente. La cartella originale non è stata modificata e i suoi processi non sono stati fermati. Tutte le attribuzioni e i nomi sono conservati.

## Avvio

Fare doppio clic su **Apri pannello recuperato.cmd**. Lasciare aperta la finestra di avvio mentre si usa la copia. Indirizzo: `http://127.0.0.1:4273/lumelle/#/home`.

In alternativa, da questa cartella: `python avvia_pannello.py` e aprire l'indirizzo. Non utilizzare i vecchi launcher archiviati: puntano ai servizi del progetto originale.

## Stato delle verifiche

- Verificato: salvataggio senza errori, 2.554 file stabili durante la copia; identità dei 32 file nella copia del front-end.
- Verifica browser del pannello originale: apre Overview e mostra menu, grafico, coda ordini e prodotti.
- Verificato nel browser: avvio della copia, schermata Overview, Ordini, ricerca ordini (Yuki: 12 risultati), catalogo Prodotti e Impostazioni. Nessun ordine o prodotto modificato. Risultati in `verifiche/esito-controlli.json`.
- Verificato via HTTP: tutti i 32 file serviti dalle porte 4173 e 4273 coincidono con la copia conservata; i documenti del backup non sono esposti dal server (404). Dettagli in `verifiche/confronto-http.json`.
- Controllo statico preliminare del solo front-end in `verifiche/controllo-preliminare.json`: nessun eseguibile nativo, WebSocket, EventSource, sendBeacon, eval o service worker rilevato tramite ricerca dei relativi costrutti. Gli URL presenti e i riferimenti fetch/XHR sono elencati nel rapporto; non è una garanzia di assenza di codice dannoso.
- La restrizione incontrata inizialmente riguardava le connessioni locali dell’ambiente di esecuzione, non un blocco accertato nel pannello. Server separato avviato con i permessi necessari, PID 51012 alla verifica; il PID può cambiare negli avvii successivi.
- Backend estratto separatamente in `backend/` e controllato come descritto nella sezione successiva. Ora avviato su servizi indipendenti; non ancora integrato con il primo pannello. Nessuna pubblicazione eseguita.

## Limiti del salvataggio

- La copia del codice non comprende automaticamente i dati salvati nel browser dell'utente (`localStorage`, cookie o sessioni). La nuova porta ha uno spazio di salvataggio separato. I dati dimostrativi possono cambiare per animazioni, orario o preferenze del browser.
- Non è stato eseguito un dump dei database o dei volumi Docker. Non eliminare volumi o profili browser originali per ripulire il vecchio progetto.
- I file del pannello sono JavaScript/CSS compilati. Sono stati conservati anche i progetti di supporto presenti, senza promettere che i componenti React generati ricostruiscano il sorgente originale.
- I controlli funzionali svolti qui saranno indicati esplicitamente; non si certificano pagamenti, invio email, stampa o integrazioni reali.

## Prossimo passo

Recupero e controlli di avvio conclusi. Nella nuova sessione partire da questa cartella e concordare gli elementi da riportare allo stato desiderato dall'utente, mantenendo il salvataggio storico intatto. Non sostituire la prima interfaccia con la console Multi Outfit.

## Risorse valutate

Consultati AGENTS.md e RISORSE.md della raccolta e la memoria del progetto originale. REA valutato ma non necessario: i file effettivamente serviti sono presenti sul disco; non serve ricostruirli mediante reverse engineering. prompts.chat e nuovi plugin non necessari per questa copia. Riutilizzati Python e gli strumenti browser disponibili; nessuna installazione e nessun bootstrap globale, per rispettare la conservazione dell'origine.


## 6 novembre 2026 — Backend estratto e verificato

Richiesta successiva dell’utente: conservare anche il backend e controllare restrizioni o problemi; in seguito fornirà percorsi di dati, CSV e materiali del brand. Nessun dato reale importato.

- `backend/` contiene la copia completa di `multi-outfit/` del salvataggio, inclusi workspace e applicazioni di supporto richieste dal suo sistema di build. Non sostituisce la prima interfaccia in `frontend/`.
- Integrità verificata: 729 file inizialmente identici al manifest. Dopo la scansione l’indice Git della sola copia, aggiornato dallo strumento, è stato ripristinato dal salvataggio; verifica finale di tutti i 729 file senza differenze. Nessun sorgente applicativo corretto.
- Verifica mirata con Codex Security, scan `1f5b4912-cffd-4f3f-ac40-34734fdaf49f`, conclusa con copertura complessiva parziale. Tutti i 144 file TypeScript delle API personalizzate sono stati letti dal revisore baseline; controllati inoltre configurazione, permessi, connettori, seed e parti di autenticazione/esportazione della console. Non sono stati auditati integralmente tutti i modelli, migrazioni, viste secondarie, dipendenze o binari.
- Rapporto canonico: `C:/Users/reda_/.codex/state/plugins/codex-security/scans/backend/9b815bdc63aa6a7541fd9f92341a76e175927dde_20261106T185247Z_1mvukcit/report.md`. Nella stessa cartella: coverage.json, findings.json e threatmodel.md; evidenze in artifacts/verifiche/.
- Non individuati controlli di attivazione commerciale, kill switch o comandi da input HTTP nelle API custom esaminate. I controlli su ruoli, aziende, inviti, scorte e OAuth sono funzioni di accesso e validazione; nessuna protezione rimossa. Questo non certifica assenza di malware in tutto il computer o nelle dipendenze.

### Problemi e limiti accertati

1. **Isolamento non predisposto:** `.env`, Compose (`name: multi-outfit`), porte e nomi dei volumi puntano ancora ai servizi del progetto originale. Non eseguiti `avvia.ps1`, `ferma.ps1`, seed, migrazioni o prove che modificano servizi. Prima di avviare la copia, assegnare progetto, porte, volumi, database, bucket e chiavi indipendenti.
2. **Seed dimostrativo:** crea aziende approvate con password condivisa senza guard per ambiente demo. Il rischio è condizionato all’esecuzione e al mantenimento degli account; non verificata la loro presenza nel database attuale.
3. **WooCommerce:** la verifica del sito filtra l’hostname testualmente, non gli IP risolti. Potenziale SSRF limitata a proprietario, HTTPS valido e risposta ridotta; nessuna richiesta di rete eseguita.
4. **CSV della console di supporto:** CR interno non quotato può creare un record aggiuntivo con formula. Riprodotto con helper originale in ambiente temporaneo e parser CSV, non con Excel e non tramite database. Questo riguarda l’esportatore della console conservata col backend, non un componente sostitutivo della prima interfaccia.
5. **Accesso automatico locale:** la console di sviluppo ha `/__accesso-locale`, che usa le credenziali locali per ottenere un token admin. Non classificato come bypass remoto dimostrato; non attivo nella build statica. L’utente non ha ancora scelto se conservarlo. Non dedurre il consenso storico dal codice.
6. **Configurazione futura:** segreti JWT/cookie hanno fallback costanti se le variabili mancano (le variabili locali recuperate sono presenti); connettore demo dipende dalla sola variabile CONNECTORS_DEMO_URL; cache revalidate punta al root di localhost:3000 senza controllo dello stato HTTP. Prima di pubblicazione o uso reale, rivedere queste impostazioni.

I tre rilievi nel rapporto storico erano di gravità **bassa nel contesto locale e con i prerequisiti descritti**. Sono stati corretti nella fase successiva, documentata sotto; il rapporto storico sigillato non è stato riscritto.

### Verifiche realmente eseguite

- Parsing sintattico TypeScript 5.9.3: 352 file TS/TSX senza errori; Node --check: 25 file JS/MJS senza errori; due launcher PowerShell analizzati senza errori. Non è un typecheck completo.
- Due gruppi di test puri, in una cartella temporanea, con sette file copiati e senza database/rete: 32 superati, 1 fallito. Il test fallito costruisce un account simulato “Multi Outfit” ma si aspetta “Ishtar Lab” (nel test “riconosce una chiave valida e indica l’account” di `connectors.unit.spec.ts`). Non dimostra un errore dell’API Stripe reale.
- Primo tentativo dei test con SWC fermato per binding nativo non caricabile; test poi eseguiti compilando le stesse fonti con TypeScript. Nessuna installazione e nessuna dipendenza originale modificata.
- Nessuna prova completa di avvio API, autenticazione framework, caricamento file, provider reali, invio email, pagamenti, DB o importazioni effettuata.

### Prossimo passo aggiornato

Ricevere i percorsi dei dati, CSV e materiali del brand. Prima analizzarli in sola lettura: colonne, codici prodotto/SKU, varianti, prezzi, scorte, immagini e dati da mantenere. Non importare automaticamente. Preparare l’ambiente backend separato, definire la mappatura e verificare gli eventuali account demo prima di ripopolare i dati. Il primo frontend resta quello già recuperato; la sua integrazione con il backend è ancora da realizzare.


## Stato attuale — 6 novembre 2026: Ishtar Lab isolato e personalizzato

**Implementato e verificato:** isolamento operativo, correzioni dei tre rilievi, marchio Ishtar Lab e monogramma IH con stella. **Non ancora implementato:** collegamento del primo pannello al backend reale e importazione dei dati dell’utente. Nessun CSV o inventario reale importato.

### Ambiente indipendente pronto

- Progetto Docker `ishtar-lab-redx`; rete `ishtar_lab_redx_private`; quattro servizi nuovi verificati. Volumi dedicati `ishtar_lab_redx_postgres`, `ishtar_lab_redx_redis`, `ishtar_lab_redx_storage`, diversi dai volumi multi-outfit originali.
- Porte: pannello 4273 (invariato nella copia), API 9273, PostgreSQL 55730, Redis 56730 con password, S3 59730/console 59731, email 58730/SMTP 51730. Console di supporto 5283 opzionale, non avviata.
- Database nuovo `ishtar_lab_redx`, tabelle migrate, proprietario locale con password generata, bucket nuovo `ishtar-lab-assets`. Catalogo nuovo verificato vuoto. Nessuna copia, pulizia o migrazione del vecchio DB.
- File .env rigenerati con chiavi diverse dall’archivio originale; CORS pronto per il primo pannello. Connettore demo e revalidate del vecchio sito disattivati nella configurazione della copia. Il generatore non stampa segreti.
- Launcher nuovi: `Avvia Ishtar Lab.cmd`, `Ferma backend Ishtar Lab.cmd`. I wrapper backend avvia/ferma/migra e gli script package dev/start puntano alla copia. Stop con PID e percorso verificati, senza arresti per numero di porta. Stato/processi e log sono in backend/.runtime/.
- Risolto errore osservato del watcher Medusa su Windows: l’avvio stabile usa `start` con NODE_ENV development e non usa il watcher backend. Per applicare modifiche al backend arrestare/riavviare soltanto la copia. Nessuna modifica alle dipendenze del vecchio progetto.

### Correzioni verificate

- WooCommerce: parsing URL senza userinfo/query/fragment, sottocartella WordPress e porta HTTPS preservate; controllo A/AAAA nel lookup della connessione, IP verificati senza seconda risoluzione. Esclusi indirizzi speciali IPv4/IPv6 e prefissi non pubblici anche se risolti da DNS. Nessun redirect, TLS predefinito e timeout; gestione di risposte HTTP non standard senza eccezioni fuori dal promise.
- Seed demo: guard all’inizio prima delle modifiche; richiede ambiente test/development, opt-in esplicito e password fornita individualmente. Nessun valore di password demo incorporato nel seed. Il setup reale non lo esegue.
- CSV della console di supporto: quota anche CR, conserva protezione formule, Unicode e valori numerici. Corretto il test che si aspettava un nome diverso da quello simulato.
- Proprietario: inizializzazione recuperabile dopo fallimento parziale di registrazione/collegamento; metadati conservati e nessuna riassegnazione ad altri utenti. Segreti JWT/cookie obbligatori, senza fallback costante.

### Marchio applicato al primo pannello

- Nome software **Ishtar Lab**, nome negozio **Ishtar Hub**, logo IH con stella in bianco nel riquadro rosa esistente. Aggiornati sidebar, versione mobile, accesso, titolo dinamico delle pagine e favicon (anche ICO e icona Apple).
- Asset canonici in `brand/`: `ishtar-mark.svg`, `ishtar-icon.svg`, `ishtar-icon.png`, `ishtar-icon.ico`; copie servite in frontend/brand/. Adattamento vettoriale basato sulle foto fornite, senza modificare le foto originali; riferimenti in brand/riferimenti/.
- Conservate le attribuzioni originali nel commento iniziale dell’HTML. Percorso tecnico /lumelle e namespace dei dati conservati per non perdere lo stato del browser. Migrazione del solo nome dimostrativo Saltmarsh verso Ishtar Hub, lasciando inventario e preferenze esistenti.
- Conferma browser dopo reload: titolo Overview — Ishtar Lab, monogramma caricato, testo Ishtar Lab / Ishtar Hub, favicon nuova. Prova visiva in `verifiche/ishtar-lab-brand.jpg`.

### Verifiche finali

- Rapporto delle correzioni e dei limiti: `C:/Users/reda_/.codex/state/plugins/codex-security/scans/backend/artifacts-9785f2db587c420ae3dbcc3ecff1a6ba96888cc2d5d4cabc8765c58179bbc457/artifacts/fixes/ishtar-lab-2026-11-06.md`. Conserva separato il rapporto storico della scansione sigillata.
- 80 test unitari passati, inclusi DNS/IP speciali, retest impostazioni salvate, redirect, HTTP 600, seed, recupero proprietario e calcoli outfit; `verifiche/test-correzioni.json`.
- 13 casi CSV verificati con helper originale e parser Python indipendente.
- Typecheck API senza errori; typecheck e build della console di supporto completati; bundle del primo pannello controllati sintatticamente e asset SVG validi.
- 11 controlli pratici su servizi nuovi: health, anonimo negato, accesso proprietario, permessi, catalogo vuoto, connettori, demo assente, upload/lettura/rimozione del file di prova, chiavi distinte. Esiti in `verifiche/isolamento-servizi.json`.
- Arresto/riavvio reale della sola copia e secondo avvio senza duplicati verificati. Vecchi container multi-outfit rimasti attivi (uptime di ore) e volumi distinti confermati. I log conservano anche l’errore storico del watcher, precedente al nuovo avvio stabile.

### Priorità per la ripresa

1. Ricevere i percorsi dei dati, CSV e materiali del brand indicati dall’utente; analizzarli in sola lettura e definire mappatura, duplicati, varianti, prezzi, scorte e immagini.
2. Collegare il primo pannello alle API indipendenti con autenticazione e flussi reali, preservando il design scelto. Ora il pannello contiene ancora dati locali/dimostrativi e non riflette il DB nuovo.
3. Eseguire una prova di importazione controllata e revisione dei risultati prima di ripopolare tutto. Non usare il seed demo e non toccare il vecchio DB.

## Catalogo moda, materiali e piano aggiornato — 6 novembre 2026

Richiesta: rimuovere il nome tecnico precedente dall’indirizzo e il sottotitolo sotto Ishtar Lab; progettare inventario moda, importazione CSV con trascinamento, foto e campi configurabili con selettori rapidi, tab e pannello laterale verticale. Successiva autorizzazione esplicita dell’utente a integrare nomi e dati mancanti con valori fittizi.

Implementato e verificato:

- Frontend spostato nella sola copia operativa a `frontend/ishtar-lab/`. Riferimenti HTML, CSS e caricamento dinamico aggiornati, launcher e istruzioni di avvio allineati. `/lumelle` reindirizza al percorso nuovo; in browser il bookmark `#/products` è rimasto sulla pagina corretta. Server locale della sola copia riavviato con identità del processo verificata.
- Rimossa la seconda riga sotto il marchio nella sidebar e nel menu mobile. Titolo Ishtar Lab e logo conservati, nessun reset di inventario o preferenze nel browser. Screenshot in `verifiche/ishtar-lab-senza-sottotitolo.jpg`.
- CSV originale letto e copiato in `dati/sorgenti/inventario_2026-06-21.csv`, SHA-256 `24bc4d7dc7534e9601ef3fe711be148d54d260416e45c09b59ff51540dac813c`. Analisi in `dati/analisi-2026-11-06/`: 82 record, 52 SKU che sono URL foto, 52 categorie assenti, 22 nomi “Senza Nome”.
- Cartella `C:/Users/reda_/Desktop/Gemini/Workflow Agent E-commerce/media-runs` analizzata in sola lettura: 39 immagini leggibili, 16 contenuti unici; 13 output e 26 input da nome file. Due esempi visionati; nessuna associazione automatica a SKU. JSON dei workflow non letti né pubblicati.
- Copia dimostrativa creata con Artifact Tool: `outputs/ishtar-catalogo-20261106/inventario-demo.csv`, 82 SKU unici e 25 colonne tutte compilate; Tipo Dati DEMO, stato bozza, campi fittizi segnalati. Materiali, categorie, genere, colori e prezzi proposti sono valori per le prove, non schede verificate. Tre valori di genere rappresentati; codice a barre interno DEMO, senza inventare GTIN commerciali. Prezzi/costi zero integrati nella sola demo; stock originale conservato.
- I 52 URL foto sorgenti rimangono invariati; 30 foto mancanti hanno un segnaposto locale dichiarato. Nessun CSV importato nel DB e nessuna immagine caricata nel bucket. Registro dei cambiamenti e degli identificatori in `provenienza-demo.json`; spiegazione in LEGGIMI.md accanto al CSV.
- Verifiche in `verifiche/percorso-ishtar-lab.json` e `verifiche/catalogo-demo.json`: redirect, asset/font/favicon e bundle prodotti raggiungibili; JS controllato sintatticamente; CSV riletto con parser Python indipendente, 82 record, nessuno SKU-URL, nessun campo vuoto, stock e link originali preservati. Originale esterno e copia sorgente identici.

**Piano pronto, funzioni non ancora implementate:** `PIANO-INVENTARIO.md` contiene tassonomia di otto categorie, campi specifici, variante distinta dal prodotto, gestore di campi con tipi/unità/ordine/visibilità, pannello laterale, tab, pop-up colori, foto locali/URL, drag and drop CSV, mapping riutilizzabile, deduplicazione, lotti riprendibili ed esiti per riga. Consultate fonti ufficiali Google Merchant Center, Shopify e WooCommerce; documentate come riferimenti, senza nuove dipendenze o blocchi commerciali.

**Prossimo passo concreto:** implementare modello e API del catalogo moda e collegare il primo pannello al DB indipendente, preparando componenti modificabili che ne conservino il design. Seguire le prove di accettazione del piano; usare il CSV demo prima dei dati reali. Il catalogo candele ancora visibile resta dimostrativo finché il collegamento non è realizzato. Non dichiarare il trascinamento o i campi configurabili già operativi.

## 7 novembre 2026 — Catalogo operativo e ripristino del design originale

L’utente ha chiarito che voleva funzioni nell’app, non soltanto file e piano. Dopo una prima implementazione con layout alternativo ha chiesto esplicitamente di ripristinare l’interfaccia originale in tutte le pagine. Questa indicazione è vincolante: leggere `.ai-style-rules.md` e non sostituire nuovamente i componenti originali.

### Implementato

- API autenticata `/admin/ishtar/catalogo` protetta dai permessi, con validazione di prodotti e campi. I dati principali sono prodotti/varianti/offerte/inventario Medusa/Mercur; definizioni dei campi nei metadati dello store, attributi estesi nei metadati prodotto. Azienda Ishtar Lab e otto categorie predisposte con script idempotente; nessun dato del vecchio progetto modificato.
- Ponte locale `catalog_bridge.py` su 4273: inoltra soltanto catalogo e upload verso 9273. Credenziali solo server-side, Host/Origin/Fetch-Site e intestazione locale controllati. Modalità locale a singolo proprietario; non è una soluzione di login per una futura pubblicazione multiutente.
- 82 articoli demo importati, 82 SKU unici, quantità complessiva 72. Importazione iniziale registrata in `verifiche/importazione-demo-database.json`. Catalogo reale della copia distinto dagli altri dati dimostrativi del browser.
- Ripristinati i componenti originali di catalogo, inventario e home: tab, filtri, schede/lista, tabella e grafici. `catalogo/catalogo.js` è ora un adattatore al modello originale e un controller degli strumenti, non una pagina sostitutiva. Foglio CSS di base identico al backup; nuovi dialog usano glass, token e controlli esistenti.
- Creazione e modifica prodotto, scelta categoria/taglia/colore, prezzo/costo/scorte, foto multiple caricate nel bucket e campi configurabili persistenti. Configurazione corrente: 14 campi, compreso Altezza (cm) per Borse. Conteggi e modifiche rapide della tabella originale salvano nelle offerte reali.
- CSV da pulsante o trascinamento nell’area catalogo, anteprima, mappatura, creazione di campi per colonne nuove, controllo di nomi/SKU/categorie/numeri e modalità ignora/aggiorna per SKU. La reimportazione di 82 SKU esistenti è stata provata nell’interfaccia senza duplicazione. Il trascinamento fisico da Esplora file non è stato provato.
- Recuperati e ripopolati gli altri moduli dimostrativi, preservando le loro pagine. I riferimenti prodotto di ordini, collezioni e vetrina sono coerenti con il catalogo moda. Clienti denominati Cliente Demo, email example.invalid. Questi dati restano nel browser: non sono ordini/clienti importati nel DB.
- Risolti due errori introdotti durante l’integrazione: azzeramento dello stato prima che la risposta API fosse pronta e riferimenti a prodotti mancanti che causavano pagina bianca nella vetrina. L’avvio resta leggibile durante un’interruzione API e riprova il collegamento. Backup locali `ishtar:backup-candele` e `ishtar:backup-prima-ripopolamento-v5`; migrazione ripristino versione 5. Nessun database originale cancellato.

### Verificato

- 28 pagine principali aperte nel browser con ricaricamento completo, titolo e componenti visibili: dashboard; ordini/all/drafts/returns; prodotti/catalogue/inventory/collections; clienti/people/segments; analisi/sales/traffic/builder; marketing/campaigns/automations; sconti/codes/gift; canali/storefront/till/wholesale; app/installed/browse; impostazioni/store/team/shipping/alerts/appearance/data; help. Esiti in `verifiche/pagine-ripristinate.json`.
- Creazione da GUI di un prodotto temporaneo con PNG caricato e campo Altezza=32, verifica della persistenza nel DB e lettura dell’immagine dal nuovo archivio. Rimosso soltanto l’articolo QA; catalogo riportato a 82. Foto caricata conservata nel bucket. Esito in `verifiche/qa-catalogo-operativo.json`.
- Incremento di una scorta nella tabella originale, lettura dal backend e ripristino del valore iniziale. Accesso backend anonimo negato e richieste al ponte senza intestazione/origine locale respinte.
- Cinque test parser CSV superati, sintassi JS e typecheck API completati senza errori. CSS di base e attribuzione confrontati con backup: `verifiche/integrita-design.json`.
- Dashboard originale confermata visivamente; prova in `verifiche/dashboard-ripristinata.jpg`. Le prime prove prima della correzione hanno registrato errori storici della vetrina: non confonderli con l’esito finale.

### Avvio con BAT

`Avvia Ishtar Lab.bat` nella radice di redx, con helper `tools/apri-ishtar-lab.mjs`. Controlla Python/Docker, avvia Docker Desktop se necessario, avvia la sola istanza ishtar-lab-redx, attende l’API e il pannello e apre `http://127.0.0.1:4273/ishtar-lab/#/home`. Il CMD esistente rimanda allo stesso BAT. Test del BAT con `--no-browser` concluso con codice 0 e istanza già attiva, senza duplicati. Non provato l’avvio a freddo dopo un riavvio completo di Windows o con Docker inizialmente spento.

### Ripresa

Prima confrontare le pagine effettive con il design originale e leggere le prove. Le evoluzioni ancora previste sono in PIANO-INVENTARIO.md: più varianti nella stessa scheda, importazioni annullabili per lotto, immagini remote scaricate/associate con controlli e collegamento reale degli altri moduli. Non modificare layout o cancellare liste per queste attività. Nessuna pubblicazione esterna eseguita.

## 7 novembre 2026 — Licenza e vault dei piani di implementazione

Su richiesta dell'utente predisposta una licenza personale non commerciale per gli eventuali destinatari dei contributi originali Ishtar: nome/crediti conservati, invio privato delle modifiche entro 30 giorni dal primo uso, anche privato, e concessione al titolare del diritto di riutilizzarle. Non aggiunti blocchi, scadenze, telemetria o invii automatici. Il titolare mantiene l'uso dei propri contributi per l'attività, nel rispetto delle licenze dei terzi.

**Stato della licenza: bozza, non distribuita.** Nome legale/ragione sociale e recapito modifiche chiesti all'utente, ancora non confermati. Nome pubblico provvisorio Ishtar Hub, senza presumere una persona giuridica. Canonici LICENSE.md, LICENSING-SCOPE.md, THIRD_PARTY_NOTICES.md, CONTRIBUTING.md e licensing/LICENSOR.json. Fare verifica professionale prima della consegna a terzi.

Verifica legale mirata: index.html conserva © 2026 Hasib (OVERSHOOT) e rinvia a LICENSE.md non trovato nel materiale campionato. Accesso web alla pagina originaria e alla licenza non riuscito; non accertati diritti di redistribuzione o prezzo di 90 dollari. La licenza Ishtar non può rilicenziare quel materiale. Manifest API MIT preservato. I LICENSE installati di Medusa/framework 2.22.3 dichiarano un regime misto MIT/Enterprise, riscontrato nelle fonti ufficiali del tag: prima di distribuire inventariare i percorsi effettivi. Non affermare che tutto il backend sia MIT, né dedurre automaticamente che il modulo custom permessi sia l'RBAC Enterprise.

Creato e aperto nell'app Obsidian il vault **piani di implementazione**, indice 00 Inizia qui.md: 27 note, 12 categorie funzionali, 107 interventi con ID/priorità/criteri di accettazione, roadmap per fasi, architettura e Canvas, usi/vantaggi, fonti e prove selezionate, sezione licenza. I conteggi sono della creazione; aggiornare dopo modifiche. I moduli esistenti sono distinti tra operativo, parziale, DEMO e codice presente non integrato. Catalogo/inventario collegati; home/ordini/clienti/analisi e altri moduli restano demo browser. Nessuna nuova integrazione o ricerca mercato eseguita.

Configurazione locale Obsidian con strumenti core, senza plugin community, cloud o pubblicazione. Vault registrato tramite Apri cartella come vault e indice visibile. Verificati collegamenti interni, configurazione JSON/Canvas, ID unici, identità delle copie dei testi legali e impronte di dieci file applicativi immutati. Rapporti verifiche/vault-licenza.json e vault-manifest.json. Nessuna modifica all'app, al DB o al design per questa attività.

Prossimo passo: confermare titolare/recapito e chiarire diritti per eventuali consegne; sul prodotto partire da backup completo con ripristino verificato, varianti e lotto reale controllato, poi scegliere il primo sito da collegare. Consultare il vault insieme al piano inventario esistente, senza rigenerare/sovrascrivere le note curate.

### Aggiornamento titolare e recapito — 7 novembre 2026

L'utente ha comunicato **Reda Zahloul** e **ralreda54@gmail.com**. Compilati LICENSE.md, scheda titolare, guida contributi e copie/note nel vault. Credito richiesto: Ishtar Lab — progetto Ishtar Hub — Reda Zahloul. Stato: testo compilato per i soli contributi legittimamente disponibili, non pubblicato. Nessuna email inviata; recapito fornito dall'utente, non testato. LEG-01 parziale: resta la gestione dell'accettazione dei destinatari. Diritti frontend e licenze dei terzi restano da chiarire prima di distribuire il pacchetto completo. Nessuna modifica a UI, servizi o DB.


## 7 novembre 2026 — Consegna privata GitHub e licenza 1.1

Il titolare ha autorizzato app e vault su GitHub privato e un pacchetto scaricabile, senza attendere il suo rientro. Account verificato reda10nafil; repository privato creato: https://github.com/reda10nafil/ishtar-lab . Il caricamento e la release vengono confermati nel rapporto verifiche/consegna-github.json: la sola creazione del repository non prova che i file siano già caricati.

Licenza 1.1: modifiche solo con permesso scritto preventivo di Reda Zahloul; uso commerciale consentibile soltanto mediante suo permesso e accordo scritto separato; restituzione sorgenti a ralreda54@gmail.com, senza dati privati. Aggiunto schema commerciale non firmato. Diritti dei terzi e MIT preservati, nessun trasferimento della titolarità del titolare e nessun blocco nell'app. La richiesta di questa chat autorizza il lavoro di consegna.

Copia pulita in consegne/Ishtar-Lab, separata dal backend Git esistente e dall'archivio storico. Include codice, frontend compilato, backend sorgente, comandi BAT, note Obsidian, istruzioni di collaborazione e configurazione iniziale. Esclude credenziali/env, DB/volumi, dati sorgenti privati, log, cache, dipendenze e salvataggi storici. Dataset CSV dimostrativo della sola consegna anonimizzato nei nomi/fornitore/foto; nessuna modifica al catalogo sul PC del titolare. Compose della sola consegna usa il digest pubblico della stessa immagine RustFS invece del tag locale.

Prepara Ishtar Lab.bat e tools/prepara-installazione.mjs preparano un nuovo PC con Node/Python/Bun/Docker già installati, installando dal lockfile senza lifecycle script, generando chiavi nuove e inizializzando DB/catalogo. Verificati sintassi e controllo prerequisiti; non eseguito bootstrap completo su un PC pulito. I cinque test CSV restano superati. Non si presenta lo ZIP come EXE autonomo.

Vault ora con 29 note (schema commerciale e guida GitHub aggiunti), 107 attività invariate. Accesso al collaboratore non assegnato: nome utente GitHub chiesto e ancora mancante. Nessun invito a un'identità presunta. Per proseguire, usare ramo e pull request nella copia clonata; preservare UI e leggere GUIDA-COLLABORATORE.md. Il progetto operativo resta redx, nessun originale modificato.


### Istruzione finale GitHub — 7 novembre 2026

L'utente ha ordinato esplicitamente di rendere il repository **pubblico**, scaricabile da chiunque, e di non mandare inviti a nessuno. Questa istruzione sostituisce la precedente visibilità privata e la richiesta del nome del collaboratore, che è annullata. Pubblicare app+vault e pacchetto pulito, mantenendo avvisi/licenze dei terzi e senza affermare che la visibilità conceda diritti ulteriori. Non caricare credenziali, DB, dati sorgenti privati, log o archivio storico. Il titolare prevede di poter cambiare in seguito la visibilità: nessuna modifica futura automatica viene programmata.


### Caricamento sorgenti verificato — 7 novembre 2026

Repository pubblico https://github.com/reda10nafil/ishtar-lab, ramo main, prima consegna 56c2291d449585f54cf4c5dfc8ed47e2a494cddd. Push concluso e visibilità pubblica verificata. 615 file, codice app/backend, 29 note del vault e licenza 1.1. Nessun invito. Controllo sugli oggetti Git: nessuna corrispondenza con i nove segreti della configurazione campionata; esclusi file env/credenziali, DB/volumi, archivi e dati sorgenti privati. Test CSV 5/5 e controllo prerequisiti del setup passati; bootstrap pulito non provato. Pacchetto ZIP e release in preparazione; esito finale nel rapporto di consegna. Le segnalazioni whitespace di Git appartengono a testo/bundle recuperati e non sono state usate per riscrivere il design.

### Consegna completata e verificata — 7 novembre 2026

Repository pubblico: https://github.com/reda10nafil/ishtar-lab . Release: https://github.com/reda10nafil/ishtar-lab/releases/tag/v0.1.0-preview-20261107 . ZIP Windows: https://github.com/reda10nafil/ishtar-lab/releases/download/v0.1.0-preview-20261107/Ishtar-Lab-Windows-2026-11-07.zip . Snapshot del pacchetto: c551bed7cdb290af134a438cdb76f275b9e7d5ae, 615 file, 1.637 MiB, SHA-256 b221fab00ba60b5050a5224c9d64c3297051e9f6906bdf76aac30ce3c27875b5. Controllati integrità ZIP e hash di tutti i file del manifest; scaricamento anonimo riuscito e checksum identico al file locale. Main può ricevere questi aggiornamenti documentali successivi al tag; MANIFEST-CONSEGNA.json riguarda lo snapshot della release, non i successivi rapporti.

Inclusi app frontend/backend, BAT, preparazione e vault con 29 note. Esclusi segreti, DB/volumi, dati sorgenti privati e archivio storico. Non è un EXE autonomo: su un nuovo PC leggere README/GUIDA-COLLABORATORE ed eseguire la preparazione con Node/Python/Bun/Docker disponibili. Setup a macchina pulita non testato integralmente. I diritti dei componenti terzi restano distinti; nessun sistema di blocco aggiunto. Per ordine finale del titolare il repository è pubblico e non sono stati inviati inviti. L'app locale e il suo database sono rimasti intatti.

Copia Git di consegna: consegne/Ishtar-Lab con remoto origin. ZIP locale: consegne/Ishtar-Lab-Windows-2026-11-07.zip, checksum a fianco. Rapporto: verifiche/consegna-github.json. Non usare vecchi launcher o salvataggi storici per riprendere. Prossime evoluzioni nelle note del vault; nessuna automazione futura o cambio automatico di visibilità è stato creato.

## Aggiornamento — 8 novembre 2026: avviso e provenienza

L'utente contesta che gli avvisi possano essere stati inventati dall'assistente precedente. La sola presenza di un copyright non basta per certificare autore o titolarità. Verifica mirata: gli avvisi Hasib/OVERSHOOT sono nei commenti di index.html e 11 CSS, senza quelle stringhe fuori dai commenti nei file campionati. Non sono istruzioni eseguibili né prova di infezione.

Il manifest storico di site-to-desktop indica la cattura del 6 novembre da https://demo.codeandchill.store/lumelle/ . L'8 novembre una lettura diretta della pagina pubblica ha restituito HTTP 200 e lo stesso nome/avviso, anch'esso in un commento. La pagina HTML attuale ha contenuto diverso dal manifest; i due vecchi URL CSS/JS provati rispondono 404, quindi non è stato rifatto il confronto integrale dei byte con l'origine remota. Il lettore web non riusciva ad aprire il sito: il controllo è stato eseguito con una richiesta HTTP in sola lettura, senza eseguire il contenuto.

Questi riscontri sostengono l'origine indicata dai registri, ma non sono una ricostruzione di tutta la storia o una certificazione dei diritti. Non è dimostrato che l'assistente abbia inventato gli avvisi e non è stato accertato malware per la loro presenza. Nessuna scritta cancellata, nessun controllo di licenza rimosso e nessuna modifica a app, database o GitHub. Rapporti in verifiche/provenienza-remota-2026-11-08.json e verifiche/verifica-avvisi-2026-11-08.json.

## 8 novembre 2026 — Identita Ishtar e richiesta audit separato

Su richiesta esplicita dell'utente ripuliti i nomi di branding/contatti dimostrativi del precedente negozio nel pannello operativo. Profilo dimostrativo proprietario Reda Zahloul, email fornita, collaboratori con nomi DEMO neutri. Migrazione mirata mantiene ID, relazioni e schede prodotto, non modifica il database commerciale. Per le migrazioni future salva lo stato browser precedente prima delle sostituzioni; backup dei file anteriore in verifiche/prima-identita-ishtar-2026-11-08.zip. Gli ID tecnici e i namespace del browser restano compatibili per non perdere dati. Archivio storico e progetto originale intatti.

Le 12 intestazioni ripetute HTML/CSS sono state centralizzate in frontend/legal/AVVISI-COMPONENTI.txt, con testo originale e riferimento dai file; rimangono anche in THIRD_PARTY_NOTICES.md. Non sono state cancellate le licenze/commenti obbligatori delle librerie, né attribuito il codice altrui a Reda. Rimosso il commento di cattura del sito dalla pagina operativa e aggiornati metadati, vecchie email, testi receipt/gift/export e password della sola schermata dimostrativa in ishtar-demo (non autenticazione API).

Aggiunti link discreto Reda Zahloul · Licenza nella sidebar e dialog glass con condizioni, email e testo completo della licenza, servito in frontend/legal/LICENSE-Ishtar.txt. Credito limitato ai contributi Ishtar. Regole CSS originali identiche rimuovendo i commenti; nessun ridisegno di dashboard o inventario.

Verificati sette test (CSV e migrazione identita), sintassi JS, copia identica della licenza, otto pagine con ricaricamento completo, profilo e dialog visibili. Primo tentativo browser usava una pagina rimasta aperta con server ormai fermo: riavviata soltanto questa copia con il launcher, poi verifica riuscita. Le prime letture SPA senza reload erano premature, escluse dalla prova finale. Rapporto verifiche/identita-ishtar-2026-11-08.json.

L'utente ha chiesto una nuova chat dedicata ai security audits. L'audit deve verificare vulnerabilita e comportamenti indesiderati senza presumere che avvisi di copyright siano malware; nessuna garanzia di sicurezza viene dedotta da questa pulizia. Scopo e istruzioni in verifiche/BRIEF-AUDIT-SICUREZZA.md. Stato della chat e aggiornamento GitHub da registrare dopo la creazione/pubblicazione effettive.

### Chat audit creata — 8 novembre 2026

Creata su richiesta esplicita la chat «Ishtar Lab — audit di sicurezza», thread 01a1b96e-ca82-7cf3-a1cf-df5551840130, host local, progetto redx. Incarico audit Standard con prove non distruttive, nessuna correzione automatica. L’audit non è dichiarato completato: seguire la nuova chat e il suo rapporto.

### Identita pubblicata — 8 novembre 2026

Aggiornamento caricato su GitHub, commit d5235b84b5f2078294c953bda5cea9a89c7ba708. Release v0.1.1-preview-20261108 pubblicata e ZIP scaricato senza autenticazione, hash SHA-256 verificato: f82fd1dd0f263050f6236318bbe030d0a6e6e7fab94ef53dc1fa06b0674d5a73. Download: https://github.com/reda10nafil/ishtar-lab/releases/download/v0.1.1-preview-20261108/Ishtar-Lab-Windows-2026-11-08.zip . Otto pagine e sette test superati, stile originale conservato. Audit richiesto nella nuova chat 01a1b96e-ca82-7cf3-a1cf-df5551840130 attivo, non concluso. Gli avvisi obbligatori restano separati dal branding e non sono stati attribuiti a Ishtar.

## 12 novembre 2026 — Allineamento GitHub e stato effettivo dell'audit

Su richiesta dell'utente verificato il repository pubblico `reda10nafil/ishtar-lab`, ramo `main`, con base `c3684c2746871fadac76abcb1061eb91f1977536`. La copia Git di consegna è `consegne/Ishtar-Lab`; la radice operativa redx non è un repository Git.

Il confronto della selezione pubblicabile non ha trovato nuove funzioni o modifiche applicative da caricare. Conservati gli adattamenti della sola consegna: digest pubblico RustFS, percorso del CSV importabile e anonimizzazione di nomi, fornitori e foto. Non copiare indiscriminatamente il backend o il CSV operativo sopra la consegna.

Corretta la precedente indicazione di audit «attivo»: la nota `verifiche/audit-sicurezza-2026-11-08/STATO.md` documenta che l'avvio del plugin è fallito prima di ottenere scanId/scanDir. Nessuna analisi o conclusione di sicurezza prodotta da quel tentativo. La nota viene inclusa nella revisione documentale insieme agli aggiornamenti del vault; non si avvia un nuovo audit in questa sessione.

Verifiche del 12 novembre: sette test CSV/identità superati nella copia di consegna; codice e design conservati. Nessun avvio, arresto, importazione o modifica del database. Segreti, dati sorgenti privati e archivio storico restano esclusi. I dettagli della pubblicazione e dei controlli sui file sono registrati localmente in `verifiche/aggiornamento-github-2026-11-12.json` dopo l'esito effettivo.

Questa revisione aggiorna la documentazione del ramo principale; non genera una nuova release applicativa. Il pacchetto Windows più recente resta `v0.1.1-preview-20261108`; `MANIFEST-CONSEGNA.json` descrive lo snapshot di quel pacchetto, non i successivi aggiornamenti documentali. Per app e vault con le note correnti usare il ramo main o il suo archivio ZIP.

Prossimo passo: risolvere l'errore di apertura della scansione prima di riprendere l'audit richiesto; poi seguire le priorità del vault. Il backup completo di DB/foto con ripristino provato resta da realizzare: il repository pubblico non lo sostituisce.

## 12 novembre 2026 — Seconda app e consegna tecnica al collaboratore

Richiesta successiva dell'utente: condividere il backend, tutti i piani e una copia dell'altra applicazione dalla raccolta principale, sotto il nome `versione 2`, nello stesso GitHub. Le correzioni applicative saranno curate dal collaboratore. Interpretazione verificata sulle fonti: l'altra app è `pannello di amministrazione del negozio/multi-outfit`, il cui README la chiama Ishtar Lab; non è il motore Site to Desktop né il frontend recuperato.

Copiati 685 file selezionati in `versione 2/`, identici con SHA-256 della sorgente prima/dopo e della destinazione. Nessun launcher/hook/seed eseguito, sorgente e servizi originali intatti. Manifest `versione 2/MANIFEST-ORIGINE.json`. Esclusi Git annidato, env/credenziali (anche template originali), database, dipendenze, cache, log e build. Aggiunti modelli esplicitamente non operativi, memoria e istruzioni della copia. Regola .gitattributes per preservare anche i byte CRLF della sorgente nella consegna.

Il backend principale era già incluso. L'API è Node host; Docker esegue PostgreSQL/Redis/S3/email. Non è un servizio remoto condiviso dal solo upload. Versione 2: 149 file route, 9 directory moduli, 163 TSX console; prima base: 98, 7, 112. Seconda base con 52 percorsi ulteriori, marketing e negozio-online; API /admin/ishtar/catalogo presente soltanto nella prima. Nessuna fusione automatica tra backend.

Tre nuove note nel vault (ora 32 note Markdown) spiegano architettura, configurazione, porte, accesso pubblico/fork/PR, problemi Linux, rischio di rigenerazione segreti, differenze e triage delle segnalazioni. Inventari statici in piani di implementazione/99 Fonti. Le cinque immagini ricevute sono fonti private non caricate su GitHub. Il numero di 84 problemi appartiene all'analisi esterna fotografata: rapporto completo non disponibile, non verificato autonomamente qui e distinto dal tentativo locale Codex Security fallito.

Risorse condivise: AGENTS.md/RISORSE.md della raccolta consultati; REA e prompts.chat non necessari per copia e inventario. Riutilizzati Python standard, Git e controlli locali; nessuna nuova installazione. Ambiente della seconda copia predisposto come sorgenti per sviluppo, non come nuova istanza attiva. Avvio completo e Linux restano da provare; il collaboratore deve isolare identità, volumi e porte prima dei test.

La consegna per GitHub usa la copia pulita consegne/Ishtar-Lab. Esito effettivo, commit, verifiche e pacchetto sono registrati localmente in verifiche/consegna-versione2-2026-11-12.json. I manifest dei pacchetti precedenti restano storici; non vanno riscritti come se descrivessero la nuova revisione. Nessun invito, messaggio diretto o accesso a credenziali del titolare viene effettuato.

Prossimo passo: il collaboratore salva il proprio lavoro, legge Consegna tecnica al collaboratore e confronta la base usata nell'analisi con la nuova consegna; poi ambiente separato, rapporto completo, verifica dei problemi e PR con test/migrazioni/rollback. Nessuna delle 107 attività è chiusa dalla copia.

### Pubblicazione della consegna completa verificata — 12 novembre 2026

Repository pubblico aggiornato al commit 77ad2d519373ecc5332b914f10e6440b2d66a589. Release v0.2.0-handoff-20261112 pubblicata: https://github.com/reda10nafil/ishtar-lab/releases/tag/v0.2.0-handoff-20261112 . ZIP: https://github.com/reda10nafil/ishtar-lab/releases/download/v0.2.0-handoff-20261112/Ishtar-Lab-Completo-2026-11-12.zip . Download anonimo riuscito, SHA-256 534586aa1aa51dc3e89d95b318edbb2cfad600e349cb50b9387aaa5d8a0a3ecc, 3346244 byte, 1.325 file; confrontati tutti i 1.324 hash del manifest e i 685 hash della sorgente versione 2. La copia Git in consegne/Ishtar-Lab è allineata al remoto; gli snapshot della release non vengono riscritti con questa conferma successiva.

Controlli conclusi: sintassi 529 TS/TSX, 44 JS/MJS e 3 PS1 senza errori; sette test puri della prima app superati, 32 note Markdown nel vault e nessun collegamento mancante tra le nuove guide. Nessun servizio avviato o DB modificato, nessun invito/credenziale/foto privata pubblicato. Bootstrap Linux e typecheck/build completi della seconda app non eseguiti. Rapporto locale verifiche/consegna-versione2-2026-11-12.json. Prossimo passo del collaboratore: leggere la guida, salvare il suo lavoro, configurare ambiente separato e verificare i problemi prima di proporre modifiche.

## 12 novembre 2026 — Primo avvio locale isolato della versione 2

Su richiesta dell'utente di vedere la seconda app, installate 1.372 dipendenze dal lockfile con lifecycle script disabilitati. Preparata nuova istanza `ishtar-lab-v2-redx`, configurazioni e credenziali nuove esclusivamente locali; nessun env o DB copiato dall'originale. Compose locale in `versione 2/.runtime/compose.locale.yaml`, volumi `ishtar_lab_v2_redx_postgres`, `ishtar_lab_v2_redx_redis`, `ishtar_lab_v2_redx_storage` e rete dedicata. Nessuna modifica dei vecchi servizi.

Porte v2: console 5383, API 9383, PostgreSQL 55830, Redis 56830, S3 59830/59831, email 58830/SMTP 51830. Migrazioni nel nuovo DB `ishtar_lab_v2_redx` completate, creato soltanto proprietario locale e bucket privato `ishtar-v2-assets`. Nessun seed storico o prodotto demo importato; conteggio prodotti 0. Un tentativo di applicare la vecchia policy S3 pubblica è stato respinto dal controllo automatico; inizializzatore sostituito con creazione del solo bucket privato. La lettura pubblica delle foto non è attivata.

API e console avviate come processi separati e nascosti, con PID/log in .runtime. Vite usa `piattaforma/apps/console/vite.locale.config.ts`, l'env locale punta a 9383; il file originale vite.config.ts è conservato. Aggiunto script proprietario `src/scripts/prepara-proprietario-v2.ts` con guard sull'identità nuova. Nessuna sostituzione del codice applicativo del primo pannello.

Avvio successivo sulla copia già configurata: doppio clic su `Avvia Ishtar Lab versione 2.bat` nella radice redx, oppure `powershell -NoProfile -ExecutionPolicy Bypass -File avvia-locale-v2.ps1` dalla cartella versione 2. Non usare avvia.ps1/ferma.ps1 storici. Questo launcher locale non è un bootstrap completo per un altro PC né un aggiornamento della release GitHub.

Verificato: console e API v2 HTTP 200, accesso proprietario riuscito, dashboard Overview visibile nel browser su http://127.0.0.1:5383/ e prodotti 0. Primo pannello 4273 e API 9273 ancora HTTP 200. Nessuna modifica commerciale o account/provider reale. Rapporto locale `verifiche/avvio-versione2-2026-11-12.json` nella radice redx.

Limiti: nessun flusso commerciale completo provato. I log originali della v2 segnalano cache in memoria/fallback redisUrl anche se i provider Redis dedicati si collegano: non dichiarare risolta questa configurazione. Foto private richiedono un flusso di lettura autorizzato prima dell'uso reale. Per ora l'utente sta visionando un archivio nuovo vuoto. Nuovi file/configurazioni di avvio e memoria locale non caricati su GitHub in questa richiesta.

## 12 novembre 2026 — Permesso scritto al collaboratore satria64

Su istruzione esplicita del titolare pubblicata e riletta sulla issue #1 l'autorizzazione a satria64 per correggere i problemi individuati (RustFS, avvio Linux/macOS, preparazione/documentazione, dati demo e CSV), con fork pubblico e pull request da revisionare prima dell'integrazione. Commento dall'account reda10nafil: https://github.com/reda10nafil/ishtar-lab/issues/1#issuecomment-6822964299 .

Condizione esplicita: licenza Ishtar, titolarita di Reda Zahloul e avvisi/licenze terzi invariati. Comunicata la possibilita di valutare in futuro il suo nome nella licenza come riconoscimento del contributo; nessuna modifica della licenza o della titolarita attuata ora. Testo esatto e stato in licensing/AUTORIZZAZIONE-satria64-2026-11-12.md. Nessun invito, accesso di scrittura, merge o approvazione PR effettuato.

## 21 novembre 2026 — Aggiornamento locale al main e avvio completo

Su richiesta dell'utente confrontato il repository locale `backend/` con `reda10nafil/ishtar-lab`. Main avanzato dallo snapshot consegnato `77ad2d5` al commit remoto `c7020bfc433c573d55f87d981e73f5c6bbcf53d8` (PR #12 inclusa). Il messaggio Telegram documenta le PR #9–#12: CRM Telegram e pagina Chats, collegamento email, widget chat sito su Supabase; oltre agli aggiornamenti precedenti di inventario/magazzino. Il repository upstream è in `backend/backend/` e gli adattamenti locali/runtime sono conservati nei percorsi di overlay già presenti. Prima del riallineamento è stato creato il branch di recupero `codex/pre-update-2026-11-21` e uno stash `pre-update local overlay 2026-11-21`; non eliminare lo stash né assumere che il working tree sia pulito.

Aggiornato il runtime locale dipendenze con `bun install --frozen-lockfile --ignore-scripts`; lifecycle scripts disabilitati. Eseguite le migrazioni (`node infra/runtime.mjs migrate`): incluse le tabelle conversazioni. Verificata prima in modalità `controlla` e poi eseguita la pulizia richiesta nel messaggio Telegram; il controllo riportava 82 prodotti, backup DB conservato in `.codex-update/ishtar-pre-clean.dump`, esito finale: 82 record metadati ripuliti. Nessun prodotto demo ricaricato o sostituito.

Avviati in Docker soltanto i servizi isolati `ishtar-lab-redx`: PostgreSQL 55730, Redis 56730, storage 59730/59731, Mailpit 51730/58730; stato healthy/Up al controllo. Avviata l'API locale su `http://127.0.0.1:9273` e il primo pannello su `http://127.0.0.1:4273/ishtar-lab/#/home`, aperto in Chrome. Per rendere disponibile il CRM dal pannello originale è stato esteso `catalog_bridge.py` con un allowlist di rotte CRM, metodi, filtri, limiti e dimensioni body; non è un proxy generico. La home è stata osservata nel browser e le richieste iniziali catalogo/conversazioni hanno risposto 200 secondo il log del pannello. La verifica visiva della pagina Chats resta da completare se non appare nel browser.

Limiti: non eseguiti test di repository/build completi in questa sessione. Non sono stati collegati bot Telegram, casella email, progetto Supabase/Turnstile o dominio: il CRM è predisposto nel codice ma senza connettori live non riceve messaggi esterni. Non sono state inviate risposte. Backend e pannello sono lasciati avviati. Per riavvio usare le istruzioni del runtime isolato sopra, non i launcher storici.

Verifica conclusiva del 21 novembre: health API risponde HTTP 200 dal contesto autorizzato; log backend conferma richieste ripetute `GET /admin/conversazioni` e `GET /admin/risposte-rapide` con HTTP 200 mentre la pagina Chats era aperta. La pagina Chats è stata verificata visivamente: nessuna conversazione esistente; nessun messaggio inviato. Il timeout iniziale dei controlli HTTP dal contesto non autorizzato era una limitazione d'accesso locale, non un guasto persistente dell'API.

## 21 novembre 2026 — Connettori v2 nella prima UI

Integrata nella pagina originale `#/apps` la sezione Apps & connectors della console v2, mantenendo navigazione e stile della v1. La pagina usa le API connettori esistenti: 20 servizi restituiti dall'API, nove categorie, viste Collegate/Esplora, ricerca, dettagli, campi dinamici, segreti mascherati e cifrati server-side, salvataggio, test, OAuth, documentazione e disconnessione. Riutilizzati 18 marchi della console v2 con fonti conservate in `frontend/ishtar-lab/connettori/loghi/FONTI.md`.

Esteso `catalog_bridge.py` con allowlist limitata a `GET /api/connectors`, `POST/DELETE /api/connectors/:id`, `POST /api/connectors/:id/test` e `/login`. Il callback OAuth legge l'impostazione locale `CONNECTORS_RETURN_URL`, salvata nel `.env` ignorato da Git; la configurazione precedente è in `backend/.runtime/backup-configurazione/`. Nessun segreto è riportato nella memoria. Pannello e API riavviati dopo aver verificato che i processi sulle porte 4273 e 9273 appartenessero alle istanze redx.

Verifiche: sintassi Python/JavaScript, GET del ponte HTTP 200 con 20 servizi e controllo browser della pagina e del modale Instagram, inclusi campi e redirect OAuth. Nessuna credenziale inserita, OAuth avviato o collegamento/disconnessione/test verso account reali. Salvare o testare l'accesso non realizza da sé import ordini, pubblicazione social, fatturazione o report GSC/GA4; i flussi di utilizzo restano nel backlog.

Verifica conclusiva del 21 novembre: health API risponde HTTP 200 dal contesto autorizzato; log backend conferma richieste ripetute `GET /admin/conversazioni` e `GET /admin/risposte-rapide` con HTTP 200 mentre la pagina Chats era aperta. La pagina Chats è stata verificata visivamente: nessuna conversazione esistente; nessun messaggio inviato. Il timeout iniziale dei controlli HTTP dal contesto non autorizzato era una limitazione d'accesso locale, non un guasto persistente dell'API.

## 21 novembre 2026 — Ricognizione dei collegamenti mancanti e roadmap end-to-end

Su richiesta dell'utente letti il vault dei piani, lo stato effettivo di backend/UI e il catalogo connettori aggiornato. Creato `piani di implementazione/02 Roadmap/Piano collegamento end-to-end.md` come piano trasversale: spiega la distanza fra demo e uso reale, il flusso dei dati e otto fasi da backup e fonti autorevoli fino a sito, clienti/commercianti, CRM, GSC/GA4/Merchant Center, vendita, report e marketing. I criteri provider correnti sono collegati a documentazione ufficiale; ricontrollarli quando si implementa.

Aggiornati indice del vault, stato funzioni, architettura, roadmap per fasi, piani Siti/Analisi/Clienti, backlog Markdown/CSV e AGENTS. Il backlog resta esplicito: 107 interventi originari + 16 INT trasversali (123 totali); i nuovi riferimenti nei piani di categoria rimandano agli stessi INT e non duplicano conteggi.

Diagnosi: catalogo e Chats hanno collegamenti locali; Chats non ha canali reali configurati e la casella è vuota. Clienti, contatti/commercianti, dashboard, analytics, ordini/cassa, vetrina e marketing del primo pannello sono in parte demo; test di credenziali non significa sync. Nessuna piattaforma/domino del negozio, sorgente contatti, sistema autorevole o account GSC/GA4/Merchant Center è stato specificato. Pannello/API sono localhost, dunque webhook/callback pubblici non raggiungono l'istanza attuale. Non sono stati eseguiti import, collegamenti account, invii, test automatici o modifiche al codice applicativo in questo lavoro documentale.

Prossimo passo concreto: chiudere INT-01 (backup e ripristino) e INT-02 (fonti autorevoli), poi decidere piattaforma/dominio del sito e se usare Ishtar solo in locale o su hosting HTTPS. Senza queste scelte non si avvia un sync reale in sicurezza. Credenziali e dati clienti non vanno messi nelle note.

## 21 novembre 2026 — Audit mirato Cloudflare v1

**Stato:** revisione mirata statica e piano implementativo in `piani di implementazione/01 Piani per categoria/Sicurezza Cloudflare.md`. Cloudflare compare nel codice solo per Turnstile della chat del sito; non risultano integrazioni applicative di DNS/proxy, Tunnel, WAF, Access, Pages o Workers. Il launcher della v1 è documentato su loopback. Il progetto Supabase/Cloudflare del negozio e il suo dominio non sono collegati né verificati.

Rilievo condizionale da chiudere prima della chat live: il widget omette il captcha se manca la site key, perciò la registrazione anonima si può chiamare direttamente senza widget. La difesa vincolante deve essere la CAPTCHA protection Turnstile configurata lato Supabase con secret live, da provare in staging. La Supabase locale usa una chiave Turnstile test che accetta sempre, solo per prove; non riutilizzarla in produzione. Ulteriori controlli e aree non osservabili sono elencati nel piano.

La scansione automatica Deep Scan Codex Security è fallita prima dell'analisi: workbench in timeout dopo 300 secondi. Non dichiarare audit completo o esito automatico senza rilievi. Nessun codice, servizio o account esterno modificato; nessuna prova attiva eseguita. Prossimo passo per il deployment: staging con verifica diretta Siteverify/Auth, poi revisione read-only di dashboard Cloudflare, Supabase, hostname e CSP del sito.

## 21 novembre 2026 (sera) — Completamento della v1: dati reali nei moduli

Richiesta dell'utente: implementare tutto ciò che manca secondo i piani, poi recap e consigli dalla A alla Z.

**Fatto e verificato:**
- Backup e ripristino: `tools/backup_ishtar.py` (crea/verifica/elenco/ripristina). La verifica ripristina DB e archivio foto in copie temporanee e le confronta: superata (249 tabelle, 4.987 righe, 82 prodotti, foto servita). Copia dei dati del browser in `backup/browser/` dal ponte (`POST /api/backup/stato-browser`), una al giorno e su richiesta. `backup/` è ignorato da Git e contiene dati privati.
- Backend: rotte della versione 2 portate in `backend/piattaforma/packages/api/src/api/admin/{ordini,cassa,analisi,marketing,negozio-online,evasioni,impostazioni/app,catalogo/collezioni}` + moduli `marketing` e `negozio-online` con migrazioni. Adattate ai salvataggi atomici della v1 (scorte delle evasioni con il workflow `ishtar-scorte`). Typecheck pulito. Copia del codice precedente in `backup/codice/`. Script `src/scripts/prepara-vendita-ishtar.ts` eseguito.
- Pannello: motore `moduli/` (motore.mjs, moduli.js, elenco.mjs, guardie.js, moduli.css) + adattatori clienti, ordini/bozze/resi, sconti/carte regalo, ingrosso, marketing, negozio, sistema. In modalità reale il server è la fonte, le modifiche rifiutate tornano al valore salvato, gli id provvisori delle pagine sono legati agli id del database (`ishtar:alias-id`). Copia della demo in `ishtar:snapshot-demo` (17 elenchi) per tornare alla demo.
- Ponte: `/api/m/<percorso>` generato dai soli `route.ts` esistenti di 18 gruppi e dai loro metodi (94 rotte), parametri in elenco; test `verifiche/test_ponte_moduli.py`.
- Patch minime del bundle, per la sola robustezza: orologio reale in modalità dati reali (kit), fallback per i record demo «lucia» e «coast» (channels). Copie precedenti in `backup/codice/` (il kit originale è anche in `backend/frontend/`).
- Prove: 21 pagine senza errori; creazioni e modifiche dalle pagine originali per clienti, sconti, rivenditori e trattative; vendita in cassa salvata con scorte e dashboard aggiornate; pulizia dei dati di prova. Test: 113 (pannello) + 148 (copia repository) + 4 (ponte) superati.

**Limiti da non dimenticare:**
- Collezioni ancora nel browser: non esistono rotte di scrittura.
- Riquadro visite «Right now» simulato.
- Vendite non nel registro movimenti.
- Carte regalo non sospendibili: spegnerle le annulla, con conferma.
- Bozze, evasione, incasso e resi tradotti ma non provati con dati reali: servono clienti con indirizzo e prodotti pubblicati. Gli 82 DEMO sono in bozza, quindi la cassa non li vende.
- Il clic finale della cassa non si è potuto completare nel browser integrato (finestra non disegnata): provato creando l'ordine come fa la pagina.

**Non fatto:**
- Generazione testi con il connettore Claude: serve aggiungere l'SDK al backend, da concordare.
- Sincronizzazioni con sito, Google e Meta: mancano scelte e account del titolare.
- Allineamento del repository GitHub con queste modifiche.

**Prossimo passo:** leggere `piani di implementazione/02 Roadmap/Dalla A alla Z - completare Ishtar Lab.md`. Prima azione: backup su disco esterno; poi le decisioni del titolare (sito, fonti dati, hosting, account).

### Aggiornamento finale (21 novembre, sera)

- **Backend:** portati i subscriber di marketing; automazione «benvenuto» spenta.
- **Prove ripetute con il database vuoto:**
  - 35 pagine aperte senza errori;
  - andata e ritorno tra demo e dati reali;
  - vendita in cassa con il calcolo del pannello.
- **Correzione:** il primo numero d'ordine non è più «-Infinity».
- **Memoria del progetto:** vault in `_memoria/`, con VAULT-INDEX, Mappa, Continuità, Prossimi passi, Procedure e diario. Il checkpoint di sessione funziona con `--cwd C:/Users/reda_/Desktop/redx`, perché redx è registrato come progetto esterno.
- **Leggere all'avvio:** AGENTS.md, PROJECT.md, CHANGELOG.md, `_memoria/VAULT-INDEX.md` e l'ultimo diario.

## 21 novembre 2026 (notte) — Connettori semplici e import dai negozi

Richiesta del titolare: Shopify, WooCommerce ed e-commerce privato via API; connettori il più semplici possibile, con «Accedi con…» dove si può, per tutti i servizi.

**Decisioni del titolare:** Ishtar solo su questo PC ora, online in HTTPS più avanti; app sviluppatore create una volta con la guida; il sito privato ha API REST documentate (documentazione non ancora ricevuta); **Ishtar Lab prevale** su prodotti, prezzi e scorte.

**Ricerca su fonti ufficiali:** tabella per fornitore nella nota del vault; fonti complete in `piani di implementazione/99 Fonti/Connettori 2026-11-21/`. In locale funzionano i login di Google, TikTok (desktop), Pinterest e Fatture in Cloud (su localhost) e X (solo 127.0.0.1). Meta, LinkedIn e il login Shopify vogliono HTTPS. Shopify in locale usa il token automatico (client credentials, 24 ore, rinnovo da solo). WooCommerce `/wc-auth` non può funzionare in locale: chiave guidata.

**Fatto:**
- Backend:
  - tabella `connector_app` per l'app sviluppatore (cifrata, resta scollegando l'account; in alternativa `CONNECTORS_APP_<ID>_CLIENT_ID/_SECRET` nel `.env`);
  - modi di accesso calcolati dal server (login, automatico, solo online, chiave), guida e «uso» per ogni servizio;
  - Shopify con client credentials e, online, login con HMAC verificato;
  - correzioni dalla ricerca (TikTok PKCE esadecimale, ritorno localhost, token JSON di Fatture in Cloud, Plausible v2, Sendcloud v3, Stripe con chiave ristretta, Resend «solo invio»).
- Modulo `importazioni` con le tabelle `collegamento_esterno`, `lotto_importazione` e `ordine_esterno`:
  - lettori Shopify (GraphQL 2026-10), WooCommerce (REST v3) e API personalizzata (autenticazione, percorsi, paginazione e mappatura configurabili);
  - anteprima e applicazione a pezzi, ripetibile senza doppioni.
- `rete-pubblica.ts` esteso con parametri di pagina, POST e intestazioni di paginazione: i controlli su HTTPS, IP pubblici, redirect e dimensione restano tutti.
- Rotte nuove: `/admin/connectors/:id/app`, `/collega`, `/importa`, `/importa/:lotto`. L'import richiede anche i permessi sui prodotti e sui clienti. Il ponte le inoltra con un allowlist e ha nuovi test.
- Pannello: `connettori/connettori.js` riscritto sul componente esistente, viste in `connettori/viste.mjs`, stili con i token originali. Il bordo vetro dei dialoghi lunghi non scorre più col contenuto.

**Regole dell'import:**
- una variante esterna diventa un prodotto del pannello in bozza;
- una variante senza SKU riceve uno SKU generato;
- se un prodotto esiste già (SKU o legame), si collega e basta: le differenze si mostrano, i valori di Ishtar non si toccano;
- i clienti entrano con newsletter spenta, quindi senza email di benvenuto;
- gli ordini restano record esterni, che non toccano scorte né dashboard.

**Verifiche:**
- Backup `backup/20261121-203818` creato e verificato prima delle migrazioni.
- Test: backend 468, copia repository 148, pannello 118, ponte 7; typecheck pulito.
- Prova sul database con un negozio finto: 11 controlli superati e pulizia completa (`verifiche/import-finto-2026-11-21.json`).
- Rotte provate dal ponte e pagina controllata nel browser, anche a larghezza telefono.

**Non fatto o non provato:**
- Nessun account reale collegato: Shopify, WooCommerce e il sito privato aspettano le credenziali del titolare.
- Ordini importati non ancora visibili nella pagina Ordini.
- Nessuna sincronizzazione automatica né scrittura verso i siti.
- `db:migrate` ha eseguito anche due script Medusa in attesa, `create-super-admin-role` e `migrate-rbac-role-assignments`: dopo, accesso e ponte hanno funzionato.

**Rifiniture dopo la revisione:**
- Il token automatico di Shopify si rinnova solo quando serve (verifica e import): un'interruzione di rete non segna più il connettore «da sistemare». Un token ottenuto col login non viene sostituito.
- `confermato: false` (avviso «da verificare al primo collegamento») per Shopify, Stripe, WhatsApp, TikTok e API personalizzata.
- Campi GraphQL di Shopify controllati sulla documentazione 2026-10. Gli errori GraphQL vanno nel log del server, solo codici e messaggi dello schema.
- Test del giro completo di login: Fatture in Cloud con ritorno su localhost e stato monouso; Shopify con firma HMAC errata.
- `http://localhost:9273/health` raggiungibile dal browser.
- Codegen delle rotte (`.mercur/routes.d.ts`) aggiornato.
- `infra/prova-connettori.mjs` adattato al nuovo `/app`, ma non eseguito (richiede `CONNECTORS_DEMO_URL`).
- Limite noto: la console di supporto (`apps/console`, non usata) cerca ancora `client_id` tra i campi del collegamento.

**Verifica senza account (21/11, notte, su richiesta del titolare: collegherà Shopify e il sito più avanti):**
- **API personalizzata, prova reale** con un'API pubblica di test (DummyJSON, dati finti, nessun account), dal pannello attraverso ponte, backend e protezione di rete:
  - «Salva e verifica» riuscito;
  - anteprima di 194 prodotti, 208 clienti e 208 ordini in 8 secondi;
  - applicazione via HTTP di 3 elementi per tipo: 9 creati senza errori, seconda anteprima tutta «già collegata»;
  - pulizia completa: catalogo di nuovo a 82, nessun cliente di prova, connettore scollegato.
  - Rapporto: `verifiche/prova-reale-api-2026-11-21.json`.
- **Shopify:** le tre query e la prova del collegamento sono validate con il parser GraphQL contro uno schema ricavato dalla documentazione 2026-10 (un campo inventato viene scoperto). Il flusso del token e la lettura sono provati con fetch finte.
- **WooCommerce:** lettura provata con un server finto HTTP vero; la parte di rete è la stessa provata dal vivo con l'API personalizzata.
- **Migliorie nate dalla prova:**
  - nomi dei parametri dell'offset configurabili (es. skip e limit);
  - campo con l'elenco trovato da solo (products, users, carts…);
  - nuovo script `src/scripts/pulisci-import-fonte.ts <fonte> [conferma]`, che toglie solo ciò che un import ha creato.
- Test backend: 474.

**Prossimo passo:** il titolare segue la guida Shopify nella pagina App e connettori e preme «Collega», poi «Importa» per la prima anteprima reale. Per il sito privato serve la documentazione delle API.


## 20 dicembre 2026 — Collezioni nel database e storico della cassa

Richiesta del titolare: lavorare sul punto 6 dei piani («e sulle altre cose»), chiedere al consulente le risposte mancanti invece che a lui, avviare l'«applicazione desktop». Non esiste un'app desktop vera: è stato avviato Ishtar Lab con `Avvia Ishtar Lab.bat`, che ha acceso anche Docker Desktop da spento (avvio a freddo provato solo in parte).

**Fatto:**
- Backup `backup/20261220-224050` creato e verificato (258 tabelle, 82 prodotti).
- Collezioni nel database: rotte di creazione, modifica ed eliminazione in `src/api/admin/catalogo/collezioni/`, permessi `product_collections` e voci del registro. Adattatore `collezioni` in `moduli/sistema.mjs` ora scrivibile e registrato in `elenco.mjs`. In Medusa un prodotto sta in una sola collezione: il server rifiuta il secondo con un messaggio chiaro.
- Runtime del pannello (`moduli/moduli.js`, `motore.mjs`): la rilettura dopo un salvataggio non copre ciò che l'utente ha scritto nel frattempo; un adattatore può rimandare con `RIMANDA`; `unoAllaVolta` spostato nel motore.
- Cassa: `cassa/lib/storico.ts` registra vendite e annulli nello storico del Magazzino come movimenti «già applicati» del workflow `ishtar-scorte` (flag `gia_applicato` in `workflows/catalogo/movimenti.ts`). Lo storico non può far fallire una vendita incassata.
- Corretto il doppio scarico di `conStorico` per ordini con riserva (`ordini/lib/storico-scorte.ts`).

**Verifiche:** test backend 500, pannello 123, ponte 7, copia del repository 148; typecheck pulito. Collezioni provate via ponte (creazione, conflitto, titolo vuoto, eliminazione con e senza prodotti) e nel pannello vero: nome svuotato e riscritto, prodotti, visibilità, riletti dal database e dopo un vero ricaricamento. Dal pannello una collezione sparita dallo stato non viene cancellata: l'eliminazione resta solo nell'API, per un pulsante futuro. Vendita #5 in cassa: giacenza 2 → 1 → 2 con le due voci di storico, nessun avviso nei log; giacenza riportata a 0.

**Residui delle prove (dati demo locali):** ordine di cassa #5 annullato; voci di storico «Sale #5» e due rettifiche +2/−2 sul Portamonete Dolly; voci del registro delle collezioni di prova. Nessuna collezione rimasta.

**Non fatto:** pulsanti di annullo e resi nella scheda ordine (iniezione nel DOM con le classi originali) e aggiornamento GitHub con ramo e pull request: rimandati a una sessione nuova (`piani di implementazione/02 Roadmap/Passaggio di consegne 2026-12-20.md`). Nessuna pagina del pannello mostra ancora `/magazzino/movimenti`. La correzione di `conStorico` non è stata provata con un ordine online riservato sul database.
