# Ricerca connettori social e servizi — Ishtar Lab (verifica 21/11/2026)

Contesto: backend `http://127.0.0.1:9273`, ritorno OAuth `http://127.0.0.1:9273/connectors/oauth/callback`, nessun HTTPS pubblico (webhook non ricevibili). Fonti ufficiali dei fornitori. "(non verificato)" = non trovato in fonte ufficiale.

## Pinterest

| Voce | Valore | Fonte URL |
|---|---|---|
| OAuth | Authorization Code. Redirect registrato e identico al carattere; vietato un secondo redirect | https://developers.pinterest.com/docs/getting-started/connect-app/ |
| Loopback | `http://localhost/` nell'esempio ufficiale; il quickstart Pinterest fa registrare `http://localhost:8085/`. `http://127.0.0.1` (non verificato) | https://developers.pinterest.com/docs/getting-started/set-up-authentication-and-authorization/ · https://github.com/pinterest/api-quickstart |
| Da creare una volta | Account business con email verificata → https://developers.pinterest.com/apps/ → accettare i Termini → "Connect app" → richiesta Trial (Pinterest esamina e risponde via email) → Manage > Configure > Redirect URIs | https://developers.pinterest.com/docs/getting-started/connect-app/ |
| Ambiti | `pins:read`, `pins:write`, `boards:read`, `boards:write`, `user_accounts:read`, `catalogs:read`, `catalogs:write`: validi (formato `{entità}:read/write`, separati da virgola o spazio). Per bacheche e pin segreti esistono `*_secret` | https://developers.pinterest.com/docs/getting-started/set-up-authentication-and-authorization/ |
| Trial | Serve l'approvazione. Pin e bacheche create restano visibili solo al creatore come entità Sandbox; limiti per giorno e per app | https://developers.pinterest.com/docs/key-concepts/access-tiers/ |
| Standard | Si chiede da My apps > Upgrade e richiede un video dell'app che esegue il flusso OAuth. Il video serve "anche se sei l'unico utente". Tempi di risposta non indicati | https://developers.pinterest.com/docs/key-concepts/access-tiers/ |
| Nota 2026 | Le app registrate dal 14/09/2026 possono ricevere 403 `PINNER_DATA_ACCESS_DENIED` su boards/pins di utenti non business | https://developers.pinterest.com/docs/key-concepts/access-tiers/ |
| Endpoint authorize | `https://www.pinterest.com/oauth/` (`client_id`, `redirect_uri`, `response_type=code`, `scope`, `state`): corretto | https://developers.pinterest.com/docs/getting-started/set-up-authentication-and-authorization/ |
| Endpoint token | `POST https://api.pinterest.com/v5/oauth/token` con `Authorization: Basic base64(client_id:client_secret)`: corretto. Per la sandbox si aggiunge `-sandbox` all'host | https://developers.pinterest.com/docs/getting-started/set-up-authentication-and-authorization/ |
| Durata token | Access token 30 giorni. Refresh "continuo" 60 giorni, rinnovabile senza fine. Il refresh legacy da 365 giorni non è più supportato. Il parametro `continuous_refresh` va ignorato per le app create dal 25/09/2025 | https://developers.pinterest.com/docs/getting-started/set-up-authentication-and-authorization/ |
| Classificazione | **Solo questo PC:** login dopo configurazione unica, con approvazione Trial, solo pin sandbox e redirect `localhost` (127.0.0.1 non verificato). **Online in HTTPS:** login dopo configurazione unica, più video per Standard | — |

## LinkedIn

