---
title: "Accessibilità - colori sotto soglia"
updated: 2026-12-26
type: riferimento
tags: [ishtar-lab, accessibilita, contrasto, ticket-07]
---

# Accessibilità - colori sotto soglia

Misurato il 26/12/2026 (piani, ticket 07, UX-05) con `tools/prove-schermo/contrasto.mjs` e `prova-tastiera.js`, in «Dati demo»,
nei due temi, su 36 pagine e 8 finestre: 11.797 testi misurati sui punti dello schermo (non dal CSS), 64 regole di colore
sotto soglia. Quattro giri hanno dato le stesse regole, salvo una nel terzo: veniva dal bordo sfumato di una lettera tagliata,
non dal colore, e la misura ora non lo conta più. Soglia AA: 4,5 per il testo normale, 3 per quello grande; esenti il marchio
e i controlli disattivati.

## La domanda per il titolare

I colori qui sotto vengono dagli stili originali del pannello (token come `--muted`, `--good`, `--accent-text`, le pillole di
stato, le schede dei codici sconto) o dal segnaposto predefinito del browser, che il pannello non colora. Portarli alla soglia
cambia un poco l'aspetto (testi secondari, pillole e segnaposto un po' più scuri nel chiaro e più chiari nello scuro).
**Li porto alla soglia AA o restano così?** Finché non decidi, la prova `contrasto` li conosce (`tools/prove-schermo/accessibilita-noti.mjs`)
e fallisce solo se ne compare uno nuovo.

## In breve

- **Testi secondari** (`--muted`: note sotto le righe, intestazioni delle schede, gruppi e sottovoci del menu laterale, etichette
  degli assi dei grafici): scuro da 2,54 a 4,16, chiaro da 2,15 a 4,45.
- **Pillole di stato e variazioni** (`.pill--good`, `--bad`, `--warn`, `--info`, `--accent`, `.delta--up`, `--down`): scuro da 3,5
  a 4,44, chiaro da 2,91 a 4,46. La più diffusa è la pillola verde nel chiaro (14 tipi di testo, 2,91).
- **Colore d'accento** sui pulsanti principali, filtri scelti, collegamenti e voce corrente del menu: chiaro da 2,93 a 4,46,
  scuro 3,32 (ultimo passo delle automazioni).
