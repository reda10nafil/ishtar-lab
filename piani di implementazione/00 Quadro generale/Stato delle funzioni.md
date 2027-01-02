---
title: "Stato delle funzioni"
updated: 2026-12-27
type: documentazione-progetto
tags: [ishtar-lab]
---

# Stato delle funzioni

## Aggiornamento 30 dicembre 2026 (salvataggi, S02)

Una modifica che il server dei dati del negozio non ha confermato non si perde più: resta su questo computer dopo una chiusura,
un crash o un riavvio, si vede nel chip («Dati reali · 2 in attesa») e in «Origine dei dati», col valore voluto accanto a quello
del database, e si manda con «Invia» o si toglie con «Scarta». Il catalogo riprende da solo. Se il database è cambiato nel
frattempo la modifica è segnata «in conflitto» e chiede un secondo clic. Fra due finestre, dopo un salvataggio l'altra rilegge.
Se la risposta si è persa ma il valore è già nel database, l'avviso lo dice. Provato a schermo caso per caso (prove `salvataggi` e
`attese`, compreso il riavvio vero del browser). Restano a S03: una creazione con la risposta persa dice ancora «Non salvato» e,
reinviata, può doppiarsi. Le finestre che scrivono da sole, fuori dal motore e dalla coda del catalogo, non conservano la modifica
se si chiudono in quel momento.

## Aggiornamento 27 dicembre 2026, notte (salvataggi, S01b)

Coi «Dati reali» il pannello dice «salvato» solo dopo la conferma del server dei dati del negozio: le frasi di successo delle
pagine e della board degli ordini aspettano il giro che tocca il loro elenco (o la coda del catalogo) e partono solo se è
riuscito tutto; altrimenti resta «Non salvato». In demo partono subito. Sui campi che il database non ha resta solo «Salvato solo
in questo browser (…)». Provato a schermo su tutte le 31 frasi (prova `frasi-successo`). Restano le perdite alla chiusura e al
crash (S02) e la risposta persa (S03).

## Aggiornamento 26 dicembre 2026, sera (salvataggi, S01a)

Provato a schermo che cosa si perde oggi (prova `salvataggi`, esiti nella issue 01 di `.scratch/salvataggi-desktop`): dopo la
sola conferma del browser la modifica chiusa nei 300 ms prima dell'invio, quella chiusa mentre il server rifiuta e la coda del
catalogo col server fermo; con l'avviso «Non salvato» le risposte 502 e 504; in silenzio la modifica in coda chiudendo senza
conferma (come un crash). Una risposta persa dopo la scrittura dice «Non salvato» anche se il valore è nel database; due finestre
sullo stesso campo: vince l'ultima scrittura, senza avviso. Lo correggono S02 e S03. La copia dei dati del browser non la fanno
più le prove a schermo (facevano uscire le copie vere) e il ponte tiene anche l'ultima di ogni giorno, dal prossimo avvio.

## Aggiornamento 26 dicembre 2026

Piani, ticket 07 chiuso: avvisi espliciti per rete assente, conflitti e salvataggi parziali su tutte le pagine; stato vero di
database, archivio, lavori in sottofondo e spazio su disco con soglie; registro con riferimento e rimedio; fuso del negozio usato
da pannello e server; versione e avvisi dei componenti nella finestra Licenza; «Come si contano i numeri» in Aiuto; Postgres
17.12, Redis e Mailpit fissati per impronta, con inventario e ritorno indietro. Tastiera provata coi tasti veri nei flussi
principali. Restano: colori originali sotto la soglia di contrasto (scelta del titolare), destinatari degli avvisi (account
esterni), testo legale della licenza, fonte e ora in alcuni riquadri.

## Aggiornamento 23 dicembre 2026

