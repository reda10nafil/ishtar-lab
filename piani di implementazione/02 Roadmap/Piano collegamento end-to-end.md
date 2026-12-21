---
title: "Piano collegamento end-to-end"
updated: 2026-11-21
type: piano-implementazione
tags: [ishtar-lab, integrazioni, roadmap]
---

# Piano collegamento end-to-end

## Scopo

Portare Ishtar Lab da pannello visivamente completo con alcuni moduli collegati a un sistema operativo che usa i dati e gli account reali del negozio: prodotti, varianti, scorte, ordini, clienti, commercianti, conversazioni, sito, pagamenti, spedizioni, Google e report. Il lavoro deve mantenere il primo pannello e i suoi componenti; la console tecnica/seconda app non sostituisce l'interfaccia scelta.

Questo documento è il piano trasversale. Le specifiche di dettaglio rimangono nelle note di categoria (`01 Piani per categoria/`) e nei piani tecnici delle tappe CRM conservati nel repository aggiornato `backend/piani di implementazione/02 Roadmap/CRM omnicanale - piano tappa 1–4.md`. Non duplica quelle specifiche.

## Diagnosi: cosa c'è e cosa manca

### Già presente, con limiti

- **Pannello originale:** apre in locale, conserva il design; non è una nuova app ricostruibile dai sorgenti originali (quelli non sono disponibili qui). Molte schermate, statistiche, clienti, ordini, marketing, cassa, visite e vetrina rappresentano dati dimostrativi del browser.
- **Catalogo:** un collegamento al database locale è operativo; nella copia corrente si trovano 82 prodotti demo, import CSV, campi configurabili e upload di immagini. I dati demo non sono articoli verificati del negozio.
- **Backend:** API Medusa e servizi Docker locali isolati; sono presenti moduli per catalogo, magazzino, clienti, ingrosso, ordini, assistenza e connettori. La presenza di una rotta o di una voce nella lista connettori non significa che la UI prescelta la usi o che i dati siano sincronizzati.
- **CRM Chats:** codice backend, pagina collegata e ponte locale sono presenti; Telegram, email IMAP/SMTP e chat del sito via widget + casella Supabase hanno implementazione. La pagina è stata aperta e la lista conversazioni/risposte rapide ha risposto nel locale. La casella è vuota: in questa installazione nessun account reale è configurato e non è stata provata una conversazione vera.
- **Connettori:** diversi provider hanno un modulo di salvataggio credenziali cifrate e/o una prova di accesso. La prova dimostra al più che il provider riconosce l'account; non equivale a sincronizzare prodotti/ordini, ricevere webhook, inviare messaggi o pubblicare contenuti.

### Mancanze che impediscono di «collegare tutto»