| Voce | Valore | Fonte URL |
|---|---|---|
| OAuth (flusso web) | 3-legged. La guida dice di aggiungere il redirect "via HTTPS", con URL assoluto, senza `#` e con parametri ignorati. `http://localhost` / `http://127.0.0.1` nel flusso standard (non verificato) | https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow |
| OAuth (nativo PKCE) | Ammette solo loopback `http://127.0.0.1:{porta}` e `http://[::1]:{porta}` (HTTP e HTTPS), endpoint `/oauth/native-pkce/authorization`. LinkedIn lo abilita solo su richiesta al proprio referente | https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow-native |
| Da creare una volta | App su https://www.linkedin.com/developers/apps → scheda Auth (Client ID/Secret, Redirect URLs) → scheda Products: "Sign In with LinkedIn using OpenID Connect" e "Share on LinkedIn". Obbligo di collegare una Pagina aziendale alla creazione (non verificato) | https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access |
| Ambiti profilo | `openid`, `profile` (e `email`) dal prodotto OIDC; `w_member_social` da Share on LinkedIn. Sono "Open Permissions" self-serve, senza revisione | https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access |
| Ambiti pagina aziendale | `w_organization_social`, `r_organization_social`, `rw_organization_admin`: solo con Community Management API (o Advertising API) approvata | https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access |
| Community Management API | Prodotto vagliato. Requisiti: organizzazione legale registrata e solo uso commerciale; email aziendale verificata (quelle personali non passano); app verificata dal super admin della Pagina; app nuova senza altri prodotti. Development tier: 500 chiamate al giorno per app e 100 per membro, da completare entro 12 mesi. Standard tier: screencast | https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review · https://learn.microsoft.com/en-us/linkedin/marketing/community-management/community-management-overview |
| Endpoint authorize | `GET https://www.linkedin.com/oauth/v2/authorization`: corretto | https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow |
| Endpoint token | `POST https://www.linkedin.com/oauth/v2/accessToken`: corretto. `client_id` e `client_secret` vanno nel **corpo** form-urlencoded, non in Basic. Il codice dura 30 minuti | https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow |
| Prova | `GET https://api.linkedin.com/v2/userinfo` con Bearer: corretto. Richiede `openid` + `profile` | https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2 |
| Durata token | Access token 60 giorni. Refresh token programmatici "per un insieme limitato di partner": senza refresh bisogna rifare il login prima della scadenza | https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow |
| Pubblicazione | `POST https://api.linkedin.com/v2/ugcPosts` (header `X-Restli-Protocol-Version: 2.0.0`), autore `urn:li:person:{sub}`. Limite 150 richieste al giorno per membro | https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/share-on-linkedin |
| Classificazione | **Solo questo PC:** login dopo configurazione unica (non verificato: dipende dal fatto che LinkedIn accetti il redirect http loopback nel flusso web). **Online in HTTPS:** login dopo configurazione unica per il profilo; per le pagine aziendali serve l'approvazione della Community Management API | — |

## X

| Voce | Valore | Fonte URL |
|---|---|---|
| OAuth | OAuth 2.0 con PKCE obbligatorio (`code_challenge`, `S256` o `plain`). Il codice scade dopo **30 secondi** | https://docs.x.com/resources/fundamentals/authentication/oauth-2-0/authorization-code |
| Loopback | In sviluppo locale va usato `http://127.0.0.1`, **non** `localhost`. Corrispondenza esatta, compresa la barra finale. Massimo 10 callback; in produzione `https://`. Se l'URL non corrisponde: errore 415 | https://docs.x.com/resources/fundamentals/developer-apps |
| Da creare una volta | https://console.x.com → accettare l'Accordo Sviluppatori e completare il profilo → "New App" → tipo **Web App** (confidential, riceve Client Secret) → Callback URL → salvare subito le credenziali, mostrate una volta sola. Revisione: nessuna indicata | https://docs.x.com/x-api/getting-started/getting-access · https://docs.x.com/resources/fundamentals/developer-apps |
| Ambiti | `tweet.read`, `tweet.write`, `users.read`, `offline.access` (refresh token); `media.write` serve per `/2/media/upload/initialize\|append\|finalize`, dove `tweet.write` non basta | https://docs.x.com/resources/fundamentals/authentication/oauth-2-0/authorization-code · https://docs.x.com/x-api/media/initialize-media-upload |
| Prezzi | Pagamento a consumo con crediti prepagati dalla Console, senza abbonamento. Post creato $0,015; con URL $0,200; lettura utente $0,010; Owned Reads $0,001; lettura post $0,005. Oltre 3 milioni di letture al mese serve Enterprise | https://docs.x.com/x-api/getting-started/pricing |
| Livello gratuito / piani legacy | Non citati nella pagina prezzi ufficiale (non verificato). Con saldo negativo le richieste restano bloccate finché non si copre il saldo; con il tetto di spesa raggiunto vengono bloccate | https://docs.x.com/x-api/getting-started/pricing |
| Endpoint authorize | `https://x.com/i/oauth2/authorize`: corretto | https://docs.x.com/resources/fundamentals/authentication/oauth-2-0/authorization-code |
| Endpoint token | `POST https://api.x.com/2/oauth2/token`: corretto. Client confidential: `Authorization: Basic base64(client_id:secret)` senza `client_id` nel corpo; corpo `code`, `grant_type`, `redirect_uri`, `code_verifier` | https://docs.x.com/resources/fundamentals/authentication/oauth-2-0/user-access-token |
| Prova | `GET https://api.x.com/2/users/me`: corretto; ambiti `tweet.read` + `users.read`. Costo della chiamata: probabilmente Owned Reads $0,001 (non verificato) | https://docs.x.com/x-api/users/get-my-user |
| Durata token | Access token 2 ore; refresh token solo con `offline.access` (durata non indicata) | https://docs.x.com/resources/fundamentals/authentication/oauth-2-0/authorization-code |
| Classificazione | **Solo questo PC:** login dopo configurazione unica, con redirect su 127.0.0.1 ammesso e crediti prepagati. **Online in HTTPS:** login dopo configurazione unica | — |

