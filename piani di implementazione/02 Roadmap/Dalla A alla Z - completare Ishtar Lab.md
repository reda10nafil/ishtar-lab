---
title: "Dalla A alla Z - completare Ishtar Lab"
updated: 2026-11-21
type: piano-implementazione
tags: [ishtar-lab, roadmap, consigli]
---

# Dalla A alla Z: completare Ishtar Lab

Stato al 21 novembre 2026 (sera), dopo il lavoro descritto in CHANGELOG.md. Si legge dall'alto: ogni passo sblocca il successivo.

## Dove siamo

**Funziona davvero (provato):**
- Catalogo e magazzino sul database: 82 prodotti DEMO, foto, CSV, campi configurabili.
- Backup completo con prova di ripristino: `python tools/backup_ishtar.py crea`, poi `verifica <cartella>`. Ogni giorno il pannello salva anche una copia dei dati del browser.
- Backend commerciale completo: ordini, cassa, resi, bozze, evasioni, analisi, marketing, negozio online (portati dalla versione 2). Regione Italia in EUR con IVA 22% e opzione «Ritiro in negozio».
- Pannello originale in modalità «dati reali». Usano il database: clienti, ordini, bozze, resi, carte regalo, sconti, rivenditori, trattative, campagne, automazioni, pagine, impostazioni, team, avvisi, registro, assistenza e app.
- Vendita in cassa salvata nel database, con scorte e dashboard aggiornate.
- Chats: CRM pronto per Telegram, casella email e chat del sito; servono gli account.

**Collegato ma ancora vuoto o da completare:**
- Clienti, ordini e rivenditori esistono nel database, ma mancano i dati veri.
- Le collezioni restano nel browser: il backend non ha ancora rotte per salvarle.
- Il riquadro «Right now / persone sul sito» è simulato.
- 17 connettori su 20 salvano solo le credenziali; nessuna sincronizzazione.

## Passi consigliati, in ordine

### A. Proteggere i dati (subito, 5 minuti)
1. Avviare Ishtar Lab ed eseguire `python tools/backup_ishtar.py crea` poi `verifica` sull'ultima cartella.
2. Copiare la cartella `backup/` su un disco esterno o un cloud privato. Contiene password e dati: non pubblicarla.

### B. Decisioni che solo il titolare può prendere
Senza queste scelte i collegamenti esterni non si possono costruire bene:
1. **Sito di vendita:** Shopify, WooCommerce o il negozio online di Ishtar Lab? Indicare anche il dominio e chi lo gestisce.
2. **Fonte dei dati veri:** dove sono oggi prodotti, giacenze, clienti e commercianti (file, sito, gestionale)? E quale fonte vale in caso di conflitto?
3. **Uso solo da questo PC oppure online:** i webhook e alcuni accessi OAuth richiedono un indirizzo HTTPS pubblico, cioè un hosting con costo mensile.
4. **Account disponibili:** Google (Search Console, GA4, Merchant Center), Meta Business, bot Telegram dedicato, casella email del negozio, Stripe, Sendcloud.
5. **Regole commerciali:** prezzi di spedizione reali (oggi esiste solo il ritiro gratuito), paesi di vendita, resi, prezzi con o senza IVA.

### C. Mettere i dati veri (dopo B.2)
1. Pubblicare i prodotti reali: dalla scheda prodotto, stato **attivo**. La cassa e gli ordini vendono solo prodotti pubblicati; gli 82 DEMO sono in bozza.
2. Sostituire i DEMO con il CSV reale (pulsante Importa nel Catalogo) e verificare SKU, prezzi e giacenze.
3. Importare clienti e commercianti dalla fonte scelta (lavoro INT-05, da sviluppare con anteprima e controllo dei duplicati).
4. Impostare nelle Impostazioni del pannello: email del negozio, telefono, indirizzo, partita IVA e obiettivo giornaliero.

### D. Vendere (dopo C)
1. Cassa: provare una vendita vera e l'annullo; controllare scontrino e scorte.
2. Ordini online e bozze: servono clienti con indirizzo e opzioni di spedizione a pagamento (da creare con prezzi reali).
3. Pagamenti online: collegare Stripe in modalità test e sviluppare la riconciliazione (VEN-04). Oggi il pagamento della cassa si registra a mano.

### E. Collegare i canali (dopo B.1, B.3, B.4)
1. **Primo canale CRM:** Telegram è il più semplice. Creare un bot dedicato con @BotFather e inserire il token in App e connettori: i messaggi arrivano in Chats senza esporre il PC.
2. **Sito:** importare prodotti e ordini dal sito scelto, prima in sola lettura (INT-06), poi con aggiornamenti continui (INT-07).
3. **Google:** tre collegamenti separati. Search Console per la SEO, GA4 per visite e conversioni (sostituisce il riquadro simulato), Merchant Center per Google Shopping.
4. **Email marketing:** prima consensi e disiscrizione, poi una campagna di prova a sé stessi. L'invio dal pannello parte solo se la campagna ha un testo vero.

### F. Rendere solido il software
1. **Codice sorgente del pannello:** è un bundle compilato. Per farlo crescere a lungo serve una base sorgente mantenibile (UX-02), dopo aver chiarito i diritti sul frontend recuperato (LEG-02).
2. **Allineare GitHub:** la copia operativa `redx` contiene modifiche (moduli, ponte, rotte portate) che non sono nel repository `backend/`. Prima di pubblicare, confrontarle e portarle con una pull request.
3. **Test automatici dei flussi completi** (UX-04) e monitoraggio di code e servizi (OPS-10).
4. **Legale:** completare LEG-01…05 prima di distribuire il software a terzi.

## Limiti noti da ricordare

- **Collezioni:** restano nel browser finché non esistono rotte di scrittura nel backend.
- **Cassa:** le vendite scalano le scorte ma non compaiono nel registro movimenti del magazzino.
- **Carte regalo:** il database non sa sospenderle. Spegnerle le annulla in modo definitivo e azzera il saldo; il pannello chiede conferma.
- **Codici sconto:** la spesa minima e la nota non si salvano nel database.
- **Ordini nel pannello:** non si possono annullare né creare resi; queste azioni esistono nelle API ma non nell'interfaccia originale.
- **Passaggio demo/reale:** dall'indicatore in basso a destra. Tornare alla demo rimette i dati dimostrativi del browser; il database non viene toccato.

Vedi anche [[Piano collegamento end-to-end]], [[Backlog completo]] e [[Stato delle funzioni]].
