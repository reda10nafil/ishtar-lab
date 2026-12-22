# Fatture (Invoices) - riferimento Cirrel e confronto con Ishtar Lab

Stato: riferimento letto il 21/12/2026 con il browser (una scheda, chiusa a fine lavoro). Nessuna fattura è stata salvata, inviata, pagata o sollecitata. La voce è nel menu a sinistra, sotto Finances. Limite: la prima apertura della route ha mostrato il contenuto della dashboard; dopo un caricamento pulito la pagina Invoices è apparsa correttamente. Le descrizioni sono a parole; non sono stati copiati testi, stili o immagini.

## Riferimento

### Elenco Invoices
- Intestazione: titolo «Invoices», sottotitolo che descrive il canale come clienti all'ingrosso su condizioni a 14 giorni (quattro caffè e un banco panetteria). Pulsante «New invoice» in alto a destra.
- Indicatori in testa: «Outstanding» (totale da incassare, con numero di fatture inviate), «Overdue» (totale scaduto), una scheda per cliente con l'incassato degli ultimi 30 giorni e il numero di fatture, e «Days to get paid» (media dei giorni di incasso con la nota «termini 14»).
- Filtri a schede con conteggio: Tutte, Bozza, Inviata, Scaduta, Pagata. Non ho visto un campo di ricerca locale nella lista: la ricerca è quella globale della barra.
- Colonne: numero fattura (INV-nnnn, progressivo), cliente (ragione sociale e referente), data di emissione, scadenza o stato del termine (es. «N giorni di ritardo», «Pagata il ...», «—» per le bozze), importo, stato, azione rapida a destra.
- Stati osservati: Bozza, Inviata, Scaduta, Pagata. Non compare «annullata» nella lista.
- Azioni rapide per stato: «Segna pagata» sulle inviate; «Sollecita» sulle scadute; nessuna azione sulle pagate e sulle bozze (la bozza si apre nel dettaglio).
- Pannello «Accounts» in fondo: per ogni cliente, fatture e fatturato, saldo residuo in evidenza, oppure la dicitura «saldato».
- Clic su riga: apre il dettaglio in una finestra sovrapposta, con l'URL della fattura.

### Dettaglio fattura (esempio INV-2049, stato scaduta)
- Intestazione: nome dell'attività venditrice con indirizzo, la parola «Invoice», numero, data di emissione, stato.
- Blocco «Billed to»: ragione sociale del cliente, referente con email.
- Righe: nome prodotto, quantità per prezzo unitario, importo di riga. Nessun codice articolo visibile nel testo.
- Totale: un unico «Total due», senza imponibile, IVA, sconti o spedizione visibili.
- Condizioni: «Net 14» con i giorni di ritardo.
- Azioni in basso: Stampa, Chiudi, Sollecita, Segna pagata.
- Numerazione: sequenziale su tutte le fatture, bozze comprese (la bozza più recente ha già il numero successivo).
- Non visibili: legame con un ordine, PDF allegato, note, scadenza esplicita oltre alla dicitura dei giorni.

### Nuova fattura (finestra «New invoice», aperta da Create > Invoice; non salvata)
- Sottotitolo con il tipo di cliente e le condizioni (ingrosso, net 14).
- Campo «Bill to»: selezione del cliente da un elenco di aziende (quattro nel demo). Non c'è un campo di indirizzo separato.
- Righe: descrizione in testo libero, quantità con pulsanti meno/più, prezzo unitario, rimozione riga, «+ Add a line».
- Totale in basso, poi due azioni: «Save draft» e «Send invoice».
- Non visibili: selezione da ordine, scelta di prodotti dal catalogo (la descrizione è digitata), IVA, sconti, data di scadenza modificabile, note.
- Create dal menu «+» della barra: le voci sono Ordine, Prodotto, Cliente, Fattura, Codice sconto.

## Ishtar Lab oggi

