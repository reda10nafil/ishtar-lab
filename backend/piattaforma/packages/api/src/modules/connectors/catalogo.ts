import type { EsitoProva } from "./prova"
import { provaCasella } from "../conversazioni/canali/email-connessioni"
import { provaCasellaSito, validaSito } from "../conversazioni/canali/sito"
import { sorgentePersonalizzata, validaPersonalizzata } from "../importazioni/sorgenti/personalizzata"
import { ErroreSorgente, TIPI_IMPORT } from "../importazioni/tipi"

/**
 * Catalogo dei servizi collegabili. Ogni voce descrive come si accede, la guida passo passo per il titolare e come
 * provare il collegamento. Fonti ufficiali verificate il 21/11/2026: `piani di implementazione/99 Fonti/Connettori
 * 2026-11-21`. `confermato: false` indica dettagli che la documentazione non conferma del tutto o che dipendono da
 * prove mai fatte con un account reale: vanno ricontrollati al primo collegamento.
 */
export type Categoria = "social" | "messaggi" | "spedizioni" | "pagamenti" | "contabilita" | "email" | "negozi" | "ai" | "analisi"

export type Campo = {
  chiave: string
  etichetta: string
  segreto: boolean
  segnaposto?: string
  aiuto?: string
  facoltativo?: boolean
  /** Server o account a cui vanno i campi segreti: cambiarlo richiede di riscriverli (non vanno a un server nuovo da soli). */
  legatoAlSegreto?: boolean
  /** «scelta» mostra un selettore con le opzioni; «json» un'area di testo. */
  tipo?: "testo" | "scelta" | "json"
  opzioni?: { valore: string; etichetta: string }[]
  /** Campo tecnico: il pannello lo mette in «Avanzate». */
  avanzato?: boolean
}

export type Valori = Record<string, string>
export type Token = { access_token: string; refresh_token?: string; expires_at?: number; scope?: string }

export type RichiestaProva = {
  url: string
  headers?: Record<string, string>
  /** Se presente la prova usa POST: i segreti vanno nel corpo, mai nell'indirizzo. */
  corpo?: URLSearchParams
  /** Corpo JSON di una prova in POST. */
  json?: unknown
  account?: (dati: any) => string | undefined
  /** Esito per una risposta che il servizio usa in modo particolare (per esempio una chiave valida ma solo per l'invio). */
  interpreta?: (status: number, dati: any) => EsitoProva | null
}

export type ConfigOAuth = {
  /** Può contenere {shop}: si sostituisce con il dominio del negozio inserito. */
  autorizzazione: string
  token: string
  ambiti: string[]
  separatoreAmbiti?: string
  /** Nome del parametro con l'identificativo dell'app (TikTok usa client_key). */
  parametroClient?: string
  pkce: boolean
  /** TikTok desktop: code_challenge in esadecimale invece che base64url. */
  pkceHex?: boolean
  /** Credenziali inviate con Basic invece che nel corpo. */
  autenticazioneBasic?: boolean
  /** Richiesta del token in JSON invece che come modulo (Fatture in Cloud). */
  corpoJson?: boolean
  /** Richiede un indirizzo di ritorno HTTPS: su questo PC il login resta spento. */
  richiedeHttps: boolean
  /** Il fornitore accetta in locale solo «localhost» (Pinterest, Fatture in Cloud): si registra quello. */
  ritornoLocale?: "localhost"
  extra?: Record<string, string>
  /** Campi in più nella richiesta del token (Shopify: expiring=1). */
  extraToken?: Record<string, string>
  /** Controllo aggiuntivo sul ritorno dal login (Shopify: firma HMAC e dominio). */
  verificaRitorno?: "shopify"
  scambioLungaDurata?: "instagram"
}

/** Un passo della guida per il titolare: testo e, se serve, la pagina da aprire. */
export type Passo = { testo: string; link?: string }

export type Servizio = {
  id: string
  nome: string
  fornitore: string
  categoria: Categoria
  descrizione: string
  accesso: "login" | "chiave"
  /** Dati del collegamento (dominio del negozio, chiavi). */
  campi: Campo[]
  /** Credenziali dell'app sviluppatore del titolare: si inseriscono una volta e restano anche se si scollega l'account. */
  campiApp?: Campo[]
  /** Guida in italiano: `app` per la configurazione unica, `collega` per il collegamento. */
  guida: { app?: Passo[]; collega: Passo[]; note?: string[] }
  /** Cosa fa davvero il connettore una volta collegato, verificato nel codice. */
  uso: string
  /** Il connettore sa importare prodotti, clienti e ordini in sola lettura. */
  importa?: boolean
  documentazione: string
  iscrizione?: string
  oauth?: ConfigOAuth
  /** Token ottenuto dal server senza login nel browser (Shopify client credentials): si rinnova da solo. */
  tokenAutomatico?: (valori: Valori, app: Valori, fetchFn?: typeof fetch) => Promise<Token>
  prova?: (valori: Valori, token?: Token) => RichiestaProva
  /** Prova che non è una richiesta HTTP (per esempio login IMAP e SMTP della casella email): ha la precedenza su `prova`. */
  provaPersonalizzata?: (valori: Valori) => Promise<EsitoProva>
  valida?: (valori: Valori) => string | null
  /** Area che verrà usata solo con le vendite, l'ultima fase. */
  fase?: "vendite"
  confermato: boolean
}

/**
 * Indirizzo dell'API Telegram. `TELEGRAM_API_BASE` serve alle prove con un server finto: il token del bot viaggia
 * nell'indirizzo di ogni chiamata, quindi si accetta solo HTTPS oppure un indirizzo di questo computer (l'istanza gira
 * con NODE_ENV=development anche quando è quella vera, quindi NODE_ENV non basta a distinguere).
 */
export function baseTelegram(): string {
  const scelto = process.env.TELEGRAM_API_BASE?.trim() ?? ""
  let valido = false
  try {
    const indirizzo = new URL(scelto)
    valido = indirizzo.protocol === "https:" || (indirizzo.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(indirizzo.hostname))
  } catch {
    valido = false
  }
  return (valido ? scelto : "https://api.telegram.org").replace(/\/+$/, "")
}

const app = (id = "ID applicazione", segreto = "Chiave segreta dell'applicazione"): Campo[] => [
  { chiave: "client_id", etichetta: id, segreto: false, aiuto: "Dalla console sviluppatori del servizio" },
  { chiave: "client_secret", etichetta: segreto, segreto: true },
]

