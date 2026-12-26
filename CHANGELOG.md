# Cronologia del recupero

## 2026-11-21 — Connettori v2 integrati nella prima UI

- Portata nella pagina `#/apps` la gestione connettori della v2, mantenendo l'interfaccia originale: 20 servizi dal backend, categorie, ricerca, collegate/esplora, modale configurazione, test, OAuth e disconnessione.
- Riutilizzati i marchi locali della console v2 con `FONTI.md`; esteso il ponte same-origin con rotte connettori esplicite e limitate.
- Impostato il callback OAuth locale verso la pagina App v1 tramite `CONNECTORS_RETURN_URL`; backup della configurazione privata conservato in `.runtime` (nessun segreto registrato qui).
- Controllati sintassi, GET connettori HTTP 200 (20 servizi), pagina browser e modale Instagram. Nessun account o dato credenziale trasmesso ai provider; nessuna prova esterna effettuata.
- Sincronizzazioni ordini, pubblicazioni e analisi collegate restano da implementare secondo la roadmap.

## 2026-11-21 — Backend aggiornato e Ishtar Lab avviato

- Allineato il repository backend locale al main GitHub `c7020bfc433c573d55f87d981e73f5c6bbcf53d8` (PR #12 inclusa), preservando gli overlay locali e creando branch/stash di recupero. Working tree contiene adattamenti locali; nessun commit creato.
- Installate dipendenze dal lockfile con lifecycle scripts disabilitati e applicate migrazioni CRM.
- Backup del database salvato in `.codex-update/ishtar-pre-clean.dump`; eseguita la pulizia metadati indicata dall'utente: 82 record aggiornati.
- Avviati i servizi Docker isolati, API `127.0.0.1:9273` e pannello originale `127.0.0.1:4273`. Home visibile in Chrome; richieste catalogo e conversazioni osservate riuscite. Esteso `catalog_bridge.py` con instradamento CRM locale limitato a percorsi e metodi espliciti.
- Nessun test/build completo eseguito. Bot, casella email e chat del sito non collegati a servizi reali; per la chat sito restano Supabase, Turnstile, dominio, lingua e conservazione.

## 2026-11-06 — Conservazione del primo pannello

- Richiesta: salvare nella cartella redx la prima interfaccia mostrata dall'utente, senza modificarne l'origine; precisazione esplicita di non usare la console Multi Outfit.
- Salvati 2.554 file del progetto esistente (138,27 MiB), con SHA-256 dell'origine prima/dopo la copia e della destinazione: zero errori e zero file instabili. Dipendenze e cache escluse sono elencate nel manifest.
- Preparata la copia utilizzabile del primo pannello in `frontend/`: tutti i 32 file identici al salvataggio. Multi Outfit conservato solo nel backup.
- Aggiunti launcher e server Python locale sulla porta 4273, senza dipendenze aggiuntive, per aprire il front-end separatamente dai servizi originali.
- Conservata la foto dell'utente in `verifiche/`. Predisposte istruzioni di continuità e limiti espliciti per dati browser e database, che non sono inclusi automaticamente nella copia dei file.
- Cartella e processi originali lasciati inalterati dall'assistente. Verifiche finali di avvio e navigazione da aggiungere dopo l'esecuzione.

## 2026-11-06 — Verifica finale della copia

- Server locale separato avviato su 127.0.0.1:4273; problema iniziale di connessione dovuto ai permessi dell’ambiente di esecuzione, risolto senza intervenire sull’app originale.
- Browser: Overview con grafico, Ordini e ricerca Yuki (12 risultati), Prodotti e Impostazioni verificati. Ricerca svuotata e ritorno a Overview; nessun ordine o prodotto modificato.
- Confronto HTTP: 32/32 file del front-end identici sia sull’origine 4173 sia sulla copia 4273. Documenti del backup non esposti dal nuovo server (404).
- Controllo preliminare statico del solo front-end: nessun eseguibile nativo o costrutto WebSocket/EventSource/sendBeacon/eval/service worker trovato; non è un audit di sicurezza completo. Rapporti in verifiche/.
- Recupero concluso; prossima sessione: partire da redx/PROJECT.md per decidere eventuali ripristini o modifiche, lasciando intatto il salvataggio storico.

## 2026-11-06 — Estrazione e controllo del backend

- Su richiesta dell’utente estratti 729 file in backend/ dal salvataggio, conservando il workspace di supporto senza sostituire la prima interfaccia. Verifica finale degli hash senza differenze; preservato anche l’indice Git storico dopo l’aggiornamento di metadati effettuato dallo scanner.
- Controllo mirato Codex Security concluso, copertura complessiva parziale e tre rilievi di gravità bassa nel contesto locale: credenziali fisse del seed dimostrativo, validazione destinazione WooCommerce e quoting CR dell’esportatore CSV. Rapporto e limiti collegati da PROJECT.md.
- Nessun blocco di licenza individuato nelle API custom esaminate; controlli di ruolo/tenant conservati. Nessuna garanzia estesa a dipendenze e computer.
- Sintassi: 352 TS/TSX, 25 JS e due launcher senza errori. Prove pure isolate: 32 superate, 1 fallita per nomi incoerenti nel test connettori. Nessun test mutante o servizio originale eseguito.
- Verificato che vecchi launcher e configurazioni riuserebbero porte e dati originali; non eseguiti. Nessuna correzione applicativa o importazione. Prossimo passo: percorsi dati/CSV/brand, mappatura e ambiente separato prima dell’importazione.

## 2026-11-06 — Correzioni, isolamento operativo e marchio Ishtar Lab

- Su autorizzazione dell’utente corretti seed demo, destinazione HTTPS/DNS WooCommerce e quoting CR del CSV; test incoerente riallineato. Revisione indipendente del candidato, corretti ulteriori casi IPv6/HTTP non standard e recupero del proprietario.
- Preparati e avviati servizi Docker e volumi nuovi per Ishtar Lab, DB vuoto con schema e proprietario locale, bucket dedicato e chiavi diverse. Aggiornati porte, comandi e wrapper; arresto basato sull’identità del processo. Vecchi servizi rimasti attivi, nessun dato reale importato.
- Risolto errore del watcher su Windows scegliendo avvio stabile senza watcher backend; testati stop/start e riavvio senza duplicati.
- Applicati al primo pannello nome Ishtar Lab, negozio Ishtar Hub e logo vettoriale IH/stella nel riquadro rosa. Aggiornate icone SVG/PNG/ICO e titolo scheda; conservati namespace dei dati, percorsi tecnici e attribuzioni.
- Verifiche: 80 test unitari, 13 casi CSV, typecheck API, typecheck/build console, 11 controlli pratici servizi; browser con branding confermato dopo reload. Esiti e prossimi passi in PROJECT.md.
- Prossimo passo: dati/CSV/brand dell’utente, mappatura e collegamento del primo pannello alle API reali prima dell’importazione.

## 2026-11-06 — Percorso Ishtar Lab, inventario moda e dati demo autorizzati

- Rinominato il percorso operativo in /ishtar-lab/, con redirect compatibile e aggiornamento dei launcher; rimossa la seconda riga sotto il marchio in sidebar e menu mobile. Verificati pagina prodotti, asset e bookmark. Backup dei file modificati in verifiche/prima-percorso-ishtar-lab.zip.
- Analizzati CSV e immagini forniti in sola lettura: anomalie rendicontate e manifest locale senza leggere i JSON dei workflow. Conservata copia CSV identica alla sorgente.
- Su successiva autorizzazione dell’utente creato inventario-demo.csv con 82 record e 25 campi, marcatori DEMO/bozza e registro delle integrazioni fittizie. SKU-URL sostituiti nella copia, nomi e dati mancanti integrati, foto mancanti con segnaposto; stock e URL foto originali conservati. Verifica indipendente del CSV conclusa.
- Salvato PIANO-INVENTARIO.md: categorie moda, campi specifici e configurabili, selettori colori/taglie, pannello laterale e tab, upload foto, importazione CSV tramite trascinamento e mappatura personalizzabile. Queste funzioni restano da implementare; nessuna importazione DB effettuata.

## 2026-11-07 — Funzioni nel pannello, ripristino UI e launcher BAT

- Collegato il primo pannello alle API isolate e importati 82 articoli demo con offerte/scorte. Aggiunti creazione/modifica prodotto, foto, campi personalizzati e importazione CSV con anteprima e gestione SKU.
- Su correzione dell’utente eliminata la pagina alternativa e ripristinati componenti originali di catalogo, inventario e dashboard. Conservato il CSS base, integrati i pulsanti nella testata e adattati gli strumenti ai dialog glass originali.
- Ripopolati i moduli dimostrativi del browser, riparati i riferimenti prodotto ed eliminati gli errori di caricamento che lasciavano pagine vuote. Nessun database originale toccato. Regole di conservazione in .ai-style-rules.md.
- Verificate 28 pagine, creazione/foto/campo personalizzato persistenti, conteggio stock e reimportazione senza duplicati. Cinque test CSV e typecheck API superati; rapporti in verifiche/. Prodotto QA rimosso e catalogo finale a 82.
- Creato Avvia Ishtar Lab.bat con avvio dei servizi e apertura della home; il vecchio CMD rimanda al BAT. Prova con --no-browser conclusa con codice 0. Limiti e istruzioni in PROJECT.md.

## 2026-11-07 — Licenza personalizzata e piani in Obsidian

- Predisposti LICENSE.md, perimetro, avvisi terzi, guida contributi e scheda titolare: uso personale per i destinatari, nome conservato e sorgenti modificati al titolare entro 30 giorni. Bozza non distribuita; identità/recapito e diritti del frontend da finalizzare. Nessun blocco o controllo tecnico aggiunto.
- Riscontrato il copyright del frontend recuperato e la mancanza del testo richiamato; non confermato alcun prezzo. Conservati avvisi e manifest MIT; documentata licenza mista MIT/Enterprise di Medusa 2.22.3 con fonti versionate.
- Creato piani di implementazione come vault Obsidian, aperto e indice verificato: 27 note, 12 categorie, 107 attività con priorità/prove, architettura, usi, limiti e roadmap. Distinti dati reali del catalogo da altri moduli demo e codice backend non integrato.
- Controllati link interni, JSON/Canvas, ID, copie della licenza e hash dei file applicativi invariati. Nessuna modifica a interfaccia, database o progetto originale.

## 2026-11-07 — Titolare e canale per le modifiche

- Ricevuti dall'utente nome Reda Zahloul ed email ralreda54@gmail.com; compilati testo di licenza, credito, scheda titolare e istruzioni di restituzione, mantenendo identiche le copie Obsidian.
- Aggiornati stato e backlog: dati del titolare presenti, accettazione destinatari e perimetro terzi ancora aperti. Nessun invio email o distribuzione.


## 2026-11-07 — Preparazione consegna GitHub privata

- Su istruzione del titolare aggiornata licenza 1.1 con permesso scritto preventivo per modifiche e accordo separato per uso commerciale; schema non firmato e vault allineati.
- Creato repository privato reda10nafil/ishtar-lab e copia pulita app+vault, esclusi segreti/dati privati/archivi/dipendenze. Aggiunti guida collaboratore e setup Windows; solo nella consegna digest RustFS portabile e CSV demo anonimizzato.
- Controllo prerequisiti e sintassi del setup, cinque test CSV e scansione contro i valori segreti della configurazione senza riscontri. Bootstrap a macchina pulita non eseguito. Push/release da confermare con rapporto finale; username collaboratore non ancora disponibile.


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

## 2026-11-12 — Revisione GitHub e correzione dello stato dell'audit

- Confrontati i file operativi pubblicabili con la copia Git di consegna e verificato il ramo remoto main: nessuna nuova modifica applicativa rispetto all'8 novembre.
- Conservati dataset demo anonimizzato, digest RustFS portabile e percorso CSV della consegna; nessun dato privato, database, dipendenza o archivio storico aggiunto.
- Inclusa la nota di stato del tentativo di audit dell'8 novembre: errore del plugin prima della creazione della scansione, nessuna analisi eseguita. Rettificata l'indicazione storica «attivo», senza inventare risultati o applicare correzioni.
- Aggiornate memoria e note del vault su GitHub, sicurezza e backlog; nessuna attività di prodotto dichiarata completata. Sette test CSV/identità superati nella copia di consegna.
- Revisione limitata alla documentazione del ramo principale; pacchetto applicativo dell'8 novembre e relativo manifest conservati. Esito della pubblicazione e commit nel rapporto locale `verifiche/aggiornamento-github-2026-11-12.json`.

## 2026-11-12 — Consegna della seconda applicazione e guida backend

- Su richiesta dell'utente copiata la seconda app Ishtar Lab/Multi Outfit in versione 2: 685 file sorgenti identici con hash, senza segreti, DB, dipendenze o build. Originale non modificato né avviato/arrestato.
- Aggiunti memoria, istruzioni e modelli di configurazione non operativi. Preservati manifest/licenze upstream; nessuna fusione con il backend della prima app.
- Preparati inventari delle due basi (98/149 file route) e tre guide nel vault: passaggio tecnico, origine/differenze e segnalazioni ricevute. Chiarito API su Node host, servizi dati in Docker, limiti Linux e rischio di configurazione parziale. Nessuna nuova funzione o correzione dichiarata.
- Aggiornati indice, istruzioni, README e riferimenti della roadmap. Conversazione e fotografie private escluse; 84 problemi segnalati esternamente non convertiti in rilievi autonomamente confermati.
- Pubblicazione, controlli e pacchetto della consegna tracciati nel rapporto locale verifiche/consegna-versione2-2026-11-12.json. Nessun invito o invio di credenziali al collaboratore.

### Pubblicazione della consegna completa verificata — 12 novembre 2026

Repository pubblico aggiornato al commit 77ad2d519373ecc5332b914f10e6440b2d66a589. Release v0.2.0-handoff-20261112 pubblicata: https://github.com/reda10nafil/ishtar-lab/releases/tag/v0.2.0-handoff-20261112 . ZIP: https://github.com/reda10nafil/ishtar-lab/releases/download/v0.2.0-handoff-20261112/Ishtar-Lab-Completo-2026-11-12.zip . Download anonimo riuscito, SHA-256 534586aa1aa51dc3e89d95b318edbb2cfad600e349cb50b9387aaa5d8a0a3ecc, 3346244 byte, 1.325 file; confrontati tutti i 1.324 hash del manifest e i 685 hash della sorgente versione 2. La copia Git in consegne/Ishtar-Lab è allineata al remoto; gli snapshot della release non vengono riscritti con questa conferma successiva.

Controlli conclusi: sintassi 529 TS/TSX, 44 JS/MJS e 3 PS1 senza errori; sette test puri della prima app superati, 32 note Markdown nel vault e nessun collegamento mancante tra le nuove guide. Nessun servizio avviato o DB modificato, nessun invito/credenziale/foto privata pubblicato. Bootstrap Linux e typecheck/build completi della seconda app non eseguiti. Rapporto locale verifiche/consegna-versione2-2026-11-12.json. Prossimo passo del collaboratore: leggere la guida, salvare il suo lavoro, configurare ambiente separato e verificare i problemi prima di proporre modifiche.

## 2026-11-12 — Avvio su Linux (versione modificata da satria64, proposta)

- Permesso scritto di Reda Zahloul nella issue #1 (12 novembre 2026) per correggere i problemi individuati e proporli con pull request da un fork; licenza, titolarità e avvisi dei terzi invariati.
- Corretto il riferimento RustFS della consegna: `sha256:d30c5e04…` era l'ID locale dell'immagine (Docker Hub 404) e fermava al pull ogni preparazione nuova. Ora `rustfs/rustfs:1.0.5@sha256:b81d16a9…`, build del 10/11/2026 diversa dall'immagine locale del titolare. Aggiornato anche `tools/prepara-consegna.py`, che include ora i launcher .sh e il nuovo rapporto.
- Runtime portabile con `backend/infra/processi.mjs` (`/proc` su Linux, `ps` su macOS, PowerShell invariato su Windows). Arresto ordinato con SIGTERM al gruppo e SIGKILL dopo 15 s; stato conservato se l'arresto fallisce; avviso se un processo non riconosciuto risponde sulla 9273; uscita anticipata se l'API termina durante l'avvio; corretti i messaggi con doppia codifica UTF-8.
- Nuovi `prepara-ishtar-lab.sh`, `avvia-ishtar-lab.sh`, `ferma-ishtar-lab.sh` e `tools/ferma-ishtar-lab.mjs`. `apri-ishtar-lab.mjs` usa python3 fuori da Windows, controlla la configurazione, registra il PID del pannello, lo riusa se già attivo e apre il browser con xdg-open/open. Su Windows resta una sola chiamata a docker info e l'uscita del pannello resta scartata come prima.
- Preparazione riprendibile (`backend/.runtime/preparazione.json`, `--riprendi`) e protetta: indicazioni se manca un solo .env, rifiuto se esistono volumi di un'altra copia. Chiavi conservate dal file che le contiene, password dei servizi ricavate dagli URL, credenziali del proprietario mai sovrascritte, permessi 600 e copie `.env.*` dei file modificati.
- README, GUIDA-COLLABORATORE, backend/README e note del vault aggiornati per Linux; rapporto `verifiche/avvio-linux-2026-11-12.json`. Prove su Ubuntu 26.04: preparazione a macchina pulita, avvio/arresto/riavvio, import demo, foto con RustFS 1.0.5, test 7 + 13 + 80 e typecheck API. Non provati Windows dopo la modifica e macOS.

## 2026-11-12 — Dati demo e import CSV (versione modificata da satria64, proposta)

- Le azioni dimostrative (cassa, nuovi ordini anche dal menu globale, bozze convertite, resi ricevuti) non modificano più le scorte reali: `catalogo/sincronizza.mjs` scrive solo le modifiche della pagina Prodotti che non toccano ordini, resi o bozze e ripristina le altre nello stato demo con un avviso.
- Import CSV «Aggiorna» conservativo con `catalogo/importa.mjs`: cambiano solo le celle piene; stato, foto, descrizione e campi restano; catalogo riletto prima dell'anteprima; colonna «Modifiche»; righe invariate non riscritte; aggiornamento possibile anche senza colonna categoria.
- `numberCSV` riconosce le migliaia («1.200» = 1200, «1,200.50» = 1200,5), mantiene la virgola decimale italiana, distingue la cella vuota dallo zero e rifiuta 1e3/0x10.
- Dopo la revisione indipendente: convenzione numerica per colonna con avviso dei valori ambigui, celle di soli simboli rifiutate, valori già salvati non riconvertiti, URL foto in copertina (più URL, massimo 30), genere/Sì-No/scelte/date convertiti, CSV Windows-1252, «Pour» della Home salvato, coda dei salvataggi attesa prima di rileggere il catalogo.
- Verifiche: 46 test node, 18/18 scenari end-to-end in Chrome con i bundle reali (8/15 sul codice precedente), test backend e typecheck invariati. Rapporto `verifiche/correzioni-dati-csv-2026-11-12.json`.

## 2026-11-12 — Affidabilità dei salvataggi (versione modificata da satria64, proposta)

- Con il server momentaneamente spento le modifiche non vanno più perse: prima il primo salvataggio fallito svuotava l'intera coda. Ora la coda (`catalogo/collegamento.mjs`) contiene solo i campi cambiati, compone il corpo dalla versione più recente del prodotto e toglie una modifica solo dopo la conferma del server. Rete assente, server spento, conflitto 409 o credenziali da correggere: si riprova con attesa crescente fino a 30 s; errore interno 500: fino a 5 volte. Un dato rifiutato scarta solo quella modifica e riporta il prodotto ai valori del database.
- Caricamento del catalogo senza limite di tentativi (prima si fermava dopo 12, circa due minuti), con nuovo tentativo immediato al ritorno della rete o della scheda. Avviso fisso nella pagina Prodotti con il motivo, finché il catalogo non è collegato o ci sono modifiche in attesa; avviso se si cambiano scorte, prezzi o stato senza catalogo collegato; un solo avviso finale per ogni giro di salvataggi.
- Dopo un'interruzione la coda rilegge il catalogo prima di inviare; la scheda «Modifica prodotto» completa prima la coda; import CSV rifiutato finché la coda non è vuota; conferma del browser se si chiude la scheda con salvataggi in attesa. Le finestre del catalogo chiuse dopo un salvataggio o con Esc non restano più sullo schermo.
- Ponte: errori sempre in JSON con un messaggio leggibile, anche con testi del backend non codificabili; token del proprietario rinnovato una sola volta se l'API lo rifiuta (prima restava in uso fino a 30 minuti). Server: `localhost:4273` reindirizzato a `127.0.0.1:4273`, l'unico host accettato dal ponte; `.mjs` servito come JavaScript come `.js`.
- Revisione indipendente: 11 rilievi verificati; corretti 9, tra cui una copia vecchia in coda che poteva riportare indietro la descrizione salvata dalla scheda. Gli altri due sono documentati e rimandati al salvataggio atomico (blocco 3). Verifiche: 62 test node, 8 test del ponte, 32/32 scenari end-to-end con API fermata e riavviata, 18/18 della prova precedente. Rapporto `verifiche/affidabilita-salvataggi-2026-11-12.json`.

## 2026-11-12 — Sicurezza e riservatezza (versione modificata da satria64, proposta)

- Costo d'acquisto: `GET /admin/ishtar/catalogo` lo restituiva a chiunque avesse `products:view`; ora esce solo con il permesso sui margini e sempre dall'offerta. La `POST` copiava tutta la scheda, costo compreso, in `metadata.ishtar_v1`: ora salva solo i campi senza un'altra fonte. Script `src/scripts/pulisci-metadati-ishtar.ts` per i prodotti già salvati, da eseguire una volta.
- Negozio online: in Mercur `metadata` è tra i campi predefiniti di `GET /store/products`, quindi la scheda Ishtar (costo, note interne, fornitore, merce in arrivo) era pubblica per i prodotti pubblicati. Ora `/store/*` toglie `ishtar_v1`; le colonne CSV del prezzo d'acquisto vanno nel campo costo, protetto.
- Connettori: controllo di integrità AES-GCM a 16 byte obbligatorio (prima bastavano 4 byte); una credenziale illeggibile non blocca più la pagina, il rinnovo orario degli accessi e il nuovo inserimento; una `CONNECTORS_KEY` scritta male resta un errore di configurazione.
- Console di sviluppo: `/__accesso-locale` consegnava il token del proprietario anche a un sito esterno tramite DNS rebinding; ora servono host locale e porta della console, e la console non si apre dentro pagine di altri siti.
- Carte regalo: con la sola lettura la ricerca non guarda più il codice, che si poteva ricostruire un carattere alla volta.
- Verifiche: jest 100/100, 67 test node, typecheck 0 errori, prove sul database vero (negozio, pulizia, carte, connettori, console) e prove end-to-end 18/18 e 32/32. Revisione indipendente: 5 rilievi e 2 problemi preesistenti, corretti. Rapporto `verifiche/sicurezza-riservatezza-2026-11-12.json`.

## 2026-11-12 — Salvataggi atomici, blocco 3 parte A (versione modificata da satria64, proposta)

- Salvataggio «tutto o niente»: creazione e modifica dal pannello diventano due workflow unici (`src/workflows/catalogo/salvataggio-prodotto.ts`) invece di tre o quattro run separati. Un errore a metà non lascia più prodotti senza scheda Ishtar (invisibili e con lo SKU occupato) né prezzo nuovo con scorte vecchie. Un passo dedicato rimette il prodotto com'era, perché la compensazione di Medusa non ripristina metadati e categorie. `creaProdotto` è condivisa con console e portale aziende.
- Esito distinto fra «annullato» e «a metà», con il falso «failed» dei workflow annidati riconosciuto; lucchetto Redis per prodotto e per SKU, anche per il primo deposito di un'azienda.
- Campi personalizzati obbligatori aggiunti dopo: richiesti alla creazione, entrando nella categoria del campo o svuotando un valore; non bloccano più scorte, prezzo e stato dei prodotti esistenti (server, import CSV e scheda).
- Stato, categoria, materiale e genere letti dai campi nativi: il pannello non annulla più le modifiche della console; la scheda conserva un genere della console fuori elenco.
- Scorte scritte solo se cambiano, livello di magazzino creato nello stesso salvataggio, errore esplicito con più depositi o senza voce di magazzino; offerta aggiornata solo per ciò che cambia, nessun prezzo di 0 € al posto di uno assente.
- La scheda prodotto conserva i valori che non sa mostrare (scelta tolta dall'elenco, colore mai scelto, numero non valido, genere vuoto); uno SKU già usato da una voce di magazzino viene rifiutato prima di creare.
- Revisione avversariale (4 revisori e 4 verificatori): 31 rilievi confermati; corretti quelli di questa parte, compreso il ripristino di metadati e categorie dopo un annullamento. Verifiche: jest 131/131, 69 test node, typecheck 0 errori, guasti provocati sul database vero, prove end-to-end 18/18, 32/32 e 8/8, catalogo identico a quello di partenza. Restano alla parte B conflitti, movimenti di scorte, in arrivo e riordino. Rapporto `verifiche/salvataggi-atomici-2026-11-12.json`.

## 2026-11-13 — Conflitti e movimenti di scorte, blocco 3 parte B (versione modificata da satria64, proposta)

- Copia vecchia del pannello: il salvataggio invia solo i campi cambiati, ciascuno con il valore da cui è partito (`POST /admin/ishtar/catalogo` con `{modifica}`). Se intanto il valore è cambiato altrove, la modifica non si salva (412), il pannello mostra il valore attuale e ricarica il catalogo. Una scheda intera con id, da una finestra con il codice di prima, riceve l'invito a ricaricare la pagina.
- Scorte: +/−, «Ricevi» e «Ordina»/«Pour» diventano variazioni con un id, sommate a quelle del server sotto il lucchetto della voce di magazzino (lo stesso di evasioni e resi) e non contate due volte se il pannello le rimanda; la quantità della scheda e del CSV è un conteggio valido solo se le scorte sono ancora quelle lette. Ogni variazione va nello storico del Magazzino, firmata con l'email; un doppio «Ricevi» non carica la merce due volte; con più depositi le scorte sono bloccate nel pannello.
- «In arrivo» e «Riordino» diventano le unità in arrivo del livello di magazzino e la soglia di sicurezza del Magazzino; `src/scripts/pulisci-metadati-ishtar.ts` sposta i valori vecchi dalla scheda (da eseguire una volta dopo l'unione).
- Nell'offerta si scrive solo ciò che cambia (dei metadati solo il costo); al cambio di categoria restano le categorie della console fuori dal catalogo Ishtar; giacenza negativa lasciata da un'evasione gestita; configurazione dei campi salvata solo se è ancora quella di partenza.
- Pannello: un rifiuto toglie dalla coda solo la parte rifiutata (il resto riparte con gli stessi id), l'«Undo» degli avvisi resta collegato dopo un riallineamento, il campo prezzo del dettaglio si allinea al prezzo nuovo.
- Revisione avversariale (4 revisori e 4 verificatori): 22 rilievi confermati (18 distinti), corretti o motivati. Verifiche: jest 190/190, 80 test node, typecheck 0 errori, prove sul database vero (guasto provocato, concorrenza con le evasioni, secondo deposito, giacenza negativa, migrazione), prove end-to-end 18/18, 32/32, 8/8 e 20/20 con due finestre vere; database ripristinato dal backup alla fine. Rapporto `verifiche/conflitti-movimenti-2026-11-13.json`.

## 2026-11-13 — Proposte di satria64 unite nel main

- Le PR dalla #2 alla #7 sono unite nel main in ordine, con «Create a merge commit» (ultimo commit 25415d6), dopo che il titolare ha dato a satria64 l'accesso in scrittura.

## 2026-11-13 — Scorte della console e del Magazzino delle aziende (versione modificata da satria64, PR #8)

- Finestra varianti della console: si scrive solo ciò che è cambiato, ciascun campo con il valore da cui la finestra si è aperta; un valore cambiato intanto altrove non viene riscritto (412 con il valore attuale e l'azienda). La quantità è un conteggio sotto il lucchetto della voce di magazzino, firmato nello storico del Magazzino; variante, prezzi e scorte vanno in un solo workflow con il lucchetto del prodotto, lo stesso del pannello. Una giacenza sotto zero non blocca più la finestra.
- Magazzino delle aziende: «Change» è una variazione con un id, sommata sotto il lucchetto e mai contata due volte; «New quantity» e il conteggio valgono solo se la giacenza è ancora quella mostrata. Il conteggio è «tutto o niente» in un solo workflow: una riga cambiata mentre si contava perde il numero contato e resta segnata da ricontare.
- Con un conflitto le finestre restano aperte con il valore attuale nel campo cambiato e il resto conservato. Uno SKU o un EAN già usato dà di nuovo il messaggio di Medusa; un salvataggio rimasto a metà lo dice e nel log elenca le voci da sistemare.
- Primo deposito di un'azienda sotto il suo lucchetto; proposte di prezzo e prezzi delle aziende scrivono nell'offerta solo le chiavi che cambiano.
- Revisione avversariale (4 revisori e 4 verificatori): 19 rilievi confermati (12 distinti), 11 corretti, 1 rimandato con motivo (le schede prodotto della console mandano ancora tutti i valori: difetto che c'era già). Verifiche: jest 233/233, 80 test node, typecheck di API e console 0 errori, 30/30 prove con le rotte vere, prove end-to-end nella console 6/6 e 7/7, pannello 18/18, 32/32, 8/8 e 20/20; database ripristinato dal backup. Rapporto `verifiche/scorte-console-magazzino-2026-11-13.json`.

## 2026-11-13 — Casella dei clienti, tappa 1 del CRM (versione modificata da satria64, proposta)

- Progetto del CRM omnicanale e piano della tappa 1 nel vault (`piani di implementazione/02 Roadmap`), dopo una ricognizione di versione 1, versione 2 e documentazione ufficiale dei canali. TikTok escluso: niente API dei messaggi per gli account europei.
- Modulo `conversazioni` nel backend: contatti per canale, conversazioni con stato, anteprima e non letti, messaggi con stato di consegna, risposte rapide; collegamento del contatto al cliente del negozio deciso dal team.
- Telegram: lettura dei messaggi privati ogni minuto, senza cursore salvato (dopo una settimana di silenzio Telegram ricomincia gli identificativi), e invio delle risposte; il connettore va in errore con il motivo se il token è rifiutato, se c'è un webhook o se un altro programma legge lo stesso bot.
- Rotte `/admin/conversazioni` e `/admin/risposte-rapide` con il permesso nuovo «Customer messages». Una risposta non parte mai due volte; una pagina rimasta indietro non segna letti né chiude messaggi che nessuno ha visto (412).
- Revisione avversariale (4 revisori e 4 verificatori): 27 rilievi confermati, 18 distinti, tutti corretti. Verifiche: jest 268/268, 80 test node, typecheck 0 errori, 25/25 prove dal vivo con un Telegram finto, job contro il vero Telegram con un token finto, permessi con utenti veri, pannello 18/18, 32/32, 8/8 e 20/20; database ripristinato. Rapporto `verifiche/crm-tappa1-2026-11-13.json`.

## 2026-11-13 — Pagina «Chats», tappa 2 del CRM (versione modificata da satria64, proposta)

- Nel primo pannello la pagina «Chats» sulla casella dei clienti della tappa 1: voce del menu con il numero da leggere, schede Open e Closed, elenco con ricerca e canale, conversazione con lo stato di ogni risposta, risposte rapide, chiusura e riapertura, scheda del cliente con ordini e speso, collegamento del contatto al cliente dopo una conferma.
- Scritta con il runtime e i componenti del kit originale e con i soli token del pannello; ritocchi minimi a router e menu dei bundle. Logica in moduli senza DOM (`chat/casella.mjs`, `chat/api.mjs`, `chat/controllo.mjs`) provati con `node --test`.
- Ponte locale: solo i percorsi della casella, con id e parametri verificati; DELETE per le risposte rapide. Backend: la vista dei messaggi porta `id_client`.
- Una risposta non parte mai due volte e non sparisce in silenzio; «letta» solo con la pagina visibile e in primo piano; i dati veri restano in memoria.
- Revisione avversariale (4 revisori e 4 verificatori): 27 rilievi confermati, 21 distinti, tutti corretti (fra questi, nel backend, l'ordine della conversazione uguale a quello dei messaggi nuovi e gli ordini recenti del cliente per data). Verifiche: jest 272/272, 123 test node, ponte 15/15, prova nel browser 67/67 con un Telegram finto, pannello 18/18, 32/32, 8/8 e 20/20; database ripristinato. Rapporto `verifiche/crm-tappa2-2026-11-13.json`.

## 2026-11-13 — Email nella casella dei clienti, tappa 3 del CRM (versione modificata da satria64, PR #11)

- Connettore «Shop mailbox» (IMAP e SMTP con password o password per app): prova in sola lettura, solo server pubblici con TLS e certificati verificati, errori con testi fissi; cambiare server o utente richiede di riscrivere la password (anche per il sito di WooCommerce).
- Lettura della Posta in arrivo ogni minuto senza cambiarla: primo collegamento senza la posta vecchia, casella rinumerata riletta da ieri senza doppioni, al massimo 50 email e circa 25 MB per giro; testo nuovo senza citazione, HTML ridotto a testo, allegati come segnaposto; risposte automatiche, newsletter e rapporti ignorati; i rimbalzi veri segnano la risposta e riaprono la chat.
- Risposte nello stesso filo e sempre al mittente (il Reply-To diverso è solo un avviso); mai due volte; «Not confirmed» se la connessione cade dopo il contenuto.
- Pagina «Chats»: oggetto della risposta, avviso Reply-To, testo citato a richiesta, avviso sulle email che non passano DMARC, proposta del cliente con la stessa email e conferma con la verifica; nelle chat email Invio va a capo; menu dei canali intero sul telefono e «Send» alto quanto la casella di scrittura.
- Librerie: imapflow 2.11.0 (MIT), postal-mime 4.2.1 (MIT-0), nodemailer 10.5.0 (MIT-0). Dopo l'unione `bun install` e `node infra/migra.mjs`.
- Revisione avversariale (4 revisori e 4 scettici): 32 rilievi confermati, 23 distinti; corretti i 2 critici e gli 8 importanti, fra cui avvisi di ritardo presi per rimbalzi, email ostili che fermavano l'API, verifica DMARC aggirabile e password mandata a un server nuovo. Verifiche: jest 365/365, 131 test node, typecheck 0 errori; prova nel browser 58/58; Chats con Telegram 67/67; pannello 18/18, 32/32, 8/8 e 20/20; console 7/7; database ripristinato. Rapporto `verifiche/crm-tappa3-2026-11-13.json`.

## 2026-11-14 — Chat del sito, tappa 4 del CRM (versione modificata da satria64, proposta)

- Casella della chat su un progetto Supabase dedicato (`chat-sito/casella`): schema privato `chat`, solo funzioni del visitatore (utente anonimo con Turnstile) e del negozio (chiave segreta), limiti per visitatore e casella piena, un solo lettore alla volta; 49 prove pgTAP.
- Connettore «Site chat» (Project URL, chiave segreta, firma delle risposte): prova con testi fissi, chiave legata al progetto e mai fuori dall'indirizzo del progetto.
- Lettura ogni minuto (dieci prelievi a cinque secondi), conferma solo dopo la registrazione, lettore unico salvato nel database; nome ed email lasciati dopo l'importazione aggiornano il contatto.
- Risposte scritte una volta sola per id, anche ritentate; le incerte si ritrovano da sole (Sent) o, dopo due minuti, diventano Not sent con Retry.
- Pagina «Chats»: «Visitor XXXX», nome ed email «typed by the visitor, not verified», pagina d'origine, risposta incerta senza «Send again».
- Widget per il sito (`chat-sito/widget/dist/ishtar-chat.js`): un file, Shadow DOM, testo mai come HTML, CSP rigorose e temi aggressivi, nulla prima di aprire la chat, Turnstile al primo invio, «ricorda» facoltativo, italiano e inglese, tastiera, 320 px e zoom.
- Librerie: @supabase/supabase-js 2.118.0 (MIT) solo nel widget, solo AuthClient; CLI di Supabase 2.122.0 solo per le prove. Guida in `chat-sito/GUIDA.md`. Dopo l'unione: riavviare Ishtar Lab, nessuna migrazione.
- Revisione avversariale (4 revisori e 4 scettici): 27 rilievi, 26 confermati; corretti i 6 importanti e i minori che pesavano (abuso del profilo nella casella, profilo perso durante l'importazione, risposte riconciliate senza segnale, nuovo visitatore dopo un rinnovo fallito, regioni live, tempi massimi, guida); 7 minori rimandati. Verifiche: jest 412/412, 148 test node, pgTAP 60/60, contratto 35/35, typecheck 0; prova nel browser 67/67, che ha trovato tre difetti veri, corretti; Chats con Telegram 67/67, email 58/58, pannello 18/18, 32/32, 8/8 e 20/20, console 7/7; database ripristinato. Rapporto `verifiche/crm-tappa4-2026-11-14.json`.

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
- Verifica conclusiva: API `/health` HTTP 200; log backend registra le chiamate CRM conversazioni e risposte rapide con HTTP 200; pagina Chats verificata nel browser. Servizi lasciati attivi.
- Verifica conclusiva: API `/health` HTTP 200; log backend registra le chiamate CRM conversazioni e risposte rapide con HTTP 200; pagina Chats verificata nel browser. Servizi lasciati attivi.

## 2026-11-21 — Piano per collegare dati e servizi reali

- Ricognizione documentale di backend, primo pannello, CRM, connettori e vault: catalogo e Chats sono collegati localmente; la casella CRM non ha account reali. Clienti, aziende, ordini, dashboard, analytics, vetrina e campagne sono demo o integrazioni incomplete nel pannello scelto.
- Aggiunto `piani di implementazione/02 Roadmap/Piano collegamento end-to-end.md` con diagnosi, architettura obiettivo, prerequisiti e fasi di backup, fonti dati, centro connessioni, sito, clienti/commercianti, canali CRM, GSC, GA4, Merchant Center, vendita e analisi.
- Aggiornati mappa iniziale, stato funzioni, architettura, roadmap, piani categoria pertinenti, backlog (16 nuovi ID INT; 123 interventi totali contando le 107 righe originarie) e AGENTS.
- Riferimenti ufficiali correnti collegati per Search Console, Merchant API, Telegram, Meta e Supabase. Nessun account, segreto, contatto, sito, import o invio configurato; nessun test di codice richiesto/eseguito.

## 2026-11-21 — Audit mirato Cloudflare e piano sicurezza

Su richiesta dell'utente analizzato il perimetro Cloudflare della versione 1: Turnstile, widget della chat sito, impostazioni locali Supabase e indicazioni CSP. Creato `piani di implementazione/01 Piani per categoria/Sicurezza Cloudflare.md` con rilievi condizionali, evidenze, priorità, piano di implementazione e lista esplicita di aree non verificabili/possibili omissioni.

Risultato documentale: la v1 contiene codice Turnstile e una guida manuale per configurare Cloudflare/Supabase; non sono presenti file/configurazioni di DNS, proxy, Tunnel, WAF, Access, Pages o Workers. Il widget può inviare una registrazione anonima senza captcha se manca la site key; la protezione effettiva richiede CAPTCHA Turnstile abilitato e secret corretta lato Supabase. La configurazione locale usa intenzionalmente una chiave di test che accetta sempre e non è una prova live. Non è stato possibile verificare dashboard, DNS, dominio o progetto remoto.

Limite: Deep Scan automatica Codex Security non partita, workbench in timeout dopo 300 secondi; nessun risultato di scansione né dichiarazione di audit completo del repository. Nessun codice/servizio modificato e nessun test attivo eseguito. Fonti ufficiali Cloudflare consultate per Siteverify, CSP, hostname, Tunnel e Access. Prossimo passo: prima di attivare la chat reale completare CF-01/02 in staging; per audit live servono evidenze in sola lettura da Cloudflare, Supabase e sito ospitante.

## 2026-11-21 (sera) — Completamento v1: backup, backend commerciale, dati reali nei moduli

- **Backup e ripristino provato (INT-01/OPS-01):** nuovo `tools/backup_ishtar.py` (`crea`, `verifica`, `elenco`, `ripristina --conferma-ripristino`). Backup di database (pg_dump), archivio foto (RustFS) e configurazione privata in `backup/` (ignorato da Git). Verifica superata su database e archivio temporanei: 249 tabelle e 4.987 righe identiche, 82 prodotti, 19 file con impronta corretta, foto servita (HTTP 200) da un archivio avviato dalla copia. Ripristino sull'istanza attiva non eseguito.
- **Copia dei dati del browser (OPS-02):** il ponte salva su richiesta il contenuto di `lumelle:*`/`ishtar:*` in `backup/browser/` (ultime 30 copie); il pannello ne fa una al giorno e dal pulsante «Salva copia dei dati del browser».
- **Backend: ordini, cassa, resi, bozze, evasioni, analisi, marketing, negozio online, collezioni e app** portati dalla versione 2 nella v1 (rotte `/admin/ordini/**`, `/admin/cassa/**`, `/admin/analisi/**`, `/admin/marketing/**`, `/admin/negozio-online/**`, `/admin/evasioni/**`, `/admin/catalogo/collezioni`, `/admin/impostazioni/app/**`; moduli `marketing` e `negozio-online` con migrazioni). Adattati alla v1: scorte delle evasioni scritte con il workflow atomico `ishtar-scorte`, indirizzo strutturato sullo scontrino, `tintaDa`, `StatoApp`, `clienteDal`. Typecheck senza errori; backup prima delle migrazioni; tutte le nuove rotte rispondono 200.
- **Prerequisiti di vendita:** script idempotente `src/scripts/prepara-vendita-ishtar.ts` eseguito: regione Italia (EUR), IVA 22%, magazzino collegato a canale e corriere manuale, zona Italia, opzione «Ritiro in negozio» 0 €. La cassa non segnala più prerequisiti mancanti; vende solo prodotti pubblicati (gli 82 DEMO sono in bozza). Tariffe di spedizione a domicilio non inventate: da impostare con i prezzi reali.
- **Modalità «dati reali» nel pannello originale:** motore `frontend/ishtar-lab/moduli/` (motore.mjs, moduli.js, elenco.mjs, moduli.css). I moduli collegati sostituiscono i dati demo con quelli del database e traducono le azioni delle pagine originali in chiamate API; il server resta la fonte, le modifiche rifiutate tornano al valore salvato. Copia dei dati demo conservata (`ishtar:snapshot-demo`) e indicatore discreto «Dati reali / Dati demo» per passare dall'una all'altra. Id provvisori delle pagine legati agli id del database (alias), così una scheda aperta dopo una creazione resta valida.
- **Ponte:** rotte `/api/m/<percorso>` generate dai soli `route.ts` esistenti di 18 gruppi e dai metodi che esportano (94 rotte), parametri ammessi in elenco, percorsi estranei respinti; test `verifiche/test_ponte_moduli.py` (4/4).
- **Clienti collegati e provati nel browser:** creazione dal pulsante originale «Add customer» salvata nel DB, scheda aperta senza errori, newsletter modificata e riletta. Test `verifiche/moduli.test.mjs` 7/7.
- **Connettori:** diagnosi verificata nel codice: solo Telegram, casella email e chat del sito hanno un flusso dopo il collegamento; gli altri 17 salvano e verificano soltanto le credenziali. La pagina ora lo dice su ogni scheda; descrizioni, campi ed errori tradotti in italiano. Ciclo salva/verifica/scollega provato con una chiave di prova non valida (rifiutata come atteso).
- **Tutti i moduli del pannello sul database (17 elenchi):** clienti, ordini, bozze, resi, carte regalo, sconti, rivenditori, trattative, campagne, automazioni, pagine, impostazioni, team, avvisi, registro, assistenza, app. Adattatori in `frontend/ishtar-lab/moduli/` (clienti, ordini, sconti, ingrosso, marketing, negozio, sistema), test `verifiche/moduli*.test.mjs`: 113/113 superati con il resto dei test del pannello; ponte 4/4; copia del repository 148/148.
- **Prove nel browser:** 21 pagine aperte senza errori in modalità dati reali; cliente, codice sconto (crea + pausa), rivenditore e trattativa creati dalle pagine originali e salvati nel database; vendita della cassa (2 pezzi, 24 €) salvata come ordine n.3 con scorte 3→1 e dashboard aggiornata («Sales · last 7 days» e barra laterale). Il clic su «Card approved» non si è potuto completare nel browser integrato perché la finestra non disegnava (animazione ferma): la vendita è stata provata creando l'ordine nello stato del pannello come fa la cassa.
- **Correzioni di robustezza:** orologio del pannello reale in modalità dati reali (`kit-BLRx7j0_.js`: `Fo`, `Bo`, `Z`; in demo resta il 30 ottobre); pagina Cassa e Negozio online non si rompono senza i record demo «lucia» e «coast» (`channels-DYxXzfFW.js`); finestra «Aggiungi rivenditore» quando «New deal» non ha rivenditori (`moduli/guardie.js`); annullare una carta regalo chiede conferma esplicita; copia della demo estesa a tutti gli elenchi e ricostruita dal backup su disco; obiettivo giornaliero e nome del proprietario presi dal browser finché il database non li ha.
- **Pulizia:** prodotti, clienti, codici, rivenditori e trattative di prova rimossi; restano nel database solo tre vendite di cassa di prova annullate e voci di registro delle prove.
- **Documentazione:** nuova nota `piani di implementazione/02 Roadmap/Dalla A alla Z - completare Ishtar Lab.md`; aggiornati Stato delle funzioni, Backlog (Markdown e CSV: 3 righe fatte, 11 parziali, con prova) e indice del vault.
- **Non fatto:** generazione testi con il connettore Claude (serve aggiungere l'SDK Anthropic al backend, da concordare); sincronizzazione con siti, Google, Meta (mancano scelte e account del titolare); collezioni sul database (rotte di scrittura assenti); repository GitHub non aggiornato con queste modifiche.

### Revisione finale e memoria del progetto (21 novembre, sera)

- **Backend:** portati anche i subscriber della versione 2 `marketing-campagna.ts` e `marketing-benvenuto.ts`; senza il primo, «Invia campagna» non spediva nulla. Typecheck pulito, API riavviata. Automazione «benvenuto» spenta: il piano vuole le automazioni spente per impostazione. Nessuna email inviata, la casella locale Mailpit è vuota. Restano non portati, perché non servono alla v1: il job `riepilogo-avvisi` e le migrazioni v2 `spostata_il` e `numero`, usate solo dal codice della v2.
- **Prove ripetute con il database vuoto:**
  - 35 pagine aperte senza errori, ordini, bozze, resi e analisi compresi; 17 elenchi reali.
  - Andata e ritorno tra demo e dati reali dalla finestra «Origine dei dati»: 582 ordini, 168 clienti e 6 collaboratori ripristinati, data demo 30 ottobre; poi di nuovo dati reali al 21 novembre.
  - Vendita in cassa ripetuta con il calcolo esatto del pannello: ordine n.4 salvato, scorte 3→2, poi annullato e prodotto rimosso.
- **Correzione:** il numero del primo ordine con l'elenco vuoto era «-Infinity» (`channels` e `index`: `Math.max(0, …)`). Alias delle prove azzerati.
- **Memoria del progetto:** creato il vault `_memoria/` di redx con indice, Mappa, Continuità, Prossimi passi, Procedure e diario.
  - Lo script della skill `checkpoint-sessione` ora riconosce i progetti esterni alla raccolta registrati in `~/.claude/skills/checkpoint-sessione/progetti-esterni.json`. Il comportamento per la raccolta è stato verificato invariato.
  - Il file precedente dello script è in `backup/codice/checkpoint.py.prima-esterni`.

## 2026-11-21 (notte) — Connettori semplici e import dai negozi

- **Ricerca:** tabella per fornitore (login in locale o solo HTTPS, cosa creare una volta, permessi minimi, revisione) nella nota `Connettori - accesso semplice e import dai negozi`; fonti in `99 Fonti/Connettori 2026-11-21/`.
- **Decisioni del titolare:** solo questo PC ora, online più avanti; app sviluppatore una volta con guida; sito privato con API REST documentate; Ishtar Lab prevale.
- **App sviluppatore una volta sola:** nuova tabella cifrata `connector_app`; scollegare l'account non la cancella. Pagina con passo 1 (app, guida, indirizzo di ritorno da copiare) e passo 2 (collegamento), campi tecnici in «Avanzate».
- **Shopify:** collegamento automatico con client credentials (token di 24 ore rinnovato dal server); online, «Accedi con Shopify» con firma HMAC verificata.
- **Import in sola lettura con anteprima** da Shopify, WooCommerce e API personalizzata: prodotti con varianti e scorte, clienti, ordini. Legami esterni, deduplica, provenienza; applicazione a pezzi e senza doppioni. Ordini come record esterni.
- **Correzioni dalla ricerca:**
  - TikTok desktop;
  - Pinterest e Fatture in Cloud su localhost; Fatture in Cloud con token in JSON e permessi in sola lettura;
  - X senza client_id nel corpo; Instagram con risposta in `data[]`;
  - Plausible v2, Sendcloud v3, Stripe con chiave ristretta, Resend «solo invio».
- **Sicurezza:** `rete-pubblica.ts` gestisce paginazione e POST senza indebolire i controlli. Link «successivo» accettati solo sullo stesso sito, percorsi dell'API personalizzata solo relativi. L'import richiede i permessi su prodotti e clienti. Ponte con allowlist e test.
- **Verifiche:**
  - backup creato e verificato prima delle migrazioni;
  - test: backend 468 (erano 412), copia repository 148, pannello 118, ponte 7; typecheck pulito;
  - prova sul database con un negozio finto: 11 controlli superati e pulizia completa;
  - pagina controllata nel browser.
- **Non fatto:** nessun account reale collegato; ordini importati non ancora nella pagina Ordini; nessuna sincronizzazione automatica.
- **Rifiniture dopo la revisione:**
  - rinnovo del token Shopify solo quando serve;
  - avviso «da verificare» ripristinato dove i dettagli non sono provati;
  - test del giro di login completo;
  - campi GraphQL Shopify verificati su 2026-10;
  - messaggi d'errore dei siti in italiano;
  - codegen aggiornato;
  - script `prova-connettori.mjs` adattato (non eseguito).

## 2026-11-21 (notte) — Verifica dei connettori senza account

Il titolare collegherà Shopify e il sito privato più avanti; richiesta: verificare che funzionino.

- **API personalizzata dal vivo**, con l'API pubblica di test DummyJSON (dati finti):
  - verifica del collegamento riuscita;
  - anteprima di 194 prodotti, 208 clienti e 208 ordini;
  - import via HTTP di 3 elementi per tipo, senza doppioni al secondo giro;
  - pulizia completa. Rapporto in `verifiche/prova-reale-api-2026-11-21.json`.
- **Shopify:** query validate con il parser GraphQL contro lo schema della documentazione 2026-10 (5 test).
- **Migliorie:**
  - parametri dell'offset configurabili;
  - campo dell'elenco trovato da solo;
  - script `pulisci-import-fonte.ts`, che toglie solo i record creati dall'import.
- **Prima di scrivere dati di prova:** backup `backup/20261121-213300` creato e verificato.
- **Test:** backend 474, copia repository 148, pannello 118, ponte 7; typecheck pulito.


## 2026-12-20 — Collezioni nel database e storico di magazzino della cassa

- Collezioni: nuove rotte `POST /admin/catalogo/collezioni`, `POST` e `DELETE /admin/catalogo/collezioni/:id` (regole, lucchetto, indirizzo unico, un prodotto in una sola collezione, prodotti staccati prima di eliminare). Adattatore del pannello scrivibile e registrato (l'eliminazione resta solo nell'API); il salvataggio a ogni tasto non sovrascrive più ciò che si sta scrivendo (`cambiateIntanto`) e un nome vuoto non si invia (`RIMANDA`).
- Cassa: vendite e annulli finiscono nello storico del Magazzino con movimenti «già applicati» (`gia_applicato`), senza toccare di nuovo la giacenza; un errore dello storico va nel log e non ferma la vendita.
- Corretto un doppio scarico in `ordini/lib/evasione.ts` (`conStorico`): con le righe riservate, preparazione, riapertura e resi sommavano di nuovo una variazione già fatta da Medusa.
- Verifiche: backend 500 test e typecheck, pannello 123, ponte 7, copia del repository 148; prova dal vivo delle collezioni (API e pannello) e di una vendita più annullo in cassa, con giacenza riportata a 0. Backup `backup/20261220-224050` verificato prima delle modifiche.
- Non fatto: pulsanti di annullo e resi nella scheda ordine, GitHub; la correzione di `conStorico` è provata con test e lettura del codice, non con un ordine online riservato sul database.

## 2026-12-21 — Annullo e resi dalla scheda ordine, storico misto, ramo GitHub

- Scheda ordine: «Annulla ordine» / «Annulla vendita» con conferma e «Crea reso», iniettati con le classi originali, solo in modalità dati reali e negli stati validi (`moduli/azioni-ordine.mjs`, `azioni-ordine.js`, `salvaOra` in `moduli.js`). Il reso usa l'id della riga quando lo stesso prodotto è su due righe.
- Storico scorte: evasione mista divisa in parte già applicata (solo storico) e resto (movimento vero), con test e prova sul database.
- GitHub: ramo `feat/annullo-resi-storico-dati-reali` in `_pr-github/ishtar-lab`, unito con il main del collaboratore; dopo il sì del titolare push e pull request #13 verso main (https://github.com/reda10nafil/ishtar-lab/pull/13), unibile senza conflitti.
- Verifiche: backend 505 e typecheck, pannello 138, ponte 7; ramo unito: backend 505, typecheck, 279 + 26 test. Prove dal vivo nel pannello e sul database, dati ripuliti.
- Trovato: `backup_ishtar.py ripristina` fallisce sull'istanza viva (vincolo ereditato `cat_seller_pkey`); usata la procedura con database nuovo e scambio dei nomi.

## 2026-12-21 (notte) — Packing board, board dei resi, correzione della board dell'ingrosso

- Analisi del pannello di riferimento in dieci gruppi e piano completato (`piani di implementazione/02 Roadmap/Riferimento esterno - schermate da ricostruire.md`); avanzamento in `Riferimento esterno - avanzamento.md`.
- Nuova packing board degli ordini nella pagina All orders e nuova board dei resi nella pagina Returns, iniettate con le classi originali (`moduli/board.js`, `vista-board.js`, `board-ordini.*`, `board-resi.*`). Transizioni Flip dal punto di rilascio; un passo per volta, con conferma per spedire e rimborsare.
- Board dell'ingrosso: corretto il salto all'origine dopo il rilascio (patch di una istruzione in `channels-DYxXzfFW.js`, originale salvato in `backup/codice/`) e la colonna in volo coperta dalle altre (CSS).
- Verifiche: pannello 159, ponte 7; prove dal vivo nel pannello e sul database con dati di prova, poi tolti con `tools/ripristina_sicuro.py` al backup `20261221-004241`.


## 2026-12-21 (notte, seguito) — Clienti per spesa e a rischio, ordini in ordine di data

- Nuovo riquadro «Spesa e rischio di abbandono» nella pagina Customers › Segments (`moduli/clienti-valore.mjs`, `clienti-valore.js`): segmenti esclusivi con quota della spesa, clienti da ricontattare che aprono la scheda, giorni dall'ultimo ordine, soglie scelte nel pannello e salvate nel browser. Nessun invio.
- Cambio di comportamento: nei dati reali gli ordini arrivano al pannello dal più vecchio (`moduli/ordini.mjs`), come vuole il pannello originale. Corregge «Latest order» in People, l'ultimo ordine del cliente e l'ordine della ricerca e della scheda cliente.
- Board e riquadro usano l'orologio del pannello (simulato nella demo); pollice dei selettori in comune; niente stili d'entrata ereditati nelle viste nuove (il riquadro spariva dopo l'apertura di un cliente).
- Verifiche: pannello 167, ponte 7; prove in demo e sui dati reali con dati di prova, poi tolti con `tools/ripristina_sicuro.py` al backup `20261221-013416`.

## 2026-12-21 (notte, seguito) — Recensioni dei clienti

- Backend: nuovo modulo `recensioni` (tabella `recensione`, migrazione `Migration20261221010022`) e rotte `/admin/recensioni`, `/[id]/stato`, `/[id]/risposta` con permessi `customers` e voci del registro. Una recensione per cliente e prodotto; acquisto verificato calcolato dagli ordini; nessuna cancellazione.
- Pannello: scheda Reviews in Customers (tab, menu laterale e menu del telefono) con voto medio, da approvare, distribuzione dei voti, filtri, pubblica/nascondi e risposta del negozio (`moduli/recensioni.mjs`, `recensioni.js`); recensioni dimostrative nella demo. Ponte: gruppo `recensioni`.
- `clienti-valore.js`: niente animazioni GSAP su elenchi vuoti (toglie gli avvisi in console col database vuoto).
- Verifiche: backend 513, typecheck, pannello 172, ponte 8; prove nel pannello vero con dati reali e demo. Dati di prova tolti con `tools/ripristina_sicuro.py` al backup `20261221-020426`. Dopo un ripristino a un backup precedente serve `runtime.mjs migrate`.

## 2026-12-21 (notte, seguito) — Finanza: conto economico e registro spese

- Backend: nuovo modulo `spese` (tabella `spesa`, migrazione `Migration20261221015235`), rotte `/admin/spese` e `/admin/spese/:id` (GET, POST, DELETE morbida), permesso `spese` (view, edit), `contabilita` in sola lettura, voci del registro.
- Pannello: scheda Finance in Analytics con indicatori, conto economico per periodo, barre dei 12 mesi e registro spese (`moduli/spese.mjs`, `finanza.mjs`, `finanza.js`). Meccanica delle schede aggiunte estratta in `moduli/scheda-ospite.js` e usata anche da Reviews. Ponte: gruppo `spese`.
- `moduli/ordini.mjs`: resi con la data del rimborso (`refundT`), ordini con il denaro del database (`money`: totale, incassi, rimborsi). Il conto usa gli incassi veri, perché nei negozi online il prezzo delle righe è senza IVA.
- Nei dati reali niente conti a zero se ordini, resi o spese non sono stati letti. Nella demo non compaiono più spese e recensioni del database.
- Verifiche: backend 522, typecheck, pannello 185, ponte OK; scenario reale confrontato a mano, rifiuti simulati, demo, 390 px, console pulita. Dati di prova tolti con `tools/ripristina_sicuro.py` al backup `20261221-025430`. Dopo un ripristino a un backup precedente serve `runtime.mjs migrate`.

## 2026-12-21 (mattina) — Fatture, riscontro del titolare e piano di rifacimento

- Fatture (registro dei crediti verso i rivenditori, non fiscale): modulo backend `fatture` con migrazione `Migration20261221031256`, rotte `/admin/fatture` (bozza, modifica, cancellazione morbida, `/stato` con numerazione per anno senza doppioni), permesso `fatture`, gruppo del ponte; nel pannello scheda «Invoices» in Analytics (`moduli/fatture.mjs`, `moduli/fatture.js`). Provate via API e a 1440 px nei dati reali; dati di prova tolti ripristinando `backup/20261221-041555`. Restano demo, rifiuti simulati, 390 px e una nuova prova di stampa.
- Riscontro del titolare: nel pannello non ritrova quasi nulla del riferimento, telefono, tablet e computer non sono curati, traduzione del browser e lingue danno problemi, voci del menu messe sotto gruppi che non c'entrano. Verificato: nei dati reali il database è quasi vuoto (5 ordini annullati, 0 clienti) e le funzioni si vedono solo in demo; la pagina People del riferimento non è stata fatta; packing board come selettore e non come scheda; Finance e Invoices dentro Analytics invece che voci proprie; moduli aggiunti in italiano dentro un pannello inglese; a 820 px la board è tagliata.
- Loop autonomo fermato. Nuovo piano `piani di implementazione/02 Roadmap/Riferimento esterno - piano di rifacimento.md` (accertamenti, menu, lingue IT/EN, layout desktop-tablet-telefono, Customers e Orders come nel riferimento, Finances e Invoices come sezioni proprie, grafici) e nuova regola di «fatto» (screenshot accanto al riferimento, due lingue, mandati al titolare). Righe del file di avanzamento rietichettate «logica fatta, forma da rifare». Note di analisi copiate nel vault (`Riferimento esterno - analisi/`), script dei dati di prova in `tools/dati-prova-riferimento.mjs`.
- Grafo del codice (graphify) rigenerato con `.graphifyignore` (esclusi backup, archivio storico, versione 2, clone GitHub, bundle compilati, `.codex-update`).
- Verifiche: backend 535/535, typecheck 0, pannello 197/197, ponte OK. Nessun commit.

## 2026-12-21 (pomeriggio) — Riferimento esterno, Fase 0: accertamenti e decisioni

- Nota `piani di implementazione/02 Roadmap/Riferimento esterno - accertamenti.md` con screenshot in `outputs/riferimento-accertamenti/` (13 pagine nostre e 9 del riferimento a 1280, 1440, 1920, 820 e 390 px; nostro pannello in «Dati demo»).
- Instradamento: un indirizzo di primo livello sconosciuto disegna la Overview, una scheda sconosciuta ricade sulla prima. Una pagina vera si aggiunge come Chats (7 punti nel kit e nell'index, confrontati con l'archivio storico). Provato via `page.route`, senza toccare i file: la scheda `#/orders/packing` registrata nel kit dà testata, schede, briciola e titolo giusti con il corpo vuoto.
- Lingua: stringhe inglesi nei bundle, italiane nei moduli aggiunti, formati misti. Traduzione del browser simulata (testo avvolto in `<font>`): numeri e contatori della cornice si bloccano, titoli tradotti lettera per lettera, frasi a pezzi. Prova dello strato sul runtime JSX del kit: menu, schede, briciola, titolo, sottotitolo con numeri, chip e segnaposto tradotti, contatore che continua ad aggiornarsi; i moduli aggiunti richiedono una funzione `t()` a parte.
- Layout: board ordini con la quarta colonna tagliata a 1280, due colonne e mezza a 820 e pagina di circa 6.000 px; testi tagliati in Finance; tabella delle fatture stretta a 820; Settings e Help sotto la sfumatura del menu a 1280×800.
- Menu: Finance e Invoices sotto Analytics e Packing board come selettore dentro All orders sono fuori posto rispetto al riferimento (gruppo Money e scheda di Orders).
- Decisioni di progettazione e risposte alle 15 domande, prese con il consulente, nella sezione «Decisioni» di `Riferimento esterno - avanzamento.md`. Script delle prove in `tools/prove-schermo/`.
- Nessun file del pannello o del backend modificato. Profilo Playwright riportato su «Dati reali», browser chiuso, `.playwright-mcp/` vuota.

**Prossimo:** fase 1 (menu e pagine vere Finances, Invoices, scheda Packing board), a partire dalla prova della pagina fittizia via `page.route`.

## 2026-12-21 (sera) — Riferimento esterno, Fase 1: menu e pagine vere

- Finances (`wallet`; schede Profit & loss, Payouts, Expenses) e Invoices (`file`) diventano pagine vere, nel nuovo gruppo **Money** del menu insieme a Discounts. Registrate nei punti già usati per Chats: elenco delle pagine e schede nel kit, moduli, menu, nomi e ricerca rapida nell'index. Pagine sottili (`moduli/pagina-finanze.js`, `pagina-fatture.js`, aiuto comune `pagina-modulo.js`) che montano le sezioni di `finanza.js` e `fatture.js`; Payouts dice onestamente che nessun sistema di pagamento è collegato.
- Settings e Help fissi in fondo al menu, sopra il riquadro dell'obiettivo: raggiungibili a 1280×800 e nel menu ridotto.
- Packing board: scheda `#/orders/packing` di Orders con contatore degli ordini da preparare, sottotitolo ed Export; la board si monta nella scheda (via il selettore «Elenco / Packing board»).
- `moduli/navigazione.js`: i vecchi `#/analytics/finance` e `#/analytics/invoices` portano alle pagine nuove (anche nello script del primo disegno di `index.html`); il menu scorre fino alla voce aperta e torna su per Settings e Help; il foglio «More» del telefono si chiude quando la finestra torna larga.
- Bundle `kit`, `index` e `orders` modificati con `tools/modifica-bundle.mjs` (ogni testo trovato una sola volta, originali in `backup/codice/*.originale-20261221`, comando `verifica`).
- Corretti durante le prove: importo «−» che andava a capo nel conto economico; menu che non scorreva aprendo una pagina da zero.
- Verifiche: pannello 209/209 (12 test nuovi in `verifiche/moduli-navigazione.test.mjs`), ponte OK, Playwright in dati reali e demo a 1280, 1440, 1920, 1100, 820 e 390 px, console senza errori; confronti affiancati con il riferimento in `outputs/riferimento-fase1/confronto/`. Backend non toccato. Profilo Playwright su «Dati reali», browser chiuso, `.playwright-mcp/` vuota. Nessun commit.
- Nuova nota `piani di implementazione/02 Roadmap/Da dove arrivano i dati.md`, in risposta alla domanda del titolare.

**Prossimo:** fase 2 (lingue IT/EN), a partire dalle prove (a)(b)(c) della sezione «Decisioni».

## 2026-12-21 (notte) — Setup del metodo e board nella larghezza

- Setup richiesto dal titolare: `CLAUDE.md` nella radice (puntatore ad AGENTS.md, `.ai-style-rules.md`, PROJECT.md, vault e mappa, senza duplicarli); grafo graphify aggiornato (`.graphifyignore` con `**/.codex-update/`); mappa Wayfinder in `.scratch/riferimento-esterno/` (mappa e 13 ticket con le dipendenze: board, lingue, Drafts, provenienze, fasi 3-7). find-skills: nessuna skill nuova utile.
- Board (packing, resi, ingrosso): il foglio originale imponeva colonne di almeno 240 px e da 1280 in giù la quarta colonna usciva con la barra grigia. Ora (`moduli/moduli.css`) quattro colonne intere da 900 px di spazio, due intere per vista sul tablet con aggancio, 82% sul telefono; barra sottile glass solo dove si scorre. `moduli/board.js`: col dito lo scorrimento orizzontale parte anche da una scheda.
- `avvia_pannello.py`: coda d'attesa del server 128 (con 5 Windows rifiutava connessioni e la pagina restava senza moduli). Server del pannello riavviato.
- Provenienza delle vendite: verificato che nessun ordine registra la fonte (solo cassa, ingrosso, «online» per esclusione) e che le fonti della dashboard sono fisse. Progetto del grafico e spiegazione dell'attendibilità in `piani di implementazione/02 Roadmap/Provenienza delle vendite - progetto del grafico.md`.
- Verifiche: pannello 209/209, ponte OK; prove Playwright `tools/prove-schermo/prova-board-larghezze.js` e `prova-board-gesti.js` in demo e dati reali; screenshot in `outputs/riferimento-fase1/board/` mandati al titolare. Profilo su «Dati reali», browser chiuso. Nessun commit.

**Prossimo:** fase 2 (lingue IT/EN), dalle prove (a)(b)(c); poi Drafts.

## 2026-12-21 (notte, dopo) — Board: quattro colonne anche a 1024

- Il titolare ha visto la board a 1024 con due colonne per vista e ha scritto che una gran parte restava nascosta. In `frontend/ishtar-lab/moduli/moduli.css` la soglia dei «due per vista» scende da 900 a 860 px di spazio: a 1024 (menu ridotto) quattro colonne di 204 px; due per vista solo sotto, cioè 820 e 390.
- Nelle schede delle board (packing, resi, ingrosso) nome e «numero · luogo» vanno a capo invece di troncarsi coi puntini (succedeva già a 1100 e 1280), e il totale passa alla riga sotto quando non c'è posto (nei resi a 1000-1024 usciva dalla colonna).
- Registrate in avanzamento le misure della sessione «rifacimento»: gruppo Money del menu tagliato a 1280×800 e 1440×900 (ticket 15), board vuota senza messaggio se il modulo non si carica (ticket 11), richiesta dei suoni (ticket 14, in attesa del titolare).
- Verifiche: `tools/prove-schermo/prova-board-1024.js` (nessun testo tagliato né fuori colonna, pagina ferma, nessuna richiesta fallita), console senza avvisi, `node --test verifiche/*.test.mjs` verde. Browser di prova chiuso, profilo su «Dati reali».

## 2026-12-21 (notte, dopo) — Menu: gruppo Money visibile sugli schermi bassi

- Ticket 15. Con Orders aperto il menu era alto 824 px e a 1280×800 se ne vedevano 486: Finances, Invoices e Discounts erano sotto il taglio (a 1440×900 Discounts). In `frontend/ishtar-lab/moduli/moduli.css`, col menu pieno e meno di 960 px di altezza, voci 32 px, sottovoci 28 e margini più corti; sotto 760 px il riquadro dell'obiettivo si nasconde (come nel menu a icone originale) e le righe scendono a 30/26. Il menu che deve scorrere mostra una barra sottile.
- Verifiche: `tools/prove-schermo/prova-menu-money.js` su 13 pagine e 6 misure. Money intero senza scorrere a 1280×800, 1440×900 e 1280×720 su ogni pagina; 1920×1080 e menu a icone invariati; pillola sulla voce aperta anche dopo un ridimensionamento. A 1366×650 con 3-4 sottovoci si scorre ancora. Pannello 209/209, console pulita, browser chiuso, profilo su «Dati reali».

## 2026-12-21 (notte, dopo) — Suoni dei clic

- Ticket 14, su richiesta del titolare: ricordava una goccia a ogni clic e una voce nelle impostazioni per spegnerla. Nel codice non c'era mai stata, quindi è nuova: `frontend/ishtar-lab/moduli/suoni.mjs` (preferenza per dispositivo in `localStorage`, accesa di default; un suono ogni 70 ms al massimo; campi di testo esclusi) e `moduli/suoni.js`. La goccia è sintetizzata con Web Audio, senza file e a volume basso. L'audio parte solo al primo clic. Suona su pulsanti, link, schede, voci di menu, interruttori e schede delle board. In Settings › Appearance c'è la riga «Sounds» con l'interruttore del pannello.
- Verifiche: `verifiche/moduli-suoni.test.mjs` (6 test, pannello 215/215); `tools/prove-schermo/prova-suoni.js`: con l'interruttore spento nessun suono, nei campi di testo nessun suono, clic ravvicinati deduplicati, console pulita. Browser di prova chiuso.

## 2026-12-21 (pomeriggio) — Fase 2: italiano e inglese in tutto il pannello

- Ticket 02-04 della mappa del riferimento esterno. Prima il pannello era in inglese e le schermate aggiunte in italiano. Ora c'è un selettore «Lingua / Language» in Settings › Appearance, salvato per dispositivo, con ricarica al cambio; senza scelta vale l'italiano. `<html lang>`, `translate="no"` e la lingua dei formati si impostano nello script del primo disegno di `index.html`.
- Nuova cartella `frontend/ishtar-lab/lingua/`: nucleo `lingua.mjs` (`t()` per i moduli, `tr()` per il pannello, formati), `strato.js` (avvolge `jsx`/`jsxs` del kit), `guardia.mjs` (i testi scritti da persone non si traducono), `selettore.js`, 11 dizionari in `testi/`, `LEGGIMI.md`. Moduli, catalogo, connettori e chat passano i testi da `t()`/`tr()`; il credito della licenza in `branding-ui.mjs` si traduce, l'attribuzione resta.
- `tools/bundle-fase2.mjs`: formati di date e importi nella lingua scelta (anche importo compatto «5,2k €», percentuali, variazioni), ricerca ⌘K e Aiuto che trovano le parole italiane, zona del catalogo dei prodotti riportata in inglese come il resto del bundle, chiave di contesto per il pulsante «New». Originale dell'Aiuto in `backup/codice/help-CflCBVmm.js.originale-20261221`.
- Corretti durante le prove: una voce del dizionario traduceva l'id di una scheda e Clienti apriva Segmenti (gli id delle schede ora non si traducono mai); filtri al singolare accanto a filtri al plurale; testi del server (automazioni, notifiche «Out of stock», catalogo delle app, 121 frasi del registro delle attività nel feed della Panoramica, cronologia degli ordini) rimasti in inglese con i dati reali.
- Verifiche: `node --test verifiche/*.test.mjs` 223/223, ponte 10 test OK, `node tools/modifica-bundle.mjs verifica` 6/6, `node --check` sui file toccati. Playwright in demo e in «Dati reali»: giro di 16 pagine e 39 schede in IT e EN, prova dei clic su menu, finestre e fogli, ogni scheda aperta giusta, guardia sullo strato vero; giro ripetuto sul codice finale: restano solo dati. Console senza errori nei giri; nei dati reali 8 avvisi GSAP «target not found» già noti. 60 screenshot senza scorrimento orizzontale, 8 coppie mandate al titolare. Profilo su «Dati reali», browser chiuso. Nessun commit.

## 2026-12-21 (sera) — Pulsante della lingua in alto

- Il titolare non trovava come cambiare lingua: la scelta stava solo in Settings › Appearance, sotto il tema. Ora c'è anche un pulsante «IT / EN» nella barra in alto, prima di quello del tema (`lingua/selettore.js`, classe originale `.ibtn`; stile in `moduli/moduli.css`). Mostra la lingua attuale e un clic passa all'altra. Sul telefono resta nascosto come il pulsante del tema.
- Verifiche: pannello 223/223; Playwright a 1280, 1440, 1920 e 820: visibile, nessuno scorrimento orizzontale, IT → EN → IT salvato e ricaricato, console senza errori; a 390 nascosto. Browser chiuso, lingua salvata tolta.
- Elenco di controllo `piani di implementazione/02 Roadmap/Riferimento esterno - cosa manca.md` (scritto da un agente sulle dieci note di analisi, avanzamento, ticket e codice): 288 righe, una per funzione delle dieci aree analizzate, con stato e ticket (27 «da verificare»: sei pagine del riferimento non sono ancora analizzate); sezione «Senza ticket» (98 righe, 43 non fatte), discordanze fra le fonti e conteggi. Collegato da mappa, avanzamento e PROJECT.md; regola: si aggiorna a ogni ticket chiuso. Nessun codice cambiato.

## 2026-12-21 (pomeriggio, sessione laterale) — Fase 4: Customers come nel riferimento

- Ticket 09. Segmenti dei clienti allineati alle Decisioni (domanda 3): un gruppo per cliente, precedenza Wholesale → VIP → New → At risk → Regular, VIP da 500 € (prima 200 €, senza Wholesale e con un gruppo «Senza ordini»). Logica in `frontend/ishtar-lab/moduli/clienti-valore.mjs`, 13 test in `verifiche/moduli-clienti-valore.test.mjs`.
- People (bundle `customers` con `tools/bundle-fase4.mjs`, 23 coppie, originale in `backup/codice/`): chip esclusivi che sommano Tutti, colonna Segmento al posto di Newsletter, «Non registrato» / «Nessun ordine ancora» in Ultimo ordine, stato vuoto «Nessun cliente ancora» con Aggiungi cliente, avviso se il database conta più clienti di quelli letti, rivenditori contati come il gruppo Ingrosso nel sottotitolo.
- Scheda del cliente: telefono, pillola del segmento, «Ultimi ordini» (gli ultimi sei, anche oltre 30 giorni, come il riferimento), piede con Chiudi, Email (`mailto:`) e Nuovo ordine (foglio col cliente già scelto). `moduli/clienti.mjs`: telefono e nota privata dal database, la nota ora si salva.
- Segments (`moduli/clienti-valore.js`, `moduli/moduli.css`): cinque schede come il riferimento (pillola, numero, regola, spesa · quota) al posto delle sei originali e del riquadro «Spesa e rischio»; elenco del gruppo scelto in tre colonne che apre la scheda; soglie modificabili; riquadro dei giorni dall'ultimo ordine; «Scrivi al gruppo» con oggetto e messaggio che apre una bozza nel programma di posta (Ccn, solo chi ha il consenso) o copia gli indirizzi: nessun invio.
- Lingue: voci EN in `lingua/testi/moduli-clienti.mjs`, IT e regole (singolare e plurale) in `lingua/testi/pannello-pagine-a.mjs`, voci non più usate tolte; `lingua/guardia.mjs` protegge telefono e nota.
- Verifiche: pannello 231/231, ponte 10/10, `modifica-bundle verifica` 7/7. Playwright (`tools/prove-schermo/foto-clienti.js`): IT ed EN a 1920/1440/1280/1100/820/390 in demo, «Dati reali» con clienti finti via `page.route` (scritture bloccate), pulsante IT/EN, console pulita tranne un errore già presente nel bundle originale. Confronti in `outputs/riferimento-fase4/confronto/`. Profilo su «Dati reali», browser chiuso. Elenco di controllo, sezione 7: 25 fatte e provate, 2 in forma diversa; discordanza 2 chiusa.

## 2026-12-21 (sera, sessione laterale) — Ticket 10: Recensioni come nel riferimento

- Prima un confronto a schermo in sola lettura con la pagina Reviews del riferimento (1920/1440/1280/1100/820/390, risposta aperta, filtri, scheda cliente): differenze voce per voce nella sezione 8 di `piani di implementazione/02 Roadmap/Riferimento esterno - cosa manca.md`.
- Pagina rifatta (`frontend/ishtar-lab/moduli/recensioni.js`, `recensioni.mjs`, `moduli.css`): ogni recensione è una scheda di vetro a sé in griglia con le colonne del riferimento (4/3/2/2/1/1, container query); chip in una riga propria; bordo d'attenzione sulle in attesa; data relativa con l'ora (`quandoRecensione`); prodotto in riquadro con miniatura, nome e prezzo; azioni in fondo con icone; risposta del negozio in riquadro tinto con «<negozio> ha risposto · quando», Modifica e Togli in fondo; editor dentro la scheda con Pubblica e Nascondi attivi; media con due decimali. Solo classi e token originali, nessun bundle toccato; testi nuovi con `t()` e voce inglese in `lingua/testi/moduli-clienti.mjs`.
- Corretto durante le prove: l'attributo `data-stato` della scheda faceva scattare il filtro a ogni clic dentro la scheda (Rispondi non si apriva e la tastiera finiva sulle scorciatoie del pannello); ora la scheda usa `data-rec-stato` e il filtro ascolta solo i chip.
- Decisione 8 applicata: «acquisto verificato» valeva per qualsiasi ordine non annullato; ora solo ordini pagati e non rimborsati per intero (`captured`, `partially_refunded`) in `api/admin/recensioni/lib/regole.ts`, con lo stato del pagamento da `leggiOrdini` (`lib/comune.ts`) e ricalcolo a ogni GET dell'elenco (`route.ts`). Nella demo la spunta segue l'ordine (`verificataNellaDemo`), anche per le recensioni demo già salvate; la recensione da una stella viene da un ordine rimborsato.
- Verifiche: pannello 234/234 (3 test nuovi), ponte 10/10, backend unitari 536/536 e typecheck pulito, `modifica-bundle verifica` ok. Playwright: `tools/prove-schermo/foto-recensioni.js` in IT ed EN alle sei larghezze (colonne uguali al riferimento, 16 schede, nessuna fuori dal bordo, nessuno scorrimento orizzontale, editor chiuso con Esc senza salvare); `prova-recensioni-reali.js` in «Dati reali» con server finto (nessuna scrittura al database); console senza errori. Catture affiancate in `outputs/riferimento-t10/confronto/`, mandate al titolare. Backup `backup/20261221-173040` verificato prima del backend.
- Resta: riavviare l'API (`node backend/infra/runtime.mjs stop`, poi `start`) perché la regola nuova valga anche nel database; non fatto, l'API non era stata avviata da questa sessione.

## 2026-12-22 (notte) — Grafo aggiornato e passaggio a una sessione nuova

- Grafo del codice aggiornato con `graphify update .` (11.503 nodi, 31.178 collegamenti, 547 comunità; restano gli avvisi già noti su SQL e sui file con errori di sintassi).
- Controllati i lavori delle sessioni laterali T09 (Customers) e T10 (Recensioni): pannello 234/234, ponte OK, `modifica-bundle verifica` 7/7, ticket 09 e 10 chiusi.
- Vault: «redx - Prossimi passi» indica il prossimo passo vero (prima la scelta superata «fase 2»): risposte del titolare su riavvio dell'API e «Scrivi al gruppo», elenco «cosa manca» da completare, poi ticket 11, 08, 12, 05, 13. Il lavoro continua in una sessione nuova, su richiesta del titolare.

## 2026-12-22 (mattina) — Elenco «cosa manca» completato, API riavviata

- Risposte del titolare: sì al riavvio dell'API; «Scrivi al gruppo» (Customers › Segments) resta una bozza nel programma di posta. Decisione registrata in elenco, mappa, ticket 09, avanzamento, PROJECT.md e Prossimi passi.
- Riavvio dell'API: backup `backup/20261222-052759` creato e verificato, poi `node backend/infra/runtime.mjs stop` e `start` (fermati e riavviati anche Postgres, Redis, storage e mailpit della copia). `medusa start` legge `src/` (nessuna build compilata): la regola della Decisione 8 è in uso. A schermo non si vede ancora: il database ha 0 recensioni e 5 ordini annullati senza cliente; nessun dato di prova creato, perché un ordine di prova resterebbe nel database.
- Elenco di controllo `piani di implementazione/02 Roadmap/Riferimento esterno - cosa manca.md` completato: sei pagine del riferimento analizzate in sola lettura (note `Riferimento esterno - analisi/11-sconti.md` … `16-aiuto.md`), sezioni 11-16, righe «da verificare» guardate a schermo (da 23 a 13, chiuse le discordanze sui Consegnati della board), ogni riga non fatta e ogni difetto annotato con un ticket. Nuovi ticket T16-T24 in `.scratch/riferimento-esterno/issues/`; T11, T12 e T13 elencano le loro voci una per una; mappa aggiornata.
- Nuovo `tools/elenco_cosa_manca.py`: rigenera dalle tabelle la coda dell'elenco (righe senza ticket, voci «in blocco», conteggi per stato e per sezione, quante voci mancano) e con `--voci Tnn` le righe di un ticket. Oggi: 353 righe, 66 da fare per intero, 130 forma diversa, 28 bloccate, 13 da guardare, 7 decise no, 109 fatte e provate.
- Nuovi script delle prove in `tools/prove-schermo/` (`leggi-sei-pagine-riferimento.js`, `leggi-sottopagine-riferimento.js`, `leggi-sei-pagine-nostre.js`, `verifica-righe-elenco.js`); catture in `outputs/riferimento-elenco/`. Browser chiuso, profilo su «Dati reali». Nessun file del pannello cambiato, nessun commit.

## 2026-12-22 (tarda mattina) — Giudizio del titolare sulle catture, T11 avviato

- Il titolare ha guardato le catture di lingue (fase 2), clienti (T09) e recensioni (T10) senza chiedere correzioni; annotato nei ticket 04, 09 e 10. Customers › Segments spiegato in chat (stessi gruppi di People, con peso sulla spesa, soglie e «Scrivi al gruppo»), nessuna modifica chiesta. T04 resta aperto solo per la lingua alla prima apertura.
- Ticket 11 (Orders) avviato in una sessione laterale, con le proposte tieni/allinea del ticket.
- Grafo del codice aggiornato (`graphify update .`). Vault: Mappa, Continuità e Prossimi passi confermati.
- T04 chiuso: il titolare tiene l'italiano per tutti alla prima apertura (riga dell'elenco «fatto e provato»: 110 fatte e provate, 27 bloccate).
- GitHub aggiornato (22/12, col sì del titolare): ramo `feat/riferimento-esterno-fasi-0-4`, pull request #14 verso main (https://github.com/reda10nafil/ishtar-lab/pull/14), da unire dopo la #13. Contiene il lavoro fino a stamattina (fasi 0-4, board, Reviews, finanza, fatture, elenco), unito a tre vie sopra il ramo della #13 senza toccare il lavoro del collaboratore; fuori il ticket 11 in corso, `.scratch/`, `_memoria/`, `outputs/` e `backup/`. Test nel clone: pannello 375/375, ponte 30 + 4 OK; backend e typecheck non eseguiti lì (mancano le dipendenze). I test della chat del collaboratore ora girano in inglese (`verifiche/lingua-inglese.mjs`, solo nel ramo).

## 2026-12-22 (tarda mattina, sessione laterale) — Ticket 11, passaggio A: Tutti gli ordini e scheda ordine

- Tutti gli ordini come nel riferimento: riga «N ordini · X trattenuti · rimborsi e annulli esclusi» in testa (lascia il posto alla barra quando si seleziona); filtro periodo 7/30/90 giorni/sempre, predefinito 30, con l'orologio del pannello; chip Tutti, Aperti, Da preparare, Preparati, Spediti, Consegnati, Non pagati, Rimborsati, Con reso, contati su canale e periodo; città sotto il cliente; età relativa con la data piena al passaggio del mouse; «Mostra 10/25/50», «1–25 di N», numeri di pagina e frecce; barra «N selezionati» con Avanza e Annulla selezione; tolto «Print slips» (solo un avviso). Sul telefono canali e periodo vanno su due righe.
- Scheda ordine: pillole e totale in testa, tappe con le etichette (non per la cassa; senza «Pagato» se l'ordine è avanzato senza pagamento), nome dell'articolo che apre il prodotto, sezione Pagamento (Ordinato, Pagato o «Non ancora», Canale). Nei dati reali «Rimborsa» sostituisce «Crea reso»: apre il reso con titolo «Rimborso dell'ordine #N» e una riga che spiega il passaggio dal reso.
- Numero dell'ordine al posto dell'id del database in elenco, ricerca, CSV, scheda, avvisi, registro, resi, conferma del rimborso, scheda cliente, Home e ⌘K.
- Codice: nuovo `frontend/ishtar-lab/moduli/ordini-elenco.mjs` con test; bundle orders, index, customers e home cambiati con `tools/bundle-t11.mjs` (applicato da `tools/modifica-bundle.mjs` dopo la fase 4); `azioni-ordine.js`, `moduli.css`, testi IT/EN in `lingua/testi/`. Corretto: le regole «Oggi, …»/«Ieri, …» lasciavano in inglese il canale nel sottotitolo della scheda.
- Verifiche: pannello 243/243, ponte 10 OK, `modifica-bundle verifica` 7/7; demo con 582 ordini e «Dati reali» con quattro ordini finti e un cliente finto serviti da `page.route` (scheda cliente compresa; 0 scritture, 0 errori, nulla di finto rimasto); giro lingue pulito sugli ordini; catture IT/EN affiancate al riferimento a 1920/1440/1280/820/390 in `outputs/riferimento-t11/confronto/`, mandate al titolare. Nuovi script `tools/prove-schermo/foto-ordini.js`, `foto-ordini-riferimento.js`, `prova-ordini-reali.js`.
- Elenco «cosa manca»: sezione 2 da 9 a 20 righe fatte e provate su 28; totale 121 fatte e provate, 121 forma diversa, 65 da fare per intero, 27 bloccate, 12 da guardare, 7 decise no. Ticket 11 e mappa aggiornati; in T24 «Distinta» solo avviso, «Totale» che non toglie il rimborso, ordini demo all'ingrosso dopo l'orologio.
- Restano i passaggi B (Packing board) e C (Returns) del ticket 11. Niente commit.

## 2026-12-22 (sessione laterale) — Ticket 11, passaggi B e C: Packing board e Returns, ticket chiuso

- Packing board: riga di significato sotto ogni colonna (facoltativa in `board.js`); Spediti e Consegnati al massimo 12 schede con «e altri N» che apre Tutti gli ordini già filtrato; a 820 e 390 riga con i nomi delle quattro colonne; scheda con età in alto a destra, fino a 3 righe articolo con miniatura, pillola del canale e «Non pagato»; avviso del kit «Ordine #N preparato» con «Annulla»; evidenziazione della colonna con transizione; scheda appena spostata attenuata; ripiego con «Ricarica» e «Tutti gli ordini» se `board-ordini.js` non si carica.
- Returns: componente dei resi del bundle orders sostituito (`tools/bundle-t11/resi.{prima,dopo}.js`): riquadri «Resi, 30 giorni» con quota, «Rimborsato», «Motivo più frequente»; tabella Ordine, Cliente, Motivo, Stato, Data del reso, Rimborso; filtro Tutti i resi / Aperti; stato vuoto in tre casi; pannello «Perché tornano indietro» con barre e totale di sempre; scheda del reso in pannello laterale `#/orders/returns/R-n` con il passo successivo; «Avvia un reso» in testata.
- Motivi del reso: sei motivi fissi più «Altro» col testo libero (`moduli/resi-elenco.mjs`); la finestra del reso usa un elenco a scelta; si salva l'etichetta nella nota del reso; i motivi del dimostrativo e i testi liberi già salvati vengono riconosciuti o vanno in «Altro».
- Codice: nuovo `frontend/ishtar-lab/moduli/resi-elenco.mjs`; `board-ordini.{mjs,js}`, `board.js`, `board-resi.js` (apre la scheda del reso), `azioni-ordine.{mjs,js}` (avvio del reso, reso dimostrativo), `ordini-elenco.mjs`, `moduli.css`; `tools/bundle-t11.mjs`; testi IT/EN in `lingua/testi/moduli-board.mjs` e `pannello-pagine-a.mjs`.
- Verifiche: pannello 260/260 (nuovi `verifiche/moduli-board-ordini.test.mjs` e `verifiche/moduli-resi-elenco.test.mjs`), ponte 10 OK, `modifica-bundle verifica` 7/7; demo e «Dati reali» con risposte finte (`tools/prove-schermo/prova-board-resi-reali.js`: 5 scritture attese registrate, 0 inattese, 0 errori, nulla di finto rimasto); nessuno scorrimento orizzontale a 1920/1440/1280/820/390 in IT e EN.
- Catture IT/EN affiancate al riferimento in `outputs/riferimento-t11/confronto/<lingua>/` (packing, resi, resi-scheda), inviate al titolare; nuovi script `foto-board-resi-riferimento.js`, `foto-board-resi.js`, `prova-board-resi-reali.js`.
- Elenco «cosa manca»: sezione 3 a 20 righe fatte e provate su 23, sezione 4 a 12 su 14 (le 2 restanti in T23); totale 140 fatte e provate. Ticket 11 chiuso, mappa aggiornata; in T24 i resi del dimostrativo datati dopo l'orologio del pannello. Niente commit.

## 2026-12-22 (sessione laterale, sera) — Ticket 08: layout a tutte le larghezze, ticket chiuso

- Giro di misura `tools/prove-schermo/giro-t08.js`: 14 sezioni e ogni loro scheda a 1920/1440/1280/1100/820/390, «Dati demo», IT ed EN; misura scorrimento, elementi oltre il bordo, testi coi puntini, contenitori che scorrono, marchio e briciola tagliati. Barra controllata anche a 1800/1700/1600/1366/1279/1024/1000/999/900/761 col chip «Dati reali · parziale».
- Barra in alto: sul telefono nome della sezione (per i canali di vendita la scheda; `tools/bundle-t08.mjs`, bundle index) e niente «+ Nuovo»; primo anello della briciola fuori fra 761 e 1439; ricerca a sola icona fra 1280 e 1799; «+» quadrato fra 761 e 1279; pulsante del tema fuori fra 761 e 999 (resta nel menu dell'account); fra 761 e 819 solo la voce aperta. `scheda-ospite.js` non aggiunge più il nome del negozio al marchio.
- Chip dell'origine dei dati (`moduli.js`, `posaChip`): non più fisso in basso a destra; nella barra in alto da 761 px, sul telefono nella testata del foglio «Altro».
- Menu ridotto: voci a 34 px sotto 900 px di altezza (32 sotto 800), riquadro dell'obiettivo fuori; pillola della voce aperta (kit, funzione `Co`) misurata senza la sua altezza in linea, così non resta alta dopo un ridimensionamento.
- Tutti gli ordini fra 761 e 1439: celle con 10 px di margine, totale in vista a 1280 e 1100. Schede del telefono più compatte, sfumatura sul bordo e scheda aperta portata in vista (`navigazione.js`).
- Testi a capo invece dei puntini: Panoramica (obiettivo, coda di preparazione, prodotti in esaurimento), campagne, anteprima del negozio (due righe), titoli delle app (`connettori.css`), team sul telefono. Coda di preparazione: miniature fuori sotto i 760 px di scheda.
- Connettori (`connettori.js`): all'uscita da App l'elemento torna nel body invece di restare nascosto in `.view`; ascolti netti costanti dopo tre rientri.
- Verifiche: pannello 260/260, ponte 10 OK, `modifica-bundle verifica` 7/7; console vuota in demo (1440, 390) e in dati reali (1440, 820, 390). Catture IT/EN affiancate al riferimento in `outputs/riferimento-t08/confronto/<lingua>/`.
- Elenco «cosa manca»: riga del titolare «nessun testo tagliato» fatta e provata; tabella delle fatture e «aggiungi spesa» in testata spostate a T12; totale 141 fatte e provate. Ticket 08 chiuso, mappa e avanzamento aggiornati. Niente commit.

## 2026-12-22 (sessione laterale, sera) — GitHub: ticket 11 e 08 nella PR #15

- Col sì del titolare: ramo `feat/riferimento-esterno-t11-t08` (commit 9617c13 per T11, f7a0aa6 per T08) sopra `feat/riferimento-esterno-fasi-0-4`, PR #15 con base la #14 (https://github.com/reda10nafil/ishtar-lab/pull/15). Metodo a tre vie: foto dei file di T11 e T08 sopra 9297cd3 (commit 7ee2816 ed e19a6f7, ramo locale `foto/t11-t08`), poi `cherry-pick`. Unico conflitto in `PROJECT.md`: resta il paragrafo sulle proposte di satria64.
- Verifiche nel clone: `node --test verifiche/*.test.mjs` 401/401, ponte 30 OK, `test_consegna.py` 4 OK; `modifica-bundle verifica` 7/7 nella copia operativa con gli stessi file. Nessun indirizzo nuovo (solo domini di prova), nessun segreto, nessun percorso locale. Da unire dal titolare dopo la #13 e la #14.

## 2026-12-22 (sessione laterale, notte) — Ticket 12, passaggio A: Finances come nel riferimento

- Testata: «Registra spesa» su tutte le schede (`pagina-finanze.js`, `azioneModulo` e `usaPronto` in `pagina-modulo.js`), spento finché il modulo non è pronto; il fuoco torna al pulsante.
- Conto economico (`moduli/finanza.js` riscritto): riga del periodo con selettore `.seg` del kit; indicatori con variazione sul periodo prima (pillola `.delta`, piede visibile anche sul telefono); grafico divergente «Entrate e uscite» su tre o dodici mesi con linea del saldo e suggerimento misurato; «Dove sono andati» con barra impilata e colori fissi (`coloreCategoria` in `spese.mjs`); Estratto con «Esporta CSV».
- Logica nuova in `finanza.mjs`: `variazione`, `costoVenduto` (unità meno resi rimborsati, costo 0 = mancante), `righeEstratto`, `csvEstratto` («;» e virgola in italiano, «,» e punto in inglese), `tondo`, `scalaEntrateUscite`; 6 test nuovi.
- Spese: strumenti sopra la card, «N spese» e totale, pillola della ricevuta che cambia solo la spunta, clic sulla riga per la modifica con Elimina e Duplica, righe compatte a 390. Accrediti: riga sull'ingrosso con il collegamento a Fatture.
- Decisione D6 (avanzamento, domanda 12 ripresa): costo del venduto informativo, fuori dal saldo, solo con i dati reali; nella demo prezzi delle righe e costi del catalogo non sono coerenti (verificato con una somma diretta).
- Verifiche: pannello 266/266, ponte 10 OK, `modifica-bundle verifica` 7/7; catture IT/EN a 1920/1440/1280/820/390 affiancate al riferimento e inviate; giro ridotto Finances e Invoices IT/EN su sei larghezze (Finances senza rilievi); `prova-finanze-reali.js` e `prova-finanze-conto-reali.js` in «Dati reali» senza scritture al database; console pulita; tema chiaro guardato.
- Elenco «cosa manca»: sezione 9 aggiornata (spese ricorrenti e costo del venduto tolto in automatico decisi no), 157 fatte e provate. Ticket 12 e 13, mappa, LEGGIMI delle prove aggiornati. Resta il passaggio B (Invoices).


## 2026-12-23 (sessione laterale, notte) — Ticket 12, passaggio B: Invoices come nel riferimento, ticket chiuso

- Testata (`moduli/pagina-fatture.js`): «Nuova fattura» nei figli di `Testata` (`btn btn--primary magnetic`, icona `plus`), spento finché il modulo non è pronto; il fuoco torna al pulsante. Sottotitolo con numero di rivenditori e termini di pagamento.
- Elenco (`moduli/fatture.js`): indicatori (scadute col nome del rivenditore se è uno solo, giorni medi con i termini); filtri a chip sopra la card con conteggi e ricerca, scelta ricordata nella scheda del browser; tabella con scadenza su una riga, referente sotto il rivenditore, date corte senza anno nell'anno in corso; «Apri» tolto, la riga si apre col clic o con Invio.
- La tabella misura la sua card (`@container il-fat-registro`): celle più strette fra 630 e 900 px, azione rapida solo da 760 px, elenco a schede sotto i 630. Corretto lo scorrimento della pagina a 390 (colonna `minmax(0, 1fr)`, filtri che scorrono con la sfumatura delle schede, `moduli/navigazione.js`).
- Dettaglio nella scheda laterale del kit (`E`) con indirizzo `#/invoices/<numero>` (l'id per le bozze): documento a righe, termini con i giorni di ritardo in rosso, piede con Stampa e le azioni dello stato (la bozza senza «Chiudi»: resta la X). Ogni azione chiude la scheda e apre la sua finestra; annullando, il fuoco torna sulla riga. Chiave sconosciuta, dati non ancora letti o cambio di modalità: si torna a `#/invoices`.
- Conti dei rivenditori: tutti quelli con fatture emesse, «N fatture · fatturato X», saldo con gli scaduti o pillola «Saldato». Logica nuova in `fatture.mjs` (`chiaveFattura`, `trovaPerChiave`, `termini`, indicatori e conti), test aggiornati.
- D14 (`moduli/ordini.mjs`, `elenco.mjs`, `moduli.js`, `finanza.mjs`): annullando, Medusa 2.22.3 rimborsa i pagamenti incassati; l'adattatore di sola lettura `annullati` (chiave `cancelledMoney`) porta incassi e rimborsi degli ordini annullati nel conto economico, ognuno nel suo giorno. `soloReale` tiene la chiave fuori dalla copia della demo e la toglie dallo stato in demo, anche all'avvio. Due test nuovi.
- CSS: blocco Fatture riscritto in `moduli.css`, tolte le regole morte `.il-fin__periodi` e `.il-fin__azioni`. Lingue in `lingua/testi/moduli-conti.mjs` e `moduli-board.mjs`.
- Prove nuove in `tools/prove-schermo/`: `foto-fatture-riferimento.js` (sola lettura), `foto-fatture.js`, `prova-fatture-reali.js` («Dati reali» con `page.route`: segna pagata, 403, bozza segnata inviata dalla scheda, collegamento diretto lento, cambio di modalità; nessuna scrittura al database).
- Verifiche: pannello 270/270, ponte 10 OK, `modifica-bundle verifica` 7/7 (bundle non toccati); console pulita in demo e nei dati reali veri; 30 catture IT/EN affiancate al riferimento in `outputs/riferimento-t12/confronto/`, inviate. Elenco «cosa manca»: sezione 10 aggiornata, 170 fatte e provate su 353. Ticket 12, mappa, avanzamento e LEGGIMI delle prove aggiornati.


## 2026-12-23 (sessione laterale, notte) — Ticket 05: Orders › Drafts detta nella pagina, ticket chiuso

- Riferimento in sola lettura: niente scheda Drafts (`#/orders/drafts` torna a All orders), «New order» con solo Cancel e Create order. Nel pannello nessun pulsante crea una bozza d'ordine: in demo le tre di partenza, nei dati reali solo quando la conferma dopo «Crea ordine» non riesce (il database ne ha 0). Decisioni del consulente: solo testi e piede, frasi vere in demo e nei dati reali, nessun «Salva come bozza» finché le bozze reali non si possono eliminare.
- Testi (`tools/bundle-t05.mjs`, bundle orders e index, registrato per ultimo in `tools/modifica-bundle.mjs`): sottotitolo «Ordini iniziati ma non ancora confermati. Restano qui finché non li trasformi in ordine: da quel momento passano in Preparazione.»; stato vuoto «Un ordine rimasto a metà compare qui, pronto per essere trasformato in ordine.»; foglio «Converti D-n in ordine» con «Controlla articoli e cliente: creando l’ordine la bozza sparisce.» («Nuovo ordine» tiene il suo). Voci IT in `lingua/testi/pannello-pagine-a.mjs` e `pannello-index.mjs`, tolte le due vecchie.
- Scheda della bozza: data piena (`dataPiena` di `moduli/resi-elenco.mjs`; nella demo l'età diceva «tra 51 giorni»), «da» solo con l'autore (nei dati reali è null), niente riquadro della nota vuota. Piede: container query `il-bozza` in `moduli/moduli.css`, sotto i 400 px di card totale su una riga e pulsanti sotto a destra (prima «Trasforma in ordine» usciva dalla card a 1920, 1440 e 390).
- Verifiche: pannello 273/273 (nuovo `verifiche/bundle-t05.test.mjs`), ponte 10 OK, `modifica-bundle verifica` 7/7; `tools/prove-schermo/prova-bozze-reali.js` in «Dati reali» con due bozze finte via `page.route` (0 scritture, 0 errori, 0 bozze rimaste); `foto-bozze.js` IT/EN a 1920/1440/1280/820/390 in demo e nei dati reali veri, nessuno scorrimento, nessun pulsante fuori, console pulita; `foto-bozze-riferimento.js` (sola lettura). Catture affiancate in `outputs/riferimento-t05/confronto/<lingua>/`, sei mandate al titolare.
- Elenco «cosa manca»: riga del titolare sulle bozze fatta e provata, 171 fatte e provate su 353; in T24 «Elimina» nei dati reali con «Salva come bozza», riga senza prodotto col nome vuoto, date delle bozze della demo. Ticket 05, mappa, avanzamento e LEGGIMI delle prove aggiornati. Niente commit.


## 2026-12-23 (sessione laterale, mattina) — Ticket 13, passaggio A: Analytics › Sales e Traffic sui dati veri

- Diviso con l'advisor in tre passaggi: A Analytics, B Dashboard, C Collections; il ticket va avanti senza il 07 (le righe che ne dipendono e quelle del negozio online restano senza codice, rimandate a T07 e T22).
- Conti in `frontend/ishtar-lab/moduli/vendite.mjs` (nuovo, con `verifiche/moduli-vendite.test.mjs`, 12 prove): ricavo di un ordine uguale a «trattenuti» di Orders, Sales uguale a Finances per pagati e rimborsati, ordini dopo l'orologio esclusi; finestre 30 giorni, 13 settimane da lunedì, 12 mesi; periodo prima di uguale durata e confronto solo se i dati lo coprono tutto (con dati da metà periodo dava «+275%»); mese per mese con «finora» e anno prima sugli stessi giorni; più redditizi dei 30 giorni; mappa degli acquisti per giorno e fascia di tre ore con il picco detto a parole. Nei dati reali la tabella mensile fissa della demo non si legge mai; nella demo copre solo i mesi prima dei primi ordini e la pagina lo dice.
- Schede in `frontend/ishtar-lab/moduli/analisi.js` (nuovo) con i componenti del pannello: riga «Periodo» sopra tutto, quattro indicatori per scheda, ricavi impilati per canale con legenda e quota, descrizione a parole, tabella mese per mese, più redditizi; Traffic con «Ordini online», conversione e ricavo per visita, e in «Dati reali» nessuna visita inventata («—», avviso, stati vuoti). Innesto con `tools/bundle-t13.mjs` (nuovo, registrato dopo T05; funzioni V e H del bundle `analytics` tolte; `verifica` 8/8) e `verifiche/bundle-t13.test.mjs` (6 prove, nomi passati controllati sulle esportazioni del kit e di index).
- Lingue: inglese in `lingua/testi/moduli-conti.mjs`; tolte 32 voci italiane delle vecchie schede non più usate; giorni della mappa minuscoli in italiano («Mar» veniva tradotto come marzo). CSS `il-an__…` in `moduli/moduli.css`.
- Verifiche: pannello 291/291, ponte 10 OK, bundle 8/8; demo e «Dati reali» con 291 ordini finti via `page.route` (scritture bloccate), IT e EN a 1920/1440/1280/820/390, console pulita, nessuno scorrimento orizzontale; catture affiancate al riferimento in `outputs/riferimento-t13/confronto/<lingua>/` (nuovi `tools/prove-schermo/foto-analisi.js` e `foto-analisi-riferimento.js`), cinque mandate al titolare. Tema chiaro non ancora guardato (passaggio B). Le catture di Visite in «Dati reali» in inglese hanno ancora la frase del picco con le ore «12:00»: corretta dopo, nelle catture demo è già «12p».
- Elenco «cosa manca»: sezione 6 con 15 righe fatte e provate e nessuna mancante (186 fatte e provate su 353); difetti dell'Analisi risolti. Ticket 13, mappa, avanzamento e LEGGIMI delle prove aggiornati. Niente commit.


## 2026-12-23 (sessione laterale, mattina) — Ticket 13, passaggi B e C: Dashboard e Collections, ticket chiuso

- Dashboard (`moduli/cruscotto.js`, bundle `home`): Oggi / 7 giorni / 30 giorni / 6 mesi / 12 mesi; «Periodo prima» accende la linea tratteggiata e la riga nel suggerimento, spento se i dati non coprono quel periodo; pulsanti dei canali con importo e quota e barra divisa; obiettivo del mese con anello, incassato, giorni che mancano, ritmo e mese prima; stati vuoti.
- «Dati reali»: niente visite, imbuto, conversione né Spunto dimostrativi. Obiettivo del giorno solo dal database (`moduli/sistema.mjs`, prima restava il 1.600 € della demo): oggi manca, quindi «Nessun obiettivo del giorno».
- Componenti dei grafici (bundle `index`): tacche dell'asse intere e mai ripetute; curva con una sola pendenza per punto, mai oltre i valori che unisce e senza spigoli; confronto nel grafico impilato. Menu: «oggi» con lo stesso conto della Dashboard (`ricaviOggi`).
- Barre di «Adesso», «Più venduti» (`home`) e «I più redditizi» (`moduli/analisi.js`, passaggio A) con `width`: l'animazione d'ingresso cancellava il `transform` e restavano tutte piene.
- Collections (`moduli/quota-collezioni.js`, bundle `products`): quota delle vendite con barra e pezzi dei 30 giorni su ogni scheda, grafico a barre orizzontali dei pezzi venduti. Rimborsi e resi rimborsati tolti da collezioni e più redditizi (`righeTrattenute` in `vendite.mjs`).
- Verifiche: pannello 310/310, ponte 10 OK, bundle 8/8; console pulita su 15 pagine in demo e nei dati reali veri; `prova-cruscotto-reali.js` con ordini finti instradati (totali uguali alla somma degli ordini, 0 scritture); catture IT/EN a cinque larghezze affiancate al riferimento, rifatte anche per Sales e Traffic; tema chiaro guardato dal pulsante. Otto mandate al titolare. Alla lettura finale una cattura era a riquadri ripetuti e una presa a numeri in movimento: gli script ora scattano una foto alla volta a pagina ferma, le catture sono state rifatte tutte e `tools/prove-schermo/controlla-catture.py` non ne trova di rotte (182 immagini).
- L'API 127.0.0.1:9273 era spenta dopo la chiusura dell'app: riaccesa con `node backend/infra/runtime.mjs start`, senza migrazioni né dati di prova.
- Elenco «cosa manca», ticket 13 (chiuso), 16, 17, 21, 23, mappa, avanzamento e LEGGIMI delle prove aggiornati. Niente commit.


## 2026-12-23 (sessione laterale, mattina) — GitHub: PR dei ticket 12, 05 e 13

- Col sì del titolare caricati i rami `feat/riferimento-esterno-t12` (d5634c9), `-t05` (cb63c04) e `-t13` (4994ff5) e aperte le PR impilate T12 [#16](https://github.com/reda10nafil/ishtar-lab/pull/16), T05 [#17](https://github.com/reda10nafil/ishtar-lab/pull/17), T13 [#18](https://github.com/reda10nafil/ishtar-lab/pull/18): la #16 ha per base il ramo della #15, le altre quello del ticket prima. Main non toccato, niente unito.
- Metodo della #15: commit-foto locale `foto/t13` (d1d2e0c) sopra `foto/t05`, poi `cherry-pick` senza conflitti.
- Prove sui tre rami: pannello 411/411, 414/414 e 451/451; ponte 30 OK; consegna 4 OK; nessun dato personale nuovo. `modifica-bundle verifica` 8/8 nella copia operativa (nel clone mancano gli originali). Il repository non ha controlli automatici.


## 2026-12-23 (sessione autonoma, giorno) — Ticket 16: Dashboard come nel riferimento

- Pannello: tre numeri in cima al grafico (oggi finora, 7 giorni, ordini di oggi), intervallo di partenza 30 giorni; «Adesso» con presenti, carrelli, pagamento, conversione dei 30 giorni e obiettivo del mese; coda di preparazione (prima i pagati, conti veri, «Bacheca»); «Più venduti» 30 giorni con totale di sempre; tabella «Ultimi ordini»; «Riordina» al posto di «Pour»; attività con il fatto prima della persona; Spunto calcolato; nota in fondo. Moduli nuovi `obiettivo.mjs` e `presenze.js`, coppie in `tools/bundle-t16.mjs` (bundle `home`, `index`, `settings`: ora 9 file).
- Impostazioni › Negozio: obiettivo del mese facoltativo, il giorno si ricava; zero e testo rifiutati con un messaggio; email di contatto facoltativa come sul server.
- Backend, senza migrazioni: `obiettivo_mensile` nei metadati del negozio, obiettivo del giorno ricavato in `admin/analisi`, voce del registro «Product or stock changed». Backup `backup/20261223-120820` creato e verificato prima; API riavviata.
- Prove: pannello 324/324, ponte 10 OK, bundle 9/9, typecheck 0 errori, backend 539/539; prove a schermo in demo e nei dati reali con 70 ordini finti instradati (0 scritture); catture IT/EN alle cinque larghezze affiancate al riferimento e tema chiaro; console pulita su 36 pagine a 1440 e 390, in demo e nei dati reali (`tools/prove-schermo/giro-console.js`, nuovo).
- Errore di prova rimediato: «Riordina» premuto nella demo ha scritto 24 pezzi in arrivo sul prodotto vero Portamonete Dolly; annullati con un movimento contrario (`annulla-prova-t16-20261223`), quantità a 0, due righe nello storico. Nel registro delle attività restano anche sei voci delle prove: due «Prodotto o scorte modificati» e quattro «Dati del negozio aggiornati» (due riuscite con gli stessi valori, due rifiutate apposta: «Non riuscito»). Gli script ora fermano ogni scrittura; trappola scritta in `LEGGIMI.md`.
- Elenco «cosa manca» (sezioni 1 e 15), ticket 16, mappa, avanzamento, LEGGIMI delle prove aggiornati.
- GitHub: il titolare ha risposto «Sì, a ogni ticket» al caricamento dei ticket chiusi. Ramo `feat/riferimento-esterno-t16` (dfada90) da `-t13`, commit-foto locale `foto/t16`, T16 [#19](https://github.com/reda10nafil/ishtar-lab/pull/19). Nel ramo: pannello 465/465, ponte 30 OK, consegna 4 OK, nessun dato personale nuovo. Main non toccato, niente unito.


## 2026-12-23 (sessione autonoma, pomeriggio) — Ticket 17: Prodotti come nel riferimento

- Catalogo: «Ordina» (più venduti, prezzo, nome), venduti dei 30 giorni su ogni scheda, filtro di partenza «Attivi e bozze», etichetta «Scorte basse · N» (prima solo il colore), conteggi uguali agli articoli (82). Sul telefono ordine e vista stanno sulla stessa riga.
- Inventario: riquadri pezzi, valore (costo e vendita), quasi finiti, esauriti con i nomi; tabella per urgenza con punto di riordino modificabile, venduti, copertura, «Riordina» e «Ricevi» con «Annulla»; filtri con conteggi. Tolti «Pour», «workshop list» e «Bozza» ripetuto su ogni riga.
- Scheda: copertura, punto di riordino, colore, «Da sempre», ultime recensioni pubblicate con stelle. Collezioni: pezzi in magazzino. Singolari corretti anche in ricerca rapida, cassa e Dashboard («1 disponibile», «1 rimasto»).
- Moduli nuovi `prodotti.mjs` e `prodotti.js`; `vendutiPerProdotto` in `vendite.mjs` è il conto unico dei venduti, usato anche da «Più venduti» della Dashboard. Coppie in `tools/bundle-t17.mjs` (bundle `products`).
- Backend, senza migrazioni: `reorder` fra i campi modificabili del catalogo (intero da zero in su, conflitto 412), scritto come soglia della voce di magazzino con ripristino se il resto della modifica fallisce. Backup `backup/20261223-130355` creato e verificato prima; API riavviata.
- Prove: pannello 337/337, ponte 10 OK, bundle 9/9, typecheck 0 errori, backend 547/547; gesti in demo con ogni scrittura fermata nel browser, dati reali con ordini e recensioni serviti dalla prova, console pulita su 36 pagine a 1440 e 390 nelle due modalità, catture IT/EN alle cinque larghezze affiancate al riferimento.
- Sul prodotto «Pelliccia Aurora 09 (demo)» ho provato una scrittura vera dal ponte: punto di riordino da 5 a 6, riletto in catalogo e magazzino, poi tolto; tutto è tornato com’era e lo storico delle scorte non ha righe nuove. Nel registro delle attività restano cinque voci: due «Prodotto o scorte modificati», due rifiutate apposta («Non riuscito») e una «Scorta di sicurezza dell’articolo modificata».
- Elenco «cosa manca» (sezione 5 e difetti), ticket 17 e 24, mappa, avanzamento, LEGGIMI delle prove aggiornati.
- GitHub (sì del titolare a ogni ticket): ramo `feat/riferimento-esterno-t17` (0c7f179) da `-t16`, commit-foto locale `foto/t17`, T17 [#20](https://github.com/reda10nafil/ishtar-lab/pull/20). Nel ramo: pannello 478/478, ponte 30 OK, consegna 4 OK, nessun dato personale nuovo. Main non toccato, niente unito.

## 2026-12-23 (sera) — Ticket 18: menu, barra in alto e telefono

- Menu: gruppo «Conversazioni» (Chat, Marketing, App) dopo i conti, al posto di «Estendi»; contatore anche su Prodotti (da riordinare, stesso conto di «Sta finendo»); suggerimento e nome della voce dicono che cosa conta ogni numero; icona di Prodotti: scatola al posto della candela.
- Il menu entra tutto a 1280×800, 1920×960 e 1920×1080 senza togliere il riquadro dell'obiettivo: righe e margini più stretti solo a quelle altezze.
- «Nuovo» e ricerca rapida: Fattura, che apre il foglio della pagina Fatture. Telefono: Chat al posto di Analisi nella barra in basso, col numero da leggere; Analisi in «Altro».
- Tema chiaro/scuro lasciato nella barra in alto, nel menu dell'account e in Impostazioni: scelta del consulente, in fondo al menu toglierebbe spazio alle voci.
- **Ticket 24, corretto a parte:** tornando a «Dati demo» si rimettono tutti gli elenchi dimostrativi, anche se il server è spento o non ha ancora risposto; prima la demo poteva restare con i dati reali, vuoti. Funzione `valoriDemo` in `moduli/motore.mjs`, con test.
- Avviso di Fatture: «Le fatture e i rivenditori», non più «e I rivenditori».
- Codice: `moduli/menu.mjs`, `tools/bundle-t18.mjs`, `moduli/moduli.css`, lingue; prove nuove `chat-finte.js`, `foto-menu.js`, `prova-menu.js`. Backend e database non toccati.
- Prove: pannello 343/343, ponte 10 OK, bundle 9/9; console pulita su 36 pagine a 1440 e 390 in demo e in «Dati reali»; catture IT/EN alle cinque larghezze affiancate al riferimento. Le chat delle prove sono finte e vivono solo nel browser di prova.
- GitHub (sì del titolare a ogni ticket): ramo `feat/riferimento-esterno-t18` (9d5320b) da `-t17`, commit-foto locale `foto/t18`, T18 [#21](https://github.com/reda10nafil/ishtar-lab/pull/21). Nel ramo: pannello 484/484, ponte 30 OK, consegna 4 OK, nessun dato personale nuovo. Main non toccato, niente unito.

## 2026-12-23 (sera) — Ticket 19: Sconti e campagne

- Codici: riquadri «Ordini con un codice», «Vendite con un codice», «Sconto regalato» con la quota sul prezzo pieno; colonne vendite e sconto degli ultimi 120 giorni; stato con data d'inizio o di fine; contatori sulle schede. «Nuovo codice» ha ordine minimo, durata e nota, e accetta percentuali con la virgola.
- Ordine minimo: regola vera, controllata dal carrello e dalla cassa quando si applica il codice e quando il carrello cambia.
- Campagne (in Marketing): codice collegato, budget, ritorno, durata dell'offerta con barra e giorni che mancano, filtri Tutte / Attive / In programma / Finite con conteggi, «Termina ora» con conferma e «Annulla». Terminare non spegne il codice. Duplicando si copia anche l'offerta.
- Nei «Dati reali» «Incassato» sono gli ordini che hanno usato il codice della campagna nel suo periodo; senza ordini resta zero, senza budget niente ritorno.
- Backend: migrazione `Migration20261223132657` (tre colonne facoltative sulle campagne), rotta `/admin/marketing/campagne/:id/offerta`, codici e importi dello sconto nella lettura degli ordini. Backup `backup/20261223-142949` creato e verificato prima; API e ponte riavviati.
- **Ticket 24, corretto a parte:** aprendo il pannello la prima volta sui «Dati reali», gli esempi della demo nascevano con le date di oggi contro un orologio fermo al 30 ottobre («tra 51 giorni»). Ora campagne, bozze, resi, carte, clienti, ingrosso e attività arretrano degli stessi giorni; provato contro una demo aperta per prima, 581 ordini su 582 identici, l'ultimo diverso di un'ora per il cambio dell'ora.
- Prove: pannello 357/357, ponte 10 OK, bundle 11/11, typecheck 0 errori, backend 555/555, ordine minimo dal vivo 12/12; gesti e catture IT/EN alle cinque larghezze senza errori in console. I record delle prove sono stati eliminati; nel registro delle attività restano le loro voci.
- GitHub (sì del titolare a ogni ticket): ramo `feat/riferimento-esterno-t19` (60e5b6a) da `-t18`, commit-foto locale `foto/t19`, T19 [#22](https://github.com/reda10nafil/ishtar-lab/pull/22). Nel ramo: pannello 498/498, ponte 30 OK, consegna 4 OK, nessun dato personale nuovo. Main non toccato, niente unito.

## 2026-12-23 (sera) — Ticket 20: Chat

- Provate a schermo con chat finte, in demo, tutte le voci che stavano solo nel codice: elenco con i non letti, conversazione, risposte rapide sopra il campo, invio, «Riprova» con lo stesso id a server spento, messaggio nuovo mentre si legge più in su, chiudi e riapri, collega e scollega il cliente.
- Scheda del cliente: segmento con la stessa regola e le stesse soglie di Clienti; ultimi ordini con lo stato di preparazione di Ordini, ognuno apre il suo; «Apri profilo» sotto i numeri, visibile senza scorrere. I collegamenti compaiono solo per clienti e ordini che il pannello ha.
- Corretto: un ordine consegnato risultava «In sospeso», perché la scheda mostrava lo stato di Medusa, che nessuno completa.
- Elenco: «Tu: …» quando si aspetta la risposta del cliente; ricerca non più tagliata nella colonna stretta. Telefono: niente bordo di fuoco attorno a tutta la conversazione.
- Codice: `chat/scheda-cliente.mjs` (nuovo), `chat/chat.js`, `chat/chat.css`, `lingua/testi/chat.mjs`; prove `prova-chat.js`, `foto-chat.js`, `foto-chat-riferimento.js`, `chat-finte.js` ampliato. Bundle, backend e database non toccati.
- **Ticket 19, coda:** visto a schermo un codice che parte in futuro («Programmato · Inizio 28 dic», «Scheduled · Starts 28 Dec»); prima era provato solo dai test. `prova-sconti.js` ora lo comprende.
- **Ticket 24, voci nuove:** in «Dati demo» la pagina Chat legge comunque il database vero; «Tu: …» manca nelle chat concluse o riaperte, perché il server non dice di chi è l'ultimo messaggio.
- Prove: pannello 363/363, ponte 10 OK, bundle 11/11, 56 test della chat presenti solo su GitHub; console pulita su 36 pagine a 1440 e 390 nelle due modalità; catture IT/EN alle cinque larghezze affiancate al riferimento. Non provato: invio vero (nessun canale collegato) e una cliente vera (il database non ne ha).
- GitHub (sì del titolare a ogni ticket): ramo `feat/riferimento-esterno-t20` (363dd0f) da `-t19`, commit-foto locale `foto/t20`, T20 [#23](https://github.com/reda10nafil/ishtar-lab/pull/23). Nel ramo: pannello 504/504, ponte 30 OK, consegna 4 OK, nessun dato personale nuovo. Main non toccato, niente unito.

## 2026-12-23 (sera) — Ticket 21: Impostazioni, Aiuto e App

- Negozio: ragione sociale facoltativa, stampata per prima fra i dati del venditore sulle fatture; fuso orario; valuta e regola dell'IVA scritte. Tolto il «20%» fisso, che non era un dato del negozio.
- Team: «Togli» e «Ritira l'invito» con conferma; nei «Dati reali» restano solo i comandi che il server ha. Avvisi: «Chat», salvato per account. Aspetto: «Riduci movimento» segue il dispositivo, e ora ferma anche le animazioni CSS. Dati: ultime otto voci del registro; niente «Ripristina i dati demo» con i «Dati reali», perché avrebbe toccato il database.
- Aiuto: otto argomenti a riquadri, 17 risposte, stato di server e database letto davvero.
- App: consigliata per iniziare, ora dell'ultimo controllo dell'accesso, «Verifica» e «Scollega» dalla scheda.
- Corretto: «Installate / Esplora» nel menu cambiava l'indirizzo ma non la pagina; aprendo App la finestra saltava in fondo, perché la pagina originale nascosta portava in vista la sua scheda; l'attività poteva mettere una voce nuova sotto una vecchia.
- Backend: fonte `chat` negli avvisi, `ragione_sociale` nelle impostazioni del negozio; nessuna migrazione. Backup `backup/20261223-154107` creato e verificato prima; API riavviata.
- Prove: `tools/prove-schermo/esegui.mjs` (nuovo) lancia le prove da riga di comando in un browser nascosto a parte. Pannello 382/382, ponte 10 OK, bundle ok, typecheck 0, backend 558/558, `prova-impostazioni.js` 37/37, console pulita su 36 pagine a 1440 e 390 nelle due modalità, catture IT/EN alle cinque larghezze affiancate al riferimento. Con risposte finte: team, app collegate e avviso di chat nei «Dati reali».
- GitHub (sì del titolare a ogni ticket): ramo `feat/riferimento-esterno-t21` (c7c49e7) da `-t20`, commit-foto locale `foto/t21`, T21 [#24](https://github.com/reda10nafil/ishtar-lab/pull/24). Nel ramo: pannello 523/523, ponte 30 OK, consegna 4 OK, nessun dato personale nuovo. Main non toccato, niente unito.

## 2026-12-23 (sera) — Ticket 23: resi al banco, destinazione del pezzo, recensioni e ricevute

- Resi: all'arrivo si sceglie «Rimetti in vendita» o «Scarta» (`destinazione` nella rotta `ricevi`; senza, come prima). Un reso di una vendita della cassa nasce ricevuto, poi si conferma il rimborso, che dice se ridare i contanti o usare il lettore; la vendita con un reso non si annulla più. Il server dice quanti pezzi si possono rendere (`rendibili`).
- Recensioni: avviso nella campanella finché una recensione aspetta l'approvazione; eliminazione definitiva con conferma. Nel registro restano chi, quando e l'identificativo, mai testo o nome.
- Spese: PDF, JPG, PNG o WebP fino a 10 MB. Il tipo si legge dal contenuto; il file sta in una cartella non pubblica e passa solo dal pannello. In demo resta nel browser.
- **Corretto, c'era già:** le promozioni nascevano senza `is_tax_inclusive`: con l'IVA al 22% un codice del 10% toglieva il 12,2% e la cassa rifiutava ogni vendita scontata. Nel database non c'erano codici: nessuno ne è stato toccato. Provato con prezzi con e senza IVA: giusto alla cassa e nel carrello; resta sbagliata, per un limite di Medusa, una bozza creata con un codice e prezzi senza IVA, che il pannello non sa fare (ticket 24).
- **Corretto, c'era già:** rendendo un pezzo su due uguali si proponeva metà dell'importo giusto; ora il prezzo pagato per pezzo si salva alla creazione del reso.
- **Corretto, c'era già:** «etichetta inviata per email» non era vero; con una finestra sopra una scheda, Esc chiudeva la scheda e lasciava la finestra.
- Codice: backend `ordini/lib/resi-regole.ts` (nuovo), `resi.ts`, `richieste.ts`, `scheda.ts`, `cassa/lib/vendita.ts`, `sconti/promozioni.ts`, `recensioni/[id]`, `avvisi/lib/recensioni.ts`, `spese/lib/ricevute.ts`, `spese/[id]/ricevuta`, migrazione `Migration20261223152348` che aggiunge soltanto; pannello `moduli/azioni-ordine.*`, `ordini.mjs`, `resi-elenco.mjs`, `recensioni.*`, `ricevute.*`, `finanza.js`, `tools/bundle-t23.mjs`.
- Backup `backup/20261223-161242` (prima) e `backup/20261223-165105` (dopo), creati e verificati; API riavviata.
- Prove: pannello 396/396, ponte 11 OK, bundle 11/11, typecheck 0, backend 569/569. Dal vivo: `prova-resi.mjs` su una copia temporanea del database, poi tolta; `prova-recensioni-ricevute.mjs` e `prova-minimo-sconto.mjs` su record creati ed eliminati da loro. A schermo: `prova-resi.js` 28/28 in demo e 30/30 in «Dati reali» (elenco, scheda, board, contanti e carta), `prova-recensioni-ricevute.js` 19/19 e 22/22. Catture IT/EN alle cinque larghezze affiancate al riferimento.
- GitHub (sì del titolare a ogni ticket): ramo `feat/riferimento-esterno-t23` (dff5b32) da `-t21`, commit-foto locale `foto/t23`, T23 [#25](https://github.com/reda10nafil/ishtar-lab/pull/25). Nel ramo: pannello 537/537, ponte 32 OK, consegna 4 OK, nessun dato personale nuovo. Il ponte del ramo ha una struttura diversa: il limite di 15 MB per la ricevuta sta in `instrada`, con una prova sua. Main non toccato, niente unito.

## 2026-12-23 (sera) — Ticket 24: difetti generali

- **Demo separata dai dati veri:** in «Dati demo» nessuna scrittura arriva al server. Le modifiche ai prodotti stanno nel browser, sopra il catalogo letto dal database; la chat non chiede niente. Un test cerca ogni `fetch` che scrive e controlla che il rifiuto venga prima.
- **Corretto, c'era già:** «29,90» letto 29 nei campi in euro (prezzo, tariffe, sconti, buoni, contanti); trattativa all'ingrosso sempre a pezzi × 17 €; pagina bianca passando ai «Dati reali» con una scheda aperta; visitatori per città inventati anche nei «Dati reali»; nuovo cliente con «Brighton» e newsletter già accettata; titolo della pagina con caratteri rovinati.
- Ordini: distinta stampata (niente prezzi), rimborsi e «Resta dopo i rimborsi» sotto il totale, righe senza prodotto col titolo del database. Bozze: «Elimina» funziona nei «Dati reali»; «Salva come bozza» deciso di non farlo.
- «Riordina» propone il doppio del punto di riordino meno la giacenza (prima almeno 24 pezzi). La soglia si scrive su tutte le voci di magazzino del prodotto.
- Messaggi d'errore del server tradotti (circa 340, `lingua/server.mjs`), con un test che li estrae dal backend.
- Tolti: nome del negozio scritto a mano nei bundle, corrieri inglesi, orari dell'assistenza, email mai spedite, suggerimento sbagliato all'accesso, descrizioni di candele nella demo.
- **Comportamento cambiato:** eliminando una spesa si elimina anche il file della ricevuta (nel T23 restava in archivio).
- Backend: `DELETE /admin/ordini/bozze/:id`; `Migration20261223162551` aggiunge `ultima_direzione` alle conversazioni; applicata dopo `backup/20261223-172355`, creato e verificato. API e server del pannello riavviati.
- Prove: pannello 416/416, ponte 11 OK, bundle ok, typecheck 0, backend 570/570. Dal vivo: `prova-resi.mjs` e `prova-resi.mjs bozze-chat` su una copia temporanea del database, poi tolta; `prova-recensioni-ricevute.mjs` su record suoi. A schermo: `prova-difetti-t24.js` 14/14, `prova-demo-isolata.js`, `prova-chat.js`, `giro-console.js` pulito in demo e nei «Dati reali»; catture IT/EN alle cinque larghezze, prima e dopo. Le schermate toccate non hanno un corrispondente nel riferimento: il confronto è con com'erano.
- Non provati: stampa su una stampante vera, chat con un canale vero. Limite noto: bozza con codice e prezzi senza IVA (Medusa 2.22.3), che il pannello non sa creare.
- GitHub (sì del titolare a ogni ticket): ramo `feat/riferimento-esterno-t24` (5229663) da `-t23`, commit-foto locale `foto/t24`, T24 [#26](https://github.com/reda10nafil/ishtar-lab/pull/26). Nel ramo: pannello 557/557, ponte 32 OK, consegna 4 OK, nessun dato personale nuovo. Un test che sta solo nel ramo (`chat-api.test.mjs`) ora si aspetta il messaggio del server tradotto. Main non toccato, niente unito.

## 2026-12-23 (sera) — Piani riallineati e ticket 01: quadratura dei conti

- **Piani:** `backlog.csv` riscritto con prova, cosa manca e da chi dipende per 123 voci; `tools/backlog.py scrivi|verifica|da-fare` rigenera le note. Mappa del lavoro che si fa solo su questo PC in `.scratch/piani-locali/` (dieci ticket). Originali in `backup/piani/`.
- **Prove nuove, su una copia temporanea del database:** `prova-resi.mjs quadratura` (172 controlli) fa passare le risposte delle rotte dai conti veri del pannello e le confronta con query dirette alle tabelle; un secondo processo rilegge tutto come dopo un riavvio. `prova-resi.mjs concorrenza` (17): ultimo pezzo venduto due volte insieme, salvataggi contemporanei, errore a metà salvataggio.
- **Corretto, ordini:** scheda, elenco e tabellone mostravano gli ordini online senza IVA (70,45 € al posto di 84,09 €); dopo un reso lo sconto si rimpiccioliva; il reso mostrava il listino al posto del pagato. Il server manda per ogni riga `pieno` e `pagato`; il conto lo fa `contoOrdine` in centesimi interi.
- **Corretto, cassa:** il totale con sconto si arrotonda una volta sola, come sul server (`moduli/cassa.mjs`, `tools/bundle-p01.mjs`): 2 × 7,35 € col 15% veniva rifiutato. «IVA inclusa» usa l'aliquota del prodotto e non un sesto fisso; se non si conosce, la riga non c'è.
- **Corretto, scorte:** due ordini online confermati insieme prendevano tutti e due l'ultimo pezzo. Lettura e riserva ora stanno sotto lo stesso lucchetto di Medusa (`conLucchettoVoci`).
- **Corretto, soldi:** ricavi per prodotto con sconti e IVA; incassi delle bozze e rimborsi in centesimi interi; il rimborso intero non viene più rifiutato per mezzo centesimo.
- Backend: nessuna migrazione; `GET /admin/cassa` aggiunge `aliquota` a ogni prodotto. Backup `20261223-182318` creato e verificato prima. API riavviata.
- Prove: pannello 422/422, ponte 11 OK, bundle ok, typecheck 0, backend 579/579, `prova-resi.mjs` e `bozze-chat` ancora verdi. A schermo `prova-quadratura.js` 40/40 con le risposte della copia (IT/EN, cinque larghezze), `giro-console.js` pulito in demo e nei «Dati reali».
- Limiti: ordini da carrello creati con i flussi di Mercur, non con le rotte pubbliche; il loro incasso resta con tutti i decimali (VEN-03); prenotazioni scadute nel ticket 03.
- GitHub: ramo `feat/riferimento-esterno-t25`, PR [#27](https://github.com/reda10nafil/ishtar-lab/pull/27) sopra la #26, aperta e non unita.

## 2026-12-23 (notte) — Piani, ticket 02: prove a schermo uniche

- **Lancio unico:** `node tools/prove-schermo/tutte.mjs` esegue 37 prove, legge gli esiti e dice cosa fallisce; `--veloci`, `--elenco`, `--insieme=1`, nomi. Una prova fermata, scaduta, senza esito o senza conteggi non passa mai. Undici prove restano fuori, ognuna con il motivo. File: `tutte`, `elenco`, `verdetto`, `corsie`, `browser` (`.mjs`).
- **Catture:** `catture.mjs` confronta venti viste con quelle accettate (ora ferma, catalogo inventato, rete esterna chiusa) e mostra prima | dopo | punti cambiati. Il riferimento sta in `outputs/`, mai nel repository.
- **Tocco:** `prova-tocco.js`, telefono e tavoletta, 21 pagine. **Catalogo:** `prova-catalogo-gesti.js`, prodotto nuovo, foto, campi e CSV.
- **Corretto nel pannello:** finestre chiuse con Esc che restavano disegnate (`dialog.modal:not([open])`); sedici azioni del registro senza traduzione, ora con un test sull'elenco del server; board dell'ingrosso che non scorreva col dito (`moduli/scorri-board.mjs`, `tools/bundle-p02.mjs`); pulsante delle spese alto 20 px, ora 24; avviso di GSAP in Clienti › Valore senza clienti; «da un import» nelle recensioni.
- **Corrette undici prove vecchie:** `prova-ordini-reali` saltava in silenzio rimborso e resi; le altre erano ferme a testi, misure o regole superate.
- **Trovato e non corretto:** nei «Dati reali», lasciando Collezioni quando non ce n'è nessuna, la console scrive «GSAP target not found». Viene dalla transizione del kit, a schermo non cambia nulla; ticket 07.
- **Connessioni:** il server del pannello ne apre una per ogni file, 134 a ricarica. Quattro prove insieme finivano le 16.384 di Windows e le pagine restavano ferme: le prove pesanti vanno in fila e ogni lancio aspetta che si liberino. Rimedio sul server nel ticket 07.
- Prove: 37/37 a schermo in 29 minuti, pannello 437/437, ponte 11 OK, bundle ok. Backend e dati non toccati.
- Backlog: UX-01 e UX-07 fatte; UX-04 parziale, manca la variante (ticket 08).
- GitHub: ramo `feat/riferimento-esterno-t26`, PR [#28](https://github.com/reda10nafil/ishtar-lab/pull/28) sopra la #27, aperta e non unita.

## 2026-12-24 (notte) — Piani, ticket 03: magazzino nel pannello

- **Movimenti:** Prodotti › Inventario mostra lo storico delle scorte con prima, dopo, differenza, motivo, data e autore; ricerca, variazioni o conteggi, cinquanta per volta. Dalla riga di un articolo si apre il suo.
- **Riserve:** merce da parte per ordine o a mano, «Metti da parte» con scadenza facoltativa (fine della giornata scelta), «Libera», «Libera la scaduta», elenco delle liberate con chi, quando e perché. Il server libera da solo le scadute, con un controllo ogni ora; nessuna durata predefinita.
- **Conteggio:** foglio per SKU senza la quantità del sistema, adatto a un lettore di codici; confronto; approvazione; verbale a schermo e in CSV. La bozza resta nel browser. Se le scorte cambiano mentre si conta non si scrive nulla e quelle righe si ricontano. Nessun azzeramento generale.
- **Corretto:** lo storico perdeva i movimenti oltre gli ultimi 100 di una voce (ora in archivio); mancava il movimento della scorta iniziale; il messaggio quando si mette da parte più del disponibile era quello tecnico.
- **Backend:** modulo `archivio-scorte` (una migrazione che aggiunge una tabella), rotte `POST /admin/magazzino/conteggio` e `POST /admin/magazzino/riserve/scadute`, `jobs/rilascia-riserve.ts`; la logica del conteggio è una sola per amministratore e aziende (`admin/magazzino/lib/conteggio.ts`).
- **Pannello:** `moduli/magazzino.mjs`, `magazzino.js`, `scarica.js`; `finestra` in `board.js` è comune a ordini e magazzino. Bundle non toccati.
- Prove: `prova-resi.mjs magazzino` e `concorrenza` su una copia temporanea; `prova-magazzino.js` in demo e nei «Dati reali» con un server finto; le quattro viste aperte anche con le risposte vere, in sola lettura (82 articoli, 6 movimenti); 39/39 a schermo in 51 minuti (cinque solo al secondo tentativo, da sole: `catture`, `finestre`, `menu-finestre`, `difetti`, `menu`; intanto un altro progetto compilava), pannello 452/452, ponte 11 OK, bundle ok, typecheck 0, backend 601/601. Backup `backup/20261223-230455` prima e `backup/20261224-003505` dopo la migrazione, verificati.
- Limiti: un ordine online non pagato tiene ferma la merce senza scadenza (scelta del titolare); lettore di codici provato come tastiera, non con un apparecchio.
- Visto e non corretto: con memoria e processore occupati da altri progetti le pagine restano ferme anche 30 secondi; il rimedio alle troppe connessioni è nel ticket 07. Sotto carico `catture.mjs` può vedere un numero diverso di visitatori simulati nella Dashboard: è la prova, non il pannello.
- Backlog: INV-01, INV-02 e INV-05 fatte.
- GitHub: ramo `feat/riferimento-esterno-t27`, PR [#29](https://github.com/reda10nafil/ishtar-lab/pull/29) sopra la #28, aperta e non unita.

## 2026-12-24 (pomeriggio) — Piani, ticket 04: dati dimostrativi e campi del catalogo

- **Pubblicazione:** il server rifiuta di pubblicare un prodotto con il segno «dati dimostrativi» finché il prezzo non è confermato: scheda e creazione del pannello, importazione CSV del pannello, azioni in blocco (il prodotto è saltato e indicato), rotte della console e del portale aziende (`api/rotte/dimostrativi.ts` su creazione, modifica, lotto e `confirm`). Il dimostrativo già pubblicato dal titolare (ISH-DEMO-0031) non è stato toccato.
- **Conferma:** nella scheda «Prezzo da confermare» con il pulsante «Conferma prezzo» (o «prezzo e costo»). La conferma porta chi e quando, sta nei metadati dell'offerta (`conferme_importi`, tolta da negozio e aziende) e decade se il prezzo cambia; se intanto qualcuno ha cambiato l'importo non si conferma nulla (412). Il segno «dati dimostrativi» non si toglie, né dalla scheda né da un CSV: resta l'origine del dato.
- **Conti:** prezzo e costo non confermati restano fuori da margini delle analisi (`costiDi`) e degli outfit (`costoNeiConti`), valore del magazzino, riquadro «Valore al costo» dell'Inventario in «Dati reali» («— … 13 da confermare») e costo del venduto in Finanze («—» se nessun costo è noto, cella vuota nel CSV).
- **Campi:** unità, minimo e massimo per i numeri, il tipo «Composizione (%)», controlli per tipo sul server (`ishtar/catalogo/campi.ts` in `controllaCampi`) e nel pannello (`catalogo/campi.mjs`, scheda e importazione CSV) con le stesse frasi, tradotte in inglese. Otto modelli di campi, uno per categoria (`modelli.ts`): marchio, codice a barre, composizione, cura, stagione, condizione, vestibilità e misure in cm con limiti; si aggiungono con un pulsante in Personalizza campi, senza doppioni e senza toccare i campi salvati.
- **Corretto:** un dimostrativo senza costo sarebbe rimasto «da confermare» per sempre; il testo della scheda diceva «non si pubblica» anche per il prodotto già pubblicato, e «prezzo e costo da confermare» quando mancava solo il costo; il margine degli outfit contava i costi non confermati.
- Prove: `prova-resi.mjs dimostrativi` (37 controlli sulla copia temporanea), `magazzino` e `quadratura` di nuovo verdi; `prova-dimostrativi.js` (20 controlli) nuova in `elenco.mjs`; `prova-finanze-conto-reali.js` ora calcola l'atteso con i soli costi confermati; catalogo, Inventario, Panoramica, Analisi e Finanze aperti con le risposte vere, in sola lettura (82 prodotti, tutti da confermare; nessun margine mostrato). 40/40 a schermo (39 nel giro completo di 30 minuti; `finanze-conto` da sola dopo averne aggiornato l'attesa: i prodotti veri sono tutti da confermare, quindi il costo del venduto dice «—»), pannello 459/459, ponte 11 OK, bundle ok, typecheck 0, backend 627/627, copia del database verde (`dimostrativi` 37 controlli, `magazzino`, `quadratura`). Backup `backup/20261224-133553` prima, verificato. Nessuna migrazione.
- Limiti: l'importazione CSV della console Medusa può ancora pubblicare un dimostrativo (ticket 05); gli 82 prezzi si confermano uno alla volta (in blocco col ticket 06); limiti e unità si scelgono solo creando un campo; il dettaglio di un singolo prodotto mostra ancora costo e margine dimostrativi.
- Backlog: CAT-02, CAT-03, CAT-07 e FIN-01 fatte, CAT-06 parziale.
- GitHub: ramo `feat/riferimento-esterno-t28`, PR [#30](https://github.com/reda10nafil/ishtar-lab/pull/30) sopra la #29, aperta e non unita.

## 2026-12-24 (sera) — Piani, ticket 05: importazione ed esportazione

- **Lotti:** ogni importazione CSV del pannello è un lotto sul server (`ishtar/lotti`) con nome, peso, impronta SHA-256, codifica e separatore del file, chi l'ha importato, l'esito di ogni riga e i valori scritti. Lo stesso file ripreso salta le righe già scritte; l'annullamento riporta ai valori di prima solo ciò che nessuno ha cambiato dopo e toglie i prodotti creati rimasti intatti, senza vendite né riserve. Resoconto in CSV senza dati personali.
- **Profili dei fornitori:** `ishtar/profili`, una versione per salvataggio (associazioni, campi, convenzione dei numeri per colonna, separatore, «Aggiorna»); una colonna che il profilo non conosce resta da assegnare.
- **Anteprima:** dice quante schede cambierebbero e mette prima le righe nuove o cambiate.
- **Foto:** rotta `ishtar/foto`, una foto per richiesta in JSON (ponte a 15 MB, solo JSON); tipo e misure dai byte (PNG, JPG, WebP, 10 MB, da 100 a 10.000 pixel per lato, 50 milioni in tutto), nome scelto dal server, nessun doppione, registro `foto_caricata`. «Foto dal computer» abbina per SKU (parola intera), nome o impronta. «Foto senza prodotto» elenca solo le foto del registro non usate da nessuna scheda da più di un giorno e le toglie solo su conferma, dopo un nuovo controllo. Prima le foto andavano dritte in `/admin/uploads`, fino a 25 MB, senza controllo.
- **Esportazione:** CSV e XLSX (`catalogo/esporta.mjs`, `catalogo/xlsx.mjs`, senza librerie) dai valori letti al momento con `POST /admin/ishtar/catalogo/esporta`: campi personalizzati, una riga per variante («Variante di»), costi solo con i permessi sui margini, celle che iniziano con `=`, `+`, `-`, `@` con l'apice. Il file esportato si reimporta senza differenze.
- **CAT-06:** l'import CSV della console Medusa (`/admin/products/imports` e la vecchia `/admin/products/import`) si ferma alla conferma se creerebbe o pubblicherebbe un dimostrativo non verificato.
- **Backend:** modulo `importazioni` (lotto, riga, profilo, foto caricata) con una migrazione, `Migration20261224155331`; rotte `ishtar/lotti`, `ishtar/profili`, `ishtar/foto`, `ishtar/foto/orfane`, `ishtar/catalogo/esporta`. Ponte: quattro gruppi in più.
- Prove: `prova-resi.mjs importa-console`, `lotti`, `foto` (archivio ripulito alla fine) ed `esporta` sulla copia temporanea; prova a schermo `catalogo` allargata; nuova `importa-esporta-reale` con il server vero in sola lettura (82 righe esportate e reimportate fino all'anteprima: 0 nuovi, 0 campi nuovi, 0 con modifiche); guardia della console provata anche sul server vero con un id inesistente (nel Registro restano i due tentativi respinti, dopo il backup `20261224-180040`); export completo sugli 82 prodotti veri, riletti senza la scheda di partenza (246 valori personalizzati e 83 foto uguali); XLSX aperto in Excel. 41/41 a schermo (40 nel giro completo di 63 minuti; `tocco` da sola subito dopo: col carico la board di Ingrosso non finiva di scorrere; dieci passate solo al secondo tentativo, da sole: pagine ferme per il carico, come nei ticket 03 e 04), pannello 482/482, ponte 12 OK, bundle ok, typecheck 0, backend 648/648, backlog ok; `dimostrativi` 37 controlli sulla copia.
- Limiti: le varianti in più escono nel file ma il server le rifiuta al reimport (ticket 08); in «Dati demo» la finestra non si apre; al massimo 10.000 prodotti per esportazione.
- Backlog: CAT-06, IMP-02, IMP-03, IMP-04, IMP-05, IMP-06, IMP-09 e IMP-10 fatte.
- GitHub: ramo `feat/riferimento-esterno-t29`, PR [#31](https://github.com/reda10nafil/ishtar-lab/pull/31) sopra la #30, aperta e non unita.

## 2026-12-25 (mattina) — Piani, ticket 06: modifiche in blocco con anteprima e storico

- **Selezione:** spunte nella vista a elenco del catalogo, una per riga e una in testa per tutti i prodotti mostrati (casella del kit); tessere scelte segnate nella vista a riquadri; barra dei prodotti scelti con quanti sono e quanti non si vedono con i filtri. La scelta è condivisa fra catalogo e finestra (`moduli/selezione.mjs`) e si svuota a lavoro finito. Nuovo filtro di stato «Prezzi da confermare», solo quando ce ne sono. Bundle `products` con `tools/bundle-p06.mjs`.
- **«Modifica in blocco»** (`catalogo/blocco.js`, logica in `catalogo/blocco.mjs`): stato, prezzo (nuovo valore, aumento o sconto in percentuale, ai centesimi) o attributo valido per tutti i prodotti scelti, anche personalizzato, con i controlli del campo; fino a 1000 prodotti. Anteprima di tutte le righe con prima, dopo, chi resta com'è e perché, avvisi (con un prezzo nuovo la conferma di un dimostrativo decade). Poi un prodotto alla volta con il valore di partenza: 412 se cambiato altrove, le altre righe vanno avanti; avanzamento, «Interrompi dopo il prodotto corrente»; con errori la finestra resta con l'elenco e «Scarica esito».
- **Conferma dei prezzi dimostrativi in blocco:** «Conferma prezzi (n)» nella barra; prezzo e, solo dove è da confermare, costo; con chi e quando, come il pulsante della scheda.
- **Storico:** sezione «Modifiche in blocco» in «Importa ed esporta» con azione, esito, resoconto e annullamento: torna ai valori di prima solo ciò che nessuno ha cambiato dopo; una conferma si ritira solo se è ancora quella del lotto e il prodotto non è stato pubblicato dopo (altrimenti resta, con il motivo).
- **Backend:** colonna `origine` dei lotti (`csv` o `blocco`), migrazione `Migration20261225041409`; `POST ishtar/lotti` con `tipo: "blocco"` (id dell'operazione, righe, azione: la stessa operazione ritrova il suo lotto, una conclusa non si riapre) e `GET ?tipo=blocco`; la conferma di `catalogo` accetta il riferimento al lotto e registra le conferme di prima e di dopo; nel resoconto i costi confermati restano nascosti a chi non vede i margini. Ponte invariato.
- Prove: `prova-resi.mjs blocco` sulla copia (24 controlli), `regole.unit.spec.ts` dei lotti, `catalogo-blocco.test.mjs`, `moduli-prodotti.test.mjs`; a schermo `blocco` (catalogo e lotti finti nel browser) e `blocco-reale` (catalogo vero in sola lettura: 82 prezzi da confermare nell'anteprima, nessuna richiesta non GET). schermo 43/43 (giro completo di 50 minuti col PC occupato da altri progetti: 35 verdi insieme, 7 verdi da sole; `menu-finestre` verde da sola dopo tre scadenze per il carico), pannello 493/493, ponte 12 OK, bundle ok, typecheck 0, backend 652/652, backlog ok. Backup `backup/20261225-050757` prima e `backup/20261225-051633` dopo la migrazione, verificati.
- Limiti: spunte solo nella vista a elenco e non sotto i 760 px; 1000 prodotti per volta; servono i permessi su prodotti, magazzino e margini; in «Dati demo» la finestra non si apre; collezioni in blocco solo nella console del server.
- Backlog: CAT-05 fatta.
- GitHub: ramo `feat/riferimento-esterno-t30`, PR [#32](https://github.com/reda10nafil/ishtar-lab/pull/32) sopra la #31, aperta e non unita.

## 2026-12-25 (mattina) — Mappa dei componenti e «Architettura e dati» aggiornate

- **Mappa visiva** (`piani di implementazione/00 Quadro generale/Mappa architettura.canvas`, ferma al 7/11): riscritta con 15 riquadri e 10 frecce, porte, ruoli e stato vero di ogni parte. Colori: viola si vede nel browser, verde attivo e provato sul PC, arancio dati dimostrativi, azzurro sicurezza e continuità, giallo pronto ma non collegato, rosso assente, grigio presente ma spento. La vecchia mappa diceva ancora che il ponte serviva solo catalogo e foto e non mostrava archivio file, Mailpit, connettori, avvio e backup.
- **`Architettura e dati.md`**: schema «Componenti attuali» rifatto; ponte (rotte fisse più 25 gruppi `/api/m/…`, 115 rotte, accesso come proprietario, modalità decisa nel browser); cartelle aggiunte (`moduli/`, `chat/`, `connettori/`, `lingua/`, `tools/`, `chat-sito`, `backup/`); dove stanno i dati (ordini, clienti e gli altri moduli ora nel database, non nel browser); porte e servizi spenti; i conflitti fra salvataggi risultano gestiti (412).
- **Come:** fatti raccolti in sola lettura dal codice e dai servizi accesi, con sei letture parallele; l'unico disaccordo (cache Redis di Mercur) chiarito leggendo `with-mercur.js`. Testo dei riquadri misurato in un'anteprima con Chromium nascosto: nessuno trabocca. JSON valido, fine riga CRLF. Nessun codice, dato o servizio cambiato.
- **Da verificare, non toccati:** `backend/README.md` riga 36 dice ancora che ordini e clienti stanno nel browser; dal codice, il ponte non rinnova l'accesso quando il server dei dati risponde 401 e, con più di 8 parametri nella query, chiude la connessione senza risposta invece di rispondere 400 (non provato); sullo stesso Postgres resta `ishtar_lab_redx_prima_ripristino`, la copia lasciata da `tools/ripristina_sicuro.py`.

## 2026-12-25 (pomeriggio) — Piani, ticket 07, prima parte: avvisi, versioni e stato dei servizi

- **Server del pannello e ponte:** HTTP/1.1 con connessioni tenute aperte (`avvia_pannello.py`, `rispondi` in `catalog_bridge.py`), test `verifiche/test_server_pannello.py` (5). Nel kit una guardia per GSAP e la coda vuota della Dashboard con l'ora (`tools/bundle-p07.mjs`, test `bundle-p07.test.mjs`); `catture.mjs` ignora i timer ripetuti, così due giri di fila danno le stesse catture.
- **UX-03, salvataggi:** il motore dei moduli (`moduli/motore.mjs`, `moduli/moduli.js`) distingue rete assente, conflitto e salvataggio parziale, rimette nei campi i valori non salvati, riprova con attese crescenti, dice quando i dati sono stati letti e chiede conferma prima di chiudere la scheda con salvataggi in corso. Prova a schermo `rete-assente`.
- **ANA-05, fonte e ora dei numeri:** in Dashboard e Analisi una riga dice da dove vengono i dati e l'ora dell'ultima lettura riuscita, che non avanza se una lettura fallisce; in «Dati demo» dice «Dati demo del browser» (`moduli/letture.mjs`, `moduli/aggiornato.js`). Manca l'elenco scritto di ogni riquadro.
- **OPS-05, registro attività:** ogni voce non riuscita ha il riferimento (numero d'ordine o SKU, mai l'id interno) e il rimedio (`src/modules/permessi/riferimenti.ts`, rotta `admin/registro`; `moduli/attivita.mjs`), in Impostazioni › Dati e nella Dashboard.
- **OPS-10, stato del server:** rotta `admin/impostazioni/salute` (database, archivio file, code, spazio su disco del PC; al massimo 2,5 s per controllo, motivi scritti senza messaggi di sistema), soglie salvate nel negozio, avviso nella campanella con il permesso e l'interruttore di ogni account. Nel pannello il riquadro «Stato del server» in Impostazioni › Dati e le pillole in Aiuto (`moduli/salute.mjs`, `moduli/salute.js`). Il ponte legge l'elenco delle rotte una volta sola: una rotta nuova chiede il suo riavvio. Destinatari: solo la campanella, email e Telegram non sono collegati.
- **OPS-07, servizi Docker:** Redis 7.4.11 e Mailpit v1.31.6 fissati per impronta in `backend/infra/compose.yaml` (impronte trovate nel registro il 25/12). Prima una prova separata (`backend/infra/prova-immagini.mjs`: progetto, volumi e rete propri, tolti alla fine; 16/16), poi un backup verificato e il riavvio con le stesse immagini e gli stessi volumi: conteggi del database uguali prima e dopo. Postgres resta sull'etichetta `17-alpine` con il motivo scritto: l'immagine in uso (17.11 del 17/09) non è più nel registro e nessuna build pubblica della 17.11 ha gli stessi strati. Inventario: `tools/inventario-componenti.mjs scrivi|verifica|registro` scrive `INVENTARIO-COMPONENTI.json` e `.md` (1780 pacchetti dai due lockfile con versione e licenza dichiarata, 22 da guardare; 4 immagini; librerie del pannello; programmi del PC), test `inventario-componenti.test.mjs` (6). Procedura di aggiornamento e ritorno indietro in `backend/infra/AGGIORNARE-I-SERVIZI.md`; `frontend/legal/AVVISI-COMPONENTI.txt` rimanda all'inventario.
- **UX-08, versione e crediti:** versione dell'app da una fonte sola, `frontend/ishtar-lab/versione.mjs` (anno.mese.giorno dell'ultimo titolo datato di questo file; `verifiche/versione.test.mjs` fallisce se non è aggiornata). Finestra «Licenza» (collegamento in fondo al menu) con crediti distinti, «Avvisi dei componenti», «Guida: Aiuto» e versione; testi inglesi nel dizionario.
- Verifiche: pannello 521/521, backend 662/662, typecheck 0, copia del database `salute` 28/28, schermo `salute` 14/14 con le risposte vere del server (scritture fermate), `rete-assente` e `lingua-reale` verdi, catture 20/20 due volte dopo `--accetta dashboard-1440` (righe di ANA-05 guardate), `--veloci` 4/4, bundle ok. Backup `backup/20261225-135135` e `backup/20261225-142926`, verificati.
- Da fare nella seconda parte: UX-06 (fuso del negozio), ANA-01 (definizioni degli indicatori), elenco dei riquadri di ANA-05, UX-05 (accessibilità), prova a schermo della finestra «Licenza», giro completo, backlog, documenti e PR prevista #33.

## 2026-12-26 (notte) — Piani, ticket 07, seconda parte: fuso del negozio

- **UX-06, pannello:** giorni, settimane e mesi si contano nel fuso di Impostazioni › Negozio (predefinito Europe/Rome), non in quello del computer. Calendario in `frontend/ishtar-lab/moduli/fuso.mjs` (parti di un istante, istante di una data con il cambio dell'ora, inizio del giorno e del mese, lunedì, chiavi di giorno e mese). `index.html` mette il fuso prima del primo disegno, da quello salvato per «Dati reali» o «Dati demo»; se le Impostazioni del negozio ne hanno un altro, `moduli/moduli.js` lo salva e riapre la pagina una volta (mai due riaperture in 10 s, mai con salvataggi del catalogo in attesa). Convertiti `lingua/lingua.mjs` (date e ore), vendite, analisi, demo, fatture, finanza, magazzino, obiettivo, offerte, recensioni, spese, chat, connettori ed esportazione del catalogo; nel kit e nei bundle analytics, channels, products, home e orders (giorno nel nome del CSV esportato, prima era quello UTC) con coppie in `tools/bundle-p07.mjs`. Nota del fuso in Impostazioni: la pagina si riapre quando cambia.
- **UX-06, server dei dati:** `analisi/lib/periodi.ts` calcola l'istante di una data col cambio dell'ora giusto anche a ovest di UTC (prima sbagliava nei buchi, per esempio a Santiago) e ha `inizioGiornoNelFuso` e `inizioMeseNelFuso`; li usano l'incasso di oggi (`cassa/route.ts`), il «rimborsato questo mese» dei resi (`ordini/lib/resi.ts`) e le date delle tabelle esportate (`impostazioni/esporta/tabelle.ts`). Non ancora attivo (entra in uso al riavvio dell'API) e non provato rotta per rotta: le prove delle tre rotte e della riapertura della pagina quando il fuso cambia passano alla terza parte.
- **Prove:** tabella di casi in comune fra pannello e server (`analisi/lib/__tests__/fuso-casi.json`: Roma, New York, Santiago, Kolkata, Kathmandu, Lord Howe, Kiritimati, Pago Pago, Tokyo, cambi dell'ora); `verifiche/fuso.test.mjs` e `verifiche/fuso-pannello.test.mjs` col processo a Kiritimati e il negozio a New York, più un controllo statico: fuori da `fuso.mjs` nessun conto con l'ora del computer né giorno preso dalla data UTC (eccezioni scritte: l'ora dei file nello zip di `catalogo/xlsx.mjs`, la somma di giorni delle fatture, l'id del conteggio di magazzino). Prova a schermo `fuso` (`tools/prove-schermo/prova-fuso.js`, dati reali in sola lettura): quattro browser a Kiritimati e Los Angeles con il negozio a New York e a Roma danno gli stessi testi e lo stesso incasso di oggi.
- Verifiche: pannello 536/536, backend 702/702 (anche il test dei periodi col processo a Kiritimati), typecheck 0, ponte 17/17, bundle ok, schermo `fuso` verde, `--veloci` 4/4 con le catture 20/20 senza accettarne di nuove (`tocco` passata da sola, in compagnia era caduta col PC occupato da prove di altri progetti). Backup `backup/20261226-021858`, verificato.
- Il titolare ha risposto alla domanda della prima parte: Postgres passa a una build pubblica 17.x (con backup e prova). Restano, nella terza parte: quel cambio con il riavvio dell'API, ANA-01, l'elenco dei riquadri di ANA-05, UX-05, la prova a schermo della finestra «Licenza», il giro completo, backlog, documenti e PR prevista #33.

## 2026-12-26 (mattina) — Piani, ticket 07, terza parte: Postgres 17.12, prove del fuso, indicatori ed elenco dei riquadri
- **OPS-07, Postgres su build pubblica:** `postgres:17.12-alpine3.24`, fissato per impronta in `backend/infra/compose.yaml` (stessa famiglia Alpine, così l'ordinamento del testo non cambia). Prima un backup verificato (`backup/20261226-065331`), poi una prova separata sui dati veri ripristinati: `backend/infra/prova-immagini.mjs` ha l'opzione `--dati` (tabelle e righe uguali al backup, prodotti, versioni e impronta dell'ordinamento, nessun «version mismatch»), 23/23. Cambio vero in due tempi con lo stesso volume: 266 tabelle e 5.798 righe uguali, impronta dell'ordinamento uguale, API riavviata con `runtime.mjs` (pronta dopo 197 s, oltre il limite di attesa di 180: avviso in `AGGIORNARE-I-SERVIZI.md`). Inventario rigenerato, nessuna eccezione rimasta in `tools/inventario-componenti.mjs`.
- **UX-06, prove che mancavano:** rotte cassa, resi ed esportazione lette dal ponte; su una copia del database col negozio a Kiritimati (`node backend/infra/prova-resi.mjs fuso`, script `prova-fuso.ts`) l'incasso di oggi, il rimborsato del mese e la data dell'esportazione seguono il giorno del negozio, 7/7 (il limite di tempo di `prova-resi.mjs` per questo caso è salito a 300 s e una prova fermata per tempo ora lo dice). Prova a schermo nuova `fuso-riapertura`: in demo una sola riapertura; con i dati reali e il salvataggio rifiutato nessuna riapertura, niente scritto nel browser, conferma all'uscita solo mentre salva.
- **Difetto corretto (UX-03):** dopo un salvataggio rifiutato il modulo di Impostazioni › Negozio mostrava ancora il valore non salvato: ora riprende i valori del database quando cambiano (`settings-FLOWvINR.js` in `tools/bundle-p07.mjs`, `salvatiNegozio()` in `moduli/impostazioni.mjs`).
- **ANA-01, come si contano i numeri:** `moduli/indicatori.mjs` scrive per ricavi, ordini, valore medio, conversione e margine dove si vedono, formula, fonte, valuta, fuso, esclusioni e aggiornamento; `verifiche/moduli-indicatori.test.mjs` rifà ogni definizione su un negozio d'esempio e la confronta con `vendite.mjs` e `finanza.mjs`. In Aiuto, sotto le domande frequenti, la scheda «Come si contano i numeri» (`moduli/aiuto.js`, coppie per `help-CflCBVmm.js`), anche in inglese. Prova a schermo nuova `licenza-indicatori`: finestra «Licenza» (versione uguale a `VERSIONE`, avvisi e licenza completa raggiungibili, la guida porta ad Aiuto) e la scheda, aperta anche con la tastiera.
- **ANA-05, elenco dei riquadri:** `tools/prove-schermo/censimento-riquadri.js` elenca dalle 36 pagine vere, in demo e coi dati reali, i riquadri con e senza la riga di fonte e ora; l'elenco, coi motivi, è in `piani di implementazione/02 Roadmap/Da dove arrivano i dati.md`. La riga c'è in Dashboard (riquadri grandi) e Analisi; manca negli altri riquadri con numeri: ANA-05 resta parziale.
- Seguito: con i dati reali il kit mostra «Dati del negozio salvati» prima della risposta del server; poi arriva il «Non salvato» del motore.
- Verifiche: pannello 549/549, ponte 17/17, bundle ok, schermo `fuso`, `fuso-riapertura`, `dashboard`, `salute` e `licenza-indicatori` verdi, `--veloci` 4/4. Restano, nella quarta parte: UX-05, il giro completo, i test del backend, backlog, documenti e PR prevista #33.

## 2026-12-26 (giorno) — Piani, ticket 07, quarta parte: tastiera, contrasto e chiusura
- **UX-05, tastiera:** `frontend/ishtar-lab/moduli/finestre.js` (`installaTastiera`, chiamata una volta da `moduli.js`; conti puri in `finestre.mjs` con `verifiche/moduli-finestre.test.mjs`): il Tab gira dentro le finestre del bundle (scheda, finestra, ricerca) e ne esce solo chiudendole; una finestra chiusa senza Esc rende il fuoco a chi l'aveva prima, anche se aperta da dentro una scheda; i pulsanti dei menu dicono aperto o chiuso (`aria-expanded`) ed Esc rimette il fuoco sul pulsante; i campi con un errore hanno `aria-invalid` e il messaggio come descrizione; «Vai al contenuto» porta il fuoco nel contenuto senza cambiare pagina (prima apriva la Dashboard); l'elenco dei risultati della ricerca ha un nome; «Sposta l'ordine» e «Azioni del reso» dichiarano il menu. `moduli.css`: solo `[data-il-salto]:focus { outline: none; }`, perché il contenuto col fuoco non si incornici. Testo nuovo in `lingua/testi/moduli-board.mjs`.
- **Prova `tastiera`** (`tools/prove-schermo/prova-tastiera.js`, 26/26): i flussi principali solo coi tasti, errori e stati letti dall'albero di accessibilità di Chromium (CDP), anello del fuoco misurato in 393 fermate nelle finestre e in cinque pagine nei due temi.
- **Prova `contrasto`** (`tools/prove-schermo/contrasto.mjs`, conti in `contrasto-conti.mjs`, test in `verifiche/contrasto-conti.test.mjs`): contrasto AA misurato sui punti dello schermo in 36 pagine e 8 finestre nei due temi, anche per il testo trasparente, sfumato o tagliato coi puntini; regola CSS di ogni colore sotto soglia; albero di accessibilità di ogni vista, con tutti i controlli col nome. Le 64 regole originali sotto soglia sono in `tools/prove-schermo/accessibilita-noti.mjs` e, per il titolare, in `piani di implementazione/02 Roadmap/Accessibilità - colori sotto soglia.md`: correggerle cambia l'aspetto, decide lui.
- **Misura del contrasto corretta** (`contrasto-conti.mjs`, test nuovo in `verifiche/contrasto-conti.test.mjs`): dai punti decideva la colonna di 24 px peggiore, anche quando aveva solo il bordo sfumato di una lettera tagliata. «Nessun ordine da 120 giorni» nelle automazioni spente risultava 1,16 nel chiaro e 2,11 nello scuro, con le lettere a 6,7-6,9. Ora una colonna con meno di un quarto dei punti della mediana non decide: regole sotto soglia 64 (la regola `body` dello scuro è sparita), 139 testi, nessuna regola nuova.
- **Prova `suoni` indipendente dai tempi del PC** (`tools/prove-schermo/prova-suoni.js`, attese in `elenco.mjs`): la coppia di clic ravvicinati si conta da sola. Nel giro completo cadeva anche da sola: con il PC carico fra il clic sulla scheda e la coppia passavano più di 70 ms e la coppia suonava una volta, come deve. Non dipendeva dalla tastiera nuova (una caduta su tre con e senza `installaTastiera`); il costo di `installaTastiera` misurato è al massimo 11 ms in tutto il caricamento degli ordini, nulla a pagina ferma.
- **Test del server del pannello** (`verifiche/test_server_pannello.py`): validi anche nel ramo GitHub, dove il ponte risponde agli errori in JSON: errore 412 confrontato come JSON, corpo da 50 MB sopra ogni limite, rimando da `localhost` con lunghezza 0 e connessione che resta aperta (provato solo nel ramo, che ha il rimando).
- **Pacchetto di consegna** (`tools/prepara-consegna.py`): entrano `INVENTARIO-COMPONENTI.md` e `.json`, a cui rimandano la finestra «Licenza» e `AVVISI-COMPONENTI.txt`.
- Chiusura del ticket 07: backlog con gli stati veri (fatte UX-06, OPS-05, OPS-07, ANA-01; parziali col motivo UX-03, UX-05, UX-08, OPS-10, ANA-05), issue, mappa, «Stato delle funzioni», LEGGIMI delle prove.
- Verifiche: pannello 562/562; ponte e server del pannello 18 test (1 saltato: il rimando da `localhost` c'è solo nel ramo GitHub); bundle ok; backlog ok (123 voci: 30 fatte, 38 parziali, 55 da fare); backend 702/702 (66 suite), typecheck 0; `contrasto` verde (88 viste, 11.797 testi, 64 regole note, nessuna nuova); tastiera 26/26 in «Dati demo» e 19/24 coi dati reali e le scritture fermate (le cinque cadute cercano dati demo o scrivono); `suoni` 3/3 dopo la correzione. Giro completo prima delle correzioni di chiusura: 49/50 (`suoni`); giro completo finale (14:50-15:29, dopo l'attesa del PC libero): 49/50 insieme; `lingua-reale` verde da sola (in compagnia un avviso GSAP sugli ordini); `menu-finestre` scaduta anche da sola a fine giro (aspetta 20 s il riquadro «Ultimi ordini» coi dati reali; causa non verificata), poi verde da sola (63 s).
- GitHub: ramo `feat/riferimento-esterno-t31`, PR [#33](https://github.com/reda10nafil/ishtar-lab/pull/33) sopra la #32, aperta e non unita; incompleta: nel ramo il kit del pannello è ancora quello del ticket 08 (contiene un indirizzo email e non si copia da shell), senza le 16 modifiche del ticket 07 (guardia dell'animazione d'uscita, giorni e ore nel fuso del negozio), quindi lì il pannello passa 702 test su 704. Lo porta nel ramo il titolare, se vuole.

## 2026-12-26 (sera) — Mappa «salvataggi e app desktop», senza codice
- Richiesta del titolare del 26/12 (tutto resta salvato; app desktop in Rust veloce, con i dati sul PC e aggiornamenti in background) mappata in `.scratch/salvataggi-desktop/`: `map.md` con i fatti letti nel codice, le decisioni del consulente su delega del titolare, la nebbia con le domande, e sei ticket in `issues/` (S01 casi provati e «salvato» solo dopo il server, S02 modifiche in attesa conservate sul PC, S03 chiave d'operazione, S04 apertura con gli ultimi dati e l'ora, S05 ordini e resi in sottofondo, S06 guscio desktop Tauri 2, bloccato dal sì del titolare ai pacchetti Rust).
- Fatti trovati: il «Dati del negozio salvati» anticipato nasce nel bundle delle Impostazioni, non nel kit; il motore dei moduli non rimanda le scritture fallite e la modifica non resta da nessuna parte; le code stanno solo in memoria; in sottofondo arriva solo la chat; le 30 copie del browser in `backup/browser` sono tutte del giro di prove del 26/12 (le copie di prima sono uscite: causa da provare in S01).
- Ordine (consulente): S01, S02, ticket 10, S03, S04, S05, S06, 08, 09; registrato nella mappa dei piani (sezione «Ordine»), nella issue 10, in `PROJECT.md` e nel vault.
- Verifiche: solo lettura di codice e file, nessun test lanciato (nessun codice cambiato); Rust 1.96.0 e tauri-cli 2.11.4 presenti; documentazione di Tauri 2 verificata con Context7.

## 2026-12-26 (sera, più tardi) — Salvataggi, S01a: casi provati e copie del browser
- S01 della mappa «salvataggi e app desktop» diviso dal consulente su delega del titolare: S01a (casi e copia del browser) qui, S01b (frasi di successo dette prima della risposta del server, nei bundle) dopo. UX-03 resta parziale fino a S01b.
- **Prova `salvataggi`** (`tools/prove-schermo/prova-salvataggi.js`, nel lancio unico): coi dati veri in sola lettura e un server finto dei clienti con stato, misura che cosa si perde oggi caso per caso, con l'esito ricavato dai fatti (scritture arrivate, valore dopo la riapertura, avvisi del pannello, conferma del browser). Oggi: chiusura nei 300 ms prima dell'invio, chiusura mentre salva col server che rifiuta e coda del catalogo col server fermo persi dopo la sola conferma del browser; 502 e 504 persi con l'avviso «Non salvato»; chiusura senza conferma (come un crash) con una modifica in coda persa in silenzio, nel motore e nel catalogo; risposta persa dopo la scrittura dichiarata «Non salvato» col valore già nel database; due finestre sullo stesso campo: vince l'ultima scrittura, senza avviso (domanda per il consulente), su campi diversi restano tutti e due (provato col server finto; il server dei dati, letto nel codice, lascia com'erano i campi assenti dal corpo). Le attese di oggi sono segnate «(da S02)» o «(da S03)»: le cambia il ticket che corregge il caso. Esiti nella issue 01 della mappa e nella LEGGIMI delle prove.
- **Copia dei dati del browser** (OPS-02 ricontrollata): le 30 copie di `backup/browser` erano tutte del giro di prove delle 15:00, perché ogni profilo vuoto delle prove a schermo faceva la sua «copia del giorno». Ora i browser guidati da un programma non la mandano (`moduli.js`, `avvia()`: `navigator.webdriver`; il pulsante resta) e il ponte tiene le ultime 30 copie più l'ultima di ognuno degli ultimi 30 giorni (`da_tenere` in `catalog_bridge.py`, `verifiche/test_ponte_copie.py`); vale dal prossimo avvio del pannello. La prova controlla anche che in «Dati reali» la pagina dei dati non offra «Ripristina i dati demo».
- Verifiche: pannello 562/562; ponte e server del pannello 24 test (1 saltato: il rimando da `localhost` c'è solo nel ramo GitHub); bundle ok; backlog ok (123 voci: 30 fatte, 38 parziali, 55 da fare); versione 2/2; prova `salvataggi` da sola in 68 s (10 scritture arrivate al server finto, nessuna tentata verso il server dei dati vero); `salvataggi`, `fuso` e `fuso-riapertura` verdi nel lancio unico (le ultime due perché la guardia della copia le tocca); giro veloce 4/4 (`tocco` passata da sola: in compagnia era caduta mentre giravano anche i test del ponte); giro completo 51/51 in 25 minuti, `salvataggi` compresa insieme alle altre. Il browser integrato dell'app non si dichiara automatizzato (`navigator.webdriver` falso): la copia del giorno del titolare parte anche lì.
