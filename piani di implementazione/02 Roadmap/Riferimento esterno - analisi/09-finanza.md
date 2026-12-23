# 09 - Finanza: riferimento e confronto con Ishtar Lab

Data: 21 dicembre 2026. Sola lettura: nessun modulo inviato, nessun dato salvato, nessun file esportato.

Fonti:
- Riferimento: https://demo.codeandchill.store/cirrel/#/finances (dati dimostrativi, periodo ottobre 2026)
- Nostro pannello: http://127.0.0.1:4273/ishtar-lab/#/home (dati reali del database)

Nota di verifica: sul riferimento ho aperto Profit & loss, Payouts ed Expenses e letto il contenuto. Non ho potuto aprire la finestra «Add expense» (non si apriva nella scheda in background) e non ho aperto il dettaglio di un versamento. I campi di una spesa sotto sono quindi dedotti dalla lista, non osservati.

---

## Riferimento

### Profit & loss (Finances > Profit & loss)

- Intestazione «Finances» con sottotitolo sul denaro in entrata e in uscita. Tre schede: Profit & loss, Payouts, Expenses (con contatore). A destra il pulsante «Add expense».
- Selettore del periodo a segmenti: un intervallo di mesi (per esempio agosto-ottobre) oppure un singolo mese.
- Quattro indicatori in alto:
  - Sales kept: vendite al netto dei rimborsi, con variazione percentuale sul periodo precedente.
  - Expenses: totale spese, con numero di fatture (bills).
  - Card fees: commissioni delle carte, con la formula scritta sotto (percentuale più una quota fissa per vendita).
  - Net profit: utile netto con margine percentuale.
- Grafico «Money in and out»: andamento mensile di entrate, uscite e netto. Il netto è la linea di ciò che resta. Asse verticale da meno a più 40 mila, asse orizzontale per mese.
- «Where it went»: ripartizione delle spese per categoria, con barra di percentuale e importo. Categorie: stipendi (la quota più alta), tè e ingredienti, affitto, spedizioni, ceramica, imballaggi, pubblicità, software.
- «Statement»: estratto per periodo con un pulsante per inviarlo al commercialista. Il pulsante è un'azione di invio: da non replicare senza permesso. Le voci sono: vendite al netto dei rimborsi, commissioni carte, una riga per categoria di spesa, utile netto.
- Incongruenza osservata nel riferimento: per lo stesso periodo i riepiloghi in alto (vendite trattenute e utile netto) non coincidono con le cifre dell'estratto in fondo. È un dato dimostrativo: non copiare la logica di calcolo senza verificarla.

### Payouts (Finances > Payouts)

- Il versamento (payout) è il bonifico con cui il fornitore dei pagamenti con carta trasferisce sul conto del negozio le vendite raccolte in un intervallo. Nel demo arriva ogni martedì.
- Riquadro «Next payout»: importo del prossimo versamento, numero di vendite incluse e intervallo di date, commissioni trattenute, conto di destinazione (solo le ultime cifre). Barra con quattro fasi: vendite regolate, commissioni trattenute, programmato, in banca.
- Tre totali: in transito (con data di arrivo), pagato negli ultimi 90 giorni (con numero di versamenti).
- Nota sotto il titolo: i bonifici dei grossisti vengono pagati a parte, con bonifico bancario. Il versamento copre solo le carte.
- Tabella «Every payout», una riga per settimana. Colonne: codice versamento (PO-nnnn), data, numero vendite, lordo, commissioni (negative), netto, stato (programmato, in transito, pagato).

### Expenses (Finances > Expenses)

- Barra dei filtri: ricerca per fornitore, menu delle categorie, casella «Missing receipts only» (solo spese senza ricevuta).
- Riepilogo: numero di spese e totale nell'intervallo (dal riferimento: 68 spese per circa 58 mila in 120 giorni).
- Tabella con colonne: fornitore (con codice spesa EX-nnnn sotto il nome), categoria, data, ricevuta, importo.
- Ricevuta: indicatore «Attached» con azione per rimuoverla, oppure «Attach» con azione per allegarla. Il rigo senza ricevuta è segnalato.
- Categorie viste: tè e ingredienti, ceramica, stipendi, affitto, spedizioni, imballaggi, pubblicità, software.
- Le spese ricorrenti si riconoscono dai nomi (stipendi mensili, affitto, pubblicità, software). Un campo «ricorrente» non è stato verificato.
- Campi di una spesa (dedotti, da confermare aprendo la finestra): data, fornitore, categoria, importo, IVA, ricevuta, ricorrente.

---

## Ishtar Lab oggi

Cosa abbiamo già (dati reali nel database, salvo dove indicato):

- Overview e Analytics > Sales: ricavi degli ultimi 7 giorni con confronto, andamento giornaliero diviso per canale (negozio online, cassa, ingrosso), obiettivo giornaliero di 1.600 euro, numero di ordini, valore medio, conversione, clienti abituali. Oggi i valori sono a zero: non ci sono ordini nel periodo.
- Ordini: stato del pagamento (pagato, in attesa, rimborsato), righe, sconto e spedizione. I prezzi sono IVA inclusa; il totale è righe meno sconto più spedizione (dalla logica di `moduli/ordini.mjs`).
- Resi: richiesta, approvazione, ricezione, rimborso con importo. Il rimborso risulta come movimento registrato.
- Sconti, carte regalo, bozze: adattatori collegati al database (secondo la nota del 21 novembre).
- Scorte: giacenze, esaurito e soglia di riordino già presenti (Inventory, «Running low»).
- Apps: Stripe (pagamenti e rimborsi) e Fatture in Cloud (contabilità) compaiono nell'elenco come connettori «Non collegato». Nessun collegamento è attivo.

