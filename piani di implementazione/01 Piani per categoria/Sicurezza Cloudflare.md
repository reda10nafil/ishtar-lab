---
title: "Sicurezza Cloudflare"
updated: 2026-11-21
type: documentazione-progetto
tags: [ishtar-lab, piano, sicurezza, cloudflare, turnstile]
---

# Sicurezza Cloudflare

## Esito dell'audit — 21 novembre 2026

**Perimetro:** versione 1 di Ishtar Lab nella cartella `redx`, con attenzione a Turnstile, alla chat del sito, alla configurazione Supabase, alla policy CSP e alle eventuali superfici Cloudflare. Esclusi versione 2, salvataggio storico, dipendenze generate e copie di backup. Revisione offline dei file del progetto e confronto con la documentazione ufficiale Cloudflare aggiornata al 21 novembre 2026. Nessun accesso alla dashboard Cloudflare o Supabase, al DNS del negozio, al sito ospitante, né a un ambiente remoto collegato.

**Risultato:** nel codice della v1 Cloudflare è presente solo come caricamento del widget Turnstile per la chat del sito. Non sono presenti configurazioni Cloudflare DNS/proxy, Tunnel, WAF, Access, Pages, Workers o certificati. Il pannello e i servizi Ishtar locali sono documentati come `127.0.0.1`; la chat usa un progetto Supabase separato che il titolare deve configurare manualmente. Perciò non è possibile certificare account, dominio, impostazioni effettive, chiavi, regole o traffico Cloudflare. L'integrazione Turnstile nel client è predisposta, ma il suo presidio di sicurezza dipende dalla convalida server-side attiva nel progetto Supabase reale.

La Deep Scan automatica di Codex Security non è partita: il tool è andato in timeout dopo 300 secondi nell'avvio del workbench. Quindi questo documento riporta una revisione mirata delle aree Cloudflare e fonti ufficiali, non un audit automatizzato completo di tutto il repository né una scansione con esito zero-rilievi. Non sono stati avviati altri test o scansioni sostitutive.

Questo documento è un audit del codice/configurazione consegnati e un piano. Non attesta una verifica live, una protezione di produzione attiva o l'assenza di vulnerabilità nel resto dell'applicazione.

## Rilievi e rischi

