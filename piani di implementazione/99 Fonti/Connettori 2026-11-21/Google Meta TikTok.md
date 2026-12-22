# Ricerca OAuth e API: Google, Meta, TikTok (fonti ufficiali lette il 21/11/2026)

Contesto: backend solo locale `http://127.0.0.1:9273`, ritorno `http://127.0.0.1:9273/connectors/oauth/callback`, nessun HTTPS pubblico. Le citazioni sono riassunti delle pagine, non trascrizioni letterali. "(non verificato)" = non trovato in una fonte ufficiale.

## 1. Google: OAuth comune (Merchant, GA4, Search Console, YouTube, OpenID)

| Voce | Valore | Fonte URL |
|---|---|---|
| Client "Applicazione web": loopback | Ammesso. Le regole degli URI richiedono HTTPS e vietano gli IP grezzi, ma gli URI localhost e gli IP di loopback sono esenti da entrambe. Porta fissa e percorso vanno registrati esattamente (`http://127.0.0.1:9273/connectors/oauth/callback`). Vietati wildcard, frammenti, userinfo e `/..` | https://developers.google.com/identity/protocols/oauth2/web-server |
| Client "App desktop": loopback | Forme `http://127.0.0.1:port` o `http://[::1]:port`. `localhost` è ammesso, ma alcuni firewall lo bloccano. La guida suggerisce una porta casuale e accetta anche una porta fissa. Il percorso sul loopback non è documentato (non verificato). Il client desktop è pubblico: `client_secret` facoltativo e non considerato segreto | https://developers.google.com/identity/protocols/oauth2/native-app |
| Client consigliato per Ishtar Lab | "Applicazione web" con l'URI esatto sopra: è l'unica regola documentata che copre porta fissa e percorso | https://developers.google.com/identity/protocols/oauth2/web-server |
| PKCE | Desktop: "usare sempre PKCE", con S256 consigliato (senza `code_challenge_method` il valore predefinito è `plain`). Web: la guida non ne parla, ma il discovery dichiara `code_challenge_methods_supported: plain, S256` (uso con client web non verificato) | https://developers.google.com/identity/protocols/oauth2/native-app · https://accounts.google.com/.well-known/openid-configuration |
| OOB e schemi personalizzati | OOB (copia e incolla del codice) non più supportato. Schemi URI personalizzati non più supportati | https://developers.google.com/identity/protocols/oauth2/native-app |
| Device flow | Richiede un client "TV e dispositivi con input limitato". Endpoint `https://oauth2.googleapis.com/device/code`. Ambiti ammessi solo: `openid`, `email`, `profile`, `drive.appdata`, `drive.file`, `youtube`, `youtube.readonly`. Esclusi `content`, `analytics.readonly`, `webmasters.readonly` e `youtube.upload`, quindi non è utilizzabile qui | https://developers.google.com/identity/protocols/oauth2/limited-input-device |
| Endpoint | Autorizzazione `https://accounts.google.com/o/oauth2/v2/auth` (solo HTTPS). Token `https://oauth2.googleapis.com/token`. Revoca `https://oauth2.googleapis.com/revoke`. Userinfo `https://openidconnect.googleapis.com/v1/userinfo`. Corretti | https://accounts.google.com/.well-known/openid-configuration |
| Refresh token | Si ottiene con `access_type=offline`. Per riaverlo dopo il primo consenso serve `prompt=consent`. Limite di 100 refresh token per account e client: oltre, il più vecchio viene invalidato senza avviso | https://developers.google.com/identity/protocols/oauth2/web-server · https://developers.google.com/identity/protocols/oauth2 |
| Tipo utente "Esterno" in "Test" | Massimo 100 utenti di test. Consenso e refresh token scadono dopo 7 giorni, tranne quando gli ambiti sono solo nome, email e profilo. Prima del consenso compare un avviso di app non verificata | https://support.google.com/cloud/answer/15549945 · https://developers.google.com/identity/protocols/oauth2 |
| Tipo utente "Personale" | Autorizza solo l'account Google che ha creato il progetto; per gli altri errore `client_user_mismatch`. Niente verifica, niente schermata di app non verificata, niente limite di utenti, niente scadenza a 7 giorni. Lo stato di pubblicazione non si applica. Scelta irreversibile: non si passa poi a Esterno o Interno. Ammissione degli ambiti sensibili non dichiarata (non verificato) | https://support.google.com/cloud/answer/15549945 · https://support.google.com/cloud/answer/7454865 |
| Verifica Google | Non serve per un unico utente (Personale), per un pubblico limitato sotto i 100 utenti o per app in sviluppo o test. Non verificate: limite di 100 nuovi utenti e schermata di avviso | https://support.google.com/cloud/answer/13464323 · https://support.google.com/cloud/answer/7454865 |
| Classe sensibile o limitata dei 4 ambiti | Non indicata nelle pagine pubbliche: la mostra solo la console in "Accesso ai dati" (non verificato) | https://developers.google.com/identity/protocols/oauth2/scopes |
| Da creare una sola volta | 1) Progetto Cloud dedicato. 2) Google Auth Platform: Branding `https://console.developers.google.com/auth/branding`, Pubblico `.../auth/audience` (Esterno con te come utente di test, oppure Personale da `https://console.cloud.google.com/auth/overview/personal`), Accesso ai dati `.../auth/scopes`. 3) Client "Applicazione web" con l'URI di ritorno esatto. 4) Abilitare Merchant API, Google Analytics Data API, Search Console API e YouTube Data API v3 | https://developers.google.com/workspace/guides/configure-oauth-consent · https://support.google.com/cloud/answer/15549945 |
| Classificazione | Solo questo PC: «login dopo configurazione unica» (Test richiede un nuovo consenso ogni 7 giorni; Personale lo evita ma è da provare con questi ambiti). Online in HTTPS: «login dopo configurazione unica»; «login con un clic» solo con un client dell'editore già verificato da Google (non è il caso) | fonti sopra |

