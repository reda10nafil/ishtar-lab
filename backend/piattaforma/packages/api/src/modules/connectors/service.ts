import { MedusaError, MedusaService } from "@medusajs/framework/utils"
import { ConnectorAccount } from "./models/connector-account"
import { ConnectorApp } from "./models/connector-app"
import { OauthState } from "./models/oauth-state"
import { catalogoAttivo, segretoDaRiscrivere, trovaServizio, valoriValidi, type Campo, type Servizio, type Token, type Valori } from "./catalogo"
import { cifra, controllaChiave, decifra } from "./crypto"
import { eseguiProva } from "./prova"
import { controllaRitornoShopify, creaPkce, creaStato, improntaStato, rinnovaToken, scambiaCodice, urlAutorizzazione } from "./oauth"

type Segreti = { valori: Valori; token?: Token }
export type ModoAccesso = "login" | "automatico" | "solo_online" | "chiave"

const DURATA_LOGIN_MS = 10 * 60 * 1000
const CREDENZIALI_ILLEGGIBILI = "Saved credentials can't be read (the encryption key changed or the data is damaged): enter them again"
const MARGINE_RINNOVO_MS = 24 * 60 * 60 * 1000
/** Un token che scade entro questo margine si rinnova prima di usarlo. */
const MARGINE_USO_MS = 5 * 60 * 1000
const APP_MANCANTE = "Configura prima l'app del servizio: segui la guida e salva Client ID e segreto"

function chiave(): string {
  const valore = process.env.CONNECTORS_KEY
  if (!valore) throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "CONNECTORS_KEY is not configured")
  return valore
}

/**
 * Indirizzo di ritorno dal login. Alcuni fornitori ammettono in locale solo «localhost» (confronto esatto della stringa):
 * per loro si registra http://localhost:porta invece di 127.0.0.1, che porta allo stesso backend.
 */
export function indirizzoRitorno(servizio?: Servizio): string {
  const base = `${process.env.PUBLIC_BACKEND_URL}/connectors/oauth/callback`
  if (servizio?.oauth?.ritornoLocale !== "localhost") return base
  try {
    const url = new URL(base)
    if (url.protocol === "http:" && url.hostname === "127.0.0.1") url.hostname = "localhost"
    return url.toString()
  } catch {
    return base
  }
}

/** Come si collega il servizio adesso, con l'indirizzo di ritorno attuale (HTTPS o solo questo PC). */
export function modoAccesso(servizio: Servizio, ritorno = indirizzoRitorno(servizio)): ModoAccesso {
  if (!servizio.oauth) return "chiave"
  if (!servizio.oauth.richiedeHttps || ritorno.startsWith("https://")) return "login"
  return servizio.tokenAutomatico ? "automatico" : "solo_online"
}

/** App del titolare scritta nella configurazione del server (CONNECTORS_APP_<ID>_CLIENT_ID e _CLIENT_SECRET). */
export function appDaAmbiente(servizio: Servizio, ambiente: NodeJS.ProcessEnv = process.env): Valori | null {
  if (!servizio.campiApp?.length) return null
  const prefisso = `CONNECTORS_APP_${servizio.id.toUpperCase().replace(/[^A-Z0-9]/g, "_")}_`
  const valori: Valori = {}
  for (const campo of servizio.campiApp) {
    const valore = ambiente[prefisso + campo.chiave.toUpperCase()]?.trim()
    if (valore) valori[campo.chiave] = valore
  }
  return valoriValidi(servizio, valori, servizio.campiApp) ? null : valori
}

function servizioOErrore(id: string): Servizio {
  const servizio = trovaServizio(id)
  if (!servizio) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Unknown service")
  return servizio
}

/** Le credenziali salvate sono ancora quelle usate (ogni valore usato coincide con quello salvato)? */
export function stessiValori(salvati: Record<string, string> | undefined, usati: Record<string, string>): boolean {
  return Boolean(salvati) && Object.entries(usati).every(([chiave, valore]) => salvati![chiave] === valore)
}

