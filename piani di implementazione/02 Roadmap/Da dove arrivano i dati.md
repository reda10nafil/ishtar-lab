---
title: "Da dove arrivano i dati"
updated: 2026-12-21
type: riferimento
tags: [ishtar-lab, dati, connettori]
---

# Da dove arrivano i dati

Risposta alla domanda del titolare del 21/12/2026: «da dove prende i dati il pannello, bisogna collegarlo a qualcosa?»

**In breve.** Il pannello non è solo grafica. Dietro c'è un backend vero: l'API Medusa (`127.0.0.1:9273`) con il database Postgres, tutto su questo PC. In modalità **«Dati reali»** (indicatore in basso a destra) il pannello legge e scrive nel database. In modalità **«Dati demo»** mostra dati inventati salvati nel browser, che non arrivano mai al database. Oggi il database è quasi vuoto (5 ordini annullati, 0 clienti), per questo nei dati reali le pagine sembrano vuote.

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
| Dashboard | ordini, clienti e prodotti del database | il riquadro delle visite e il contatore «N on the shop» sono **simulati**: serve Google Analytics o un contatore del negozio online |
| Analytics › Sales | **numeri dimostrativi fissi**, anche nei dati reali | da collegare al database (fase 7 del piano di rifacimento) |
| Analytics › Traffic | simulato | Google Analytics 4 / Search Console |

## Cosa serve dal titolare per riempire i dati reali

1. Usare il pannello: cassa, ordini, clienti e spese si salvano già nel database.
2. Collegare un negozio esistente (Shopify o WooCommerce) per importare prodotti, clienti e ordini in sola lettura.
3. Per il sito proprio: hosting HTTPS (decisione in attesa).
4. Per pagamenti online, versamenti e commissioni: un account Stripe.
5. Per visite e traffico: account Google (GA4, Search Console, Merchant Center).

Dettagli dei collegamenti: [[Connettori - accesso semplice e import dai negozi]] e [[Piano collegamento end-to-end]].