Rifacimento sul riferimento esterno chiuso, tranne i ticket 07 (provenienza delle vendite, aspetta il titolare) e 22 (servizi esterni). La demo è separata dai dati veri: niente di ciò che si prova lì arriva al database. Lo stato voce per voce, con prova e cosa manca, sta in [[Backlog completo]] e si aggiorna con `python tools/backlog.py`. La tabella qui sotto è riallineata a oggi; gli aggiornamenti più vecchi restano come storia.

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
| Pannello originale | UI locale operativa; «Dati reali» e «Dati demo» separati (23/12) | Indicatore nella barra in alto. In demo le modifiche restano nel browser e la chat è vuota. Italiano e inglese ovunque. |
| Backend/API locale | Operativo verificato (23/12) | Docker isolato `ishtar-lab-redx`, API `127.0.0.1:9273`, 627 test; non è esposto a Internet. |
| Avvio BAT | Operativo verificato a servizi già attivi | Test --no-browser, nessuna API duplicata; avvio a freddo da provare. Prova del 7/11 sul codice precedente: da ripetere dopo le modifiche del 12/11 a launcher e preparazione |
| Avvio su Linux (script .sh) | Operativo verificato su Ubuntu 26.04 il 12/11 | Preparazione a macchina pulita, avvio, arresto e riavvio con dati conservati, import demo e test; macOS e avvio dopo riavvio del sistema non provati |
| Isolamento servizi | Verificato storicamente | Porte e volumi dedicati, progetto originale preservato |
| Branding Ishtar Lab e logo | Applicato | Nessun sottotitolo Ishtar Hub sotto il nome dell'app |
| Design e navigazione | Operativo verificato (23/12) | Tutte le pagine a sei larghezze, da 1920 a 390, in due lingue; console pulita nelle due modalità. 40 prove a schermo in un lancio solo, con confronto automatico delle catture e prova al tocco emulata in Chromium (piani, ticket 02). Un dito su un telefono vero non è stato provato. |
| Tastiera e contrasto | Tastiera verificata (26/12); contrasto da decidere | Coi tasti veri: il Tab resta nelle finestre e il fuoco torna dov'era, menu con stato aperto e chiuso, errori legati ai campi, board con le frecce, salto al contenuto (prova `tastiera`, in «Dati demo»; coi dati reali e le scritture fermate 19 controlli su 24, gli altri cercano dati demo o scrivono). Contrasto misurato sui punti in 44 viste nei due temi: 64 regole di colore originali sotto AA e due stili d'anello deboli, elencati al titolare («Accessibilità - colori sotto soglia»). Controllato sull'albero di accessibilità di Chromium, non con un lettore di schermo vero. |
| Avvisi di salvataggio e modifiche in attesa | Operativo verificato (30/12) | Rete assente, conflitto, successo parziale, server che torna o spento all'apertura, cambio di pagina con un salvataggio in attesa (prova `rete-assente`). Coi dati reali le frasi di successo partono solo dopo la conferma del server (S01b, prova `frasi-successo`). Ciò che il server non ha confermato resta sul PC e si vede in «Origine dei dati», con «Invia» e «Scarta» (S02, prove `salvataggi` e `attese`: chiusura, crash, riavvio, 502 e 504, server fermo, anche all’apertura, due finestre, conflitto, creazioni ed eliminazioni). Una risposta persa dopo la scrittura si riconosce dalla rilettura; resta a S03 quella di una creazione. |
| Stato dei servizi | Operativo verificato (25/12); destinatari mancanti | Database, archivio dei file, lavori in sottofondo e spazio su disco in Impostazioni › Dati e in Aiuto, soglie scritte dall'utente, campanella (prova `salute`). Email e Telegram per gli avvisi aspettano gli account. |
| Prodotti e categorie | Operativo verificato (24/12) | 82 record DEMO in DB, otto categorie. Un dimostrativo non si pubblica finché il prezzo non è confermato (chi e quando); prezzi e costi non confermati restano fuori da margini, valore del magazzino e costo del venduto (piani, ticket 04). Gli 82 sono tutti da confermare: dalla scheda uno alla volta o, dal ticket 06, in blocco dalla barra dei prodotti scelti (solo se lo decide il titolare); dal ticket 05 si ferma anche l'importazione CSV della console Medusa. |
| Creazione/modifica articolo | Operativo verificato | Prodotto temporaneo creato, verificato e rimosso. Dal 12/11 (proposta satria64) salvataggio «tutto o niente» in un solo workflow, provato con guasti provocati; lucchetto per prodotto e SKU. Dal 13/11 solo i campi cambiati, con conflitto se cambiati altrove |
| Campi configurabili | Operativo verificato (24/12) | 14 definizioni; unità, minimo e massimo, tipo composizione; controlli per tipo sul server e nel pannello; otto modelli per categoria da aggiungere con un clic (piani, ticket 04). Limiti e unità si scelgono solo creando un campo. Dal 12/11 (proposta satria64) un obbligatorio aggiunto dopo non blocca i prodotti esistenti. |
| Quantità inventario | Operativo verificato | Quantità, punto di riordino, «Riordina» e «Ricevi» salvati nel database (T17). La scheda mostra una sola variante; con più depositi la quantità è bloccata. Dal 13/11 (proposta satria64) variazioni sommate con storico del Magazzino, conteggio dalla scheda e dal CSV, in arrivo e riordino nel magazzino; provato con due finestre. Dal 13/11 (PR #8) le stesse regole per la finestra varianti della console e per correzioni e conteggi del Magazzino delle aziende |
| Foto locali | Operativo verificato (24/12) | Una foto per richiesta dalla rotta del server, che legge tipo e misure dai byte (PNG, JPG, WebP, al massimo 10 MB), sceglie il nome e non fa doppioni; registro delle foto caricate. «Foto dal computer» le abbina per SKU, nome o impronta; le foto senza prodotto si tolgono solo su conferma (piani, ticket 05). |
| Foto remote | Parziale | Link conservato; download e associazione non verificati |
| CSV da pulsante | Operativo verificato (24/12) | Anteprima con le differenze e reimportazione 82 SKU senza duplicati. Ogni importazione è un lotto sul server, ripresa e annullabile, con resoconto; profili dei fornitori con versioni (piani, ticket 05). Dal 12/11 (proposta satria64) l'aggiornamento conserva i dati non presenti nel file e legge i numeri con le migliaia |
| Esportazione del catalogo | Operativo verificato (24/12) | CSV e XLSX da «Importa ed esporta», dai valori letti al momento: campi personalizzati, una riga per variante, costi solo con i permessi. Il CSV degli 82 prodotti veri reimportato non cambia nulla; l'XLSX si apre in Excel (piani, ticket 05). |
| Modifiche in blocco | Operativo verificato (25/12) | Nel catalogo, vista a elenco, spunte per riga e per tutti i mostrati; la barra cambia stato, prezzo (valore o percentuale, ai centesimi) o un attributo valido per tutti i prodotti scelti, e conferma in blocco i prezzi dimostrativi. Anteprima di ogni prodotto prima di scrivere; un prodotto alla volta con il valore di partenza (412 se cambiato altrove, le altre righe vanno avanti); storico in «Importa ed esporta» con annullamento. Fino a 1000 prodotti; niente spunte sotto i 760 px; in «Dati demo» la finestra non si apre. Gli 82 prezzi veri restano da confermare finché il titolare non lo decide (piani, ticket 06). |
| CSV trascinato | Implementato, prova fisica mancante | Stessa lettura del pulsante; il trascinamento da Esplora file va provato a mano. |
| Server del catalogo spento | Operativo verificato il 12/11 (proposta satria64) | Modifiche in coda salvate al ritorno del server senza coprire quelle fatte altrove, ricollegamento automatico, avviso fisso con il motivo, import bloccato con salvataggi in attesa; provato in Chrome headless con l'API fermata, non su Windows. Due finestre sugli stessi campi: vale l'ultimo salvataggio |
| Varianti multiple nella stessa scheda | Proposto nell'adattatore | API attuale espone la prima variante |
| Movimenti, riserve, depositi | Operativo verificato (24/12); depositi solo nel server | In Prodotti › Inventario: storico completo con prima, dopo, motivo e autore; riserve con scadenza facoltativa, liberate da sole; conteggio guidato con approvazione e verbale CSV (piani, ticket 03). Provato su una copia del database e a schermo. Nessuna pagina gestisce ancora i depositi. |
| Dashboard e analisi vendite | Calcolate dagli ordini reali (23/12) | Dashboard e Analisi leggono solo gli ordini del database; obiettivo del mese; nessuna visita inventata (T13, T16). Totali, sconti e rimborsi uguali al centesimo al database su quindici ordini di prova, in una copia temporanea (piani, ticket 01). Nel database vero ci sono solo cinque vendite di prova annullate. |
| Visite, conversioni e funnel | Non misurate | Nei «Dati reali» la pagina lo dice; in demo sono numeri di esempio. Serve GA4 o un contatore del sito. |
| Ordini, resi e cassa | Operativo verificato (23/12) | Elenco, bacheca, distinta stampabile, bozze eliminabili, resi online e al banco con scelta fra rimettere in vendita e scartare, rimborsi, sconti. Scheda, elenco e resi mostrano quanto ha pagato il cliente, IVA compresa. Provati dal vivo su una copia temporanea del database. Nessun pagamento online. |
| Clienti e segmenti | Operativo verificato (23/12) | Gruppi esclusivi con soglie regolabili, scheda con telefono, note e ultimi ordini (T09); recensioni con risposta, avviso ed eliminazione (T10, T23). Consenso alle email con fonte, finalità, data e storia; chi si toglie resta escluso anche se eliminato o reimportato (piani, ticket 10a, 2/1). |
| Anagrafica clienti reale | Collegata, vuota | Il database parte vuoto: import contatti (INT-05) ancora da fare. La città si salva solo con un indirizzo. |
| Commercianti/fornitori | Ingrosso collegato | Rivenditori, trattative e fatture. Listini e ordini B2B non ancora nel pannello; niente anagrafica fornitori. |
| Casella CRM Chats | Codice e UI provati con risposte finte (T20) | Telegram, email e chat del sito pronti; manca la prova con un canale vero. Dal 13/11 (proposte satria64) Telegram ed email del negozio letti ogni minuto (l'email in sola lettura), risposte inviate una sola volta (le email nello stesso filo), risposte rapide, collegamento al cliente. Dal 14/11 (tappa 4) la chat del sito: widget e casella su un progetto Supabase dedicato (`chat-sito/GUIDA.md`). Provato con server Telegram e IMAP finti, Mailpit e la Supabase locale |
| Sconti, gift card e ingrosso | Operativo verificato (23/12) | Codici con ordine minimo controllato da carrello e cassa, vendite e sconto per codice (T19); sconti giusti con e senza IVA (T23). Carte regalo con saldo e movimenti, annullamento definitivo; alla cassa non si possono ancora usare. |
| Campagne e automazioni | Collegate, invio protetto | Bozze, codice collegato, budget, durata, «Termina ora» (T19). Campagne e benvenuto ricontrollano il consenso di ogni destinatario (2/1). Automazioni spente, nessun invio eseguito; aperture e clic non misurati. |
| Vetrina online | Pagine collegate; non è un sito pubblicato | Visibilità pagine su /admin/negozio-online. Annuncio e colore restano nel browser. Collezioni nel database dal 20/12. |
| Connettori OAuth/API | Collegabili; nessun account vero | «Verifica» e «Scollega» (T21). Shopify, WooCommerce e API importano in sola lettura con anteprima, provati con negozi finti; gli altri servizi verificano solo l’accesso. Vedi [[Connettori - accesso semplice e import dai negozi]]. |
| E-commerce, pagamenti, spedizioni | Codice e connettori parziali | Piattaforma/dominio utente non indicati; nessun ciclo ordine-pagamento-stock-spedizione-reso provato |
| Google Search Console | Da collegare | Proprietà e account non indicati; serve OAuth e proprietà del sito verificata. Separata da Merchant Center e GA4 |
| Google Merchant Center | Da collegare | Nessun account/data source/prodotto reale verificato |
| GA4 e conversioni | Da collegare | Nessuna acquisizione di visite, acquisti o rimborsi. |
| Finanze, spese e fatture | Operativo verificato (23/12) | Conto per periodo, spese con file della ricevuta, registro delle fatture ai rivenditori non fiscale (T12, T23). Versamenti e commissioni aspettano un fornitore di pagamenti. |
| Costo d'acquisto e negozio online | Corretto il 12/11 (proposta satria64) | Costo solo con il permesso sui margini; scheda interna Ishtar fuori da `/store`; script di pulizia per i prodotti già salvati da eseguire una volta |
| Ricerca mercato | Proposta | Mancano acquisizione, matching e storico delle fonti |
| Backup completo recuperabile | Operativo verificato (21/11) | `tools/backup_ishtar.py`: DB + foto + configurazione; verifica di ripristino su DB e archivio temporanei superata. Copia giornaliera dei dati del browser in `backup/browser`: dal 26/12 non la fanno le prove a schermo e il ponte tiene le ultime 30 più l'ultima di ognuno degli ultimi 30 giorni (prova `salvataggi`, `test_ponte_copie.py`); dal 30/12 comprende le modifiche in attesa. Ripristino sull'istanza attiva non provato. |
| Licenza personale Ishtar | Testo compilato, perimetro limitato | Titolare Reda Zahloul e recapito presenti; diritti terzi e consegna/accettazione da verificare |

Non risultano account esterni configurati. Le prove del 23/12 sono nei ticket del rifacimento e in CHANGELOG.md; le verifiche più vecchie citate sopra non sono state tutte ripetute. Per il piano completo e le condizioni di uscita: [[Piano collegamento end-to-end]], [[Verifiche e fonti]] e [[Backlog completo]].

Le prove funzionali qui richiamate sono quelle registrate il 7 novembre e, per l'avvio su Linux e le proposte successive, il 12 novembre (verifiche/avvio-linux-2026-11-12.json, correzioni-dati-csv-2026-11-12.json, affidabilita-salvataggi-2026-11-12.json); non sono state tutte rieseguite. Numeri e configurazioni sono una fotografia, non un monitoraggio continuo.

Per le prove: [[Verifiche e fonti]]. Per gli interventi: [[Backlog completo]].