## Brevo

| Voce | Valore | Fonte URL |
|---|---|---|
| Autenticazione | Chiave API nell'header `api-key`. Esiste anche OAuth 2.0: app **private**, autorizzabili solo da utenti della propria organizzazione Brevo; app **pubbliche** solo dopo revisione Brevo; M2M sempre private | https://developers.brevo.com/docs/oauth |
| Chiave: dove | https://app.brevo.com/settings/keys/api → scheda API keys → "Generate a new API key". La chiave si vede una sola volta | https://developers.brevo.com/docs/api-key-authentication |
| Chiave: permessi | Le chiavi API non risultano limitabili: la guida le contrappone ai token M2M "scoped" (non verificato) | https://developers.brevo.com/docs/api-key-authentication |
| Restrizioni IP | Menu nome utente > Security > Authorized IPs (indirizzi o CIDR). Con "Block unknown IP addresses" attivo le richieste da IP non autorizzati vengono respinte anche con chiave valida; l'autorizzazione può essere automatica o via email. Attivazione automatica dopo un periodo di apprendimento (non verificato: pagina Help Center non accessibile) | https://developers.brevo.com/docs/ip-security |
| OAuth (app privata) | Si crea solo dalla CLI (`brevo login`, `brevo app create`/`init`), non dalla dashboard. Redirect registrato e identico; l'esempio ufficiale è `http://localhost:3009/auth/callback`; HTTPS richiesto in produzione. `127.0.0.1` (non verificato) | https://developers.brevo.com/docs/oauth-quickstart · https://developers.brevo.com/docs/oauth-integration-guide |
| OAuth endpoint | `https://oauth.brevo.com/realms/partner/oauth/authorize` e `.../oauth/token`. App privata: `client_id` e `client_secret` nel corpo; app pubblica: PKCE. Access token 1 ora, refresh 30 giorni, codice 10 minuti | https://developers.brevo.com/docs/oauth-integration-guide |
| Ambiti OAuth | `contacts:read/write`, `transactional.email:write`, `campaigns.email:read`; `:write` non include `:read`. Ambito per `/v3/account` (non verificato) | https://developers.brevo.com/docs/oauth-scopes |
| Prova | `GET https://api.brevo.com/v3/account` con header `api-key`: corretto; restituisce email, azienda e piano | https://developers.brevo.com/reference/getaccount |
| Classificazione | **Solo questo PC:** chiave guidata (alternativa: login dopo configurazione unica con app OAuth privata via CLI e redirect localhost). **Online in HTTPS:** chiave guidata, con l'IP del server da autorizzare (alternativa: app OAuth privata) | — |

## Resend

| Voce | Valore | Fonte URL |
|---|---|---|
| Chiave: permessi | `full_access`: crea, elimina, legge e aggiorna qualsiasi risorsa. `sending_access`: solo invio email, eventualmente limitato a un dominio | https://resend.com/docs/api-reference/api-keys/create-api-key |
| Chiave: dove | Pagina API Keys della dashboard, https://resend.com/api-keys (URL non verificato) | https://resend.com/docs/api-reference/errors |
| OAuth | OAuth 2.0/2.1, PKCE obbligatorio. `https://api.resend.com/oauth/authorize`, `/oauth/token`, `/oauth/revoke`, registrazione dinamica `POST /oauth/register`. Ambiti `emails:send` e `full_access` (entrambi se `scope` manca). Access token JWT di circa 15 minuti; refresh 60 giorni, ruotato a ogni rinnovo | https://resend.com/docs/guides/building-a-resend-oauth-client |
| Loopback | Client locali: loopback RFC 8252, preferibilmente `http://127.0.0.1`. La porta può variare; host, percorso e query no. `localhost` e `127.0.0.1` sono host diversi. Registrazione dinamica quando il client non può ospitare un documento; nessun prerequisito in dashboard indicato (non verificato) | https://resend.com/docs/guides/building-a-resend-oauth-client |
| Remoto | Client remoti: redirect HTTPS di proprietà dell'app. Si pre-registrano con `POST /oauth/register` oppure con un documento CIMD, ospitato su un URL HTTPS che fa da `client_id`. Il client CIMD appare "non verificato" nella schermata di consenso | https://resend.com/docs/guides/building-a-resend-oauth-client |
| Prova | `GET https://api.resend.com/domains` con `Authorization: Bearer`: corretto | https://resend.com/docs/api-reference/domains/list-domains |
| Chiave "sending access" | Rifiutata: **401 `restricted_api_key`**, "This API key is restricted to only send emails." 403 `restricted_api_key` = chiave non attiva; 400/401 `validation_error` = chiave non valida | https://resend.com/docs/api-reference/errors |
| Classificazione | **Solo questo PC:** login con un clic (OAuth con registrazione dinamica su `http://127.0.0.1`; assenza di prerequisiti non verificata). In alternativa chiave guidata. **Online in HTTPS:** login dopo configurazione unica (pre-registrazione o CIMD) | — |