const RITORNO = "Copia l'indirizzo di ritorno qui sotto e incollalo tra gli indirizzi di reindirizzamento (redirect URI) dell'app"
const SOLO_VERIFICA = "Per ora verifica soltanto l'accesso: la sincronizzazione non è ancora sviluppata"

const GRAPH = "v27.0"
const SHOPIFY = /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/

export function sitoPubblico(valore: string): string | null {
  let url: URL
  try {
    url = new URL(valore)
  } catch {
    return "Invalid address"
  }
  if (url.protocol !== "https:") return "The site must use https"
  if (url.username || url.password || url.search || url.hash) return "Use a site address without credentials, query or fragment"
  const host = url.hostname.toLowerCase().replace(/\.$/, '')
  const interno =
    host === "localhost" ||
    host.endsWith(".local") ||
    /^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) ||
    host.startsWith("[")
  return interno ? "A public site is required, not an internal address" : null
}

/** Token Shopify con client credentials: nessun login, valido 24 ore e senza refresh (si richiede di nuovo). */
async function tokenShopify(valori: Valori, credenziali: Valori, fetchFn: typeof fetch = fetch): Promise<Token> {
  if (!SHOPIFY.test(valori.shop ?? "")) throw new Error("Dominio Shopify non valido")
  const risposta = await fetchFn(`https://${valori.shop}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: credenziali.client_id, client_secret: credenziali.client_secret }),
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  })
  if (!risposta.ok) throw new Error(`Shopify ha rifiutato l'accesso (HTTP ${risposta.status})`)
  const dati = (await risposta.json()) as { access_token?: string; expires_in?: number; scope?: string }
  if (!dati.access_token) throw new Error("Shopify non ha restituito un token")
  const durata = Number(dati.expires_in)
  return {
    access_token: dati.access_token,
    scope: dati.scope,
    expires_at: Date.now() + (Number.isFinite(durata) && durata > 0 ? durata : 86_000) * 1000,
  }
}

const AUTENTICAZIONI_API = [
  { valore: "header", etichetta: "Chiave in un'intestazione (es. X-API-Key)" },
  { valore: "bearer", etichetta: "Token Bearer" },
  { valore: "basic", etichetta: "Utente e password (Basic)" },
  { valore: "oauth2", etichetta: "OAuth2 client credentials" },
  { valore: "nessuna", etichetta: "Nessuna" },
]
const PAGINAZIONI_API = [
  { valore: "nessuna", etichetta: "Nessuna (una sola risposta)" },
  { valore: "pagina", etichetta: "Numero di pagina (page, per_page)" },
  { valore: "offset", etichetta: "Offset e limit (o skip e limit)" },
  { valore: "cursore", etichetta: "Link alla pagina successiva" },
]

export const CATALOGO: Servizio[] = [
  {
    id: "instagram",
    nome: "Instagram",
    fornitore: "Meta",
    categoria: "social",
    descrizione: "Publish content and reply to comments and direct messages.",
    accesso: "login",
    campi: [],
    campiApp: app("ID app Instagram", "Chiave segreta app Instagram"),
    guida: {
      app: [
        { testo: "Crea un'app di tipo «Business» con il prodotto Instagram (API setup with Instagram login)", link: "https://developers.facebook.com/apps" },
        { testo: "Nella pagina API setup aggiungi il tuo account Instagram professionale" },
        { testo: RITORNO },
        { testo: "Copia ID e chiave segreta dell'app Instagram nei campi" },
      ],
      collega: [{ testo: "Premi «Accedi con Instagram» e approva i permessi" }],
      note: ["Meta accetta il ritorno solo su HTTPS: il login sarà disponibile quando Ishtar Lab sarà online."],
    },
    uso: SOLO_VERIFICA,
    documentazione: "https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login",
    iscrizione: "https://developers.facebook.com/apps",
    confermato: true,
    oauth: {
      autorizzazione: "https://www.instagram.com/oauth/authorize",
      token: "https://api.instagram.com/oauth/access_token",
      ambiti: [
        "instagram_business_basic",
        "instagram_business_content_publish",
        "instagram_business_manage_messages",
        "instagram_business_manage_comments",
      ],
      separatoreAmbiti: ",",
      pkce: false,
      richiedeHttps: true,
      scambioLungaDurata: "instagram",
    },
    prova: (_v, token) => ({
      url: `https://graph.instagram.com/me?fields=user_id,username&access_token=${encodeURIComponent(token?.access_token ?? "")}`,
      account: (d) => d.username,
    }),
  },
  {
    id: "facebook",
    nome: "Facebook",
    fornitore: "Meta",
    categoria: "social",
    descrizione: "Manage Pages, Messenger, catalogues and Instagram product tags.",
    accesso: "login",
    campi: [],
    campiApp: app("ID app", "Chiave segreta dell'app"),
    guida: {
      app: [
        { testo: "Crea un'app Meta di tipo «Business» con Facebook Login for Business", link: "https://developers.facebook.com/apps" },
        { testo: RITORNO },
        { testo: "Copia ID app e chiave segreta (Impostazioni › Di base) nei campi" },
      ],
      collega: [{ testo: "Premi «Accedi con Facebook» e scegli Pagine e cataloghi da collegare" }],
      note: ["Meta accetta il ritorno solo su HTTPS: il login sarà disponibile quando Ishtar Lab sarà online."],
    },
    uso: SOLO_VERIFICA,
    documentazione: "https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow",
    iscrizione: "https://developers.facebook.com/apps",
    confermato: true,
    oauth: {
      autorizzazione: `https://www.facebook.com/${GRAPH}/dialog/oauth`,
      token: `https://graph.facebook.com/${GRAPH}/oauth/access_token`,
      ambiti: ["pages_show_list", "pages_read_engagement", "pages_manage_posts", "business_management", "catalog_management"],
      separatoreAmbiti: ",",
      pkce: false,
      richiedeHttps: true,
    },
    prova: (_v, token) => ({
      url: `https://graph.facebook.com/${GRAPH}/me?fields=id,name&access_token=${encodeURIComponent(token?.access_token ?? "")}`,
      account: (d) => d.name,
    }),
  },
  {
    id: "tiktok",
    nome: "TikTok",
    fornitore: "TikTok",
    categoria: "social",
    descrizione: "Publish videos and read how your content performs.",
    accesso: "login",
    campi: [],
    campiApp: app("Client key", "Client secret"),
    guida: {
      app: [
        { testo: "Crea un'app con Login Kit (piattaforma «Desktop») e Content Posting API", link: "https://developers.tiktok.com/apps" },
        { testo: "Aggiungi una sandbox con il tuo account TikTok come utente di prova" },
        { testo: RITORNO },
        { testo: "Copia Client key e Client secret nei campi" },
      ],
      collega: [{ testo: "Premi «Accedi con TikTok» e approva i permessi" }],
      note: ["Finché TikTok non revisiona l'app (audit), i video pubblicati restano privati."],
    },
    uso: SOLO_VERIFICA,
    documentazione: "https://developers.tiktok.com/doc/login-kit-desktop",
    iscrizione: "https://developers.tiktok.com/",
    confermato: false,
    oauth: {
      autorizzazione: "https://www.tiktok.com/v2/auth/authorize/",
      token: "https://open.tiktokapis.com/v2/oauth/token/",
      ambiti: ["user.info.basic", "video.publish", "video.list"],
      separatoreAmbiti: ",",
      parametroClient: "client_key",
      pkce: true,
      pkceHex: true,
      richiedeHttps: false,
    },
    prova: (_v, token) => ({
      url: "https://open.tiktokapis.com/v2/user/info/?fields=display_name",
      headers: { authorization: `Bearer ${token?.access_token}` },
      account: (d) => d?.data?.user?.display_name,
    }),
  },
  {
    id: "pinterest",
    nome: "Pinterest",
    fornitore: "Pinterest",
    categoria: "social",
    descrizione: "Publish pins and connect your product catalogue.",
    accesso: "login",
    campi: [],
    campiApp: app("App id", "Chiave segreta dell'app"),
    guida: {
      app: [
        { testo: "Con un account business crea un'app e chiedi l'accesso «Trial» (Pinterest risponde via email)", link: "https://developers.pinterest.com/apps/" },
        { testo: RITORNO },
        { testo: "Copia App id e chiave segreta nei campi" },
      ],
      collega: [{ testo: "Premi «Accedi con Pinterest» e approva i permessi" }],
      note: ["Con l'accesso Trial i pin restano visibili solo a te; per lo Standard Pinterest chiede un video della procedura."],
    },
    uso: SOLO_VERIFICA,
    documentazione: "https://developers.pinterest.com/docs/getting-started/set-up-authentication-and-authorization/",
    iscrizione: "https://developers.pinterest.com/",
    confermato: true,
    oauth: {
      autorizzazione: "https://www.pinterest.com/oauth/",
      token: "https://api.pinterest.com/v5/oauth/token",
      ambiti: ["boards:read", "boards:write", "pins:read", "pins:write", "user_accounts:read"],
      separatoreAmbiti: ",",
      pkce: false,
      autenticazioneBasic: true,
      richiedeHttps: false,
      ritornoLocale: "localhost",
    },
    prova: (_v, token) => ({
      url: "https://api.pinterest.com/v5/user_account",
      headers: { authorization: `Bearer ${token?.access_token}` },
      account: (d) => d.username,
    }),
  },
  {
    id: "google",
    nome: "Google and YouTube",
    fornitore: "Google",
    categoria: "social",
    descrizione: "YouTube, Merchant Center and site statistics with a single sign-in.",
    accesso: "login",
    campi: [],
    campiApp: app("ID client", "Client secret"),
    guida: {
      app: [
        { testo: "Crea un progetto Google Cloud dedicato a Ishtar Lab", link: "https://console.cloud.google.com/projectcreate" },
        { testo: "In Google Auth Platform compila Branding e Pubblico: «Esterno», con il tuo account tra gli utenti di test", link: "https://console.cloud.google.com/auth/overview" },
        { testo: "Abilita Merchant API, Google Analytics Data API e YouTube Data API", link: "https://console.cloud.google.com/apis/library" },
        { testo: "In Client crea un client «Applicazione web» e, tra gli URI di reindirizzamento autorizzati, incolla l'indirizzo di ritorno qui sotto", link: "https://console.cloud.google.com/auth/clients" },
        { testo: "Copia ID client e client secret nei campi" },
      ],
      collega: [{ testo: "Premi «Accedi con Google» e scegli l'account del negozio" }],
      note: ["Con l'app in modalità Test, Google chiede di rifare l'accesso ogni 7 giorni."],
    },
    uso: SOLO_VERIFICA,
    documentazione: "https://developers.google.com/identity/protocols/oauth2/web-server",
    iscrizione: "https://console.cloud.google.com/auth/clients",
    confermato: true,
    oauth: {
      autorizzazione: "https://accounts.google.com/o/oauth2/v2/auth",
      token: "https://oauth2.googleapis.com/token",
      ambiti: [
        "openid",
        "email",
        "https://www.googleapis.com/auth/youtube.upload",
        "https://www.googleapis.com/auth/content",
        "https://www.googleapis.com/auth/analytics.readonly",
      ],
      pkce: true,
      richiedeHttps: false,
      extra: { access_type: "offline", prompt: "consent" },
    },
    prova: (_v, token) => ({
      url: "https://openidconnect.googleapis.com/v1/userinfo",
      headers: { authorization: `Bearer ${token?.access_token}` },
      account: (d) => d.email,
    }),
  },
  {
    id: "linkedin",
    nome: "LinkedIn",
    fornitore: "Microsoft",
    categoria: "social",
    descrizione: "Publish company updates and find new partners.",
    accesso: "login",
    campi: [],
    campiApp: app("Client ID", "Client secret"),
    guida: {
      app: [
        { testo: "Crea un'app LinkedIn collegata alla pagina del negozio", link: "https://www.linkedin.com/developers/apps" },
        { testo: "In Products attiva «Sign In with LinkedIn using OpenID Connect» e «Share on LinkedIn»" },
        { testo: RITORNO },
        { testo: "Copia Client ID e Client secret (scheda Auth) nei campi" },
      ],
      collega: [{ testo: "Premi «Accedi con LinkedIn» e approva i permessi" }],
      note: [
        "LinkedIn chiede un indirizzo di ritorno HTTPS: il login sarà disponibile quando Ishtar Lab sarà online.",
        "Senza rinnovo automatico, l'accesso va rifatto ogni 60 giorni.",
      ],
    },
    uso: SOLO_VERIFICA,
    documentazione: "https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow",
    iscrizione: "https://www.linkedin.com/developers/apps",
    confermato: true,
    oauth: {
      autorizzazione: "https://www.linkedin.com/oauth/v2/authorization",
      token: "https://www.linkedin.com/oauth/v2/accessToken",
      ambiti: ["openid", "profile", "w_member_social"],
      pkce: false,
      richiedeHttps: true,
    },
    prova: (_v, token) => ({
      url: "https://api.linkedin.com/v2/userinfo",
      headers: { authorization: `Bearer ${token?.access_token}` },
      account: (d) => d.name,
    }),
  },
  {
    id: "x",
    nome: "X",
    fornitore: "X Corp",
    categoria: "social",
    descrizione: "Publish posts and read interactions.",
    accesso: "login",
    campi: [],
    campiApp: app("Client ID", "Client secret"),
    guida: {
      app: [
        { testo: "Nella console di X crea una nuova app di tipo «Web App»", link: "https://console.x.com" },
        { testo: `${RITORNO} (callback URL, identico carattere per carattere)` },
        { testo: "Copia subito Client ID e Client secret: X li mostra una sola volta" },
      ],
      collega: [{ testo: "Premi «Accedi con X» e approva i permessi" }],
      note: ["X fa pagare ogni chiamata con crediti prepagati, anche la verifica dell'accesso."],
    },
    uso: SOLO_VERIFICA,
    documentazione: "https://docs.x.com/resources/fundamentals/authentication/oauth-2-0/authorization-code",
    iscrizione: "https://console.x.com",
    confermato: true,
    oauth: {
      autorizzazione: "https://x.com/i/oauth2/authorize",
      token: "https://api.x.com/2/oauth2/token",
      ambiti: ["tweet.read", "tweet.write", "users.read", "offline.access"],
      pkce: true,
      autenticazioneBasic: true,
      richiedeHttps: false,
    },
    prova: (_v, token) => ({
      url: "https://api.x.com/2/users/me",
      headers: { authorization: `Bearer ${token?.access_token}` },
      account: (d) => d?.data?.username,
    }),
  },
  {
    id: "whatsapp",
    nome: "WhatsApp Business",
    fornitore: "Meta",
    categoria: "messaggi",
    descrizione: "Customer conversations and order notifications.",
    accesso: "chiave",
    campi: [
      { chiave: "phone_number_id", etichetta: "ID numero di telefono", segreto: false },
      { chiave: "access_token", etichetta: "Token di accesso", segreto: true, aiuto: "Token permanente di un utente di sistema" },
    ],
    guida: {
      collega: [
        { testo: "Crea un'app Meta con il caso d'uso «Connect with customers through WhatsApp» e collega il numero", link: "https://developers.facebook.com/apps" },
        { testo: "In Business Manager crea un utente di sistema e genera un token permanente con whatsapp_business_messaging e whatsapp_business_management", link: "https://business.facebook.com/settings/system-users" },
        { testo: "Copia l'ID del numero di telefono (WhatsApp › API Setup) e il token nei campi" },
      ],
      note: ["I messaggi in arrivo richiedono un indirizzo HTTPS pubblico: su questo PC si può solo verificare l'accesso."],
    },
    uso: SOLO_VERIFICA,
    documentazione: "https://developers.facebook.com/docs/whatsapp/cloud-api/get-started",
    iscrizione: "https://business.facebook.com/",
    confermato: false,
    prova: (v) => ({
      url: `https://graph.facebook.com/${GRAPH}/${encodeURIComponent(v.phone_number_id)}`,
      headers: { authorization: `Bearer ${v.access_token}` },
      account: (d) => d.display_phone_number ?? d.verified_name,
    }),
  },
  {
    id: "telegram",
    nome: "Telegram",
    fornitore: "Telegram",
    categoria: "messaggi",
    descrizione: "Bot for customer messages: its private chats appear in the shop inbox. Use it only for this.",
    accesso: "chiave",
    campi: [{ chiave: "bot_token", etichetta: "Bot token", segreto: true, aiuto: "From @BotFather" }],
    guida: {
      collega: [
        { testo: "In Telegram scrivi a @BotFather il comando /newbot e scegli nome e indirizzo del bot", link: "https://t.me/BotFather" },
        { testo: "Copia il token che BotFather ti manda nel campo qui sotto" },
      ],
    },
    uso: "Funziona: i messaggi privati al bot arrivano in Chats e le risposte partono da lì",
    documentazione: "https://core.telegram.org/bots/api#getme",
    confermato: true,
    prova: (v) => ({
      url: `${baseTelegram()}/bot${v.bot_token}/getMe`,
      account: (d) => d?.result?.username,
    }),
  },
  {
    id: "chat_sito",
    nome: "Site chat",
    fornitore: "Supabase",
    categoria: "messaggi",
    descrizione:
      "Chat window for the shop's website: visitors' messages appear in Chats and replies go back to the same window. Messages wait in a Supabase project of their own, so this computer is never exposed to the internet.",
    accesso: "chiave",
    campi: [
      {
        chiave: "url",
        etichetta: "Project URL",
        segreto: false,
        segnaposto: "https://abcdefghijklmnopqrst.supabase.co",
        aiuto: "The chat project's address, in Supabase under Project Settings",
        legatoAlSegreto: true,
      },
      { chiave: "chiave", etichetta: "Secret key", segreto: true, segnaposto: "sb_secret_...", aiuto: "Project Settings → API Keys: the secret key, never the publishable one" },
      { chiave: "nome", etichetta: "Name shown to visitors", segreto: false, facoltativo: true, segnaposto: "Ishtar Hub", aiuto: "Signs the replies in the chat window" },
    ],
    guida: {
      collega: [
        { testo: "Prepara il progetto Supabase della chat seguendo la guida in chat-sito/LEGGIMI.md" },
        { testo: "Copia URL del progetto e chiave segreta (Project Settings › API Keys) nei campi", link: "https://supabase.com/dashboard" },
      ],
    },
    uso: "Funziona: i messaggi della chat del sito arrivano in Chats e le risposte tornano nella finestra",
    documentazione: "https://supabase.com/docs/guides/api/api-keys",
    confermato: true,
    valida: validaSito,
    provaPersonalizzata: (valori) => provaCasellaSito(valori),
  },
  {
    id: "casella_email",
    nome: "Shop mailbox",
    fornitore: "IMAP / SMTP",
    categoria: "email",
    descrizione:
      "The shop's email address: customer emails appear in Chats and replies go out in the same thread. Works with Gmail, Aruba, Libero, Register.it, iCloud and Yahoo; Outlook and Microsoft 365 are not supported yet.",
    accesso: "chiave",
    campi: [
      { chiave: "indirizzo", etichetta: "Email address", segreto: false, segnaposto: "shop@example.com", aiuto: "The address customers write to", legatoAlSegreto: true },
      { chiave: "nome", etichetta: "Sender name", segreto: false, facoltativo: true, segnaposto: "Ishtar Hub", aiuto: "Shown to customers next to the address" },
      { chiave: "utente", etichetta: "Username", segreto: false, facoltativo: true, aiuto: "Leave empty to use the email address", legatoAlSegreto: true },
      {
        chiave: "password",
        etichetta: "Password",
        segreto: true,
        aiuto: "Gmail, iCloud and Yahoo: an app password (needs two-step verification). Aruba, Libero and Register.it: the mailbox password",
      },
      { chiave: "imap_host", etichetta: "IMAP server", segreto: false, segnaposto: "imap.gmail.com", aiuto: "Aruba: imaps.aruba.it · Libero: imapmail.libero.it", legatoAlSegreto: true },
      { chiave: "imap_porta", etichetta: "IMAP port", segreto: false, facoltativo: true, segnaposto: "993", legatoAlSegreto: true, avanzato: true },
      { chiave: "smtp_host", etichetta: "SMTP server", segreto: false, segnaposto: "smtp.gmail.com", aiuto: "Aruba: smtps.aruba.it · Libero: smtp.libero.it", legatoAlSegreto: true },
      { chiave: "smtp_porta", etichetta: "SMTP port", segreto: false, facoltativo: true, segnaposto: "465", aiuto: "465 (SSL) or 587 (STARTTLS)", legatoAlSegreto: true, avanzato: true },
      {
        chiave: "server_verifica",
        etichetta: "Sender check server",
        segreto: false,
        facoltativo: true,
        segnaposto: "mx.google.com",
        aiuto: "Optional: the name your mail server writes in Authentication-Results, to tell customers' real addresses from forged ones",
        avanzato: true,
      },
    ],
    guida: {
      collega: [
        { testo: "Gmail, iCloud e Yahoo: attiva la verifica in due passaggi e crea una password per le app", link: "https://myaccount.google.com/apppasswords" },
        { testo: "Aruba, Libero e Register.it: usa la password della casella" },
        { testo: "Inserisci indirizzo, password e server IMAP/SMTP del tuo fornitore (esempi sotto i campi)" },
      ],
    },
    uso: "Funziona: le email dei clienti arrivano in Chats e le risposte partono nello stesso filo",
    documentazione: "https://support.google.com/mail/answer/7126229",
    confermato: true,
    valida: (v) => {
      if (!/^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z0-9-]{2,}$/i.test(v.indirizzo?.trim() ?? "")) return "Enter a valid email address"
      for (const campo of ["imap_host", "smtp_host"]) {
        if (!/^[a-z0-9.-]+$/i.test(v[campo]?.trim() ?? "")) return "Enter only the server name, for example imap.gmail.com"
      }
      for (const campo of ["imap_porta", "smtp_porta"]) {
        const porta = v[campo]?.trim()
        if (porta && (!/^\d{1,5}$/.test(porta) || Number(porta) < 1 || Number(porta) > 65535)) return "Ports are numbers, for example 993"
      }
      return null
    },
    provaPersonalizzata: (valori) => provaCasella(valori),
  },
  {
    id: "sendcloud",
    nome: "Sendcloud",
    fornitore: "Sendcloud",
    categoria: "spedizioni",
    descrizione: "Labels, tracking and returns with Poste, BRT, GLS and other couriers.",
    accesso: "chiave",
    campi: [
      { chiave: "public_key", etichetta: "Chiave pubblica", segreto: false },
      { chiave: "secret_key", etichetta: "Chiave segreta", segreto: true },
    ],
    guida: {
      collega: [
        { testo: "In Sendcloud apri Impostazioni › Integrazioni › Sendcloud API e premi «Connect»", link: "https://app.sendcloud.com/v2/settings/integrations/manage" },
        { testo: "Dai un nome (es. Ishtar Lab) e salva, lasciando spenta l'opzione «Use OAuth2»" },
        { testo: "Copia Public key e Secret key nei campi" },
      ],
    },
    uso: SOLO_VERIFICA,
    documentazione: "https://sendcloud.dev/docs/getting-started/how-to-create-your-api-keys",
    iscrizione: "https://www.sendcloud.com/",
    confermato: true,
    prova: (v) => ({
      url: "https://panel.sendcloud.sc/api/v3/user/auth/metadata",
      headers: { authorization: `Basic ${Buffer.from(`${v.public_key}:${v.secret_key}`).toString("base64")}` },
    }),
  },
  {
    id: "stripe",
    nome: "Stripe",
    fornitore: "Stripe",
    categoria: "pagamenti",
    descrizione: "Online payments, refunds and in-store payments.",
    accesso: "chiave",
    campi: [
      { chiave: "secret_key", etichetta: "Chiave con limitazioni", segreto: true, segnaposto: "rk_test_...", aiuto: "Chiave con limitazioni in sola lettura; usa quella di test finché le vendite non sono pronte" },
    ],
    guida: {
      collega: [
        { testo: "Nella Dashboard Stripe apri Sviluppatori › Chiavi API › «Crea chiave con limitazioni»", link: "https://dashboard.stripe.com/apikeys" },
        { testo: "Dai un nome e scegli «Lettura» per Saldo, Addebiti e Pagamenti; poi «Crea chiave»" },
        { testo: "Copia la chiave rk_… nel campo: Stripe non la mostrerà più" },
      ],
      note: ["Per un solo negozio Stripe non offre un «Accedi con Stripe»: serve la chiave."],
    },
    uso: SOLO_VERIFICA,
    documentazione: "https://docs.stripe.com/keys/restricted-api-keys",
    iscrizione: "https://dashboard.stripe.com/register",
    fase: "vendite",
    confermato: false,
    prova: (v) => ({
      url: "https://api.stripe.com/v1/balance",
      headers: { authorization: `Bearer ${v.secret_key}` },
      account: (d) => (d?.livemode === false ? "modalità di test" : undefined),
    }),
  },
  {
    id: "fatture-in-cloud",
    nome: "Fatture in Cloud",
    fornitore: "TeamSystem",
    categoria: "contabilita",
    descrizione: "Customer invoices and supplier documents.",
    accesso: "login",
    campi: [],
    campiApp: app("Client ID", "Client secret"),
    guida: {
      app: [
        { testo: "In Fatture in Cloud apri Impostazioni › Sviluppatore e crea una nuova app con autenticazione OAuth 2.0", link: "https://secure.fattureincloud.it/settings-developers" },
        { testo: `${RITORNO}, identico carattere per carattere` },
        { testo: "Aggiungi la tua email alla lista degli utenti ammessi dell'app" },
        { testo: "Copia Client ID e Client secret nei campi" },
      ],
      collega: [{ testo: "Premi «Accedi con Fatture in Cloud» e scegli l'azienda" }],
    },
    uso: SOLO_VERIFICA,
    documentazione: "https://developers.fattureincloud.it/docs/authentication/code-flow/vanilla-code/",
    iscrizione: "https://secure.fattureincloud.it/",
    fase: "vendite",
    confermato: true,
    oauth: {
      autorizzazione: "https://api-v2.fattureincloud.it/oauth/authorize",
      token: "https://api-v2.fattureincloud.it/oauth/token",
      ambiti: ["entity.clients:r", "issued_documents.invoices:r"],
      separatoreAmbiti: " ",
      pkce: false,
      corpoJson: true,
      richiedeHttps: false,
      ritornoLocale: "localhost",
    },
    prova: (_v, token) => ({
      url: "https://api-v2.fattureincloud.it/user/info",
      headers: { authorization: `Bearer ${token?.access_token}` },
      account: (d) => d?.data?.email,
    }),
  },
  {
    id: "brevo",
    nome: "Brevo",
    fornitore: "Brevo",
    categoria: "email",
    descrizione: "Transactional email, campaigns and SMS.",
    accesso: "chiave",
    campi: [{ chiave: "api_key", etichetta: "Chiave API", segreto: true }],
    guida: {
      collega: [
        { testo: "In Brevo apri Impostazioni › SMTP e API › Chiavi API e premi «Genera una nuova chiave API»", link: "https://app.brevo.com/settings/keys/api" },
        { testo: "Copia la chiave nel campo: Brevo la mostra una sola volta" },
      ],
      note: ["Se in Brevo è attivo il blocco degli IP sconosciuti, autorizza l'indirizzo di questo PC (Sicurezza › IP autorizzati)."],
    },
    uso: SOLO_VERIFICA,
    documentazione: "https://developers.brevo.com/docs/api-key-authentication",
    iscrizione: "https://www.brevo.com/",
    confermato: true,
    prova: (v) => ({
      url: "https://api.brevo.com/v3/account",
      headers: { "api-key": v.api_key },
      account: (d) => d.email,
    }),
  },
  {
    id: "resend",
    nome: "Resend",
    fornitore: "Resend",
    categoria: "email",
    descrizione: "Transactional email for confirmations, invitations and alerts.",
    accesso: "chiave",
    campi: [{ chiave: "api_key", etichetta: "Chiave API", segreto: true, segnaposto: "re_..." }],
    guida: {
      collega: [
        { testo: "In Resend apri API Keys e crea una chiave: «Sending access» basta per l'invio", link: "https://resend.com/api-keys" },
        { testo: "Copia la chiave re_… nel campo" },
      ],
    },
    uso: SOLO_VERIFICA,
    documentazione: "https://resend.com/docs/api-reference/api-keys/create-api-key",
    iscrizione: "https://resend.com/",
    confermato: true,
    prova: (v) => ({
      url: "https://api.resend.com/domains",
      headers: { authorization: `Bearer ${v.api_key}`, "user-agent": "ishtar-lab" },
      // Una chiave «Sending access» non può leggere i domini: Resend risponde 401 restricted_api_key, ma la chiave è valida.
      interpreta: (status, dati) => (status === 401 && dati?.name === "restricted_api_key" ? { ok: true, account: "chiave solo invio" } : null),
    }),
  },
  {
    id: "shopify",
    nome: "Shopify",
    fornitore: "Shopify",
    categoria: "negozi",
    descrizione: "Import products and orders from a Shopify shop.",
    accesso: "login",
    campi: [
      { chiave: "shop", etichetta: "Dominio del negozio", segreto: false, segnaposto: "tuonegozio.myshopify.com", aiuto: "Il dominio .myshopify.com, anche se il sito ne usa un altro" },
    ],
    campiApp: app("Client ID", "Client secret"),
    guida: {
      app: [
        { testo: "In Shopify apri Impostazioni › App › Sviluppa app e scegli «Build apps in Dev Dashboard» (serve il ruolo App developer)", link: "https://admin.shopify.com/settings/apps/development" },
        { testo: "Crea l'app; nella versione indica come URL https://shopify.dev/apps/default-app-home" },
        { testo: "Negli ambiti (Access) scegli read_products, read_inventory, read_orders, read_customers e, per gli ordini più vecchi di 60 giorni, read_all_orders; poi «Release»" },
        { testo: "In Installs installa l'app sul tuo negozio, poi in Settings copia Client ID e Client secret nei campi" },
        { testo: "Per i clienti: se Shopify lo chiede, in Access requests › Protected customer data seleziona nome, email e telefono" },
      ],
      collega: [{ testo: "Scrivi il dominio tuonegozio.myshopify.com e premi «Collega»: Ishtar Lab ottiene da solo l'accesso e lo rinnova ogni 24 ore" }],
      note: ["App e negozio devono appartenere alla stessa organizzazione Shopify.", "Con Ishtar Lab online potrai usare anche «Accedi con Shopify»."],
    },
    uso: "Importa prodotti, varianti, scorte, clienti e ordini in sola lettura, con anteprima",
    importa: true,
    documentazione: "https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens/client-credentials-grant",
    iscrizione: "https://www.shopify.com/",
    confermato: false,
    oauth: {
      autorizzazione: "https://{shop}/admin/oauth/authorize",
      token: "https://{shop}/admin/oauth/access_token",
      ambiti: ["read_products", "read_inventory", "read_orders", "read_customers"],
      separatoreAmbiti: ",",
      pkce: false,
      // Il ritorno su 127.0.0.1 non è documentato da Shopify: in locale si usa il token automatico.
      richiedeHttps: true,
      extraToken: { expiring: "1" },
      verificaRitorno: "shopify",
    },
    tokenAutomatico: tokenShopify,
    valida: (v) => (SHOPIFY.test(v.shop ?? "") ? null : "Scrivi il dominio come tuonegozio.myshopify.com"),
    prova: (v, token) => ({
      url: `https://${v.shop}/admin/api/2026-10/graphql.json`,
      headers: { "x-shopify-access-token": token?.access_token ?? "", "content-type": "application/json" },
      json: { query: "{ shop { name myshopifyDomain } }" },
      account: (d) => d?.data?.shop?.name ?? v.shop,
    }),
  },
  {
    id: "woocommerce",
    nome: "WooCommerce",
    fornitore: "Automattic",
    categoria: "negozi",
    descrizione: "Import products and orders from a WordPress site.",
    accesso: "chiave",
    campi: [
      { chiave: "site", etichetta: "Indirizzo del sito", segreto: false, segnaposto: "https://tuonegozio.it", legatoAlSegreto: true },
      { chiave: "consumer_key", etichetta: "Consumer key", segreto: false, segnaposto: "ck_..." },
      { chiave: "consumer_secret", etichetta: "Consumer secret", segreto: true, segnaposto: "cs_..." },
    ],
    guida: {
      collega: [
        { testo: "In WordPress apri WooCommerce › Impostazioni › Avanzate › REST API e premi «Aggiungi chiave»" },
        { testo: "Descrizione «Ishtar Lab», un utente amministratore, permessi «Lettura», poi «Genera chiave API»" },
        { testo: "Copia indirizzo del sito (https), Consumer key e Consumer secret nei campi" },
        { testo: "Se la verifica dice «indirizzo non trovato», in Impostazioni › Permalink scegli un formato diverso da «Semplice»" },
      ],
      note: ["Con Ishtar Lab online potrai collegarlo con un clic dall'accesso a WordPress, senza copiare chiavi."],
    },
    uso: "Importa prodotti, varianti, scorte, clienti e ordini in sola lettura, con anteprima",
    importa: true,
    documentazione: "https://developer.woocommerce.com/docs/apis/rest-api/authentication/",
    confermato: true,
    valida: (v) => sitoPubblico(v.site ?? ""),
    prova: (v) => ({
      url: (() => { const url = new URL(v.site); url.pathname = `${url.pathname.replace(/\/+$/, '')}/wp-json/wc/v3/system_status`; return url.toString() })(),
      headers: { authorization: `Basic ${Buffer.from(`${v.consumer_key}:${v.consumer_secret}`).toString("base64")}` },
      account: () => new URL(v.site).hostname,
    }),
  },
  {
    id: "api_personalizzata",
    nome: "E-commerce privato (API)",
    fornitore: "API personalizzata",
    categoria: "negozi",
    descrizione: "Importa prodotti, clienti e ordini dalle API REST del tuo sito, con l'associazione dei campi.",
    accesso: "chiave",
    campi: [
      { chiave: "base", etichetta: "Indirizzo base delle API", segreto: false, segnaposto: "https://tuosito.it/api/v1", legatoAlSegreto: true, aiuto: "Dalla documentazione delle API del sito; deve essere https" },
      { chiave: "autenticazione", etichetta: "Autenticazione", segreto: false, tipo: "scelta", opzioni: AUTENTICAZIONI_API },
      { chiave: "chiave", etichetta: "Chiave, token o password", segreto: true, facoltativo: true },
      { chiave: "utente", etichetta: "Nome utente (solo Basic)", segreto: false, facoltativo: true },
      { chiave: "percorso_prodotti", etichetta: "Percorso dei prodotti", segreto: false, facoltativo: true, segnaposto: "/products" },
      { chiave: "percorso_clienti", etichetta: "Percorso dei clienti", segreto: false, facoltativo: true, segnaposto: "/customers" },
      { chiave: "percorso_ordini", etichetta: "Percorso degli ordini", segreto: false, facoltativo: true, segnaposto: "/orders" },
      { chiave: "nome_header", etichetta: "Nome dell'intestazione", segreto: false, facoltativo: true, segnaposto: "X-API-Key", avanzato: true },
      { chiave: "token_url", etichetta: "Indirizzo del token OAuth2", segreto: false, facoltativo: true, legatoAlSegreto: true, segnaposto: "https://tuosito.it/oauth/token", avanzato: true },
      { chiave: "client_id", etichetta: "Client ID OAuth2", segreto: false, facoltativo: true, avanzato: true },
      { chiave: "client_secret", etichetta: "Client secret OAuth2", segreto: true, facoltativo: true, avanzato: true },
      { chiave: "ambiti", etichetta: "Ambiti OAuth2", segreto: false, facoltativo: true, segnaposto: "read", avanzato: true },
      { chiave: "elenco", etichetta: "Campo con l'elenco", segreto: false, facoltativo: true, segnaposto: "data", aiuto: "Vuoto se la risposta è già un elenco", avanzato: true },
      { chiave: "paginazione", etichetta: "Paginazione", segreto: false, tipo: "scelta", opzioni: PAGINAZIONI_API, avanzato: true },
      { chiave: "dimensione_pagina", etichetta: "Elementi per pagina", segreto: false, facoltativo: true, segnaposto: "100", avanzato: true },
      { chiave: "parametro_pagina", etichetta: "Parametro della pagina o dell'offset", segreto: false, facoltativo: true, segnaposto: "page / offset", aiuto: "Predefinito: page con le pagine, offset con l'offset (alcune API usano skip)", avanzato: true },
      { chiave: "parametro_dimensione", etichetta: "Parametro della dimensione", segreto: false, facoltativo: true, segnaposto: "per_page / limit", aiuto: "Predefinito: per_page con le pagine, limit con l'offset", avanzato: true },
      { chiave: "percorso_successivo", etichetta: "Campo con il link successivo", segreto: false, facoltativo: true, segnaposto: "links.next", avanzato: true },
      {
        chiave: "mappatura",
        etichetta: "Mappatura dei campi (JSON)",
        segreto: false,
        facoltativo: true,
        tipo: "json",
        avanzato: true,
        segnaposto: '{"prodotti": {"titolo": "nome", "prezzo": "price.amount"}}',
        aiuto: "Solo i campi che hanno un nome diverso: id, titolo, sku, prezzo, scorte, varianti… L'anteprima mostra i campi trovati",
      },
    ],
    guida: {
      collega: [
        { testo: "Dalla documentazione delle API del sito prendi l'indirizzo base (https) e il tipo di autenticazione" },
        { testo: "Inserisci la chiave o le credenziali e i percorsi di prodotti, clienti e ordini" },
        { testo: "Premi «Salva e verifica»; poi «Importa» mostra un'anteprima con i campi trovati" },
        { testo: "Se un campo ha un nome diverso, scrivilo in «Avanzate › Mappatura dei campi»" },
      ],
    },
    uso: "Importa prodotti, clienti e ordini in sola lettura, con anteprima e associazione dei campi",
    importa: true,
    documentazione: "https://developer.mozilla.org/it/docs/Web/HTTP/Authentication",
    confermato: false,
    valida: (v) => {
      const sito = sitoPubblico(v.base ?? "")
      if (sito) return sito
      if (v.autenticazione === "oauth2" && v.token_url && sitoPubblico(v.token_url)) return "L'indirizzo del token deve essere HTTPS pubblico"
      return validaPersonalizzata(v)
    },
    provaPersonalizzata: async (valori) => {
      const sorgente = sorgentePersonalizzata(valori)
      const tipo = TIPI_IMPORT.find((t) => valori[`percorso_${t}`]?.trim())
      if (!tipo) return { ok: false, errore: "Indica almeno un percorso" }
      try {
        await sorgente.campione(tipo)
        return { ok: true, account: new URL(valori.base).hostname }
      } catch (errore) {
        return { ok: false, errore: errore instanceof ErroreSorgente ? errore.message : "Il sito non è raggiungibile" }
      }
    },
  },
  {
    id: "anthropic",
    nome: "Claude",
    fornitore: "Anthropic",
    categoria: "ai",
    descrizione: "AI assistant for sales, customers and product copy.",
    accesso: "chiave",
    campi: [{ chiave: "api_key", etichetta: "Chiave API", segreto: true, segnaposto: "sk-ant-..." }],
    guida: {
      collega: [
        { testo: "Nella Console Claude apri Impostazioni › Chiavi API e premi «Create key»", link: "https://platform.claude.com/settings/keys" },
        { testo: "Limita la chiave a un solo workspace e scegli una scadenza" },
        { testo: "Copia la chiave sk-ant-… nel campo" },
      ],
      note: ["Anthropic non offre un login per app di terzi: serve la chiave."],
    },
    uso: SOLO_VERIFICA,
    documentazione: "https://platform.claude.com/docs/en/manage-claude/authentication",
    iscrizione: "https://platform.claude.com/",
    confermato: true,
    prova: (v) => ({
      url: "https://api.anthropic.com/v1/models",
      headers: { "x-api-key": v.api_key, "anthropic-version": "2023-06-01" },
    }),
  },
  {
    id: "plausible",
    nome: "Plausible",
    fornitore: "Plausible",
    categoria: "analisi",
    descrizione: "Privacy-friendly site statistics.",
    accesso: "chiave",
    campi: [
      { chiave: "site_id", etichetta: "Dominio del sito", segreto: false, segnaposto: "tuonegozio.it" },
      { chiave: "api_key", etichetta: "Chiave API", segreto: true },
    ],
    guida: {
      collega: [
        { testo: "In Plausible apri Impostazioni › API Keys e premi «New API Key»", link: "https://plausible.io/settings/api-keys" },
        { testo: "Scegli il tipo «Stats API» (serve il piano Business) e copia la chiave" },
        { testo: "Scrivi il dominio del sito come compare in Plausible" },
      ],
    },
    uso: SOLO_VERIFICA,
    documentazione: "https://plausible.io/docs/stats-api",
    iscrizione: "https://plausible.io/",
    confermato: true,
    prova: (v) => ({
      url: "https://plausible.io/api/v2/query",
      headers: { authorization: `Bearer ${v.api_key}`, "content-type": "application/json" },
      json: { site_id: v.site_id, metrics: ["visitors"], date_range: "7d" },
      account: () => v.site_id,
    }),
  },
]

