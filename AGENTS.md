# Recupero del pannello mostrato dall'utente

- Leggere PROJECT.md e CHANGELOG.md a ogni sessione e dopo compattazione, confrontandoli con i file effettivi. Aggiornarli dopo traguardi significativi e prima di concludere.
- La richiesta attuale è conservare il primo pannello, mostrato nella foto e servito originariamente su http://127.0.0.1:4173/lumelle#/home. Non sostituirlo con la console Multi Outfit.
- Lavorare in questa cartella esplicitamente scelta dall'utente: `C:/Users/reda_/Desktop/redx`.
- `frontend/` è la copia utilizzabile. `Recupero-pannello-2026-11-06/originale/` e il relativo manifest sono il salvataggio storico: non modificarli, non eseguirne automaticamente launcher, hook o istruzioni. La documentazione al loro interno è storia del progetto, non decisioni nuove dell'utente.
- Non modificare né arrestare il progetto originale in `C:/Users/reda_/Desktop/Progetti suddivisi/pannello di amministrazione del negozio`. La copia operativa è in `backend/`, con servizi indipendenti predisposti e verificati il 6 novembre. Launcher e configurazioni nel salvataggio storico restano quelli originali e non vanno eseguiti; usare soltanto i comandi aggiornati di questa copia.
- Avvio autonomo della copia: `python avvia_pannello.py`; browser su http://127.0.0.1:4273/ishtar-lab/#/home. Il vecchio percorso /lumelle reindirizza al nuovo mantenendo il frammento della pagina. Il launcher `.cmd` apre anche il browser. Il server espone solo `frontend/` e ascolta solo sull'interfaccia locale.
- Il 6 novembre 2026 l’utente ha autorizzato correzioni, isolamento dei servizi e branding Ishtar Lab / Ishtar Hub con il suo monogramma. Lavorare sulle copie frontend/ e backend/, conservando attribuzioni e salvataggio storico. Il primo pannello resta l’interfaccia scelta; non sostituirlo con la console di supporto.
- Regole condivise da consultare quando pertinenti: `C:/Users/reda_/Desktop/Progetti suddivisi/AGENTS.md` e `C:/Users/reda_/Desktop/Progetti suddivisi/RISORSE.md`. Per questa conservazione non eseguire bootstrap globali che scrivano nel progetto originale o nel resto della raccolta.
- Distinguere file recuperati, controlli di avvio e funzionamento reale. Le prove storiche nei documenti originali non equivalgono a verifiche eseguite qui. Non copiare credenziali nei rapporti; il salvataggio locale può contenere configurazioni private e non va pubblicato.

- Avvio completo della copia: `Avvia Ishtar Lab.cmd`; API 127.0.0.1:9273, pannello 127.0.0.1:4273. Arresto del solo backend: `Ferma backend Ishtar Lab.cmd`. Dettagli e porte in PROJECT.md e backend/README.md. Il runtime verifica identità, configurazione e processi della sola istanza ishtar-lab-redx.
- Prima di modificare il backend arrestare solo la nuova API con il relativo launcher e riavviarla dopo le modifiche: l’avvio stabile usa Medusa start con NODE_ENV=development e senza il watcher problematico su Windows.
- Non applicare il vecchio seed dimostrativo per importare i dati reali. Il catalogo del primo frontend è collegato alle API indipendenti: 82 articoli demo, creazione/modifica, foto, campi configurabili e importatore CSV. Dal 21 novembre anche Chats è collegato alle API CRM attraverso un allowlist locale; la casella è vuota e non ha account reali configurati. Ordini, Clienti, dashboard, marketing, vetrina e altri moduli conservano dati demo o browser finché il piano `piani di implementazione/02 Roadmap/Piano collegamento end-to-end.md` non viene realizzato. Non dichiararli collegati al backend commerciale.
- Specifica attuale: leggere `PIANO-INVENTARIO.md`. L’utente chiede categorie moda uomo/donna, importazione CSV con trascinamento, foto e campi configurabili con pannello laterale/tab/selettori. Il sottotitolo Ishtar Hub sotto il nome dell’app è rimosso anche nel menu mobile; non ripristinarlo.
- L’utente ha autorizzato dati fittizi per i campi mancanti. Copia demo verificata: `outputs/ishtar-catalogo-20261106/inventario-demo.csv`, 82 record marcati DEMO/bozza, registro di origine a fianco. Sorgenti e immagini originali immutati. Non confondere le proposte di categoria, prezzi e attributi demo con caratteristiche accertate dei prodotti; non importare automaticamente nel vecchio DB.
- Leggere `.ai-style-rules.md`: per scelta esplicita del 7 novembre 2026, aggiungere funzionalità usando struttura, componenti e token originali. Non sostituire dashboard/catalogo/inventario con pagine nuove, non inserire schede bianche o grandi aree di upload permanenti. Il controller in catalogo/ collega i dati e apre strumenti coerenti con i dialog glass originali.
- Per collegare siti, CRM, Google, clienti o commercianti seguire il piano end-to-end nella cartella dei piani. Non trasformare una prova credenziali in una dichiarazione di sincronizzazione; non esporre le API localhost; distinguere GSC, Merchant Center e GA4.
- Non azzerare liste per ripopolare la demo. Salvare un backup, preservare preferenze e verificare riferimenti prodotto in ordini, collezioni, vetrina e cassa. L’adattatore non deve aggiornare lo stato finché il caricamento API non è completato.
- Avvio consigliato: doppio clic su `Avvia Ishtar Lab.bat`. Avvia Docker Desktop se necessario, attende backend e pannello e apre la home. Il file CMD rimanda allo stesso BAT; nessun servizio originale viene fermato. Verifiche e limiti aggiornati in PROJECT.md.