| ID | Stato | Priorità proposta | Rilievo, evidenza e impatto |
|---|---|---:|---|
| CF-01 | **Gap di configurazione da chiudere prima della chat live** | P0 | Il widget invia il token Turnstile solo se è presente `data-turnstile`; senza la chiave chiama `signInAnonymously()` senza captcha (`backend/chat-sito/widget/src/widget.mjs:220`, `backend/chat-sito/widget/src/casella.mjs:68`, `backend/chat-sito/widget/src/stato.mjs:142`). È quindi possibile saltare il controllo nel browser e chiamare direttamente l'API Supabase. Questo diventa un bypass effettivo se il progetto remoto non ha CAPTCHA Turnstile abilitato e la sua chiave segreta configurata in Supabase Auth. La guida lo richiede, ma non c'è provisioning automatico né prova sul progetto remoto. Abilitare il CAPTCHA server-side è il controllo decisivo; non fidarsi del widget come enforcement. L'attuale limite Supabase (30 accessi anonimi/ora/IP) e i limiti SQL per singolo visitatore non impediscono da soli la creazione di molte identità da reti/IP diversi, quindi un abuso distribuito potrebbe riempire la casella (soglia applicativa 5.000 messaggi in attesa) e bloccare nuovi messaggi. Nessun abuso live è stato eseguito. |
| CF-02 | **Rischio operativo circoscritto alle prove locali** | P1 | La configurazione locale contiene la chiave segreta pubblica di test Turnstile che accetta sempre (`backend/chat-sito/casella/supabase/config.toml:219-222`). Il commento la limita alle prove locali. È corretto per test deterministici e non è una chiave di produzione; copiarla nella dashboard reale disattiverebbe di fatto la protezione. La separazione reale è descritta nella guida, ma non è imposta da un controllo automatico. |
| CF-03 | **Limite di copertura** | P1 | La guida insegna a creare il widget e inserire i domini, ma account, hostname consentiti, modalità Managed, chiavi, CAPTCHA Supabase, rotazione e monitoraggio sono impostazioni manuali non verificabili da questa copia (`backend/chat-sito/GUIDA.md:48-55`). Una chiave pubblicabile va nel sito; la secret key solo in Supabase. Nessun controllo automatico impedisce hostname troppo ampi, chiave sbagliata o ambienti condivisi. |
| CF-04 | **Limite di copertura** | P1 | La CSP della guida include gli host Turnstile in `script-src` e `frame-src` e l'endpoint Supabase in `connect-src` (`backend/chat-sito/GUIDA.md:101-114`), coerente con la documentazione Cloudflare. La policy reale del sito non è disponibile: non è stato verificato che le direttive esistenti siano state estese senza duplicati, che il nonce sia corretto o che non siano state aggiunte eccezioni più ampie (come `unsafe-inline`/`unsafe-eval`). |
| CF-05 | **Nessuna configurazione Cloudflare dell'app trovata** | P1 | Non ci sono file Wrangler, configurazioni Tunnel, zone/DNS, regole WAF, Cloudflare Access o deployment Pages/Workers nella v1 esaminata. Non si può attribuire a Cloudflare la protezione dell'API commerciale o della console. Le API Supabase sono chiamate direttamente dal browser del visitatore e non si presume che un eventuale proxy del sito le protegga. |
| CF-06 | **Rischio residuo da mitigare** | P2 | Turnstile è un presidio anti-automazione, non autorizzazione, rate limiter applicativo o protezione da tutte le reti bot. La chat è anonima per progetto: i limiti per visitatore possono essere aggirati creando identità distinte; una configurazione WAF davanti al solo sito non vedrebbe automaticamente le chiamate dirette all'host `*.supabase.co`. La soglia di casella piena riduce la crescita senza limite ma un burst può negare temporaneamente il servizio. |

### Controlli presenti nel codice (non equivalgono a verifica Cloudflare live)

- Il client carica `https://challenges.cloudflare.com/turnstile/v0/api.js` quando serve; in caso di errore o scadenza del controllo, l'invio fallisce chiuso se la chiave widget è presente.
- Supabase locale ha `auth.captcha.enabled = true`, ma usa deliberatamente il secret di test che accetta ogni risposta: dimostra il flusso, non la verifica anti-bot.
- Lo schema chat è privato e le RPC pubbliche sono concesse per ruolo; `chat_scrivi` applica limiti per visitatore, valida lunghezze e limita la coda. Sono controlli dell'app/database, distinti da Cloudflare.
- La guida dichiara il server Ishtar non raggiungibile da Internet e vieta di pubblicare il ponte locale. L'istanza locale è su loopback; non è stata svolta una prova esterna di porte, firewall, router o tunnel attivi sul PC.
- Le prove locali riportate dal progetto usano chiavi di test Turnstile e Supabase locale. Non convalidano account, chiavi, hostname né comportamento del sito remoto.

## Piano di implementazione

### Fase A — Prima di attivare la chat su un sito reale (P0)

