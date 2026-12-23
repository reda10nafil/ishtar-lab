# Resi: confronto con il riferimento (ORDERS › RETURNS)

Stato: riferimento letto il 21 dicembre 2026 nel browser, scheda propria poi chiusa. Il nostro pannello letto dal vivo in sola lettura (vista vuota: nessun reso aperto). Le sezioni «Ishtar Lab oggi» e le voci di priorità alta derivano anche dal codice letto dal collega; dove dico «verificato» intendo visto nel pannello.

## Riferimento

Percorso: Orders (menu a sinistra) > Returns. Il riferimento è un elenco con pannello laterale, non una board: nella vista Returns non ho visto colonne per fase né colonne a scorrimento.

Struttura della pagina, dall'alto:
- Intestazione «Orders» con sottotitolo e due pulsanti (Export, New order).
- Tre tab di sezione: All orders, Packing board (con contatore), Returns (con contatore). Il contatore di Returns non coincide con quello dei resi del mese: è un conteggio diverso, da verificare.
- Tre riquadri in testa:
  - Returns, 30 giorni: numero di resi e percentuale sugli ordini (1,4%).
  - Refunded: importo rimborsato, con la nota «back to customers».
  - Top reason: motivo più frequente, con il totale di resi nel periodo.
- Tabella «Returned orders» con sottotitolo «Refunds go back to the original payment» (i rimborsi tornano sul metodo di pagamento originale). Colonne: Order, Customer, Reason, Returned (data), Refund (importo). Non c'è colonna di stato: tutte le righe viste sono «Returned».
- Pannello «Why things come back»: barre orizzontali per motivo, con conteggio totale «All time» (43 resi nella demo). Sotto il pannello c'è una nota di un membro del team con un suggerimento sull'imballo (testo della demo, non da copiare).
- In fondo al pannello un pulsante «Start a return» legato a un ordine specifico. Non l'ho premuto: il pulsante era coperto da un altro elemento e non volevo creare dati nella demo.

Dettaglio di un reso (clic su una riga): si apre un pannello a destra con:
- numero ordine, data e ora, canale (Web store);
- pillola di stato («Returned» la sola vista), importo del reso in grande;
- motivo in un riquadro con icona di ritorno;
- elenco degli articoli del reso, con icona, nome, quantità, prezzo unitario e totale riga;
- in fondo una barra con un pulsante, parzialmente coperto da un banner della demo: non ho potuto leggerne il testo. Non ho trovato altri pulsanti di azione (approva, ricevi, rimborsa) in questa vista.
- Chiudo con Esc.

Ciò che non ho potuto verificare nel riferimento:
- non ci sono resi aperti nella demo (tutti «Returned»), quindi non ho visto le fasi intermedie né le transizioni: non ho potuto far avanzare un reso né osservare un'animazione di fase;
- non ho trovato filtri, ricerca o selettore di date nella vista Returns;
- non ho trovato conferme di azioni, perché non ci sono azioni da confermare in questa vista.

Nei numeri la demo si aggiorna da sola: il conteggio dei resi e l'importo rimborsato salgono a intervalli di pochi secondi (ho visto 3, 4, 5 resi e da 127 a 243 euro in circa un minuto). È una simulazione: non va copiata come comportamento reale.

Grafici: nella vista Returns non ci sono grafici veri. L'unico elemento visivo è il pannello delle barre per motivo. Il grafico con l'andamento delle vendite è nella Dashboard, non qui.

## Ishtar Lab oggi

Percorso: `#/orders/returns` (letto nel pannello in esecuzione, 127.0.0.1:4273, sezione Returns sotto Orders).

Verificato a schermo:
- Intestazione «Orders» con sottotitolo «Every return, from the request to the refund» e pulsante «New order».
- Segmento in alto: All orders, Drafts, Returns.
- Tre riquadri: 0 open returns, €0.00 refunded this month, 0.0% return rate, online.
- Filtro Open / All returns sotto i riquadri.
- Stato vuoto: «No open returns» con la frase «Every return has been refunded. Nice.» Il pannello è in modalità dati reali (indicatore «Dati reali» in basso a destra).
- Il clic su «All returns» non ha cambiato la lista nel mio test: il filtro restava su Open. Non so se è un difetto o un effetto dello stato vuoto: da riprovare con almeno un reso.

Dal codice (`frontend/ishtar-lab/moduli/ordini.mjs`, `moduli/azioni-ordine.mjs`), da verificare con dati reali:
- il modulo resi carica `/api/m/ordini/resi?vista=tutti` ed esclude i resi annullati;
- ogni reso ha id, ordine, motivo, prodotto, quantità, fase (0-3) e importo rimborsato;
- le fasi sono tre azioni in sequenza: approva (0 a 1), ricevi (1 a 2), rimborsa (2 a 3). Il rimborso richiede un importo;
- un reso non torna indietro di fase;
- un reso si annulla solo finché non è ricevuto;
- «Crea reso» sta nella scheda ordine: propone solo righe spedite, non già in reso, collegate a un prodotto; un ordine ha al massimo un reso aperto;
- il motivo è salvato come nota (massimo 500 caratteri);
- il flag `scorte: true` indica che il reso tocca le scorte, ma non ho verificato il movimento di magazzino.

## Manca o è peggio da noi

