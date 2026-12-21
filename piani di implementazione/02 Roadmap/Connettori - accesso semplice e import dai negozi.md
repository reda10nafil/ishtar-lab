---
title: "Connettori - accesso semplice e import dai negozi"
updated: 2026-11-21
type: stato-implementazione
tags: [ishtar-lab, connettori, oauth, shopify, woocommerce, import]
---

# Connettori: accesso semplice e import dai negozi

Realizzato il 21 novembre 2026 (sera) a partire da [[Connettori semplici e negozi - passaggio di consegne]]. Fonti ufficiali complete, con indirizzi e date, in `99 Fonti/Connettori 2026-11-21/` (tre file).

## Decisioni del titolare (21/11)
- **Hosting:** per ora solo questo PC; online in HTTPS più avanti. Il codice è pronto: quando `PUBLIC_BACKEND_URL` diventa HTTPS, i login «solo online» si accendono da soli.
- **App sviluppatore:** il titolare accetta di crearle una volta, con la guida.
- **E-commerce privato:** ha API REST documentate. La documentazione non è ancora arrivata: il connettore è generico e configurabile.
- **Chi prevale:** Ishtar Lab. L'import non sovrascrive mai prezzi, scorte o nomi già presenti; mostra le differenze.

## Tabella per fornitore
«Locale» = Ishtar solo su questo PC (ritorno `http://127.0.0.1:9273/...`). «Online» = Ishtar in HTTPS.

| Fornitore | Login in locale | Cosa crea il titolare una volta | Permessi minimi | Revisione del fornitore |
|---|---|---|---|---|
| Shopify | No login nel browser: **token automatico** (client credentials, 24 h, si rinnova da solo). Login online | App nel Dev Dashboard, stessa organizzazione del negozio, installata | read_products, read_inventory, read_orders, read_customers (+ read_all_orders oltre 60 giorni) | No per un'app propria; i dati protetti dei clienti vanno selezionati nell'app |
| WooCommerce | No: `/wc-auth` vuole un callback HTTPS raggiungibile dal sito. **Chiave guidata** (permessi Lettura) | Chiave REST in WP › WooCommerce › Impostazioni › Avanzate | Lettura | No |
| API personalizzata | Chiave/Bearer/Basic/OAuth2 client credentials | Dipende dal sito | Lettura | — |
| Google (Merchant, GA4, YouTube) | **Sì**, client «Applicazione web» con l'URI esatto 127.0.0.1 | Progetto Cloud, schermata di consenso (Esterno, sé stessi come test), client web, API abilitate | content, analytics.readonly, youtube.upload, openid email | In modalità Test il consenso dura 7 giorni; verifica solo per app pubbliche |
| Instagram / Facebook | No: le app Business non hanno modalità sviluppo e il ritorno vuole HTTPS | App Business con Instagram login / Facebook Login for Business | instagram_business_*, pages_*, catalog_management | App Review solo per utenti esterni all'app |
| WhatsApp | Chiave guidata: token permanente di un utente di sistema | App WhatsApp, utente di sistema | whatsapp_business_messaging, _management | — (messaggi in arrivo solo con HTTPS) |
| TikTok | **Sì**, piattaforma Desktop (PKCE esadecimale) | App con Login Kit (Desktop) e Content Posting API, sandbox | user.info.basic, video.publish, video.list | Senza audit i video restano privati |
| Pinterest | **Sì**, ritorno su `localhost` | App + accesso Trial | boards, pins, user_accounts | Trial: pin visibili solo al titolare; Standard con video |
| LinkedIn | No (il flusso web vuole HTTPS) | App con OIDC e Share on LinkedIn | openid, profile, w_member_social | Pagine aziendali solo con Community Management API |
| X | **Sì**, solo `127.0.0.1` | Web App nella console X | tweet.read/write, users.read, offline.access | Nessuna; ogni chiamata costa crediti prepagati |
| Stripe | Chiave guidata (chiave con limitazioni rk_ in lettura) | Chiave ristretta | Lettura saldo e pagamenti | «Accedi con Stripe» solo per app pubbliche approvate |
| Sendcloud | Chiave guidata (API v3) | Integrazione «Sendcloud API» | — | — |
| Fatture in Cloud | **Sì**, ritorno su `localhost` | App privata OAuth 2.0 con la propria email ammessa | entity.clients:r, issued_documents.invoices:r | No per app privata |
| Brevo | Chiave guidata | Chiave API | — | — (attenzione al blocco degli IP sconosciuti) |
| Resend | Chiave guidata (una chiave «solo invio» ora risulta valida) | Chiave API | sending access | — (OAuth con registrazione dinamica: possibile miglioria) |
| Plausible | Chiave guidata (Stats API v2, piano Business) | Chiave «Stats API» | — | — |
| Anthropic | Chiave guidata | Chiave limitata a un workspace, con scadenza | — | Nessun login per app di terzi |