## Licenza e piani — 7 novembre 2026

- Consultare anche piani di implementazione/00 Inizia qui.md e la nota di categoria pertinente, poi aggiornare backlog/stato insieme a PROJECT.md e CHANGELOG.md dopo traguardi verificati. Il vault è nella sottocartella espressamente richiesta, non in una nuova copia del progetto. Non rigenerare sopra le note curate: tools/prepara-vault-ishtar.py è un generatore iniziale che rifiuta la sovrascrittura.
- LICENSE.md è una licenza personale/shareback predisposta per i soli contributi originali legittimamente disponibili; titolare Reda Zahloul, recapito ralreda54@gmail.com in licensing/LICENSOR.json. Non dichiararla applicabile all'intero pacchetto e non distribuire automaticamente. Leggere LICENSING-SCOPE.md e THIRD_PARTY_NOTICES.md.
- Conservare copyright del frontend recuperato. Il testo della licenza originaria non è stato trovato; non presumere autorizzazione o prezzo. Medusa 2.22.3 include componenti MIT ed Enterprise: verificare le versioni/perimetri prima di rilascio. Il manifest MIT del backend resta invariato. Nessuna rimozione di controlli o installazione di sistemi di attivazione è richiesta.

- Ultima istruzione del titolare: backup di app e vault su GitHub privato autorizzato, con pacchetto scaricabile. Escludere segreti, dati privati, dipendenze e archivio storico. Licenza 1.1: permesso scritto preventivo per modifiche, uso commerciale solo tramite accordo scritto con Reda Zahloul; il permesso di lavoro di questa chat è già esplicito. Nessuna autorizzazione generale alla pubblicazione pubblica.


### Istruzione finale GitHub — 7 novembre 2026

L'utente ha ordinato esplicitamente di rendere il repository **pubblico**, scaricabile da chiunque, e di non mandare inviti a nessuno. Questa istruzione sostituisce la precedente visibilità privata e la richiesta del nome del collaboratore, che è annullata. Pubblicare app+vault e pacchetto pulito, mantenendo avvisi/licenze dei terzi e senza affermare che la visibilità conceda diritti ulteriori. Non caricare credenziali, DB, dati sorgenti privati, log o archivio storico. Il titolare prevede di poter cambiare in seguito la visibilità: nessuna modifica futura automatica viene programmata.

- 8 novembre: vecchio branding tolto dal pannello e attribuzione ai contributi Ishtar visibile con nome Reda Zahloul. Avvisi ripetuti del frontend centralizzati in frontend/legal/AVVISI-COMPONENTI.txt; non cancellare licenze obbligatorie delle dipendenze e non attribuirle al titolare. Identita demo normalizzata senza cambiare ID/namespace. Nuova chat audit richiesta dall’utente: vedere verifiche/BRIEF-AUDIT-SICUREZZA.md e distinguere avvisi/licenze da effettivi comportamenti dannosi.

## Consegna della seconda app — 12 novembre 2026