/**
 * Servizio fittizio per collaudare i flussi senza account reali.
 * Esiste solo se CONNECTORS_DEMO_URL è impostato, quindi mai in produzione.
 */
function servizioDiProva(base: string): Servizio {
  return {
    id: "demo",
    nome: "Test service",
    fornitore: "Local only",
    categoria: "analisi",
    descrizione: "Try sign-in and keys without real accounts. It never appears in production.",
    accesso: "login",
    campi: [],
    campiApp: [
      { chiave: "client_id", etichetta: "ID applicazione", segreto: false, segnaposto: "test-app" },
      { chiave: "client_secret", etichetta: "Chiave segreta dell'applicazione", segreto: true, aiuto: "The test value is in the project README" },
    ],
    guida: { app: [{ testo: "Usa i valori di prova indicati nel README" }], collega: [{ testo: "Premi «Accedi»" }] },
    uso: "Solo prova",
    documentazione: base,
    confermato: true,
    oauth: { autorizzazione: `${base}/authorize`, token: `${base}/token`, ambiti: ["read"], pkce: true, richiedeHttps: false },
    prova: (_v, token) => ({
      url: `${base}/me`,
      headers: { authorization: `Bearer ${token?.access_token}` },
      account: (d) => d.account,
    }),
  }
}