## 2. Google Merchant API

| Voce | Valore | Fonte URL |
|---|---|---|
| Ambito | `https://www.googleapis.com/auth/content`: vale ancora per Merchant API | https://developers.google.com/merchant/api/reference/rest/accounts_v1/accounts.developerRegistration/registerGcp · https://developers.google.com/identity/protocols/oauth2/scopes |
| Host API | `https://merchantapi.googleapis.com/...`. Le chiavi API non sono supportate | https://developers.google.com/merchant/api/guides/authorization/overview |
| Registrazione sviluppatore (una volta per progetto) | `POST https://merchantapi.googleapis.com/accounts/v1/accounts/{id}/developerRegistration:registerGcp` con `developerEmail` facoltativo. La chiamata va fatta da un utente Admin dell'account Merchant Center, da un progetto Cloud dedicato (non OAuth Playground). Richiede un sito verificato in Merchant Center; gli account di test non sono ammessi. Invito da accettare entro 14 giorni (dato letto solo in un riassunto di ricerca, non verificato) | https://developers.google.com/merchant/api/reference/rest/accounts_v1/accounts.developerRegistration/registerGcp · https://developers.google.com/merchant/api/guides/authorization/overview |
| Content API for Shopping | Dismessa il 18/08/2026. Dall'01/09/2026 le richieste falliscono a intermittenza con 410 Gone. Spegnimento totale a inizio 2027 | https://developers.google.com/shopping-content/guides/sunset |
| Revisione | Nessuna revisione Merchant oltre a verifica OAuth e registrazione (vedi sezione 1) | come sopra |
| Classificazione | Solo questo PC: «login dopo configurazione unica» più `registerGcp` una volta. Online in HTTPS: uguale | fonti sopra |

## 3. Google Analytics 4 Data API e Search Console