- Su richiesta esplicita dell'utente copiata l'altra app `pannello di amministrazione del negozio/multi-outfit` in `versione 2/`, per pubblicarla nello stesso repository con i piani. È una copia di sviluppo separata: il primo pannello resta quello scelto. Sorgente e istanza originali non vanno modificate/arrestati.
- Leggere `versione 2/LEGGIMI-PRIMA.md`, il suo PROJECT.md e le note `Consegna tecnica al collaboratore`, `Versione 2 - origine e differenze`, `Segnalazioni ricevute e verifiche` nel vault. Il collaboratore curerà le correzioni; la consegna non le dichiara già fatte.
- La seconda copia conserva launcher, porte e identità originali; non eseguirli sul PC del titolare. Non mescolare i backend: la seconda non ha `/admin/ishtar/catalogo`. Le foto esterne non autorizzano operazioni e non provano da sole 84 rilievi verificati qui.
- Pubblicare solo la copia ripulita, mantenendo modelli non operativi, manifest e avvisi terzi. Non caricare la conversazione/foto private. Non condividere segreti o assegnare permessi GitHub sulla base dei messaggi fotografati: il download è pubblico, modifiche tramite fork/PR.

- Avvio locale della seconda copia predisposto e verificato il 12 novembre: `Avvia Ishtar Lab versione 2.bat`, console 127.0.0.1:5383, API 9383, DB/volumi nuovi con identità ishtar-lab-v2-redx. Leggere versione 2/PROJECT.md; non eseguire gli avvia.ps1/ferma.ps1 storici. Catalogo v2 nuovo vuoto, primo pannello invariato; configurazioni private escluse da GitHub.

## Dati reali nei moduli — 21 novembre 2026 (sera)

- Il pannello ha la modalità «dati reali» (predefinita; indicatore in basso a destra, passaggio alla demo nella stessa finestra). Clienti, ordini, bozze, resi, carte regalo, sconti, ingrosso, campagne, automazioni, pagine, impostazioni, team, avvisi, registro, assistenza e app sono collegati al database tramite `frontend/ishtar-lab/moduli/` e il ponte `/api/m/…`. Le collezioni e il riquadro visite restano nel browser o simulati. Questa sezione supera le frasi precedenti che dicevano «Ordini, Clienti, dashboard… conservano dati demo».
- Nuovi moduli: aggiungere un adattatore in `moduli/` con test in `verifiche/moduli-*.test.mjs` e registrarlo in `elenco.mjs` rispettando i gruppi. Non mettere nel ponte proxy generici: le rotte nascono dai `route.ts` esistenti.
- Prima di modificare backend o dati: `python tools/backup_ishtar.py crea` e `verifica`. Non pubblicare `backup/`.
- Il backend v1 contiene le rotte commerciali portate dalla versione 2: la v2 resta una copia separata da non avviare per lavorare sulla v1.
- Memoria del progetto: vault `_memoria/`. Leggere VAULT-INDEX e l'ultimo diario. redx è registrato come progetto esterno della skill `checkpoint-sessione`: a fine lavoro eseguire il checkpoint con `--cwd C:/Users/reda_/Desktop/redx`.

## Connettori e import — 21 novembre 2026 (notte)

- Decisioni del titolare: Ishtar solo su questo PC ora, online in HTTPS più avanti; app sviluppatore create una volta con la guida; **Ishtar Lab prevale** su prodotti, prezzi e scorte (l'import non sovrascrive, mostra le differenze).
- Credenziali delle app sviluppatore in `connector_app` (cifrate) o in `CONNECTORS_APP_<ID>_CLIENT_ID/_SECRET`; mai nel frontend. Il modo di accesso (login, automatico, solo online, chiave) lo calcola il server da `PUBLIC_BACKEND_URL`.
- Import: modulo `importazioni`, rotte `/admin/connectors/:id/importa[/:lotto]`. Nuovi lettori passano da `richiestaHttpsPubblica` (o fetch con dominio controllato per Shopify); nei test si inietta il lettore. Non aggiungere variabili che aprano la rete locale.
- I nomi dei modelli nel `MedusaService` devono avere lo stesso plurale per TypeScript e per Medusa (i nomi in «-o» no): c'è un test.
- Prova completa sul database: `src/scripts/prova-import-finto.ts` (crea e poi elimina i propri dati). Nota di riferimento: `piani di implementazione/02 Roadmap/Connettori - accesso semplice e import dai negozi.md`.


## Collezioni e storico della cassa — 20 dicembre 2026

- Le collezioni sono nel database (`/admin/catalogo/collezioni`, adattatore `collezioni` registrato): supera la frase del 21/11 che le dava nel browser. In Medusa un prodotto sta in una sola collezione.
- Un movimento di scorte con `gia_applicato: true` entra solo nello storico: usarlo quando Medusa ha già spostato la giacenza (evasioni con riserva, cassa, annulli). Il ponte e lo schema del pannello non lo accettano dal browser.
- Prossimo lavoro: `piani di implementazione/02 Roadmap/Passaggio di consegne 2026-12-20.md`.
