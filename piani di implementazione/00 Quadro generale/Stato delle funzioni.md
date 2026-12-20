---
title: "Stato delle funzioni"
updated: 2026-12-20
type: documentazione-progetto
tags: [ishtar-lab]
---

# Stato delle funzioni

## Aggiornamento 20 dicembre 2026

Collezioni salvate nel database dal pannello (nome, descrizione, prodotti, visibilità; un prodotto in una sola collezione; eliminazione solo via API). Vendite e annulli della cassa compaiono nello storico dei movimenti. Corretto il doppio scarico di evasioni e resi con riserva (provato con test, non con un ordine online riservato). Dettagli in CHANGELOG.md.

## Aggiornamento 21 novembre 2026 (sera)

Portati dalla versione 2 ordini, cassa, resi, analisi, marketing e negozio online; regione Italia con IVA 22% e ritiro in negozio configurati; vendita reale di prova in cassa con scorte scalate e ripristinate all'annullo. Il pannello originale ha la modalità «dati reali»: clienti, carte regalo, sconti, ingrosso, campagne, automazioni, pagine, impostazioni, team, avvisi, registro, assistenza e app leggono e salvano nel database. Dettagli in CHANGELOG.md e [[Backlog completo]].

## Stato riscontrato il 21 novembre 2026