/** Vista di un campo per l'interfaccia: i valori segreti non escono mai dal server. */
function vistaCampo(c: Campo, valori: Valori) {
  return {
    chiave: c.chiave,
    etichetta: c.etichetta,
    segreto: c.segreto,
    segnaposto: c.segnaposto ?? null,
    aiuto: c.aiuto ?? null,
    facoltativo: Boolean(c.facoltativo),
    tipo: c.tipo ?? "testo",
    opzioni: c.opzioni ?? [],
    avanzato: Boolean(c.avanzato),
    impostato: Boolean(valori[c.chiave]),
    valore: c.segreto ? null : valori[c.chiave] ?? null,
  }
}

/** Valori puliti: solo i campi noti, con i segreti lasciati vuoti che conservano quelli già salvati. */
function unisci(campi: Campo[], precedenti: Valori, inseriti: Record<string, unknown>): Valori {
  const noti = new Set(campi.map((c) => c.chiave))
  const pulito: Valori = {}
  for (const [k, v] of Object.entries(precedenti)) if (noti.has(k)) pulito[k] = v
  for (const [k, v] of Object.entries(inseriti)) {
    if (!noti.has(k) || typeof v !== "string") continue
    if (v.trim()) pulito[k] = v.trim()
    // Un campo non segreto svuotato si toglie; un segreto vuoto vuol dire «lascia quello salvato».
    else if (!campi.find((c) => c.chiave === k)?.segreto) delete pulito[k]
  }
  return pulito
}

export default class ConnectorsModuleService extends MedusaService({ ConnectorAccount, OauthState, ConnectorApp }) {
  private leggiSegreti(cifrato: string): Segreti {
    return JSON.parse(decifra(cifrato, chiave())) as Segreti
  }

  /**
   * Credenziali che non si decifrano più (chiave cambiata, dato danneggiato): null invece di un errore che fermerebbe
   * l'intero elenco. Una chiave mancante o scritta male resta un errore immediato: «scollega» cancellerebbe dati che
   * con la chiave giusta si leggono ancora.
   */
  private leggiSegretiSicuri(cifrato: string): Segreti | null {
    controllaChiave(chiave())
    try {
      return this.leggiSegreti(cifrato)
    } catch {
      return null
    }
  }