1. **Sorgenti autorevoli:** non è stato scelto il sistema che prevale su SKU/varianti, prezzo, disponibilità, ordini e anagrafica cliente. Senza questa regola una sincronizzazione può sovrascrivere il dato corretto.
2. **Onboarding dati reali:** non esiste ancora un flusso verificato che importi clienti e commercianti, deduplichi, leghi gli ordini e registri provenienza/consensi. Il CSV catalogo demo non è un database clienti.
3. **Schermata operativa per le connessioni:** il pannello scelto deve mostrare servizio, account, permessi, stato, ultima sincronizzazione, errori e revoca. L'elenco connettori/API e la console secondaria non costituiscono ancora il percorso guidato nell'interfaccia scelta.
4. **Ambiente raggiungibile dai provider:** oggi pannello e API ascoltano solo `127.0.0.1`. I provider non possono chiamare un webhook locale; webhook e callback OAuth ospitati richiedono un endpoint HTTPS pubblico. Alcuni flussi di polling (email, Telegram e casella sito) possono funzionare senza inbound al PC; i requisiti OAuth dipendono dal tipo di app e vanno verificati per provider. Per la chat sito, il piano usa una casella Supabase separata; non si deve esporre il ponte locale su Internet.
5. **Sincronizzazioni affidabili:** servono import iniziale, cursori incrementali, deduplica/idempotenza, retry, webhook firmati, code di errori, conflitti e riconciliazione. Per ogni entità va scelto se la sincronizzazione è in lettura, scrittura o bidirezionale.
6. **CRM e privacy operativa:** collegare clienti reali richiede consenso/preferenze per finalità, storico verificabile, correzione/esportazione/cancellazione, retention e controllo accessi. Non associare un account social a una persona solo per nome o email non verificata.
7. **Vendita completa:** nessun ciclo vero sito → ordine → pagamento → stock → spedizione → reso/rimborso → riconciliazione è provato nel primo pannello.
8. **Analisi reali:** Home, ricavi, visite e conversioni sono demo. Google Search Console (GSC), Google Analytics 4 (GA4) e Google Merchant Center sono tre integrazioni e scopi distinti, anche se le credenziali possono appartenere allo stesso account Google.
9. **Esercizio e recupero:** backup completo con restore dimostrato, monitoraggio, aggiornamento/rollback e procedure di accesso remoto non sono ancora completati.

## Flusso finale desiderato

```mermaid
flowchart LR
    SHOP[Sito e-commerce scelto] <-->|prodotti, ordini, stock| API[API Ishtar Lab]
    SUP[Commercianti e fornitori] -->|CSV o inserimento controllato| API
    API --> DB[(Database centrale)]
    API --> CRM[Clienti e Chats]
    CRM <--> TG[Telegram / email / chat sito]
    CRM -. tappe con accessi Meta .-> META[WhatsApp / Instagram / Messenger]
    API --> GOOGLE[GSC: SEO]
    API --> MERCHANT[Merchant Center: catalogo e prodotti]
    SHOP --> GA[GA4 / analytics: visite e conversioni]
    API --> SHIP[Spedizioni e tracking]
    API --> PAY[Pagamenti e rimborsi]
    PANEL[Pannello originale Ishtar Lab] --> API
```

Le frecce indicano flussi da progettare, non integrazioni già attive. Un sito resta proprietario del proprio tema e dell'hosting; Ishtar Lab non diventa automaticamente il sito pubblico.

## Sequenza di implementazione

Le fasi sono ordinate per prerequisiti. Avanzare un connettore solo dopo aver chiuso il criterio di uscita della fase precedente. Stime e date non sono promesse; i dettagli tecnici si affinano dopo la scelta del sito.

### Fase 0 — Mettere in sicurezza e fissare la base (P0)

- OPS-01: backup consistente di PostgreSQL, immagini/storage, impostazioni necessarie e procedura di restore in istanza isolata; includere backup del browser solo se contiene dati utili.
- OPS-08/10: avvio a freddo, salute API/Redis/storage, log senza segreti, diagnostica leggibile; definire come si aggiorna e si torna indietro.
- UX-01/02/03: baseline visiva della UI scelta, mappa delle schermate demo/reali e percorso per la manutenzione del bundle originale. Prima di rifare o sostituire componenti, risolvere i diritti e ottenere sorgenti/licenza utilizzabili.
- OPS-04: decidere uso solo da questo PC oppure accesso remoto/servizio ospitato. Se servono callback/webhook, predisporre un ambiente di staging HTTPS prima di produzione.

**Uscita:** restore provato; nessun demo spacciato per dato reale; nessun provider collegato a un DB non recuperabile; decisione local-only/hosted documentata.

### Fase 1 — Regole dati e inventario della realtà (P0/P1)

