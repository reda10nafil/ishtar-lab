---
title: "Da dove arrivano i dati"
updated: 2026-12-23
type: riferimento
tags: [ishtar-lab, dati, connettori]
---

# Da dove arrivano i dati

Risposta alla domanda del titolare del 21/12/2026: «da dove prende i dati il pannello, bisogna collegarlo a qualcosa?»

**In breve.** Il pannello non è solo grafica. Dietro c'è un backend vero: l'API Medusa (`127.0.0.1:9273`) con il database Postgres, tutto su questo PC. In modalità **«Dati reali»** (indicatore nella barra in alto) il pannello legge e scrive nel database. In modalità **«Dati demo»** mostra dati inventati salvati nel browser, che non arrivano mai al database. Oggi il database è quasi vuoto (5 ordini annullati, 0 clienti), per questo nei dati reali le pagine sembrano vuote.

## Sezione per sezione

| Sezione | Da dove arrivano i dati reali | Collegamento esterno necessario? |
|---|---|---|
| Prodotti, scorte, collezioni | database (catalogo Medusa) | no; import da Shopify, WooCommerce o API personalizzata quando colleghi un negozio |
| Ordini, bozze, resi | database: vendite in cassa, ordini creati dal pannello, bozze | per gli ordini del sito: il negozio online (hosting HTTPS) oppure l'import da Shopify/WooCommerce |
| Clienti, segmenti | database (clienti Medusa) | no; arrivano anche con gli ordini e con gli import |
| Recensioni | database (modulo `recensioni`), oggi inserite dal pannello | per quelle dei clienti: rotta pubblica del negozio online (dopo l'hosting) o import da Google/Trustpilot |
| Finances › Profit & loss | incassi e rimborsi degli ordini nel database, più le spese registrate a mano | no |
| Finances › Payouts, commissioni | **nessuna fonte oggi** | Stripe (o altro sistema di pagamento) |
| Finances › Expenses | database (modulo `spese`), registrate a mano | facoltativo: Fatture in Cloud per i documenti dei fornitori |
| Invoices | database (modulo `fatture`), registro dei crediti verso i rivenditori, non fiscale | fattura elettronica e IVA: decisione del titolare (regime IVA) |
| Ingrosso (rivenditori, trattative) | database | no |
| Sconti, carte regalo | database | no |
| Marketing (campagne, automazioni) | database; **nessun invio reale** | per inviare: un servizio email (per esempio Resend) e il consenso dei clienti |
| Chats (omnicanale) | database (modulo `conversazioni`) | Telegram, casella email e chat del sito hanno già il flusso; WhatsApp, Instagram e Messenger oggi solo la prova delle credenziali |
| App e connettori | database (credenziali cifrate) | sono i collegamenti stessi: 20 servizi, nessuno collegato agli account del titolare |
| Impostazioni, team, avvisi, registro, assistenza | database | no |
| Dashboard | ordini, clienti e prodotti del database; obiettivo del mese dalle Impostazioni | per le visite: Google Analytics o un contatore del negozio online. Nei dati reali non si mostra nessun numero simulato (T13, T16, T24) |
| Analytics › Sales | ordini del database (dal 23/12) | no |
| Analytics › Traffic | **nessuna fonte oggi**: la pagina lo dice, niente numeri inventati | Google Analytics 4 / Search Console |

## Cosa serve dal titolare per riempire i dati reali

1. Usare il pannello: cassa, ordini, clienti e spese si salvano già nel database.
2. Collegare un negozio esistente (Shopify o WooCommerce) per importare prodotti, clienti e ordini in sola lettura.
3. Per il sito proprio: hosting HTTPS (decisione in attesa).
4. Per pagamenti online, versamenti e commissioni: un account Stripe.
5. Per visite e traffico: account Google (GA4, Search Console, Merchant Center).

Dettagli dei collegamenti: [[Connettori - accesso semplice e import dai negozi]] e [[Piano collegamento end-to-end]].

## Riquadri: fonte e ora (ANA-05, 26/12/2026)

Una riga sotto il riquadro dice da dove vengono i numeri e di quando sono: «Aggiornato alle 10:42», «Non aggiornato: ultima
lettura alle 10:40» (l'ultima lettura non è riuscita: numeri di prima, l'ora non avanza), «Lettura dal database…», «Non letto
dal database: dati salvati nel browser», «Visite non misurate», o nella demo «Dati demo del browser» (`moduli/letture.mjs`,
`moduli/aggiornato.js`). Elenco preso dalle pagine vere con `tools/prove-schermo/censimento-riquadri.js`: 36 pagine a 1440,
in demo e con «Dati reali», stesso risultato (uscita completa in `outputs/prove-07/riquadri-demo.json` e `-reale.json`). Le
dodici pagine in cui il censimento non ha riconosciuto riquadri (preparazione, bozze, catalogo, persone, accrediti, carte
regalo, cassa, chat, app, impostazioni del negozio) sono state lette a parte, dal testo della pagina.

| Pagina | Con la riga | Senza la riga | Perché senza |
|---|---|---|---|
| Dashboard | Vendite per canale (riquadro grande); Adesso, con l'obiettivo del mese; Ultimi ordini; Coda di preparazione (l'ora è nel sottotitolo) | Ordini, Ordine medio, Conversione, Di ritorno; Più venduti; Quasi finiti | **da fare**: i quattro numeri sono riquadri del kit con il testo fisso sotto il numero; Più venduti e Quasi finiti non l'hanno ancora |
| Dashboard | | Attività del team; Spunto | per scelta: registro con l'ora su ogni riga; un consiglio scritto, non un numero |
| Analisi › Vendite | Ricavi per canale, Mese per mese, I più redditizi; Ricavi, Ordini, Scontrino medio e Pezzi venduti con la riga del periodo sopra di loro | — | |
| Analisi › Visite | Visite e Da dove arrivano («Visite non misurate» con i dati reali); Quando si compra; Visite, Conversione e Ricavo per visita con la riga del periodo | Ordini online, con «Dati reali» | **da fare**: è un numero del database, ma la riga del periodo sopra di lui dice «Visite non misurate», che vale per le visite |
| Analisi › Report | — | Vendite · ultimi 30 giorni | **da fare** |
| Ordini › Tutti e Resi | — | Da preparare, Pronti da spedire, Non pagati, Resi aperti; nei resi: aperti, rimborsato, motivo principale, Resi, Perché tornano indietro | **da fare** |
| Prodotti › Collezioni e Scorte | — | Pezzi venduti per collezione; i quattro riquadri delle scorte e la tabella | **da fare** |
| Clienti › Segmenti e Recensioni | — | schede dei segmenti; Voto medio, Da approvare, Voti delle pubblicate | **da fare** |
| Finanze e Fatture | — | Incassi trattenuti, Spese, Da incassare, Saldo (con il margine), Entrate e uscite, Dove sono andati, Estratto; Da incassare, Scadute, Incassato in 30 giorni, Giorni medi di incasso, Fatture ai rivenditori, Conti dei rivenditori | **da fare**; la definizione del margine in Aiuto lo dice |
| Sconti › Codici, Marketing › Campagne, Canali › Ingrosso | — | i tre riquadri dei codici; Incassato dalle campagne, Tasso di apertura, Iscritti, Prossimo invio, Quanto ha reso ogni invio; i quattro totali delle trattative | **da fare** |
| Canali › Negozio online | — | In visita ora | per scelta: nella demo dice «numeri d'esempio», con «Dati reali» che le visite non sono ancora misurate |
| Impostazioni › Dati | Stato del server, con la sua ora («Controllato alle …») | Dati demo / Dati del negozio; Attività recente | per scelta: la prima è la modalità stessa; l'attività ha l'ora su ogni riga |
| Ordini › Preparazione, Canali › Cassa, Sconti › Carte regalo | — | conteggi e importi della preparazione («Da preparare 6 · 486 €»); «Oggi in cassa 114 € · 2 vendite»; «163,00 € ancora da spendere su 3 carte regalo» | **da fare** |
| Intestazioni di Ordini, Prodotti, Clienti | — | «582 ordini negli ultimi 30 giorni», «82 articoli · 1 in vendita», «160 clienti e 8 rivenditori» e i conteggi dei filtri | da decidere: contano l'elenco della pagina, letto insieme a lui |
| Finanze › Accrediti, Chat, App e connettori | — | nessun numero del negozio | per scelta: la pagina dice a parole che manca un sistema di pagamento o che le chat si vedono solo con i dati reali; i prezzi delle app sono listini dei servizi |
| Pagine di lavoro: bozze, catalogo, persone, automazioni, negozio online, spese, impostazioni, aiuto | — | schede di record e moduli | per scelta: non sono indicatori; i record si rileggono all'apertura e dopo ogni salvataggio fatto qui |
| Menu e barra in alto | — | anello di oggi; contatore «online» | anello: **da fare** (poco spazio, stessi ordini della Dashboard); contatore: simulato solo nella demo, con «Dati reali» non compare |

**Stato di ANA-05: parziale.** Fatto: la riga in Dashboard e Analisi; demo, dati reali, zero, assente ed errore riconoscibili
(ticket 13, 16, 24); l'elenco qui sopra. Manca la riga nei riquadri segnati «da fare»: prima quelli della Dashboard (il criterio
la nomina; per Più venduti la via è breve, perché il sottotitolo viene già dal modulo come quello della coda), poi Finanze e
Fatture, dove si legge il margine.