  /** Come leggiSegreti, ma con un messaggio chiaro quando le credenziali salvate non si leggono più. */
  private leggiSegretiOErrore(cifrato: string): Segreti {
    const segreti = this.leggiSegretiSicuri(cifrato)
    if (!segreti) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, CREDENZIALI_ILLEGGIBILI)
    return segreti
  }

  private scriviSegreti(segreti: Segreti): string {
    return cifra(JSON.stringify(segreti), chiave())
  }

  private async conto(provider: string) {
    const [conto] = await this.listConnectorAccounts({ provider })
    return conto
  }

  private async recordApp(provider: string) {
    const [app] = await this.listConnectorApps({ provider })
    return app
  }

  /** App del titolare: quella salvata dal pannello, altrimenti quella della configurazione del server; null se manca. */
  async appDi(servizio: Servizio): Promise<{ valori: Valori; origine: "pannello" | "server" } | null> {
    if (!servizio.campiApp?.length) return null
    const record = await this.recordApp(servizio.id)
    const letti = record ? this.leggiSegretiSicuri(record.secret) : null
    if (letti && !valoriValidi(servizio, letti.valori, servizio.campiApp)) return { valori: letti.valori, origine: "pannello" }
    const ambiente = appDaAmbiente(servizio)
    return ambiente ? { valori: ambiente, origine: "server" } : null
  }

  private async appOErrore(servizio: Servizio): Promise<Valori> {
    const app = await this.appDi(servizio)
    if (!app) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, APP_MANCANTE)
    return app.valori
  }

  /** Vista per l'interfaccia: i valori segreti non escono mai dal server. */
  async elenco() {
    const conti = await this.listConnectorAccounts({})
    const app = await this.listConnectorApps({})
    const perServizio = new Map(conti.map((c) => [c.provider, c]))
    const appPerServizio = new Map(app.map((a) => [a.provider, a]))
    return catalogoAttivo().map((s) => {
      const ritorno = indirizzoRitorno(s)
      const conto = perServizio.get(s.id)
      const letti = conto ? this.leggiSegretiSicuri(conto.secret) : null
      const illeggibile = Boolean(conto) && !letti
      const valori = letti?.valori ?? {}
      const recordApp = appPerServizio.get(s.id)
      const appLetta = recordApp ? this.leggiSegretiSicuri(recordApp.secret) : null
      const appAmbiente = s.campiApp ? appDaAmbiente(s) : null
      const appValida = Boolean(appLetta && s.campiApp && !valoriValidi(s, appLetta.valori, s.campiApp))
      return {
        id: s.id,
        nome: s.nome,
        fornitore: s.fornitore,
        categoria: s.categoria,
        descrizione: s.descrizione,
        accesso: s.accesso,
        modo: modoAccesso(s, ritorno),
        login_online: Boolean(s.oauth?.richiedeHttps && !ritorno.startsWith("https://")),
        documentazione: s.documentazione,
        iscrizione: s.iscrizione ?? null,
        fase: s.fase ?? null,
        confermato: s.confermato,
        guida: s.guida,
        uso: s.uso,
        importa: Boolean(s.importa),
        ambiti: s.oauth?.ambiti ?? [],
        indirizzo_ritorno: s.oauth ? ritorno : null,
        richiede_dominio: Boolean(s.oauth?.richiedeHttps && !ritorno.startsWith("https://") && !s.tokenAutomatico),
        app: s.campiApp
          ? {
              configurata: appValida || Boolean(appAmbiente),
              origine: appValida ? "pannello" : appAmbiente ? "server" : null,
              illeggibile: Boolean(recordApp) && !appLetta,
              campi: s.campiApp.map((c) => vistaCampo(c, appValida ? appLetta!.valori : {})),
            }
          : null,
        campi: s.campi.map((c) => vistaCampo(c, valori)),
        stato: illeggibile ? "errore" : conto?.status ?? "non_collegato",
        account: conto?.account_label ?? null,
        ultimo_controllo: conto?.last_checked_at ?? null,
        scadenza: conto?.expires_at ?? null,
        errore: illeggibile ? CREDENZIALI_ILLEGGIBILI : conto?.last_error ?? null,
      }
    })
  }

  /** Salva una volta le credenziali dell'app sviluppatore. Un segreto lasciato vuoto conserva quello già salvato. */
  async salvaApp(id: string, inseriti: Record<string, unknown>) {
    const servizio = servizioOErrore(id)
    if (!servizio.campiApp?.length) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Questo servizio non usa un'app sviluppatore")
    const record = await this.recordApp(id)
    const precedenti = (record ? this.leggiSegretiSicuri(record.secret) : null)?.valori ?? {}
    // Cambiare il Client ID senza riscrivere il segreto lo manderebbe a un'altra app: si chiede di riscriverlo.
    const nuovoId = typeof inseriti.client_id === "string" ? inseriti.client_id.trim() : ""
    if (precedenti.client_id && nuovoId && nuovoId !== precedenti.client_id && !(typeof inseriti.client_secret === "string" && inseriti.client_secret.trim())) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Hai cambiato il Client ID: scrivi di nuovo anche il segreto")
    }
    const valori = unisci(servizio.campiApp, precedenti, inseriti)
    const problema = valoriValidi(servizio, valori, servizio.campiApp)
    if (problema) throw new MedusaError(MedusaError.Types.INVALID_DATA, problema)
    const secret = this.scriviSegreti({ valori })
    if (record) await this.updateConnectorApps({ id: record.id, secret })
    else await this.createConnectorApps({ provider: id, secret })
    // Un'app diversa rende inutilizzabile l'accesso fatto con quella di prima.
    const conto = await this.conto(id)
    if (conto && precedenti.client_id && precedenti.client_id !== valori.client_id) await this.deleteConnectorAccounts(conto.id)
    return { ok: true as const }
  }

  /** Toglie l'app sviluppatore e, con lei, l'account collegato (senza l'app il token non si rinnova). */
  async dimenticaApp(id: string) {
    servizioOErrore(id)
    const record = await this.recordApp(id)
    if (record) await this.deleteConnectorApps(record.id)
    await this.scollega(id)
  }

  /** Salva i dati del collegamento (senza verificarli). */
  private async salvaCampi(servizio: Servizio, inseriti: Record<string, unknown>) {
    const conto = await this.conto(servizio.id)
    // Credenziali illeggibili: si riparte dai valori inseriti ora (per i servizi con login serve un nuovo accesso).
    const precedenti = (conto ? this.leggiSegretiSicuri(conto.secret) : null) ?? { valori: {} as Valori }
    if (conto && segretoDaRiscrivere(servizio, precedenti.valori, inseriti)) {
      const segreti = servizio.campi.filter((c) => c.segreto && precedenti.valori[c.chiave]).map((c) => c.etichetta.toLowerCase()).join(" e ")
      throw new MedusaError(MedusaError.Types.INVALID_DATA, `Per cambiare queste impostazioni scrivi di nuovo: ${segreti}`)
    }
    const valori = unisci(servizio.campi, precedenti.valori, inseriti)
    const problema = valoriValidi(servizio, valori)
    if (problema) throw new MedusaError(MedusaError.Types.INVALID_DATA, problema)
    // Con un account diverso (dominio cambiato) il token di prima non vale più.
    const stessoAccount = servizio.campi
      .filter((c) => c.legatoAlSegreto || c.chiave === "shop")
      .every((c) => (precedenti.valori[c.chiave] ?? "") === (valori[c.chiave] ?? ""))
    const token = stessoAccount ? precedenti.token : undefined
    const secret = this.scriviSegreti({ valori, token })
    const dati = { secret, status: "da_collegare" as const, last_error: null, ...(token ? {} : { expires_at: null }) }
    if (conto) await this.updateConnectorAccounts({ id: conto.id, ...dati })
    else await this.createConnectorAccounts({ provider: servizio.id, ...dati })
    return valori
  }

  /** Salva i dati inseriti e, quando non serve un login nel browser, verifica subito il collegamento. */
  async salva(id: string, inseriti: Valori) {
    const servizio = servizioOErrore(id)
    await this.salvaCampi(servizio, inseriti)
    const modo = modoAccesso(servizio)
    return modo === "chiave" || modo === "automatico" ? this.verifica(id) : { ok: true as const }
  }

  /** Token ottenuto dal server (Shopify client credentials) e salvato cifrato. */
  private async ottieniTokenAutomatico(servizio: Servizio, conto: { id: string }, valori: Valori): Promise<Token> {
    const app = await this.appOErrore(servizio)
    let token: Token
    try {
      token = await servizio.tokenAutomatico!(valori, app)
    } catch {
      throw new ErroreAccesso(
        `${servizio.nome} non ha concesso l'accesso: controlla Client ID e segreto, che l'app sia installata sul negozio e appartenga alla stessa organizzazione`
      )
    }
    await this.updateConnectorAccounts({
      id: conto.id,
      secret: this.scriviSegreti({ valori, token }),
      expires_at: token.expires_at ? new Date(token.expires_at) : null,
    })
    return token
  }

  /** Prova reale sul servizio e aggiornamento dello stato. */
  async verifica(id: string) {
    const servizio = servizioOErrore(id)
    const conto = await this.conto(id)
    if (!conto) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Service not set up yet")
    const segreti = this.leggiSegretiOErrore(conto.secret)
    const { valori } = segreti
    let token = segreti.token
    // Token automatico solo se l'accesso non viene da un login (che ha il suo refresh e va rinnovato così).
    if (servizio.tokenAutomatico && !token?.refresh_token && (!token || (token.expires_at ?? 0) < Date.now() + MARGINE_USO_MS)) {
      try {
        token = await this.ottieniTokenAutomatico(servizio, conto, valori)
      } catch (errore) {
        if (!(errore instanceof ErroreAccesso)) throw errore
        await this.updateConnectorAccounts({ id: conto.id, status: "errore", last_error: errore.message, last_checked_at: new Date() })
        return { ok: false as const, errore: errore.message }
      }
    }
    if (servizio.accesso === "login" && !token) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Sign in to the service first")
    }
    const esito = await eseguiProva(servizio, valori, token)
    await this.updateConnectorAccounts({
      id: conto.id,
      status: esito.ok ? "collegato" : "errore",
      account_label: esito.ok ? esito.account ?? conto.account_label : conto.account_label,
      last_error: esito.ok ? null : esito.errore,
      last_checked_at: new Date(),
    })
    return esito
  }

  /**
   * Credenziali di un servizio collegato, per i canali della casella dei clienti (lettura dei messaggi e invio delle
   * risposte). Solo lato server: nessuna rotta le restituisce. Null se il servizio non è collegato, è in errore (fino a
   * una nuova prova dalla console) o le credenziali non si leggono più.
   */
  async credenzialiCollegate(id: string): Promise<{ valori: Valori; token?: Token; account: string | null } | null> {
    servizioOErrore(id)
    const conto = await this.conto(id)
    if (!conto || conto.status !== "collegato") return null
    const segreti = this.leggiSegretiSicuri(conto.secret)
    return segreti ? { valori: segreti.valori, token: segreti.token, account: conto.account_label ?? null } : null
  }

  /**
   * Credenziali pronte per leggere dal servizio (import): token rinnovato se sta per scadere. Solo lato server.
   * Errore con un messaggio per l'utente se il servizio non è collegato.
   */
  async accessoPerImport(id: string): Promise<{ valori: Valori; token?: Token; account: string | null }> {
    const servizio = servizioOErrore(id)
    const conto = await this.conto(id)
    if (!conto || conto.status !== "collegato") throw new MedusaError(MedusaError.Types.NOT_ALLOWED, `Collega prima ${servizio.nome}`)
    const segreti = this.leggiSegretiOErrore(conto.secret)
    let token = segreti.token
    const inScadenza = token?.expires_at !== undefined && token.expires_at < Date.now() + MARGINE_USO_MS
    if (servizio.tokenAutomatico && !token?.refresh_token && (!token || inScadenza)) {
      try {
        token = await this.ottieniTokenAutomatico(servizio, conto, segreti.valori)
      } catch (errore) {
        if (!(errore instanceof ErroreAccesso)) throw errore
        await this.segnaErrore(id, errore.message)
        throw new MedusaError(MedusaError.Types.NOT_ALLOWED, errore.message)
      }
    } else if (servizio.oauth && token && inScadenza) {
      const app = await this.appOErrore(servizio)
      try {
        token = await rinnovaToken(servizio, app.client_id, app.client_secret, token, fetch, segreti.valori)
      } catch {
        await this.segnaErrore(id, "Renewal failed: sign in again")
        throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Accesso scaduto: accedi di nuovo al servizio")
      }
      await this.updateConnectorAccounts({ id: conto.id, secret: this.scriviSegreti({ valori: segreti.valori, token }), expires_at: token.expires_at ? new Date(token.expires_at) : null })
    }
    return { valori: segreti.valori, token, account: conto.account_label ?? null }
  }

  /**
   * Mette il connettore in errore con un messaggio fisso. `usati`: le credenziali con cui è fallita la chiamata (per
   * Telegram il token): se nel frattempo sono cambiate, l'errore riguarda quelle vecchie e il connettore non si tocca.
   */
  async segnaErrore(id: string, messaggio: string, usati?: string | Record<string, string>) {
    servizioOErrore(id)
    const conto = await this.conto(id)
    if (!conto) return
    const controllo = typeof usati === "string" ? { bot_token: usati } : usati
    if (controllo !== undefined && !stessiValori(this.leggiSegretiSicuri(conto.secret)?.valori, controllo)) return
    await this.updateConnectorAccounts({ id: conto.id, status: "errore", last_error: messaggio, last_checked_at: new Date() })
  }

  /** Scollega l'account: l'app sviluppatore resta, così il collegamento successivo è solo un login. */
  async scollega(id: string) {
    servizioOErrore(id)
    const conto = await this.conto(id)
    if (conto) await this.deleteConnectorAccounts(conto.id)
  }

  /** Collega senza login nel browser (Shopify client credentials): salva i dati, ottiene il token e lo verifica. */
  async collegaAutomatico(id: string, inseriti: Record<string, unknown> = {}) {
    const servizio = servizioOErrore(id)
    if (!servizio.tokenAutomatico) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Questo servizio si collega con l'accesso")
    await this.appOErrore(servizio)
    await this.salvaCampi(servizio, inseriti)
    return this.verifica(id)
  }

  /** Prepara il login: salva i dati del collegamento e restituisce l'indirizzo del servizio a cui mandare l'utente. */
  async avviaLogin(id: string, inseriti: Record<string, unknown> = {}) {
    const servizio = servizioOErrore(id)
    if (servizio.accesso !== "login" || !servizio.oauth) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "This service uses an API key")
    const ritorno = indirizzoRitorno(servizio)
    if (servizio.oauth.richiedeHttps && !ritorno.startsWith("https://")) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, `${servizio.nome}: l'accesso sarà disponibile quando Ishtar Lab sarà online in HTTPS`)
    }
    const app = await this.appOErrore(servizio)
    const conto = await this.conto(id)
    const valori = servizio.campi.length || !conto ? await this.salvaCampi(servizio, inseriti) : this.leggiSegretiOErrore(conto.secret).valori

    const scaduti = await this.listOauthStates({ expires_at: { $lt: new Date() } })
    if (scaduti.length) await this.deleteOauthStates(scaduti.map((s) => s.id))

    const stato = creaStato()
    const { verifier, challenge } = creaPkce(servizio.oauth.pkceHex)
    await this.createOauthStates({
      provider: id,
      state_hash: improntaStato(stato),
      verifier: cifra(verifier, chiave()),
      expires_at: new Date(Date.now() + DURATA_LOGIN_MS),
    })
    return urlAutorizzazione(servizio, { clientId: app.client_id, redirectUri: ritorno, state: stato, challenge, valori })
  }

  /** Conclude il login. Lo stato vale una sola volta e scade dopo pochi minuti. */
  async completaLogin(stato: string, codice: string, parametri: Record<string, unknown> = {}) {
    const [salvato] = await this.listOauthStates({ state_hash: improntaStato(stato) })
    if (!salvato) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Sign-in not valid or already used")
    await this.deleteOauthStates(salvato.id)
    if (new Date(salvato.expires_at).getTime() < Date.now()) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Sign-in expired: try again")
    }
    const servizio = servizioOErrore(salvato.provider)
    const conto = await this.conto(salvato.provider)
    if (!conto) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Connection removed during sign-in")
    const { valori } = this.leggiSegretiOErrore(conto.secret)
    const app = await this.appOErrore(servizio)
    if (servizio.oauth?.verificaRitorno === "shopify" && controllaRitornoShopify(parametri, app.client_secret, valori.shop)) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Ritorno da Shopify non valido")
    }
    const token = await scambiaCodice(servizio, {
      clientId: app.client_id,
      clientSecret: app.client_secret,
      code: codice,
      redirectUri: indirizzoRitorno(servizio),
      verifier: decifra(salvato.verifier, chiave()),
      valori,
    })
    await this.updateConnectorAccounts({
      id: conto.id,
      secret: this.scriviSegreti({ valori, token }),
      expires_at: token.expires_at ? new Date(token.expires_at) : null,
    })
    await this.verifica(salvato.provider)
    return servizio
  }

  /** Rinnova i token in scadenza; se non riesce segnala l'errore nella pagina Connettori. */
  async rinnovaScadenze() {
    const limite = new Date(Date.now() + MARGINE_RINNOVO_MS)
    const conti = await this.listConnectorAccounts({ status: "collegato", expires_at: { $lt: limite } })
    let rinnovati = 0
    for (const conto of conti) {
      const servizio = trovaServizio(conto.provider)
      if (!servizio?.oauth && !servizio?.tokenAutomatico) continue
      // Una credenziale illeggibile non deve fermare il rinnovo degli altri connettori: si segnala e si prosegue.
      const segreti = this.leggiSegretiSicuri(conto.secret)
      if (!segreti) {
        await this.updateConnectorAccounts({ id: conto.id, status: "errore", last_error: CREDENZIALI_ILLEGGIBILI })
        continue
      }
      const { valori, token } = segreti
      // Token automatico (Shopify client credentials): si rinnova quando serve, in verifica e prima dell'import. Rinnovarlo
      // qui ogni ora farebbe diventare «da sistemare» il connettore per una semplice interruzione di rete.
      if (servizio.tokenAutomatico && !token?.refresh_token) continue
      try {
        if (!token) continue
        const app = await this.appDi(servizio)
        if (!app) throw new Error("app mancante")
        const nuovo = await rinnovaToken(servizio, app.valori.client_id, app.valori.client_secret, token, fetch, valori)
        await this.updateConnectorAccounts({
          id: conto.id,
          secret: this.scriviSegreti({ valori, token: nuovo }),
          expires_at: nuovo.expires_at ? new Date(nuovo.expires_at) : null,
          last_error: null,
        })
        rinnovati += 1
      } catch {
        await this.updateConnectorAccounts({ id: conto.id, status: "errore", last_error: "Renewal failed: sign in again" })
      }
    }
    return rinnovati
  }
}

/** Il servizio non ha concesso il token automatico: messaggio da mostrare così com'è. */
class ErroreAccesso extends Error {}