- **Schede dei codici sconto** (`.gcard`, testo `#2a1a20` sulla sfumatura): 2,73 nei due temi.
- **Segnaposto dei campi** (colore del browser): scuro 2,27, chiaro 3,91.
- **Testo attenuato** dei collaboratori e delle automazioni spenti (`.is-off`, colore di base con l'opacità ridotta), nel
  chiaro: 4,08 il nome di un collaboratore spento, 3,76 la coda che sfuma di un passo tagliato nelle automazioni.
- **Moduli aggiunti** che usano gli stessi token: `moduli.css` (`.il-agg`, `.il-aiuto__riquadro small`, `.il-fin__positivo`,
  `.il-fin__negativo`, `.il-rec__verificato`, `.il-rec__risposta-testa b`) e `connettori.css` (iniziali dei loghi, schede, linguette,
  note). Da soli non si possono correggere senza uscire dai token: seguono la scelta sui token.

## Anello del fuoco

Misurato col Tab in cinque pagine e nelle finestre, nei due temi (393 fermate, 379 con un anello ben visibile, almeno 3:1).
Deboli, sempre per gli stili originali: le voci del menu «Nuovo» (`.menu__item`, solo lo sfondo cambia) nei due temi; i
pulsanti principali (`.btn--primary.magnetic`, per esempio «Nuovo ordine») nel tema chiaro.

## Cosa resta fuori

- Le frecce nel menu «Nuovo» non spostano il fuoco fra le voci (si va col Tab): è il menu del bundle.
- Nomi, ruoli ed errori sono controllati sull'albero di accessibilità di Chromium, cioè ciò che Chromium passa ai lettori di
  schermo: non è una prova con un lettore di schermo vero (NVDA, VoiceOver).
- Ritagli di ogni caso e albero di ogni vista in `outputs/prove-07/` su questo PC (fuori dal repository pubblico).

## Tutte le regole sotto soglia

Una riga per regola CSS che dà il colore; «Peggiore» è il rapporto più basso visto, «Tipi» quanti tipi di testo la usano.

| Tema | Da dove viene il colore | Colore | Peggiore | Serve | Tipi | Esempio |
|---|---|---|---|---|---|---|
| scuro | browser · `colore predefinito del segnaposto: il pannello non ne dà uno` | #757575 | 2.27 | 4.5 | 8 | «Prova «reso», «contanti» o «riordina»» in help |
| scuro | index-B-NC1f34.css · `.bars__grid span` | #bba9ae | 2.54 | 4.5 | 2 | «0 €» in finances/overview |
| scuro | discounts-DwqCzSQu.css · `.gcard` | #2a1a20 | 2.73 | 4.5 | 6 | «•••• •••• K7Q2» in discounts/gift |
| scuro | connettori.css · `.il-con-logo` | #ff9ebb | 2.91 | 4.5 | 1 | «FI» in apps/browse |
| scuro | index-B-NC1f34.css · `.cell__text small` | #bba9ae | 2.96 | 4.5 | 5 | «Assistenza clienti (sab) · ‹indirizzo›» in settings/team |
| scuro | index-B-NC1f34.css · `.chtag--online` | #ff9ebb | 3.09 | 4.5 | 1 | «Online» in orders/packing |
| scuro | index-B-NC1f34.css · `.muted` | #bba9ae | 3.2 | 4.5 | 6 | «3 g fa» in orders/packing |
| scuro | marketing-DsV-USVn.css · `.flow-mini__node--end` | #2a0814 | 3.32 | 4.5 | 1 | «Email» in marketing/automations |
| scuro | index-B-NC1f34.css · `.badge` | #ddd0d4 | 3.4 | 4.5 | 1 | «Ordini e resi» in help |
| scuro | index-B-NC1f34.css · `.pill--bad` | #f48a80 | 3.5 | 4.5 | 1 | «Da preparare» in home |
| scuro | index-B-NC1f34.css · `.pill--warn` | #ecbb62 | 3.61 | 4.5 | 1 | «Non pagato» in orders/packing |
| scuro | index-B-NC1f34.css · `.snav__group` | #bba9ae | 3.64 | 4.5 | 1 | «Negozio» in analytics/builder |
| scuro | index-B-NC1f34.css · `.area__grid span` | #bba9ae | 3.64 | 4.5 | 1 | «0 €» in analytics/builder |
| scuro | index-B-NC1f34.css · `.chead p` | #bba9ae | 3.75 | 4.5 | 1 | «18 risposte» in analytics/traffic |
| scuro | discounts-DwqCzSQu.css · `.gcard__actions .muted` | #2a1a20 (alfa 0.65) | 3.93 | 4.5 | 1 | «Bloccata» in discounts/gift |
| scuro | moduli.css · `.il-agg` | #bba9ae | 4.05 | 4.5 | 1 | «Dati demo del browser» in analytics/traffic |
| scuro | channels-BoKttra-.css · `.sf__hero small` | #c24e6a | 4.06 | 4.5 | 1 | «Collezione Ishtar» in channels/storefront |
| scuro | moduli.css · `.il-aiuto__riquadro small` | #bba9ae | 4.09 | 4.5 | 1 | «Accessi e importazioni» in help |
| scuro | marketing-DsV-USVn.css · `.auto__stats` | #bba9ae | 4.1 | 4.5 | 1 | «inviate» in marketing/automations |
| scuro | connettori.css · `.il-con-card > p` | #ddd0d4 | 4.15 | 4.5 | 1 | «Per ora verifica soltanto l'accesso: la sincronizzazione non» in apps/browse |
| scuro | index-B-NC1f34.css · `.snav__subs a` | #bba9ae | 4.16 | 4.5 | 1 | «Tutti gli ordini» in orders/drafts |
| scuro | connettori.css · `.il-con-tabs button[aria-pressed="true"], .il-con-categories button[aria-pressed="true"]` | #ff9ebb | 4.19 | 4.5 | 1 | «0» in apps/installed |
| scuro | index-B-NC1f34.css · `.pill--good` | #6fd09a | 4.2 | 4.5 | 2 | «Inviata» in marketing/campaigns |
| scuro | index-B-NC1f34.css · `.pill--info` | #8cbdf0 | 4.44 | 4.5 | 1 | «Spedito» in orders/all |
| chiaro | index-B-NC1f34.css · `.cell__text small` | #5b4a50 | 2.15 | 4.5 | 2 | «Assistenza clienti (sab) · ‹indirizzo›» in settings/team |
| chiaro | connettori.css · `.il-con-tabs button[aria-pressed="true"], .il-con-categories button[aria-pressed="true"]` | #a62e51 | 2.64 | 4.5 | 3 | «0» in apps/installed |
| chiaro | discounts-DwqCzSQu.css · `.gcard` | #2a1a20 | 2.73 | 4.5 | 6 | «•••• •••• K7Q2» in discounts/gift |
| chiaro | index-B-NC1f34.css · `.chead p` | #5b4a50 | 2.83 | 4.5 | 1 | «In pausa» in marketing/automations |
| chiaro | index-B-NC1f34.css · `.pill--good` | #18703f | 2.91 | 4.5 | 14 | «Con risposta» in help |
| chiaro | marketing-DsV-USVn.css · `.flow-mini__node--end` | #ffffff | 2.93 | 4.5 | 1 | «Email» in marketing/automations |
| chiaro | connettori.css · `.il-con-card > p` | #3b2d32 | 2.98 | 4.5 | 1 | «Per ora verifica soltanto l'accesso: la sincronizzazione non» in apps/browse |
| chiaro | index-B-NC1f34.css · `.chip .badge` | #ffffff | 3 | 4.5 | 4 | «168» in customers/people |
| chiaro | marketing-DsV-USVn.css · `.auto__stats` | #5b4a50 | 3.04 | 4.5 | 1 | «incassati» in marketing/automations |
| chiaro | discounts-DwqCzSQu.css · `.gcard__actions .muted` | #2a1a20 (alfa 0.65) | 3.18 | 4.5 | 1 | «Bloccata» in discounts/gift |
| chiaro | index-B-NC1f34.css · `.pill--bad` | #b22b2a | 3.19 | 4.5 | 2 | «Da preparare» in home |
| chiaro | index-B-NC1f34.css · `.pill--info` | #1f5d96 | 3.2 | 4.5 | 1 | «Spedito» in orders/all |
| chiaro | index-B-NC1f34.css · `.pill--warn` | #855600 | 3.21 | 4.5 | 3 | «Preparato» in orders/all |
| chiaro | index-B-NC1f34.css · `.bars__grid span` | #5b4a50 | 3.39 | 4.5 | 2 | «0 €» in finances/overview |
| chiaro | moduli.css · `.il-rec__risposta-testa b` | #a62e51 | 3.41 | 4.5 | 1 | «Ishtar Hub ha risposto» in customers/reviews |
| chiaro | moduli.css · `.il-fin__positivo` | #18703f | 3.46 | 4.5 | 1 | «31.826,26 €» in finances/overview |
| chiaro | moduli.css · `.il-rec__verificato` | #18703f | 3.63 | 4.5 | 1 | «Acquisto verificato» in customers/reviews |
| chiaro | connettori.css · `.il-con-tabs button, .il-con-categories button` | #3b2d32 | 3.74 | 4.5 | 1 | «0» in apps/browse |
| chiaro | index-B-NC1f34.css · `body` | #24181c | 3.76 | 4.5 | 2 | «Nessun ordine da 120 giorni» in marketing/automations |
| chiaro | index-B-NC1f34.css · `.bars__col.is-hi .bars__label` | #a62e51 | 3.8 | 4.5 | 1 | «Summer Salt» in marketing/campaigns |
| chiaro | connettori.css · `.il-con-heading p` | #a62e51 | 3.89 | 4.5 | 1 | «ISHTAR LAB · COLLEGAMENTI» in apps/browse |
| chiaro | browser · `colore predefinito del segnaposto: il pannello non ne dà uno` | #757575 | 3.91 | 4.5 | 8 | «Prova «reso», «contanti» o «riordina»» in help |
| chiaro | index-B-NC1f34.css · `.linkbtn` | #a62e51 | 3.97 | 4.5 | 1 | «e altri 188» in orders/packing |
| chiaro | connettori.css · `.il-con-logo` | #a62e51 | 3.98 | 4.5 | 2 | «FI» in apps/browse |
| chiaro | index-B-NC1f34.css · `.snav__subs a[aria-current="page"]` | #a62e51 | 4.02 | 4.5 | 2 | «Tutti gli ordini» in analytics/sales |
| chiaro | index-B-NC1f34.css · `.muted` | #5b4a50 | 4.04 | 4.5 | 6 | «Lun, 20:57» in customers/reviews |
| chiaro | channels-BoKttra-.css · `.sf__hero small` | #c24e6a | 4.06 | 4.5 | 1 | «Collezione Ishtar» in channels/storefront |
| chiaro | index-B-NC1f34.css · `.delta--up` | #18703f | 4.19 | 4.5 | 3 | «↑ 5,1 %» in analytics/sales |
| chiaro | index-B-NC1f34.css · `.delta--down` | #b22b2a | 4.2 | 4.5 | 1 | «↓ 5,9 %» in home |
| chiaro | moduli.css · `.il-fin__negativo` | #b22b2a | 4.21 | 4.5 | 2 | «189,00 € scaduti» in invoices |
| chiaro | index-B-NC1f34.css · `.btn--primary` | #ffffff | 4.36 | 4.5 | 4 | «Pubblica» in customers/reviews |
| chiaro | connettori.css · `.il-con-footnote` | #5b4a50 | 4.41 | 4.5 | 1 | «Ogni scheda dice cosa fa davvero il connettore. Le credenzia» in apps/browse |
| chiaro | index-B-NC1f34.css · `.area__grid span` | #5b4a50 | 4.42 | 4.5 | 1 | «0 €» in analytics/sales |
| chiaro | index-B-NC1f34.css · `.chtag--online` | #a62e51 | 4.43 | 4.5 | 1 | «Online» in orders/packing |
| chiaro | index-B-NC1f34.css · `.chip[aria-pressed="true"]` | #ffffff | 4.44 | 4.5 | 4 | «Tutte» in invoices |
| chiaro | index-B-NC1f34.css · `.btn--danger` | #b22b2a | 4.44 | 4.5 | 1 | «Togli» in settings/team |
| chiaro | index-B-NC1f34.css · `.area__x span` | #5b4a50 | 4.45 | 4.5 | 1 | «19 ott» in analytics/sales |
| chiaro | home-BtIS86NS.css · `.insight__kicker` | #a62e51 | 4.46 | 4.5 | 1 | «Spunto» in home |
| chiaro | index-B-NC1f34.css · `.pill--accent` | #a62e51 | 4.46 | 4.5 | 1 | «VIP» in customers/people |
| chiaro | connettori.css · `.il-con-uso.is-attivo` | #18703f | 4.47 | 4.5 | 1 | «Funziona: le email dei clienti arrivano in Chat e le rispost» in apps/browse |