| Voce | Valore | Fonte URL |
|---|---|---|
| GA4: ambito ed endpoint | `https://www.googleapis.com/auth/analytics.readonly`. `POST https://analyticsdata.googleapis.com/v1beta/properties/{id}:runReport` | https://developers.google.com/analytics/devguides/reporting/data/v1/rest/v1beta/properties/runReport |
| Search Console: ambito ed endpoint | `https://www.googleapis.com/auth/webmasters.readonly`. `POST https://www.googleapis.com/webmasters/v3/sites/{siteUrl}/searchAnalytics/query` (`siteUrl` anche nella forma `sc-domain:`) | https://developers.google.com/webmaster-tools/v1/searchanalytics/query |
| Classificazione | Solo questo PC: «login dopo configurazione unica». Online in HTTPS: «login dopo configurazione unica» | fonti sopra |

## 4. YouTube upload

| Voce | Valore | Fonte URL |
|---|---|---|
| Ambito ed endpoint | `https://www.googleapis.com/auth/youtube.upload`. `POST https://www.googleapis.com/upload/youtube/v3/videos` (resumable). File fino a 256 GB, tipi `video/*` o `application/octet-stream` | https://developers.google.com/youtube/v3/docs/videos/insert |
| Progetti non verificati | Dal 02/11/2026 i video caricati da progetti API non verificati non sono più limitati alla visibilità privata. Senza `privacyStatus` il video ora diventa pubblico, salvo diverse impostazioni del canale | https://developers.google.com/youtube/v3/revision_history · https://developers.google.com/youtube/v3/docs/videos/insert |
| Quota | Dal 01/06/2026 `videos.insert` ha un bucket di quota proprio: costo di 1 unità nel bucket "Video Uploads", 100 chiamate al giorno | https://developers.google.com/youtube/v3/docs/videos/insert · https://developers.google.com/youtube/v3/revision_history |
| Device flow | Non ammette `youtube.upload`; ammette `youtube`, più ampio | https://developers.google.com/identity/protocols/oauth2/limited-input-device |
| Classificazione | Solo questo PC: «login dopo configurazione unica». Online in HTTPS: «login dopo configurazione unica» | fonti sopra |

## 5. Google login OpenID

| Voce | Valore | Fonte URL |
|---|---|---|
| Ambiti | `openid email profile`. Solo con questi ambiti, in modalità Test, il token non scade a 7 giorni | https://accounts.google.com/.well-known/openid-configuration · https://developers.google.com/identity/protocols/oauth2 |
| Endpoint | Stessi della sezione 1. Chiavi JWKS su `https://www.googleapis.com/oauth2/v3/certs` | https://accounts.google.com/.well-known/openid-configuration |
| Classificazione | Solo questo PC: «login dopo configurazione unica». Online in HTTPS: «login dopo configurazione unica» | fonti sopra |

## 6. Meta: Instagram API with Instagram Login

