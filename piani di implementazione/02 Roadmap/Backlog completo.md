---
title: "Backlog completo"
updated: 2026-11-21
type: documentazione-progetto
tags: [ishtar-lab]
---

# Backlog completo

Inventario di **107 interventi di categoria** più **16 interventi trasversali di collegamento end-to-end** (123 in totale), organizzati per priorità. Il backend locale è al main `c7020bf`, CRM Chats installato e collegato in locale, ma nessun provider ha un account reale collegato. Le attività restano da completare; LEG-01 è parzialmente svolta. Questa lista non cancella funzioni operative o parziali; per lo stato reale leggere [[Stato delle funzioni]].

P0: stabilità/protezione e prerequisiti del rilascio. P1: ciclo operativo affidabile. P2: ampliamento. P3: evoluzioni successive. Le priorità legali riguardano la distribuzione, non l'inserimento di blocchi nell'app.

| ID | Priorità | Categoria | Intervento | Stato |
|---|---|---|---|---|
| IMP-01 | P0 | [[Importazione CSV e immagini]] | Provare il trascinamento reale da Esplora file | Da fare |
| LEG-01 | P0 | [[Licenza - guida pratica]] | Titolare/recapito compilati; completare accettazione dei destinatari | Parziale |
| LEG-02 | P0 | [[Licenza - guida pratica]] | Chiarire i diritti sul frontend recuperato | Da fare |
| LEG-03 | P0 | [[Licenza - guida pratica]] | Inventariare licenze delle versioni distribuite | Da fare |
| OPS-01 | P0 | [[Sicurezza backup e continuita]] | Backup completo con ripristino provato | Fatto (verifica su istanza temporanea) |
| OPS-02 | P0 | [[Sicurezza backup e continuita]] | Piano di recupero dei dati browser demo | Fatto (copia giornaliera su disco) |
| UX-01 | P0 | [[Interfaccia e qualita]] | Bloccare le regressioni del design scelto | Da fare |
| ANA-01 | P1 | [[Analisi vendite e visite]] | Definizioni condivise degli indicatori | Da fare |
| ANA-02 | P1 | [[Analisi vendite e visite]] | Cruscotto vendite da ordini reali | Parziale (dashboard dagli ordini del DB) |
| ANA-03 | P1 | [[Analisi vendite e visite]] | Acquisire visite dal sito scelto | Da fare |
| ANA-04 | P1 | [[Analisi vendite e visite]] | Misurare il percorso prodotto-carrello-acquisto | Da fare |
| ANA-05 | P1 | [[Analisi vendite e visite]] | Indicatori reali, demo e mancanti riconoscibili | Parziale (riquadro visite ancora simulato) |
| CAT-01 | P1 | [[Catalogo e varianti]] | Varianti taglia × colore nella stessa scheda | Da fare |
| CAT-02 | P1 | [[Catalogo e varianti]] | Campi specifici per categoria moda | Da fare |
| CAT-03 | P1 | [[Catalogo e varianti]] | Controlli tipizzati completi per i campi | Da fare |
| CAT-04 | P1 | [[Catalogo e varianti]] | Gestione di categorie e sottocategorie dall'app | Da fare |
| CAT-05 | P1 | [[Catalogo e varianti]] | Modifica massiva con anteprima e storico | Da fare |
| CAT-06 | P1 | [[Catalogo e varianti]] | Distinzione DEMO, da verificare e reale | Parziale (indicatore dati reali/demo) |
| CRM-01 | P1 | [[Clienti e marketing]] | Anagrafica clienti e storico reale | Parziale (clienti collegati, import da fare) |
| CRM-02 | P1 | [[Clienti e marketing]] | Preferenze di contatto e consensi | Da fare |
| FIN-01 | P1 | [[Prezzi costi e finanza]] | Separare valori demo e prezzi confermati | Da fare |
| FIN-02 | P1 | [[Prezzi costi e finanza]] | Valute, imposte e arrotondamenti | Parziale (regione Italia EUR, IVA 22%) |
| IMP-02 | P1 | [[Importazione CSV e immagini]] | Importazioni per lotto recuperabili e annullabili | Da fare |
| IMP-03 | P1 | [[Importazione CSV e immagini]] | Profili di mapping salvati e versionati | Da fare |
| IMP-04 | P1 | [[Importazione CSV e immagini]] | Resoconto per riga e conflitti controllabili | Da fare |
| IMP-05 | P1 | [[Importazione CSV e immagini]] | Associazione assistita delle immagini locali | Da fare |
| IMP-06 | P1 | [[Importazione CSV e immagini]] | Validazione server e pulizia dei caricamenti | Da fare |
| INV-01 | P1 | [[Magazzino e acquisti]] | Registro dei movimenti con causale | Da fare |
| INV-02 | P1 | [[Magazzino e acquisti]] | Riserve e concorrenza sulle disponibilità | Da fare |
| INV-03 | P1 | [[Magazzino e acquisti]] | Depositi, ubicazioni e trasferimenti | Da fare |
| INV-04 | P1 | [[Magazzino e acquisti]] | Ordini di acquisto e ricezione merce | Da fare |
| INV-05 | P1 | [[Magazzino e acquisti]] | Conteggio inventariale e riconciliazione | Da fare |
| INV-06 | P1 | [[Magazzino e acquisti]] | Avvisi di scorta basati sul DB | Parziale (avvisi scorte dal DB nel pannello) |
| LEG-04 | P1 | [[Licenza - guida pratica]] | Validazione professionale del testo personalizzato | Da fare |
| LEG-05 | P1 | [[Licenza - guida pratica]] | Preparare un pacchetto di consegna pulito | Da fare |
| OPS-03 | P1 | [[Sicurezza backup e continuita]] | Operazioni atomiche e gestione dei conflitti | Da fare |
| OPS-04 | P1 | [[Sicurezza backup e continuita]] | Accesso remoto progettato separatamente | Da fare |
| OPS-05 | P1 | [[Sicurezza backup e continuita]] | Registro azioni e diagnosi leggibile | Da fare |
| OPS-06 | P1 | [[Sicurezza backup e continuita]] | Privacy e conservazione dati | Da fare |
| OPS-07 | P1 | [[Sicurezza backup e continuita]] | Aggiornamenti riproducibili e inventario componenti | Da fare |
| OPS-08 | P1 | [[Sicurezza backup e continuita]] | Avvio a freddo, arresto e diagnostica | Da fare |
| UX-02 | P1 | [[Interfaccia e qualita]] | Ricostruire una base sorgente mantenibile e autorizzata | Da fare |
| UX-03 | P1 | [[Interfaccia e qualita]] | Stati di attesa, errore e salvataggio coerenti | Da fare |
| UX-04 | P1 | [[Interfaccia e qualita]] | Test di flussi completi e regressioni | Da fare |
| UX-05 | P1 | [[Interfaccia e qualita]] | Accessibilita tastiera e lettori schermo | Da fare |
| VEN-01 | P1 | [[Ordini vendite e resi]] | Collegare ordini e righe ai dati reali | Parziale (ordini dal DB, cassa provata) |
| VEN-02 | P1 | [[Ordini vendite e resi]] | Stati ordine e transizioni verificabili | Da fare |
| VEN-03 | P1 | [[Ordini vendite e resi]] | Totali, tasse e sconti coerenti | Da fare |
| VEN-04 | P1 | [[Ordini vendite e resi]] | Pagamenti reali e riconciliazione | Da fare |
| VEN-05 | P1 | [[Ordini vendite e resi]] | Preparazione, spedizioni e tracking | Da fare |
| VEN-06 | P1 | [[Ordini vendite e resi]] | Resi e rimborsi collegati a scorte e ricavi | Da fare |
| WEB-01 | P1 | [[Siti e canali di vendita]] | Scegliere e collegare il primo sito reale | Da fare |
| WEB-02 | P1 | [[Siti e canali di vendita]] | Modello di sincronizzazione per ogni entità | Da fare |
| WEB-03 | P1 | [[Siti e canali di vendita]] | Importazione iniziale e aggiornamenti incrementali | Da fare |
| WEB-04 | P1 | [[Siti e canali di vendita]] | Webhook firmati e idempotenti | Da fare |
| WEB-05 | P1 | [[Siti e canali di vendita]] | Pubblicazione controllata dei prodotti | Da fare |
| AI-01 | P2 | [[Automazioni e assistenza IA]] | Bozze di descrizioni e attributi con revisione | Da fare |
| AI-02 | P2 | [[Automazioni e assistenza IA]] | Limiti di spesa e consenso operativo | Da fare |
| AI-03 | P2 | [[Automazioni e assistenza IA]] | Code di lavoro idempotenti | Da fare |
| AI-04 | P2 | [[Automazioni e assistenza IA]] | Anteprima di ogni azione esterna | Da fare |
| AI-05 | P2 | [[Automazioni e assistenza IA]] | Accesso ai dati minimo e separato | Da fare |
| ANA-06 | P2 | [[Analisi vendite e visite]] | Confronti e segmenti coerenti | Da fare |
| ANA-07 | P2 | [[Analisi vendite e visite]] | Rendimento di prodotti e scorte | Da fare |
| ANA-08 | P2 | [[Analisi vendite e visite]] | Esportazioni e report riproducibili | Da fare |
| ANA-09 | P2 | [[Analisi vendite e visite]] | Attribuzione marketing e spesa | Da fare |
| CAT-07 | P2 | [[Catalogo e varianti]] | Composizione, misure e informazioni moda complete | Da fare |
| CAT-08 | P2 | [[Catalogo e varianti]] | Collezioni e outfit persistenti | Da fare |
| CAT-09 | P2 | [[Catalogo e varianti]] | Ricerca, ordinamento e filtri salvati | Da fare |
| CAT-10 | P2 | [[Catalogo e varianti]] | Anagrafica fornitori e identificativi commerciali | Da fare |
| CRM-03 | P2 | [[Clienti e marketing]] | Segmenti dinamici spiegabili | Da fare |
| CRM-04 | P2 | [[Clienti e marketing]] | Campagne con bozza, anteprima e invio di prova | Parziale (bozze campagne, invio protetto) |
| CRM-05 | P2 | [[Clienti e marketing]] | Automazioni con controllo e cronologia | Da fare |
| CRM-06 | P2 | [[Clienti e marketing]] | Promozioni e carte regalo collegate agli ordini | Parziale (sconti e carte regalo collegati) |
| CRM-07 | P2 | [[Clienti e marketing]] | Assistenza e resi nello storico cliente | Da fare |
| FIN-03 | P2 | [[Prezzi costi e finanza]] | Margine completo per ordine e prodotto | Da fare |
| FIN-04 | P2 | [[Prezzi costi e finanza]] | Listini e storico prezzi | Da fare |
| FIN-05 | P2 | [[Prezzi costi e finanza]] | Riconciliazione incassi e documenti | Da fare |
| FIN-06 | P2 | [[Prezzi costi e finanza]] | Esportazione o integrazione contabile | Da fare |
| IMP-07 | P2 | [[Importazione CSV e immagini]] | Copia controllata delle foto remote | Da fare |
| IMP-08 | P2 | [[Importazione CSV e immagini]] | Galleria per variante e ottimizzazione | Da fare |
| IMP-09 | P2 | [[Importazione CSV e immagini]] | Esportazione del catalogo completo e XLSX | Da fare |
| IMP-10 | P2 | [[Importazione CSV e immagini]] | Versioni dei file e import differenziale | Da fare |
| INV-07 | P2 | [[Magazzino e acquisti]] | Lettura barcode ed etichette | Da fare |
| INV-08 | P2 | [[Magazzino e acquisti]] | Valorizzazione del magazzino | Da fare |
| MER-01 | P2 | [[Ricerca di mercato]] | Definire domande, paesi e concorrenti | Da fare |
| MER-02 | P2 | [[Ricerca di mercato]] | Fonti autorizzate con provenienza | Da fare |
| MER-03 | P2 | [[Ricerca di mercato]] | Confronto prezzi comparabili | Da fare |
| MER-04 | P2 | [[Ricerca di mercato]] | Storico e variazioni del mercato | Da fare |
| MER-05 | P2 | [[Ricerca di mercato]] | Domanda, tendenze e stagionalità | Da fare |
| OPS-09 | P2 | [[Sicurezza backup e continuita]] | Backup automatici scelti e verificati | Da fare |
| OPS-10 | P2 | [[Sicurezza backup e continuita]] | Monitoraggio code, disponibilita e risorse | Da fare |
| UX-06 | P2 | [[Interfaccia e qualita]] | Italiano, date, valuta e fuso coerenti | Parziale (connettori in italiano; orologio reale) |
| UX-07 | P2 | [[Interfaccia e qualita]] | Layout su schermi piccoli e tabelle grandi | Da fare |
| UX-08 | P2 | [[Interfaccia e qualita]] | Informazioni, licenza e guida nell'app | Da fare |
| UX-09 | P2 | [[Interfaccia e qualita]] | Prestazioni con molti articoli e foto | Da fare |
| VEN-07 | P2 | [[Ordini vendite e resi]] | Preventivi, bozze e B2B dal pannello | Da fare |
| VEN-08 | P2 | [[Ordini vendite e resi]] | Cassa fisica e modalità di emergenza | Da fare |
| WEB-06 | P2 | [[Siti e canali di vendita]] | Contenuti sito, SEO e pagine | Da fare |
| WEB-07 | P2 | [[Siti e canali di vendita]] | Feed Merchant Center e cataloghi social | Da fare |
| WEB-08 | P2 | [[Siti e canali di vendita]] | Più negozi con dati separati | Da fare |
| WEB-09 | P2 | [[Siti e canali di vendita]] | Salute dei collegamenti e revoca | Da fare |
| AI-06 | P3 | [[Automazioni e assistenza IA]] | Riepiloghi e suggerimenti verificabili | Da fare |
| AI-07 | P3 | [[Automazioni e assistenza IA]] | Pianificazioni soltanto su richiesta | Da fare |
| CRM-08 | P3 | [[Clienti e marketing]] | Risultati delle campagne | Da fare |
| FIN-07 | P3 | [[Prezzi costi e finanza]] | Budget e scenari decisionali | Da fare |
| MER-06 | P3 | [[Ricerca di mercato]] | Proposte di assortimento motivate | Da fare |
| MER-07 | P3 | [[Ricerca di mercato]] | Previsioni valutate su dati storici | Da fare |