- Definire le entità canoniche e le chiavi: `SKU + variante`, ID esterno per piattaforma, cliente, azienda/commerciante, ordine, movimento di scorta, conversazione e account collegato.
- Per ogni campo registrare provenienza, ultima modifica, versione e sistema autorevole. Stabilire conflitti, merge clienti e casi di cancellazione.
- Separare esplicitamente `DEMO`, `da verificare` e `reale`; impedire che demo vengano pubblicati o entrino nei report reali.
- Recuperare in modo controllato il CSV/clienti/commercianti reali e decidere mapping, identificativi, duplicati, import incrementale e rollback. Conservare sempre l'origine.
- Decidere un catalogo di prova e un lotto reale piccolo, con autorizzazione all'import; non caricare automaticamente dataset privati.

**Uscita:** dizionario dati, mappa delle fonti, policy di conflitto e un dry-run approvabile con elenco di nuove righe/aggiornamenti/errori; nessun duplicato su ripetizione.

### Fase 2 — Centro connessioni nel pannello scelto (P1)

- Aggiungere nel primo pannello, con il suo stile, una pagina impostazioni/integrazioni: connessione, ambiti richiesti, account identificato, test, stato, ultimo sync, eventi recenti, rinnovo/revoca e guida ai prerequisiti.
- Il browser non deve ricevere credenziali segrete; OAuth e segreti vivono lato server, cifrati e ruotabili. Ogni connettore chiede il minimo scope necessario, non un unico consenso «Google tutto».
- Definire API interne uniformi per `connect / test / preview / sync / pause / revoke`, ma esporre solo le funzioni implementate e testate.
- Aggiungere health/status per job e webhook: backlog, ultima esecuzione, elementi elaborati, retry ed errore con indicazione di cosa correggere.
- Rendere chiaro quando una connessione è solo autenticata e quando i flussi dati sono davvero attivi.

**Uscita:** un account di test può essere collegato, identificato, testato, revocato e ricollegato; segreti assenti dal browser e dai log; stato persistente dopo riavvio.

### Fase 3 — Primo negozio online (P1, dipende da scelta del titolare)

- Scegliere **un solo** sito/piattaforma e modalità: Shopify, WooCommerce o altra. Registrare dominio, proprietà, versione, sandbox, valuta, paesi, imposte e chi può installare plugin/app o DNS.
- Prima in sola lettura: importare catalogo, varianti, ordini e clienti di un periodo campione; confrontare conteggi e totali col sito.
- Implementare mapping degli ID remoti e webhook autenticati; import iniziale + aggiornamento incrementale con eventi duplicati/fuori ordine e ripresa dopo downtime.
- Stabilire per prodotto/prezzo/scorta/ordine quale sistema scrive. Cominciare con dry-run e sincronizzazione unidirezionale; scrittura solo dopo anteprima e consenso concreto.
- Gestire prodotti non validi, foto mancanti, varianti, rimozione/archiviazione e limiti API senza cancellazioni implicite.

**Uscita:** ordini e catalogo riconciliati su sandbox; una seconda lettura non crea duplicati; conflitti visibili; sincronizzazione reale disattivabile e revocabile.

### Fase 4 — Clienti e commercianti reali (P1)

- Collegare schede cliente e storico agli ordini reali; importare contatti da sorgente approvata e mantenere fonte/ID originale.
- Integrare il modulo aziende/commercianti del backend nella UI scelta: inviti e ruoli separati, listini/ordini B2B, collegamento a catalogo e stock senza commistione con account clienti.
- Regole di deduplica: email verificata o ID di piattaforma stabile; casi ambigui in revisione manuale. Mai unire per nome soltanto.
- Aggiungere preferenze di contatto, consensi, finalità, fonte e revoca; prevenire invii promozionali non consentiti; export e cancellazione coordinati con ordini e contabilità.
- Provare permessi, isolamento fra aziende, import, modifica, export e cancellazione su dati sintetici prima dei dati veri.

**Uscita:** un cliente e un commerciante importati e riconciliati con rispettivi ordini, dati persistenti dopo riavvio, ruoli verificati e registro consensi leggibile.

### Fase 5 — CRM effettivamente collegato (P1/P2)

