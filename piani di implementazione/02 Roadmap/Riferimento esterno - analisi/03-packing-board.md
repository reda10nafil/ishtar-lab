# Packing board: riferimento vs Ishtar Lab (ingrosso)

Data sessione: 21 dicembre 2026. Solo osservazione: sul riferimento ho spostato 2 schede (dati demo finti), sul nostro pannello nessuna modifica.

Legenda: **dichiarato** = letto da stili o da oggetti di animazione; **osservato** = screenshot o conteggi prima/dopo; **non verificabile** = non misurato.

## Riferimento

Percorso: menu Orders (icona borsa), poi scheda «Packing board» (`#/orders/packing`). Il tab «All orders» mostra una dashboard, non la board.

Colonne (4), con contatore nell'intestazione e una riga di significato:
1. Da confezionare (3 schede all'inizio), «pagati, in attesa»
2. Confezionato (11), «inscatolato, etichetta stampata»
3. Spedito (31), «presso il corriere»
4. Consegnato (0), con il testo «trascina qui» quando è vuota

Scheda (ordine): codice ordine in alto a sinistra, tempo relativo in alto a destra («1 h ago»), avatar con iniziali e nome cliente, righe articolo con miniatura, piè di scheda con totale, etichetta canale (Web store, Instagram, Market stall) e un pulsante freccia tondo a destra che fa avanzare la scheda. Ordinamento: più recenti in alto, nessun filtro né ricerca visibili in questa vista.

Azioni sulla scheda: pulsante freccia (etichette accessibili «Mark packed» e «Hand to carrier»), trascinamento con il mouse (cursore a mano aperta). Non ho provato la tastiera né il menu di stampa; non ho premuto stampa, esportazione o altri pulsanti di scrittura.

Spostamento osservato con la freccia: il contatore della colonna di partenza scende e quello d'arrivo sale nello stesso istante (3→2 e 11→12), la scheda compare in cima alla colonna d'arrivo e resta attenuata (opacità circa 0,90, scala circa 0,99). Compare un avviso in basso con il codice e «Packed» e un pulsante Annulla, che non ho premuto.

Spostamento con trascinamento (left_click_drag, da 330,430 a 900,700): riuscito; contatori 2→1 e 12→13; l'avviso «Packed» è comparso. Un singolo fotogramma a scala ridotta mostrava per un istante due schede sovrapposte nella colonna d'arrivo; un secondo dopo la colonna era in ordine. Non ho potuto catturare lo stato intermedio del trascinamento, perché lo strumento non separa pressione, movimento e rilascio.

## Transizioni misurate

| Elemento | Valore | Tipo |
|---|---|---|
| Scheda `.ocard` a riposo | nessuna transizione CSS (durata 0 s) | dichiarato |
| Scheda dopo lo spostamento | nessuna transizione né animazione CSS scattata; nessun evento transitionrun/animationstart registrato durante lo spostamento | osservato (0 eventi) |
| Animazioni attive in pagina durante lo spostamento | solo «breathe» del puntino «live» (2 s, linear, infinita, non legata alla scheda) | osservato |
| Colonna (contenitore) `lane glass`: transizione dichiarata | ombra e sfondo, 0,2 s, ease | dichiarato |
| Colonna: contenuto che si sposta | le schede vicine cambiano posizione di scatto (nessuna animazione registrata) | osservato |
| Evidenziazione di colonna durante il trascinamento (ombra, sfondo) | la transizione di 0,2 s è dichiarata; il momento in cui scatta non è stato osservato (non posso fermare il trascinamento a metà) | dichiarato, non verificabile nel tempo |
| Scheda dopo lo spostamento: opacità e scala | opacità 0,905, scala 0,9905, stabili nel tempo (letti per 1,2 s) | osservato |
| Scheda in trascinamento: scala, rotazione, ombra | non osservate | non verificabile |
| Curve e durate di trascinamento | non trovate nei fogli di stile | non verificabile |
| Stato «visitato»/inclinazione residua | su una scheda a riposo ho letto scala circa 0,964 e rotazione circa 1,7° (valore non spiegato; forse residuo di un passaggio del mouse) | osservato, causa non verificata |
| Colonne (contenitori) | scala leggermente diversa per colonna (da 0,9991 a 0,9937) con spostamento verticale crescente | osservato, causa non verificata |
| Script | solo il bundle dell'app e un registratore di eventi di terze parti; nessun GSAP o Motion riconoscibile dal nome | osservato |
| View Transitions | `document.startViewTransition` è disponibile nel browser, ma nessun pseudo-elemento `::view-transition` è comparso | osservato |
| Modalità riduzione movimento | non attiva nel browser di prova | osservato |

Conclusione sulle durate: nel riferimento lo spostamento è istantaneo. Le uniche animazioni misurabili sono le variazioni di stato della scheda appena spostata (attenuazione e leggera riduzione). Non ho trovato un'animazione di arrivo né un FLIP sulle schede vicine.

## Ishtar Lab oggi

Pagina: `#/channels/wholesale` (menu Canali di vendita > Ingrosso). La pipeline è vuota (0 trattative), quindi non ho spostato nulla. Le colonne sono: Richiesta, Campioni inviati, Ordinato, Spedito.

Struttura osservata: intestazione con nome colonna, contatore e valore in euro; area di rilascio con il testo «Drop a deal here» quando è vuota; schede con id, nome e sigla del rivenditore.

Valori dichiarati dal codice (`frontend/ishtar-lab/assets/channels-*.js` e `channels-*.css`, non dal browser):
- Pickup: dopo 260 ms di pressione (touch) o 5 px di movimento (mouse), la scheda riceve la classe di trascinamento, poi una scala di 1,04 e una rotazione di 1,5°, in 0,25 s con curva power2.out (libreria GSAP).
- Rilascio su un'altra colonna: la scheda viene tolta dalla posizione di origine e la trattativa viene spostata via API; le proprietà di trasformazione sono rimosse senza animazione (il codice non fa una transizione verso la colonna di arrivo).
- Rilascio fuori colonna o sulla stessa colonna: ritorno animato in 0,45 s con curva back.out(1,6), che supera leggermente la posizione finale (rimbalzo).
- Colonna evidenziata durante il trascinamento: classe con anello e sfondo leggero; nel CSS la colonna non ha alcuna transizione (durata 0 s, misurata in pagina), quindi l'evidenziazione compare e scompare di scatto.
- Attributo `data-flip-id` presente sulla scheda, ma nel codice non trovo la logica che lo usa per un'animazione FLIP: l'attributo è inutilizzato.
- Navigazione da tastiera: frecce destra e sinistra spostano la scheda di una colonna; nessuna animazione.
- Il contatore e il riepilogo della colonna vengono aggiornati dopo la risposta dell'API (da verificare live: non ho potuto spostare una trattativa; non ho verificato se l'aggiornamento è ottimistico).

