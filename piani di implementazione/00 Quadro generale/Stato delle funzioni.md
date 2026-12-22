---
title: "Stato delle funzioni"
updated: 2026-12-21
type: documentazione-progetto
tags: [ishtar-lab]
---

# Stato delle funzioni

## Aggiornamento 21 dicembre 2026

Pulsanti di annullo e resi nella scheda ordine (solo dati reali, stati validi, conferma prima dell'annullo); storico delle scorte corretto per l'evasione mista. Ramo GitHub pubblicato con la pull request #13 verso main (https://github.com/reda10nafil/ishtar-lab/pull/13), da unire.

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
| Avvio BAT | Operativo verificato a servizi già attivi | Test --no-browser, nessuna API duplicata; avvio a freddo da provare. Prova del 7/11 sul codice precedente: da ripetere dopo le modifiche del 12/11 a launcher e preparazione |
| Avvio su Linux (script .sh) | Operativo verificato su Ubuntu 26.04 il 12/11 | Preparazione a macchina pulita, avvio, arresto e riavvio con dati conservati, import demo e test; macOS e avvio dopo riavvio del sistema non provati |
| Isolamento servizi | Verificato storicamente | Porte e volumi dedicati, progetto originale preservato |
| Branding Ishtar Lab e logo | Applicato | Nessun sottotitolo Ishtar Hub sotto il nome dell'app |
| Design e navigazione | 28 pagine verificate | Titolo/componenti visibili, non prova dei flussi reali |
| Prodotti e categorie | Operativo verificato | 82 record DEMO in DB, otto categorie |
| Creazione/modifica articolo | Operativo verificato | Prodotto temporaneo creato, verificato e rimosso. Dal 12/11 (proposta satria64) salvataggio «tutto o niente» in un solo workflow, provato con guasti provocati; lucchetto per prodotto e SKU. Dal 13/11 solo i campi cambiati, con conflitto se cambiati altrove |
| Campi configurabili | Operativo verificato / parziale | 14 definizioni; campo numerico altezza provato. Dal 12/11 (proposta satria64) un obbligatorio aggiunto dopo non blocca i prodotti esistenti |
| Quantità inventario | Operativo verificato / parziale | Incremento in tabella, riscontro DB e ripristino. Dal 13/11 (proposta satria64) variazioni sommate con storico del Magazzino, conteggio dalla scheda e dal CSV, in arrivo e riordino nel magazzino; provato con due finestre. Dal 13/11 (PR #8) le stesse regole per la finestra varianti della console e per correzioni e conteggi del Magazzino delle aziende |
| Foto locali | Operativo verificato | Upload e lettura PNG dal bucket dedicato |
| Foto remote | Parziale | Link conservato; download e associazione non verificati |
| CSV da pulsante | Operativo verificato | Anteprima e reimportazione 82 SKU senza duplicati. Dal 12/11 (proposta satria64) l'aggiornamento conserva i dati non presenti nel file e legge i numeri con le migliaia |
| CSV trascinato | Implementato, prova fisica mancante | Handler documentato, non simulare un esito non osservato |
| Server del catalogo spento | Operativo verificato il 12/11 (proposta satria64) | Modifiche in coda salvate al ritorno del server senza coprire quelle fatte altrove, ricollegamento automatico, avviso fisso con il motivo, import bloccato con salvataggi in attesa; provato in Chrome headless con l'API fermata, non su Windows. Due finestre sugli stessi campi: vale l'ultimo salvataggio |
| Varianti multiple nella stessa scheda | Proposto nell'adattatore | API attuale espone la prima variante |
| Movimenti, riserve, depositi | Vendite in cassa nel registro movimenti (20/12) | Vendita e annullo compaiono in /admin/magazzino/movimenti con prima/dopo (provato: vendita #5). Nessuna pagina del pannello mostra ancora lo storico. |
| Dashboard e analisi vendite | Calcolate dagli ordini reali (21/11) | Con gli ordini dal database la home e le analisi del pannello mostrano vendite vere (provato: vendita in cassa di 24 € visibile in «Sales · last 7 days» e nella barra laterale). Il riquadro «Right now / on the shop» è ancora simulato: serve una fonte visite (Plausible o GA4). |
| Visite, conversioni e funnel | Demo / integrazione proposta | Nessuna acquisizione dal sito accertata |
| Ordini, resi e cassa | Collegati (21/11); annullo e resi dalla scheda ordine (21/12) | Rotte portate dalla v2. Vendita in cassa salvata nel DB con scorte scalate e ripristinate all'annullo. Dal 21/12 la scheda ordine ha «Annulla ordine» / «Annulla vendita» con conferma e «Crea reso» (solo dati reali e stati validi), provati con dati di prova poi tolti: annullo, preparazione, spedizione, reso approvato e ricevuto con scorte giuste. Evasione mista (riga riservata e no) divisa in due movimenti, provata sul database. Bozze e incasso non provati con dati reali. Nessun pagamento online. |
| Clienti e segmenti | Operativo verificato (21/11) | Pagina Clienti legge e scrive /admin/clienti: creazione e newsletter provate nel browser. Segmenti calcolati dalla pagina sugli ordini caricati. |
| Anagrafica clienti reale | Collegata, vuota | Il database parte vuoto: import contatti (INT-05) ancora da fare. La città si salva solo con un indirizzo. |
| Commercianti/fornitori | Ingrosso collegato (21/11) | Rivenditori e trattative su /admin/ingrosso; finestra «Aggiungi rivenditore» quando l'elenco è vuoto; creazione trattativa provata. Ordini B2B e listini non ancora nel pannello. |
| Casella dei clienti (CRM) | Backend, pagina «Chats», email e chat del sito verificati (tappe 1–4); codice e UI collegati, account veri assenti | Dal 13/11 (proposte satria64) conversazioni con i clienti nel backend: Telegram ed email del negozio letti ogni minuto (l'email in sola lettura), risposte inviate una sola volta (le email nello stesso filo), risposte rapide, collegamento al cliente. Nel primo pannello la pagina «Chats» con la scheda del cliente e i suoi ordini, attraverso il ponte locale. Dal 14/11 (tappa 4) la chat del sito: widget per il sito del negozio e casella su un progetto Supabase dedicato, letta da Ishtar Lab ogni pochi secondi (`chat-sito/GUIDA.md`). Provato con server Telegram e IMAP finti, Mailpit e la Supabase locale; manca la prova con un bot, una casella e un progetto Supabase veri del negozio. Il 21/11 la pagina Chats ha risposto nel locale ma è vuota: manca la prova con bot, casella, dominio e Supabase reali |
| Sconti, gift card e ingrosso | Collegati (21/11) | Codici: crea/pausa provati nel browser. Carte regalo: emissione, saldo e annullamento (definitivo, con conferma). Spesa minima e nota non salvabili nel backend. |
| Campagne e automazioni | Collegate, invio protetto | Campagne in bozza, duplica, interruttori automazioni; subscriber di invio portati dalla v2, automazioni tutte spente. «Send now» parte solo con testo diverso dall'oggetto; nessun invio eseguito. Statistiche di apertura/clic non ancora misurate. |
| Vetrina online | Pagine collegate; non è un sito pubblicato | Visibilità pagine su /admin/negozio-online. Annuncio e colore restano nel browser. Collezioni nel database dal 20/12. |
| Connettori OAuth/API | 21 connettori; app sviluppatore una volta; Accedi con…, collegamento automatico o chiave guidata | Telegram, casella email e chat del sito portano messaggi in Chats. Shopify, WooCommerce e API personalizzata importano in sola lettura con anteprima (verificato con server finti e sul DB con negozio finto, non con account reali). Gli altri verificano l'accesso. Vedi [[Connettori - accesso semplice e import dai negozi]]. |
| E-commerce, pagamenti, spedizioni | Codice e connettori parziali | Piattaforma/dominio utente non indicati; nessun ciclo ordine-pagamento-stock-spedizione-reso provato |
| Google Search Console | Da collegare | Proprietà e account non indicati; serve OAuth e proprietà del sito verificata. Separata da Merchant Center e GA4 |
| Google Merchant Center | Da collegare | Nessun account/data source/prodotto reale verificato |
| GA4 e conversioni | Demo / da collegare | Nessuna acquisizione visite o purchase/refund riconciliata |
| Costo d'acquisto e negozio online | Corretto il 12/11 (proposta satria64) | Costo solo con il permesso sui margini; scheda interna Ishtar fuori da `/store`; script di pulizia per i prodotti già salvati da eseguire una volta |
| Ricerca mercato | Proposta | Mancano acquisizione, matching e storico delle fonti |
| Backup completo recuperabile | Operativo verificato (21/11) | `tools/backup_ishtar.py`: DB + foto + configurazione; verifica di ripristino su DB e archivio temporanei superata. Copia giornaliera dei dati del browser in `backup/browser`. Ripristino sull'istanza attiva non provato. |
| Licenza personale Ishtar | Testo compilato, perimetro limitato | Titolare Reda Zahloul e recapito presenti; diritti terzi e consegna/accettazione da verificare |

Le verifiche del 21/11 sono limitate ad avvio locale, health API e pagina Chats con richieste CRM riuscite. Le verifiche storiche citate sopra non sono state tutte ripetute; non risultano account esterni configurati. Per il piano completo e le condizioni di uscita: [[Piano collegamento end-to-end]], [[Verifiche e fonti]] e [[Backlog completo]].

Le prove funzionali qui richiamate sono quelle registrate il 7 novembre e, per l'avvio su Linux e le proposte successive, il 12 novembre (verifiche/avvio-linux-2026-11-12.json, correzioni-dati-csv-2026-11-12.json, affidabilita-salvataggi-2026-11-12.json); non sono state tutte rieseguite. Numeri e configurazioni sono una fotografia, non un monitoraggio continuo.

Per le prove: [[Verifiche e fonti]]. Per gli interventi: [[Backlog completo]].