Il criterio di completamento di ciascuna riga si trova nella nota di categoria. Copia tabellare riutilizzabile: [[backlog.csv]]. Non sono date o costi promessi; stimare il lavoro solo dopo la scelta dei siti e la revisione tecnica del relativo modulo.

## Integrazione operativa end-to-end — aggiunte del 21 novembre

Il seguente gruppo affronta i collegamenti che attraversano più categorie. Accettazione, dipendenze e piani dettagliati: [[Piano collegamento end-to-end]]. Sono nuove proposte, nessuna chiusa da questo aggiornamento.

| ID | Priorità | Intervento | Stato |
|---|---|---|---|
| INT-01 | P0 | Backup e restore provato dell'istanza attuale | Fatto (verifica su istanza temporanea) |
| INT-02 | P0 | Mappa dati/fonti autorevoli e confine demo/reale | Da fare |
| INT-03 | P0 | Decisione local-only oppure hosting HTTPS | Parziale (deciso: solo PC ora, online più avanti) |
| INT-04 | P1 | Centro connessioni nel pannello scelto | Parziale (app una volta, guida, Accedi con…, stato reale; mancano sync e revoca) |
| INT-05 | P1 | Import contatti e commercianti in dry-run | Da fare |
| INT-06 | P1 | Primo sito in sola lettura e mapping | Parziale (import con anteprima da Shopify, WooCommerce, API personalizzata; manca prova reale) |
| INT-07 | P1 | Sync incrementale e webhook del primo sito | Da fare |
| INT-08 | P1 | Ordini veri e storico cliente collegati | Da fare |
| INT-09 | P1 | Collega un canale CRM vero | Da fare |
| INT-10 | P1 | Collegamento azienda/commerciante e ruoli | Da fare |
| INT-11 | P1 | Google Search Console read-only | Da fare |
| INT-12 | P2 | GA4 ed eventi e-commerce | Da fare |
| INT-13 | P2 | Merchant Center e diagnostica catalogo | Da fare |
| INT-14 | P1/P2 | Checkout, pagamenti, stock, spedizioni e resi | Da fare |
| INT-15 | P1 | Privacy operativa e lifecycle dati clienti/chat | Da fare |
| INT-16 | P2 | KPI reali e campagne controllate | Da fare |