Confronto con il riferimento: entrambi spostano le schede senza animazione di arrivo. La differenza che si sente è nel rilascio e nel ritorno (il nostro rimbalzo con curva back e la scheda che si rimette a posto con scatto), nell'evidenziazione della colonna senza transizione, e nell'assenza di una resa visiva coerente durante il trascinamento.

## Manca o è peggio da noi

**Priorità alta**
- Ritorno della scheda dopo rilascio non valido: la curva back.out(1,6) su 0,45 s produce un rimbalzo più forte del riferimento, che non ne mostra. Proposta: ritorno breve (circa 0,2 s) con curva di decelerazione standard, senza oltrepassare la posizione.
- Scheda che sparisce e riappare: dopo il rilascio su un'altra colonna la scheda non ha una transizione di arrivo, e il rimontaggio della lista può far apparire un salto. Il riferimento ha lo stesso effetto istantaneo, quindi è un miglioramento, non un requisito: aggiungere un passaggio di attenuazione breve (circa 150–200 ms) sulla scheda d'arrivo, senza spostare le schede vicine.

**Priorità media**
- Evidenziazione della colonna: nessuna transizione (durata 0 s); il riferimento ne applica una di 0,2 s su ombra e sfondo. Proposta: 0,2 s con la stessa curva di sfondo usata altrove nel pannello.
- Pickup: scala 1,04 più rotazione 1,5° è più marcato del riferimento (non misurabile a metà, quindi confronto solo di codice). Valutare solo scala e ombra, senza rotazione.
- Ritardo di 260 ms per il touch: oltre alla pressione lunga serve un'indicazione visiva immediata, altrimenti la scheda sembra ferma.

**Priorità bassa**
- Attributo `data-flip-id` inutilizzato: rimuoverlo o implementare un FLIP reale se si vuole far scorrere le schede vicine (il riferimento non lo fa, quindi non è prioritario).
- Contatori: verificare che il valore nella colonna cambi solo dopo la risposta dell'API (aggiornamento non ottimistico), per evitare incoerenze se la richiesta fallisce.
- Stato vuoto: la scritta «Drop a deal here» è accettabile; il riferimento usa un testo simile e un riquadro tratteggiato analogo.

Limiti: non ho potuto osservare la transizione dal vivo sul nostro pannello (nessuna trattativa da spostare, e non ho creato dati); i valori del pannello sono letti dal codice. Non ho misurato durate sul riferimento durante il trascinamento. Nessun testo delle pagine conteneva istruzioni rivolte a me.
