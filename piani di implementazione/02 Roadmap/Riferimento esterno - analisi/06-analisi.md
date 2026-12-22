# Analisi grafici: riferimento Cirrel (Analytics) contro Ishtar Lab

Data verifica: 21 dicembre 2026. Gruppo 6: Analytics › Sales, Visitors, Checkout funnel.

Metodo e limiti:
- Letti testo e struttura della pagina (lettura DOM, cambio intervallo con i pulsanti del sito, nessun modulo inviato, nessun export).
- Screenshot del riferimento non affidabili: il pannello del browser era nascosto durante la sessione. Il tipo di grafico è desunto da SVG e etichette, non dalla resa visiva.
- Il tooltip al passaggio del mouse NON è verificato (eventi simulati senza effetto visibile).
- I numeri del riferimento cambiano tra una lettura e l'altra (è una demo con dati vivi): i valori sono esempi, non stime stabili.
- Nel pannello Ishtar anche i numeri cambiano tra letture (vendite 12 mesi letta come €142.581, poi €348.320): da verificare sul database prima di giudicare.
- Nessun dato personale riportato. Testi del sito non copiati: solo descrizioni.

## Riferimento

### Analytics › Sales (#/analytics/sales)
- Intestazione con quattro indicatori, tutti con confronto sugli ultimi 60 giorni e variazione in percentuale: Ricavi, Ordini, Scontrino medio (AOV), Unità. Verificato: AOV = ricavi / ordini (48.486 / 908 = 53,40).
- Grafico «Revenue by week, last 13 weeks»: area con linea singola (una serie, nessun confronto con periodo precedente). Asse Y in dollari, asse X a settimane.
- Selettore periodo 30 giorni / 90 giorni / 12 mesi: cambia la granularità (30 giorni = giornaliero circa; 12 mesi = mensile). Etichetta dell'area accessibile: «Revenue from ... peaking at ...».
- Tabella «Month by month»: per mese ricavi (netti di rimborsi e annulli), ordini, AOV, variazione «vs last year» con freccia.
- Il mese in corso è indicato come «so far» (parziale), senza confronto fuorviante.

### Analytics › Visitors (#/analytics/traffic)
- Selettore 7 / 30 / 90 giorni.
- Indicatori: Sessioni (con variazione), Ordini «dalle visite», Conversione (sessioni che comprano), Ricavo per sessione.
- Grafico «Sessions per day»: linea/area, nessuna serie di confronto visibile, asse X a date.
- «Where visitors come from»: barre orizzontali con conteggi (Diretto, Instagram, Ricerca, Email, Referral).
- «When people buy»: mappa di calore ordini per giorno della settimana (righe) e fascia oraria (colonne 6a–9p), su 90 giorni, con il picco segnalato a parole.
- Filtro segmento Tutti / Telefono / Desktop presente anche qui (i valori per dispositivo non sono stati letti in dettaglio).
- Non presenti in questa scheda: grafici per dispositivo, paesi, pagine più viste.

### Analytics › Checkout funnel (#/analytics/funnel)
- Imbuto a 5 fasi con persone e percentuale sul passo precedente e sul totale:
  1. Visitato il negozio 16.695 (100%)
  2. Visto un prodotto 9.683 (58% del passo precedente)
  3. Aggiunto al carrello 1.870 (19%; 11,2% del totale)
  4. Avviato il checkout 1.018 (54%; 6,1% del totale)
  5. Pagato 423 (42%; 2,5% del totale)
- Intestazione: «2,53% delle visite finisce in vendita», periodo 30 giorni.
- Filtro segmento: Tutti / Telefono / Desktop.
- Callout automatico sul passo con la perdita maggiore (qui: visto prodotto → aggiunto al carrello, 81% si ferma) con stima del valore recuperabile in dollari al mese.
- Grafico «Bags left behind»: barre per settimana W1–W4, carrelli recuperati dall'email di promemoria contro abbandonati.

### Indicatori della home del riferimento (contesto, non nelle tre schede)
- Oggi finora, ultimi 7 giorni, ordini di oggi, ciascuno con confronto con la domenica o la settimana precedente.
- Obiettivo mensile: anello di avanzamento, prenotato, ritmo giornaliero necessario, chiusura del mese precedente.
- Dal vivo: visitatori adesso, carrelli aperti, conversione 30 giorni, pagina più vista, stato del checkout.
- Canali di vendita a 30 giorni, con % e valore (quattro canali).
- Migliori vendite per unità a 30 giorni.

## Ishtar Lab oggi

