---
title: "Riferimento esterno - cosa manca"
updated: 2026-12-23
type: checklist
tags: [ishtar-lab, roadmap, riferimento-esterno, controllo]
---

# Riferimento esterno: cosa manca, voce per voce

Stato al **23/12/2026**: difetti generali chiusi a fine T24 (sezione «Difetti nostri»); resi, recensioni e ricevute (righe T23 delle sezioni 4, 8 e 9) aggiornate a fine T23; App, Impostazioni e Aiuto (sezioni 14, 15 e 16) aggiornate a fine T21; menu, barra in alto e telefono (righe T18 delle sezioni 0, 10 e 12) aggiornati a fine T18; Prodotti (sezione 5) aggiornata a fine T17; grafici di Dashboard, Collections e Analytics aggiornati a fine T13 (sezioni 1, 5 e 6), Finanze e Fatture a fine T12, bozze a fine T05. Al 22/12: layout a tutte le larghezze aggiornato a fine T08 (righe di sezione 0, 9, 10 e «Generale»); sezioni 3 e 4 aggiornate a fine T11 passaggi B e C; prima al 21/12 sera; sezione 7 (Clienti) aggiornata a fine fase 4 (T09), sezione 8 (Recensioni) a fine T10, con un confronto a schermo nuovo. Prima: dopo la fase 1 (Finances e Invoices pagine vere nel gruppo Money, Packing board come scheda di Orders), la fase 2 (italiano e inglese), le board a 1024, il menu Money visibile, i suoni dei clic e il pulsante IT/EN in alto.

**Completato il 22/12/2026.** Le sei pagine che mancavano (Discounts, Chats, Email, Apps, Settings, Help center) hanno le sezioni 11-16, con note di analisi `11-sconti.md` … `16-aiuto.md` e confronto a schermo nuovo (riferimento in sola lettura, nostro pannello in «Dati demo»). Le righe «da verificare» delle sezioni 0-10 sono state guardate a schermo dove si poteva; quelle che restano dicono perché. Ogni riga non fatta e ogni difetto annotato ha un ticket (T16-T24 nuovi; T11, T12 e T13 nominano ora le loro voci una per una). Conteggi ed elenchi in fondo: `python tools/elenco_cosa_manca.py`.

**Scopo.** Ogni funzione, vista, filtro, colonna, pulsante, pannello laterale, grafico e flusso del pannello di riferimento ha qui una riga con il suo stato reale in Ishtar Lab, così nulla si perde. Le funzioni nostre che il riferimento non ha non sono elencate (salvo poche richieste del titolare segnate «titolare»). Esclusi: gli elementi del dimostrativo che non sono funzioni (riquadro di vendita del modello, banner, dati simulati che salgono da soli).

