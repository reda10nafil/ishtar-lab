---
title: "Riferimento esterno - piano di rifacimento"
updated: 2026-12-21
type: piano
tags: [ishtar-lab, roadmap, interfaccia, lingue, responsive]
---

# Riferimento esterno: piano di rifacimento

Scritto il 21 dicembre 2026 dopo il riscontro del titolare. Sostituisce l'ordine dei lavori di [[Riferimento esterno - avanzamento]]. Quel file resta il registro delle prove, dei backup e dei file toccati.

## Perché si rifà

Il titolare, il 21/12 mattina, dopo circa 6 ore di lavoro autonomo:
- nel pannello non vede quasi nulla del sito di riferimento (https://demo.codeandchill.store/cirrel/#/customers/people): manca la dashboard ordini e packing list per le spedizioni, mancano i clienti, mancano finanza e fatture;
- le funzioni aggiunte sembrano «buttate a caso»;
- il pannello non è ottimizzato per **computer, tablet e telefono**;
- la traduzione del browser non funziona e il pannello «si blocca o comincia a buggare»;
- vuole poter scegliere **italiano o inglese** dentro l'app;
- con le lingue le scritte si sballano e le spaziature fra i campi non sono curate;
- nel menu laterale alcune funzioni sono state infilate sotto voci che non c'entrano: servono voci proprie con un'icona adatta (in certi gruppi 2-3 sottovoci vanno bene, in altri no).

Istruzioni del titolare: decide la sessione cosa fare prima, purché sia fatto bene. Per le domande c'è il consulente (strumento `advisor`), perché lui ha già dato tutte le informazioni. Nano Banana 3 si può usare per ricreare su misura le immagini di riferimento.

## Cosa risulta davvero (verificato il 21/12 con Playwright)

| Tema | Cosa c'è | Cosa non va |
|---|---|---|
| Dati reali | Il pannello parte in «Dati reali». Il database ha 5 ordini, tutti annullati, e 0 clienti | Board, clienti, conti e fatture risultano vuoti. Le funzioni si vedono solo passando a «Dati demo» col pulsante in basso a destra. Il titolare quindi non le vede |
| Ordini | Selettore «Elenco / Packing board» nella pagina All orders; 4 colonne in italiano, logica, trascinamento, tasti e test | Nel riferimento Packing board è una **scheda** di Orders con contatore. Mancano miniature dei prodotti, descrizione delle colonne, «Annulla» nell'avviso, intestazioni in lingua coerente. La pagina All orders del riferimento ha riga di conteggio, filtri canale e periodo, chip di stato, colonna Items con miniature, selezione multipla e paginazione: confrontare punto per punto con `02-ordini.md` |
| Clienti | Riquadro «Spesa e rischio di abbandono» dentro Customers › Segments | La pagina **People** del riferimento non è stata riprodotta: chip esclusivi VIP / Regular / New / At risk / Wholesale, colonne Segment e City, scheda laterale con contatti, tre numeri, ultimi ordini e nota. Segments del riferimento ha cinque schede con soglia, numero e quota di spesa, e l'elenco del gruppo |
| Resi | Board dei resi con selettore | Il riferimento ha un **elenco**, non una board (`04-resi.md`) |
| Recensioni | Scheda Reviews in Customers, backend completo | Da confrontare a schermo con `08-recensioni.md` |
| Finanza | Scheda «Finance» dentro Analytics, backend delle spese | Nel riferimento **Finances** è una sezione propria del menu, con Profit & loss, Payouts ed Expenses (`09-finanza.md`) |
| Fatture | Scheda «Invoices» dentro Analytics, backend completo | Nel riferimento **Invoices** è una voce propria. Restano anche i punti aperti delle fatture (sotto) |
| Lingua | Pannello originale in inglese | I moduli aggiunti sono in italiano (Elenco, Da preparare, Spesa e rischio, fatture) dentro un pannello inglese: è parte di ciò che sembra «messo a caso». Nessuna scelta di lingua |
| Layout | — | A 820 px la board taglia la terza colonna e i nomi. La tabella delle fatture è stretta. A 820 px la vista Invoices è apparsa spostata in basso (da riprodurre). Desktop mai controllato a 1280 e 1920 |

## Nuova regola di «fatto»

Una funzione è fatta solo quando:
1. il suo **screenshot sta accanto a quello del riferimento**, alla stessa larghezza: prima desktop (1280, 1440, 1920), poi tablet (820) e telefono (390);
2. è provata in una modalità in cui i dati si vedono (demo, oppure dati reali con i dati di prova di `tools/dati-prova-riferimento.mjs`), dicendo quale;
3. funziona in **italiano e in inglese**, senza testi tagliati o sovrapposti;
4. ha i test verdi, la console è pulita e i dati di prova sono tolti;
5. gli screenshot sono stati **mandati al titolare** (SendUserFile), una funzione per volta.

I test verdi da soli non bastano: era il criterio usato finora ed è quello che ha deluso il titolare.

## Ordine dei lavori

Le parti trasversali vengono prima. Rifare People prima della navigazione e delle lingue vorrebbe dire rifarla due volte.

### Fase 0 — Accertamenti (nessun codice di funzioni)

1. **Instradamento.** Capire cosa disegna il pannello originale su un indirizzo di primo livello sconosciuto (per esempio `#/finances`, `#/invoices`). Decide se una *pagina* ospite con voce propria nel menu e icona è possibile, o se serve un'altra strada. Di sicuro si sa solo come si comporta `#/channels/invoices`: provarlo, non darlo per scontato.
2. **Lingua.** Dove stanno le stringhe dell'originale (bundle React in `frontend/ishtar-lab/assets/`), cosa dicono `<html lang>` e gli eventuali meta `translate`/`notranslate`. Riprodurre il guasto con la traduzione di Chrome. Ipotesi da verificare: il traduttore riscrive i nodi di testo sotto React (tag `<font>`), React poi fallisce `removeChild`/`insertBefore` e la pagina si blocca; anche i titoli `h1` divisi in lettere per l'animazione si rompono.
3. **Layout.** Giro di screenshot su pagine originali e aggiunte a 1280, 1440 e 1920, poi 820 e 390. Elenco dei difetti con pagina, larghezza e causa CSS.
4. **Menu laterale.** Mettere accanto il menu del riferimento e il nostro (anche il foglio «More» del telefono e il menu ridotto a icone). Inventario di ogni voce e sottovoce: dove sta, se c'entra con il gruppo, quale icona usa.

Esito della fase: una nota `Riferimento esterno - accertamenti.md` in questa cartella, con screenshot in `outputs/riferimento-accertamenti/` (non nel vault).

### Fase 1 — Navigazione

- Finances e Invoices come **voci proprie** del menu, con icona adatta presa dallo stesso set di icone dell'originale. Packing board come **scheda** di Orders (`#/orders/packing`), con contatore come nel riferimento.
- Per ogni altra voce trovata fuori posto nella fase 0: spostarla dove c'entra, o darle una voce propria. Prima di toccare un raggruppamento dell'originale, confrontarlo con il riferimento.
- Menu desktop, menu ridotto, foglio del telefono e briciole devono dire la stessa cosa.

### Fase 2 — Lingue: italiano e inglese

- Un solo strato di testi per il pannello originale e per i moduli aggiunti, con un selettore IT/EN nell'app (posizione da decidere con il consulente: menu del profilo o impostazioni). La scelta resta salvata.
- Tutte le stringhe dei moduli aggiunti passano dallo strato. Niente più italiano dentro le pagine inglesi o il contrario.
- Date, numeri e valuta formattati secondo la lingua.
- Traduzione del browser: se la fase 0 conferma il guasto, proteggere l'app (per esempio `translate="no"` dove serve) e lasciare la traduzione al selettore interno. Spiegarlo al titolare.
- Test: nessuna chiave mancante nelle due lingue (test automatico sull'elenco delle chiavi).

### Fase 3 — Layout su computer, tablet e telefono

- Correggere i difetti della fase 0, **desktop prima**. Spaziature fra i campi con i token originali, testi lunghi (l'italiano è più lungo) che vanno a capo o si accorciano con criterio, niente tagli.
- Board: a 820 px colonne scorrevoli in orizzontale con aggancio, o due colonne per riga. Tabelle: righe impilate sotto una certa larghezza.
- Rifare il giro di screenshot in tutte e due le lingue.

### Fase 4 — Customers come nel riferimento

Seguire `Riferimento esterno - analisi/07-clienti.md`:
- People: chip esclusivi con conteggio, ordinamento, ricerca, colonne Customer / City / Segment / Orders / Spent / Last order, scheda laterale (contatti, etichette, tre numeri, ultimi ordini con stato e importo, nota, pulsanti). Stato vuoto vero («nessun cliente ancora» con Add customer), non «Nobody matches».
- Segments: cinque schede con soglia in parole, numero e quota di spesa; elenco del gruppo scelto. «Email this group» porta a Marketing con anteprima, senza invii.
- Il riquadro «Spesa e rischio» attuale va assorbito qui o tolto, per non duplicare.
- Avviso quando i clienti superano il limite di 200 caricati.

### Fase 5 — Orders come nel riferimento

Seguire `02-ordini.md` e `03-packing-board.md`:
- All orders: riga di conteggio, filtri canale e periodo, chip di stato, colonna Items con miniature, selezione multipla con azione di gruppo, paginazione. Mostrare il **numero** dell'ordine, non l'id del database (difetto noto nei dati reali).
- Packing board come scheda: colonne con riga di significato, schede con miniature, avviso con «Annulla», età relativa.
- Resi: tornare all'elenco del riferimento (`04-resi.md`). La board dei resi resta solo se il consulente la giudica utile, come vista secondaria.
- Miniature: usare le foto del catalogo. Dove un prodotto demo non ha foto, Nano Banana 3 (sotto).

### Fase 6 — Finances e Invoices come sezioni proprie

- Spostare Finance e Invoices nelle voci della fase 1, con le schede del riferimento: Profit & loss, Payouts, Expenses (`09-finanza.md`).
- Chiudere le fatture: (1) riprovare la stampa (sfondo nascosto, `@page`) e il piede senza annullate; (2) rifiuti simulati 403; (3) demo (`inv-demo-`, nessuna scrittura); (4) 390 px; (5) console; (6) il backend rifiuti le date future in `/stato`; (7) pulizia dei dati di prova.

### Fase 7 — Grafici

Dalla sezione «Grafici mancanti» delle note di analisi. Analytics › Sales oggi mostra numeri dimostrativi fissi anche nei dati reali: collegarla al database o dirlo chiaramente.

## Strumenti

- **Consulente (`advisor`):** decide le scelte di progettazione e risponde alle 15 domande di [[Riferimento esterno - avanzamento]]. Le risposte vanno scritte in una sezione «Decisioni» di quel file. Al titolare restano solo il regime IVA, gli account reali e le questioni legali.
- **Nano Banana 3** (NodeTool, provider `gemini_vertex`, ID `gemini-nano-banana-3`, autorizzato dal titolare): solo quando un'immagine serve davvero, per esempio miniature di prodotti demo senza foto o immagini di riferimento ricreate su misura. Con parsimonia, una generazione per volta, salvando in `outputs/`. Non copiare immagini del sito di riferimento. Controllare `nodetool_status` prima.
- **Dati di prova:** `tools/dati-prova-riferimento.mjs` (ponte locale, passi `scorte`, `cliente`, `ordine`…). Prima un backup, poi il ripristino per toglierli (procedura in [[Riferimento esterno - avanzamento]]).
- **Note di analisi del riferimento:** copiate in `Riferimento esterno - analisi/` (solo descrizioni, niente testi o codice del sito).

## Limiti (dal compito iniziale, da rispettare alla lettera)

- «Niente su GitHub: niente push, PR o commit nel repository. Non toccare `_pr-github/`, l'indice git di `backend/`, lo stash `pre-update local overlay 2026-11-21` né il ramo `codex/pre-update-2026-11-21`. Elenca nel file di avanzamento i file nuovi o cambiati, da portare in seguito nel ramo.»
- «Non modificare né arrestare il progetto originale in `C:/Users/reda_/Desktop/Progetti suddivisi/pannello di amministrazione del negozio`, non toccare `Recupero-pannello-2026-11-06/` e non avviare i launcher della `versione 2`.»
- «Niente chiavi API, account reali né invii reali (email, campagne, messaggi). Nano Banana 3 (NodeTool, provider `gemini_vertex`, ID `gemini-nano-banana-3`) è autorizzato dal titolare, ma solo se un'immagine serve davvero, e con parsimonia.»
- Interfaccia con struttura, componenti e token originali (`.ai-style-rules.md`): niente pagine sostitutive, schede bianche o grandi aree di caricamento.
