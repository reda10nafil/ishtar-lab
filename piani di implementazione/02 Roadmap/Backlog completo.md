---
title: "Backlog completo"
updated: 2026-12-23
type: documentazione-progetto
tags: [ishtar-lab]
---

# Backlog completo

Riallineato il 23/12/2026 confrontando ogni voce con il codice, i test e le prove dei ticket. La fonte degli stati è `backlog.csv`: si cambia lì, con la prova, poi `python tools/backlog.py scrivi`. Per sapere cosa si può fare solo su questo PC: `python tools/backlog.py da-fare`.

P0: stabilità/protezione e prerequisiti del rilascio. P1: ciclo operativo affidabile. P2: ampliamento. P3: evoluzioni successive. Le priorità legali riguardano la distribuzione, non l'inserimento di blocchi nell'app.

<!-- backlog: inizio, scritto da tools/backlog.py -->
123 voci: 17 fatte, 46 parziali, 60 da fare. Delle 106 aperte dipendono da: questo PC 46, account esterno 26, titolare 20, legale 8, hosting HTTPS 6.

| ID | Priorità | Intervento | Stato | Prova e cosa manca |
|---|---|---|---|---|
| IMP-01 | P0 | Provare il trascinamento reale da Esplora file | Parziale | Pulsante e trascinamento usano la stessa lettura (`catalogo.js`, `readFile`); i file non CSV sono rifiutati con un messaggio. **Manca (titolare):** Un trascinamento vero da Esplora file: dal browser di prova non si può fare. |
| LEG-01 | P0 | Titolare e recapito compilati; completare accettazione dei destinatari | Parziale | Titolare e recapito compilati nella licenza. **Manca (legale):** Accettazione documentata dei destinatari. |
| LEG-02 | P0 | Chiarire i diritti sul frontend recuperato | Da fare | **Manca (legale):** Prova dei diritti sul frontend recuperato. |
| LEG-03 | P0 | Inventariare licenze delle versioni distribuite | Da fare | **Manca (legale):** Inventario delle licenze delle versioni distribuite. |
| OPS-01 | P0 | Backup completo con ripristino provato | Fatto | `tools/backup_ishtar.py crea` e `verifica`: ripristino su database e archivio temporanei. Ultimo verificato il 23/12. |
| OPS-02 | P0 | Piano di recupero dei dati browser demo | Fatto | Copia giornaliera dei dati del browser in `backup/browser`. |
| UX-01 | P0 | Bloccare le regressioni del design scelto | Fatto | `tools/prove-schermo/catture.mjs` (23/12): Dashboard, catalogo, tabella degli ordini, scheda e finestra, nei due temi, a 1440 e 390, confrontate da sole con le catture accettate; una modifica provocata è stata trovata, e solo quella. Le funzioni si aggiungono dentro i componenti originali; un ticket chiude con le prove a schermo verdi. |
| ANA-01 | P1 | Definizioni condivise degli indicatori | Parziale | Fonti per sezione in «Da dove arrivano i dati»; formule nei moduli `vendite.mjs` e `finanza.mjs`; spiegazioni in pagina e in Aiuto. **Manca (questo PC):** Un elenco unico con formula, esclusioni, fuso e valuta di ogni indicatore. |
| ANA-02 | P1 | Cruscotto vendite da ordini reali | Fatto | `prova-resi.mjs quadratura` (copia temporanea del database, 172 controlli, 23/12): giorno, canale, SKU, sconti, resi e rimborsi di Dashboard, Analisi, Finanze, Ordini e Sconti uguali al centesimo a righe, incassi e rimborsi letti dal database con query a parte. Quindici ordini: cassa, online e da carrello. |
| ANA-03 | P1 | Acquisire visite dal sito scelto | Da fare | Nei «Dati reali» nessuna visita inventata: la pagina dice che non si misurano (T13, T24). **Manca (account esterno):** Un contatore di visite collegato (GA4 o simile). |
| ANA-04 | P1 | Misurare il percorso prodotto-carrello-acquisto | Da fare | **Manca (hosting HTTPS):** Eventi dal negozio online, che non c’è ancora. |
| ANA-05 | P1 | Indicatori reali, demo e mancanti riconoscibili | Parziale | Indicatore demo o reali sempre visibile; zero, assente ed errore si distinguono; visite, obiettivo e provenienze mai inventati (T13, T16, T24). **Manca (questo PC):** Ora dell’ultimo aggiornamento nei riquadri. |
| CAT-01 | P1 | Varianti taglia × colore nella stessa scheda | Da fare | Il server ha già le rotte delle varianti (`admin/catalogo/prodotti/[id]/varianti`); la soglia si scrive su tutte le voci del prodotto (T24). **Manca (questo PC):** La scheda del pannello mostra una sola variante. |
| CAT-02 | P1 | Campi specifici per categoria moda | Fatto | Otto modelli di campi, uno per categoria con i completi (`modelli.ts`): marchio, codice a barre (EAN), composizione, cura, stagione e condizione per tutte, più vestibilità e misure in cm con limiti per categoria. In Prodotti › Personalizza campi si aggiungono con un pulsante, senza doppioni (stesso id o stessa etichetta, anche «Brand» per «Marchio») e senza toccare i campi già salvati; genere e materiale restano i campi della scheda. Prove: `verifiche/catalogo-campi.test.mjs`, `prova-resi.mjs dimostrativi`, `prova-dimostrativi.js`. |
| CAT-03 | P1 | Controlli tipizzati completi per i campi | Fatto | Il server controlla per tipo ogni valore nuovo o cambiato (`campi.ts` in `controllaCampi`): date vere AAAA-MM-GG, numeri con unità, minimo e massimo, colore #rrggbb, scelte, sì/no, composizione al 100%, oltre agli obbligatori; un minimo sopra il massimo non si salva. Il pannello fa gli stessi controlli nella scheda e nell'importazione CSV, con le stesse frasi in italiano e in inglese. Prove: test del backend, `prova-resi.mjs dimostrativi` (nove casi sulla copia del database), `catalogo-campi.test.mjs`, `prova-dimostrativi.js`. |
| CAT-04 | P1 | Gestione di categorie e sottocategorie dall'app | Da fare | **Manca (questo PC):** Le otto categorie sono fisse nel pannello. |
| CAT-05 | P1 | Modifica massiva con anteprima e storico | Da fare | Il server ha già la modifica in blocco (`admin/catalogo/blocco`). **Manca (questo PC):** Selezione, anteprima e storico nel pannello. |
| CAT-06 | P1 | Distinzione DEMO, da verificare e reale | Parziale | Il server rifiuta di pubblicare un prodotto dimostrativo finché il prezzo non è confermato: dal pannello (scheda, creazione, CSV), dalle azioni in blocco (saltato e indicato) e dalle rotte della console e del portale aziende (creazione, modifica, lotto, approvazione). Il segno «dati dimostrativi» resta come origine; la conferma porta chi e quando e decade se il prezzo cambia. Il prodotto dimostrativo già pubblicato dal titolare non è stato toccato. Prove: `prova-resi.mjs dimostrativi`, `dimostrativi.unit.spec.ts`, `prova-dimostrativi.js`. **Manca (questo PC):** L'importazione CSV della console Medusa (`/admin/products/imports`) può ancora creare o pubblicare un prodotto con il segno dimostrativo: da chiudere con il ticket 05. |
| CRM-01 | P1 | Anagrafica clienti e storico reale | Parziale | Clienti, note, telefono ed etichette nel database, collegati agli ordini (T09). **Manca (titolare):** I clienti veri: il database ne ha zero (INT-05). |
| CRM-02 | P1 | Preferenze di contatto e consensi | Parziale | Newsletter solo con il sì del cliente, con data; disiscrizione firmata; gli invii prendono solo gli iscritti. Dal T24 il modulo non parte già spuntato. **Manca (questo PC):** Fonte e finalità del consenso. |
| FIN-01 | P1 | Separare valori demo e prezzi confermati | Fatto | Prezzo e costo di un prodotto dimostrativo contano solo se confermati, con chi e quando (nei metadati dell'offerta, nascosti a negozio e aziende). Finché non sono confermati restano fuori da pubblicazione (CAT-06), margini delle analisi e degli outfit, valore del magazzino, riquadro «Valore al costo» dell'Inventario in «Dati reali» (dice quanti sono da confermare) e costo del venduto in Finanze («—» se nessun costo è noto). Un costo vuoto non resta da confermare. Prove: `prova-resi.mjs dimostrativi`, `moduli-prodotti.test.mjs`, `moduli-finanza.test.mjs`, `prova-dimostrativi.js`. |
| FIN-02 | P1 | Valute, imposte e arrotondamenti | Parziale | Euro, regione Italia con IVA 22%, sconti giusti con e senza IVA (T23). **Manca (titolare):** Aliquota e regola dell’ordine minimo, da confermare. |
| IMP-02 | P1 | Importazioni per lotto recuperabili e annullabili | Da fare | Un import interrotto si può rilanciare: gli SKU già presenti non si duplicano. **Manca (questo PC):** Lotti registrati e annullabili. |
| IMP-03 | P1 | Profili di mapping salvati e versionati | Da fare | **Manca (questo PC):** Associazioni salvate per fornitore. |
| IMP-04 | P1 | Resoconto per riga e conflitti controllabili | Parziale | Anteprima con le differenze, conteggi di creati, aggiornati, invariati, ignorati ed errori con il motivo; un valore cambiato altrove non viene sovrascritto. **Manca (questo PC):** Esito riga per riga da scaricare. |
| IMP-05 | P1 | Associazione assistita delle immagini locali | Da fare | **Manca (questo PC):** Abbinamento delle foto locali agli SKU. |
| IMP-06 | P1 | Validazione server e pulizia dei caricamenti | Parziale | Tipo e peso controllati alla scelta del file; limite anche nel ponte. **Manca (questo PC):** Contenuto controllato dal server (le ricevute lo fanno già) e pulizia delle foto rimaste senza prodotto. |
| INV-01 | P1 | Registro dei movimenti con causale | Fatto | Prodotti › Inventario › Movimenti (23/12): quantità prima e dopo, differenza, motivo, data e autore di vendite, annulli, resi, rifornimenti, correzioni, conteggi e scorta iniziale; ricerca, filtro e salto dalla riga dell’articolo. I movimenti oltre gli ultimi 100 di una voce restano in una tabella d’archivio. Provato su una copia del database con `prova-resi.mjs magazzino` e a schermo con `prova-magazzino.js`. |
| INV-02 | P1 | Riserve e concorrenza sulle disponibilità | Fatto | `prova-resi.mjs concorrenza`: l’ultimo pezzo venduto due volte insieme passa una volta sola e la disponibilità non va sotto zero. Una riserva messa a mano può avere una scadenza: passata quella si libera da sola (controllo ogni ora) o col pulsante, e resta fra le liberate con chi, quando e perché (`prova-resi.mjs magazzino`). In Inventario › Riserve si vedono, si aggiungono e si liberano. Le riserve degli ordini seguono l’ordine. |
| INV-03 | P1 | Depositi, ubicazioni e trasferimenti | Da fare | Il server distingue i depositi; il pannello blocca la quantità se il prodotto sta in più depositi. **Manca (questo PC):** Schermata di depositi e trasferimenti. |
| INV-04 | P1 | Ordini di acquisto e ricezione merce | Da fare | «Riordina» e «Ricevi» con quantità in arrivo (T17). **Manca (questo PC):** Ordini al fornitore veri, arrivi parziali e differenze. |
| INV-05 | P1 | Conteggio inventariale e riconciliazione | Fatto | Inventario › Conteggio (23/12): foglio per SKU senza la quantità del sistema, confronto, approvazione, verbale in CSV con chi, quando, prima, contata e differenza. Cambia solo ciò che si è contato: una riga vuota resta com’è e non c’è un azzeramento generale. Se le scorte cambiano mentre si conta il server rifiuta tutto e quelle righe si ricontano. Provato su una copia del database e a schermo. |
| INV-06 | P1 | Avvisi di scorta basati sul DB | Parziale | Punto di riordino per prodotto salvato nel magazzino; «Sta finendo» e contatore nel menu dai dati veri (T17, T18). **Manca (questo PC):** Soglie diverse per variante e deposito. |
| LEG-04 | P1 | Validazione professionale del testo personalizzato | Da fare | **Manca (legale):** Controllo di un professionista. |
| LEG-05 | P1 | Preparare un pacchetto di consegna pulito | Da fare | **Manca (legale):** Pacchetto di consegna verificato, dopo le altre voci legali. |
| OPS-03 | P1 | Operazioni atomiche e gestione dei conflitti | Fatto | `prova-resi.mjs concorrenza` (23/12): il prezzo fallisce a metà salvataggio e nome, scorta, storico, soglia e genere tornano come prima; due salvataggi insieme: in conflitto uno è rifiutato, su campi diversi restano entrambi. |
| OPS-04 | P1 | Accesso remoto progettato separatamente | Da fare | **Manca (hosting HTTPS):** Si progetta quando si sceglie l’hosting. |
| OPS-05 | P1 | Registro azioni e diagnosi leggibile | Parziale | Registro del server in Impostazioni › Dati e nell’attività della Dashboard: azione, autore, esito, senza credenziali (T16, T21). **Manca (questo PC):** Dagli errori del registro non si capisce come rimediare. |
| OPS-06 | P1 | Privacy e conservazione dati | Da fare | **Manca (legale):** Tempi di conservazione e ruoli, prima degli account veri. |
| OPS-07 | P1 | Aggiornamenti riproducibili e inventario componenti | Parziale | Dipendenze bloccate dal lockfile; immagine dell’archivio fissata per impronta. **Manca (questo PC):** Postgres, Redis e Mailpit seguono un’etichetta mobile; inventario dei componenti. |
| OPS-08 | P1 | Avvio a freddo, arresto e diagnostica | Parziale | Avvio con un doppio clic; l’arresto ferma solo Ishtar Lab e conserva i dati, usato più volte il 23/12. **Manca (titolare):** Prova dopo un riavvio di Windows con Docker spento, da fare a mano. L’avviso sullo spazio su disco sta in OPS-10. |
| UX-02 | P1 | Ricostruire una base sorgente mantenibile e autorizzata | Da fare | Modifiche ai file compilati ripetibili e reversibili (`tools/modifica-bundle.mjs`). **Manca (legale):** Sorgenti con diritti validi o ricostruzione concordata. |
| UX-03 | P1 | Stati di attesa, errore e salvataggio coerenti | Parziale | Nel catalogo: avvisi per server assente, modifiche in attesa, conflitti e salvataggi parziali (`sincronizza.mjs`, con test). Errori del server in due lingue (T24). **Manca (questo PC):** La stessa prova sulle altre pagine: rete assente, conflitto, cambio di pagina con modifiche non salvate. |
| UX-04 | P1 | Test di flussi completi e regressioni | Parziale | `node tools/prove-schermo/tutte.mjs` (23/12): 37 prove con un verdetto solo, in 29 minuti: nuovo prodotto, due foto, campi personalizzati, CSV, ordini, resi, cassa, con un server finto nel browser. 437 test del pannello. Ordini, resi e scorte sul database in una copia temporanea (VEN-01, VEN-06); ripristino in OPS-01. **Manca (questo PC):** La variante (taglia e colore): non c’è ancora, è il ticket 08 dei piani. |
| UX-05 | P1 | Accessibilita tastiera e lettori schermo | Parziale | Esc e Tab nelle finestre, nomi dei controlli, animazioni ridotte (T08, T21, T24). **Manca (questo PC):** Un controllo completo di contrasto, tastiera e lettore di schermo. |
| VEN-01 | P1 | Collegare ordini e righe ai dati reali | Fatto | `prova-resi.mjs quadratura` (copia temporanea del database, 172 controlli, 23/12): SKU, variante, quantità, prezzi, valuta, data e canale di ogni ordine uguali alle tabelle; un processo nuovo con la memoria svuotata rilegge gli stessi ordini campo per campo. Demo separata (T24). |
| VEN-02 | P1 | Stati ordine e transizioni verificabili | Fatto | `prova-resi.mjs quadratura` (copia temporanea del database, 172 controlli, 23/12): da bozza a consegnato un passo alla volta, con annullo e reso; ogni passaggio non ammesso rifiutato con un messaggio leggibile. |
| VEN-03 | P1 | Totali, tasse e sconti coerenti | Parziale | `prova-resi.mjs quadratura` (copia temporanea del database, 172 controlli, 23/12): righe, IVA, trasporto e sconti fanno il totale al centesimo, anche con due aliquote e con spedizione gratis; alla cassa il totale del pannello è quello del server (`moduli-cassa`, `conto`). **Manca (account esterno):** Un ordine nato da un carrello incassa il totale con tutti i decimali (55,04151): da portare al centesimo quando si collega un pagamento online vero. |
| VEN-04 | P1 | Pagamenti reali e riconciliazione | Da fare | **Manca (account esterno):** Un fornitore di pagamenti in modalità di prova. |
| VEN-05 | P1 | Preparazione, spedizioni e tracking | Parziale | Bacheca di preparazione, distinta stampabile, tracking scritto a mano (T11, T24). **Manca (questo PC):** Spedizioni parziali dal pannello; etichette ed errori del corriere (account). |
| VEN-06 | P1 | Resi e rimborsi collegati a scorte e ricavi | Fatto | `prova-resi.mjs quadratura` (copia temporanea del database, 172 controlli, 23/12): resi interi e parziali, scontati e no, alla cassa e online, tolti allo stesso modo da Finanze, Dashboard, Analisi e venduti per prodotto. Pezzo rimesso in vendita o scartato, nota e storico: `prova-resi.mjs` (T23). |
| WEB-01 | P1 | Scegliere e collegare il primo sito reale | Da fare | **Manca (titolare):** Piattaforma e dominio. |
| WEB-02 | P1 | Modello di sincronizzazione per ogni entità | Parziale | Prevale Ishtar Lab; identificativi esterni e SKU legati negli import. **Manca (titolare):** Regole per il sito scelto. |
| WEB-03 | P1 | Importazione iniziale e aggiornamenti incrementali | Parziale | Import con anteprima e senza doppioni da Shopify, WooCommerce e API, provato con negozi finti. **Manca (account esterno):** Aggiornamenti incrementali e un negozio vero. |
| WEB-04 | P1 | Webhook firmati e idempotenti | Da fare | **Manca (hosting HTTPS):** Webhook: serve un indirizzo pubblico. |
| WEB-05 | P1 | Pubblicazione controllata dei prodotti | Da fare | **Manca (account esterno):** Pubblicazione su un canale vero. |
| AI-01 | P2 | Bozze di descrizioni e attributi con revisione | Da fare | **Manca (account esterno):** Una chiave di un servizio di IA. |
| AI-02 | P2 | Limiti di spesa e consenso operativo | Da fare | **Manca (account esterno):** Dipende da AI-01. |
| AI-03 | P2 | Code di lavoro idempotenti | Da fare | **Manca (account esterno):** Dipende da AI-01. |
| AI-04 | P2 | Anteprima di ogni azione esterna | Da fare | **Manca (account esterno):** Dipende da AI-01. |
| AI-05 | P2 | Accesso ai dati minimo e separato | Da fare | **Manca (account esterno):** Dipende da AI-01. |
| ANA-06 | P2 | Confronti e segmenti coerenti | Parziale | Periodo precedente e canali (T13); fuso del negozio (T21). **Manca (questo PC):** Clienti nuovi e di ritorno; filtri che restano. Paese e dispositivo dipendono dal sito. |
| ANA-07 | P2 | Rendimento di prodotti e scorte | Parziale | Venduti a 30 giorni e copertura in giorni, «—» quando non ci sono vendite (T17). **Manca (questo PC):** Rotazione, invenduto e resi per prodotto. |
| ANA-08 | P2 | Esportazioni e report riproducibili | Parziale | CSV degli ordini e dell’estratto conto (T11, T12). **Manca (questo PC):** CSV delle Analisi con lo stesso intervallo del grafico. |
| ANA-09 | P2 | Attribuzione marketing e spesa | Da fare | Budget e ritorno delle campagne col loro codice (T19). **Manca (hosting HTTPS):** Provenienza delle visite; aspetta anche il T07. |
| CAT-07 | P2 | Composizione, misure e informazioni moda complete | Fatto | Campi strutturati nei modelli per categoria: vestibilità, misure in cm con limiti, composizione in percentuale (materiali diversi, somma 100), cura, stagione, condizione, marchio e codice a barre (EAN). Tutti facoltativi e vuoti finché una persona o un file li compilano: niente si deduce dalle foto. Prove come CAT-02 e CAT-03. |
| CAT-08 | P2 | Collezioni e outfit persistenti | Parziale | Collezioni nel database con prodotti e visibilità; il server ha un modulo per gli outfit. **Manca (questo PC):** Outfit e completi nel pannello. |
| CAT-09 | P2 | Ricerca, ordinamento e filtri salvati | Parziale | Ricerca, categorie e ordinamento nel catalogo (T17). **Manca (questo PC):** Ricerca a pagine sul server e viste salvate. |
| CAT-10 | P2 | Anagrafica fornitori e identificativi commerciali | Da fare | **Manca (questo PC):** Fornitori, codici interni ed EAN. |
| CRM-03 | P2 | Segmenti dinamici spiegabili | Parziale | Gruppi esclusivi con regole scritte e soglie regolabili, conteggi uguali fra elenco, schede e gruppi (T09). **Manca (questo PC):** Filtri liberi su acquisti e interessi. |
| CRM-04 | P2 | Campagne con bozza, anteprima e invio di prova | Parziale | Bozze, duplica, durata, codice e budget; nessun invio dal pannello. **Manca (account esterno):** Anteprima e invio di prova: serve un servizio email. |
| CRM-05 | P2 | Automazioni con controllo e cronologia | Parziale | Interruttori delle automazioni, tutte spente; il benvenuto parte una volta sola e solo col consenso. **Manca (account esterno):** Anteprima dei destinatari, limiti e cronologia. |
| CRM-06 | P2 | Promozioni e carte regalo collegate agli ordini | Parziale | Codici controllati da carrello e cassa, anche con ordine minimo; carte regalo con saldo e movimenti. **Manca (questo PC):** Pagare con una carta regalo alla cassa. |
| CRM-07 | P2 | Assistenza e resi nello storico cliente | Parziale | Chat con scheda del cliente e collegamento all’ordine (T20); note. **Manca (questo PC):** Resi e richieste nella scheda del cliente. |
| FIN-03 | P2 | Margine completo per ordine e prodotto | Parziale | Margine per prodotto; costo del venduto informativo nelle Finanze. **Manca (questo PC):** Trasporto, commissioni e resi nel margine; costo per ordine. |
| FIN-04 | P2 | Listini e storico prezzi | Da fare | **Manca (questo PC):** Listini e storico dei prezzi. |
| FIN-05 | P2 | Riconciliazione incassi e documenti | Da fare | **Manca (account esterno):** Dati di un fornitore di pagamenti. |
| FIN-06 | P2 | Esportazione o integrazione contabile | Da fare | Estratto delle Finanze in CSV. **Manca (titolare):** Gestionale da scegliere col commercialista. |
| IMP-07 | P2 | Copia controllata delle foto remote | Da fare | Si salva l’indirizzo della foto. **Manca (questo PC):** Copia locale con limiti e protezioni di rete. |
| IMP-08 | P2 | Galleria per variante e ottimizzazione | Parziale | Più foto per prodotto, copertina e ordine. **Manca (questo PC):** Miniature, testo alternativo e foto per variante. |
| IMP-09 | P2 | Esportazione del catalogo completo e XLSX | Da fare | Il server prepara già la tabella dei prodotti (`impostazioni/esporta/prodotti`), senza campi personalizzati. **Manca (questo PC):** Campi del catalogo, pulsante nel pannello, prova di andata e ritorno, XLSX. |
| IMP-10 | P2 | Versioni dei file e import differenziale | Parziale | Anteprima delle sole differenze per ogni SKU. **Manca (questo PC):** Impronta e origine dei file. |
| INV-07 | P2 | Lettura barcode ed etichette | Da fare | **Manca (questo PC):** Lettura dei codici ed etichette. |
| INV-08 | P2 | Valorizzazione del magazzino | Da fare | Valore del magazzino in Inventario (T17). **Manca (questo PC):** Metodo di costo dichiarato e trattamento di resi e riserve. |
| MER-01 | P2 | Definire domande, paesi e concorrenti | Da fare | **Manca (titolare):** Mercati e concorrenti da scegliere. |
| MER-02 | P2 | Fonti autorizzate con provenienza | Da fare | **Manca (titolare):** Fonti da approvare. |
| MER-03 | P2 | Confronto prezzi comparabili | Da fare | **Manca (titolare):** Dipende da MER-01 e MER-02. |
| MER-04 | P2 | Storico e variazioni del mercato | Da fare | **Manca (titolare):** Dipende da MER-01 e MER-02. |
| MER-05 | P2 | Domanda, tendenze e stagionalità | Da fare | **Manca (titolare):** Dipende da MER-01 e MER-02. |
| OPS-09 | P2 | Backup automatici scelti e verificati | Da fare | Il backup completo si fa con un comando. **Manca (titolare):** Frequenza, copie da tenere e disco esterno. |
| OPS-10 | P2 | Monitoraggio code, disponibilita e risorse | Parziale | Aiuto mostra lo stato vero di server e database (T21). **Manca (questo PC):** Archivio dei file, attività in corso e spazio su disco. |
| UX-06 | P2 | Italiano, date, valuta e fuso coerenti | Parziale | Italiano e inglese in tutte le pagine; valuta e fuso scritti in Impostazioni (T21); tolti i testi del modello originale (T24). **Manca (questo PC):** Il pannello usa il fuso del computer, il server quello scritto in Impostazioni: coincidono solo se sono uguali. |
| UX-07 | P2 | Layout su schermi piccoli e tabelle grandi | Fatto | Ogni pagina e scheda a sei larghezze, da 1920 a 390, senza niente oltre il bordo (`giro-t08.js`, T08 e 23/12). Prova al tocco `prova-tocco.js`: menu, schede, tabelle, board, pannelli laterali su 21 pagine a 390 e la tavoletta a 820; corretta la board dell’ingrosso che non scorreva col dito. È il tocco emulato in Chromium, non un dito su un telefono. |
| UX-08 | P2 | Informazioni, licenza e guida nell'app | Parziale | Finestra con licenza e crediti; guida con otto argomenti (T21). **Manca (questo PC):** Versione dell’app; testo finale della licenza (legale). |
| UX-09 | P2 | Prestazioni con molti articoli e foto | Da fare | **Manca (questo PC):** Misure con un catalogo grande. |
| VEN-07 | P2 | Preventivi, bozze e B2B dal pannello | Parziale | Rivenditori, trattative col valore scritto a mano (T24) e bozze. **Manca (questo PC):** Il server trasforma una trattativa in ordine, il pannello no; listini. |
| VEN-08 | P2 | Cassa fisica e modalità di emergenza | Parziale | Vendita vera con scorte, sconto, contanti o carta, annullo e reso. **Manca (questo PC):** Scontrino di cortesia stampabile; funzionamento senza rete. |
| WEB-06 | P2 | Contenuti sito, SEO e pagine | Da fare | Pagine del sito visibili o nascoste. **Manca (account esterno):** Una piattaforma vera. |
| WEB-07 | P2 | Feed Merchant Center e cataloghi social | Da fare | **Manca (account esterno):** Account Merchant Center e codici veri. |
| WEB-08 | P2 | Più negozi con dati separati | Da fare | Il server isola le aziende (`prova-isolamento.mjs`). **Manca (titolare):** Un secondo negozio. |
| WEB-09 | P2 | Salute dei collegamenti e revoca | Parziale | «Verifica» e «Scollega», errori leggibili, rinnovo dei token (T21). **Manca (account esterno):** Ultima sincronizzazione e scadenza con un account vero. |
| AI-06 | P3 | Riepiloghi e suggerimenti verificabili | Da fare | Lo Spunto della Dashboard è calcolato dai dati, senza IA (T16). **Manca (account esterno):** Dipende da AI-01. |
| AI-07 | P3 | Pianificazioni soltanto su richiesta | Da fare | **Manca (titolare):** Solo su richiesta. |
| CRM-08 | P3 | Risultati delle campagne | Da fare | **Manca (account esterno):** Dati di un servizio email. |
| FIN-07 | P3 | Budget e scenari decisionali | Da fare | **Manca (questo PC):** Scenari separati dai conti veri. |
| MER-06 | P3 | Proposte di assortimento motivate | Da fare | **Manca (titolare):** Dipende da MER-01 e MER-02. |
| MER-07 | P3 | Previsioni valutate su dati storici | Da fare | **Manca (titolare):** Dipende da MER-01 e MER-02. |
| INT-01 | P0 | Backup e restore provato dell'istanza attuale | Fatto | Vedi OPS-01. |
| INT-02 | P0 | Mappa dati e fonti autorevoli con confine demo/reale | Parziale | Decisione del 21/11: prevale Ishtar Lab. Demo separata dai dati veri (T24). Corrispondenze di Shopify, WooCommerce e API nei connettori. **Manca (titolare):** Dizionario dei campi approvato per il sito vero. |
| INT-03 | P0 | Decisione local-only oppure hosting HTTPS | Parziale | Deciso il 21/11: solo questo PC ora, online in HTTPS più avanti. **Manca (hosting HTTPS):** Dominio e hosting. |
| INT-04 | P1 | Centro connessioni nel primo pannello | Parziale | App inserita una volta, credenziali cifrate, «Verifica» e «Scollega» (T21). **Manca (account esterno):** Pausa, revoca presso il fornitore, sincronizzazione automatica. |
| INT-05 | P1 | Import contatti e commercianti in dry-run | Da fare | Le regole contro i doppioni per email ci sono negli import dai negozi. **Manca (titolare):** Il file dei contatti veri; import con anteprima. |
| INT-06 | P1 | Primo sito in sola lettura e mapping | Parziale | Import in sola lettura con anteprima da Shopify, WooCommerce e API, provato con negozi finti. **Manca (account esterno):** Il negozio vero. |
| INT-07 | P1 | Sync incrementale e webhook del primo sito | Da fare | **Manca (hosting HTTPS):** Dipende da INT-06 e dall’hosting. |
| INT-08 | P1 | Ordini reali e storico cliente collegati | Parziale | Ordini, resi e clienti legati nel database; la scheda cliente mostra gli ultimi ordini (T09). **Manca (titolare):** Ordini dal sito e una cliente vera. Il riscontro dei totali su questo PC sta in ANA-02. |
| INT-09 | P1 | Collegare un canale CRM reale | Da fare | Telegram, email e chat del sito pronti nel server, provati con risposte finte (T20). **Manca (account esterno):** Un canale vero. |
| INT-10 | P1 | Collegamento aziende commercianti e ruoli | Parziale | Rivenditori separati dai clienti; ruoli e aziende isolati nel server. **Manca (questo PC):** Listini e ordini B2B nel pannello. |
| INT-11 | P1 | Google Search Console in sola lettura | Da fare | **Manca (account esterno):** Account Google. |
| INT-12 | P2 | GA4 e eventi e-commerce | Da fare | **Manca (account esterno):** Account Google e negozio online. |
| INT-13 | P2 | Merchant Center e diagnostica catalogo | Da fare | **Manca (account esterno):** Account Google. |
| INT-14 | P1/P2 | Checkout pagamenti stock spedizioni e resi | Da fare | Scorte, spedizione e reso provati sul database, senza pagamento. **Manca (account esterno):** Pagamenti di prova. |
| INT-15 | P1 | Privacy e lifecycle dei dati cliente e chat | Da fare | **Manca (legale):** Regole di conservazione e cancellazione. |
| INT-16 | P2 | KPI reali e campagne controllate | Da fare | **Manca (account esterno):** Dipende da INT-09 e INT-12. |
<!-- backlog: fine -->

## Consegna della seconda applicazione

Le guide [[Consegna tecnica al collaboratore]], [[Versione 2 - origine e differenze]] e [[Segnalazioni ricevute e verifiche]] accompagnano lo snapshot versione 2. Questo aggiunge fonti utili per le 107 attività, non ne dimostra l'implementazione nella prima UI. Nessuna riga viene chiusa automaticamente; prima confrontare API/schema e verificare i problemi su un ambiente separato.

## Avanzamento del 21 novembre 2026 (sera)

Backup con verifica di ripristino, copia dei dati del browser, backend commerciale portato dalla versione 2 (ordini, cassa, resi, analisi, marketing, negozio online), prerequisiti di vendita e modalità «dati reali» del pannello con 17 elenchi collegati. Righe chiuse o parziali solo dove esiste una prova: dettagli in CHANGELOG.md e [[Stato delle funzioni]]. Restano bloccati da scelte del titolare: piattaforma e dominio del sito (WEB-01, INT-06/07), account Google (INT-11/12/13), canale CRM reale (INT-09), hosting HTTPS (INT-03), aspetti legali (LEG-*).