Priorità alta
- Manca un passo «in viaggio» e un passo «ricevuto e controllato» separati. Oggi c'è solo «ricevi», quindi la condizione della merce non ha un posto nel flusso.
- Manca la scelta esplicita, al ricevimento, tra «rimetti a magazzino» e «scarta». Il flusso richiesto dal titolare la prevede; il riferimento non la mostra in questa vista, quindi va disegnata dai requisiti del titolare, non copiata.
- Non è verificato che il reso aggiorni le scorte al ricevimento o alla scelta di rimessa a magazzino. È il punto più rischioso per la merce.
- Il pannello di dettaglio di un reso (articoli, prezzi, motivo, data, canale, storico delle fasi) non l'ho visto nel nostro pannello perché non ci sono resi. Il riferimento lo ha: va previsto.

Priorità media
- Non c'è una vista a board per fase, quindi il flusso inverso non si vede a colpo d'occhio. Nota: il riferimento non ha una board nei resi; la board inversa richiesta dal titolare non è quindi una copia del riferimento ma una scelta nuova, da concordare.
- Mancano i motivi come dato strutturato: da noi il motivo è un testo libero. Il riferimento usa un elenco di motivi con conteggi (per esempio «chipped», «non gradito», «taglia sbagliata», «duplicato regalo» nella demo) e una lista di barre. Ci serve un elenco di motivi e un conteggio.
- Mancano i riquadri del riferimento: resi nel periodo con percentuale sugli ordini, motivo principale. Da noi ci sono resi aperti, rimborsato nel mese e tasso di reso: utili, ma non il motivo principale.
- Lo stato vuoto dice «Every return has been refunded. Nice.» anche quando non esiste alcun reso. È una frase falsa in quel caso e va cambiata: con zero resi basta dire che non ce ne sono.
- Il filtro Open / All returns non ha dato effetto nel mio test (da riprovare con dati).

Priorità bassa
- Non è chiaro se cambio o sostituzione siano previsti: nel codice non risultano; il riferimento non li mostra in questa vista.
- Non ci sono ricerca o filtri per data nella vista. Il riferimento non ne ha, quindi è un miglioramento e non una mancanza rispetto al riferimento.
- Il pulsante «Start a return» del riferimento sta in fondo alla lista; da noi il reso si crea dalla scheda ordine. Scelta da mantenere, non da copiare.

## Grafici mancanti

- Barre orizzontali per motivo con conteggio totale (il pannello «Why things come back» del riferimento). Priorità media: non è un grafico complesso, basta una lista con barre sotto i tre riquadri.
- Un riquadro «Refunded» con un trend nel tempo non c'è né nel riferimento né da noi: non serve per ora.
- Nessun altro grafico nella vista Returns del riferimento.

## Aggiornamento del 23/12/2026 (ticket 23): dove va il pezzo, e resi al banco

- **All'arrivo si sceglie.** «Segna ricevuto» (elenco, scheda, board) apre «Il reso R-n è arrivato: dove va il pezzo?»: «Rimetti in vendita» fa rientrare il pezzo nel magazzino da cui era uscito, «Scarta» no. Il motivo «Difettoso o danneggiato» propone «Scarta»; decide sempre la persona. Chiudere la finestra non cambia niente. Il cliente si rimborsa in tutti e due i casi.
- **Sul server:** `POST /admin/ordini/resi/:id/ricevi` con `{ destinazione: "rimetti" | "scarta" }` (senza, vale «rimetti» come prima). La scelta resta in `metadata.destinazione` del reso; «Scarta» usa le quantità «dismissed» di Medusa, che non toccano le scorte. Nella cronologia dell'ordine: «Reso R-n ricevuto · scartato».
- **Vendite della cassa.** Si rendono da «Rimborsa» nella scheda della vendita o da «Avvia un reso». Il pezzo è già al banco, quindi il reso nasce ricevuto con la sua destinazione; poi si conferma il rimborso, che dice di ridare i contanti o di usare il lettore di carte, secondo come ha pagato il cliente; se la vendita non lo riporta, lo dice senza indovinare. Nella scheda restano solo «Ricevuto» e «Rimborsato».
- **Una vendita con un reso non si annulla più** (anche a reso rimborsato): l'annullo rimetterebbe in magazzino gli stessi pezzi una seconda volta. Il server lo rifiuta, il pannello non mostra il pulsante.
- **Quanti pezzi si possono rendere** lo dice il server (`rendibili` per riga): spediti, o usciti dal banco per la cassa, meno quelli già in reso, rientrati o scartati. La quota dei resi conta anche le vendite della cassa.
- **Corretto, c'era già prima:** rendere uno di due pezzi uguali proponeva metà dell'importo giusto, perché Medusa toglie dal totale della riga i pezzi resi ma non dalla quantità. Ora il prezzo pagato per pezzo si salva alla creazione del reso.
- **Corretto, c'era già prima:** «etichetta inviata per email» non era vero, nessuna etichetta parte dal pannello. Ora dice «in attesa del pacco».
- **Corretto, c'era già prima:** con una finestra aperta sopra la scheda dell'ordine o del reso, Esc chiudeva la scheda e lasciava la finestra.
- **Prove:** `backend/infra/prova-resi.mjs` (27 controlli dal vivo su una copia temporanea del database, poi tolta), `tools/prove-schermo/prova-resi.js` (28 controlli in demo, 30 in «Dati reali» con risposte finte: elenco, scheda, board, contanti e carta), `verifiche/bundle-t23.test.mjs`.
- **Non fatto:** cambio con un altro articolo, reso di più articoli diversi in un colpo solo, etichetta per il corriere (serve un corriere collegato).
