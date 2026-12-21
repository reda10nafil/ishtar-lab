---
title: "Connettori semplici e negozi - passaggio di consegne"
updated: 2026-11-21
type: piano-implementazione
tags: [ishtar-lab, connettori, oauth, shopify, woocommerce]
---

# Connettori semplici e negozi: passaggio di consegne

> **Stato (21/11, sera):** realizzato. Risultato, tabella per fornitore e limiti in [[Connettori - accesso semplice e import dai negozi]]. Le decisioni del titolare sono registrate lì.

Richiesta del titolare del 21 novembre 2026, da realizzare in una sessione nuova (la sessione di completamento della v1 era già lunghissima). Partire da qui, poi leggere AGENTS.md, PROJECT.md, CHANGELOG.md e `_memoria/VAULT-INDEX.md`.

## Cosa vuole il titolare
1. **Tutti e tre i canali:** Shopify, WooCommerce e un e-commerce privato. Quest'ultimo si collega tramite le API del sito.
2. **Shopify** dal connettore, collegando il proprio account.
3. **Connettori semplici al massimo, per tutti i connettori, non solo questi.** Dove è possibile, accesso con login OAuth («Accedi con…») invece di copiare chiavi e segreti.

## Stato del codice (verificato il 21/11)
- **Catalogo connettori:** `backend/piattaforma/packages/api/src/modules/connectors/catalogo.ts` descrive 20 servizi.
  - `accesso: "login"`, cioè OAuth con PKCE e stato: Instagram, Facebook, TikTok, Pinterest, Google, LinkedIn, X, Fatture in Cloud.
  - `accesso: "chiave"`, cioè chiavi incollate: tutti gli altri.
  - I connettori `login` chiedono comunque all'utente `client_id` e `client_secret` di una propria app sviluppatore. È questo il punto che rende il collegamento difficile.
- **Flusso OAuth:**
  - Codice: `oauth.ts` (PKCE, stato salvato come impronta) e `service.ts` (`avviaLogin`, `completaLogin`, `rinnovaScadenze`).
  - Indirizzo di ritorno: `${PUBLIC_BACKEND_URL}/connectors/oauth/callback`; dopo il login si torna a `CONNECTORS_RETURN_URL` (pannello `#/apps`).
  - Segreti cifrati lato server.
- **Shopify (`id: shopify`):** campi `shop` (xxx.myshopify.com), `client_id`, `client_secret`, poi token `client_credentials`. Verifica solo l'accesso, non importa nulla.
- **WooCommerce:**
  - Campi `site`, `consumer_key`, `consumer_secret`; la lettura passa da `rete-pubblica.ts` (`leggiHttpsPubblico`, blocca localhost e IP privati).
  - Questo controllo **non va indebolito**: nei test si usa una fetch iniettata.
- **Nessuna sincronizzazione esiste.** Solo Telegram, casella email e chat del sito hanno flussi (in `modules/conversazioni`).
- **Pannello:**
  - Pagina `frontend/ishtar-lab/connettori/connettori.js`, in italiano, con il badge «cosa fa davvero».
  - Il ponte `catalog_bridge.py` lascia passare solo `/api/connectors[/:id[/test|/login]]`.
- **Dove importare:**
  - I moduli del pannello sono già sul database: `frontend/ishtar-lab/moduli/`, adattatori e test in `verifiche/`.
  - API interne: `/admin/ishtar/catalogo`, `/admin/clienti`, `/admin/ordini`.
  - Gli ordini importati possono restare record con origine esterna; il modello va deciso.

## Vincoli tecnici da chiarire con prove e documentazione ufficiale aggiornata
Verificarli su fonti ufficiali con Context7 o con il web, senza fidarsi della memoria.

- **Un vero «Accedi con…» richiede un'app registrata presso ogni fornitore**, con client id e segreto e un indirizzo di ritorno autorizzato. Due strade possibili:
  - **(a)** Il titolare crea una volta per tutte le app di Ishtar Lab, con una procedura guidata; da quel momento collegare un account significa fare solo login.
  - **(b)** Ishtar Lab diventa un servizio pubblicato, con un'app unica verificata dai fornitori: serve hosting HTTPS e la revisione di Google, Meta e Shopify.