## Plausible

| Voce | Valore | Fonte URL |
|---|---|---|
| OAuth | Non documentato: solo chiave API Bearer | https://plausible.io/docs/stats-api |
| Chiave: dove | Login → scegliere il team → menu account > Settings > **API Keys** → "New API Key" → tipo **Stats API** (le chiavi Sites API servono solo a gestire i siti). La chiave si vede una volta. Può crearla chi ha ruolo Owner, Admin, Editor o Billing; non Viewer né Guest. Vale per il team scelto | https://plausible.io/docs/stats-api · https://plausible.io/docs/stats-api-v1 |
| Piano | "Stats API is a Business plan feature". Limite di 600 richieste l'ora. Codice d'errore su piano insufficiente (non verificato) | https://plausible.io/docs/stats-api |
| v1 | `GET /api/v1/stats/aggregate` (`site_id`, `period`, `metrics`…) etichettata "legacy feature"; nessuna data di dismissione | https://plausible.io/docs/stats-api-v1 |
| v2 (da usare) | `POST https://plausible.io/api/v2/query`, corpo minimo `{"site_id":"…","metrics":["visitors"],"date_range":"7d"}`, header `Authorization: Bearer` | https://plausible.io/docs/stats-api |
| Classificazione | **Solo questo PC:** chiave guidata. **Online in HTTPS:** chiave guidata | — |

## Anthropic (Claude API)

| Voce | Valore | Fonte URL |
|---|---|---|
| Metodi | Chiave API, Workload Identity Federation, App Attest (solo app iOS/macOS). OAuth per far accedere gli utenti di un'app terza: non documentato | https://platform.claude.com/docs/en/manage-claude/authentication |
| `ant auth login` | Login OAuth da browser per la CLI `ant` e gli SDK, "intended for local development and scripting on your own machine". Non è un flusso per app terze | https://platform.claude.com/docs/en/cli-sdks-libraries/cli/authentication |
| Chiave: dove | https://platform.claude.com/settings/keys → "Create key" → nome + scadenza (3 ore, 1/7/30 giorni, durata personalizzata o "Never") | https://platform.claude.com/docs/en/manage-claude/authentication |
| Permessi minimi | Chiave **personale** (Linked account = sé stessi) **limitata a un solo workspace**, con scadenza; chiave service account per usi condivisi; chiavi workspace = legacy. Facoltativa la lista di IP consentiti (IP allowlisting) | https://platform.claude.com/docs/en/manage-claude/authentication |
| Workspace | Una chiave non limitata a un workspace richiede l'header `anthropic-workspace-id` su ogni richiesta, altrimenti 400 `invalid_request_error` | https://platform.claude.com/docs/en/manage-claude/authentication · https://platform.claude.com/docs/en/api/models/list |
| Prova | `GET https://api.anthropic.com/v1/models`: corretto. `x-api-key` ancora accettato ("legacy"); la forma documentata è `Authorization: Bearer` | https://platform.claude.com/docs/en/api/models/list · https://platform.claude.com/docs/en/manage-claude/authentication |
| `anthropic-version` | `2023-06-01` ancora nella cronologia versioni, nessuna dismissione indicata. Versione attuale consigliata: `2026-10-21`, nessun cambiamento per l'endpoint Models | https://platform.claude.com/docs/en/api/versioning |
| Revisione | Nessuna indicata: la chiave si crea direttamente dalla Console | https://platform.claude.com/docs/en/manage-claude/authentication |
| Classificazione | **Solo questo PC:** chiave guidata. **Online in HTTPS:** chiave guidata | — |