1. Creare widget Cloudflare Turnstile separati per sviluppo, staging e produzione; modalità Managed; limitare ciascuno ai soli hostname esatti posseduti (dominio apex e `www` solo se entrambi usati). Registrare proprietario, scopo e data senza inserire le secret key nel repository.
2. Configurare nel progetto Supabase remoto CAPTCHA protection con provider Turnstile e la **secret key di produzione** del widget corrispondente. Non riusare chiavi `1x000…` di test. In sviluppo usare esclusivamente il progetto locale e le chiavi di test.
3. Rendere il widget live fail-closed anche in assenza di `data-turnstile`: in ambiente di produzione deve rifiutare la configurazione mancante. Aggiungere un controllo di configurazione/deployment che richieda site key e ambiente esplicito; il controllo server-side Supabase resta comunque obbligatorio.
4. Confrontare hostname/action attesi con quelli ritornati da Siteverify quando disponibili; applicare controlli lato server coerenti col widget e col sito. Non fidarsi di valori passati dal browser per determinare hostname o azione. In caso di timeout, errore API o risposta incompleta, negare la registrazione e non creare la sessione.
5. Provare sul progetto di staging con credenziali dedicate: token valido, mancante, inventato, scaduto, riusato e proveniente da hostname non autorizzato; verificare che tutti i casi non validi siano respinti dall'endpoint Auth anche chiamandolo direttamente senza il widget. Non provare contro dati/utenti reali.
6. Documentare rotazione della secret key, sostituzione controllata in Supabase, revoca della precedente, procedura d'emergenza e responsabile. Verificare che chiavi e token non entrino in log, screenshot o memoria di progetto.

**Uscita P0:** il signup anonimo remoto è respinto senza un token Turnstile verificato server-side, le chiavi di test e produzione sono distinte e l'hostname non autorizzato viene rifiutato.

### Fase B — Proteggere il sito che ospita il widget (P1)

1. Ottenere la CSP effettiva come header HTTP del sito e aggiornare le direttive esistenti: `script-src` e `frame-src` devono consentire `https://challenges.cloudflare.com`; `connect-src` deve consentire solo il progetto Supabase corretto. Se si usa una CSP basata su nonce, propagare un nonce per risposta secondo la configurazione supportata da Turnstile. Non aggiungere direttive duplicate né wildcard non necessarie.
2. Verificare CSP in modalità report-only e console del browser, quindi applicare la policy; testare browser supportati, challenge, blocco script, iframe, privacy/cookie policy e fallback accessibile. Nessun `unsafe-eval` o `unsafe-inline` va aggiunto per comodità senza una necessità dimostrata.
3. Controllare che il widget sia servito da un'origine controllata dal negozio con aggiornamenti/hash verificati, HTTPS e cache corretta. Monitorare modifiche non autorizzate allo script incorporato.

**Uscita P1:** challenge e chat funzionano con CSP attiva e senza allargare le origini autorizzate; l'hostname e la chiave effettivi corrispondono all'ambiente.

### Fase C — Cloudflare per un futuro hosting pubblico (decisione separata)

Questa fase non è necessaria per la configurazione locale attuale e non autorizza a pubblicare Ishtar Lab. Se l'utente sceglie un hosting pubblico:

1. Definire architettura, dominio, gestore DNS, origine e ambiente di staging. Non esporre direttamente porte locali del pannello/API né il ponte `catalog_bridge.py`.
2. Se si sceglie Cloudflare Tunnel, pubblicare solo le rotte necessarie e bloccare l'ingresso diretto all'origine; usare Access con policy predefinita deny per la console amministrativa privata. **Non** mettere la chat pubblica dei clienti dietro Access.
3. Se il traffico HTTP passa da Cloudflare, abilitare TLS end-to-end verso l'origine e le protezioni WAF pertinenti; aggiungere regole/rate limit sulle rotte pubbliche solo dopo prove anti-falso-positivo. Una proxy/WAF davanti al sito non sostituisce il controllo anti-bot su Supabase se il browser chiama `*.supabase.co` direttamente.
4. Proteggere account Cloudflare con MFA resistente al phishing, ruoli minimi e API token limitati a zona/azione; custodire i token fuori dal repository e ruotarli. Abilitare DNSSEC dove supportato e controllare record, modalità proxy, certificato, regole di redirect e origin bypass.
5. Configurare avvisi per modifiche DNS, accessi amministrativi, errori TLS, anomalie WAF/Turnstile e disponibilità; provare restore/rollback e mantenere un inventario delle regole attive.

**Uscita P1:** superficie pubblica approvata, origine non raggiungibile aggirando Cloudflare, console protetta da Access, account e chiavi con privilegi minimi, log/avvisi e rollback provati.