| Voce | Valore | Fonte URL |
|---|---|---|
| Autorizzazione | `https://www.instagram.com/oauth/authorize?client_id&redirect_uri&response_type=code&scope` (separati da virgola), con `state`, `enable_fb_login` e `force_reauth`: corretto | https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login · https://developers.facebook.com/docs/instagram-platform/reference/oauth-authorize |
| Codice di ritorno | Togliere il `#_` finale. Il codice vale 1 ora e si usa una volta sola | https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login |
| Token breve | `POST https://api.instagram.com/oauth/access_token` con `client_id`, `client_secret`, `grant_type=authorization_code`, `redirect_uri` e `code`: corretto. La risposta documentata è incapsulata in `{"data":[{access_token,user_id,permissions}]}`; conviene accettare anche la forma piatta | stessa |
| Token lungo | `GET https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret&access_token`: corretto, senza versione. Risposta `access_token`, `token_type`, `expires_in` (60 giorni) | stessa |
| Rinnovo | `GET https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token`: corretto. Condizioni: token di almeno 24 ore, ancora valido, con `instagram_business_basic`. Se scade (60 giorni) non si può più rinnovare | stessa |
| Redirect URI | Deve coincidere esattamente con un URI registrato in App Dashboard > Instagram > API setup with Instagram login > 3. Set up Instagram business login > Business login settings > OAuth redirect URIs; la dashboard può aggiungere la barra finale. Obbligo HTTPS e ammissione di `http://127.0.0.1` non dichiarati (non verificato) | https://developers.facebook.com/docs/instagram-platform/reference/oauth-authorize |
| Localhost e HTTPS (Meta in generale) | "Enforce HTTPS" impone HTTPS ai redirect. HTTP era ammesso solo per gli indirizzi "localhost" e solo in modalità sviluppo (blog 2018). Le app Business, obbligatorie per Instagram, non hanno modalità sviluppo o live: valgono solo i livelli di accesso. Quindi il loopback HTTP per un'app Business non è verificato | https://developers.facebook.com/docs/facebook-login/security · https://developers.facebook.com/blog/post/2018/06/08/enforce-https-facebook-login/ · https://developers.facebook.com/docs/development/create-an-app/app-dashboard/app-types |
| Ambiti | `instagram_business_basic`, `instagram_business_content_publish`, `instagram_business_manage_comments`, `instagram_business_manage_messages` (le tre ultime dipendono da basic). I vecchi `business_*` sono deprecati dal 27/01/2025 | https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login · https://developers.facebook.com/docs/permissions |
| Accesso e revisione | Standard Access è predefinito e basta per account propri o gestiti, aggiunti all'app, usati da persone con ruolo. Advanced Access richiede App Review e verifica aziendale, solo per account di terzi o utenti senza ruolo | https://developers.facebook.com/docs/instagram-platform/overview · https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login |
| Da creare una sola volta | App Dashboard > Create App > caso d'uso "Other" > tipo "Business" > prodotto Instagram "Set up" (aggiunge API setup with Instagram login). Aggiungere l'account Instagram professionale (la pagina dice "pubblico") da App Roles > Roles o dalla pagina API setup; da lì si ottengono token di prova. Registrare l'URI di redirect. Verifica aziendale solo per pubblicare l'app | https://developers.facebook.com/docs/instagram-platform/create-an-instagram-app |
| Token da dashboard | La durata del token generato dalla dashboard non è indicata (non verificato) | https://developers.facebook.com/docs/instagram-platform/create-an-instagram-app |
| Webhook | Commenti e DM in tempo reale arrivano solo via webhook, che richiedono HTTPS con certificato TLS valido; i certificati autofirmati non sono supportati. Su questo PC non arrivano | https://developers.facebook.com/docs/graph-api/webhooks/getting-started |
| Classificazione | Solo questo PC: «chiave guidata» (token generato in dashboard per l'account aggiunto, poi `refresh_access_token` entro 60 giorni; OAuth su loopback da provare). Online in HTTPS: «login dopo configurazione unica» | fonti sopra |

## 7. Meta: Facebook Login (Pagine e cataloghi)

| Voce | Valore | Fonte URL |
|---|---|---|
| Versione Graph corrente | v27.0, rilasciata il 04/11/2026, scadenza da definire. v26.0 del 29/07/2026. v25.0 scade il 29/07/2028 | https://developers.facebook.com/docs/graph-api/changelog |
| Dialog e scambio | `https://www.facebook.com/v27.0/dialog/oauth`. `GET https://graph.facebook.com/v27.0/oauth/access_token` con `client_id`, `redirect_uri` (uguale a quello iniziale), `client_secret` e `code`: corretto | https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow |
| PKCE | Assente dal flusso manuale classico. Esiste un flusso "OIDC Code Flow with PKCE" in test (dato letto solo in un riassunto di ricerca, non verificato) | https://developers.facebook.com/documentation/facebook-login/guides/advanced/oidc-token |
| Redirect | "Enforce HTTPS" e "Strict Mode" richiedono la corrispondenza esatta con i Valid OAuth Redirect URIs. Localhost in HTTP: vedi sezione 6 (non verificato per le app Business) | https://developers.facebook.com/docs/facebook-login/security |
| Facebook Login for Business | Richiede un'app Business. I permessi si definiscono in una "configurazione" della dashboard e si passa `config_id` (`scope` sconsigliato; vietato per i token di utente di sistema). Token di utente di sistema per integrazione aziendale: per impostazione predefinita non scadono, ma il login parte solo da superfici web e il tester deve avere un ruolo e il controllo completo dell'azienda | https://developers.facebook.com/docs/facebook-login/facebook-login-for-business |
| Ambiti | `pages_show_list`, `pages_read_engagement` (richiede show_list), `pages_manage_posts` e `pages_manage_metadata` (per i webhook), `pages_messaging`, `business_management` e `catalog_management` (dipende da business_management) | https://developers.facebook.com/docs/permissions |
| Modalità app | In sviluppo solo gli utenti con ruolo; in live solo permessi approvati. Le app Business usano solo livelli di accesso | https://developers.facebook.com/docs/development/build-and-test/app-modes · https://developers.facebook.com/docs/development/create-an-app/app-dashboard/app-types |
| Revisione | Standard Access basta per asset propri e utenti con ruolo. App Review e Advanced Access servono per aziende di terzi | https://developers.facebook.com/docs/facebook-login/facebook-login-for-business |
| Alternativa senza login | Token di utente di sistema da Impostazioni aziendali (`https://business.facebook.com/settings/` > Utenti di sistema), che non scade oppure dura 60 giorni con `set_token_expires_in_60_days`, consigliato. Copertura di Pagine e cataloghi con `pages_*` e `catalog_management` non verificata | https://developers.facebook.com/docs/business-management-apis/system-users/install-apps-and-generate-tokens |
| Classificazione | Solo questo PC: «chiave guidata» (token di utente di sistema; OAuth su loopback da provare). Online in HTTPS: «login dopo configurazione unica» | fonti sopra |

## 8. Meta: WhatsApp Business Cloud API

| Voce | Valore | Fonte URL |
|---|---|---|
| Token permanente | Consigliato agli sviluppatori diretti che accedono solo alla propria azienda. Percorso: Impostazioni aziendali > Utenti di sistema > +Aggiungi (Admin o Dipendente) > Assegna asset (app con "Gestisci app", controllo completo) > Genera token > scadenza a scelta, permessi `business_management`, `whatsapp_business_management`, `whatsapp_business_messaging`. Serve anche accesso all'account WhatsApp e all'account Messaging. Opzione "mai" documentata per gli utenti di sistema | https://developers.facebook.com/docs/whatsapp/access-tokens · https://developers.facebook.com/docs/business-management-apis/system-users/install-apps-and-generate-tokens |
| Token temporaneo | Da App Dashboard > WhatsApp > API setup; "scade presto". La durata di 24 ore non è indicata (non verificato) | https://developers.facebook.com/docs/whatsapp/access-tokens · https://developers.facebook.com/docs/whatsapp/cloud-api/get-started |
| Embedded Signup | Pensato per fornitori tecnici o partner che collegano clienti, non per la propria azienda. Richiede HTTPS ("Enforce HTTPS" attivo, certificato SSL valido), dominio negli "Allowed domains" e nei "Valid OAuth redirect URIs", JavaScript SDK e Facebook Login for Business. Advanced Access per i due permessi WhatsApp | https://developers.facebook.com/docs/whatsapp/embedded-signup · https://developers.facebook.com/docs/whatsapp/embedded-signup/implementation |
| Revisione | Le app Business hanno Standard Access automatico. Lo sviluppatore diretto che usa l'API per la propria azienda non ha bisogno di Advanced Access né di App Review (changelog del 05/04/2022). Limite di 250 conversazioni ogni 24 ore per aziende non verificate (dato letto solo in un riassunto di ricerca, non verificato) | https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/app-review · https://developers.facebook.com/documentation/business-messaging/whatsapp/changelog |
| Versione | v27.0 è la più recente e la usa l'esempio di Embedded Signup. Gli esempi del get-started usano ancora v23.0 | https://developers.facebook.com/docs/graph-api/changelog · https://developers.facebook.com/docs/whatsapp/embedded-signup/implementation · https://developers.facebook.com/docs/whatsapp/cloud-api/get-started |
| Da creare una sola volta | App con caso d'uso "Connect with customers through WhatsApp", numero (di test o reale), collegamento all'account Messaging, utente di sistema e token | https://developers.facebook.com/docs/whatsapp/cloud-api/get-started |
| Webhook in ingresso | HTTPS con certificato valido, verifica `hub.mode`/`hub.challenge`/`hub.verify_token`, firma `X-Hub-Signature-256`. Su questo PC i messaggi in arrivo e gli stati non arrivano | https://developers.facebook.com/docs/graph-api/webhooks/getting-started |
| Classificazione | Solo questo PC: «chiave guidata» (solo invio). Online in HTTPS: «chiave guidata» più webhook; l'Embedded Signup non si applica a un solo negozio | fonti sopra |

## 9. TikTok: Login Kit

| Voce | Valore | Fonte URL |
|---|---|---|
| Piattaforma Web | Redirect assoluti che iniziano con `https`, statici, senza parametri né `#`, sotto i 512 caratteri, al massimo 10. Loopback HTTP non utilizzabile | https://developers.tiktok.com/doc/login-kit-web |
| Piattaforma Desktop | Host ammessi solo `localhost` o `127.0.0.1`, schema `http` o `https`, porta obbligatoria (anche `*`), URI statico; esempio `http://localhost:3455/callback/`. `http://127.0.0.1:9273/connectors/oauth/callback` rientra nelle regole | https://developers.tiktok.com/doc/login-kit-desktop |
| Autorizzazione | `https://www.tiktok.com/v2/auth/authorize/?client_key&response_type=code&scope&redirect_uri&state`: corretto. Su Desktop aggiungere `code_challenge` e `code_challenge_method=S256` | https://developers.tiktok.com/doc/login-kit-desktop · https://developers.tiktok.com/doc/login-kit-web |
| PKCE | Obbligatorio per desktop e mobile, non usato per il web. `code_verifier` di 43-128 caratteri. `code_challenge` = SHA256 codificato in esadecimale, non base64url (esempio: `CryptoJS.SHA256(v).toString(CryptoJS.enc.Hex)`) | https://developers.tiktok.com/docs/en/login-kit-overview · https://developers.tiktok.com/doc/login-kit-desktop |
| Token | `POST https://open.tiktokapis.com/v2/oauth/token/`, `application/x-www-form-urlencoded`: `client_key`, `client_secret`, `code` (decodificato dall'URL), `grant_type=authorization_code`, `redirect_uri` (uguale all'originale), `code_verifier` per desktop e mobile. Corretto | https://developers.tiktok.com/docs/en/oauth-get-a-user-access-token |
| Durate | Access token 2 ore, refresh token 180 giorni. Il refresh token ruota a ogni rinnovo e il vecchio diventa subito invalido. Un riassunto di ricerca riportava 24 ore e 365 giorni: le pagine lette dicono 2 ore e 180 giorni, quindi usare `expires_in` e `refresh_expires_in` | https://developers.tiktok.com/docs/en/oauth-user-access-token-management · https://developers.tiktok.com/docs/en/oauth-get-a-user-access-token |
| Ambiti | `user.info.basic` (predefinito con Login Kit), `video.publish` (pubblicazione diretta), `video.upload` (bozza nella casella), `video.list` (video pubblici). Ogni ambito oltre a basic va approvato nella configurazione dell'app | https://developers.tiktok.com/docs/en/tiktok-api-scopes · https://developers.tiktok.com/docs/en/login-kit-overview |
| Revisione app | Servono sito "completo" con privacy e termini e video dimostrativi. Le app "non devono essere per uso privato o personale". Chi non ha mai avuto un'approvazione deve dimostrare l'integrazione in sandbox | https://developers.tiktok.com/docs/en/app-review-guidelines |
| Sandbox | Fino a 5 sandbox e 10 account target propri: Sandbox settings > Target users > Add account (visibili anche dopo un'ora). Nessuna revisione. Login Kit è ammesso per i target. Login Desktop e `video.publish` in sandbox non verificati | https://developers.tiktok.com/docs/en/add-a-sandbox |
| Da creare una sola volta | App su developers.tiktok.com con Login Kit (piattaforma Desktop per uso locale, Web con HTTPS online) e Content Posting API, sandbox con il proprio account come target, URI di redirect | https://developers.tiktok.com/docs/en/add-a-sandbox · https://developers.tiktok.com/doc/login-kit-desktop |
| Classificazione | Solo questo PC: «login dopo configurazione unica» (Desktop, PKCE esadecimale, sandbox). Online in HTTPS: «login dopo configurazione unica» (Web) | fonti sopra |

## 10. TikTok: Content Posting API

| Voce | Valore | Fonte URL |
|---|---|---|
| Endpoint | Info creator `POST https://open.tiktokapis.com/v2/post/publish/creator_info/query/`. Pubblicazione diretta `POST .../v2/post/publish/video/init/`, che richiede la configurazione Direct Post attiva. Bozza nella casella `POST .../v2/post/publish/inbox/video/init/` (`FILE_UPLOAD` o `PULL_FROM_URL`), da completare nell'app TikTok | https://developers.tiktok.com/doc/content-posting-api-get-started · https://developers.tiktok.com/docs/en/content-posting-api-get-started-upload-content |
| `PULL_FROM_URL` | Richiede un dominio o prefisso URL verificato, quindi un URL pubblico: da questo PC usare `FILE_UPLOAD` | https://developers.tiktok.com/doc/content-posting-api-get-started |
| Senza audit | Contenuti solo privati (`SELF_ONLY`), al massimo 5 utenti che pubblicano ogni 24 ore, account impostati su privato al momento della pubblicazione | https://developers.tiktok.com/doc/content-sharing-guidelines |
| Audit | Serve per pubblicare in pubblico: `https://developers.tiktok.com/application/content-posting-api`. La sandbox non dà accesso ai video pubblici. Probabilmente negato a un'app per uso personale, viste le regole di revisione (non verificato) | https://developers.tiktok.com/doc/content-posting-api-get-started · https://developers.tiktok.com/docs/en/add-a-sandbox · https://developers.tiktok.com/docs/en/app-review-guidelines |
| Classificazione | Solo questo PC: «login dopo configurazione unica», post privati o bozze. Online in HTTPS: «login dopo configurazione unica», post pubblici solo dopo l'audit | fonti sopra |

## 11. Verifica degli endpoint usati nel codice

| Endpoint nel codice | Esito | Fonte URL |
|---|---|---|
| `https://www.instagram.com/oauth/authorize` | Corretto | https://developers.facebook.com/docs/instagram-platform/reference/oauth-authorize |
| `https://api.instagram.com/oauth/access_token` | Corretto (POST). La risposta documentata è dentro `data[]` | https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login |
| `graph.instagram.com/access_token` (`ig_exchange_token`) | Corretto (GET, senza versione) | stessa |
| `graph.instagram.com/refresh_access_token` (`ig_refresh_token`) | Corretto (GET, token di almeno 24 ore) | stessa |
| `https://www.facebook.com/vXX/dialog/oauth` | Corretto; versione corrente v27.0 | https://developers.facebook.com/docs/graph-api/changelog |
| `accounts.google.com/o/oauth2/v2/auth`, `oauth2.googleapis.com/token` | Corretti | https://accounts.google.com/.well-known/openid-configuration |
| Ambito `https://www.googleapis.com/auth/content` | Valido per Merchant API. La Content API v2.1 è dismessa (410) | https://developers.google.com/merchant/api/reference/rest/accounts_v1/accounts.developerRegistration/registerGcp · https://developers.google.com/shopping-content/guides/sunset |
| `https://www.tiktok.com/v2/auth/authorize/` con `client_key` | Corretto | https://developers.tiktok.com/doc/login-kit-desktop |
| `https://open.tiktokapis.com/v2/oauth/token/` con `client_key` e PKCE | Corretto: aggiungere `client_secret`, `redirect_uri` e `code_verifier`; challenge in esadecimale | https://developers.tiktok.com/docs/en/oauth-get-a-user-access-token · https://developers.tiktok.com/doc/login-kit-desktop |