- Prima collegare **un canale reale scelto** tra Telegram, email o chat del sito, con account di prova. Codice e UI delle tappe 1–4 esistono, ma qui non sono configurati account reali.
- Telegram: bot dedicato al supporto clienti, test di ricezione e risposta, doppio tentativo e token non esposto. Il job attuale legge a intervalli, quindi può ricevere senza esporre il PC; per passare a webhook serve HTTPS pubblico.
- Email: IMAP in sola lettura + SMTP nello stesso filo, prima con account prova; verificare spam, autenticazione mittente, cartelle e provider. Outlook/Microsoft 365 richiede la tappa OAuth dedicata.
- Chat sito: seguire `backend/chat-sito/GUIDA.md` per Supabase, Turnstile e widget; decidere dominio, lingua, retention, informativa e responsabile che installa lo script. Prima ambiente di prova, poi sito reale.
- Dopo la prima prova, aggiungere uno alla volta WhatsApp/Instagram/Messenger: app Meta, account business, permessi/revisione richiesti, webhook HTTPS e policy di finestra/modelli. TikTok DM è fuori scope finché le API/account consentiti non saranno verificati.
- Collegare mittente al cliente solo con prova forte o scelta manuale; audit trail e idempotenza su ricezione e invio.

**Uscita:** messaggio reale di prova entra una volta, risposta torna allo stesso contatto una volta, stati/errore/retry sono chiari, identità cliente corretta, nessun token nei log.

### Fase 6 — Google: tre connessioni distinte (P1/P2)

#### GSC — Google Search Console (SEO)

- Registrare una app OAuth server-side, chiedere solo accesso necessario e collegare account Google. La proprietà del sito deve essere presente/validata in Search Console; l'API non sostituisce DNS/HTML/tag di verifica proprietà.
- Leggere elenco proprietà autorizzate e dati Search Analytics (clic, impressioni, CTR, posizione, query/pagine per intervallo); visualizzare ritardo e limiti API.
- Leggere/inviare sitemap e richiedere ispezioni URL solo quando l'utente le seleziona. Non mostrare un'ispezione come garanzia di indicizzazione.
- **Non** modificare SEO, inviare sitemap o richiedere ispezioni in massa senza anteprima e conferma.

#### Merchant Center — catalogo Google Shopping

- Non è Search Console: richiede account Merchant Center, progetto Google Cloud registrato/linkato e una data source. Avviare prima da `feed`/file o API in modalità prova secondo la strategia del negozio.
- Mappare prodotto e variante ai campi Google, paese/lingua/valuta, disponibilità e identificativi autentici; mai inventare GTIN. Importare esiti/diagnostica e problemi di idoneità.
- Scrittura/pubblicazione solo per record reali selezionati e con anteprima; confronto con il dato sito.

#### GA4 — traffico e acquisti

- Scegliere proprietà GA4 e ottenere OAuth separato in sola lettura per i report; implementare gli eventi e-commerce nel sito/checkout oppure importare eventi verificabili dal provider.
- Distinguere visite/attribution GSC da sessioni/eventi GA4 e ordini backend. Definire fuso, valuta, deduplica ordine, consenso e finestre di attribuzione.
- Riconciliare purchase/refund con gli ordini e segnalare campioni mancanti o report aggiornati in ritardo.

**Uscita:** proprietà corretta identificata e report confrontati con interfaccia Google; sorgente e ultimo aggiornamento visibili; azioni di scrittura protette da anteprima.

### Fase 7 — Vendita e logistica reale (P1/P2)

- Pagamento in modalità test, webhook verificato, idempotenza e riconciliazione di autorizzazione/incasso/rimborso; nessun pagamento reale durante i test.
- Spedizioni: preventivo, etichetta, tracking e reso con corriere di prova; ordini di acquisto/fornitori e ricezione merce; movimenti stock sempre registrati.
- Fatture/contabilità: prima export o prova account, poi documenti reali solo dopo regole fiscali/conferma professionale. Nessuna promessa che connettore equivalga a consulenza fiscale.