export function catalogoAttivo(): Servizio[] {
  const demo = process.env.NODE_ENV !== 'production' && process.env.CONNECTORS_DEMO_URL
  return demo ? [...CATALOGO, servizioDiProva(demo)] : CATALOGO
}

export function trovaServizio(id: string): Servizio | undefined {
  return catalogoAttivo().find((s) => s.id === id)
}

/** Restituisce il primo problema dei valori inseriti, oppure null se sono validi. */
export function valoriValidi(servizio: Servizio, valori: Valori, campi: Campo[] = servizio.campi): string | null {
  for (const campo of campi) {
    const valore = valori[campo.chiave]
    if (!campo.facoltativo && !valore?.trim()) return `Fill in the ${campo.etichetta} field`
    if (valore && valore.length > (campo.tipo === "json" ? 20000 : 4096)) return `${campo.etichetta} is too long`
    if (valore && campo.opzioni && !campo.opzioni.some((o) => o.valore === valore)) return `${campo.etichetta}: scegli un valore dell'elenco`
  }
  return campi === servizio.campi ? servizio.valida?.(valori) ?? null : null
}

/**
 * Vero se i valori inseriti cambiano un server o un account legato ai campi segreti senza riscriverli: il segreto salvato
 * andrebbe da solo al server nuovo, scelto da chi modifica (che i segreti non li vede).
 */
export function segretoDaRiscrivere(servizio: Servizio, salvati: Valori | undefined, inseriti: Record<string, unknown>): boolean {
  if (!salvati) return false
  const scritto = (chiave: string) => typeof inseriti[chiave] === "string" && (inseriti[chiave] as string).trim() !== ""
  const cambiato = servizio.campi.some((c) => c.legatoAlSegreto && scritto(c.chiave) && (inseriti[c.chiave] as string).trim() !== (salvati[c.chiave] ?? ""))
  // Solo i segreti già salvati vanno riscritti: un segreto facoltativo mai inserito non c'è da mandare altrove.
  return cambiato && servizio.campi.some((c) => c.segreto && salvati[c.chiave] && !scritto(c.chiave))
}