## Cosa è stato realizzato
- **App sviluppatore inserita una volta** (tabella `connector_app`, cifrata): resta anche scollegando l'account. In alternativa può stare nella configurazione del server (`CONNECTORS_APP_<ID>_CLIENT_ID` e `_CLIENT_SECRET`), utile quando Ishtar sarà online.
- **Pagina App e connettori:** ogni scheda dice come si collega (Accedi con…, collegamento automatico, login disponibile online, chiave guidata) e cosa fa davvero. Nel dialogo: passo 1 app sviluppatore con guida, link e indirizzo di ritorno da copiare; passo 2 collegamento; campi tecnici in «Avanzate».
- **Shopify:** dominio + Client ID/secret una volta, poi «Collega»: il server ottiene e rinnova il token. Online: «Accedi con Shopify» con firma HMAC verificata.
- **Import in sola lettura con anteprima** da Shopify, WooCommerce e API personalizzata: prodotti con varianti e scorte, clienti, ordini. Legami esterni (`collegamento_esterno`), deduplica per legame, SKU ed email, provenienza nei metadati, applicazione a pezzi e ripetibile senza doppioni.
- **Regole dell'import:**
  - ogni variante esterna diventa un prodotto del pannello (una riga per SKU), in bozza, con taglia e colore dalle opzioni;
  - una variante senza SKU riceve uno SKU generato (`SHOPIFY-…`, `WOO-…`, `API-…`);
  - prodotti senza categoria Ishtar: categoria scelta nell'anteprima, oppure non importati;
  - clienti con newsletter spenta (il consenso del negozio resta nei metadati), quindi nessuna email di benvenuto;
  - ordini come record esterni (`ordine_esterno`): non toccano scorte, numerazione, dashboard o eventi.
- **Correzioni dalla ricerca:** TikTok desktop, Pinterest e Fatture in Cloud su localhost, Fatture in Cloud con token in JSON e permessi in sola lettura, X senza client_id nel corpo, Instagram con risposta in `data[]`, Plausible v2, Sendcloud v3, Stripe con chiave ristretta, Resend «solo invio».

## Verifiche
- Test backend: 474 superati (erano 412), tra cui rete pubblica estesa, app e modi di accesso, lettori con server finti HTTP veri, confronto e import ripetuto. Test della copia repository 148, pannello 118, ponte 7.
- Prova sul database vero con un negozio finto iniettato: 11 controlli superati e pulizia completa (`verifiche/import-finto-2026-11-21.json`).
- Rotte dal ponte: app salvata e rimossa, login X costruito con PKCE, WooCommerce e API personalizzata su domini inesistenti respinti come non raggiungibili; nessun dato lasciato.
- **Prova dal vivo senza account** (API personalizzata con l'API pubblica di test DummyJSON):
  - verifica e anteprima di 194 prodotti, 208 clienti e 208 ordini;
  - import di 3 elementi per tipo senza doppioni, poi pulizia (`verifiche/prova-reale-api-2026-11-21.json`).
- **Query Shopify** validate con il parser GraphQL contro lo schema 2026-10.
- **Non provato con account reali:** Shopify, WooCommerce e il sito privato aspettano le credenziali del titolare. L'API personalizzata è verificata solo con server finti.

## Limiti
- La console di supporto (`apps/console`, non usata) aspetta ancora `client_id` tra i campi del collegamento: va adattata se tornerà in uso.
- Avviso «da verificare al primo collegamento» su Shopify, Stripe, WhatsApp, TikTok e API personalizzata.
- Gli ordini importati non compaiono ancora nella pagina Ordini del pannello: sono nel database (`ordine_esterno`).
- Più varianti nella stessa scheda prodotto: rimandato (vedi `PIANO-INVENTARIO.md`).
- Nessuna sincronizzazione automatica né scrittura verso i siti: solo import su richiesta.
- La protezione di rete pubblica non è stata indebolita: i siti in rete locale non si possono collegare.

## Prossimi passi
1. Il titolare crea l'app Shopify con la guida e collega il negozio; poi prima anteprima reale.
2. Documentazione delle API del sito privato per preparare la mappatura dei campi.
3. Ordini esterni visibili nella pagina Ordini; import pianificato; con Ishtar online, `wc-auth` e webhook.