Verifica fatta solo sul codice locale (`frontend/ishtar-lab/moduli/`), senza browser:
- Non esiste alcun modulo o pagina dedicata alle fatture. Nessuna occorrenza di "fattura" o "invoice" nei moduli.
- Esistono documenti di tipo commerciale collegati agli ordini: nel modulo `ordini.mjs` lo stato `ricevuto` riguarda i resi (richiesto, approvato, ricevuto, rimborsato), non documenti fiscali.
- Nelle icone di `sistema.mjs` gli ordini usano un'icona "receipt" (ricevuta): solo un'icona, nessun documento generato.
- Nessun "packing slip" o documento di spedizione trovato.
- Nel dominio ordini esistono già totali, pagamento in contanti con resto, rimborsi e resi: sono dati di partenza utili per una fattura collegata all'ordine.

Cosa manca: numerazione documenti, anagrafica di fatturazione del cliente, aliquote IVA per riga, stati del documento (bozza, inviata, pagata, scaduta, annullata), PDF/stampa, nota di credito.

Confronto sintetico: il riferimento ha già elenco con filtri per stato, indicatori, dettaglio con righe e totale, condizioni di pagamento per cliente e creazione manuale. Non mostra IVA, sconti, legame con l'ordine né nota di credito: quelle restano proposte nostre, non caratteristiche del riferimento.

## Da costruire

Modello dati proposto (da validare con il titolare):
- Fattura: numero progressivo unico (formato da scegliere, es. INV-nnnn o per anno), cliente, data di emissione, condizioni di pagamento (es. net 14 per ingrosso), data di scadenza calcolata, righe (descrizione, quantità, prezzo unitario, importo), totale, note.
- Riga: descrizione, quantità, prezzo unitario, importo. Nel primo passo la riga è libera o copiata dall'ordine; il collegamento al catalogo è una scelta successiva.
- Cliente: ragione sociale, referente, email, condizioni di pagamento. Ogni cliente ha un saldo calcolato dalle fatture.
- Stati: bozza, inviata, scaduta (calcolata dalla scadenza), pagata, annullata. «Scaduta» è derivata, non un'azione manuale.
- Numerazione: progressiva senza buchi, assegnata al salvataggio della bozza come nel riferimento. Da decidere se la bozza ha già numero.

Azioni per stato:
- Bozza: modifica, salva, invia, elimina (solo bozza).
- Inviata: segna pagata, sollecita, stampa, annulla.
- Scaduta: sollecita, segna pagata, stampa.
- Pagata: stampa.
- Annullata: sola lettura.

Priorità:
- Alta: elenco con filtri per stato e numero progressivo; dettaglio con righe e totale; creazione manuale come bozza; azioni «segna pagata» e stato scaduto calcolato da scadenza. Da confermare: la nota di credito per gli annulli già rimborsati (proposta nel primo testo, non presente nel riferimento).
- Alta: fattura da ordine (righe copiate dall'ordine) e collegamento all'ordine nel dettaglio. Il riferimento non lo mostra, quindi va validato.
- Media: indicatori in testa (da incassare, scadute, incassato nel mese, giorni medi di incasso); pannello saldo per cliente; condizioni di pagamento sull'anagrafica cliente; stampa della fattura.
- Media: IVA per riga e sconti, solo se il titolare conferma che servono (il riferimento non li mostra).
- Bassa: sollecito con messaggio, duplicazione, esportazione.

Vincolo di stile: aggiungere usando struttura, componenti e token originali (`.ai-style-rules.md`), senza pagine nuove vuote né aree di upload permanenti. Il riferimento usa finestre sovrapposte per creazione e dettaglio: coerente con i dialog glass di Ishtar Lab.

## Grafici mancanti

- Nell'elenco Invoices non ho visto grafici: gli indicatori sono numeri con sottotitoli, più la lista e il pannello per cliente.
- Non verificato: se il pannello «Accounts» usa barre di saldo (nel testo estratto ci sono solo importi e stati; il pannello non è stato fotografato perché la scheda non era visibile).
- Possibile grafico utile per Ishtar Lab: incassato per mese con la quota scaduta. Da valutare, non è nel riferimento.
- I grafici della dashboard e di Analytics sono fuori da questo gruppo.