- **Ishtar oggi gira solo su 127.0.0.1.** Bisogna verificare per ogni fornitore se il ritorno OAuth su loopback è ammesso; per esempio Google lo ammette per i client «app desktop». I webhook richiedono comunque un HTTPS pubblico.
- **Shopify:**
  - accesso OAuth di un'app (Partner o Dev Dashboard) che richiede solo il dominio del negozio;
  - in alternativa, app personalizzata con token Admin API;
  - verificare i requisiti attuali (ritorno HTTPS, app non elencata, ambiti `read_products`, `read_orders`, `read_customers`).
- **WooCommerce:**
  - l'endpoint `/wc-auth/v1/authorize` permette un collegamento «con un clic»: l'utente accede a WordPress e approva, e il sito invia le chiavi a `callback_url`;
  - quel callback deve però essere raggiungibile in HTTPS dal sito, quindi in locale non funziona;
  - piano B: procedura guidata per creare le chiavi in WP › Impostazioni › Avanzate › REST API.
- **E-commerce privato:** connettore «API personalizzata».
  - Dati da chiedere: indirizzo base, tipo di autenticazione (chiave in un header, Bearer, Basic oppure OAuth2 client credentials) e percorsi di prodotti, ordini e clienti.
  - Associazione dei campi con anteprima.
  - Stessa protezione di rete pubblica di WooCommerce.

## Proposta di lavoro (da validare)
1. **Ricerca per fornitore**, una tabella con queste voci:
   - login OAuth possibile senza hosting;
   - indirizzo di ritorno ammesso (loopback o HTTPS);
   - cosa deve creare il titolare una volta sola;
   - ambiti minimi necessari;
   - eventuale revisione del fornitore.
   - Classificare ogni connettore in «login con un clic», «login dopo configurazione unica» o «chiave guidata».
2. **Esperienza utente unica nella pagina App e connettori:**
   - pulsante «Accedi con <servizio>» quando l'app è configurata;
   - altrimenti una procedura guidata passo passo, con link diretti, indirizzo di ritorno da copiare e verifica automatica;
   - i campi tecnici restano nascosti in «Avanzate».
3. **Impostazione unica delle app sviluppatore** in un'area protetta dalle impostazioni. Le credenziali dell'app restano lato server, non le si chiede a ogni collegamento.
4. **Import in sola lettura, con anteprima, per Shopify, WooCommerce e API personalizzata:**
   - prodotti, varianti, scorte, ordini e clienti;
   - mappatura degli id esterni, deduplica per SKU ed email verificata, provenienza e ultimo sync;
   - la scrittura verso i siti viene dopo, con un consenso esplicito.
5. **Prove:**
   - server finti o fetch iniettata (`infra/servizio-prova.mjs` è già un servizio di prova);
   - con un account reale solo quando il titolare collega il proprio, senza che l'assistente inserisca credenziali reali.

## Decisioni da chiedere al titolare all'inizio
- **Hosting:** Ishtar resta solo su questo PC oppure va online in HTTPS? La risposta cambia cosa è possibile con un solo login.
- **App sviluppatore:** accetta di creare una volta le app dove servono (Google, Meta, Shopify Partner), con la procedura guidata?
- **E-commerce privato:** quale tecnologia ha il sito e quali API espone? Va bene anche una documentazione.
- **Direzione dei dati:** quale sistema prevale per prodotti, prezzi e scorte?

## Regole
- Prima di modificare il backend o i dati: `python tools/backup_ishtar.py crea` e `verifica`.
- Riavviare solo l'istanza redx.
- Non inserire chiavi reali.
- Lavorare a fette verificabili, mantenendo design e componenti originali.
- A fine lavoro: aggiornare la documentazione ed eseguire il checkpoint (`--cwd C:/Users/reda_/Desktop/redx`).