**Fonti.**
1. Le dieci note di analisi in `Riferimento esterno - analisi/` (`01-dashboard.md` … `10-fatture.md`), rilevate il 21/12 notte. Hanno guardato il nostro pannello in «Dati reali» con il database quasi vuoto (5 ordini annullati, 0 clienti): molte voci che davano «non verificabile» o «manca» esistono nel codice e si vedono in «Dati demo». Dove il codice smentisce la nota, la riga lo dice.
2. [[Riferimento esterno - piano di rifacimento]], [[Riferimento esterno - avanzamento]] (righe dell'implementazione, «Decisioni», «Le 15 domande», riscontri del titolare, «Problemi visti»), [[Riferimento esterno - accertamenti]].
3. Mappa e ticket in `.scratch/riferimento-esterno/` (T01-T15).
4. Codice letto il 21/12 sera: moduli in `frontend/ishtar-lab/moduli/` e i bundle `orders`, `customers`, `home`, `products`, `analytics`, `index` (non il kit).

Nella colonna Note la fonte dello stato è tra parentesi: (nota 01…10), (avanz.), (accert.), (codice), (Decisioni), (Tnn).

## Legenda

**Stati** (la colonna Stato comincia sempre con uno di questi):
- **fatto e provato**: c'è, e un documento registra la prova a schermo (avanzamento, accertamenti, nota di analisi, ticket chiuso), in demo o in dati reali. *Non* vuol dire approvato dal titolare: la «regola di fatto» del piano chiede anche screenshot affiancati, IT/EN e invio al titolare.
- **fatto, forma diversa**: la funzione c'è, ma diversa dal riferimento (posizione, colonne, soglie, nomi, aspetto), oppure il titolare l'ha giudicata «forma da rifare».
- **logica fatta, manca a schermo**: il calcolo, il dato o il backend c'è, ma la persona non lo vede dove il riferimento lo mostra.
- **manca**: niente di equivalente.
- **deciso di non farlo**: solo quando un documento lo decide (Decisioni, Limiti del piano, risposta di un ticket); la fonte è citata. Un consiglio dentro una nota di analisi non è una decisione.
- **bloccato da**: dipende da qualcosa che oggi non c'è (sistema di pagamento, negozio online, dati di traffico, risposta del titolare).
- **da verificare**: le fonti non bastano (c'è nel codice ma nessuno l'ha confrontato a schermo, oppure due fonti si contraddicono); il motivo è nella nota.

**Ticket/fase.** `Tnn` = ticket in `.scratch/riferimento-esterno/issues/`; «fase N» = fase del piano di rifacimento. Una riga è coperta se un ticket o una fase la nomina, o nomina la nota di analisi che la contiene (i grafici vanno a T13 · fase 7). «(in blocco)» = coperta solo dal rimando generico alla nota o ai «Grafici mancanti» delle note, non da una voce esplicita: è il punto dove le cose si perdono più facilmente. **nessuno** = nessun ticket né fase.

## 0. Generale: menu, layout, lingue

| Voce del riferimento | Stato in Ishtar Lab | Ticket/fase | Note |
|---|---|---|---|
| Menu laterale a gruppi con titolo di gruppo, Settings e Help fissi in fondo | fatto e provato | fase 1 | Gruppi Store, Money, Sell on, Extend; Settings e Help in fondo, raggiungibili a 1280×800, 1100 ridotto, 820 (avanz.) |
| Gruppo Money con Finances, Invoices, Discounts | fatto e provato | fase 1 · T15 | Intero senza scorrere a 1280×800, 1440×900, 1280×720. A 1366×650 con 3-4 sottovoci Discounts resta sotto di 25-51 px (avanz.) |
| Finances come voce propria con icona | fatto e provato | fase 1 | Icona portafoglio; i vecchi indirizzi di Analytics rimandano qui (avanz.) |
| Invoices come voce propria con icona | fatto e provato | fase 1 | Icona documento (avanz.) |
| Gruppo «conversazioni» con Chats, Email e Apps | fatto, forma diversa | T18 | **23/12 (T18):** gruppo «Conversazioni» con Chat, Marketing e App, dopo i conti; «Estendi» non c'è più. Forma diversa voluta: l'email è la pagina Marketing, una casella di posta non c'è (T22); «Vendi su» (Negozio online, Cassa, Ingrosso) è in più e chiude il menu |
| Puntini o contatori di notifica sulle voci del menu | fatto e provato | T18 | **23/12 (T18):** Ordini (da spedire), Prodotti (da riordinare, lo stesso conto di «Sta finendo»), Chat (da leggere) e Ingrosso (richieste nuove); il suggerimento e il nome per chi usa un lettore di schermo dicono che cosa conta il numero; col menu a icone resta il puntino. Manca solo quello dell'email, che non ha una casella (T22) |
| Menu ridotto a icone sulle finestre medie | fatto e provato | fase 1 · T15 | Sotto 1280 menu a icone, come il riferimento a 820 (accert.). **22/12 (T08):** risolto il difetto «a 1100 con Apps aperta le prime voci escono dalla vista»: sugli schermi bassi (sotto 900 px) le voci scendono a 34 px (32 sotto 800) e il riquadro dell'obiettivo esce; a 1100×800 e 1024×768 con App aperta tutto il menu sta in vista. La pillola della voce aperta non tiene più l'altezza vecchia dopo un ridimensionamento (avanz.) |
| Barra in basso sul telefono con quattro pagine e «More» | fatto e provato | T18 | **23/12 (T18):** Home, Ordini, Prodotti, Chat (col numero da leggere) e Altro, come il riferimento; Analisi sta in «Altro» |
| Foglio «More» del telefono con tutte le pagine | fatto e provato | fase 1 | Si chiude quando la finestra torna larga (avanz.) |
| Ricerca globale dalla barra in alto | fatto e provato | fase 2 | Ricerca rapida ⌘K con pagine, prodotti, clienti, sconti e azioni; trova anche le parole italiane (avanz., T02) |
| Campanella delle notifiche con contatore | fatto e provato | nessuno | Campanella vista nella barra in alto (nota 01); il contatore sulla campanella non è stato confrontato **22/12:** contatore visto («Notifiche, 3 da leggere», demo) |
| Pulsante «Crea» con menu: ordine, prodotto, cliente, codice sconto | fatto e provato | T18 | **23/12 (T18):** ordine, prodotto, cliente, codice sconto e fattura; da noi anche campagna e apertura della cassa |
| Interruttore tema chiaro/scuro | fatto, forma diversa | T18 | **23/12 (T18):** forma diversa voluta: sta nella barra in alto, nel menu dell'account (a ogni larghezza, anche sul telefono) e in Impostazioni › Aspetto; in fondo al menu toglierebbe altezza alle voci |
| Sfondo animato a sfere sfocate | deciso di non farlo | nessuno | Si prendono funzioni e flussi, «mai codice, grafica o marchio» (map.md, Destination; «schermate da ricostruire», Regola). Lo stile vetro c'è già nei token originali |
| Riga «suono» nelle impostazioni delle notifiche | fatto, forma diversa | T14 (chiuso) | Da noi riga «Sounds» in Settings › Appearance, accesa di default, goccia a ogni clic (scelta del titolare); il riferimento ha un suono di notifica spento di default (avanz.) |
| (titolare) Scelta italiano/inglese dentro l'app | fatto e provato | T02 · T03 (chiusi) · T04 | Selettore in Settings › Appearance e pulsante IT/EN in alto; 60 screenshot, 8 coppie mandate. 22/12: il titolare le giudica buone, T04 chiuso |
| (titolare) Protezione dalla traduzione automatica del browser | fatto e provato | T03 (chiuso) | `translate="no"`, `<html lang>` nel primo disegno (avanz.) |
| (titolare) Date, importi e percentuali nella lingua scelta | fatto e provato | T03 (chiuso) | Restano in inglese le intestazioni dei CSV; titolo della pagina con caratteri rovinati (avanz.) |
| (titolare) Lingua alla prima apertura | fatto e provato | T04 (chiuso) | Italiano per tutti senza scelta salvata; le Decisioni dicevano lingua del browser. 22/12: il titolare va bene così |
| (titolare) Nessuna pagina più larga dello schermo a 1920/1440/1280/820/390 | fatto e provato | fase 1 · fase 2 | Giro di 14 pagine × 5 larghezze e 60 screenshot IT/EN senza scorrimento orizzontale (avanz.) |
| (titolare) Spaziature e campi curati a ogni larghezza, nessun testo tagliato | fatto e provato | T08 · fase 3 | **22/12 (T08):** giro di misura su 14 sezioni e ogni loro scheda a 1920/1440/1280/1100/820/390, in italiano e in inglese (`tools/prove-schermo/giro-t08.js`), più 1600/1700/1000/761 col chip più lungo. Risolti: briciola troncata (1280, 1440, 1600, 820, 761), marchio troncato a 390, chip «Dati demo» sopra importi e pulsanti (ora nella barra in alto, sul telefono nel foglio «Altro»), menu ridotto a 1100 con App aperta, tabella ordini che nascondeva il totale a 1280/1100, nomi schiacciati nella coda di preparazione della Panoramica, testi coi puntini (obiettivo, prodotti in esaurimento, campagne, anteprima del negozio, app, team). Restano, voluti: righe articolo coi puntini nella packing board (T11), file di chip e schede che scorrono di lato sul telefono con sfumatura (come il riferimento), tabelle e board che scorrono a 820 (anche il riferimento). Invoices a 820/390 e a 1280 (10 px) e l'azione in testata a Finances passano a T12 (avanz.) |

## 1. Dashboard (nota 01)

| Voce del riferimento | Stato in Ishtar Lab | Ticket/fase | Note |
|---|---|---|---|
| Saluto con nome e data in testata | fatto e provato | nessuno | (nota 01) |
| Numero in cima: incasso di oggi finora, confronto con lo stesso giorno della settimana prima | fatto e provato | T16 | «Oggi finora» sopra il grafico, confronto con lo stesso giorno di una settimana fa fino alla stessa ora; «niente da confrontare prima» se manca il confronto (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Numero in cima: incasso degli ultimi 7 giorni con confronto | fatto e provato | T16 | «Ultimi 7 giorni», confronto con i 7 prima; la cifra è quella dell'intervallo «7 giorni» del grafico (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Numero in cima: ordini di oggi con confronto e piccola sparkline | fatto e provato | T16 | «Ordini di oggi» con linea degli ordini al giorno. I quattro riquadri di prima restano sotto (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Grafico principale ad area con assi in valuta | fatto, forma diversa | T13 · fase 7 | Area impilata per canale. Asse Y con tacche intere, mai ripetute; la curva non scende più sotto lo zero e non fa spigoli (T13 B, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`) |
| Intervalli 12 mesi / 6 mesi / 30 giorni / 7 giorni | fatto e provato | T13 · fase 7 | Oggi / 7 giorni / 30 giorni / 6 mesi / 12 mesi: «Oggi» è in più (T13 B, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`) |
| Totale del periodo e variazione sul periodo prima, in testa al grafico | fatto e provato | nessuno | (nota 01) |
| Linea tratteggiata del periodo precedente, accendibile con un pulsante | fatto e provato | T13 · fase 7 | Pulsante «Periodo prima» accanto ai canali; spento, con «niente da confrontare prima», se i dati non coprono tutto quel periodo (T13 B, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`) |
| Tooltip con giorno, valore e valore del periodo precedente | fatto e provato | T13 · fase 7 | Giorno, totale, canali e una riga col periodo prima (T13 B, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`) |
| Obiettivo del mese: anello con percentuale | fatto e provato | T13 · fase 7 | Dal 23/12 (T16) l'obiettivo è del mese e il giorno si ricava; senza obiettivo «—» e «da impostare» (T13 B, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`) |
| Obiettivo del mese: importo già incassato | fatto e provato | T13 · fase 7 | «Incassato X di Y» (T13 B, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`) |
| Obiettivo del mese: ritmo giornaliero necessario | fatto e provato | T13 · fase 7 | «Serve al giorno», oggi compreso (T13 B, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`) |
| Obiettivo del mese: totale del mese precedente come confronto | fatto e provato | T13 · fase 7 | «Settembre si è chiuso a X»; «—» se i dati non coprono tutto il mese (T13 B, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`) |
| Obiettivo del mese: giorni che mancano alla fine | fatto e provato | T13 · fase 7 | «mancano N giorni», accanto alla cifra di oggi (T13 B, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`) |
| Obiettivo del mese: matita per cambiarlo | fatto e provato | T16 | La matita porta a Impostazioni › Negozio, dove il campo ora è l'obiettivo del **mese** (facoltativo); menu e Dashboard ne ricavano quello del giorno (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Riquadro dal vivo: visitatori presenti | fatto e provato | T16 | Un solo contatore per «Adesso» e per la pillola in alto (`moduli/presenze.js`), simulato nella demo; in «Dati reali» pillola nascosta e «Visite non ancora misurate». Visite vere: T22 (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Riquadro dal vivo: collegamento all'analisi del traffico | fatto e provato | T16 | «Visite» apre `#/analytics/traffic`; «Report completo» resta su Sales (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Riquadro dal vivo: istogramma a barre sottili delle visite recenti | fatto, forma diversa | T13 · fase 7 | Resta la linea sottile delle visite, solo nella demo (visite simulate); in «Dati reali» «Visite non ancora misurate» e nessun numero inventato (T13 B, 23/12). Le visite vere aspettano T22 |
| Riquadro dal vivo: carrelli aperti | fatto e provato | T16 | Riga «Carrelli aperti» con barra, simulata nella demo; assente in «Dati reali» finché le visite non si misurano (T22) (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Riquadro dal vivo: conversione degli ultimi 30 giorni | fatto e provato | T16 | «Conversione, 30 giorni» dentro «Adesso», stesso conto di Traffic; il riquadro dei 7 giorni resta fra i quattro numeri (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Riquadro dal vivo: pagina più visitata | bloccato da negozio online o contatore delle visite | T22 | Nessun dato di pagina (Da dove arrivano i dati) |
| Pillola di stato del pagamento (checkout funzionante) | bloccato da sistema di pagamento e negozio online | T22 | Nessun pagamento online collegato |
| Dati dal vivo veri (visitatori, carrelli, conversione) | bloccato da negozio online o Google Analytics | T22 | Oggi visite e «N sul negozio» sono simulati (Da dove arrivano i dati) |
| Coda di imballaggio: sottotitolo con gli ordini pagati che aspettano | fatto e provato | T16 | «N ordini pagati che aspettano · N pronti da spedire · N da pagare», stessi conti della testata; tolto l'orario fisso delle 14 (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Coda di imballaggio: collegamento alla Packing board | fatto e provato | T16 | «Bacheca» apre `#/orders/packing` (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Coda di imballaggio: una riga per ordine (iniziali, nome, numero, articoli, importo) | fatto e provato | T16 | Anche sul telefono, dove il numero va nella seconda riga; in più le tappe dell'ordine (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Coda di imballaggio: pulsante «imballato» sulla riga | fatto e provato | T16 | «Imballato» segna l'ordine come preparato, con «Annulla»; sottotitolo e testata scendono insieme (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Scorte in esaurimento: elenco sotto il punto di riordino | fatto e provato | T16 | Prodotti attivi al punto di riordino o sotto, provato con quattro scorte servite dalla prova (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Scorte in esaurimento: quantità residua e soglia per riga | fatto e provato | T13 · fase 7 | «3 rimasti · riordino a 5», visto con una scorta di prova instradata (`foto-dashboard.js`) (T13 B, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`) |
| Scorte in esaurimento: barra di livello rossa/arancio | fatto e provato | T13 · fase 7 | Barra del kit: arancio sotto il riordino (30% con 3 pezzi su 10), vuota quando è esaurito (T13 B, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`) |
| Scorte in esaurimento: pulsante di riordino per riga | fatto e provato | T16 | «Riordina» al posto di «Pour»: segna in arrivo la quantità di riordino, con «Annulla»; poi «In arrivo» (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Scorte in esaurimento: ordine dal più critico e collegamento al magazzino | fatto e provato | T16 | Con 0, 2, 3 e 4 pezzi l'elenco va dall'esaurito in su, e chi è sopra la soglia non c'è (`prova-dashboard-t16.js`); «Inventario» apre le scorte (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Vendite per canale: barra divisa in segmenti con legenda (canale, %, importo), 30 giorni | fatto, forma diversa | T07 · T13 · fase 7 | Barra divisa sopra il grafico, con importo e % sui pulsanti dei canali; segue l'intervallo scelto invece dei 30 giorni fissi (T13 B, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`). La scheda separata con le provenienze resta a T07 |
| (titolare) Grafico della provenienza delle vendite, con le fonti social richieste | bloccato da scelta del titolare sul progetto del grafico | T07 · T13 · fase 7 | Progetto scritto in «Provenienza delle vendite - progetto del grafico», in attesa del titolare (T07); oggi i dati distinguono solo cassa, ingrosso e online (T06) |
| Vendite per canale: canali social e banco del mercato | bloccato da dati di provenienza inesistenti | T06 (chiuso) · T07 | Il backend distingue solo cassa, ingrosso e «online» (T06) |
| Ultimi ordini: tabella (ordine, cliente con città, articoli in icone, data relativa, totale, stato) | fatto e provato | T16 | Sei ordini, con in più il canale; sul telefono i primi tre, a schede; gli articoli si vedono da 1000 px in su (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Ultimi ordini: riga cliccabile con l'invito a cliccare, collegamento a tutti | fatto e provato | T16 | «Clicca una riga per aprirla», «Vedi tutti»; la riga apre la scheda dell'ordine, il numero è un collegamento anche da tastiera (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Più venduti: elenco con miniatura e nome | fatto e provato | T16 | Pezzi degli ultimi 30 giorni, contando anche i prodotti venduti e poi messi in bozza (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Più venduti: totale di sempre in valuta | fatto e provato | T16 | «5.010 € da sempre», senza rimborsi, resi e annulli (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |
| Più venduti: barra proporzionale alle unità | fatto e provato | nessuno | **23/12 (T13 B):** la barra c'era ma restava sempre piena (l'animazione d'ingresso cancellava la misura): corretta qui, nelle fasi di «Adesso» e in «I più redditizi» di Sales |
| Più venduti: riga che apre la scheda prodotto, collegamento al catalogo | fatto e provato | nessuno | **22/12:** righe con collegamento a `#/products/catalogue/<id>` e «Catalogo» viste (demo e dati reali) |
| Nota in fondo: le cifre seguono gli ordini, rimborsi e annulli esclusi | fatto e provato | T16 | In fondo alla pagina, con la data (T16, 23/12: catture IT/EN in `outputs/riferimento-t16/confronto/`) |

## 2. Ordini › All orders e scheda ordine (nota 02)

| Voce del riferimento | Stato in Ishtar Lab | Ticket/fase | Note |
|---|---|---|---|
| Testata Orders con sottotitolo, Export e New order | fatto e provato | T11 · fase 5 | (nota 02) **22/12 (T11):** il sottotitolo conta davvero gli ordini degli ultimi 30 giorni (prima tutti) |
| Schede All orders, Packing board con contatore, Returns con contatore | fatto, forma diversa | fase 1 · T05 | Packing board con contatore (fase 1). In più Drafts, che il riferimento non ha (`#/orders/drafts` del riferimento torna a All orders); resa chiara in T05 (riga sotto). Contatore su Returns da verificare **22/12:** contatore su Resi visto (3 in demo; il riferimento ne ha uno su Returns) |
| (titolare) Scheda Drafts comprensibile: che cosa sono le bozze e come diventano ordini | fatto e provato | T05 | **23/12 (T05):** sottotitolo «Ordini iniziati ma non ancora confermati. Restano qui finché non li trasformi in ordine: da quel momento passano in Preparazione.»; stato vuoto «Un ordine rimasto a metà compare qui, pronto per essere trasformato in ordine.»; il foglio «Converti D-n in ordine» dice di controllare articoli e cliente e che la bozza sparisce. Testi veri in demo e nei dati reali (nel pannello nessun pulsante crea una bozza: nei dati reali nasce solo da un ordine la cui conferma non riesce). Scheda: data piena, niente «da» senza autore, niente nota vuota; piede su due righe nelle card strette (il pulsante usciva a 1920, 1440 e 390). IT/EN, demo e dati reali con bozze finte (`page.route`) |
| Riga con numero di ordini e totale trattenuto, aggiornata a ogni filtro | fatto e provato | T11 · fase 5 | **22/12 (T11):** sopra la tabella «N ordini · X trattenuti · rimborsi e annulli esclusi», segue chip, canale, periodo e ricerca; quando si seleziona lascia il posto alla barra (demo e dati reali simulati) |
| Ricerca per numero, cliente o prodotto | fatto e provato | T11 · fase 5 | (nota 02; il codice cerca anche nel nome del prodotto) |
| Filtro canale | fatto, forma diversa | T11 · fase 5 | Gruppo di pulsanti All/Online/Shop/Wholesale invece della tendina; canali social e mercato senza dati (T06) |
| Filtro periodo 7 / 30 / 90 giorni / sempre, predefinito 30 | fatto e provato | T11 · fase 5 | **22/12 (T11):** tendina accanto ai canali, con l'orologio del pannello; chip e conteggi seguono il periodo; nei dati reali simulati la vendita di 40 giorni fa compare solo con «Sempre» |
| Chip di stato con contatore | fatto e provato | T11 · fase 5 | **22/12 (T11):** Tutti, Aperti, Da preparare, Preparati, Spediti, Consegnati, Non pagati, Rimborsati, Con reso, contati su canale e periodo (in più del riferimento: Preparati e Rimborsati) |
| Casella di selezione per riga e per pagina | fatto e provato | T11 · fase 5 | Vista in demo (accert.); solo sugli ordini che possono avanzare (codice) |
| Colonna numero dell'ordine | fatto e provato | T11 · fase 5 | **22/12 (T11):** il numero (`n`) e mai l'id, provato con dati reali simulati (id `order_t11_…`, numeri 1001-1004) |
| Colonna cliente con iniziali, nome e città | fatto e provato | T11 · fase 5 | **22/12 (T11):** città sotto il nome |
| Colonna articoli con miniature e conteggio | fatto e provato | T11 · fase 5 | Vista in demo (accert.); la nota 02 la dava «non verificata» |
| Colonna data ordinabile con età relativa | fatto e provato | T11 · fase 5 | **22/12 (T11):** età («14 min fa», «Ieri, 8:12»), data piena al passaggio del mouse; ordinabile |
| Colonna canale | fatto e provato | T11 · fase 5 | **22/12:** vista in demo |
| Colonna totale ordinabile | fatto e provato | T11 · fase 5 | **22/12:** ordinabile, come il riferimento |
| Colonna stato a pillola colorata | fatto, forma diversa | T11 · fase 5 | Da noi due pillole: pagamento ed evasione (codice) |
| Paginazione con 10/25/50 per pagina e numeri di pagina | fatto e provato | T11 · fase 5 | **22/12 (T11):** «Mostra 10/25/50», «1–25 di 582», numeri con «…», frecce; predefinito 25 (il riferimento 10) |
| Selezione multipla: barra «N selezionati», azione di gruppo, annulla selezione | fatto e provato | T11 · fase 5 | **22/12 (T11):** «N selezionati», «Avanza» (un passo avanti) e «Annulla selezione»; tolto «Print slips», che dava solo un avviso |
| Scheda ordine in pannello laterale con indirizzo proprio | fatto e provato | T11 · fase 5 | Usata nelle prove (Mark paid, Crea reso, Annulla ordine) (avanz.) |
| Scheda ordine: testata con numero, data e ora, canale, totale e stato | fatto e provato | T11 · fase 5 | **22/12 (T11):** «Ordine #numero», pillole e totale sulla stessa riga in testa |
| Scheda ordine: tappe orizzontali ordinato → pagato → imballato → spedito → consegnato | fatto e provato | T11 · fase 5 | **22/12 (T11):** tappe con le etichette sotto la testata (non per la cassa); senza «Pagato» se l'ordine è andato avanti senza pagamento (ingrosso a fattura); la cronologia resta in fondo |
| Scheda ordine: articoli con miniatura, nome che apre il prodotto, quantità × prezzo, totale riga | fatto e provato | T11 · fase 5 | **22/12 (T11):** il nome apre la scheda del prodotto (`#/products/catalogue/…`) |
| Scheda ordine: subtotale, spedizione, totale | fatto, forma diversa | T11 · fase 5 | In più sconto e rimborso (codice). Totali online sottostimati finché il titolare non risponde sull'IVA (domanda 11) |
| Scheda ordine: cliente cliccabile con nome, email e città | fatto e provato | T11 · fase 5 | **22/12:** il nome nella scheda apre la scheda del cliente (`#/customers/people/…`), con la città |
| Scheda ordine: pagamento (metodo, canale, ora) | fatto, forma diversa | T11 · fase 5 | **22/12 (T11):** sezione Pagamento con Ordinato, Pagato (ora dell'incasso o «Non ancora») e Canale; il metodo resta nella sezione Consegna / Pagato con (online: il corriere, il metodo di pagamento non lo abbiamo) |
| Scheda ordine: azioni secondo lo stato (rimborso, imballato, segna pagato) | fatto, forma diversa | T11 · fase 5 | Mark paid provato (avanz.); Mark packed / shipped, Packing slip (solo avviso, T24), Annulla ordine. **22/12 (T11):** «Rimborsa» al posto di «Crea reso» (dati reali): il rimborso passa da un reso, deciso nel ticket (punto 16) |
| Stato vuoto con icona, suggerimento e «azzera filtri» | fatto e provato | T11 · fase 5 | (nota 02) |
| Export | fatto, forma diversa | T11 · fase 5 | **22/12 (T11):** il riferimento esporta sempre gli ultimi 200 ordini, filtri ignorati, 6 colonne (letto in memoria, nessun file scaricato); il nostro tutti gli ordini con 8 colonne, si tiene (punto 17). Ora la prima colonna è il numero, non l'id |

## 3. Orders › Packing board (nota 03)

| Voce del riferimento | Stato in Ishtar Lab | Ticket/fase | Note |
|---|---|---|---|
| Packing board come scheda di Orders con contatore | fatto e provato | fase 1 | (avanz.) |
| Quattro colonne: da imballare, imballati, spediti, consegnati | fatto e provato | T01 (chiuso) · T11 | Quattro colonne intere da 860 px di spazio, due per vista a 820 e 390 (avanz., T01) |
| Contatore nell'intestazione di colonna | fatto e provato | T11 · fase 5 | Più il valore in euro (avanz.) |
| Riga di significato sotto il nome della colonna | fatto e provato | T11 · fase 5 | **22/12 (T11-B):** «In attesa di imballo, dal più vecchio», «Imballati e pronti, dal più vecchio», «Affidati al corriere, dal più recente», «Arrivati negli ultimi 14 giorni»; IT/EN; facoltativa in board.js (la board è condivisa) |
| Colonna vuota con invito a trascinare | fatto e provato | T11 · fase 5 | Messaggi vuoti visti in dati reali (avanz.) |
| Colonne di altezza contenuta | fatto, forma diversa | T11 · fase 5 | **22/12 (T11, passaggio B):** Spediti e Consegnati al massimo 12 schede con «e altri N» che apre Tutti gli ordini già filtrato (chip Spediti su tutto il periodo, chip Consegnati sugli ultimi 30 giorni); Da preparare e Preparati senza limite, per scelta (consulente): sono il lavoro da fare |
| Consegnati solo i più recenti | fatto e provato | T11 · fase 5 | **22/12:** a schermo 12 schede e «e altri 192» (204 in tutto, demo): vale il codice; discordanza 1 chiusa |
| Scheda: numero dell'ordine | fatto e provato | T11 · fase 5 | La board usa il numero anche nei dati reali (avanz.) |
| Scheda: tempo relativo | fatto e provato | T11 · fase 5 | **22/12 (T11-B):** in alto a destra accanto al numero, con la data piena nel title |
| Scheda: iniziali e nome del cliente | fatto e provato | T11 · fase 5 | Più la città (avanz.) |
| Scheda: righe articolo con miniatura | fatto e provato | T11 · fase 5 | **22/12 (T11-B):** fino a 3 righe «2× nome» con la miniatura del prodotto, poi «e altri N» |
| Scheda: totale | fatto e provato | T11 · fase 5 | (avanz.) |
| Scheda: etichetta del canale | fatto e provato | T11 · fase 5 | **22/12 (T11-B):** pillola del canale nel piè, accanto al totale, più «Non pagato» quando serve; canali social e mercato senza dati (T06) |
| Scheda: pulsante freccia che fa avanzare | fatto e provato | T11 · fase 5 | (avanz.) |
| Trascinamento con il mouse fra le colonne | fatto e provato | T01 (chiuso) · T11 | Anche col dito e coi tasti freccia (avanz.) |
| Ordine nelle colonne: più recenti in alto | fatto, forma diversa | T11 · fase 5 | Da preparare e preparati dal più vecchio (si prepara prima chi aspetta da più tempo), spediti e consegnati dal più recente: deciso col consulente e ora detto nella riga di significato (T11-B) |
| Contatori aggiornati subito allo spostamento | fatto e provato | T11 · fase 5 | 6/4 → 5/5 (avanz.) |
| Avviso dopo lo spostamento con il numero e il nuovo stato | fatto e provato | T11 · fase 5 | **22/12 (T11-B):** avviso del kit «Ordine #4673 preparato» (demo) e «Ordine #1001 preparato» (dati reali finti) |
| Pulsante Annulla nell'avviso | fatto e provato | T11 · fase 5 | **22/12 (T11-B):** solo fra Da preparare e Preparati (le mosse inverse ammesse); riporta la scheda con la stessa animazione; nei dati reali registra POST /evasioni/…/riapri (prova-board-resi-reali.js) |
| Spostamento senza animazione d'arrivo | fatto, forma diversa | T11 · fase 5 | **22/12 (T11-B):** si tiene l'arrivo con Flip (la scheda scivola dal punto di rilascio), deciso col consulente; provato trascinando col mouse |
| Evidenziazione della colonna durante il trascinamento, con breve transizione | fatto e provato | T11 · fase 5 | **22/12 (T11-B):** `.is-over` sulla colonna sotto la scheda, con transizione di 0,2 s su ombra e sfondo |
| Scheda appena spostata leggermente attenuata | fatto e provato | T11 · fase 5 | **22/12 (T11-B):** classe `il-appena` (opacità 0,9, scala 0,99) per qualche istante |
| Board su tablet: due colonne per vista o scorrimento | fatto e provato | T01 (chiuso) | Barra sottile glass (avanz.) |

## 4. Orders › Returns (nota 04)

| Voce del riferimento | Stato in Ishtar Lab | Ticket/fase | Note |
|---|---|---|---|
| Resi come scheda di Orders con contatore | fatto e provato | T11 · fase 5 | **22/12:** contatore visto (Resi 3 in demo) |
| Vista a elenco (non a board) | fatto e provato | T11 · fase 5 | **22/12 (T11-C):** tabella come nel riferimento; la board resta come vista secondaria (Decisioni), ora apre la scheda del reso |
| Riquadro resi in 30 giorni con % sugli ordini | fatto e provato | T11 · fase 5 | **22/12 (T11-C):** «Resi, 30 giorni» con «X% degli ordini» (ordini dello stesso periodo, cassa esclusa) |
| Riquadro importo rimborsato | fatto e provato | T11 · fase 5 | **22/12 (T11-C):** «Rimborsato … tornato ai clienti in 30 giorni», dal giorno del rimborso quando c'è |
| Riquadro motivo più frequente | fatto e provato | T11 · fase 5 | **22/12 (T11-C):** motivo e «N resi» di sempre; «Altro» solo se non c'è un motivo dell'elenco |
| Tabella con ordine, cliente, motivo, data del reso, rimborso | fatto e provato | T11 · fase 5 | **22/12 (T11-C):** più la colonna Stato (Richiesto, In viaggio, Ricevuto, Rimborsato); filtro Tutti / Aperti riprovato in demo e in dati reali finti (rimborsato fuori dagli aperti, annullato assente); a 1280 e sotto il pannello dei motivi va sotto la tabella |
| Avviso che il rimborso torna sul pagamento originale | fatto e provato | T11 · fase 5 | **22/12 (T11-C):** sottotitolo della tabella e scheda del reso |
| Motivi del reso come elenco fisso, con conteggi | fatto e provato | T11 · fase 5 | **22/12 (T11-C):** sei motivi più «Altro» col testo libero; si salva l'etichetta nella nota del reso (il database non ha motivi Medusa); i resi già salvati col testo libero finiscono in «Altro» col loro testo |
| Pannello dei motivi con barre orizzontali e totale di sempre | fatto e provato | T11 · fase 5 | **22/12 (T11-C):** «Perché tornano indietro · Da sempre · N resi», barre del kit (Meter). Il riquadro di consiglio del riferimento non c'è |
| Pulsante per avviare un reso | fatto e provato | T11 · fase 5 | **22/12 (T11-C):** «Avvia un reso» nella testata dei Resi: chiede l'ordine (spedito, senza reso aperto), poi prodotto, quantità e motivo; demo nello stato del browser, dati reali POST /api/m/ordini/resi. «Rimborsa» resta nella scheda ordine |
| Dettaglio del reso in pannello laterale (ordine, data, canale, stato, importo, motivo, articoli e prezzi) | fatto e provato | T11 · fase 5 | **22/12 (T11-C):** `#/orders/returns/R-n`: stato e importo, tappe, motivo, articoli, rimborso, cliente, ordine e canale; nel piè il passo successivo (Approva / Segna ricevuto / Rimborsa con conferma) e «Apri l'ordine» |
| (titolare) Passo «in viaggio» fra approvato e ricevuto | fatto e provato | T11 · fase 5 | **22/12 (T11-C):** anche nell'elenco, come stato del reso |
| (titolare) Scelta al ricevimento: rimetti a magazzino o scarta | fatto e provato | T23 | **23/12:** «Segna ricevuto» chiede dove va il pezzo, da elenco, scheda e board; un pezzo difettoso propone «Scarta»; la scheda dice «Rimessa in vendita» o «Scartata» (nota 04) |
| (titolare) Resi delle vendite al banco | fatto e provato | T23 | **23/12:** da «Rimborsa» della vendita o da «Avvia un reso»: nasce ricevuto, con la destinazione, poi si conferma il rimborso; una vendita con un reso non si annulla più (nota 04) |

## 5. Products › Catalog, Stock, Collections (nota 05)

| Voce del riferimento | Stato in Ishtar Lab | Ticket/fase | Note |
|---|---|---|---|
| Testata con numero di prodotti in vendita e pulsante «aggiungi prodotto» | fatto e provato | nessuno | Più Personalizza campi e Importa CSV (nota 05) |
| Schede Catalog, Stock con contatore, Collections | fatto e provato | nessuno | Catalogue, Inventory (badge), Collections (nota 05) |
| Ricerca per nome | fatto e provato | nessuno | Anche nota e SKU (nota 05) |
| Segmento attivi / bozze / archiviati | fatto e provato | nessuno | (nota 05) |
| Ordinamento (più venduti, prezzo, nome) | fatto e provato | T17 | «Ordina» nella barra: più venduti (di partenza), prezzo dal più alto, nome; resta per la sessione (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Vista a griglia o a lista | fatto e provato | nessuno | (nota 05) |
| Chip di categoria con icona | fatto, forma diversa | T17 | Categorie moda con conteggi veri (82 = 82, bozze comprese). Senza icona: il kit non ha icone di abiti e borse, e una candela non le rappresenta (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Scheda prodotto: badge di giacenza (disponibili, scorte basse, esaurito, bozza) | fatto e provato | T17 | «24 disponibili», «Scorte basse · 3», «Esaurito» e «Bozza»: il livello si legge, non solo dal colore (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Scheda prodotto: tipo e peso o taglia | fatto e provato | nessuno | Categoria e taglia (nota 05) |
| Scheda prodotto: prezzo | fatto e provato | nessuno | (nota 05) |
| Scheda prodotto: unità vendute negli ultimi 30 giorni | fatto e provato | T17 | «N venduti · 30 g» su ogni scheda; stesso conto della Dashboard (`moduli/vendite.mjs`) (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Dettaglio in pannello laterale: immagine, prezzo, varianti, testo | fatto, forma diversa | T17 | Foto grande, prezzo, margine, materiale, taglia, colore, collezioni e campi modificabili: più del riferimento, in ordine diverso (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Dettaglio: tre riquadri (disponibili, venduti in 30 giorni, margine) | fatto e provato | nessuno | (nota 05) |
| Dettaglio: giorni di copertura al ritmo attuale e punto di riordino | fatto e provato | T17 | «circa N giorni al ritmo attuale» accanto alle scorte; punto di riordino modificabile lì (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Dettaglio: totali di sempre (unità, ricavo, costo unitario) | fatto e provato | T17 | Sezione «Da sempre», dagli ordini veri; zero senza vendite (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Dettaglio: recensioni con stelle | fatto e provato | T17 | Media e ultime tre recensioni pubblicate, con collegamento a Customers › Reviews; quelle da approvare non si vedono (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Dettaglio: pulsanti chiudi e modifica | fatto e provato | nessuno | (nota 05) |
| Dettaglio: mini-grafico degli ultimi 14 giorni | fatto e provato | T13 · fase 7 | **23/12 (T13 B):** visto con un prodotto venduto (82 pezzi in 14 giorni, demo): `nostro/it/prodotto-14-giorni-1440.png` |
| Stock: riquadro pezzi sugli scaffali e numero di prodotti | fatto e provato | T17 | «125 pezzi · 82 prodotti», con i pezzi in arrivo se ce ne sono (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Stock: riquadro valore al costo e al prezzo di vendita | fatto e provato | T17 | Costo e prezzo di vendita. I valori «che cambiavano» erano il contatore animato: si ferma dopo circa un secondo e poi resta uguale (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Stock: riquadro prodotti in esaurimento | fatto e provato | T17 | «Quasi finiti»: al punto di riordino o sotto, esauriti esclusi (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Stock: riquadro esauriti con i nomi | fatto e provato | T17 | I primi due nomi e «altri N» (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Stock: tabella ordinata per urgenza (copertura al ritmo di 30 giorni) | fatto e provato | T17 | Giacenza rispetto al punto di riordino, poi i più venduti; copertura al ritmo dei 30 giorni (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Stock: filtri tutti / bassi / esauriti con conteggio | fatto e provato | T17 | Conteggi uguali alle righe mostrate (82, 7, 69); «In arrivo» compare solo se serve (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Stock: colonne prodotto, barra di livello, quantità, punto di riordino, giorni di copertura | fatto e provato | T17 | Più «Venduti · 30 g». Senza vendite la copertura è «—» con la spiegazione; tolto «Bozza» da ogni riga (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Stock: punto di riordino diverso per ogni prodotto | fatto e provato | T17 | Si scrive nella tabella o nella scheda, si salva con Invio o uscendo dal campo, con «Annulla»; scrittura vera provata dal ponte sul magazzino e rimessa com’era (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Stock: correzione meno/più per riga | fatto e provato | nessuno | (nota 05) |
| Stock: pulsante di riordino per riga | fatto e provato | T17 | «Riordina» segna la quantità in arrivo, poi «Ricevi N» la mette sugli scaffali; tutti e due con «Annulla» (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Collections: collezioni come gruppi di prodotti | fatto e provato | T17 | Si creano a mano spuntando i prodotti; oggi nessuna nei dati reali, dove la pagina è vuota (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Collections: numero di prodotti e unità per collezione | fatto e provato | T17 | «4 prodotti · 0 pezzi in magazzino», singolare giusto (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Collections: ricavo per collezione | fatto, forma diversa | T17 | Ricavo dei 30 giorni, con il periodo scritto accanto; quello del riferimento è un totale più lungo, non dichiarato (T17, 23/12: catture IT/EN in `outputs/riferimento-t17/confronto/`) |
| Collections: quota delle vendite con barra | fatto e provato | T13 · fase 7 | «N% delle vendite» con la barra; un prodotto in più collezioni conta in ognuna, quindi le quote possono superare insieme il 100% (T13 C, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`) |
| Collections: unità vendute nel mese | fatto e provato | T13 · fase 7 | «N pezzi in 30 giorni», tolti i resi rimborsati (T13 C, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`) |
| Collections: grafico a barre delle unità vendute per collezione, 30 giorni | fatto, forma diversa | T13 · fase 7 | Barre orizzontali dalla più alta, col numero in fondo: i nomi lunghi si leggono anche a 390 (T13 C, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`) |

## 6. Analytics › Sales, Visitors, Checkout funnel (nota 06)

| Voce del riferimento | Stato in Ishtar Lab | Ticket/fase | Note |
|---|---|---|---|
| Schede Sales, Visitors, Checkout funnel | fatto, forma diversa | T13 · fase 7 | Da noi Sales, Traffic e un costruttore di report; niente funnel, che resta bloccato dagli eventi del negozio online (T22) (nota 06; T13 A, 23/12) |
| Sales sui dati veri del negozio | fatto e provato | T13 · fase 7 | In «Dati reali» solo gli ordini del database (ricavo = «trattenuti» di Orders, rimborsi tolti, soldi del database quando ci sono); la tabella fissa della demo non si legge mai (`verifiche/moduli-vendite.test.mjs`, `bundle-t13.test.mjs`) (T13 A, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`, «Dati reali» con ordini finti in `outputs/riferimento-t13/nostro/reale-*`) |
| Sales: indicatore ricavi con confronto sul periodo prima | fatto e provato | T13 · fase 7 | Ricavi del periodo scelto con la pillola sul periodo prima di uguale durata; «niente da confrontare prima» se i dati non coprono tutto quel periodo (T13 A, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`, «Dati reali» con ordini finti in `outputs/riferimento-t13/nostro/reale-*`) |
| Sales: indicatore ordini | fatto e provato | T13 · fase 7 | Con la stessa pillola (T13 A, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`, «Dati reali» con ordini finti in `outputs/riferimento-t13/nostro/reale-*`) |
| Sales: indicatore scontrino medio | fatto e provato | T13 · fase 7 | Con la stessa pillola (nessuna se un periodo non ha ordini) (T13 A, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`, «Dati reali» con ordini finti in `outputs/riferimento-t13/nostro/reale-*`) |
| Sales: indicatore unità vendute | fatto e provato | T13 · fase 7 | «Pezzi venduti», con la stessa pillola (T13 A, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`, «Dati reali» con ordini finti in `outputs/riferimento-t13/nostro/reale-*`) |
| Sales: grafico ad area dei ricavi per settimana, ultime 13 settimane | fatto, forma diversa | T13 · fase 7 | Area impilata per canale (online, cassa, ingrosso) con legenda e quota dei canali; settimane da lunedì, l'ultima in corso detta nel sottotitolo. Nella demo i mesi prima di ottobre sono totali mensili distribuiti sui giorni, e la pagina lo dice (T13 A, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`, «Dati reali» con ordini finti in `outputs/riferimento-t13/nostro/reale-*`) |
| Sales: selettore 30 giorni / 90 giorni / 12 mesi con dettaglio giornaliero, settimanale, mensile | fatto e provato | T13 · fase 7 | Riga «Periodo» sopra indicatori e grafico (predefinito 90 giorni), con le date scritte; il riferimento lo ha nella testata del grafico (T13 A, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`, «Dati reali» con ordini finti in `outputs/riferimento-t13/nostro/reale-*`) |
| Sales: descrizione a parole del grafico per chi usa un lettore di schermo | fatto e provato | T13 · fase 7 | Periodo, totale e valore più alto, nascosta alla vista (T13 A, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`, «Dati reali» con ordini finti in `outputs/riferimento-t13/nostro/reale-*`) |
| Sales: tabella mese per mese con ricavi netti, ordini, scontrino medio | fatto e provato | T13 · fase 7 | Ultimi 12 mesi, ricavi tolti rimborsi e annulli (T13 A, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`, «Dati reali» con ordini finti in `outputs/riferimento-t13/nostro/reale-*`) |
| Sales: confronto con l'anno prima nella tabella | fatto e provato | T13 · fase 7 | Colonna solo se un mese ha i dati di un anno prima dal suo primo giorno; mese in corso sugli stessi giorni (T13 A, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`, «Dati reali» con ordini finti in `outputs/riferimento-t13/nostro/reale-*`) |
| Sales: mese in corso indicato come parziale, senza confronto fuorviante | fatto e provato | T13 · fase 7 | «· finora» e confronto sugli stessi giorni dell'anno prima; sparito «↓ 100%» (T13 A, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`, «Dati reali» con ordini finti in `outputs/riferimento-t13/nostro/reale-*`) |
| Visitors: selettore 7 / 30 / 90 giorni | fatto e provato | T13 · fase 7 | Riga «Periodo» 7 / 30 / 90 giorni (predefinito 30) (T13 A, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`, «Dati reali» con ordini finti in `outputs/riferimento-t13/nostro/reale-*`) |
| Visitors: dati di traffico veri | bloccato da negozio online o Google Analytics | T13 · T22 · fase 7 | **23/12 (T13 A):** in «Dati reali» niente più visite inventate: avviso, «—» al posto di visite, conversione e ricavo per visita, stato vuoto al posto del grafico e delle fonti. Nella demo le visite restano simulate (formula del kit) |
| Visitors: indicatore sessioni con variazione | fatto, forma diversa | T13 · fase 7 | «Visite» con variazione, simulate solo nella demo; in «Dati reali» «non ancora misurate» (T13 A, 23/12) |
| Visitors: indicatore ordini arrivati dalle visite | fatto e provato | T13 · fase 7 | «Ordini online» del periodo, veri in tutte e due le modalità (T13 A, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`, «Dati reali» con ordini finti in `outputs/riferimento-t13/nostro/reale-*`) |
| Visitors: indicatore conversione | fatto e provato | T13 · fase 7 | Ordini online sulle visite (demo 1,91%); «—» in «Dati reali»; sparito lo 0,00% (T13 A, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`, «Dati reali» con ordini finti in `outputs/riferimento-t13/nostro/reale-*`) |
| Visitors: indicatore ricavo per sessione | fatto e provato | T13 · fase 7 | «Ricavo per visita» (ricavi online sulle visite); «—» in «Dati reali» (T13 A, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`, «Dati reali» con ordini finti in `outputs/riferimento-t13/nostro/reale-*`) |
| Visitors: grafico delle sessioni al giorno | fatto, forma diversa | T13 · fase 7 | Visite giornaliere con linea tratteggiata del mese prima: confronto in più (nota 06) |
| Visitors: barre delle fonti di traffico con conteggi | fatto, forma diversa | T13 · fase 7 | Barra divisa con conteggi e %; fonti fisse solo nella demo, stato vuoto in «Dati reali» (T13 A, 23/12). Le fonti social vere aspettano T07 |
| Visitors: mappa di calore degli acquisti per giorno e fascia oraria, 90 giorni, picco detto a parole | fatto e provato | T13 · fase 7 | «Quando si compra»: ordini per giorno e fascia di tre ore, 90 giorni, picco calcolato e detto a parole, vera anche in «Dati reali» (T13 A, 23/12: catture IT/EN in `outputs/riferimento-t13/confronto/`, «Dati reali» con ordini finti in `outputs/riferimento-t13/nostro/reale-*`) |
| Visitors: filtro tutti / telefono / computer | bloccato da dati per dispositivo (negozio online) | T13 · T22 · fase 7 | Nessun codice in T13: aspetta il negozio online (T22) |
| Funnel: imbuto a 5 passi con persone, % sul passo prima e sul totale | bloccato da eventi del negozio online | T13 · T22 · fase 7 | «Imbuto solo quando arrivano dati veri» (schermate da ricostruire) |
| Funnel: % delle visite che diventano vendite, 30 giorni | bloccato da eventi del negozio online | T13 · T22 · fase 7 |  |
| Funnel: filtro tutti / telefono / computer | bloccato da eventi del negozio online | T13 · T22 · fase 7 |  |
| Funnel: avviso sul passo con la perdita più grande e valore recuperabile al mese | bloccato da eventi del negozio online | T13 · T22 · fase 7 |  |
| Funnel: barre settimanali dei carrelli recuperati con l'email di promemoria e di quelli persi | bloccato da negozio online e invio di email (niente invii reali, Limiti) | T13 · T22 · fase 7 |  |

## 7. Customers › People e Segments (nota 07)

Aggiornata il 21/12/2026 a fine fase 4 (T09): prove a schermo in «Dati demo» (IT ed EN, 1920/1440/1280/1100/820/390, affiancate al riferimento in `outputs/riferimento-fase4/confronto/`) e in «Dati reali» con clienti di prova finti serviti da `page.route` (database non toccato; oggi il database ha 0 clienti).

| Voce del riferimento | Stato in Ishtar Lab | Ticket/fase | Note |
|---|---|---|---|
| Testata con numero di clienti e descrizione | fatto e provato | T09 · fase 4 (in blocco) | (nota 07). T09: il sottotitolo di People conta i rivenditori come il gruppo Wholesale, anche nei dati reali (prima diceva sempre 0), con singolare e plurale |
| Pulsante «aggiungi cliente» | fatto e provato | T09 · fase 4 (in blocco) | (nota 07); anche nello stato vuoto «Nessun cliente ancora» (T09) |
| Schede People, Segments, Reviews con contatore | fatto e provato | T09 · T10 (in blocco) | Reviews aggiunta con contatore (avanz.); navigazione fra le tre schede riprovata (T09) |
| Chip esclusivi VIP / Regular / New / At risk / Wholesale con conteggi che sommano il totale | fatto e provato | T09 · fase 4 | Tutti / VIP / Abituali / Nuovi / A rischio / Ingrosso, gli stessi gruppi di Segments (`clienti-valore.mjs`, precedenza delle Decisioni, VIP da 500 €). Demo: 168 = 18 + 127 + 15 + 0 + 8 (T09) |
| Ordinamento: più spesa, più ordini, ultimo ordine, nome | fatto e provato | T09 · fase 4 (in blocco) | (nota 07) |
| Ricerca per nome, email o città | fatto e provato | T09 · fase 4 (in blocco) | (nota 07) |
| Colonna cliente (avatar, nome, email) | fatto e provato | T09 · fase 4 | (accert.) |
| Colonna città | fatto e provato | T09 · fase 4 | (accert.) |
| Colonna segmento con etichetta colorata | fatto e provato | T09 · fase 4 | Pillole come il riferimento (VIP, Abituale, Nuovo, A rischio col punto; Ingrosso senza); sostituisce la colonna Newsletter (T09) |
| Colonne ordini e speso | fatto e provato | T09 · fase 4 | (accert.) |
| Colonna ultimo ordine con data relativa | fatto e provato | T09 · fase 4 | (accert.). T09: senza ordini datati dice «Non registrato» o «Nessun ordine ancora». In demo le righe dei rivenditori mostrano date future («tra 51 giorni»): dati demo dopo l'orologio simulato, la cella è quella originale (vedi «Difetti nostri») |
| Scheda cliente in pannello laterale | fatto e provato | T09 · fase 4 | Numeri uguali a People nelle prove in dati reali (avanz.); si apre anche da Segments (T09) |
| Scheda cliente: città e «cliente da» | fatto e provato | T09 · fase 4 | Nel sottotitolo della scheda, visto a schermo (T09) |
| Scheda cliente: email | fatto e provato | T09 · fase 4 | Sotto il nome, visto a schermo (T09) |
| Scheda cliente: telefono | fatto e provato | T09 · fase 4 | Sotto l'email quando c'è; dal database (`telefono`), provato in «Dati reali» con risposta intercettata; i clienti demo non hanno telefono (T09) |
| Scheda cliente: etichette (VIP, iscritto) | fatto, forma diversa | T09 · fase 4 | Pillola del segmento come il riferimento (T09); l'iscrizione resta un interruttore Newsletter e ci sono le etichette libere in più |
| Scheda cliente: tre numeri (ordini, speso, scontrino medio) | fatto e provato | T09 · fase 4 | (avanz.: 4 ordini, €256 uguali alla tabella) |
| Scheda cliente: ultimi ordini con numero, data, articoli, stato e importo | fatto e provato | T09 · fase 4 | «Ultimi ordini»: gli ultimi sei, anche oltre i 30 giorni, come il riferimento; con soli ordini senza data «N ordini precedenti, senza data registrata.» (T09) |
| Scheda cliente: nota libera | fatto e provato | T09 · fase 4 | Nota privata: nei dati reali ora si legge e si salva (`clienti.mjs`, prima andava persa); lettura vista a schermo con risposta intercettata, salvataggio coperto dal test (T09) |
| Scheda cliente: pulsante Email | fatto e provato | T09 · fase 4 | Nel piede, `mailto:` verso il programma di posta: nessun invio dal pannello (T09) |
| Scheda cliente: pulsante Nuovo ordine | fatto e provato | T09 · fase 4 | Nel piede, apre il foglio «Nuovo ordine» con il cliente già scelto (T09) |
| Segments: schede con nome, soglia a parole, numero e quota della spesa | fatto e provato | T09 · fase 4 | Cinque schede esclusive (pillola, numero, regola, spesa · quota) al posto delle sei originali; riquadro «Spesa e rischio» assorbito; quella scelta ha l'anello. Cinque colonne da 1280 in su, tre fino a 761, due fino a 421, poi una (T09) |
| Segments: soglie (spesa alta, nessun ordine da 45 giorni) | fatto e provato | T09 · fase 4 | Predefinite VIP da 500 € (Decisioni) e 45 giorni; in più si cambiano sopra le schede (200/300/500/900 €, 30/45/60/90 giorni), salvate nel browser (T09) |
| Segments: gruppo ingrosso | fatto e provato | T09 · fase 4 | Quinta scheda «Ingrosso»: clienti rivenditori della demo e, nei dati reali, quelli con l'etichetta Stockist (T09) |
| Segments: quota della spesa del gruppo a rischio | fatto e provato | T09 · fase 4 | Sulla scheda «A rischio» e nel riquadro dei giorni dall'ultimo ordine. In demo A rischio è 0 (Decisioni, punto 5: gli ordini senza data restano Abituali): un gruppo a rischio non vuoto è provato solo dai test (T09) |
| Segments: elenco del gruppo scelto sotto le schede | fatto e provato | T09 · fase 4 | «VIP · 18 persone», regola, clienti in tre colonne (ordini, ultimo ordine, spesa), 24 alla volta con «Mostra altri»; il clic apre la scheda (T09) |
| Segments: azione «scrivi a questo gruppo» | fatto, forma diversa | T09 · fase 4 | «Scrivi al gruppo» apre una finestra con oggetto e messaggio come il riferimento, ma non invia: apre una bozza nel programma di posta con gli indirizzi in Ccn (solo chi ha dato il consenso) o li copia. La nota 07 (punto 9) suggeriva Marketing con anteprima: il foglio della campagna non accetta un pubblico. **22/12: il titolare la tiene così** (T09) |

## 8. Customers › Reviews (nota 08)

**Confronto a schermo del ticket 10 (21/12/2026, sola lettura).** Riferimento e nostra pagina (in «Dati demo», 16 recensioni dimostrative) a 1920, 1440, 1280, 1100, 820 e 390, a vista e a pagina intera, più il riquadro di risposta aperto e richiuso senza invio, i filtri Hidden e Published e la scheda di un cliente; catture in `outputs/riferimento-t10/riferimento/` e `outputs/riferimento-t10/nostro/prima-*.png` (script `tools/prove-schermo/foto-recensioni-riferimento.js`). **La differenza di fondo:** il riferimento mostra ogni recensione come una scheda di vetro a sé, in una griglia di 4 colonne a 1920, 3 a 1440, 2 a 1280 e 1100, 1 a 820 e 390; noi abbiamo un unico riquadro con righe a tutta larghezza a ogni misura (a 1920 i pulsanti stanno a 1.400 px dal testo). Le righe sotto dicono, voce per voce, cosa cambia.

**Dopo il rifacimento (T10, 21/12/2026).** Schede di vetro separate in griglia, con le colonne del riferimento a tutte e sei le misure (4/3/2/2/1/1), in italiano e in inglese, senza scorrimento orizzontale né errori in console. Catture in `outputs/riferimento-t10/nostro/it|en/`, affiancate al riferimento in `outputs/riferimento-t10/confronto/it|en/` (script `tools/prove-schermo/foto-recensioni.js`, poi `affianca.py --rif`); mandate al titolare. «Dati reali» provati con un server finto nel browser (`prova-recensioni-reali.js`): stato vuoto, spunta presa dal server, Pubblica che salva e rilegge; nessuna scrittura arrivata al database.

| Voce del riferimento | Stato in Ishtar Lab | Ticket/fase | Note |
|---|---|---|---|
| Scheda Reviews in Customers con contatore delle recensioni in attesa | fatto e provato | T10 | Anche voce nel menu e nel foglio del telefono (avanz.). Confronto T10: uguale; da noi il sottotitolo della pagina descrive la scheda (nel riferimento resta quello di Customers) |
| Riquadro voto medio con le stelle | fatto e provato | T10 | Dopo T10: due decimali come il riferimento (3,73 in italiano, 3.73 in inglese); stelle nel piede con «11 pubblicate» (in più). L'icona nell'angolo è del riquadro originale del pannello: si tiene |
| Riquadro recensioni da approvare | fatto e provato | T10 | Confronto T10: numero grande come il riferimento; il piede dice anche «in attesa di pubblicazione · 9 con risposta» (in più) |
| Distribuzione 5 → 1 stelle con barra e conteggio | fatto, forma diversa | T10 | Confronto T10: il riferimento conta tutte le recensioni (5+1+1+1+0 = 8 = All) mentre la media usa le 5 pubblicate; noi contiamo solo le pubblicate, come la media, e lo diciamo nel titolo «Voti delle pubblicate»: si tiene (nota 08). Ogni barra filtra per stelle (in più) |
| Chip di stato con conteggio: tutte, in attesa, pubblicate, nascoste | fatto e provato | T10 | Dopo T10: riga propria sopra le schede, fuori da ogni riquadro, come il riferimento; il filtro scelto resta per la sessione |
| Elenco a schede separate in griglia (4 colonne a 1920, 3 a 1440, 2 a 1280 e 1100, 1 a 820 e 390) | fatto e provato | T10 | Dopo T10: griglia con container query sulla larghezza della pagina; colonne misurate uguali al riferimento a tutte e sei le misure, IT ed EN, 16 schede, nessuna fuori dal bordo |
| Scheda in attesa evidenziata dal bordo | fatto e provato | T10 | Dopo T10: bordo con il colore d'attenzione dei token originali (`--warn`) |
| Scheda: iniziali, nome, data, stato, testo, prodotto e prezzo | fatto e provato | T10 | Dopo T10: data relativa con l'ora sotto il nome (oggi/ieri con l'ora, poi giorno della settimana, poi data; la data intera al passaggio del mouse), pillola di stato in alto a destra. In più: «Acquisto verificato» accanto alla data (in inglese va a capo nelle schede strette) e il nome che apre il cliente |
| Prodotto in un riquadro con miniatura, nome e prezzo a destra | fatto e provato | T10 | Dopo T10: riquadro con la miniatura del pannello (foto del prodotto o iniziali), nome e prezzo a destra |
| Azioni sulla scheda: pubblica, nascondi, rispondi | fatto e provato | T10 | Dopo T10: in fondo a sinistra con icone (spunta, occhio barrato, freccia), «Pubblica» primaria, «Rispondi» senza bordo; una con risposta non mostra «Rispondi» (si modifica dal riquadro della risposta). Provate in dati reali e con rifiuti simulati (avanz.) e di nuovo in T10 con il server finto |
| Risposta del negozio mostrata sotto la recensione | fatto e provato | T10 | Dopo T10: riquadro tinto con la barra a sinistra, «<negozio> ha risposto · quando» nel colore d'accento (il nome viene dalle impostazioni del negozio). Modifica e Togli in fondo al riquadro (in più, avanz.) |
| Riquadro di risposta in linea con annulla e invio | fatto e provato | T10 | Dopo T10: l'area di testo si apre nella scheda sotto il prodotto, «Rispondi» sparisce, Pubblica e Nascondi restano attivi sotto, come il riferimento. In più: etichetta, contatore dei caratteri, Esc per chiudere (avanz.). Provato aprendo, scrivendo e chiudendo con Esc, senza salvare |
| Telefono 390: indicatori e chip | fatto, forma diversa | T10 | Confronto T10: nel riferimento indicatori e chip scorrono di lato (il secondo indicatore e «Hidden» tagliati). Noi due indicatori affiancati e la distribuzione sotto, chip che vanno a capo: si tiene, il titolare non vuole parti nascoste (riscontro sulle board) |
| Collegamento dalla scheda cliente alle sue recensioni | deciso di non farlo | T10 | Confronto T10: il riferimento non lo ha. La scheda di un cliente mostra numeri, ultimi ordini, nota, Chiudi · Email · Nuovo ordine, nessuna voce sulle recensioni (`riferimento/scheda-cliente-1440.png`); la risposta del ticket 10 lo chiude. Da noi c'è il verso opposto: il nome nella recensione apre la scheda del cliente |
| Richiesta di recensione dopo l'acquisto (email) | deciso di non farlo | nessuno | Limiti: niente invii reali; l'automazione resta bloccata (avanz., domanda 9) |
| (decisione) Avviso nel pannello per una recensione nuova | fatto e provato | T23 | **23/12:** nella campanella finché aspetta l'approvazione, porta a Clienti › Recensioni; interruttore in Impostazioni › Avvisi; nessun invio esterno (nota 08) |
| (decisione) Cancellazione definitiva con conferma e registro | fatto e provato | T23 | **23/12:** cestino sulla scheda, conferma che parte da «Torna indietro», voce nel registro senza testo né nome (nota 08) |
| (decisione) Recensioni dei clienti dal negozio online | bloccato da negozio online in HTTPS | T22 | Domanda 6: rotta pubblica con controlli anti-spam quando c'è il negozio |
| (decisione) Acquisto verificato solo per ordini pagati e non rimborsati per intero | da verificare | T10 | Decisione 8. Prima di T10 valeva qualsiasi ordine non annullato. Ora: `acquistato` in `api/admin/recensioni/lib/regole.ts` conta solo `captured` e `partially_refunded`, con lo stato del pagamento ricalcolato da `leggiOrdini`; l'elenco (GET) ricalcola la spunta a ogni lettura, perché un rimborso fatto dopo la tolga. Nella demo la spunta segue l'ordine (pagato sì, rimborsato o in attesa no), anche per le recensioni demo già salvate; la recensione da una stella di una demo nuova viene da un ordine rimborsato. **Provato solo con i test** (backend 536 verdi e typecheck, pannello 234): il ricalcolo nella GET non ha ancora girato, perché l'API va riavviata (non fatto in T10). A schermo è provato solo che il pannello mostra la spunta come arriva dal server (server finto); le 16 recensioni demo salvate stanno su ordini pagati, quindi nessuna cattura mostra una scheda senza spunta. Limite: la lettura prende al massimo 2.000 ordini dei clienti recensori, i più recenti. **22/12:** API riavviata col sì del titolare (backup `backup/20261222-052759` verificato); `medusa start` legge `src/` (nessuna build compilata), quindi è in uso il codice nuovo, e la GET risponde. A schermo non si vede ancora: il database ha 0 recensioni e 5 ordini, tutti annullati e senza cliente. Una prova vera chiede una recensione su un ordine non pagato di un cliente (verificata con la regola vecchia, non con la nuova); gli ordini non si cancellano e le recensioni non hanno un comando per toglierle, quindi nessun dato di prova creato |

## 9. Finances › Profit & loss, Payouts, Expenses (nota 09)

| Voce del riferimento | Stato in Ishtar Lab | Ticket/fase | Note |
|---|---|---|---|
| Sezione Finances con tre schede | fatto e provato | fase 1 | (avanz.) |
| Pulsante «aggiungi spesa» in testata | fatto e provato | T12 | «Registra spesa» nella testata su tutte e tre le schede; il fuoco torna al pulsante (T12 A, 22/12: catture IT/EN in `outputs/riferimento-t12/confronto/`) |
| Selettore del periodo (intervallo di mesi o un mese) | fatto e provato | T12 · fase 6 | Riga «Periodo» sopra gli indicatori, con i nomi veri («Ottobre», «Ago – Ott», «Nov – Ott»); una scelta in più, dodici mesi (T12 A, 22/12: catture IT/EN in `outputs/riferimento-t12/confronto/`) |
| Indicatore vendite al netto dei rimborsi con variazione | fatto e provato | T12 · fase 6 | «Incassi trattenuti» con la pillola della variazione sul periodo prima (nessuna % se prima era zero); provata in «Dati reali» con ordini finti (`prova-finanze-conto-reali.js`) (T12 A, 22/12: catture IT/EN in `outputs/riferimento-t12/confronto/`) |
| Indicatore spese con numero di documenti | fatto e provato | T12 · fase 6 | Numero di spese e quante senza ricevuta (T12 A, 22/12: catture IT/EN in `outputs/riferimento-t12/confronto/`) |
| Indicatore commissioni delle carte | bloccato da sistema di pagamento | T12 · fase 6 | La pagina dice «non collegate»; entrano solo come spese (Decisioni, domanda 14) |
| Indicatore utile netto con margine | fatto e provato | T12 · fase 6 | «Saldo» di cassa con margine % e confronto col periodo prima; non un utile (D6 del ticket 12) (T12 A, 22/12: catture IT/EN in `outputs/riferimento-t12/confronto/`) |
| Grafico mensile entrate, uscite e netto | fatto e provato | T12 | «Entrate e uscite» accanto a «Dove sono andati»: incassi sopra lo zero, spese sotto, linea del saldo, tre o dodici mesi, suggerimento al passaggio (D3 del ticket 12) (T12 A, 22/12: catture IT/EN in `outputs/riferimento-t12/confronto/`) |
| Ripartizione delle spese per categoria con barra e % | fatto e provato | T12 · fase 6 | «Dove sono andati»: barra impilata e righe con colore fisso per categoria, % e importo (T12 A, 22/12: catture IT/EN in `outputs/riferimento-t12/confronto/`) |
| Estratto del periodo (vendite nette, commissioni, categorie, utile) | fatto e provato | T12 · fase 6 | Card «Estratto»: righe che spiegano gli incassi, spese per categoria, saldo; test che estratto e indicatori coincidano; commissioni non collegate (sono spese) (T12 A, 22/12: catture IT/EN in `outputs/riferimento-t12/confronto/`) |
| Invio dell'estratto al commercialista | deciso di non farlo | T12 · fase 6 | Limiti del piano: niente invii reali |
| Esportazione dell'estratto in un file | fatto e provato | T12 · fase 6 | «Esporta CSV» con le stesse righe dell'estratto; in italiano «;» e virgola, in inglese «,» e punto; provato leggendo il Blob (T12 A, 22/12: catture IT/EN in `outputs/riferimento-t12/confronto/`) |
| Payouts: riquadro del prossimo versamento (importo, vendite, date, commissioni, conto) | bloccato da sistema di pagamento | T12 · fase 6 | La scheda lo dice: «nessun sistema di pagamento collegato», con rimando ad Apps (avanz.) |
| Payouts: barra a quattro fasi del versamento | bloccato da sistema di pagamento | T12 · fase 6 | La scheda Payouts mostra solo lo stato vuoto (avanz.) |
| Payouts: totali in transito e pagati negli ultimi 90 giorni | bloccato da sistema di pagamento | T12 · fase 6 | Come sopra |
| Payouts: nota che l'ingrosso paga a parte con bonifico | fatto e provato | T12 · fase 6 | Riga sotto lo stato vuoto, con il collegamento a Fatture (T12 A, 22/12: catture IT/EN in `outputs/riferimento-t12/confronto/`) |
| Payouts: tabella di tutti i versamenti (data, vendite, lordo, commissioni, netto, stato) | bloccato da sistema di pagamento | T12 · fase 6 | Come sopra |
| Expenses: ricerca per fornitore | fatto e provato | T12 · fase 6 | Strumenti in una riga sopra la card (T12 A, 22/12: catture IT/EN in `outputs/riferimento-t12/confronto/`) |
| Expenses: menu delle categorie | fatto e provato | T12 · fase 6 | Categorie nostre, nello stesso gruppo di strumenti (T12 A, 22/12: catture IT/EN in `outputs/riferimento-t12/confronto/`) |
| Expenses: solo spese senza ricevuta | fatto e provato | T12 · fase 6 | Chip «Senza ricevuta» con il numero (T12 A, 22/12: catture IT/EN in `outputs/riferimento-t12/confronto/`) |
| Expenses: numero e totale delle spese mostrate | fatto e provato | T12 · fase 6 | «N spese» e totale nella testata della card (T12 A, 22/12: catture IT/EN in `outputs/riferimento-t12/confronto/`) |
| Expenses: colonne fornitore con codice, categoria, data, ricevuta, importo | fatto, forma diversa | T12 · fase 6 | Data, fornitore con nota, categoria, ricevuta sì/manca, importo con IVA; nessun codice della spesa (codice) |
| Expenses: allegare o togliere il file della ricevuta | fatto e provato | T23 | **23/12:** PDF o foto fino a 10 MB dalla riga o dalla finestra; si apre nel pannello, si scarica, si sostituisce e si toglie; la spunta «ho la ricevuta» resta per la carta (nota 09) |
| Expenses: riga senza ricevuta segnalata | fatto e provato | T12 · fase 6 | Pillola «Manca»/«Presente» che cambia la spunta senza aprire la riga; provata in «Dati reali» con un 403 simulato (T12 A, 22/12: catture IT/EN in `outputs/riferimento-t12/confronto/`) |
| Expenses: finestra nuova spesa (data, fornitore, categoria, importo, IVA, ricevuta, ricorrente) | fatto e provato | T12 · fase 6 | Il riferimento ha solo fornitore, categoria, importo e ricevuta; noi in più data, IVA e nota. Modifica dal clic sulla riga con Elimina e Duplica (T12 A, 22/12: catture IT/EN in `outputs/riferimento-t12/confronto/`) |
| Expenses: spese ricorrenti | deciso di non farlo | T12 · fase 6 | D8 del ticket 12: la finestra del riferimento non le ha; «Duplica» (data di oggi, senza ricevuta) al loro posto |
| (decisione) Costo del venduto tolto in automatico | deciso di non farlo | T12 · fase 6 | D6 del ticket 12 (22/12): il saldo è di cassa e ha già la merce fra le spese, quindi il costo non si toglie; riga informativa «costo dei prodotti venduti, stima dal catalogo» con la copertura, solo con i dati reali (nella demo prezzi e costi non sono coerenti) |

## 10. Invoices (nota 10)

| Voce del riferimento | Stato in Ishtar Lab | Ticket/fase | Note |
|---|---|---|---|
| Voce Invoices propria nel menu | fatto e provato | fase 1 | (avanz.) |
| Testata con sottotitolo sull'ingrosso e condizioni di pagamento, pulsante nuova fattura | fatto e provato | T12 · fase 6 | **23/12 (passaggio B, D9):** «Nuova fattura» nella testata del kit; sottotitolo con numero di rivenditori e termini («pagamento da 14 a 30 giorni»); provato IT/EN, demo e reali |
| Indicatore da incassare con numero di fatture inviate | fatto e provato | T12 · fase 6 | **23/12 (passaggio B):** «N fatture inviate»; catture IT/EN e prova reale |
| Indicatore scadute | fatto e provato | T12 · fase 6 | **23/12 (passaggio B, D12):** col nome del rivenditore se è uno solo, altrimenti «N fatture in ritardo · N rivenditori» |
| Indicatore incassato in 30 giorni (un solo totale) | fatto e provato | T12 · fase 6 | **23/12:** voce corretta, il riferimento ha un solo totale («Paid, 30 days»), come noi |
| Indicatore giorni medi di incasso con i termini | fatto e provato | T12 · fase 6 | **23/12 (passaggio B):** «in media; pagamento a N giorni» o «da N a M giorni» |
| Filtri a schede: tutte, bozze, inviate, scadute, pagate, con conteggio | fatto e provato | T12 · fase 6 | **23/12 (passaggio B):** sopra la card come nel riferimento; in più «annullate» (solo se ce ne sono) e la ricerca; a 390 la fila scorre con la sfumatura delle schede |
| Colonne: numero, cliente e referente, emissione, scadenza o ritardo, importo, stato, azione rapida | fatto, forma diversa | T12 · fase 6 | **23/12 (passaggio B, D10):** la tabella misura la card: sotto i 760 px di card (1366, 1280 e 820 col menu aperto) l'azione rapida sparisce e resta nella scheda; sotto i 630 px elenco a schede. Nessuno scorrimento a 1920/1440/1366/1280/1100/1024/820/761/700/600/390, IT ed EN, anche con «123 giorni di ritardo» |
| Azione rapida «segna pagata» | fatto e provato | T12 · fase 6 | **23/12:** sulle inviate e scadute, con il giorno del pagamento; nei dati reali POST …/stato provato con `page.route` |
| Azione rapida «sollecita» sulle scadute | deciso di non farlo | T12 · fase 6 | Riga Fatture dell'avanzamento: «niente invii … nessun sollecito» |
| Pannello dei conti per cliente (fatture, fatturato, saldo o «saldato») | fatto e provato | T12 · fase 6 | **23/12 (passaggio B, D12):** «N fatture · fatturato X», saldo (rosso con «X scaduti») o pillola «Saldato» |
| Clic sulla riga: dettaglio in finestra con indirizzo proprio | fatto e provato | T12 · fase 6 | **23/12 (passaggio B, D11):** pannello laterale del kit con indirizzo `#/invoices/2026-0006` (l'id per le bozze); collegamento diretto, ricarica, chiave sconosciuta e cambio di modalità provati |
| Dettaglio: venditore con indirizzo, numero, emissione, stato | fatto, forma diversa | T12 · fase 6 | Dati del negozio da completare in Impostazioni (codice) |
| Dettaglio: cliente fatturato e referente con email | fatto, forma diversa | T12 · fase 6 | Con partita IVA (codice) |
| Dettaglio: righe con quantità × prezzo e importo | fatto e provato | T12 · fase 6 | **23/12 (passaggio B):** righe a elenco come nel riferimento |
| Dettaglio: totale da pagare | fatto e provato | T12 · fase 6 | Con la scritta «non valido ai fini fiscali» (Decisioni) |
| Dettaglio: condizioni di pagamento con i giorni di ritardo | fatto e provato | T12 · fase 6 | **23/12:** «Pagamento a N giorni · N giorni di ritardo» in rosso |
| Dettaglio: stampa | fatto e provato | T12 · fase 6 | **23/12:** «Stampa» nel piede della scheda; riprovata con `window.print` sostituita, `emulateMedia('print')` e `afterprint` |
| Numero progressivo già sulla bozza | deciso di non farlo | T12 · fase 6 | Numero assegnato solo all'uscita dalla bozza, per anno, mai riusato (riga Fatture dell'avanzamento) |
| Nuova fattura in finestra: cliente scelto da un elenco di aziende | fatto, forma diversa | T12 · fase 6 | Solo rivenditori letti dal database (codice) |
| Nuova fattura: righe libere con quantità meno/più, prezzo, togli e aggiungi riga, totale | fatto, forma diversa | T12 · fase 6 | Quantità in un campo numerico (il riferimento ha − e +), importo della riga a destra, in più termini di pagamento e nota sul documento; righe aggiunte e tolte provate il 21/12 (avanz.). **23/12:** aperta dalla testata a 5 larghezze IT/EN, Esc riporta il fuoco al pulsante; la finestra non è cambiata nel passaggio B |
| Nuova fattura: salva bozza | fatto, forma diversa | T12 · fase 6 | Provata (avanz.); senza numero finché non esce dalla bozza (Decisioni) |
| Nuova fattura: invia | deciso di non farlo | T12 · fase 6 | «Segna inviata» senza email (riga Fatture dell'avanzamento; Limiti) |
| Voce «fattura» nel menu Crea della barra in alto | fatto e provato | T18 | **23/12 (T18):** «Nuovo» › Fattura e ricerca rapida › Nuova fattura aprono il foglio di Fatture da ogni pagina; se i dati veri non sono ancora letti lo dice e non apre niente |

## 11. Discounts (nota 11)

Confronto a schermo del 22/12/2026 a 1440: riferimento in sola lettura, nostro pannello in «Dati demo» (`outputs/riferimento-elenco/`).

| Voce del riferimento | Stato in Ishtar Lab | Ticket/fase | Note |
|---|---|---|---|
| Testata con sottotitolo e pulsante «nuovo codice» | fatto e provato | T19 | «Sconti», «N codici attivi al pagamento», Nuovo codice (nota 11) |
| Schede Codici e Campagne, ognuna con contatore | fatto, forma diversa | T19 | Codici e Carte regalo con contatore (23/12); le campagne restano in Marketing, dove i filtri portano i conteggi: scelta del consulente, si tiene (nota 11) |
| Riquadri in testa: ordini con un codice, vendite portate, sconto regalato con % sul listino | fatto e provato | T19 | 23/12: tre riquadri con il loro periodo; un ordine con più codici conta una volta sola; nei «Dati reali» conti dagli ordini veri, oggi a zero (nota 11) |
| Codice in scheda con offerta, occasione e condizione | fatto, forma diversa | T19 | Resta la tabella originale: codice con nota, offerta con «oltre 30,00 €» se c’è un minimo; si tiene (nota 11) |
| Per codice: utilizzi, anche sul limite («N su M») | fatto e provato | T19 | «18 / 250» in demo (nota 11) |
| Per codice: vendite portate e costo dello sconto | fatto e provato | T19 | 23/12: colonne «Vendite · 120 g» con gli ordini e «Sconto · 120 g»; con più codici sullo stesso ordine l’importo si divide (nota 11) |
| Per codice: stato (attivo, in pausa, programmato, finito) con date di inizio e fine | fatto e provato | T19 | 23/12: colonna «Stato del codice» con data d’inizio o scadenza e giorni che mancano; «Programmato» viene dal server, visto a schermo con un codice futuro («Inizio 28 dic»); la finestra non fa scegliere l’inizio (nota 11) |
| Copia del codice | fatto e provato | T19 | (nota 11) |
| Interruttore attivo per codice | fatto e provato | T19 | (nota 11) |
| Finestra nuovo codice: codice, tipo (percentuale, importo, spedizione gratuita), valore, limite | fatto e provato | T19 | Aperta e chiusa senza salvare; in più «Genera» (nota 11) |
| Finestra nuovo codice: minimo d'ordine e durata | fatto e provato | T19 | 23/12: ordine minimo in € e durata, più la nota; il minimo vale davvero al pagamento (hook del carrello e cassa), provato con `prova-minimo-sconto.mjs` (nota 11) |
| Campagne: elenco con canale, codice collegato, date e giorni che mancano | fatto e provato | T19 | 23/12: in Marketing › Campagne; barra dell’offerta con date e «Ancora N giorni» (nota 11) |
| Campagne: raggiunti, budget, vendite, ritorno sul budget | fatto, forma diversa | T19 | 23/12: budget e ritorno; «Incassato» è una cifra sola: nei «Dati reali» le vendite col codice della campagna nel suo periodo. In più aperture e clic (nota 11) |
| Campagne: filtri tutte / attive / programmate / finite con conteggi | fatto e provato | T19 | 23/12: Tutte / Attive / In programma / Finite con i conteggi (nota 11) |
| Campagne: «termina prima» e «lancia ora» | fatto e provato | T19 | 23/12: «Termina ora» con conferma, non tocca il codice; «Invia ora» c’era già. Gli invii restano simulati finché non c’è un account (nota 11) |
| Finestra nuova campagna: nome, canale, budget, durata, codice, inizio | fatto e provato | T19 | 23/12: aggiunti codice, budget e durata dell’offerta; nei «Dati reali» si salva una bozza (nota 11) |

## 12. Chats (nota 12)

Confronto del 22/12/2026: riferimento in sola lettura; da noi nessuna chat né nel database né nella demo, quindi a schermo solo gli stati vuoti. Le voci «da verificare» sono nel codice (`chat/chat.js`) e vanno provate con chat finte (T20).

| Voce del riferimento | Stato in Ishtar Lab | Ticket/fase | Note |
|---|---|---|---|
| Voce Chats nel menu con il contatore dei non letti | fatto e provato | T18 | **23/12 (T18):** provata con chat finte (nel database non ce ne sono): sale quando arriva un messaggio, scende quando si legge, uguale in menu, barra del telefono e «Altro» |
| Testata con sottotitolo sui canali | fatto e provato | T20 | (nota 12) |
| Schede aperte / chiuse con contatori | fatto e provato | T20 | 23/12: In corso / Concluse con i numeri, sopra le colonne; cambiano chiudendo e riaprendo (nota 12) |
| Ricerca nelle chat | fatto e provato | T20 | (nota 12) |
| Elenco: iniziali, nome, ultimo messaggio, ora, non letti | fatto e provato | T20 | 23/12, con chat finte: anche «Tu: …» quando si aspetta la risposta del cliente (non nelle chat concluse o riaperte: il server non dice di chi è l'ultimo messaggio); i non letti si azzerano aprendo (nota 12) |
| Conversazione: nome e canale in testa, messaggi con orario | fatto e provato | T20 | 23/12, con chat finte: in più oggetto dell'email, stato di consegna e «Nuovi messaggi» se si sta leggendo più in su (nota 12) |
| Risposte rapide come pulsanti sopra il campo | fatto e provato | T20 | 23/12: pulsanti sopra il campo, entrano nel testo e non partono da sole; in più «Gestisci» (nota 12) |
| Chiudi la chat (e riapri) | fatto e provato | T20 | 23/12, con chat finte: passa a Concluse senza campo di risposta; «Riapri» la riporta; la conferma c'è solo se una risposta non è partita (nota 12) |
| Campo del messaggio e invio | fatto e provato | T20 | 23/12, con chat finte: Invio manda (Ctrl+Invio per le email); server spento: «Non ancora inviata» e «Riprova» con lo stesso id. L'invio vero aspetta un canale collegato (nota 12) |
| Scheda del cliente accanto: città, segmento, ordini, speso, ultimo ordine | fatto e provato | T20 | 23/12: il segmento è quello di Clienti (VIP, Abituale, Nuovo, A rischio, Ingrosso) con le soglie scelte lì; in più contatti, nota, Newsletter (nota 12) |
| Ultimi ordini del cliente con stato e importo, «apri profilo» | fatto e provato | T20 | 23/12: ultimi cinque, ognuno apre il suo ordine, con lo stato di preparazione di Ordini; «Apri profilo», sotto i numeri e sempre visibile, apre la scheda in Clienti (nota 12) |
| Canali veri (chat del sito, Instagram, SMS) | bloccato da account dei canali (Telegram, Meta, email) del titolare | T22 | Nessun canale collegato in App (nota 12) |

## 13. Email (nota 13)

Il riferimento ha la casella di posta del negozio; da noi non c'è, e Marketing (campagne) è un'altra cosa. Tutto dipende da una casella collegata.

| Voce del riferimento | Stato in Ishtar Lab | Ticket/fase | Note |
|---|---|---|---|
| Voce Email nel menu con contatore | bloccato da casella di posta del negozio collegata | T22 | Oggi nessuna voce Email (nota 13) |
| Cartelle: in arrivo, con stella, inviate, bozze, archivio, con contatori | bloccato da casella di posta del negozio collegata | T22 | Le email dei clienti potranno entrare in Chat come canale Email (nota 13) |
| Elenco dei messaggi con mittente, ora, oggetto, anteprima e ricerca | bloccato da casella di posta del negozio collegata | T22 | (nota 13) |
| Lettura: mittente, indirizzo, etichetta del contatto, data | bloccato da casella di posta del negozio collegata | T22 | (nota 13) |
| Stella, archivia, segna da leggere | bloccato da casella di posta del negozio collegata | T22 | (nota 13) |
| Rispondi e inoltra | bloccato da casella collegata e invii reali (Limiti) | T22 | (nota 13) |
| Scrivi: destinatario, oggetto, testo, salva bozza, invia | bloccato da casella collegata e invii reali (Limiti) | T22 | Oggi «Scrivi al gruppo» e il pulsante Email del cliente aprono il programma di posta (scelta del titolare del 22/12) (nota 13) |

## 14. Apps (nota 14)

| Voce del riferimento | Stato in Ishtar Lab | Ticket/fase | Note |
|---|---|---|---|
| Testata con sottotitolo: installare con un clic, togliere non cancella i dati | fatto e provato | T21 | «Scollegarli non cancella i dati già importati» nella testata (T21, 23/12) |
| Schede Esplora e Installate con contatore | fatto e provato | T21 | «Collegate 0», «Esplora» (nota 14) |
| Ricerca delle app | fatto e provato | T21 | (nota 14) |
| Filtri per categoria | fatto e provato | T21 | Nove categorie (nota 14) |
| App consigliata in evidenza | fatto e provato | T21 | «Consigliata per iniziare»: la prima, fra quelle che fanno già qualcosa da questo PC, non ancora collegata; collegata quella, passa alla successiva (T21, 23/12) |
| Scheda dell'app: nome, descrizione, categoria, stato | fatto e provato | T21 | Più fornitore, limite dichiarato e modo di accesso (nota 14) |
| Scheda dell'app: voto, numero di negozi, prezzo | deciso di non farlo | T21 | Decisione del ticket 21 (consulente, 23/12): i nostri connettori non hanno voti, negozi o prezzi veri da mostrare |
| Installa con un clic | fatto, forma diversa | T21 | Tenuto così (T21): «Collega» con accesso all'account o guida; collegare davvero è bloccato dagli account del titolare (T22) |
| Installate: ultima sincronizzazione, Sincronizza, Rimuovi | fatto, forma diversa | T21 | «Accesso controllato il…», «Verifica», «Scollega» con conferma, provati con connettori finti; la sincronizzazione continua non esiste ancora, quindi non si scrive (T21, 23/12) |

## 15. Settings (nota 15)

| Voce del riferimento | Stato in Ishtar Lab | Ticket/fase | Note |
|---|---|---|---|
| Schede Negozio, Team, Aspetto, Notifiche, Dati | fatto e provato | nessuno | Più Spedizioni (nota 15) |
| Negozio: nome, email, telefono, indirizzo, salva | fatto e provato | nessuno | Più partita IVA (nota 15) |
| Negozio: ragione sociale | fatto e provato | T21 | Facoltativa, nel database e in cima ai dati del venditore sulle fatture (T21, 23/12) |
| Negozio: fuso orario | fatto e provato | T21 | Elenco con la distanza da UTC, salvato nel database: decide quando comincia il giorno nei conti del server (T21, 23/12) |
| Negozio: obiettivo di vendita mensile | fatto e provato | T16 | Facoltativo, con la cifra al giorno calcolata sotto; salvato nel database (`obiettivo_mensile`) nei «Dati reali» (T16, 23/12: `outputs/riferimento-t16/nostro/<lingua>/impostazioni-*.png`) |
| Negozio: spedizione gratuita oltre una cifra | fatto e provato | nessuno | In Spedizioni (nota 15) |
| Negozio: valuta e regola delle tasse scritte | fatto e provato | T21 | «Euro (EUR) · i prezzi comprendono l'IVA», segue l'interruttore; tolto il «20%» fisso, che non era un dato nostro (T21, 23/12) |
| Team: persone con ruolo, email, accesso modificabile, rimuovi | fatto e provato | T21 | Quattro livelli e tabella dei permessi (in più); «Togli» e «Ritira l'invito» con conferma, il titolare non si toglie (T21, 23/12: con i dati reali provato su risposte finte) |
| Team: invito con nome, email e accesso | fatto e provato | T21 | Finestra «Invita» aperta e chiusa senza inviare; nessuna email reale (nota 15) |
| Aspetto: tema chiaro, scuro, come il sistema | fatto e provato | nessuno | (nota 15) |
| Aspetto: barra laterale compatta con scorciatoia | fatto e provato | nessuno | «Completa / Icone», scorciatoia [ (nota 15) |
| Aspetto: riduci movimento | fatto, forma diversa | T21 | Riga che dice se è attivo: segue l'impostazione del dispositivo, senza interruttore proprio. Il pannello la rispetta ovunque (T21, 23/12) |
| Notifiche: nuovi ordini, scorte basse, recensioni, riepilogo del mattino | fatto e provato | nessuno | In «Avvisi», più Resi (nota 15) |
| Notifiche: chat | fatto e provato | T21 | Avviso «Chat» nella campanella, dal server, con interruttore salvato per account; apre la conversazione (T21, 23/12, con una chat finta) |
| Notifiche: versamenti | bloccato da sistema di pagamento | T22 | (nota 15) |
| Dati: esporta e ripristina la demo | fatto e provato | nessuno | (nota 15) |
| Dati: attività recente del team | fatto e provato | T21 | Ultime otto voci del registro in Impostazioni › Dati (T21, 23/12) |

## 16. Help center (nota 16)

| Voce del riferimento | Stato in Ishtar Lab | Ticket/fase | Note |
|---|---|---|---|
| Testata, «come possiamo aiutarti», ricerca con esempi | fatto e provato | nessuno | (nota 16) |
| Riga di stato dei servizi | fatto e provato | T21 | Sotto la ricerca: server e database del negozio, letti davvero; provata anche a server fermo (T21, 23/12) |
| Argomenti a riquadri: ordini, prodotti, soldi, sconti, clienti, app | fatto e provato | T21 | Otto riquadri (anche Cassa e Ingrosso) che filtrano le domande; 17 risposte, con quelle delle pagine nuove (T21, 23/12) |
| Domande frequenti a fisarmonica | fatto e provato | nessuno | 17 risposte (T21, 23/12) |
| Scrivi all'assistenza: oggetto, messaggio, invia | fatto e provato | nessuno | «Chiedi a una persona», con argomento in più; richiesta non inviata nella prova (nota 16) |
| Le tue richieste con stato | fatto e provato | nessuno | In demo una richiesta «Con risposta» (nota 16) |

## Difetti nostri emersi dal confronto

Non sono funzioni del riferimento e non entrano nel conteggio, ma sono venuti fuori confrontando: si annotano qui per non perderli. Dal 22/12 ogni punto ha un ticket, e lo stesso punto è copiato nel file del ticket (sezione «Difetti nostri dall'elenco»).

**Tutti chiusi nel ticket 24 il 23/12/2026** (prove voce per voce in `.scratch/riferimento-esterno/issues/24-difetti-generali.md`): qui sotto, dove si legge «Aperto» o «Aperti», vale la data in cui la riga fu scritta. Resta solo il limite di Medusa sulle bozze con codice sconto, che oggi non può succedere.

- **Dashboard:** risolti in T13 (23/12): asse Y con etichette ripetute sui valori piccoli, barre sempre piene di «Adesso» e «Più venduti», «oggi» del menu diverso da quello della Dashboard. Risolti in T16 (23/12): lo Spunto si calcola dai dati, le voci dell'attività partono dal fatto (registro vero) e non dalla persona, un solo contatore delle visite e niente «N online» nei «Dati reali», «Più venduti» conta anche i prodotti non più attivi. Aperti (T24): «Riordina» e le modifiche ai prodotti in «Dati demo» scrivono nel catalogo vero; date della demo dopo l'orologio simulato («tra 52 giorni» nell'attività), «↑ 0,0%» verde quando non cambia niente, «Walk-in» per gli ordini online senza cliente nell'elenco di Orders.
- **Ordini:** risolti in T11 (22/12): id del database al posto del numero in elenco, ricerca e scheda cliente; conferma del rimborso con l'id del database. Aperti: «Distinta» nella scheda ordine dà solo un avviso, non stampa (T24); nella scheda il «Totale» non toglie il rimborso elencato sopra (4138 in demo: 12 + 4,50 − 12 → «Totale 16,50») (T24); totali online sottostimati finché il titolare non risponde sull'IVA (domanda 11, T12). Risolto in T12 il 23/12 (D14): annullando, Medusa 2.22.3 rimborsa i pagamenti incassati (`cancelOrderWorkflow` con `refundCapturedPaymentsWorkflow`), quindi l'ordine annullato ha un incasso e un rimborso veri; ora contano entrambi nel conto economico, ognuno nel suo mese (elenco a parte `cancelledMoney`, sola lettura, mai nella demo).
- **Bozze (da T05, 23/12):** «Elimina» nei dati reali dà errore (l'API non ha l'azione) e il pannello non sa creare una bozza («Nuovo ordine» ha solo Crea ordine): vanno fatti insieme, rotta di eliminazione nel backend e «Salva come bozza», altrimenti si accumulano bozze che non si cancellano (T24); riga di una bozza che non corrisponde a un prodotto del catalogo: nome vuoto e miniatura «?» (T24); ~~bozze della demo datate 18-21 dicembre, dopo l'orologio simulato~~ (T24, corretto il 23/12 durante il T19).
- **Packing board:** risolti in T11 (22/12): messaggio con «Ricarica» e «Tutti gli ordini» se il modulo della board non si carica; a 820 riga con i nomi delle quattro colonne in alto. Aperto: board dell'ingrosso con plurale fisso e vecchio nome del marchio nel sottotitolo (T24).
- **Resi:** risolti in T11 (22/12): stato vuoto in tre casi (nessun reso, nessuno aperto, filtro vuoto); filtro Tutti / Aperti riprovato in demo e con dati reali finti. Corretto il 23/12 durante il T19: nella demo i resi erano datati dopo l'orologio del pannello (`moduli/demo-date.mjs`, T24).
- **Prodotti:** chiusi in T17 (23/12): «Bozza» non è più su ogni riga delle scorte e nel dettaglio c’è un solo stato; i chip contano 82 come gli articoli; il valore del magazzino era il contatore animato, non un dato che cambia («N sul negozio» simula i visitatori, solo nella demo).
- **Analisi:** ~~conversione a 0,00% con migliaia di visite; «↓ 100%» sul mese in corso; «Top earners» e «Top pages» vuote che sembrano rotte; Sales dimostrativa anche in «Dati reali»~~ risolti il 23/12 (T13 A): stati vuoti del kit con la loro spiegazione, confronti solo su periodi coperti dai dati.
- **Recensioni:** in inglese «Verified purchase» va a capo sotto la data nelle schede strette (a 1920 con 4 colonne e a 1440), mentre in italiano sta sulla stessa riga (T10, si tiene).
- **Clienti:** risolti in T09: «Nobody matches» con zero clienti, limite dei 200 clienti, schede «Gone quiet» e «First-timers». Aperti: «N persone sul negozio» accanto a «0 clienti», ambiguo (T24); ~~dati demo con ordini dei rivenditori dopo l'orologio simulato, «tra N giorni»~~ (T24, corretto il 23/12 durante il T19); scheda di un cliente aperta mentre si passa da demo a dati reali: errore della pagina se il cliente sparisce, anche nel bundle originale (T24).
- **Generale:** ~~«Dati demo» vuota se si passa alla demo subito dopo l'apertura~~ (T24, corretto il 23/12 durante il T18: tornando alla demo si rimettono tutti gli elenchi della copia, anche a server spento o lento); avvisi GSAP su elenchi vuoti nei dati reali (T24); titolo della pagina con caratteri rovinati (T24); risolti in T08 (22/12): dopo un ridimensionamento il menu teneva l'altezza vecchia fino al cambio pagina; dopo App restava nella vista un elemento nascosto con il titolo dei connettori.

## Senza ticket

Generato da `tools/elenco_cosa_manca.py` sulle tabelle qui sopra: non modificare a mano (si riscrive).

**Regola.** Ogni riga che non è «fatto e provato» o «deciso di non farlo» deve nominare un ticket o una fase. Righe senza ticket da sistemare: **0**.

### Coperte solo «in blocco» e non fatte

Il ticket rimanda alla nota o alla fase senza nominare la voce: quando si apre, la voce va scritta nel ticket e qui si toglie «(in blocco)».

Nessuna: ogni voce non fatta è nominata dal suo ticket.

### Discordanze fra le fonti da chiudere

1. ~~**Consegnati nella board**~~ chiusa il 22/12: a schermo 12 schede e «e altri 192» (204 in tutto, demo), come dice il codice.
2. ~~**Segmenti dei clienti**~~ chiusa il 21/12 (T09): il codice segue le Decisioni, precedenza Wholesale → VIP → New → At risk → Regular, VIP da 500 €, niente gruppo «Senza ordini» (chi non ha ordini è New).
3. ~~**Lingua alla prima apertura**~~ chiusa il 22/12: il titolare tiene l'italiano per tutti (T04 chiuso).
4. **Costo del venduto:** la decisione 12 aspetta un costo per prodotto, ma il catalogo ha già il campo costo (visto il 22/12 nel dettaglio di un prodotto) e le Finanze non lo tolgono: riga «manca», da riprendere col consulente in T12.
5. ~~**Acquisto verificato**~~ chiusa il 21/12 (T10): il codice seguiva davvero la regola precedente (qualsiasi ordine non annullato); ora segue la Decisione 8, solo ordini pagati e non rimborsati per intero, ricalcolata a ogni lettura dell'elenco.

## Conteggio per stato

Righe delle sezioni, contate dallo script: **353**.

| Stato | Righe |
|---|---|
| fatto e provato | 273 |
| fatto, forma diversa | 42 |
| logica fatta, manca a schermo | 0 |
| manca | 0 |
| deciso di non farlo | 10 |
| bloccato da | 27 |
| da verificare | 1 |
| **Totale** | **353** |

Per sezione (fp = fatto e provato, fd = fatto, forma diversa, lm = logica fatta, manca a schermo, m = manca, dn = deciso di non farlo, b = bloccato da, dv = da verificare):

| Sezione | fp | fd | lm | m | dn | b | dv | Totale |
|---|---|---|---|---|---|---|---|---|
| 0 Generale: menu, layout, lingue | 17 | 3 | 0 | 0 | 1 | 0 | 0 | 21 |
| 1 Dashboard (nota 01) | 34 | 3 | 0 | 0 | 0 | 5 | 0 | 42 |
| 2 Ordini › All orders e scheda ordine (nota 02) | 21 | 7 | 0 | 0 | 0 | 0 | 0 | 28 |
| 3 Orders › Packing board (nota 03) | 20 | 3 | 0 | 0 | 0 | 0 | 0 | 23 |
| 4 Orders › Returns (nota 04) | 14 | 0 | 0 | 0 | 0 | 0 | 0 | 14 |
| 5 Products › Catalog, Stock, Collections (nota 05) | 30 | 4 | 0 | 0 | 0 | 0 | 0 | 34 |
| 6 Analytics › Sales, Visitors, Checkout funnel (nota 06) | 15 | 5 | 0 | 0 | 0 | 7 | 0 | 27 |
| 7 Customers › People e Segments (nota 07) | 25 | 2 | 0 | 0 | 0 | 0 | 0 | 27 |
| 8 Customers › Reviews (nota 08) | 13 | 2 | 0 | 0 | 2 | 1 | 1 | 19 |
| 9 Finances › Profit & loss, Payouts, Expenses (nota 09) | 18 | 1 | 0 | 0 | 3 | 5 | 0 | 27 |
| 10 Invoices (nota 10) | 15 | 6 | 0 | 0 | 3 | 0 | 0 | 24 |
| 11 Discounts (nota 11) | 13 | 3 | 0 | 0 | 0 | 0 | 0 | 16 |
| 12 Chats (nota 12) | 11 | 0 | 0 | 0 | 0 | 1 | 0 | 12 |
| 13 Email (nota 13) | 0 | 0 | 0 | 0 | 0 | 7 | 0 | 7 |
| 14 Apps (nota 14) | 6 | 2 | 0 | 0 | 1 | 0 | 0 | 9 |
| 15 Settings (nota 15) | 15 | 1 | 0 | 0 | 0 | 1 | 0 | 17 |
| 16 Help center (nota 16) | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 6 |

Copertura: 28 righe senza ticket (di cui 0 da sistemare), 5 coperte solo in blocco, 320 nominate da un ticket o da una fase.

## Quante voci mancano davvero

- **Da fare per intero: 0** (manca 0, logica fatta ma non a schermo 0).
- Da portare alla forma del riferimento: 42 (la funzione c'è già; per alcune la proposta è tenerle così).
- Da guardare a schermo, con il motivo nella riga: 1.
- Bloccate da cose esterne (negozio online, pagamenti, account, risposte del titolare): 27.
- Decise di non farle: 10.
- Fatte e provate: 273.