Cosa manca:

- Nessuna sezione Finanze: non esistono profitto, margine, versamenti, commissioni, spese.
- Analytics mostra solo vendite. Non c'è nessun dato di ricavo netto.
- Nessun modulo spese, né ricevute, né categorie di spesa.
- Nessun versamento: senza Stripe collegato non sappiamo quanto del venduto è arrivato in banca.
- Nessun costo del prodotto nel calcolo del margine (da verificare nel catalogo: non ho trovato un campo costo nei moduli letti).

Dati ricavabili dagli ordini veri:

- Ricavi lordi per periodo e canale: sì (righe, prezzi, sconti, spedizione).
- Sconti: sì (campo sconti dell'ordine).
- Rimborsi: sì (stato «rimborsato» e importi dei resi).
- Ricavi netti (lordi meno rimborsi): sì, calcolabile.
- Spedizioni incassate: sì (importo spedizione); costo reale del corriere: no.
- Costo del venduto e margine lordo: no, senza costo per prodotto.
- Commissioni di pagamento: no, servono Stripe.
- Tasse: l'IVA è inclusa nei prezzi e non è separata; da verificare.

Richiedono immissione manuale o un collegamento:

- Tutte le spese (affitto, stipendi, pubblicità, software, fornitori, ricevute).
- Costi di acquisto dei prodotti.
- Versamenti dal fornitore dei pagamenti (serve Stripe).
- Documenti dei fornitori e fatture (serve Fatture in Cloud).

---

## Manca o è peggio da noi

### Priorità alta

1. Sezione Finanze assente. Manca profitto, margine, andamento per periodo. Da creare come modulo con i ricavi netti ricavati dagli ordini. Il margine resta vuoto finché non c'è un costo per prodotto.
2. Nessun registro delle spese. Va creato con immissione manuale: data, fornitore, categoria, importo, IVA, ricevuta allegata, ricorrente. Serve tabella nel database e adattatore nel pannello.
3. Nessun versamento. Senza Stripe collegato il netto incassato non è verificabile. Il pannello deve dichiararlo come non collegato, non come zero.
4. Analytics presenta solo vendite lorde. Chi legge potrebbe credere che sia l'utile: va chiarito nella pagina.

### Priorità media

5. Costo del venduto per prodotto (campo costo nel catalogo) per il margine lordo.
6. Ripartizione delle spese per categoria con percentuali.
7. Estratto per periodo, con esportazione manuale. Niente invio automatico al commercialista.
8. Filtro «ricevute mancanti» e avviso sulle spese senza ricevuta.
9. Collegamento a Fatture in Cloud per i documenti dei fornitori, quando richiesto.

### Priorità bassa

10. Spese ricorrenti con promemoria alla scadenza.
11. Categorie di spesa personalizzabili.
12. Rigo di riepilogo che mostri la stessa cifra in alto e nell'estratto, evitando le incongruenze del riferimento.

### Cosa è peggio da noi

- Il riferimento ha un percorso intero per il denaro (utile, versamenti, spese). Da noi il percorso manca del tutto.
- Le schede Stripe e Fatture in Cloud sono solo elenchi con «Non collegato»: non va dichiarato alcun collegamento.
- Il riferimento mostra un riquadro del prossimo versamento: da noi non c'è nessun equivalente, né con dati fittizi.

---

## Grafici mancanti

- Entrate, uscite e netto per mese (barre più linea): manca. Dati ricavabili dagli ordini per le entrate; uscite da inserire a mano.
- Ripartizione delle spese per categoria (barre orizzontali con percentuale): manca.
- Andamento dei versamenti per settimana (lordo e netto): manca. Dipende da Stripe.
- Riquadro «prossimo versamento» con barra a fasi: manca. Dipende da Stripe.
- Costo contro ricavo per prodotto (margine per articolo): manca. Dipende dal costo per prodotto.

## Aggiornamento del 23/12/2026 (ticket 23): file della ricevuta

- PDF, JPG, PNG o WebP fino a 10 MB, dalla riga («Allega») o dalla finestra della spesa. Il tipo si legge dal contenuto, non dal nome. Il file si apre nel pannello, si scarica col suo nome, si sostituisce o si toglie (dalla finestra, solo salvando).
- La spunta «ho la ricevuta» resta per chi tiene la carta; con un file allegato è fissa.
- **Dove sta:** nell'archivio locale dei file (RustFS), in una cartella non pubblica; si legge solo passando dal pannello con l'accesso alle spese. Colonne nuove su `spesa` (nome, tipo, peso, chiave del file), migrazione che aggiunge soltanto. In demo il file resta nel browser.
- Eliminare una spesa la toglie dal pannello **e cancella per sempre il file della ricevuta** (dal 23/12, ticket 24; prima il file restava in archivio). La riga resta nel database, segnata come eliminata; dal pannello non si ripristina.
- **Prove:** le stesse del punto «Recensioni», nota 08.