Audit documentale e verifica locale limitata, non collaudo in produzione. Il backend locale è al main GitHub `c7020bf` (PR #12 incluse), migrazioni eseguite. Docker, API e primo pannello avviati; Chats aperto e richieste conversazioni/risposte rapide hanno restituito HTTP 200. Nessun account provider reale collegato, nessun messaggio ricevuto/inviato nella sessione.

## Come leggere gli stati

**Operativo verificato**: provato nel flusso indicato. **Parziale**: una parte funziona, manca il ciclo completo. **Demo**: la UI usa dati nel browser. **Codice presente**: esiste nel backend ma non prova l'integrazione nel primo pannello. **Proposto**: lavoro futuro.

| Area | Stato | Evidenza o limite |
|---|---|---|
| Pannello originale | UI locale operativa; modalità «dati reali» attiva per 14 elenchi | Indicatore «Dati reali / Dati demo» in basso a destra; copia della demo conservata. Orologio reale in modalità dati reali (30 ottobre solo in demo). |
| Backend/API locale | Avvio verificato il 21/11 | Docker isolato `ishtar-lab-redx`, API `127.0.0.1:9273`; non è esposto ai provider né a Internet. |
| Avvio BAT | Operativo verificato a servizi già attivi | Test --no-browser, nessuna API duplicata; avvio a freddo da provare |
| Isolamento servizi | Verificato storicamente | Porte e volumi dedicati, progetto originale preservato |
| Branding Ishtar Lab e logo | Applicato | Nessun sottotitolo Ishtar Hub sotto il nome dell'app |
| Design e navigazione | 28 pagine verificate | Titolo/componenti visibili, non prova dei flussi reali |
| Prodotti e categorie | Operativo verificato | 82 record DEMO in DB, otto categorie |
| Creazione/modifica articolo | Operativo verificato | Prodotto temporaneo creato, verificato e rimosso |
| Campi configurabili | Operativo verificato / parziale | 14 definizioni; campo numerico altezza provato |
| Quantità inventario | Operativo verificato / parziale | Incremento in tabella, riscontro DB e ripristino |
| Foto locali | Operativo verificato | Upload e lettura PNG dal bucket dedicato |
| Foto remote | Parziale | Link conservato; download e associazione non verificati |
| CSV da pulsante | Operativo verificato | Anteprima e reimportazione 82 SKU senza duplicati |
| CSV trascinato | Implementato, prova fisica mancante | Handler documentato, non simulare un esito non osservato |
| Varianti multiple nella stessa scheda | Proposto nell'adattatore | API attuale espone la prima variante |
| Movimenti, riserve, depositi | Vendite in cassa nel registro movimenti (20/12) | Vendita e annullo compaiono in /admin/magazzino/movimenti con prima/dopo (provato: vendita #5). Nessuna pagina del pannello mostra ancora lo storico. |
| Dashboard e analisi vendite | Calcolate dagli ordini reali (21/11) | Con gli ordini dal database la home e le analisi del pannello mostrano vendite vere (provato: vendita in cassa di 24 € visibile in «Sales · last 7 days» e nella barra laterale). Il riquadro «Right now / on the shop» è ancora simulato: serve una fonte visite (Plausible o GA4). |
| Visite, conversioni e funnel | Demo / integrazione proposta | Nessuna acquisizione dal sito accertata |
| Ordini, resi e cassa | Collegati (21/11); cassa provata | Rotte portate dalla v2. Vendita in cassa salvata nel DB con scorte scalate e ripristinate all'annullo (prova via API e via stato del pannello). Bozze, conferma, evasione, incasso e resi tradotti ma non provati con dati reali: servono clienti con indirizzo e prodotti pubblicati. Nessun pagamento online. |
| Clienti e segmenti | Operativo verificato (21/11) | Pagina Clienti legge e scrive /admin/clienti: creazione e newsletter provate nel browser. Segmenti calcolati dalla pagina sugli ordini caricati. |
| Anagrafica clienti reale | Collegata, vuota | Il database parte vuoto: import contatti (INT-05) ancora da fare. La città si salva solo con un indirizzo. |
| Commercianti/fornitori | Ingrosso collegato (21/11) | Rivenditori e trattative su /admin/ingrosso; finestra «Aggiungi rivenditore» quando l'elenco è vuoto; creazione trattativa provata. Ordini B2B e listini non ancora nel pannello. |
| Casella CRM Chats | Codice e UI collegati, account veri assenti | Telegram/email letti da job; chat sito con widget e casella Supabase dedicata. Pagina Chats ha risposto nel locale ma è vuota; manca prova con bot, casella, dominio e Supabase reali |
| Sconti, gift card e ingrosso | Collegati (21/11) | Codici: crea/pausa provati nel browser. Carte regalo: emissione, saldo e annullamento (definitivo, con conferma). Spesa minima e nota non salvabili nel backend. |
| Campagne e automazioni | Collegate, invio protetto | Campagne in bozza, duplica, interruttori automazioni; subscriber di invio portati dalla v2, automazioni tutte spente. «Send now» parte solo con testo diverso dall'oggetto; nessun invio eseguito. Statistiche di apertura/clic non ancora misurate. |
| Vetrina online | Pagine collegate; non è un sito pubblicato | Visibilità pagine su /admin/negozio-online. Annuncio e colore restano nel browser. Collezioni nel database dal 20/12. |
| Connettori OAuth/API | 21 connettori; app sviluppatore una volta; Accedi con…, collegamento automatico o chiave guidata | Telegram, casella email e chat del sito portano messaggi in Chats. Shopify, WooCommerce e API personalizzata importano in sola lettura con anteprima (verificato con server finti e sul DB con negozio finto, non con account reali). Gli altri verificano l'accesso. Vedi [[Connettori - accesso semplice e import dai negozi]]. |
| E-commerce, pagamenti, spedizioni | Codice e connettori parziali | Piattaforma/dominio utente non indicati; nessun ciclo ordine-pagamento-stock-spedizione-reso provato |
| Google Search Console | Da collegare | Proprietà e account non indicati; serve OAuth e proprietà del sito verificata. Separata da Merchant Center e GA4 |
| Google Merchant Center | Da collegare | Nessun account/data source/prodotto reale verificato |
| GA4 e conversioni | Demo / da collegare | Nessuna acquisizione visite o purchase/refund riconciliata |
| Ricerca mercato | Proposta | Mancano acquisizione, matching e storico delle fonti |
| Backup completo recuperabile | Operativo verificato (21/11) | `tools/backup_ishtar.py`: DB + foto + configurazione; verifica di ripristino su DB e archivio temporanei superata. Copia giornaliera dei dati del browser in `backup/browser`. Ripristino sull'istanza attiva non provato. |
| Licenza personale Ishtar | Testo compilato, perimetro limitato | Titolare Reda Zahloul e recapito presenti; diritti terzi e consegna/accettazione da verificare |

Le verifiche del 21/11 sono limitate ad avvio locale, health API e pagina Chats con richieste CRM riuscite. Le verifiche storiche citate sopra non sono state tutte ripetute; non risultano account esterni configurati. Per il piano completo e le condizioni di uscita: [[Piano collegamento end-to-end]], [[Verifiche e fonti]] e [[Backlog completo]].

Per le prove: [[Verifiche e fonti]]. Per gli interventi: [[Backlog completo]].