## Verifica del 12 novembre 2026

La sincronizzazione GitHub riguarda la documentazione; nessuna delle 107 attività viene chiusa da questa revisione. OPS-01 resta da fare: il repository non contiene il database privato e non prova un ripristino completo. Il tentativo di audit dell'8 novembre si è fermato all'apertura del plugin, prima di una scansione; riprenderlo dopo la risoluzione dell'errore, senza considerarlo completato. Dettagli in [[Sicurezza backup e continuita]] e [[GitHub e collaborazione]].

## Verifica locale del 21 novembre 2026

L'API e la UI Chats sono state aperte nel locale e le richieste della casella hanno restituito 200; nessun account di canale reale è configurato. Il CRM è dunque «codice + collegamento locale», non servizio clienti già attivo. Confermata la necessità di scegliere sito e sorgenti dati e di separare GSC, GA4 e Merchant Center. Nessun test di provider, import contatti, sync sito o ripristino backup eseguito.

## Consegna della seconda applicazione

Le guide [[Consegna tecnica al collaboratore]], [[Versione 2 - origine e differenze]] e [[Segnalazioni ricevute e verifiche]] accompagnano lo snapshot versione 2. Questo aggiunge fonti utili per le 107 attività, non ne dimostra l'implementazione nella prima UI. Nessuna riga viene chiusa automaticamente; prima confrontare API/schema e verificare i problemi su un ambiente separato.

## Avanzamento del 21 novembre 2026 (sera)

Backup con verifica di ripristino, copia dei dati del browser, backend commerciale portato dalla versione 2 (ordini, cassa, resi, analisi, marketing, negozio online), prerequisiti di vendita e modalità «dati reali» del pannello con 17 elenchi collegati. Righe chiuse o parziali solo dove esiste una prova: dettagli in CHANGELOG.md e [[Stato delle funzioni]]. Restano bloccati da scelte del titolare: piattaforma e dominio del sito (WEB-01, INT-06/07), account Google (INT-11/12/13), canale CRM reale (INT-09), hosting HTTPS (INT-03), aspetti legali (LEG-*).