Analisi (#/analytics/sales, #/analytics/traffic, #/analytics/builder):
- Vendite: quattro indicatori su 12 mesi (totale, ottobre finora, mese migliore, media mensile). Grafico a barre impilate per mese con tre canali (online, cassa negozio, ingrosso) e legenda con quota. Tabella mensile per canale con totale. Tutto a 12 mesi: nessun selettore di periodo.
- Traffico: indicatori Visite (con variazione), Conversione, Tasso di carrello, Ora di punta. Grafico visite giornaliere con linea tratteggiata dello stesso periodo del mese precedente (confronto presente, meglio del riferimento). Selettore 14 / 30 giorni. Mappa di calore visite per giorno e ora. Barre orizzontali delle sorgenti con %. Sezione «Top pages» presente ma vuota.
- Costruttore di report: misura (vendite, ordini, scontrino medio, unità, visite), finestra 7/14/30 giorni, canale, grafico a linea o barre, esportazione CSV. Il grafico di esempio mostra valori quasi tutti a zero negli ultimi 30 giorni.
- Sezione «Top earners» (ricavi per prodotto, 30 giorni): presente ma vuota.
- Nell'intestazione c'è un contatore «visitatori sul negozio» (dato dal vivo, non etichettato nelle schede analisi).
- Non abbiamo: imbuto del checkout, segmento dispositivo, confronto per anno nelle vendite, ordini e scontrino medio nelle vendite, obiettivo mensile nelle analisi.

## Manca o è peggio da noi

### Priorità alta
1. Checkout funnel assente (scheda, imbuto a 5 fasi, percentuali per passo e sul totale). Riferimento: sì. Noi: no.
2. Conversione a 0,00% con 6.255 visite nella scheda Traffico: dato sbagliato o non collegato agli ordini. Peggio da noi. Da verificare subito prima di mostrare la scheda.
3. Mese in corso con «↓ 100%» contro settembre (ottobre a 0 €): il confronto è fuorviante. Il riferimento segna «so far» e confronta con l'anno precedente.
4. Ordini e scontrino medio assenti nelle vendite (il riferimento li mostra come indicatori e in tabella). Noi: solo ricavi e unità nel costruttore.
5. Selettore periodo (30 giorni / 90 giorni / 12 mesi) con granularità settimanale o giornaliera assente nelle vendite: il nostro grafico è fisso a 12 mesi mensili.
6. Liste vuote («Top earners», «Top pages»): il riferimento mostra sempre un elenco con unità vendute. Peggio da noi: sezioni vuote sembrano rotte.

### Priorità media
7. Confronto con l'anno precedente nella tabella mensile delle vendite (colonna «vs last year»).
8. Canali di vendita con % e valore su un periodo fisso (30 giorni), come barre orizzontali o ciambella. Noi: quota solo sui 12 mesi.
9. Segmento dispositivo (Tutti / Telefono / Desktop) su traffico e imbuto.
10. Mappa di calore degli ordini (non delle visite) per giorno e ora: il riferimento usa gli acquisti, noi le visite.
11. Obiettivo mensile con ritmo giornaliero necessario (il riferimento lo mostra in home; noi non lo abbiamo nelle analisi).
12. Recupero carrelli abbandonati per settimana (barre impilate recuperati / abbandonati).

### Priorità bassa
13. Tooltip con valori esatti sui grafici (non verificato sul riferimento; da confermare prima di copiare).
14. Conteggio «carrelli aperti» e «conversione 30 giorni» dal vivo accanto al contatore visitatori.
15. Riepilogo in parole: etichetta accessibile sul grafico, come fa il riferimento («Revenue from ... peaking at ...»).
16. Esportazione del report già presente da noi: tenere, ma aggiungere esportazione CSV per la tabella mensile.

## Grafici mancanti

| Grafico | Pagina | Tipo | Dati necessari |
|---|---|---|---|
| Imbuto checkout a 5 fasi con % per passo e sul totale | Analytics › Checkout funnel | imbuto orizzontale | visite, vista prodotto, aggiunta al carrello, avvio checkout, pagamento (periodo) |
| Filtro segmento dispositivo | Checkout funnel, Visitors | selettore Tutti/Telefono/Desktop | evento per dispositivo |
| Carrelli abbandonati e recuperati per settimana | Checkout funnel | barre impilate W1–W4 | carrelli abbandonati, recuperati da email di promemoria |
| Stima valore recuperabile del mese | Checkout funnel | indicatore testuale | carrelli abbandonati, valore medio carrello |
| Ordini e scontrino medio nel grafico vendite | Analytics › Sales | linea + area su asse secondario | ordini e ricavi per giorno/settimana/mese |
| Selettore periodo 30 giorni / 90 giorni / 12 mesi | Analytics › Sales | area con toggle | ricavi per giorno (30 g), settimana (90 g), mese (12 m) |
| Confronto con anno precedente nella tabella mensile | Analytics › Sales | tabella con variazione | ricavi mensili dell'anno precedente |
| Quota canali di vendita su periodo fisso | Analytics › Sales | barre orizzontali con % e valore | ricavi per canale, 30 giorni |
| Mappa di calore ordini per giorno e ora | Analytics › Sales o Traffic | mappa di punti | ordini per giorno della settimana e fascia oraria, 90 giorni |
| Unità vendute per prodotto (classifica) | Analytics › Sales | barre orizzontali | unità per prodotto, 30 giorni (e sistemare la lista vuota) |
| Pagine più viste | Analytics › Traffic | barre orizzontali | visualizzazioni per pagina |
| Obiettivo mensile con ritmo giornaliero | Home o Analytics › Sales | anello di avanzamento + indicatori | obiettivo mensile, prenotato, giorni residui |
| Visitatori adesso e carrelli aperti | Home o Traffic | contatore dal vivo | sessioni attive, carrelli aperti |

Nota: il riferimento non ha grafici per dispositivo, paese o pagina nella scheda Visitors; il segmento Telefono/Desktop c'è, ma i dati per paese e pagina no. Le pagine compaiono solo come «pagina più vista» nel riquadro dal vivo. Se il titolare vuole dispositivi e paesi, questo riferimento non è il modello.