**Uscita:** ordine di prova seguito fino a rimborso/reso e stock riconciliati; eventi duplicati non duplicano addebiti o movimenti.

### Fase 8 — Dashboard reale, campagne e crescita (P2/P3)

- Rimuovere o etichettare come demo i widget non alimentati; per ogni KPI mostrare definizione, fonte, periodo, ultima sincronizzazione e stato.
- Solo dopo che ordini e visite sono affidabili: analisi per SKU/variante/canale, margine con costi confermati, segmenti clienti.
- Campagne email/social: preferenze e soppressioni prima; bozza, destinatari, anteprima, test, invio esplicitamente richiesto e registro degli esiti. Automazioni disattive per default.
- AI e ricerca mercato successive: solo con fonti lecite, limiti di costo e revisione umana; nessuna azione esterna autonoma.

**Uscita:** report riconciliati con le sorgenti e campagne provate senza destinatari reali finché non autorizzate.

## Requisiti trasversali per ogni connettore

- **Stati espliciti:** non collegato → autorizzazione → verificato → sincronizzazione attiva/pausa/errore/revoca; autenticazione e sync sono badge separati.
- **Sicurezza:** TLS, OAuth state/PKCE dove previsto, scope minimo, segreti solo server-side e cifrati, rotazione/revoca, verifica firma webhook, rate limit, audit senza PII superflua.
- **Integrità:** chiave esterna, idempotency key, timestamp/cursore, retry con backoff, dead-letter leggibile, gestione eventi fuori ordine e job riprendibili.
- **Provenienza:** per ogni record dire origine, ora ultimo sync, direzione e conflitto; nessuna cancellazione/correzione silenziosa.
- **Controllo umano:** dry-run, anteprima conteggio/valori, ambito selezionabile, conferma per scritture esterne, pausa e revoca.
- **Privacy:** minimizzazione, accesso per ruolo, retention, export/cancellazione, consensi e registro; testi informativi da far verificare professionalmente.
- **Prove:** sandbox e dati fittizi; successo, timeout, token scaduto/revocato, rete persa, duplicato, evento fuori ordine, retry, rollback e riavvio.

## Decisioni che servono prima di implementare i connettori reali

Le scelte mancanti non fermano la progettazione qui, ma determinano il codice della fase corrispondente:

1. Qual è la piattaforma del sito e il suo dominio? Chi può installare un'app/plugin o modificare DNS/script?
2. Quale sistema oggi contiene il catalogo e le giacenze più affidabili (CSV, sito, foglio, gestionale)? Quale deve prevalere?
3. Dove sono i contatti clienti e commercianti? Che identificativi, consensi e permessi di importazione hanno?
4. Si desidera usare Ishtar solo dal PC oppure accessibile sempre/remoto? Per webhooks Meta/OAuth serve decidere hosting pubblico HTTPS e relativo costo.
5. Quali account sono disponibili: GSC già verificata, GA4, Merchant Center, provider email, Telegram, Meta Business?
6. Quale canale CRM conviene provare per primo e chi gestisce sito, Supabase/Turnstile e informativa della chat?
7. Paesi/valute/tasse, depositi, corrieri, PSP, fatturazione e regole reso effettivamente usati?

Non inserire password, token, chiavi private, elenco contatti o dati di clienti in queste note. Le credenziali vanno immesse solo nel flusso di connessione locale/ospitato dedicato.

## Backlog collegato e ordine minimo consigliato

Le attività preesistenti non sono chiuse da questa diagnosi. Questo piano introduce gli ID trasversali INT nella copia locale del backlog:

| ID | Priorità | Intervento | Dipendenza/criterio di uscita |
|---|---|---|---|
| INT-01 | P0 | Backup e restore provato dell'istanza attuale | OPS-01: DB + immagini ripristinati su istanza isolata e confrontati |
| INT-02 | P0 | Mappa dati/fonti autorevoli e confine demo/reale | dizionario dati approvato, mapping e conflitti scritti |
| INT-03 | P0 | Decisione local-only oppure hosting HTTPS | piano ambienti e superfici pubbliche, nessuna porta locale esposta |
| INT-04 | P1 | Centro connessioni dentro il pannello scelto | connessione/test/pausa/revoca visibili e segreti server-side |
| INT-05 | P1 | Import contatti e commercianti in dry-run | provenienza, deduplica, permessi e report per riga verificati |
| INT-06 | P1 | Primo sito in sola lettura e mapping | sandbox riconciliata con record sorgente senza duplicati |
| INT-07 | P1 | Sync incrementale e webhook del primo sito | firma, idempotenza, retry, conflitto e revoca provati |
| INT-08 | P1 | Ordini veri e storico cliente collegati | ordini e clienti nel pannello con origine; demo esclusi |
| INT-09 | P1 | Collega un canale CRM vero | messaggio entra/esce una volta; identity match controllato |
| INT-10 | P1 | Collegamento azienda/commerciante e ruoli | ordini/listini B2B separati, isolamento provato |
| INT-11 | P1 | GSC read-only | proprietà verificata, Search Analytics/sitemap letti, fonte dichiarata |
| INT-12 | P2 | GA4 e eventi e-commerce | purchase/refund deduplicati e riconciliati |
| INT-13 | P2 | Merchant Center e diagnostica catalogo | data source configurata, mapping varianti e problemi leggibili |
| INT-14 | P1/P2 | Checkout, pagamenti, stock, spedizioni e resi | transazione di prova e riconciliazione completa |
| INT-15 | P1 | Privacy operativa e lifecycle dati clienti/chat | accesso, consenso, export, rettifica, retention e cancellazione provati |
| INT-16 | P2 | KPI reali e campagne controllate | fonti/consensi verificati, preview e invio opt-in |

Vedere anche [[Backlog completo]], [[Roadmap per fasi]], [[Siti e canali di vendita]], [[Analisi vendite e visite]], [[Clienti e marketing]], [[Sicurezza backup e continuita]] e [[Stato delle funzioni]].

## Fonti tecniche correnti consultate il 21 novembre 2026

- [Search Console API reference](https://developers.google.com/webmaster-tools/v1/api_reference_index) e [authorization](https://developers.google.com/webmaster-tools/v1/how-tos/authorizing): API distinte per Search Analytics, sitemap, property e URL inspection; dati privati richiedono OAuth.
- [Search Console usage limits](https://developers.google.com/webmaster-tools/limits): progettare cache e cadenza sync in base a quote e costi di query.
- [Merchant API overview](https://developers.google.com/merchant/api/overview), [products](https://developers.google.com/merchant/api/guides/products/overview) e [data sources](https://developers.google.com/merchant/api/guides/data-sources/overview): data source esplicita; distingue product input inviato dal prodotto elaborato e diagnostica.
- [Telegram Bot API webhooks](https://core.telegram.org/bots/api#making-requests-when-getting-updates): consegna webhook a URL HTTPS e header secret_token; l'implementazione locale attuale usa job a intervalli.
- [Meta Instagram webhooks](https://developers.facebook.com/docs/graph-api/webhooks/getting-started/webhooks-for-instagram/): app/permessi e condizioni Live/Advanced Access per notifiche reali.
- [Supabase Edge Functions](https://supabase.com/docs/guides/functions) e [secrets](https://supabase.com/docs/guides/functions/secrets): webhook/integrazioni server-side e segreti separati dal codice client.

I requisiti/permessi dei provider possono cambiare: ricontrollare la documentazione ufficiale al momento dell'implementazione, prima di creare account o promettere disponibilità.