## Verifiche richieste e limiti / possibili omissioni

Non accessibili in questo audit e quindi da controllare nel futuro collaudo autorizzato:

- Dashboard Cloudflare: account e proprietari, MFA/ruoli, token API, zone, registrar, nameserver, DNSSEC, record e proxy status, certificati/TLS, redirect/transform rules, rate limits, WAF/Bot settings, log, notifiche, hostname/azione e metriche di ogni widget Turnstile.
- Dashboard Supabase remota: CAPTCHA protection davvero enabled, secret corretta e corrispondente al widget, anonymous sign-ins e rate limits, schemi API esposti, grants/RLS dopo ogni migrazione, limiti di rete, backup/retention, log e region/data residency.
- Dominio e hosting del negozio: CSP consegnata dal server, HTTPS/HSTS, protezione DNS/account, origin access, cache/CDN, integrità dello script, dipendenze del sito e configurazione dei consensi/privacy.
- PC del titolare: firewall/router, porte inoltrate, processi `cloudflared` eventualmente avviati fuori dal repository, VPN/remote access e malware. I file non possono dimostrare che non esista un tunnel configurato manualmente.
- Verifiche live di resilienza e abuso distribuito: limiti Auth reali, costo e quota del progetto Supabase, coda piena, rate limit per IP/ASN, falsi positivi, privacy/logging e procedure di incidente. Non è stata eseguita una scansione attiva né un test di penetrazione.

Le voci «possibili omissioni» sono aree non osservabili, non falle accertate. Un audit Cloudflare completo dell'account e del deployment richiede accesso in sola lettura alle dashboard e al dominio, più approvazione per i test attivi; nessuna credenziale deve essere inserita in questi documenti.

## Fonti tecniche

- Cloudflare, [validazione server-side Turnstile](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) (obbligatoria; token 5 minuti, monouso, chiave segreta server-side; hostname/action da validare quando previsti).
- Cloudflare, [CSP per Turnstile](https://developers.cloudflare.com/turnstile/reference/content-security-policy/) (`script-src`/`frame-src` e supporto nonce).
- Cloudflare, [iniziare con Turnstile](https://developers.cloudflare.com/turnstile/get-started/) (chiavi protette, hostname limitati, widget distinti per ambiente).
- Cloudflare, [Tunnel e firewall](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/configure-tunnels/tunnel-with-firewall/) (modello solo ingressi autorizzati, egress del connettore).
- Cloudflare, [applicazioni self-hosted Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/choose-application-type/) (policy Access e sessioni).

## Tracciamento

| ID | Priorità | Attività | Criterio di completamento |
|---|---|---|---|
| CF-01 | P0 | CAPTCHA Turnstile obbligatorio in Supabase remoto; fail-closed di configurazione e prove dirette API | Casi validi/non validi verificati in staging; nessun signup senza verifica server-side |
| CF-02 | P0 | Separazione e inventario chiavi test/staging/produzione | Nessun secret di produzione nel repository; rotazione e revoca provate |
| CF-03 | P1 | Verifica CSP/header e hostname/widget del sito live | CSP minima validata e dominio corretto; challenge funzionante |
| CF-04 | P1 | Revisione dashboard Cloudflare e Supabase con evidenze aggiornate | Checklist account, DNS, TLS, Turnstile, Auth, schema, logging e limiti compilata |
| CF-05 | P1 | Decisione hosting e modello Cloudflare/Tunnel/Access (solo se hosting pubblico scelto) | Architettura e accessi approvati; origin bypass impedito e testato |
| CF-06 | P2 | Difesa anti-abuso a livello progetto/casella | Limiti globali/IP e osservabilità efficaci contro creazione distribuita di identità, senza bloccare utenti legittimi |

Stato iniziale di tutti gli ID: **proposto / da fare**. Le prove riportate sopra sono revisione statica, non completamento degli interventi.
